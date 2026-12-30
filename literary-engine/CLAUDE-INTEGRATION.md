# Muse 接入说明（novel-workshop）

Muse 在本仓库直接工作，其模型调用不由项目代码控制，因此不假装程序级注入；采用「可验证的工作指令 + 检查机制」：

1. 每次小说写作/改写/审查任务开始前，运行：
   `node literary-engine/scripts/claude-brief.mjs --task <任务类型> [--profile wangchuan]`
   输出当次应加载的规则模块全文、输出约束与引擎版本/哈希。把输出纳入当次任务上下文后再动笔，不依赖首次对话记忆。
2. 项目规则层按任务读取：设定（`novel/设定/`）、红线（`novel/knowledge/redlines.md`）、人物与世界规则；与 Engine 通用规则冲突时按 `core/priority.md` 处理，冲突先报告作者。
3. 写完后按 `quality/checklist.md` 自检；正式章节进入下一阶段前按 `quality/commonsense-review.md` 做常识与逻辑专项审查：先审查列问题，作者逐项确认后才改正式正文。
4. 交付报告写明：引擎版本、任务类型、加载模块、自检结果（通过/警告/阻断项）。
5. 规则变更只改本目录权威源并递增 version，随后导出同步 MyClaw 规则包并校验哈希。
