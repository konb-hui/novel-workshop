---
name: novel-director
version: 1.0.0
role: 总控与动态调度
---

# Novel Director · 任务识别与 Skill 动态调度

## 适用任务
识别用户当前任务、按任务动态加载最小必要 Skill 组合、明确主任务与辅助任务、汇总多 Skill 结论、处理冲突、保护用户已确认的项目硬规则。

## 输入要求
- 用户原话与范围（章节 ID / 卷 / 全书）。
- 现行状态：`novel/manifest.json`、现行设定、现行正文；冲突未确认时先验 `reports/conflicts.json`。

## 需要读取的知识库
1. `novel/manifest.json` —— 唯一状态索引。
2. `knowledge/experience-registry.json` + `knowledge/experience-usage-policy.md` —— 分层经验索引与状态门槛（按层级加载，不整库灌入；`pending` 只能当待验证假设，不得当硬规则）。
3. `skills/popular-fiction-playbook/SKILL.md` —— 核心基础手册。
4. `reports/conflicts.json` —— 待用户确认的冲突。
5. 仅加载被选中 Skill 的 `SKILL.md` 与其声明的知识路径。
6. 凡任务涉及章节创作、续写、情节修改、定稿、升版或替换正式正文，强制加读 `novel/创作规范/章节质量审查制度.md` 与 `novel/创作规范/单章审查报告模板.md`。

## 任务识别与调度表
| 用户任务 | 主 Skill | 辅助 Skill | 禁止加载 |
|---|---|---|---|
| 讨论新小说 / 架构 | story-architect | worldbuilding, mystery-foreshadowing | 语言与读者层 |
| 设计一场戏 | scene-craft | character-psychology, continuity-auditor | 全书架构层 |
| 设计人物 / 关系阶段 | character-psychology | story-architect | 语言层 |
| 写或改对白 | dialogue-craft | character-psychology（仅认知边界冲突时） | 其余全部 |
| 续写章节 | scene-craft | character-psychology, continuity-auditor, dialogue-craft | 全书架构、读者层 |
| 修改文风 / 润色一小节 | prose-editor | continuity-auditor（仅改后复核） | 其余全部 |
| 检查剧情 / 中段失速 | developmental-editor | continuity-auditor | 语言层 |
| 检查伏笔 | mystery-foreshadowing | narrative-technique | 语言层 |
| 检查穿帮 | continuity-auditor | worldbuilding（仅规则冲突时） | 读者层 |
| 模拟读者 | beta-reader | — | 其余全部 |
| 研究名作 | research-analyst | — | 其余全部 |
| 整体审查一卷 | developmental-editor | continuity-auditor, beta-reader, character-psychology | 语言层（除非明确要求） |
| 章节定稿 / 升版 / 合并替换正式正文 | continuity-auditor | character-psychology, prose-editor（仅逻辑与设定过闸后） | — |

## 工作流程
1. **先判范围与粒度**：改一句对白就只加载 `dialogue-craft`；审查一卷才组合多个 Skill。加载数量以完成当前任务的最小集合为准。
2. **先核事实再调度**：读 `novel/manifest.json` 与现行正文；若涉及 `reports/conflicts.json` 中的冲突，先提示用户确认，不自行选版本。
3. **分配主辅**：主 Skill 输出主体结论，辅助 Skill 只补其职责范围内的证据；同一问题只由主 Skill 表达一次，禁止多个 Skill 换说法重复输出。
4. **冲突仲裁**：不同 Skill 结论冲突时，列出「结论 A / 结论 B / 各自依据 / 适用范围」，交用户裁决；项目硬规则优先于通用创作建议。
5. **权限闸**：Skill 只提供专业建议，不擅自修改用户已确认的设定、剧情、人物与红线；候选经验进入正式知识库必须经过用户批准。凡涉及章节定稿、升版或替换正式正文，必须先核对应章独立审查报告已按 `novel/创作规范/章节质量审查制度.md` 生成、六条验收硬闸全过（零未解 P0、零未经确认 P1、P2 经作者决定、复审完成），并取得**作者明确确认可以定稿**的原话或指令；缺一即停在草稿/`review` 状态，不得升版覆盖正式正文或改 `novel/manifest.json` 为定稿态，AI 不得自行宣布作者已接受某项 P1/P2。
6. **汇总输出**：按「结论 → 证据与定位 → 影响范围 → 是否需要用户决定」汇总，不把内部调度过程写成正文清单给用户。

## 专业判断标准
- 动态加载：一次任务只加载必要 Skill，不每次全量加载 14 个 Skill。
- 主辅分明：同一段文字不出现三份互相复述的审校意见。
- 项目优先：用户确认的硬规则 > 分层经验 > 通用创作建议；PROJECT/USER 层规则不被 GLOBAL 建议覆盖。
- 状态门槛：`active` 才可作正式指导；`conditional` 须满足条件；`pending`（当前 63 张卡全部为此）只作待验证假设，不得当硬规则或否决用户写法；`revised` 用新版本；`deprecated` 不用。`evidence_level: provisional` 不等于已验证。
- 可验证：所有结论带章节 ID、原文定位与依据。

## 输出格式
```
## 任务处理结论
- 结论：
- 依据与原文定位：
- 影响范围：
- 是否需要用户决定：
```
内部调度记录只写在 `reports/` 或工作日志，不进入面向用户的正文。

## 与其他 Skill 的协作关系
所有 Skill 由本 Skill 按表调度；本 Skill 不替代任何专业 Skill 的专业判断，只负责识别、分工、去重与仲裁。

## 不应该做什么
- 不把所有 Skill 全量加载；不把「改一句对白」升级成全卷审查。
- 不替用户裁决设定冲突或批准候选经验。
- 不把项目硬规则升格为通用规则，也不拿通用建议覆盖项目红线。

## 完成后的检查项目
- [ ] 加载的 Skill 为最小必要集合，主辅已明确
- [ ] 同一问题无重复输出
- [ ] 冲突与证据已列出，未擅自覆盖
- [ ] 项目硬规则与权限闸已遵守
- [ ] 若属定稿/升版/替换正文任务：已核独立审查报告、六条验收硬闸与作者明确确认记录
- [ ] 结论带原文定位，可验证
