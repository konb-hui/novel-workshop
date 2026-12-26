// Phase 1 builder: generates manifest, full version archive, standardized experience cards,
// experience registry and pre-upgrade inventory from the authoritative MyClaw database.
// Run: MYCLAW_DB=<path> node scripts/build_phase1.mjs
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = dirname(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
const DB = process.env.MYCLAW_DB || 'D:/Fairy/storage/myclaw.db';
const db = new DatabaseSync(DB, { readOnly: true });
const all = (s, ...p) => db.prepare(s).all(...p);
const one = (s, ...p) => db.prepare(s).get(...p);

const w = (rel, text) => {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text, 'utf8');
};
const j = (rel, obj) => w(rel, JSON.stringify(obj, null, 2) + '\n');
const HAN = /[\u4e00-\u9fff]/g;
// Authoritative basis: pure Han characters (U+4E00–U+9FFF) of the chapter body,
// excluding the exported H1 title and "> 版本 ..." metadata line.
const hanCount = (s) => (String(s || '').match(HAN) || []).length;
const iso = (ms) => Number.isFinite(ms) ? new Date(ms).toISOString() : null;

const novel = one('select * from novels');
const bibles = all('select * from novel_bibles order by version_no');
const curBible = bibles.find(b => b.is_current) || bibles[bibles.length - 1];
const chapters = all('select * from novel_chapters order by chapter_no');
const versions = all('select * from novel_versions order by chapter_id, version_no');
const outlines = all('select * from novel_outlines order by sort_order, created_at');
const techniques = all('select * from novel_techniques order by category, title');
const research = all('select * from novel_research_sources order by created_at');
const skills = all('select * from novel_skills');
const annotations = all('select * from novel_annotations order by created_at');
const characters = all('select * from novel_characters order by sort_order');

const chId = (n) => n === 0 ? 'PROLOGUE' : `V1C${String(n).padStart(2, '0')}`;
const existingFile = {
  PROLOGUE: 'novel/正文/序章_无名之火.md',
  V1C01: 'novel/正文/第01章_裂缝.md',
};
const volumes = outlines.filter(o => o.kind === 'volume');
const v1 = volumes.find(v => /卷一/.test(v.title));

// 1. Full version archive: every historical version becomes an accessible, restorable file.
const versionPaths = new Map();
for (const v of versions) {
  const ch = chapters.find(c => c.id === v.chapter_id);
  if (!ch) continue;
  const id = chId(ch.chapter_no);
  const rel = `novel/历史版本/${id}/v${String(v.version_no).padStart(2, '0')}.md`;
  w(rel, `# ${ch.chapter_no === 0 ? '序章' : `第 ${ch.chapter_no} 章`}　${ch.title}　v${v.version_no}\n\n> 版本 v${v.version_no}｜纯汉字 ${hanCount(v.content)}｜来源 ${v.source || 'unknown'}｜时间 ${iso(v.created_at)}\n> 修订：${v.change_note || v.reason || '—'}\n\n${v.content}\n`);
  versionPaths.set(v.id, rel);
}

// 2. Unique manifest with real state, chapter IDs, history paths and word counts.
const wordDiff = [];
const manifestChapters = chapters.map(c => {
  const id = chId(c.chapter_no);
  const cur = c.current_version_id ? versions.find(v => v.id === c.current_version_id) : null;
  const hist = versions.filter(v => v.chapter_id === c.id).sort((a, b) => a.version_no - b.version_no);
  const counted = cur ? hanCount(cur.content) : 0;
  const dbCount = c.word_count || 0;
  if (cur && counted !== dbCount) wordDiff.push({ chapter_id: id, version: cur.version_no, auto_count: counted, db_word_count: dbCount, status: '待用户确认口径，manifest 采用自动计数' });
  return {
    id,
    chapter_no: c.chapter_no,
    title: c.title,
    current_version: cur ? cur.version_no : null,
    current_version_id: c.current_version_id || null,
    status: cur ? 'current' : 'outline',
    file: cur ? (existingFile[id] || versionPaths.get(cur.id)) : null,
    outline: c.outline || null,
    history: hist.map(v => ({ version: v.version_no, file: versionPaths.get(v.id), created_at: iso(v.created_at), source: v.source || null })),
    word_count: counted,
    word_count_basis: '正文纯汉字 U+4E00–U+9FFF，不含导出标题与元信息行',
    last_modified: iso(cur ? cur.created_at : c.updated_at),
    review_status: cur ? 'pending' : 'not_written',
    db_word_count: dbCount,
  };
});
j('reports/wordcount-diff.json', wordDiff);
const manifest = {
  schema_version: '1.0',
  novel_id: 'forget-river',
  title: novel.title,
  genre: novel.genre,
  status: novel.status,
  summary: novel.summary,
  current_setting_version: String(curBible.version_no),
  current_setting_file: `novel/设定/设定_v${String(curBible.version_no).padStart(2, '0')}_当前.md`,
  skill_version: 'popular-fiction-playbook@1.4.0',
  id_scheme: { prologue: 'PROLOGUE', chapter: 'V{卷号}C{章号两位}', immutable: true },
  volumes: [
    {
      id: 'V1',
      title: '初雪',
      source_outline: v1 ? 'novel/大纲/卷纲.md' : null,
      chapters: manifestChapters.filter(c => c.id === 'PROLOGUE' || c.id.startsWith('V1C')),
    },
    ...volumes.filter(v => !/卷一/.test(v.title)).map((v, i) => ({
      id: `V${i + 2}`,
      title: v.title.replace(/^卷[一二三四]《|》$/g, ''),
      status: 'planned',
      source_outline: 'novel/大纲/卷纲.md',
      chapters: [],
    })),
  ],
  chapter_count: { written: manifestChapters.filter(c => c.current_version).length, outlined: manifestChapters.length, total_versions: versions.length },
  conflicts: [],
  generated_at: new Date().toISOString(),
};
j('novel/manifest.json', manifest);

