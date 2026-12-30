#!/usr/bin/env node
/**
 * 为 Muse 生成当次任务的规则简报（规则全文 + 输出约束 + 版本哈希）。
 * 用法：node literary-engine/scripts/claude-brief.mjs --task write-chapter [--profile wangchuan]
 */
import { loadEngine, compilePrompt } from "../compiler/prompt-compiler.mjs";
const args = process.argv.slice(2);
const get = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const task = get("--task") || "general-novel";
const engine = loadEngine();
const { system, meta } = compilePrompt(engine, { task, profile: get("--profile"), channel: "claude-code" });
console.log(system);
console.log(`\n---\n[Literary Engine v${meta.engine_version} hash=${meta.engine_hash.slice(0, 12)} task=${meta.task} modules=${meta.modules.join(",")}]`);
