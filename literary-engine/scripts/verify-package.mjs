#!/usr/bin/env node
/**
 * 核对规则包与权威源是否一致。
 * 用法：node literary-engine/scripts/verify-package.mjs --package <目录> [--source <目录>]
 * 退出码：0 一致；1 不一致/缺失（明确报错，不静默通过）。
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { sha256, loadEngine } from "../compiler/prompt-compiler.mjs";

const args = process.argv.slice(2);
const get = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
const pkg = get("--package");
if (!pkg) { console.error("用法：verify-package.mjs --package <目录> [--source <目录>]"); process.exit(2); }
const sourceRoot = get("--source") || join(dirname(fileURLToPath(import.meta.url)), "..");

const manifestPath = join(pkg, "package-manifest.json");
if (!existsSync(manifestPath)) { console.error(`规则包缺失：${manifestPath} 不存在，请先同步`); process.exit(1); }
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const problems = [];
for (const [rel, hash] of Object.entries(manifest.files || {})) {
  const p = join(pkg, rel);
  if (!existsSync(p)) problems.push(`缺失 ${rel}`);
  else if (sha256(readFileSync(p, "utf8")) !== hash) problems.push(`被改动 ${rel}`);
}
const source = loadEngine(sourceRoot);
if (source.version !== manifest.version) problems.push(`版本不一致：源 v${source.version}，包 v${manifest.version}`);
for (const rel of Object.keys(manifest.files || {})) {
  const sp = join(sourceRoot, rel);
  if (existsSync(sp) && sha256(readFileSync(sp, "utf8")) !== manifest.files[rel]) problems.push(`与源不一致 ${rel}（源已更新，需重新同步）`);
}
if (problems.length) { console.error(`规则包校验失败（v${manifest.version}）：\n${problems.join("\n")}`); process.exit(1); }
console.log(`规则包校验通过：Literary Engine v${manifest.version}，包哈希 ${manifest.package_hash.slice(0, 12)}…，源 commit ${manifest.source?.commit?.slice(0, 12) || "未知"}`);
