# 小说创作资料库

> 写小说积累的 skill、技法卡、研究资料，以及各部作品的设定、大纲与正文。
> 目前收录第一部《忘川》；后续新书按同样结构并列，共用 `skills/` 与 `经验/`。
> 导出时间：2026-12-26

## 第一部：《忘川》

> 类型：都市异能 × 地狱奇幻 × 虐恋救赎
> 状态：writing
> 现行设定：v20　现行正文：序章 v37、第 1 章 v19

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
- `knowledge/experience-registry.json` —— 经验分层（GLOBAL / GENRE / PROJECT / USER）与状态索引
- `经验/技法卡.md`、`经验/研究资料.md` —— 原版汇总与 33 份研究来源要点（只记链接与摘要，不转载原文）
- `schemas/`、`scripts/`、`reports/` —— 数据结构、验证脚本与阶段报告
- `数据导出/` —— 结构化 JSON，便于换 AI 或换工具接手

## 现行正文

| 章 ID | 标题 | 版本 | 正文纯汉字 |
|---|---|---|---:|
| PROLOGUE | 无名之火 | v37 | 7784 |
| V1C01 | 裂缝 | v19 | 7588 |

> 字数口径：正文纯汉字 U+4E00–U+9FFF，不含导出标题与元信息行；与 App 数据库旧计数的差异记在 `reports/wordcount-diff.json`。

## 接手须知

1. 续写前先读 `novel/manifest.json`、`novel/设定/设定_v20_当前.md` 与 `skills/popular-fiction-playbook/SKILL.md`，再读现行正文。
2. 设定里的硬锚点、卷一红线、已确认保留项不可擅改；`reports/conflicts.json` 中的版本冲突待用户确认，不得自行覆盖。
3. 局部返工按「草稿 → 逐条查 → 最小唯一补丁」执行，不整章润色、不凑错数。
4. 校验命令：`python scripts/validate_manifest.py`、`python scripts/check_versions.py --report`、`python scripts/validate_references.py`。
