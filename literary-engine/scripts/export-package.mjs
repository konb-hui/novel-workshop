#!/usr/bin/env node
/**
 * 将 Literary Engine 权威规则源导出为可独立运行的规则包（生成式 vendoring）。
 * 用法：node literary-engine/scripts/export-package.mjs --target <目录> [--force]
 * 安全模型：
 * - 文件级同步，只更新规则包管理的文件；目标目录中的额外文件一律保留。
 * - 受管理文件被本地人工修改时检测冲突并拒绝覆盖（--force 才丢弃）。
 * - 同步前校验源完整性；更新走 staging + backup 事务：逐文件替换、清单最后落盘，
 *   任一步失败回滚到同步前状态，不留半更新。
 * - 同步完成后重新校验逐文件哈希与包哈希。
 * 环境变量 LE_EXPORT_FAIL_AFTER=<n> 仅供测试模拟第 n 个文件替换后中断。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, lstatSync, rmSync, renameSync, copyFileSync } from "node:fs";
import { join, dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { sha256, loadEngine } from "../compiler/prompt-compiler.mjs";

const args = process.argv.slice(2);
const targetIdx = args.indexOf("--target");
const target = targetIdx >= 0 ? args[targetIdx + 1] : null;
const force = args.includes("--force");
if (!target) { console.error("用法：export-package.mjs --target <目录> [--force]"); process.exit(2); }

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const engine = loadEngine(sourceRoot); // 同步前校验源：模块缺失/任务引用错误直接失败

// 路径安全：受管理文件必须是目标目录内的相对路径，拒绝绝对路径、.. 与逃逸；
// 任一路径组件是符号链接即拒绝，防止同步/备份/删除/回滚影响目标目录外文件。
function safeRel(rel) {
  if (typeof rel !== "string" || !rel || isAbsolute(rel) || rel.includes("\\")) return null;
  const norm = rel.split("/").filter((s) => s && s !== ".").join("/");
  if (!norm || norm.split("/").includes("..")) return null;
  const abs = resolve(target, norm);
  if (abs !== resolve(target) && !abs.startsWith(resolve(target) + sep)) return null;
  return norm;
}
function isSymlink(p) {
  try { return lstatSync(p).isSymbolicLink(); } catch { return false; } // lstat 可识别悬空链接
}
function assertNoSymlink(rel) {
  let cur = resolve(target);
  for (const part of rel.split("/")) {
    cur = join(cur, part);
    if (isSymlink(cur)) throw new Error(`拒绝同步：受管理路径含符号链接 ${rel}`);
  }
}
// 从文件系统根目录到目标目录的全部已有组件逐一检查，任一符号链接即拒绝，
// 防止目标目录自身或任一父目录被链接到目录外。
function assertTargetPathSafe() {
  const abs = resolve(target);
  const parts = abs.split(sep).filter(Boolean);
  let cur = sep;
  for (const part of parts) {
    cur = join(cur, part);
    if (isSymlink(cur)) throw new Error(`拒绝同步：目标路径组件是符号链接 ${cur}`);
  }
}
function validatePrevManifest(m) {
  if (!m || typeof m !== "object" || Array.isArray(m)) throw new Error("旧 package-manifest.json 结构非法：不是对象");
  if (typeof m.version !== "string" || typeof m.package_hash !== "string") throw new Error("旧 package-manifest.json 结构非法：缺 version/package_hash");
  if (!m.files || typeof m.files !== "object" || Array.isArray(m.files)) throw new Error("旧 package-manifest.json 结构非法：files 不是对象");
  const out = {};
  for (const [rel, hash] of Object.entries(m.files)) {
    const safe = safeRel(rel);
    if (!safe) throw new Error(`拒绝同步：旧清单含非法路径 ${JSON.stringify(rel)}`);
    if (typeof hash !== "string" || !/^[0-9a-f]{64}$/.test(hash)) throw new Error(`旧 package-manifest.json 结构非法：${rel} 哈希不合法`);
    out[safe] = hash;
  }
  return out;
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p, base));
    else out.push(relative(base, p));
  }
  return out;
}
const EXPORT_DIRS = ["core", "profiles", "quality", "schemas", "compiler"];
const files = ["engine.json", "README.md", ...EXPORT_DIRS.flatMap((d) => listFiles(join(sourceRoot, d)).map((f) => join(d, f)))];
const contents = new Map(files.map((rel) => [rel, readFileSync(join(sourceRoot, rel), "utf8")]));
const hashes = Object.fromEntries(files.map((rel) => [rel, sha256(contents.get(rel))]));

let commit = null;
try { commit = execFileSync("git", ["-C", sourceRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch { /* 非 git 环境 */ }
const manifest = {
  name: engine.manifest.name,
  version: engine.version,
  source: { repo: "konb-hui/novel-workshop", commit, path: "literary-engine" },
  exported_at: new Date().toISOString(),
  files: hashes,
  package_hash: sha256(Object.keys(hashes).sort().map((k) => `${k}:${hashes[k]}`).join("\n")),
};

