# 小说创作资料库

> 写小说积累的 skill、技法卡、研究资料，以及各部作品的设定、大纲与正文。
> 目前收录第一部《忘川》；后续新书按同样结构并列，共用 `skills/` 与 `经验/`。
> 导出时间：2026-12-26

## 第一部：《忘川》

> 类型：都市异能 × 地狱奇幻 × 虐恋救赎
> 状态：writing
> 现行设定：v20　现行正文：序章 v37、第 1 章 v19、第 2 章 v2（初稿·时间指代已对齐）

### 简介

她是冥狱最凶的「死神」——银发如雪，一柄从不染血的初雪刀，令万魔闻风丧胆。但她不知道，自己身上背着一个诅咒：一旦真心爱上一个人，记忆便会彻底焚毁，只留下唯一的使命——杀光所有恶魔。

他是人间最普通的上班族陈默，平凡到没有任何人记得他的名字。某夜，强烈的心绪撬开墙缝里那道只有他能看见的裂缝，他阴差阳错跌进地狱，一头撞进她的猎场。

一个记不住任何人的她，一个没有人记得的他。

当她在刀锋落下前第一次「慢半拍」，当她在某场火里彻底忘掉他——他成了这世上唯一知道真相的人，也成了唯一能让她被记住的人。

「你记不起来的时候，我替你记得。」

为了让她想起自己是谁，他必须走进地狱的最深处，走向那道连恶魔都不敢回望的门。

## 目录

- `novel/manifest.json` —— 唯一作品状态索引（章节 ID、现行版本、历史版本路径、字数、审校状态）
- `novel/简介.md` —— 作品简介与基本信息
- `novel/设定/设定_v20_当前.md` —— 现行设定全文（含世界观、人物、全书架构、卷一红线、写法规矩）
- `novel/设定/历史/` —— 设定 v1–v19 历次修订存档
- `novel/大纲/卷纲.md`、`novel/大纲/章节大纲.md` —— 卷纲与分章大纲
- `novel/正文/` —— 已写章节现行定本；路径由 manifest 索引，ID 不随标题变化
- `novel/历史版本/<章ID>/vNN.md` —— 全部 56 个正文历史版本，可访问、可恢复
- `novel/人物表.md`、`novel/章节表.md` —— 人物档案与章节状态
- `novel/批注记录.md` —— 逐条修改批注
- `skills/popular-fiction-playbook/` —— 写法手册 SKILL.md v1.4.0 与 manifest
- `experience/techniques/` —— 63 张标准化经验卡（frontmatter 分层与状态管理）
- `knowledge/experience-registry.json` —— 经验分层（GLOBAL / GENRE / PROJECT / USER）与状态索引；`knowledge/experience-usage-policy.md` 规定 `active / conditional / pending / revised / deprecated` 的使用门槛（当前 63 张卡全部 `pending`，只作待验证假设）；`knowledge/experience-claims.json` 存放核心卡结构化主张供冲突初筛
- `经验/技法卡.md`、`经验/研究资料.md` —— 原版汇总与 33 份研究来源要点（只记链接与摘要，不转载原文）
- `novel/knowledge/` —— 《忘川》专项知识库：人物弧光、关系进度、悬疑图、伏笔注册表（F1–F12 / N1–N4）、世界规则索引、红线清单、叙事状态与章节状态快照
- `skills/` —— 14 个专业 Skill：`novel-director`（总控）+ `popular-fiction-playbook` + 剧情/场景/人物/对白/叙事/世界/悬疑/语言/读者/连续性/研究共 12 个专项
- `workflows/` —— 章节写作、章节审校、作品研究、经验验证、反馈学习五条工作流
- `research/` —— 33 份研究来源结构化索引、5 张待批候选经验卡
- `feedback/feedback-log.json` —— 用户反馈记录（10 条，全部 PROJECT 层）
- `literary-engine/` —— Literary Engine 唯一权威规则源（文风/认知/自主性/语体/节奏/质量检查、任务配置、Prompt Compiler、规则包导出与校验）；MyClaw/Fairy 使用导出的本地规则包，见 `literary-engine/README.md`
- `schemas/`、`scripts/`、`reports/`、`tests/` —— 数据结构、验证/恢复/冲突检查脚本、阶段报告与十项验收证据
- `数据导出/` —— 结构化 JSON，便于换 AI 或换工具接手

## 系统结构与阶段

| 阶段 | 内容 | 报告 |
|---|---|---|
| P1 基础治理 | 唯一 `novel/manifest.json`、章节 ID（`PROLOGUE` / `V1C01`…）、56 个历史版本、63 张标准化经验卡（分层 + 状态管理）、校验脚本 | `reports/phase1-report.md` |
| P2 五个核心 Skill | Scene Craft / Character Psychology / Developmental Editor / Beta Reader / Continuity Auditor + 可执行工作流与测试案例 | `reports/phase2-report.md` |
| P3 总控与扩展 | Novel Director 动态调度 + 其余专项 Skill | `reports/phase3-report.md` |
| P4 《忘川》知识库 | 关系进度、伏笔注册表、世界观规则、章节状态快照、卷一红线机检 | `reports/phase4-report.md` |
| P5 持续学习闭环 | 研究资料结构化、候选经验、反馈记录、复盘、审批闸、经验修订与淘汰 | `reports/phase5-report.md` |

## 现行正文

| 章 ID | 标题 | 版本 | 正文纯汉字 |
|---|---|---|---:|
| PROLOGUE | 无名之火 | v37 | 7784 |
| V1C01 | 裂缝 | v19 | 7588 |
| V1C02 | 门槛 | v2（初稿） | 7216 |

> 字数口径：正文纯汉字 U+4E00–U+9FFF，不含导出标题与元信息行；与 App 数据库旧计数的差异记在 `reports/wordcount-diff.json`。

## 接手须知

1. 续写前先读 `novel/manifest.json`、`novel/设定/设定_v20_当前.md` 与 `skills/popular-fiction-playbook/SKILL.md`，再读现行正文。
2. 设定里的硬锚点、卷一红线、已确认保留项不可擅改；版本进度描述由 `python scripts/check_setting_progress.py --write` 对照 manifest 校验，冲突写入 `reports/conflicts.json` 并须用户确认，不得自行覆盖（2026-12-26 已将进度/线上定本同步至序章 v37、第1章 v19，当前 0 冲突）。
3. 局部返工按「草稿 → 逐条查 → 最小唯一补丁」执行，不整章润色、不凑错数。
4. 校验命令：`python scripts/validate_manifest.py`、`python scripts/check_versions.py --report`、`python scripts/validate_references.py`（含 Skill/工作流中的仓库路径与 claims 校验）、`python scripts/check_redlines.py --file <文本> --chapter <章ID>`、`python scripts/check_setting_progress.py --write`、`python scripts/check_experience_conflicts.py --write-default`、`python scripts/restore_version.py --chapter PROLOGUE --version 36`。
5. 反馈与经验：新反馈写入 `feedback/feedback-log.json`；`python scripts/feedback_to_candidates.py <feedback.json> --out <json>` 支持数组或 `{"items":[...]}` 输入，认可意见生成 `pending`、`confidence: null` 候选，拒绝意见只记反面案例；未经用户批准不得改 PROJECT/USER 层硬规则或把候选升为 GLOBAL 核心规则；《忘川》红线保护见 `novel/knowledge/redlines.md`（机检只做词语初筛，语义由 Continuity Auditor 按人物认知与上下文复核）。
