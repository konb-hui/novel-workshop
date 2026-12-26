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
7. **强制质量验收闸（不可跳过）**：执行 `novel/创作规范/章节质量审查制度.md` 的十步流程与六条验收硬闸（常识与逻辑→设定与连续性→问题清单→作者审核确认→按作者决定修改→复审→文风打磨→最终验收），并使用 `novel/创作规范/单章审查报告模板.md` 生成独立审查报告保存在仓库（建议 `novel/审查报告/`）。常识与逻辑审查必须先于文风打磨；存在未解决 P0 或未经作者确认的 P1 不得通过；P2 必须经作者决定修改或保留；凡修改涉及剧情、动作、物件、时间、空间或人物认知，必须重新检查相关部分。
8. **升版（须先过质量闸与作者确认）**：**只有六条验收硬闸全部满足、且作者明确确认可以定稿后**才执行本步：保留旧版本（写入 `novel/历史版本/<章ID>/vNN.md`），更新现行正文与 `novel/manifest.json`；同步章节状态快照。未获作者明确确认前只交独立草稿与审查报告，正式正文与 `manifest.json` 状态保持不动，不得自行宣布作者已接受某项问题。
9. **复盘**：写简要复盘（用了哪些技法、用户认可/拒绝什么、是否产生候选经验），交 `workflows/feedback-learning.md`。

## 输出
- 现行正文 + 新版本历史归档 + 更新后的 manifest + 新章状态快照 + 复盘记录。

## 权限闸
- 不改已确认设定、剧情、人物、红线；发现冲突记入 `reports/conflicts.json` 交用户确认。
- 未经 `novel/创作规范/章节质量审查制度.md` 六条验收硬闸与作者明确确认，不得升版替换正式正文或更新 manifest 为定稿态。
- 不自动发布候选经验。
