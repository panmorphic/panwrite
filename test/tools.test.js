'use strict';
// The tools as an agent uses them: targets, facts, bibliography, records, and the files a reader gets.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bib = require('../tools/lib/bib');
const facts = require('../tools/lib/facts');
const targets = require('../tools/lib/target');
const yaml = require('../tools/lib/yaml');
const { program } = require('../tools/lib/document');

const TOOL = path.join(__dirname, '..', 'tools', 'panwrite-tool.js');
const TEMPLATES = path.join(__dirname, '..', 'protocol', 'project', 'templates');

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
  const record = (name) => JSON.parse(fs.readFileSync(path.join(TEMPLATES, `${name}.json`), 'utf8'));
  const [manifest, section, source, evidence] = ['manifest', 'section', 'source', 'evidence'].map(record);
  const root = folder(t, { '.planning/project.json': manifest, '.planning/config.json': record('config'), [`.planning/sources/${source.id}.json`]: source, [`.planning/evidence/${evidence.id}.json`]: { ...evidence, invented: true } });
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
