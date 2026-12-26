# 工作流：经验验证与冲突裁决

## 触发
候选经验卡需要验证、两张经验卡疑似冲突、或要把某条经验从 `pending` 升级为 `active`。

## 步骤
1. **候选登记**：按 `schemas/experience.schema.json` 建卡：唯一 ID、层级（GLOBAL/GENRE/PROJECT/USER）、来源、`status: pending`、`confidence: null`、例外与反例字段。状态使用规则以 `knowledge/experience-usage-policy.md` 为准：`pending` 只作待验证假设，不得当硬规则；`active` 才能作为正式指导依据。
2. **场景测试**：在明确标注的测试文本或真实改稿中应用该技法，保留修改前后对照；不得拿测试样本充当已发表正文。
3. **专业审核**：由相关 Skill 判断方法是否有效、是否伤害人物声音与项目红线；`python scripts/check_experience_conflicts.py --write-default` 初筛冲突与重复（核心卡的结构化主张在 `knowledge/experience-claims.json`，未声明 claims 的卡只能说「机检未覆盖」）。
4. **冲突处理**：
   1. 找出冲突的具体内容；
   2. 分析双方来源与适用范围；
   3. 判断是否属于不同创作场景；
   4. 能通过范围区分的保留两者；
   5. 确实互相矛盾的标记「待裁决」；
   6. 未经用户批准不得修改 PROJECT 和 USER 层硬规则。
5. **用户批准**：提交「改前 / 改后 / 适用条件 / 风险」请用户裁决。
6. **入库或淘汰**：批准后更新 `knowledge/experience-registry.json` 状态与 `experience/validation/index.json`；被否定或失效的进 `experience/counterexamples/` 或 `experience/deprecated/`，并留原因。

## 输出
验证记录、冲突裁决表、状态变更清单、库中对应经验卡更新。

## 权限闸
AI 可自动收集研究资料、生成候选卡、整理知识卡、发现重复与冲突、生成复盘；**必须用户批准**：修改项目硬规则、废弃重要经验、修改用户偏好、改变世界观或已确认剧情、将候选升为全局核心规则、修改核心 Skill 行为原则。
