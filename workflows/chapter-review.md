# 工作流：章节审校（四道审查）

## 触发
「审一下这章」「查穿帮」「看看有没有 AI 味」「模拟读者」；可按任务选择一道或多道，不必每次全做。

## 四道审查与对应 Skill
| 道次 | 审查内容 | 主 Skill | 必备输出 |
|---|---|---|---|
| 第一道 剧情 | 目标、冲突、因果、人物动机、场景价值 | developmental-editor / scene-craft | 问题位置、性质、影响、根因、可执行方案、风险、是否需用户决定 |
| 第二道 连续性 | 时间、道具、人物认知、伤势、称呼、设定、版本 | continuity-auditor | 状态对齐表 + FATAL/MAJOR/MINOR/NOTE 分级 + 已确认错误与待核实疑点分开 |
| 第三道 文学表达 | 文风、对白、节奏、描写、重复表达 | prose-editor / dialogue-craft | 最小唯一 FIND/REPLACE 补丁，保留硬锚点 |
| 第四道 读者体验 | 吸引力、情绪投入、悬念、追更欲望 | beta-reader | 五种阅读偏好差异反馈，带原文定位，声明模拟性质 |

## 步骤
1. 先核现行正文与 `novel/manifest.json`，运行 `python scripts/validate_manifest.py` 与 `python scripts/check_versions.py`。
2. 按用户要求选择审查道次；全卷审查由 Novel Director 组合第一、二、四道并去重。
3. 第二道优先生成状态对齐表；《忘川》另跑 `python scripts/check_redlines.py` 并按 `novel/knowledge/redlines.md` 人工复核。
4. 先判断问题再决定是否修改；无问题明确报告「无问题」，不为凑数制造改动。
5. 局部修改采用精确定位，每次保留原版本，改后重新检查上下文与字数。
6. 重要剧情修改必须说明影响范围与是否需要用户决定。

## 输出
四道审查报告（按实际选择）、问题清单、最小补丁建议、影响范围与待用户决定项。

## 禁止
- 整章无差别润色；把 AI 审美偏好伪装成客观错误；把快照当权威推翻正文；为完成审校硬挑错。
