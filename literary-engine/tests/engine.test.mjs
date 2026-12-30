import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { loadEngine, compilePrompt } from "../compiler/prompt-compiler.mjs";
import { checkText } from "../compiler/quality-check.mjs";

const engine = loadEngine();

test("任务规则组合不同：写作含文风，审查含常识流程且不含文风", () => {
  const w = compilePrompt(engine, { task: "write-chapter", instruction: "写一章" });
  assert.ok(w.meta.modules.includes("style") && w.system.includes("文风控制"));
  const r = compilePrompt(engine, { task: "commonsense-review", instruction: "审查" });
  assert.ok(r.meta.modules.includes("commonsense") && !r.meta.modules.includes("style"));
  assert.ok(r.system.includes("不修改正式正文"));
});

test("分层组装：项目规则与输出约束进 system，上下文进 user，meta 可观测", () => {
  const { system, user, meta } = compilePrompt(engine, {
    task: "polish", baseSystem: "基础规则", projectRules: "红线：零心动",
    profile: "wangchuan", context: "正文片段", instruction: "润色它", model: "m1", channel: "api",
  });
  assert.ok(system.includes("基础规则") && system.includes("红线：零心动") && system.includes("忘川"));
  assert.equal(user, "正文片段\n\n润色它");
  assert.equal(meta.engine_version, engine.version);
  assert.ok(meta.engine_hash.length === 64 && meta.rules_loaded);
});

test("未知任务/缺失规则包明确报错", () => {
  assert.throws(() => compilePrompt(engine, { task: "nope" }), /未知/);
  assert.throws(() => loadEngine("/nonexistent"), /缺失/);
});

test("质量检查分级：红线词阻断，AI腔警告，干净文本通过", () => {
  assert.equal(checkText("她心动了", { forbiddenWords: ["心动"] }).status, "blocked");
  assert.equal(checkText("这不是逃避，而是选择。").status, "warning");
  assert.equal(checkText("他把报销单塞进包里，电梯门正好开了。").status, "pass");
  assert.equal(checkText("").status, "blocked");
});

test("导出规则包可独立加载、校验通过，本地改动被拒绝覆盖", () => {
  const dir = mkdtempSync(join(tmpdir(), "le-pkg-"));
  const target = join(dir, "pkg");
  execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd: join(import.meta.dirname, "..", "..") });
  const pkg = loadEngine(target);
  assert.equal(pkg.version, engine.version);
  const out = compilePrompt(pkg, { task: "write-chapter", instruction: "x" });
  assert.ok(out.system.includes("人物认知"));
  execFileSync("node", ["literary-engine/scripts/verify-package.mjs", "--package", target], { cwd: join(import.meta.dirname, "..", "..") });
  writeFileSync(join(target, "core/style.md"), readFileSync(join(target, "core/style.md"), "utf8") + "\n本地手改");
  assert.throws(() => execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd: join(import.meta.dirname, "..", ".."), stdio: "pipe" }), /拒绝覆盖|Command failed/);
});
