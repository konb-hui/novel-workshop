# 工作流：章节创作

## 触发
「续写第 X 章」「写下一章」「按大纲写」；涉及《忘川》卷一时自动套用 PROJECT 层红线。

## 输入
- 章节 ID（如 `V1C02`）；`novel/manifest.json`；上一章状态快照与现行正文。
- 对应章节大纲、现行设定版本、关系阶段与红线清单。

## 步骤
1. **校时**：读 `novel/manifest.json` 与上一章快照，回现行正文核实争议点；运行 `python scripts/check_versions.py` 确认版本一致。
2. **调度**：Novel Director 加载 `scene-craft`（主）+ `character-psychology` + `continuity-auditor` + `dialogue-craft`；不加载全书架构、读者层。
3. **设计**：Scene Craft 出场景功能与八问表；Character Psychology 核动机与关系阶段；Continuity Auditor 出入场状态对齐表。
4. **落笔**：按 `skills/popular-fiction-playbook/SKILL.md` v1.4.0 与 `novel/knowledge/narrative-state.md` 写作；章末钩子按「新信息增量／新代价账单／关系不可逆偏转」三选一。
5. **自检**：`python scripts/check_redlines.py --file <草稿> --chapter <章ID>`（PROJECT 层初筛）+ 人工按 `novel/knowledge/redlines.md` 六项核实；`python scripts/count_words.py --file <草稿>` 统计纯汉字。
6. **复核**：对草稿跑四道审查的适用项（见 `workflows/chapter-review.md`），只做最小唯一补丁，不整章润色。
7. **升版**：保留旧版本（写入 `novel/历史版本/<章ID>/vNN.md`），更新现行正文与 `novel/manifest.json`；同步章节状态快照。
8. **复盘**：写简要复盘（用了哪些技法、用户认可/拒绝什么、是否产生候选经验），交 `workflows/feedback-learning.md`。

## 输出
- 现行正文 + 新版本历史归档 + 更新后的 manifest + 新章状态快照 + 复盘记录。

## 权限闸
- 不改已确认设定、剧情、人物、红线；发现冲突记入 `reports/conflicts.json` 交用户确认。
- 不自动发布候选经验。
