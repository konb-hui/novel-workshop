# novel-workshop 项目指令（Agent 自动读取）

本文件是项目级指令入口：支持 AGENTS.md / CLAUDE.md 的 Agent（Muse 等）在本仓库工作时自动读取。注意区分：这是「Agent 自动读取项目规则并在任务中遵守」，不是「程序级拦截模型请求注入 Prompt」——后者本环境不支持，不虚构已实现；Fairy 侧的程序级注入在 MyClaw 实现。

## Literary Engine（小说任务必用）

执行小说写作、续写、扩写、润色、改写、对话生成、情节构思、逻辑/常识审查、设定一致性检查、修改建议、企划整理等任务前，必须：

1. 识别任务类型（对照 `literary-engine/engine.json` 的 tasks）。
2. 加载对应规则：运行 `node literary-engine/scripts/claude-brief.mjs --task <类型> [--profile wangchuan]`，把输出的规则全文纳入当次任务上下文后再动笔；不依赖首次对话记忆，不只读 README 摘要。
3. 项目规则层同时读取：设定（`novel/设定/`）、红线（`novel/knowledge/redlines.md`）、人物与世界规则；冲突按 `literary-engine/core/priority.md` 处理，先报告作者，不静默改设定。
4. 任务完成后按 `literary-engine/quality/checklist.md` 自检；正式章节进入下一阶段前按 `literary-engine/quality/commonsense-review.md` 做七维常识与逻辑专项审查：先审查列问题，作者逐项确认后才改正式正文。
5. 交付报告写明：引擎版本、任务类型、加载模块、自检结果。

## 非小说任务

普通编程、仓库维护、日常问答不加载 Literary Engine 小说规则。

## 硬边界

- 不擅自修改《忘川》正式正文、已确认剧情、人物关系与世界观；正式正文修改须作者确认。
- 规则变更只改 `literary-engine/` 权威源并递增 `engine.json` version，随后导出同步 MyClaw 规则包并校验哈希（见 `literary-engine/README.md`）。
- 仓库状态以 `novel/manifest.json` 与 `reports/chapter-status.md` 为准。
