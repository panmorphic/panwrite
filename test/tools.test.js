'use strict';
// The tools as an agent uses them: targets, facts, bibliography, records, and the files a reader gets.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bib = require('../plugin/skills/panwrite/scripts/lib/bib');
const facts = require('../plugin/skills/panwrite/scripts/lib/facts');
const targets = require('../plugin/skills/panwrite/scripts/lib/target');
const yaml = require('../plugin/skills/panwrite/scripts/lib/yaml');
const { program } = require('../plugin/skills/panwrite/scripts/lib/document');

const SKILL = path.join(__dirname, '../plugin/skills/panwrite');
const TOOL = path.join(SKILL, 'scripts/panwrite-tool.js');
const EXAMPLE = (name) => JSON.parse(fs.readFileSync(path.join(SKILL, `assets/records/${name}.json`), 'utf8'));

function folder(t, files = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'panwrite-tools-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return root;
}

function tool(root, ...args) {
  const run = spawnSync(process.execPath, [TOOL, ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, PANWRITE_TOOL_OFFLINE: '' } });
  return run.status === 0 ? JSON.parse(run.stdout) : { failed: JSON.parse(run.stderr.trim().split('\n').at(-1)).error };
}

test('every shipped target loads, says when it was checked, and gives each written part a home', () => {
  const list = targets.shipped();
  assert.ok(list.length >= 4);
  for (const { id, checked } of list) {
    assert.match(String(checked), /^\d{4}-\d{2}-\d{2}$/, id);
    const target = targets.read(targets.pathOf(id));
    for (const document of target.documents) assert.ok(document.parts.length > 0, `${id}/${document.id}`);
    assert.ok(target.review.readers.every((reader) => reader.who && reader.criteria.length > 0), id);
  }
  assert.throws(() => targets.resolve({ schema: 'panwrite.target/v1', documents: [{ id: 'a', parts: [{ id: 'x', title: 'X', max_page: 3 }] }] }, 't'), /unknown key: max_page/);
});

test('the YAML reader takes what targets use and refuses the rest', () => {
  assert.deepEqual(yaml.parse('a: {b: 1, c: [x, "y, z"]}\nlist:\n  - id: one\n    text: |\n      two\n      lines\n  - plain # note\n'), { a: { b: 1, c: ['x', 'y, z'] }, list: [{ id: 'one', text: 'two\nlines' }, 'plain'] });
  assert.throws(() => yaml.parse('a: &x 1\nb: *x\n'));
});

test('facts lists numbers, names and quotations the material does not hold', () => {
  const known = facts.material(['notes'], () => 'We asked 24,000 euros for 3 staff; the prize was $305,000. Ada Lovelace said "the engine weaves algebraic patterns". Growth was 12%.');
  const numbers = (text) => facts.unsupported(text, known).numbers.map((item) => item.what);
  assert.deepEqual(numbers('It costs 24 000 €, or EUR 24.000, for three staff.'), []);
  assert.deepEqual(numbers('It costs $24,000 and $30,000.'), ['24,000 USD (the material has it in EUR)', '30,000']);
  assert.deepEqual(numbers('It costs 24 million euros. Growth was 12 percent.'), ['24 million']);
  const found = facts.unsupported('Ada Lovelace met Grace Hopper. She said "the engine thinks for itself today".', known);
  assert.deepEqual(found.names.map((item) => item.what), ['Grace Hopper']);
  assert.equal(found.quotations.length, 1);
});

const REFS = '@string{cacm = "Communications of the ACM"}\n@article{lamport1978, author={Lamport, Leslie}, title={Time, {C}locks}, journal=cacm, year=1978}\n@misc{half2020, title={No {year @ all}}}\n@misc{unused, title={Unused}, author={X}, year={2001}}\n';