// 冲突检测：目标已有包清单时，受管理文件与清单哈希不一致 = 本地人工修改
const manifestPath = join(target, "package-manifest.json");
let prevFiles = {};
if (existsSync(manifestPath)) {
  let prevManifest;
  try { prevManifest = JSON.parse(readFileSync(manifestPath, "utf8")); }
  catch { console.error("拒绝同步：旧 package-manifest.json 不是合法 JSON"); process.exit(1); }
  try { prevFiles = validatePrevManifest(prevManifest); }
  catch (e) { console.error(`拒绝同步：${e.message}`); process.exit(1); }
  if (!force) {
    const dirty = [];
    for (const [rel, hash] of Object.entries(prevFiles)) {
      const p = join(target, rel);
      if (!existsSync(p) || sha256(readFileSync(p, "utf8")) !== hash) dirty.push(rel);
    }
    if (dirty.length) {
      console.error(`拒绝覆盖：目标规则包有 ${dirty.length} 个受管理文件被本地修改或删除：\n${dirty.join("\n")}\n确认丢弃本地修改请加 --force。`);
      process.exit(1);
    }
  }
}
const staleManaged = Object.keys(prevFiles).filter((rel) => !files.includes(rel)); // 旧版管理、新版已移除的文件

try { assertTargetPathSafe(); } catch (e) { console.error(e.message); process.exit(1); }
mkdirSync(target, { recursive: true });
try { assertTargetPathSafe(); } catch (e) { console.error(e.message); process.exit(1); }
try { for (const rel of [...files, ...Object.keys(prevFiles), "package-manifest.json"]) assertNoSymlink(rel); }
catch (e) { console.error(e.message); process.exit(1); }
const stamp = `${process.pid}-${Date.now()}`;
const staging = join(target, `.le-staging-${stamp}`);
const backup = join(target, `.le-backup-${stamp}`);
mkdirSync(staging, { recursive: true });
mkdirSync(backup, { recursive: true });

const touched = []; // {rel, existed} 已替换/删除的受管理文件，用于回滚
function backupFile(rel) {
  const src = join(target, rel);
  if (!existsSync(src)) return false;
  const dest = join(backup, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  return true;
}
function rollback() {
  for (const { rel, existed } of touched.reverse()) {
    const dest = join(target, rel);
    if (existed) { mkdirSync(dirname(dest), { recursive: true }); copyFileSync(join(backup, rel), dest); }
    else if (existsSync(dest)) rmSync(dest, { force: true });
  }
}

try {
  // staging 先写全并校验，确认无误才动目标
  for (const rel of files) {
    const dest = join(staging, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, contents.get(rel));
    if (sha256(readFileSync(dest, "utf8")) !== hashes[rel]) throw new Error(`staging 校验失败：${rel}`);
  }
  const failAfter = Number(process.env.LE_EXPORT_FAIL_AFTER || 0);
  let done = 0;
  for (const rel of files) {
    const existed = backupFile(rel);
    const dest = join(target, rel);
    mkdirSync(dirname(dest), { recursive: true });
    renameSync(join(staging, rel), dest);
    touched.push({ rel, existed });
    done++;
    if (failAfter && done === failAfter) throw new Error(`模拟同步中断（第 ${done} 个文件后）`);
  }
  for (const rel of staleManaged) { // 只删旧清单管理的过期文件，额外文件不动
    const existed = backupFile(rel);
    if (existed) rmSync(join(target, rel), { force: true });
    touched.push({ rel, existed });
  }
  const manifestExisted = backupFile("package-manifest.json");
  writeFileSync(join(staging, "package-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  renameSync(join(staging, "package-manifest.json"), manifestPath);
  touched.push({ rel: "package-manifest.json", existed: manifestExisted });

  // 同步后完整性校验
  for (const rel of files) {
    if (sha256(readFileSync(join(target, rel), "utf8")) !== hashes[rel]) throw new Error(`同步后校验失败：${rel}`);
  }
} catch (e) {
  rollback();
  rmSync(staging, { recursive: true, force: true });
  rmSync(backup, { recursive: true, force: true });
  console.error(`同步失败，已回滚到同步前状态：${e.message}`);
  process.exit(1);
}
rmSync(staging, { recursive: true, force: true });
rmSync(backup, { recursive: true, force: true });
console.log(`已导出 Literary Engine v${engine.version} → ${target}（${files.length} 文件，包哈希 ${manifest.package_hash.slice(0, 12)}…，源 commit ${commit ? commit.slice(0, 12) : "未知"}）`);
