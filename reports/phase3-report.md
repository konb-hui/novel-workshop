# 阶段三·总控与扩展 Skill 变更报告

## 1. 修改文件清单
- 新增 `scripts/check_skills.py`、`tests/phase3-dispatch.md`、`reports/phase3-report.md`
- 新增 9 个 `skills/<name>/SKILL.md`；现有文件未改动

## 2. 新增 Skill 清单
| Skill | 定位 | 行数 |
|---|---|---:|
| novel-director | 任务识别、动态加载、主辅分工、去重与冲突仲裁 | 76 |
| story-architect | 高概念、中央问题、分卷与章节骨架 | 60 |
| dialogue-craft | 语言指纹、动作目的、潜台词、认知边界 | 60 |
| narrative-technique | 视角、叙事距离、信息释放、镜头调度与节奏 | 56 |
| mystery-foreshadowing | 悬念、信息差、伏笔状态与公平反转 | 59 |
| worldbuilding | 世界规则、力量体系、代价与设定矛盾 | 55 |
| prose-editor | 局部润色、文体四病、最小唯一补丁 | 62 |
| research-analyst | 作品精读、十项研究报告、候选技法卡 | 63 |

连同阶段二 5 个核心 Skill 与保留的 `popular-fiction-playbook`，共 14 个独立 `SKILL.md`，无合并巨型文件。

## 3. 数据结构说明
- 沿用 `novel/manifest.json`、`knowledge/experience-registry.json` 与四套 `schemas/`。
- `novel-director` 调度表为声明式映射，写在 SKILL.md 中，可直接按任务粒度查表加载。

## 4. 工作流程说明
- 动态加载：按任务粒度查调度表，只加载最小必要集合；改一句对白只加载 `dialogue-craft`，审查一卷才组合 4 个 Skill。
- 主辅分明：主 Skill 输出主体结论，辅助 Skill 只补职责内证据，同一问题不重复输出。
- 冲突仲裁：多 Skill 结论冲突时列「结论 A / B、依据、适用范围」交用户；项目硬规则优先于通用建议。

## 5. 自动化脚本及运行方法
```
python scripts/check_skills.py          # 14 个 Skill 的 SKILL.md 与九项必备章节检查
python scripts/validate_references.py   # 路径与经验卡规范校验
python scripts/validate_manifest.py     # manifest 与版本一致性
```
`check_skills.py` 对保留的核心手册 `popular-fiction-playbook` 豁免九项模板检查（不改写其行为原则）。

## 6. 测试结果
- **测试 10（Skill 调度）**：`tests/phase3-dispatch.md` 验证两类极端任务——「改一句对白」加载 1 个 Skill、「整体审查一卷」加载 4 个并明确主辅与去重规则；均不加载无关 Skill。通过。
- **Skill 完整性**：`python scripts/check_skills.py` → `ok: true`，14 个 Skill 全部存在且实质内容达标。
- **引用校验**：`python scripts/validate_references.py` → 0 issues。

## 7. 未完成事项
- 测试 6（经验冲突）与测试 7（学习闭环）属于阶段五。
- 测试 8（《忘川》红线保护）与测试 9（历史版本保护）将在阶段四与阶段五完成。

## 8. 已发现但尚未解决的问题
- `reports/conflicts.json` 中 4 处设定版本冲突与 2 处字数口径差异仍待用户确认。
- `Beta Reader` 与 `Character Psychology` 在「卷一感情线是否太慢」上可能存在表面冲突，已在 `novel-director` 写明按项目硬规则优先并保留分歧说明。

## 9. 对现有功能的影响
- 无破坏性改动；`popular-fiction-playbook` 原文、现有正文、设定、大纲、历史版本与导出机制均未修改。

## 10. 下一阶段建议
阶段四建立《忘川》专项知识库：人物关系状态、伏笔注册表（F1–F12、N1–N4）、世界观规则索引、章节状态快照与专项红线检查，并用测试 8 验证红线保护。