test('the bibliography is read, checked against the text, and asked about only once more', async (t) => {
  const [first] = bib.entries(REFS);
  assert.equal(first.fields.journal, 'Communications of the ACM');
  assert.match(bib.format(first, 'bibtex'), /journal\s*=\s*\{Communications of the ACM\}/);
  const root = folder(t, { 'references.bib': REFS, 'text.md': 'As shown [@lamport1978; @half2020] and @nobody2022, not a@b.org.\n' });
  const report = bib.check(root, [{ file: 'text.md', text: fs.readFileSync(path.join(root, 'text.md'), 'utf8') }], [path.join(root, 'references.bib')], [{ citation_key: 'lamport1978', status: 'verified' }]);
  assert.equal(report.ok, false);
  assert.deepEqual(report.not_in_bibliography, [{ key: 'nobody2022', where: ['text.md:1'] }]);
  assert.deepEqual(report.not_verified.map((entry) => entry.key), ['half2020']);
  assert.deepEqual(report.never_cited, ['unused']);
  const calls = [];
  const verified = await bib.verify(bib.entries(REFS), { limits: { entries: 2, bytes: 1e6 }, ask: async (text) => {
    const keys = bib.entries(text).map((entry) => entry.key);
    calls.push(keys);
    return { results: keys.map((key) => ({ key, status: key === 'half2020' ? 'not_found' : key === 'unused' && calls.length < 3 ? 'unavailable' : 'verified', fields: { year: 'unknown' }, candidates: [] })) };
  } });
  assert.deepEqual(calls, [['lamport1978', 'half2020'], ['unused'], ['unused']]);
  assert.deepEqual([verified.ok, verified.counts, verified.look_at.map((entry) => entry.key)], [false, { verified: 2, not_found: 1 }, ['half2020']]);
  assert.deepEqual(verified.verified[0].not_confirmed, ['year']);
  // An entry nobody closed hides none of those after it, and each batch carries the file's @string lines.
  const broken = `@misc{open2020, title={Never closed, year={2020}\n${REFS}`;
  assert.deepEqual(bib.entries(broken).map(({ key, unclosed }) => [key, unclosed]), [['open2020', true], ['lamport1978', false], ['half2020', false], ['unused', false]]);
  await bib.verify(bib.entries(broken), { limits: { entries: 1, bytes: 1e6 }, ask: async (text) => {
    assert.match(text, /^@string\{cacm/);
    return { results: [] };
  } });
});

test('the example records are a valid project, and a broken one is named', (t) => {
  const [manifest, section, source, evidence] = ['manifest', 'section', 'source', 'evidence'].map(EXAMPLE);
  const root = folder(t, { '.planning/project.json': manifest, '.planning/config.json': EXAMPLE('config'), [`.planning/sources/${source.id}.json`]: source, [`.planning/evidence/${evidence.id}.json`]: { ...evidence, invented: true } });
  const { problems } = tool(root, 'validate');
  assert.ok(problems.some((entry) => entry.file.includes(evidence.id) && /invented/.test(entry.what)), JSON.stringify(problems));
  assert.ok(!problems.some((entry) => /project\.json|config\.json|sources/.test(entry.file) && !/links/.test(entry.what)), JSON.stringify(problems));
  assert.ok(section.id);
});

test('nothing goes out offline, or from a confidential project without the author', (t) => {
  const root = folder(t, { '.planning/config.json': { privacy: { confidential: true, models: ['local'] } } });
  assert.match(tool(root, 'citation-search', '--query=secret').failed, /confidential.*exact words/);
  assert.match(tool(root, 'citation-search', '--query=x', '--author-approved', '--offline').failed, /offline/);
  assert.match(tool(root, 'nonsense').failed, /unknown command/);
  assert.match(tool(root, 'render', '--tto=pdf').failed, /unknown --tto/);
});

const has = (...names) => names.every((name) => program(name));
const project = (target, sections) => ({
  'target.yaml': fs.readFileSync(targets.pathOf(target), 'utf8'), 'references.bib': REFS,
  '.planning/project.json': { id: 'lab', title: 'Logging without the flush' }, '.planning/structure/outline.json': { sections: sections.map(([id, title, part]) => ({ id, title, part })) },
  ...Object.fromEntries(sections.map(([id, title, , text]) => [`paper/${id}.md`, `# ${title}\n\n${text}\n`]))
});

test('sections become Word and LaTeX files, and the check names what is missing', { skip: !has('pandoc') && 'pandoc is not installed' }, (t) => {
  const [part] = targets.read(targets.pathOf('grant-proposal')).documents.find((entry) => entry.id === 'full').parts;
  const again = 'Nobody can say which failures a given machine will survive.';
  const root = folder(t, project('grant-proposal', [['idea', 'Idea', 'short/idea', again], ['plan', part.title, `full/${part.id}`, 'We build on clocks [@lamport1978] and @ghost2020. The team has [TEAM SIZE NEEDED]. ' + again]]));
  const { documents: [made] } = tool(root, 'render', '--document=full', '--to=docx,latex');
  assert.deepEqual(made.failed, []);
  assert.ok(made.files.some((file) => file.endsWith('.docx')) && made.files.some((file) => file.endsWith('main.tex')), JSON.stringify(made.files));
  assert.ok(made.findings.some((finding) => /ghost2020/.test(finding.what)), JSON.stringify(made.findings));
  assert.ok(made.findings.some((finding) => /repeats 1 sentence of short\/idea/.test(finding.what)), JSON.stringify(made.findings));
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'deliverables/full/check.json'), 'utf8')).schema, 'panwrite.check/v1');
});

