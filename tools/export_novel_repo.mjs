// Export Wangchuan novel data, skills, and writing experience into a standalone repo directory.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DB = 'D:/Fairy/storage/myclaw.db';
const OUT = 'D:/Fairy/storage/wangchuan-novel-repo';
const SKILL_MD = 'C:/Users/konb/.myclaw/novel-skills/popular-fiction-playbook/SKILL.md';

const db = new DatabaseSync(DB, { readOnly: true });
const all = (sql, ...p) => db.prepare(sql).all(...p);
const one = (sql, ...p) => db.prepare(sql).get(...p);

function w(rel, content) {
  const p = join(OUT, rel);
  mkdirSync(join(p, '..'), { recursive: true });
  writeFileSync(p, content, 'utf8');
}
function j(rel, obj) { w(rel, JSON.stringify(obj, null, 2) + '\n'); }

const novel = one('select * from novels');
const bible = all('select * from novel_bibles order by version_no');
const curBible = bible.find(b => b.is_current) || bible[bible.length - 1];
const chapters = all('select * from novel_chapters order by chapter_no');
const versions = all('select * from novel_versions order by created_at');
const outlines = all('select * from novel_outlines order by sort_order, created_at');
const skills = all('select * from novel_skills');
const techniques = all('select * from novel_techniques order by category, title');
const research = all('select * from novel_research_sources order by created_at');
const characters = all('select * from novel_characters order by sort_order');
const relations = all('select * from novel_character_relations');
const annotations = all('select * from novel_annotations order by created_at');

// README
const curCh = chapters.filter(c => c.current_version_id).map(c => {
  const v = versions.find(x => x.id === c.current_version_id);
  return `| 序章/${c.chapter_no} | ${c.title} | v${v?.version_no ?? '?'} | ${v?.word_count ?? c.word_count} |`;
}).join('\n');
w('README.md', `# 《${novel.title}》创作资料库

> 类型：${novel.genre}
> 状态：${novel.status}
> 导出时间：2026-12-26
> 现行设定：v${curBible.version_no}　现行正文：序章 v37、第 1 章 v19

## 简介

${novel.summary}

## 目录

- \`novel/简介.md\` —— 作品简介与基本信息
- \`novel/设定/设定_v${String(curBible.version_no).padStart(2,'0')}_当前.md\` —— 现行设定全文（含世界观、人物、全书架构、卷一红线、写法规矩）
- \`novel/设定/历史/\` —— 设定 v1–v${curBible.version_no - 1} 历次修订存档
- \`novel/大纲/卷纲.md\`、\`novel/大纲/章节大纲.md\` —— 卷纲与分章大纲
- \`novel/正文/\` —— 已写章节正文（仅现行定本，按章排序）
- \`novel/人物表.md\`、\`novel/章节表.md\` —— 人物档案与章节状态
- \`novel/批注记录.md\` —— 逐条修改批注
- \`skills/popular-fiction-playbook/\` —— 写法手册 SKILL.md v1.4.0 与 manifest
- \`经验/技法卡.md\` —— ${techniques.length} 张技法卡
- \`经验/研究资料.md\` —— ${research.length} 份研究来源与要点摘要（只记链接与摘要，不转载原文）
- \`数据导出/\` —— 结构化 JSON 与版本历史，便于换 AI 或换工具接手

## 现行正文

| 章 | 标题 | 版本 | 字数 |
|---|---|---|---|
${curCh}

## 接手须知

1. 续写前先读 \`novel/设定/设定_v${String(curBible.version_no).padStart(2,'0')}_当前.md\` 与 \`skills/popular-fiction-playbook/SKILL.md\`，再读现行正文。
2. 设定里的硬锚点、卷一红线、已确认保留项不可擅改。
3. 局部返工按「草稿 → 逐条查 → 最小唯一补丁」执行，不整章润色、不凑错数。
`);

w('novel/简介.md', `# ${novel.title}\n\n- 类型：${novel.genre}\n- 状态：${novel.status}\n\n${novel.summary}\n`);

// Bibles
w(`novel/设定/设定_v${String(curBible.version_no).padStart(2,'0')}_当前.md`,
  `# 《${novel.title}》设定 v${curBible.version_no}（现行）\n\n> 修订说明：${curBible.change_note}\n\n${curBible.content}\n`);
for (const b of bible) {
  if (b.is_current) continue;
  w(`novel/设定/历史/设定_v${String(b.version_no).padStart(2,'0')}.md`,
    `# 《${novel.title}》设定 v${b.version_no}\n\n> 修订说明：${b.change_note}\n\n${b.content}\n`);
}

// Outlines
const volumes = outlines.filter(o => o.kind === 'volume');
const chOutlines = outlines.filter(o => o.kind === 'chapter');
w('novel/大纲/卷纲.md', '# 卷纲\n\n' + volumes.map(v => `## ${v.title}\n\n${v.content}\n`).join('\n---\n\n'));
w('novel/大纲/章节大纲.md', '# 章节大纲\n\n' + chOutlines.map(o => `## ${o.title}\n\n${o.content}\n`).join('\n---\n\n'));

