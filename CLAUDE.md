# novel-workshop

项目指令见 `AGENTS.md`（含 Literary Engine 小说任务自动加载规范）。Muse 在本仓库执行小说任务前，必须按 AGENTS.md 识别任务类型并运行 `node literary-engine/scripts/claude-brief.mjs --task <类型> [--profile wangchuan]` 加载对应规则；非小说任务不加载。正式正文修改须作者确认。