// 3. Standardized experience cards (preserve original content, add frontmatter + 8-section body).
const CAT_CODE = {
  '开篇': 'OPEN', '节奏': 'PACING', '结构': 'STRUCT', '章节结构': 'CHSTRUCT', '章节结尾': 'END',
  '对白': 'DIALOG', '人物': 'CHAR', '情绪': 'EMOTION', '描写': 'DESC', '文笔': 'PROSE',
  '文体': 'STYLE', '语体': 'REGISTER', '叙事': 'NARR', '视角': 'POV', '信息控制': 'INFO',
  '伏笔': 'FORESHADOW', '冲突': 'CONFLICT', '场景': 'SCENE', '审稿': 'REVIEW',
  '一致性': 'CONSIST', '设定': 'WORLD', '钩子': 'HOOK', '题材': 'GENRE', '连载': 'SERIAL',
};
const seq = new Map();
const registry = [];
for (const t of techniques) {
  const code = CAT_CODE[t.category] || 'GENERAL';
  const n = (seq.get(code) || 0) + 1;
  seq.set(code, n);
  const id = `${code}-${String(n).padStart(3, '0')}`;
  const layer = /《忘川》|卷一|KON-2|红线|PROJECT/.test(t.title + t.content) ? 'PROJECT'
    : (t.category === '题材' || t.category === '连载' || /追放流|慢生活/.test(t.title)) ? 'GENRE'
    : 'GLOBAL';
  const sourceType = /老书原文|爆款经验|番茄|写作课/.test(t.title) ? 'analysis' : 'internal_review';
  const card = {
    id,
    name: t.title,
    category: { original: t.category, code: code.toLowerCase() },
    scope: { level: layer, genres: layer === 'GENRE' ? ['webnovel'] : [] },
    source: { type: sourceType, references: [], evidence_level: 'provisional' },
    confidence: null,
    status: 'pending',
    version: '1.0',
    exceptions: [],
    counterexamples: [],
    related_cards: [],
    created_at: iso(t.created_at),
  };
  const fm = `---\n${Object.entries(card).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n`;
  const body = [
    `# ${t.title}`,
    '',
    '## 核心原则',
    t.content,
    '',
    '## 具体解释',
    '待补充（需结合验证记录提炼原理）。',
    '',
    '## 适用场景',
    t.applicable || '待补充',
    '',
    '## 不适用场景',
    '待补充',
    '',
    '## 正面案例',
    '待补充（引用原文片段需核对版权，只记定位与要点）。',
    '',
    '## 反面案例',
    '待补充',
    '',
    '## 实际操作方法',
    '待补充',
    '',
    '## 验证记录',
    '暂无验证记录；新增经验默认 pending。',
    '',
  ].join('\n');
  w(`experience/techniques/${id}.md`, fm + body);
  registry.push({ ...card, file: `experience/techniques/${id}.md`, original_category: t.category, applicable: t.applicable || null });
}
j('knowledge/experience-registry.json', {
  schema_version: '1.0',
  total: registry.length,
  layers: { GLOBAL: registry.filter(r => r.scope.level === 'GLOBAL').length, GENRE: registry.filter(r => r.scope.level === 'GENRE').length, PROJECT: registry.filter(r => r.scope.level === 'PROJECT').length, USER: registry.filter(r => r.scope.level === 'USER').length },
  statuses: { pending: registry.length },
  conflicts: [],
  cards: registry,
});
for (const [layer, dir] of [['GLOBAL', 'global'], ['GENRE', 'genres'], ['PROJECT', 'projects'], ['USER', 'user-preferences']]) {
  const list = registry.filter(r => r.scope.level === layer);
  j(`knowledge/${dir}/index.json`, { layer, count: list.length, cards: list.map(r => ({ id: r.id, name: r.name, file: r.file, status: r.status })) });
}

