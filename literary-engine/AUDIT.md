# 阶段 A 现状审计（2026-12-30）

## novel-workshop（规则源侧）
- 已有规则资产：`skills/` 14 个 Skill、`experience/` 63 张经验卡（全部 pending）、`novel/knowledge/` 红线/世界规则/人物弧光、`workflows/` 写作与审校流程、设定 v20。
- 缺失：统一任务配置、程序化 Prompt 组装、跨仓库同步与版本哈希、生成后统一质量分级。规则靠 AI 自行阅读，无法验证每次请求加载了什么。
- Muse 模型调用不由项目代码控制 → 采用可验证简报机制（CLAUDE-INTEGRATION.md），不假装程序级注入。

## MyClaw（Fairy 侧，konb-hui/MyClaw，审计时 HEAD 5afcddb）
- 小说入口集中在 `backend/novel.mjs`：`buildDefaultAi`（OpenAI 兼容 API；非 API 通道报错，ACP 需宿主注入 `ctx.novelAi`）、`createNovelService`、`runWriteChapter`、`applyAnnotation`（local/polish/restructure/custom）、`organizeBible`、连贯性修订与文档修订；并把同一 `ai` 注入 novel-tools（连贯性检查/摘要）、novel-learning（研究/学习）、novel-growth（质量/对比/dreaming）、novel-memory（记忆提取）。
- 已有上下文组装：Bible、人物、大纲、前文摘要、长篇记忆、最近正文、Skill 规则（contextText）；`backend/style.mjs` 提供去 AI 腔 STYLE_PROMPT，仅在写章/批注/连贯性修订三处拼入 prompt 正文。
- 缺失：统一 Prompt Compiler（规则散落在 SYS、STYLE_PROMPT、各入口 prompt 模板中）、任务级规则组合、规则版本/哈希、可观测 meta、生成后质量分级；审查与写作共用同一套文风提示。
- 风险：改动 ai 包装层会影响所有小说子模块，须保持 `ai({system,prompt,maxChars,signal,model})` 签名兼容；普通聊天走 brain/service 其他路径，不经 novel.mjs，天然隔离，须有测试证明。

## 方案
生成式 vendoring：novel-workshop 为唯一源，导出规则包（含 compiler 代码）到 MyClaw `backend/literary-engine/`，清单记版本/源 commit/哈希；MyClaw 在 novel.mjs 内以统一包装层按任务编译后调用原 ai 通道，API 与注入式 ACP 共用同一组装结果。最小改动、不推倒已有上下文与记忆能力。