test('a talk becomes slides also beside a target, and Word edits come back', { skip: !has('pandoc') && 'pandoc is not installed' }, (t) => {
  const root = folder(t, { ...project('grant-proposal', []), 'talk.md': '## First point\n\n- One\n\n## Second point\n\n- Two\n', 'letter.md': 'The first sentence stays. The second sentence goes.\n', 'letter2.md': 'The first sentence stays. A new sentence comes.\n' });
  assert.deepEqual(tool(root, 'render', 'talk.md', '--to=pptx').documents[0].files, ['deliverables/talk/talk.pptx']);
  for (const name of ['letter', 'letter2']) assert.equal(spawnSync('pandoc', [`${name}.md`, '-o', `${name}.docx`], { cwd: root }).status, 0);
  assert.match(JSON.stringify(tool(root, 'word-edits', 'letter2.docx', '--against=letter.docx')), /A new sentence comes/);
});

test('a PDF is measured against the limits of its parts', { skip: !(has('pandoc', 'pdftohtml') && (has('chrome') || has('pdflatex'))) && 'needs pandoc, poppler and a PDF engine' }, (t) => {
  const target = targets.read(targets.pathOf('grant-proposal'));
  const full = target.documents.find((entry) => entry.id === 'full');
  const root = folder(t, project('grant-proposal', [['plan', full.parts[0].title, `full/${full.parts[0].id}`, 'Every commit waits for the flush, and the wait grows with the load. '.repeat(1100)]]));
  const { documents: [made] } = tool(root, 'render', '--document=full', '--to=pdf');
  assert.deepEqual(made.failed, []);
  assert.ok(made.pages > 7, `${made.pages} pages`);
  assert.ok(made.findings.some((finding) => finding.severity === 'error' && /page/.test(finding.what)), JSON.stringify(made.findings));
});

