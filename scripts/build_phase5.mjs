// Phase 5 builder: structured research sources, user feedback log and candidate experience index.
// Run: MYCLAW_DB=<path> node scripts/build_phase5.mjs
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = dirname(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
const DB = process.env.MYCLAW_DB || 'D:/Fairy/storage/myclaw.db';
const db = new DatabaseSync(DB, { readOnly: true });
const all = (s, ...p) => db.prepare(s).all(...p);
const w = (rel, text) => { const p = join(ROOT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text, 'utf8'); };
const j = (rel, o) => w(rel, JSON.stringify(o, null, 2) + '\n');
const iso = (ms) => Number.isFinite(ms) ? new Date(ms).toISOString() : null;

// 1. Research sources (33), structured without reproducing copyrighted originals.
const research = all('select * from novel_research_sources order by created_at').map(r => {
  let findings = {};
  try { findings = JSON.parse(r.findings || '{}'); } catch { findings = { raw: r.findings }; }
  return {
    id: `RS-${String(r.id).slice(0, 8)}`,
    name: r.name,
    author: r.author,
    source_url: r.source_url,
    license_status: r.license_status,
    rights_note: r.rights_note,
    legal_confirmed: Boolean(r.legal_confirmed),
    findings,
    created_at: iso(r.created_at),
  };
});
j('research/sources/index.json', { schema_version: '1.0', total: research.length, note: '仅登记链接与要点摘要，不转载原文，不建未经授权的语料库', sources: research });

// 2. User feedback log from real annotations + chat-confirmed revisions.
const annotations = all('select * from novel_annotations order by created_at');
const chNo = (id) => id ? 'PROLOGUE' : null;
const feedback = annotations.map((a, i) => {
  let meta = {}, added = [], removed = [];
  try {
    const parsed = JSON.parse(a.ai_result || '{}');
    meta = parsed.meta || {};
    added = parsed.diff?.added || [];
    removed = parsed.diff?.removed || [];
  } catch {}
  const reason = typeof meta.raw === 'string' ? meta.raw : (meta.修改理由 || '');
  return {
    id: `FB-${String(i + 1).padStart(3, '0')}`,
    source: 'app_annotation',
    novel_id: 'forget-river',
    chapter_id: chNo(a.chapter_id),
    version: null,
    quote: a.quote,
    user_opinion: a.opinion,
    problem_category: 'continuity_or_clarity',
    revision_plan: String(reason).slice(0, 600) || (added.length ? added[0] : ''),
    user_accepted: a.status === 'applied',
    final_result: a.status,
    applied_diff: { added: added.slice(0, 1), removed: removed.slice(0, 1) },
    layer: 'PROJECT',
    created_at: iso(a.created_at),
  };
});
const chatFeedback = [
  { user_opinion: '「没几个人」还需要让座，逻辑矛盾', problem_category: '现实逻辑', revision_plan: '改为「人不多，座位却坐满了」，让座与被蹭成立', chapter_id: 'PROLOGUE', version: 27, user_accepted: true },
  { user_opinion: '「陈先生」不是名字，且与「陈默先生」对不上', problem_category: '指代与称呼', revision_plan: '改为「对方连『陈默』两个字都没念错」', chapter_id: 'PROLOGUE', version: 27, user_accepted: true },
  { user_opinion: '半夜见别人家老墙裂缝，不会想打电话给物业', problem_category: '动机与常理', revision_plan: '先改「不知道打给谁」，再按用户意见删掉找人报修动作', chapter_id: 'PROLOGUE', version: 35, user_accepted: true },
  { user_opinion: '正常人遇到恶魔不会这么冷静，还在替作者讲设定', problem_category: '情绪可信度', revision_plan: '删自证活人与「声音在抖」，改结巴、蹬脚跟、卡住；四连问答砍成两问', chapter_id: 'PROLOGUE', version: 37, user_accepted: true },
  { user_opinion: '报销单开头因果错位，读不懂', problem_category: '场景因果', revision_plan: '按「搁单子→开口请求→应声摞齐」因果重排', chapter_id: 'PROLOGUE', version: 25, user_accepted: true },
].map((f, i) => ({ id: `FB-C${String(i + 1).padStart(3, '0')}`, source: 'chat', novel_id: 'forget-river', quote: null, user_accepted: f.user_accepted, layer: 'PROJECT', ...f }));
j('feedback/feedback-log.json', {
  schema_version: '1.0',
  total: feedback.length + chatFeedback.length,
  note: '全部为《忘川》PROJECT 层反馈，不自动升格为 GLOBAL 规则；候选经验须用户批准后才进入正式知识库',
  annotations: feedback,
  chat: chatFeedback,
});

// 3. Candidate experience cards derived from feedback (pending, confidence null).
const candidates = [
  { id: 'CAND-001', name: '现实流程先于字面因果', scope: 'GLOBAL', status: 'pending', confidence: null, source_feedback: ['FB-002', 'FB-003'], summary: '写日常动作前先按现实流程核对（扫码不找零、地铁口安检非值班亭、老城区外墙无物业），再核对字面前后。' },
  { id: 'CAND-002', name: '人物位置须有可见移动过程', scope: 'GLOBAL', status: 'pending', confidence: null, source_feedback: ['FB-003'], summary: '角色从 A 点到 B 点之间若无可见过程，读者会出戏；补上可观察的过渡动作，不靠事后解释。' },
  { id: 'CAND-003', name: '视角指代施动者唯一', scope: 'GLOBAL', status: 'pending', confidence: null, source_feedback: ['FB-004'], summary: '视线扫描、动作描写的施动者与被扫对象必须明确，禁止「从他脸上过去」式双义指代。' },
  { id: 'CAND-004', name: '数量词与人数对齐', scope: 'GLOBAL', status: 'pending', confidence: null, source_feedback: ['FB-005'], summary: '「三条腿」与三人围殴冲突，改「三双脚」；数量描写须回看在场人数。' },
  { id: 'CAND-005', name: '极端情境先写生理卡壳再写台词', scope: 'GLOBAL', status: 'pending', confidence: null, source_feedback: ['FB-C04'], summary: '遭遇超常事件时先写挤不出整句、脚跟后蹬、卡住喘息，禁条理追问与旁白贴「怕」字。' },
];
j('research/candidates/index.json', { schema_version: '1.0', total: candidates.length, approval_required: true, cards: candidates });
j('experience/validation/index.json', { schema_version: '1.0', validated: [], pending_candidates: candidates.map(c => c.id), rule: '候选经验必须经测试场景验证 + 用户批准后才能进入 active' });
w('research/analysis/README.md', '# 作品研究分析\n\n按 `skills/research-analyst/SKILL.md` 十项格式归档研究报告。已有 6 部早年爆款开篇精读结论见 `knowledge/experience-registry.json` 中标题含「老书原文」的经验卡，以及 `novel/设定/设定_v20_当前.md` 的「早期爆款小说原文精读经验」段。\n');
w('research/validated/README.md', '# 已验证研究结论\n\n当前为空：现有经验卡状态均为 `pending`，待按 `workflows/experience-validation.md` 完成验证与用户批准后迁入。\n');
w('experience/counterexamples/README.md', '# 反面案例库\n\n记录「按规则改后效果反而变差」的实例，防止规则僵化。当前登记候选来源：`feedback/feedback-log.json` 中用户拒绝或回退的修改（暂无）。\n');
w('experience/deprecated/README.md', '# 已废弃经验\n\n废弃重要经验须用户批准（权限闸）。当前为空；弃用清单见 `novel/设定/设定_v20_当前.md`「预设精选可迁移规则·弃用」。\n');

db.close();
console.log('PHASE5_BUILD_OK', { research: research.length, annotations: feedback.length, chat: chatFeedback.length, candidates: candidates.length });
