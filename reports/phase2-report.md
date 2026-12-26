# 阶段二·五个核心 Skill 变更报告

## 1. 修改文件清单
- `README.md`（无改动，阶段二保持兼容）
- 新增 `tests/phase2-cases.md`
- 新增 `reports/phase2-report.md`

## 2. 新增 Skill 清单
| Skill | 文件 | 版本 | 定位 |
|---|---|---|---|
| Scene Craft | `skills/scene-craft/SKILL.md` | 1.0.0 | 场景创作专家，八问表、阻力与代价、因果衔接 |
| Character Psychology | `skills/character-psychology/SKILL.md` | 1.0.0 | 人物心理专家，九项状态档案、动机链、关系阶段 |
| Developmental Editor | `skills/developmental-editor/SKILL.md` | 1.0.0 | 剧情编辑，结构/中段/动机/反转/冗余/呼应，问题七要素 |
| Beta Reader | `skills/beta-reader/SKILL.md` | 1.0.0 | 五种阅读偏好模拟，保留群体差异、禁止冒充真实调查 |
| Continuity Auditor | `skills/continuity-auditor/SKILL.md` | 1.0.0 | 连续性审校，状态对齐表、FATAL/MAJOR/MINOR/NOTE 分级、常识复核 |

每个 Skill 均含：适用任务、输入要求、需要读取的知识库、工作流程、专业判断标准、输出格式、协作关系、不应该做什么、完成后的检查项目。均为可执行流程，非空壳。

## 3. 数据结构说明
- 沿用阶段一的 `novel/manifest.json`（章节 ID、现行版本、历史版本路径）与 `knowledge/experience-registry.json`（分层经验卡）。
- 阶段二未新增 schema；各 Skill 输出采用报告中约定的 Markdown 表格结构，便于人工核对与后续自动化校验。

## 4. 工作流程说明
- 单场设计：`Scene Craft` 主 → `Character Psychology` 核对动机 → `Continuity Auditor` 核对入场/离场状态 → `Prose Editor`（阶段三）润色。
- 章节审校：`Continuity Auditor` 先出状态对齐表 → `Developmental Editor` 审结构与因果 → `Beta Reader` 审体验差异。
- 所有 Skill 遵循「先核现行正文再下判断」「不整章无差别润色」「不制造假错」「项目硬规则优先」。

## 5. 自动化脚本及运行方法
沿用阶段一脚本，阶段二无新增脚本：
```
python scripts/validate_manifest.py
python scripts/check_versions.py --report
python scripts/validate_references.py
```
`validate_references.py` 已覆盖本次新增 Markdown 的链接与经验卡引用检查。

## 6. 测试结果
`tests/phase2-cases.md` 执行验收测试 2–5：
- **测试 2（章节连续性）**：T2 样本检出 FATAL 2、MAJOR 3、MINOR 1（初雪染血、提前报「不坠之魂」、无物业却打物业电话、手机与鞋错位、牙印自愈、重复报时），全部给出原文定位、依据与最小补丁；未修改正文。通过。
- **测试 3（人物心理）**：T3 样本检出 4 处动机/阶段断层（女主「我记得你」、陈默「一直在等你」、主动握手腕、耳根发红），逐条追到设定依据并给可执行修改方案。通过。
- **测试 4（场景质量）**：T4 样本判定为「无叙事功能的氛围段」，给出按功能分叉的三种增强方案（信息增量／代价结算／压缩呼吸口），未简单建议加冲突。通过。
- **测试 5（读者模拟）**：T5 样本产出五种有实质差异的反馈，保留「线索密度 vs 兑现速度」「氛围容忍度 vs 人物一致性」两类群体分歧，已声明模拟性质。通过。
- 参考链接与结构化校验：`python scripts/validate_references.py` → 0 issues。

## 7. 未完成事项
- 测试 6–10 属于阶段三至阶段五（经验冲突、学习闭环、红线保护、历史版本保护、Skill 调度），将在对应阶段执行。
- 五个 Skill 的自动调度器尚未建立，由阶段三 `novel-director` 承担。

## 8. 已发现但尚未解决的问题
- `reports/conflicts.json` 中 4 处设定版本号冲突与 2 处字数口径差异待用户确认，阶段二未触碰设定原文。
- Character Psychology 与 Continuity Auditor 在「人物认知」维度有邻接，已按「心理状态 vs 物理/信息状态」分工，需在阶段三调度时继续避免重复输出。

## 9. 对现有功能的影响
- 无破坏性改动：现有目录、正文、设定、大纲、导出脚本与 56 个历史版本均保持原路径与内容。
- 新增 Skill 不与 `popular-fiction-playbook` 冲突，后者仍为基础手册。

## 10. 下一阶段建议
阶段三实现 `novel-director` 与其余 8 个专业 Skill，重点在「按任务动态加载、明确主辅任务、避免重复输出」，并用验收测试 10 验证调度粒度。
