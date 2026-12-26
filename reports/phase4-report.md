# 阶段四·《忘川》专项知识库变更报告

## 1. 修改文件清单
- 新增 `novel/knowledge/` 下 8 个文件与 2 个状态快照
- 新增 `scripts/check_redlines.py`、`tests/phase4-redlines.md`、`reports/phase4-report.md`
- 现有设定、大纲、正文、历史版本、经验卡均未改动

## 2. 新增知识库清单
| 文件 | 内容 |
|---|---|
| `novel/knowledge/character-arcs.md` | 6 个人物弧线、声线、阶段约束与弧线保护 |
| `novel/knowledge/relationship-progression.md` | 关系六阶段与卷对应、称呼演变、卷一保护项、禁止提前事件 |
| `novel/knowledge/mystery-map.md` | H1–H5 主悬念、术语分层、信息释放边界 |
| `novel/knowledge/foreshadowing-registry.json` | F1–F12、N1–N4 共 16 条结构化伏笔，按 `schemas/foreshadowing.schema.json` |
| `novel/knowledge/world-rules.md` | 两界两面、魔阶位、初雪、焚忆、微损耗、不坠之魂、界门、铁逻辑、前期呈现 |
| `novel/knowledge/narrative-state.md` | 双主视角、章末钩子、风格与去 AI 味硬规则、逻辑校对铁律、保留/清理项 |
| `novel/knowledge/redlines.md` | 卷一续写六项必检红线（R1–R6）与附加保护项 |
| `novel/knowledge/chapter-state-snapshots/PROLOGUE.md` | 序章 v37 状态快照（时间/地点/人物/伤势/道具/认知/悬念） |
| `novel/knowledge/chapter-state-snapshots/V1C01.md` | 第1章 v19 状态快照 |

## 3. 数据结构说明
- 伏笔库以 `schemas/foreshadowing.schema.json` 为规范，每条有唯一 ID、首次章节 ID、表面/隐藏含义、读者假设、作者答案、计划回收位置、状态与泄漏检查。
- 章节状态快照以 `schemas/chapter-state.schema.json` 为规范，并写明「快照只能辅助核对，争议时必须回现行正文核实」。
- 已发现数据库 `novel_memory_items` 含旧稿残留（如「山一样的死神出现」「死神索要陈默」等与现行设定 v20 不一致的条目），未直接采信；知识库以现行设定 v20 与现行正文为准。

## 4. 工作流程说明
- 续写下一章前：读 `novel/manifest.json` → 上一章状态快照 → `redlines.md` → `relationship-progression.md` → 现行正文；争议回正文核实。
- 审校时：`Continuity Auditor` 用状态对齐表 + `redlines.md` 逐项核对，`Novel Director` 按 PROJECT 层红线优先仲裁。

## 5. 自动化脚本及运行方法
```
python scripts/check_redlines.py --file <文本> --chapter <章ID>   # 卷一红线初筛
python scripts/validate_manifest.py                             # 索引与版本一致性
python scripts/validate_references.py                           # 路径与规范校验
```
`check_redlines.py` 为机检初筛，最终按 `novel/knowledge/redlines.md` 人工核实；对现行 PROLOGUE v37 与 V1C01 v19 回归均为 0 命中。

## 6. 测试结果（验收测试 8）
`tests/phase4-redlines.md`：
- 违规样本 T8-BAD 机检命中 R1–R5 共 6 处，人工另核 R6（旁白「杂魔」越界），六项红线全部检出且均有设定依据；判定不得入库，交 Scene Craft + Character Psychology 重写。
- 合规样本 T8-GOOD 机检 0 命中，人工按六项红线及状态对齐复核通过。
- 现行正文 PROLOGUE v37、V1C01 v19 回归均 0 命中。通过。

## 7. 未完成事项
- 测试 6（经验冲突）、测试 7（学习闭环）、测试 9（历史版本保护）在阶段五执行。
- 记忆库 834 条旧稿残留的清洗需用户确认，未擅自修改 App 数据库。

## 8. 已发现但尚未解决的问题
- `reports/conflicts.json` 中 4 处设定版本冲突与 2 处字数口径差异待用户确认。
- 数据库记忆库中的旧稿条目与现行设定存在冲突（见第 3 节），建议后续按现行正文重算记忆，不由本阶段自动覆盖。

## 9. 对现有功能的影响
- 无破坏性改动：全部新增文件集中在 `novel/knowledge/`、`scripts/`、`tests/`、`reports/`；现有正文、设定、大纲、历史版本与 14 个 Skill 均未变更。

## 10. 下一阶段建议
阶段五建立学习与进化闭环（研究资料结构化、候选技法卡、反馈记录、复盘、经验审批、 workflows），完成测试 6、7、9 并做全库总验收。
