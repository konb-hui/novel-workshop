#!/usr/bin/env node
/**
 * 将 Literary Engine 权威规则源导出为可独立运行的规则包（生成式 vendoring）。
 * 用法：node literary-engine/scripts/export-package.mjs --target <目录> [--force]
 * - 可重复执行；目标已有规则包且被手工改动过时拒绝覆盖（除非 --force），不静默丢失本地修改。
 * - 写入 package-manifest.json：版本、源仓库 commit（能取到时）、逐文件 sha256、包哈希。
 * - 运行时不依赖网络；MyClaw 只读本地包。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, rmSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { sha256, loadEngine } from "../compiler/prompt-compiler.mjs";

const args = process.argv.slice(2);
const targetIdx = args.indexOf("--target");
const target = targetIdx >= 0 ? args[targetIdx + 1] : null;
const force = args.includes("--force");
if (!target) { console.error("用法：export-package.mjs --target <目录> [--force]"); process.exit(2); }

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const engine = loadEngine(sourceRoot);

function listFiles(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p, base));
    else out.push(relative(base, p));
  }
  return out;
}
// 导出内容：规则、配置、compiler、quality、README；不导出 tests 与本脚本的源仓库专属文件
const EXPORT_DIRS = ["core", "profiles", "quality", "schemas", "compiler"];
const files = ["engine.json", "README.md", ...EXPORT_DIRS.flatMap((d) => listFiles(join(sourceRoot, d)).map((f) => join(d, f)))];

// 保护本地手工修改：目标已有包清单时，逐文件核对哈希
const prevManifestPath = join(target, "package-manifest.json");
if (existsSync(prevManifestPath) && !force) {
  const prev = JSON.parse(readFileSync(prevManifestPath, "utf8"));
  const dirty = [];
  for (const [rel, hash] of Object.entries(prev.files || {})) {
    const p = join(target, rel);
    if (!existsSync(p) || sha256(readFileSync(p, "utf8")) !== hash) dirty.push(rel);
  }
  if (dirty.length) {
    console.error(`拒绝覆盖：目标规则包有 ${dirty.length} 个文件被本地修改或删除：\n${dirty.join("\n")}\n确认丢弃本地修改请加 --force。`);
    process.exit(1);
  }
}

let commit = null;
try { commit = execFileSync("git", ["-C", sourceRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch { /* 非 git 环境 */ }

if (existsSync(target)) rmSync(target, { recursive: true, force: true });
const hashes = {};
for (const rel of files) {
  const content = readFileSync(join(sourceRoot, rel), "utf8");
  const dest = join(target, rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
  hashes[rel] = sha256(content);
}
const manifest = {
  name: engine.manifest.name,
  version: engine.version,
  source: { repo: "konb-hui/novel-workshop", commit, path: "literary-engine" },
  exported_at: new Date().toISOString(),
  files: hashes,
  package_hash: sha256(Object.keys(hashes).sort().map((k) => `${k}:${hashes[k]}`).join("\n")),
};
writeFileSync(prevManifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`已导出 Literary Engine v${engine.version} → ${target}（${files.length} 文件，包哈希 ${manifest.package_hash.slice(0, 12)}…，源 commit ${commit ? commit.slice(0, 12) : "未知"}）`);
