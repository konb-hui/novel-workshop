# 阶段三·Skill 调度测试（验收测试 10）

> 依据 `skills/novel-director/SKILL.md` 的任务识别与调度表，验证「最小加载」与「合理组合」。

## 场景 A：用户要求修改一句对白
**输入**：「把 PROLOGUE 里少女那句『路，我自己找』改得更冷一点。」

| 项 | 判定 |
|---|---|
| 加载 Skill | `dialogue-craft`（唯一） |
| 主任务 / 辅助 | 主：`dialogue-craft`；辅助：无 |
| 禁止加载 | prose-editor、continuity-auditor、developmental-editor、beta-reader 等全部其余 Skill |
| 理由 | 任务粒度为单句对白，只涉及动作目的、语言指纹与潜台词；不涉及场景结构、物理状态或整体剧情 |
| 输出 | 原文 → 动作目的 → 最小唯一补丁 → 理由；如改动影响称呼或认知边界才升级加载 `character-psychology` |

**反例（不合格调度）**：把 14 个 Skill 全部加载，或顺手给出「本段节奏、伏笔、读者体验」分析。

## 场景 B：用户要求整体审查一卷
**输入**：「把卷一《初雪》已写章节整体审一遍。」

| 项 | 判定 |
|---|---|
| 加载 Skill | `developmental-editor`（主）+ `continuity-auditor` + `beta-reader` + `character-psychology`（辅） |
| 分工 | 结构/因果/中段失速 → developmental-editor；时间/伤势/道具/认知 → continuity-auditor；五类读者体验差异 → beta-reader；关系阶段与动机 → character-psychology |
| 禁止加载 | prose-editor（除非用户明确要改文风）、story-architect、research-analyst |
| 去重规则 | 同一处「疤与手机错位」只由 continuity-auditor 报一次；developmental-editor 只在其影响结构时引用，不重复列补丁 |
| 冲突处理 | 若 beta-reader 认为「感情推进太慢」而 character-psychology 判定「卷一阶段正确、不得提前」，按项目硬规则优先，列出分歧与依据，不修改为心动 |
| 输出 | 状态对齐表 → 结构问题七要素 → 读者群体差异 → 待用户决定项 |

**结果**：加载 4 个（而非 14 个），主辅与去重规则明确，项目红线优先。

## 自动化校验
`python scripts/check_skills.py` 检查 14 个 Skill 是否均有实质 `SKILL.md` 与九项必备章节。