test('a project goes from its outline to an archive, and an approval holds only for the plan the author saw', (t) => {
  const [example, project_id] = [EXAMPLE('section'), EXAMPLE('manifest').id];
  const outline = EXAMPLE('outline');
  outline.sections = [{ ...outline.sections[0], id: 'idea', title: 'Idea', claim_ids: ['claim-fast'], word_target: 6000 }];
  const root = folder(t, { '.planning/project.json': EXAMPLE('manifest'), '.planning/config.json': EXAMPLE('config'), '.planning/state.json': EXAMPLE('state'), '.planning/decisions.json': EXAMPLE('decisions'), '.planning/structure/outline.json': outline });
  let clock = Date.now() - 3_600_000;
  const write = (name, content) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), typeof content === 'string' ? content : JSON.stringify(content));
    fs.utimesSync(path.join(root, name), new Date(clock += 10_000), new Date(clock));
  };
  const read = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
  const update = (name, change) => write(name, { ...read(name), ...change });
  const next = () => tool(root, 'status').next.action;
  const check = (id, action_id, subject_uri, status = 'passed') => write(`.planning/validations/${id}.json`, { ...EXAMPLE('validation'), id, action_id, subject_uri, status });
  const ask = (id, scope_uri, options) => write(`.planning/checkpoints/${id}.json`, { ...EXAMPLE('checkpoint'), id, scope_uri, status: 'pending', blocking: true, kind: 'decision', resolution: undefined, options: options.map((name) => ({ id: name, label: name, implication: name })) });
  const answer = (id, option) => { const done = tool(root, 'answer', id, `--option=${option}`); clock = Date.now(); return done; };
  const record = '.planning/sections/idea/section.json';

  assert.equal(next(), 'create-outline');
  write(record, { ...example, id: 'idea', title: 'Idea', status: 'not-started', word_target: 6000, claims: [{ ...example.claims[0], id: 'claim-fast', evidence_uris: [] }], artifacts: { plans: [], reviews: [] } });
  assert.equal(next(), 'discuss-section');
  write('.planning/sections/idea/context.md', '## Points\n\nP1 It is fast.\n');
  assert.equal(next(), 'research-gap');
  write('.planning/sections/idea/research.md', 'Smith agrees.\n');
  write('.planning/sources/smith.json', { ...EXAMPLE('source'), id: 'smith', status: 'verified' });
  write('.planning/evidence/e-smith.json', { ...EXAMPLE('evidence'), id: 'e-smith', source_uri: 'project://sources/smith', claim_id: 'claim-fast', relation: 'supports', inspection_depth: 'full-text' });
  assert.equal(next(), 'research-gap');
  update(record, { claims: [{ ...read(record).claims[0], evidence_uris: ['project://evidence/e-smith'] }] });
  assert.equal(next(), 'plan-section');

  const plan = '.planning/sections/idea/plans/plan-1.md';
  write(plan, 'Say that it is fast (P1).\n');
  ask('approve-plan-1', 'project://sections/idea/plans/plan-1', ['approve', 'revise', 'reject']);
  assert.deepEqual([next(), tool(root, 'status', 'idea').may_be_written], ['check-todos', false]);
  assert.match(tool(root, 'answer', 'approve-plan-1', '--option=maybe').failed, /approve, revise, reject/);
  assert.equal(answer('approve-plan-1', 'approve').next.action, 'write-section');
  assert.deepEqual([tool(root, 'status', 'idea').may_be_written, read(record).artifacts.plans], [true, ['project://sections/idea/plans/plan-1']]);
  assert.match(tool(root, 'answer', 'approve-plan-1', '--option=reject').failed, /already resolved/);
  fs.appendFileSync(path.join(root, plan), 'And that it is cheap.\n');
  assert.match(tool(root, 'status', 'idea').missing[0], /plan changed after the author approved it/);
  write(plan, 'Say that it is fast (P1).\n');
  assert.equal(next(), 'write-section');

  clock = Date.now();
  write('paper/idea.md', '# Idea\n\nIt is fast [@smith].\n');
  assert.match(tool(root, 'status').next.why, /not measured and recorded/);
  check('v-write', 'write-section', 'project://paper/idea');
  update(record, { status: 'reviewing' });
  assert.equal(tool(root, 'measure').words, 3);
  assert.deepEqual([read(record).word_count, read('.planning/state.json').progress.word_count], [3, 3]);
  assert.equal(next(), 'review-section');
  check('v-review', 'review-section', 'project://paper/idea.md', 'issues-found');
  assert.equal(next(), 'verify-work');
  check('v-accept-1', 'verify-work', 'project://sections/idea');
  ask('accept-1', 'project://validations/v-accept-1', ['accept', 'revise']);
  assert.equal(answer('accept-1', 'revise').next.action, 'plan-revision');
  check('v-accept-2', 'verify-work', 'project://sections/idea');
  ask('accept-2', 'project://validations/v-accept-2', ['accept', 'revise']);
  assert.equal(answer('accept-2', 'accept').next.action, 'make-document');
  assert.deepEqual([read(record).status, read('.planning/state.json').progress.sections_complete], ['complete', 1]);
  write('deliverables/full/check.json', {});
  assert.equal(next(), 'audit-milestone');
  check('v-audit', 'audit-milestone', 'project://manifest');
  assert.equal(next(), 'submit-milestone');

  assert.ok(tool(root, 'archive', 'as-sent').files > 10);
  assert.match(tool(root, 'archive', 'as-sent').failed, /exists/);
  assert.match(tool(root, 'archive', 'recovery').failed, /no archive name/);
  check('v-sent', 'submit-milestone', 'project://manifest');
  assert.equal(next(), null);
  write('paper/idea.md', '# Idea\n\nGone.\n');
  assert.ok(tool(root, 'archive', 'as-sent', '--compare').differs.includes('paper/idea.md'));
  const back = tool(root, 'archive', 'as-sent', '--restore');
  assert.match(fs.readFileSync(path.join(root, 'paper/idea.md'), 'utf8'), /It is fast/);
  assert.match(fs.readFileSync(path.join(root, back.kept_before, 'paper/idea.md'), 'utf8'), /Gone/);
  assert.equal(next(), null, 'a restored version is as reviewed as it was');
  assert.deepEqual(tool(root, 'validate').problems.filter(({ file }) => /interactions|checkpoints|state/.test(file)), []);

  write('paper/idea.md', '# Idea\n\nWe ask $50,000 for one year and $60,000 for two, since $x + 1$ holds.\n');
  assert.equal(tool(root, 'status').words, 12);
  update('.planning/structure/outline.json', { sections: ['a', 'b'].map((id, index) => ({ ...outline.sections[0], id, depends_on: ['ba'[index]] })) });
  for (const id of ['a', 'b']) write(`.planning/sections/${id}/section.json`, { ...example, id, status: 'not-started' });
  assert.match(tool(root, 'status').next.why, /each waits for the other/);
  assert.ok(tool(root, 'validate').problems.some(({ what }) => /in a circle/.test(what)));
  write('.planning/project.json', '{');
  assert.match(tool(root, 'status').failed, /not readable JSON/);
});
