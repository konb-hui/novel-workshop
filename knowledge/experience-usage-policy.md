# 经验卡使用规则（状态 · 层级 · 证据门槛）

> 适用全部 Skill、工作流与后续 AI 接手。与 `knowledge/experience-registry.json` 的 `usage_policy` 同步。

## 状态怎么用

| status | 能不能当指导 | 规则 |
|---|---|---|
| `active` | 可以，作为正式指导依据 | 必须经测试场景验证 + 用户批准，记录在 `experience/validation/index.json` 的 `validated` 中 |
| `conditional` | 满足卡面「适用场景」时可参考 | 必须写明适用条件；条件外不生效 |
| `pending` | **只能当待验证假设** | 不得当硬规则强制执行；可用于提示审稿时留意，不得据此直接改稿或否决用户写法 |
| `revised` | 只用新版本 | 旧版本不再直接生效，须指向替代卡 |
| `deprecated` | 不再使用 | 移入 `experience/deprecated/`，仅作历史记录 |

- 当前 63 张正式卡全部为 `pending`、`confidence: null`：它们是**候选假设库**，Skill 引用时只能写「可参考的待验证假设」，不能写成「必须」「一律」「规则要求」。
- `pending` 卡与《忘川》PROJECT 层红线、用户明确要求冲突时，后者优先；不得用 pending 卡的 GLOBAL 建议覆盖 PROJECT/USER 层。
- `evidence_level: provisional` 只表示来源为内部分析或研究摘录，不代表已验证，不得对外表述为统计规律或市场结论。
- 用户批准升级后，由维护者更新状态、`confidence` 与 `experience/validation/index.json`，并在 `knowledge/experience-registry.json` 记录；AI 不自行升格。

## 层级怎么用

- GLOBAL：通用写作经验（仍需遵守各自 status 门槛）。
- GENRE：类型专项经验，只在对应类型生效。
- PROJECT：某一部小说的专属规则，只对该作品生效；《忘川》的红线、女主设定、焚忆机制、卷一情感线均属此层，不得升格为 GLOBAL。
- USER：用户个人创作偏好，优先级高于 GLOBAL 建议。

## 证据与冲突

- 无实际验证依据时 `confidence` 必须为 `null`，不得伪装成客观概率。
- 冲突检测：`python scripts/check_experience_conflicts.py --write-default`；同层相反主张 → 交用户裁决，不自动选边；跨层 → 可并存，PROJECT/USER 优先。
- 结构化 `claims` 存于 `knowledge/experience-claims.json`（按卡 ID 索引），逐步补齐核心卡；未声明 claims 的卡只能说「机检未覆盖」，不能说「无冲突」。