// 4. Pre-upgrade inventory & version conflict list (no silent overwrites).
const settingText = curBible.content;
const conflictChecks = [];
const check = (label, pattern, expected) => {
  const m = settingText.match(pattern);
  if (m) conflictChecks.push({ item: label, setting_says: m[0], actual: expected, resolution: '待用户确认，不擅自覆盖设定' });
};
check('设定·基本信息·当前进度', /当前进度：[^；。]+/, '序章 v37（7785 纯汉字）、卷一第1章 v19（7591 纯汉字）');
check('设定·章节大纲·序章', /序章《无名之火》v\d+（\d+ 纯汉字）/, '序章《无名之火》v37（7785 纯汉字）');
check('设定·章节大纲·第1章', /卷一第1章《裂缝》v\d+（\d+ 纯汉字）/, '卷一第1章《裂缝》v19（7591 纯汉字）');
check('设定·用户反馈·当前线上定本', /当前线上定本：[^，。]+/, '序章 v37、卷一第1章 v19');

const inventory = [
  '# 阶段一·改造前盘点清单',
  '',
  `> 生成时间：${new Date().toISOString()}｜数据源：${DB}`,
  '',
  '## 1. 仓库改造前状态（45 文件 / 3 提交）',
  '',
  '| 目录 | 文件数 | 内容 |',
  '|---|---:|---|',
  '| 根目录 | 1 | README.md |',
  '| novel/设定/ | 20 | 现行设定 v20 + v1–v19 历史 |',
  '| novel/大纲/ | 2 | 卷纲（4 卷）+ 章节大纲（48 条） |',
  '| novel/正文/ | 2 | 序章 v37、卷一第1章 v19（仅现行定本） |',
  '| novel/人物表.md、章节表.md、批注记录.md、简介.md | 4 | 派生视图 |',
  '| skills/popular-fiction-playbook/ | 3 | SKILL.md v1.4.0、manifest.json、README.md |',
  '| 经验/ | 2 | 技法卡 63 张、研究资料 33 份 |',
  '| 数据导出/ | 10 | 结构化 JSON（含 56 个版本的全文） |',
  '| tools/ | 1 | export_novel_repo.mjs |',
  '',
  '## 2. 权威数据库盘点',
  '',
  `- 设定版本：${bibles.length}（现行 v${curBible.version_no}）`,
  `- 章节：${chapters.length}（已写 ${chapters.filter(c => c.current_version_id).length}，大纲 ${chapters.filter(c => !c.current_version_id).length}）`,
  `- 正文版本：${versions.length}（序章 ${versions.filter(v => v.chapter_id === chapters[0].id).length} 版，第1章 ${versions.filter(v => v.chapter_id === chapters[1].id).length} 版）`,
  `- 技法卡：${techniques.length}（${new Set(techniques.map(t => t.category)).size} 类）`,
  `- 研究资料：${research.length}｜批注：${annotations.length}｜人物：${characters.length}｜Skill：${skills.length}`,
  `- 记忆项：${one('select count(*) n from novel_memory_items').n}（伏笔 ${one("select count(*) n from novel_memory_items where type='foreshadowing'").n}、世界规则 ${one("select count(*) n from novel_memory_items where type='world_rule'").n}、人物状态 ${one("select count(*) n from novel_memory_items where type='character_state'").n}、关系 ${one("select count(*) n from novel_memory_items where type='character_relationship'").n}）`,
  '',
  '## 3. 现有导出机制',
  '',
  '`tools/export_novel_repo.mjs`：直接从 `myclaw.db` 导出设定、大纲、现行正文、技法卡、研究资料与 JSON 快照；导出时不含密钥与 API 配置。阶段一新增 `scripts/build_phase1.mjs` 生成唯一 manifest 与全量历史版本归档。',
  '',
  '## 4. 版本冲突与待确认清单（尚未改动设定原文）',
  '',
  conflictChecks.length ? conflictChecks.map(c => `- **${c.item}**：设定写「${c.setting_says}」，实际为「${c.actual}」。${c.resolution}`).join('\n') : '- 未发现冲突。',
  '',
  '## 5. 渐进式升级原则',
  '',
  '- 全部旧稿与旧版本保留，新增 `novel/历史版本/` 逐版归档，可访问、可恢复。',
  '- 现有正文、设定、大纲、导出文件路径保持不变，用 `novel/manifest.json` 统一索引。',
  '- 已确认的《忘川》剧情、人物、世界观与红线一字未改。',
  '',
].join('\n');
j('reports/conflicts.json', conflictChecks);
w('reports/phase1-inventory.md', inventory);

db.close();
console.log('PHASE1_BUILD_OK', {
  chapters: manifestChapters.length,
  versions: versions.length,
  cards: registry.length,
  conflicts: conflictChecks.length,
  layers: registry.reduce((a, r) => (a[r.scope.level] = (a[r.scope.level] || 0) + 1, a), {}),
});