// Current chapters
for (const c of chapters) {
  if (!c.current_version_id) continue;
  const v = versions.find(x => x.id === c.current_version_id);
  if (!v) continue;
  const name = (c.chapter_no === 0 ? '序章' : `第${String(c.chapter_no).padStart(2,'0')}章`) + `_${c.title}.md`;
  w(`novel/正文/${name}`, `# ${c.chapter_no === 0 ? '序章' : `第 ${c.chapter_no} 章`}　${c.title}\n\n> 版本 v${v.version_no}｜字数 ${v.word_count}｜修订：${v.change_note || v.reason || ''}\n\n${v.content}\n`);
}

// Characters & relations
w('novel/人物表.md', '# 人物表\n\n' + characters.map(c =>
  `## ${c.name}（${c.role}）\n\n${c.profile}\n`).join('\n---\n\n') +
  (relations.length ? '\n---\n\n## 人物关系\n\n' + relations.map(r => JSON.stringify(r)).join('\n') : ''));

// Chapter table
w('novel/章节表.md', '# 章节表\n\n| 章号 | 标题 | 状态 | 现行版本 | 字数 | 大纲 |\n|---|---|---|---|---|---|\n' +
  chapters.map(c => {
    const v = versions.find(x => x.id === c.current_version_id);
    return `| ${c.chapter_no} | ${c.title} | ${c.status} | ${v ? 'v' + v.version_no : '—'} | ${v?.word_count ?? 0} | ${(c.outline || '').replace(/\n/g, ' ')} |`;
  }).join('\n') + '\n');

// Annotations
w('novel/批注记录.md', '# 修改批注记录\n\n' + annotations.map(a =>
  `## ${a.quote || '(批注)'}\n\n- 模式：${a.mode}｜状态：${a.status}\n- 意见：${a.opinion}\n- 结果：${a.ai_result || ''}\n`).join('\n---\n\n'));

// Skill
for (const s of skills) {
  const dir = `skills/${s.name}/`;
  if (existsSync(SKILL_MD)) w(dir + 'SKILL.md', readFileSync(SKILL_MD, 'utf8'));
  j(dir + 'manifest.json', JSON.parse(s.manifest));
  w(dir + 'README.md', `# ${s.name} v${s.version}\n\n${s.description}\n\n- 使用场景：${JSON.parse(s.manifest).scenario}\n- 输入：${JSON.parse(s.manifest).input_format}\n- 输出：${JSON.parse(s.manifest).output_format}\n`);
}

// Techniques grouped by category
const byCat = new Map();
for (const t of techniques) {
  if (!byCat.has(t.category)) byCat.set(t.category, []);
  byCat.get(t.category).push(t);
}
w('经验/技法卡.md', '# 写作技法卡\n\n> 共 ' + techniques.length + ' 张，按类别归档。\n\n' +
  [...byCat.entries()].map(([cat, list]) =>
    `## ${cat}\n\n` + list.map(t => `### ${t.title}\n\n${t.content}\n\n适用：${t.applicable || '—'}\n`).join('\n')
  ).join('\n---\n\n'));

// Research sources
w('经验/研究资料.md', '# 研究资料\n\n> 共 ' + research.length + ' 份。只登记链接与要点摘要，不转载原文。\n\n' +
  research.map((r, i) => {
    let findings = r.findings || '';
    try {
      const f = JSON.parse(findings);
      findings = (f.研究任务 ? '研究任务：' + f.研究任务 + '\n' : '') +
        (Array.isArray(f.核心要点) ? f.核心要点.map(x => '- ' + x).join('\n') : findings);
    } catch {}
    return `## ${i + 1}. ${r.name}\n\n- 作者/来源：${r.author || '—'}\n- 链接：${r.source_url || '—'}\n- 授权状态：${r.license_status}（${r.rights_note || '—'}）\n\n${findings}\n`;
  }).join('\n---\n\n'));

// Structured JSON exports
const clean = (rows) => rows.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => !/^(created_at|updated_at)$/.test(k) || typeof r[k] === 'number')));
j('数据导出/novel.json', clean([novel]));
j('数据导出/novel_bibles.json', clean(bible));
j('数据导出/novel_outlines.json', clean(outlines));
j('数据导出/novel_chapters.json', clean(chapters));
j('数据导出/novel_versions.json', clean(versions));
j('数据导出/novel_skills.json', clean(skills));
j('数据导出/novel_techniques.json', clean(techniques));
j('数据导出/novel_research_sources.json', clean(research));
j('数据导出/novel_characters.json', clean(characters));
j('数据导出/novel_annotations.json', clean(annotations));

db.close();
console.log('EXPORT_OK', OUT);
