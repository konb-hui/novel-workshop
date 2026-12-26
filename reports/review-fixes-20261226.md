# 审阅意见修复记录（2026-12-26）

> 针对外部审阅指出的可定位问题逐项修复并回归。

## P0

1. **反馈转候选脚本数组输入 bug**（`scripts/feedback_to_candidates.py`）
   - 修复前：`data.get("items", ...)` 在顶层为 JSON 数组时抛异常；非法输入无明确报错。
   - 修复后：数组直接作为 items；对象须含数组型 `items`；非数组/非对象/非法 JSON/非对象条目均明确报错并以退出码 1 结束。
   - 验证：`tests/fixtures/feedback-array.json` 输出 `{"total":1,"candidates_pending":1,...}`；`{"items":"bad"}` 与 `123` 分别报错退出 1。

2. **路径错误 + 全库路径校验**
   - `skills/continuity-auditor/SKILL.md`：旧的中文知识库路径改为 `novel/knowledge/world-rules.md`（并补 `novel/knowledge/redlines.md`）。
   - `scripts/validate_references.py` 扩展：扫描全部 Skill / workflow / README 等 Markdown 中反引号包裹的仓库路径 token（含目录与文件），不存在的路径报 `missing_repo_path`；同时校验 `knowledge/experience-claims.json` 的卡 ID 与字段、`experience-usage-policy.md` 存在。
   - 验证：全库扫描 0 问题。

## P1

3. **明确 pending / active 使用规则**
   - 新增 `knowledge/experience-usage-policy.md`：`active` 正式指导；`conditional` 条件适用；`pending` 仅待验证假设、不得当硬规则；`revised` 用新版；`deprecated` 停用；`provisional` 不等于已验证。
   - `knowledge/experience-registry.json` 写入 `usage_policy`，四个分层索引写入 `status_note`；`skills/novel-director/SKILL.md`、`workflows/experience-validation.md`、`README.md` 同步。
   - 明确当前 63 卡全部 `pending`，Skill 不得当作硬规则执行。

4. **四处设定版本冲突**
   - 核对 manifest：序章 v37（7784 纯汉字）、第1章 v19（7588 纯汉字）。
   - 仅修改 `novel/设定/设定_v20_当前.md` 中「基本信息·当前进度」「章节大纲」两处版本/字数描述、「用户反馈与定稿要求·当前线上定本」；同步 App 数据库当前设定 v20 与 `数据导出/novel_bibles.json` 现行条目；剧情、人物、世界观、红线一字未改。历史设定 v1–v19 未动。
   - 新增 `scripts/check_setting_progress.py --write` 对照 manifest 自动校验并重写 `reports/conflicts.json`，现为 `[]`、0 冲突。

5. **核心经验卡补充 claims**
   - 新增 `knowledge/experience-claims.json`，为 12 张核心卡登记结构化 `claims`（PROSE-006、DIALOG-003、STYLE-006、REVIEW-008、POV-004、HOOK-002、REGISTER-001、WORLD-001、STYLE-001、PACING-001、SCENE-001、DIALOG-001）。
   - `scripts/check_experience_conflicts.py` 默认加载正式库时合并 claims 并校验未知卡 ID；报告显示 `checked_cards: 63, cards_with_claims: 12, conflicts: 0`。未声明 claims 的 51 张卡仍标「机检未覆盖」，不声称无冲突。

## 红线脚本定位

- `scripts/check_redlines.py` 保持初筛定位；`novel/knowledge/redlines.md` 新增「两层检查法」：机器规则层只报可疑位置，语义审查层由 Continuity Auditor 按人物认知、章节阶段与原文上下文判定，禁止堆正则提命中。

## 未做（P2，待排期）

- 真实任务端到端 Skill 效果测试（当前仍为案例与调度测试）。
- MyClaw 动态加载适配层（现为知识与工作流能力包，依赖外部 Agent 运行环境）。
- 同一场景多方案创作与对比评估功能。
- 剩余 51 张经验卡的 claims 补齐。
