# 阶段五交付报告：持续学习闭环

## 1. 修改文件清单

- 新增 `workflows/chapter-writing.md`、`chapter-review.md`、`novel-research.md`、`experience-validation.md`、`feedback-learning.md`
- 新增 `feedback/feedback-log.json`（App 批注 5 条 + 对话中确认的修改 5 条，共 10 条，全部标注 `layer: PROJECT`、`user_accepted`）
- 新增 `research/sources/index.json`（33 份研究来源结构化，仅链接与要点摘要）、`research/candidates/index.json`（5 张候选卡，`pending`、`confidence: null`）、`research/analysis/README.md`、`research/validated/README.md`
- 新增 `experience/validation/index.json`、`experience/counterexamples/README.md`、`experience/deprecated/README.md`
- 新增 `scripts/build_phase5.mjs`（从 App 数据库与批注重建上述索引，只读 DB）
- 新增 `scripts/check_experience_conflicts.py`（经验冲突/重复初筛，只报告不裁决）
- 新增 `scripts/feedback_to_candidates.py`（反馈 → 待批候选 / 反面案例，不改正式库）
- 新增 `scripts/restore_version.py`（历史版本只读访问与安全恢复，恢复前留备份）
- 新增 `tests/fixtures/conflict-cards.json`、`feedback-test7.json`、`tests/phase5-test6-output.json`、`tests/phase5-test7-output.json`、`tests/phase5-learning.md`
- 新增 `reports/retrospective.md`、`reports/phase5-report.md`、`reports/experience-conflicts.json`

未改动任何既有正文、设定、大纲、红线、历史版本与既有 14 个 Skill。

## 2. 新增 Skill 清单

阶段五不新增 Skill；`novel-director` 调度表新增/对接两条能力：研究任务走 `research-analyst`，反馈学习按 `workflows/feedback-learning.md` 执行（不新增 Skill 也无需全量加载）。

## 3. 数据结构说明

- 研究来源：`{id, name, author, source_url, license_status, rights_note, legal_confirmed, findings, created_at}`，33 条，不转载原文、不建语料库。
- 用户反馈：`{id, source, novel_id, chapter_id, version, quote, user_opinion, problem_category, revision_plan, user_accepted, final_result, layer, created_at}`，10 条，全部 PROJECT 层。
- 候选经验：`{id, name, scope, status: pending, confidence: null, source_feedback, summary}`，5 张，`approval_required: true`；与正式库 `knowledge/experience-registry.json` 隔离，批准前不进入 active。
- 冲突检测：可选 `claims: [{subject, proposition, stance: require|forbid}]`；同层相反立场 → `conflict_pending_user_adjudication`；跨层 → `scoped_coexistence`。
- 历史版本恢复：归档路径以 `novel/manifest.json` 的 `history[]` 为准；`--apply` 前备份旧现行版并在 manifest 追加 `pre_restore_backup` 记录。

## 4. 工作流程说明

| 流程 | 文件 | 要点 |
|---|---|---|
| 章节写作 | `workflows/chapter-writing.md` | manifest → 上一章快照 → 红线 → 主 Skill，不擅自改设定 |
| 章节审校 | `workflows/chapter-review.md` | 四道审查可选执行；先判问题再改；保留旧版 |
| 作品研究 | `workflows/novel-research.md` | 十项研究报告格式；只记合法来源与摘要；产出候选卡 |
| 经验验证 | `workflows/experience-validation.md` | pending → 测试 → 审核 → 冲突裁决 → 用户批准 → 入库/淘汰 |
| 反馈学习 | `workflows/feedback-learning.md` | 记录 → 分层隔离 → 自动复盘 → 候选卡 → 等待批准 |

## 5. 自动化脚本及运行方法

```
node scripts/build_phase5.mjs                                         # 重建研究/反馈/候选索引（只读 DB）
python scripts/check_experience_conflicts.py --write-default         # 正式库冲突初筛 → reports/experience-conflicts.json
python scripts/check_experience_conflicts.py tests/fixtures/conflict-cards.json --out <json>   # 测试 6 夹具，冲突时退出码 2
python scripts/feedback_to_candidates.py <feedback.json> --out <json># 测试 7：候选 pending + 反面案例，不改正式库
python scripts/restore_version.py --chapter PROLOGUE --version 36 [--out <path>|--apply]       # 测试 9：访问/恢复
python scripts/validate_manifest.py && python scripts/check_versions.py && python scripts/validate_references.py
python scripts/check_redlines.py --file <文本> --chapter <章ID>
```

## 6. 测试结果

- 测试 6：夹具识别 1 处同层冲突（待用户裁决，不自动选边）+ 1 处跨层范围差异（可并存，PROJECT 优先）；正式库 63 卡 0 误报。通过。
- 测试 7：认可意见生成 `PEND-*`（pending、confidence null、待批准）；拒绝意见只进反面案例；正式库未被修改。通过。
- 测试 9：56 个历史版本全部可访问；序章 v36 恢复出的副本 SHA-256 与归档一致；`--apply` 具备恢复前备份与 manifest 更新路径，测试只写临时文件未动现行正文。通过。
- 回归：`validate_manifest` 一致 0 问题；`check_versions` 0 问题 2 提示；`validate_references` 0 问题；`check_skills` 14 个 Skill 齐全 0 问题；`check_redlines` 现行正文 0 命中。全部通过。

## 7. 未完成事项

- 63 张正式经验卡尚未声明结构化 `claims`，冲突检测目前只对声明了 claims 的卡做精确判断；补 claims 属逐卡人工整理，未擅自改写。
- 5 张候选经验等待用户批准；`research/candidates/index.json` 与正式库的审批合并流程留给用户裁决后执行。
- 测试 9 的 `--apply` 未在正式仓上实跑（避免改动现行正文）；其恢复到临时文件的路径已用真归档验证。

## 8. 已发现但尚未解决的问题

- `reports/conflicts.json` 中 4 处设定版本/字数描述冲突仍待用户确认，未自动覆盖设定。
- 记忆库 834 条旧稿残留清洗仍需用户确认，未改 App 数据库。
- 用户拒绝类反馈目前真实记录为 0 条，测试 7 用夹具演示拒绝分支；真实负反馈出现后按同一流程入库。

## 9. 对现有功能的影响

无破坏性改动：全部为新增索引、脚本、工作流、测试与报告；`novel/` 现行正文、设定、大纲、人物、历史版本、14 个 Skill 与原有校验脚本均未变更，原有校验命令回归全过。

## 10. 下一阶段建议

- 由用户对 `reports/conflicts.json` 与 5 张候选经验做一次裁决，批准后再把候选并入 `knowledge/experience-registry.json` 并标 `active`。
- 后续每章完稿自动生成 `novel/knowledge/chapter-state-snapshots/<章ID>.md`，并往 `feedback/feedback-log.json` 追加真实反馈（含拒绝意见）。
