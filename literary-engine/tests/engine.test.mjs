import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, symlinkSync } from "node:fs";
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
  // 正常修辞偶发不误报；高频机械复现才警告
  assert.equal(checkText("这不是逃避，而是选择。他把门关上，雨声一下子远了。").status, "pass");
  assert.equal(checkText("不是风，而是雨。不是冷，而是饿。不是怕，而是累。不是走，而是逃。").status, "warning");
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

test("导出保留额外文件；中断回滚不留半更新；恢复后可重新同步", () => {
  const dir = mkdtempSync(join(tmpdir(), "le-safe-"));
  const target = join(dir, "pkg");
  const cwd = join(import.meta.dirname, "..", "..");
  execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd });
  writeFileSync(join(target, "用户自己的文件.txt"), "不要删我");
  const before = readFileSync(join(target, "core/style.md"), "utf8");
  // 模拟中断：应失败且回滚，额外文件保留，受管理文件不变
  assert.throws(() => execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target],
    { cwd, env: { ...process.env, LE_EXPORT_FAIL_AFTER: "2" }, stdio: "pipe" }));
  assert.equal(readFileSync(join(target, "用户自己的文件.txt"), "utf8"), "不要删我");
  assert.equal(readFileSync(join(target, "core/style.md"), "utf8"), before);
  // 恢复：再次同步成功，额外文件仍在
  execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd });
  assert.equal(readFileSync(join(target, "用户自己的文件.txt"), "utf8"), "不要删我");
  execFileSync("node", ["literary-engine/scripts/verify-package.mjs", "--package", target], { cwd });
});

test("Muse 项目级指令入口存在且声明自动加载与非小说隔离", () => {
  const root = join(import.meta.dirname, "..", "..");
  const agents = readFileSync(join(root, "AGENTS.md"), "utf8");
  const claude = readFileSync(join(root, "CLAUDE.md"), "utf8");
  assert.ok(agents.includes("claude-brief.mjs") && agents.includes("非小说任务"));
  assert.ok(agents.includes("不是「程序级拦截"));
  assert.ok(claude.includes("AGENTS.md"));
});

test("导出路径安全：恶意 manifest、路径逃逸、符号链接均被拒绝且不影响目录外文件", () => {
  const cwd = join(import.meta.dirname, "..", "..");
  const dir = mkdtempSync(join(tmpdir(), "le-path-"));
  const target = join(dir, "pkg");
  const outside = join(dir, "outside.txt");
  writeFileSync(outside, "目录外文件");
  execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd });
  const manPath = join(target, "package-manifest.json");
  const good = readFileSync(manPath, "utf8");
  const tryExport = () => execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd, stdio: "pipe" });

  for (const evil of ["../outside.txt", "/etc/passwd", "core/../../outside.txt", "core\\..\\outside.txt"]) {
    const m = JSON.parse(good);
    m.files[evil] = "a".repeat(64);
    writeFileSync(manPath, JSON.stringify(m));
    assert.throws(tryExport, undefined, `应拒绝非法路径 ${evil}`);
    assert.equal(readFileSync(outside, "utf8"), "目录外文件");
  }
  // 异常 manifest 结构
  for (const bad of ["[]", "{}", JSON.stringify({ version: "1", package_hash: "x", files: [] }),
                     JSON.stringify({ version: "1", package_hash: "x", files: { "core/style.md": "not-a-hash" } }), "not json"]) {
    writeFileSync(manPath, bad);
    assert.throws(tryExport);
  }
  writeFileSync(manPath, good);
  // 符号链接：受管理文件被换成指向目录外的链接
  rmSync(join(target, "core/style.md"));
  symlinkSync(outside, join(target, "core/style.md"));
  assert.throws(tryExport);
  assert.equal(readFileSync(outside, "utf8"), "目录外文件");
});

test("导出路径安全：目标/父目录/多级父目录/受管理目录/悬空符号链接均拒绝", () => {
  const cwd = join(import.meta.dirname, "..", "..");
  const dir = mkdtempSync(join(tmpdir(), "le-link-"));
  const outside = join(dir, "outside");
  execFileSync("mkdir", ["-p", outside]);
  writeFileSync(join(outside, "keep.txt"), "目录外文件");
  const run = (target) => execFileSync("node", ["literary-engine/scripts/export-package.mjs", "--target", target], { cwd, stdio: "pipe" });
  const intact = () => assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "目录外文件");

  // 目标目录自身是符号链接
  symlinkSync(outside, join(dir, "link-target"));
  assert.throws(() => run(join(dir, "link-target"))); intact();
  // 父目录是符号链接
  symlinkSync(outside, join(dir, "link-parent"));
  assert.throws(() => run(join(dir, "link-parent", "pkg"))); intact();
  // 多级父目录中存在符号链接
  execFileSync("mkdir", ["-p", join(dir, "a", "b")]);
  symlinkSync(outside, join(dir, "a", "b", "link"));
  assert.throws(() => run(join(dir, "a", "b", "link", "pkg"))); intact();
  // 受管理目录是符号链接 + 悬空符号链接
  const target = join(dir, "pkg");
  run(target);
  rmSync(join(target, "core"), { recursive: true });
  symlinkSync(outside, join(target, "core"));
  assert.throws(() => run(target)); intact();
  rmSync(join(target, "core"));
  symlinkSync(join(dir, "不存在的目标"), join(target, "core"));
  assert.throws(() => run(target)); intact();
});
