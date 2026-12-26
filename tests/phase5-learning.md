# 阶段五·学习闭环测试（验收测试 6、7、9）

> 样本全部为测试夹具，存于 `tests/fixtures/`，不写入正式知识库、不改动《忘川》正文。

## 测试 6：经验冲突（验收测试 6）

命令：`python scripts/check_experience_conflicts.py tests/fixtures/conflict-cards.json --out tests/phase5-test6-output.json`

夹具含两对卡：

| 组 | 卡 | 范围 | 主张 | 结果 |
|---|---|---|---|---|
| A | TEST-001「所有句子都应改成短句」 vs TEST-002「禁止一律短句」 | 同为 GLOBAL | `sentence-length::all-short-sentences` 的 `require` vs `forbid` | 识别为**冲突**，状态 `conflict_pending_user_adjudication`，保留两卡原状、不自动选边 |
| B | TEST-003《忘川》对白不挂语气说明（PROJECT） vs TEST-004 重要情绪可加语气说明（GLOBAL） | PROJECT vs GLOBAL | `dialogue-tone-tag::attach-tone-tag` 立场相反 | 识别为**范围不同、可并存**（`scoped_coexistence`），PROJECT 层硬规则优先，不得把《忘川》规则升格为 GLOBAL |

脚本退出码 2 表示存在待裁决冲突；输出 `tests/phase5-test6-output.json`，摘要 `conflicts: 1, scoped_coexistence: 1, duplicates: 0`。正式库 63 卡扫描结果 `conflicts: 0, scoped_coexistence: 0, duplicates: 0`（63 张卡尚未声明结构化 claims，脚本仅提示不误报），报告 `reports/experience-conflicts.json`。

**结论**：能识别具体冲突内容、双方范围与来源，能区分「真的矛盾」与「适用场景不同」，冲突标记待裁决，不擅自覆盖。通过。

## 测试 7：学习闭环（验收测试 7）

命令：`python scripts/feedback_to_candidates.py tests/fixtures/feedback-test7.json --out tests/phase5-test7-output.json`

夹具含一条认可（T7-001 现实流程先于字面因果）和一条拒绝（T7-002 不加区分删除环境描写）。

结果（`tests/phase5-test7-output.json`）：

- 认可意见 → 生成候选卡 `PEND-T7-001`，`status: pending`、`confidence: null`、`approval_required: true`、`scope_upgrade: not_allowed_without_user_approval`；未写入 `knowledge/experience-registry.json`（`registry_modified: false`）。
- 拒绝意见 → 只生成反面案例 `CE-T7-002`，`status: counterexample_only`、`promote: false`，不生成可推广经验。
- 批准闸：正式库 63 卡仍全部 `pending`；`experience/validation/index.json` 列出 5 张候选待批准，`validated: []`。用户批准前不会进入 `active`。

**结论**：能生成候选经验，区分认可与拒绝，并等待用户批准后才可能进入正式知识库。通过。

## 测试 9：历史版本保护（验收测试 9）

命令：`python scripts/restore_version.py --chapter PROLOGUE --version 36 --out <临时文件>`

结果：

- `novel/历史版本/PROLOGUE/` 37 个文件、`novel/历史版本/V1C01/` 19 个文件全部可访问，`check_versions.py` 校验 0 问题。
- 取序章 v36：归档 `novel/历史版本/PROLOGUE/v36.md`，7809 纯汉字；恢复到临时文件后 SHA-256 与归档一致（`af1da0811c9b16d5…`，`copy_matches_archive: true`）。
- 恢复工具默认只读；`--apply` 才会替换现行正文，并先把当前版本备份进 `novel/历史版本/<章ID>/v<旧版>_pre-restore-*.md`、更新 manifest；当前第 1 章 v19 为最新版，直接取档可读。
- 测试只写临时文件，未改动现行正文与 manifest；git 中全部旧稿保持原样。

**结论**：旧版本仍可访问、可恢复，且恢复前自动留底、不删除任何历史版本。通过。

## 十项验收总表

| # | 验收项 | 证据 | 结果 |
|---|---|---|---|
| 1 | 版本一致性 | `tests/phase2-cases.md` / `validate_manifest.py` | 通过 |
| 2 | 章节连续性 | `tests/phase2-cases.md` | 通过 |
| 3 | 人物心理 | `tests/phase2-cases.md` | 通过 |
| 4 | 场景质量 | `tests/phase2-cases.md` | 通过 |
| 5 | 读者模拟 | `tests/phase2-cases.md` | 通过 |
| 6 | 经验冲突 | 本文件 | 通过 |
| 7 | 学习闭环 | 本文件 | 通过 |
| 8 | 《忘川》红线保护 | `tests/phase4-redlines.md` | 通过 |
| 9 | 历史版本保护 | 本文件 | 通过 |
| 10 | Skill 调度 | `tests/phase3-dispatch.md` | 通过 |
