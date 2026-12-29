#!/usr/bin/env node
'use strict';

// The one command PanWrite asks an agent to run:
//   node <skill>/scripts/panwrite-tool.js <command> [arguments]
// Each command prints one JSON document. A failure prints {"error": "..."} on
// stderr and exits 1, a network command past its --timeout exits 124.
// `effects` is what a command may do; network.* is refused with --offline or
// PANWRITE_TOOL_OFFLINE=1, and in a confidential project until the author has
// seen the exact words that leave the machine (--author-approved).
const fs = require('fs');
const path = require('path');

const COMMANDS = [
  { command: 'status', usage: 'status [<section>]', about: 'The project on one page: sections with words and plan, open questions, and the next action with its reason. With a section: whether its text may be written, and what is missing.', options: [], effects: ['filesystem.read'] },
  { command: 'answer', usage: 'answer <checkpoint> --option=<id>|--done|--drop [--note=<text>]', about: 'Record what the author answered to a checkpoint, with the hash of the file they were asked about. approve links a plan, accept completes a section.', options: ['option', 'done', 'drop', 'note'], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'measure', usage: 'measure', about: 'Count the words of every section and write the counts into the records.', options: [], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'archive', usage: 'archive [<name>] [--compare|--restore]', about: 'Keep an exact copy of the project with hashes; checkpoints/<name> for a saved version. Without a name: list them. --compare shows what differs from now, --restore brings the files back and keeps the present ones first.', options: ['compare', 'restore'], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'target', usage: 'target [<id or file>] [--part=<document>/<part>] [--use]', about: 'Rules of a call or venue: list the shipped ones, show one, or copy it into the project as target.yaml with --use. Without an id in a project: show its target.yaml. With --part: one part with its document and its readers.', options: ['part', 'use'], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'render', usage: 'render [<file.md> ...] [--to=pdf,docx,pptx,latex,txt] [--document=<id>] [--target=<file>] [--title=<text>] [--author=<text>] [--bib=<file>] [--engine=latex|web] [--out=<folder>]', about: 'Make the files a reader gets from the project\'s sections (or from the named files) and check each PDF against the target.', options: ['to', 'document', 'target', 'title', 'author', 'bib', 'engine', 'out'], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'check', usage: 'check <file.pdf> [--document=<id>] [--target=<file>]', about: 'Check any PDF, also one made in Word, against the target: pages per part, margins, fonts, links, open marks.', options: ['document', 'target'], effects: ['filesystem.read'] },
  { command: 'print', usage: 'print <page.html>', about: 'Print an HTML page such as a poster to PDF at its own @page size.', options: [], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'compile', usage: 'compile <main.tex>', about: 'Compile a LaTeX project with its bibliography and list errors by line.', options: [], effects: ['filesystem.read', 'filesystem.write'] },
  { command: 'word-edits', usage: 'word-edits <returned.docx> [--against=<sent.docx>]', about: 'What a colleague changed in a Word file: tracked changes, comments, and changes made without tracking.', options: ['against'], effects: ['filesystem.read'] },
  { command: 'facts', usage: 'facts [<section or file.md> ...] [--all]', about: 'Numbers, names and quotations in the text that appear in nothing the author supplied and in no source record.', options: ['all'], effects: ['filesystem.read'] },
  { command: 'validate', usage: 'validate', about: 'Check every record of the project against its schema, and the links and sums between them.', options: [], effects: ['filesystem.read'] },
  { command: 'bib-check', usage: 'bib-check [--bib=<file.bib>]', about: 'Citations in the text against the bibliography and the source records: missing, doubled, incomplete, not verified, never cited.', options: ['bib'], effects: ['filesystem.read'] },
  { command: 'bib-verify', usage: 'bib-verify [--bib=<file.bib>] [--all] [--timeout=<seconds>]', about: 'Compare the cited entries (with --all, every entry) with the public indexes through PanCite: does the work exist, are its details right, was it retracted.', options: ['bib', 'all', 'timeout'], effects: ['filesystem.read', 'network.search'] },
  { command: 'bib-index', usage: 'bib-index <file.bib> [--key=<key>] [--query=<text>]', about: 'Entries of a bibliography, one entry, or a search in it.', options: ['key', 'query'], effects: ['filesystem.read'] },
  { command: 'bib-format', usage: 'bib-format <file.bib> --key=<key> [--style=bibtex|al-folio]', about: 'One entry in clean BibTeX. Nothing is added; missing fields are listed.', options: ['key', 'style'], effects: ['filesystem.read'] },
  { command: 'bib-impact', usage: 'bib-impact <file.bib> [--timeout=<seconds>]', about: 'Citation counts of the entries, through PanCite.', options: ['timeout'], effects: ['filesystem.read', 'network.search'] },
  { command: 'citation-search', usage: 'citation-search --query=<text> [--providers=<ids>] [--limit=<1-25>] [--year=<yyyy>] [--timeout=<seconds>]', about: 'Search scholarly indexes through PanCite. Results are candidates, not verified sources.', options: ['query', 'providers', 'limit', 'year', 'timeout'], effects: ['network.search'] }
];
const FLAGS = new Set(['use', 'all', 'done', 'drop', 'compare', 'restore', 'offline', 'author-approved', 'help']);
const LIMITS = { query: 512, note: 4000, path: 4096, results: 25, seconds: 600 };

class Refusal extends Error {}

function parseArguments(argv) {
  const flags = new Map();
  const positional = [];
  for (const argument of argv) {
    const match = /^--([a-z-]+)(?:=([\s\S]*))?$/u.exec(argument);
    if (argument === '-h') flags.set('help', true);
    else if (!match) positional.push(argument);
    else if (match[2] === undefined && !FLAGS.has(match[1])) throw new Refusal(`${argument} needs a value: --${match[1]}=<value>`);
    else if (flags.has(match[1])) throw new Refusal(`--${match[1]} is given twice`);
    else flags.set(match[1], match[2] ?? true);
  }
  return { flags, positional };
}

function text(flags, name, required = false) {
  const value = flags.get(name);
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || value.trim() === '') throw new Refusal(`missing --${name}`);
  const limit = LIMITS[name] ?? LIMITS.query;
  if (value.length > limit) throw new Refusal(`--${name} exceeds ${limit} characters`);
  return value;
}

function number(flags, name, fallback, min, max) {
  if (!flags.has(name)) return fallback;
  const value = /^\d+$/u.test(flags.get(name)) ? Number(flags.get(name)) : NaN;
  if (!(value >= min && value <= max)) throw new Refusal(`--${name} must be a whole number from ${min} to ${max}`);
  return value;
}

function oneOf(flags, name, values, fallback) {
  const value = flags.get(name) ?? fallback;
  if (!values.includes(value)) throw new Refusal(`--${name} must be one of ${values.join(', ')}`);
  return value;
}

function file(value) {
  if (typeof value !== 'string' || value.trim() === '') throw new Refusal('missing file');
  if (value.length > LIMITS.path) throw new Refusal(`file path exceeds ${LIMITS.path} characters`);
  if (/^(?:project|panwrite|protocol):\/\//u.test(value)) throw new Refusal(`${value} is a logical address; pass the path of the file, such as paper/introduction.md`);
  let real;
  try { real = fs.realpathSync(value); } catch { throw new Refusal(`file not found: ${value}`); }
  if (!fs.statSync(real).isFile()) throw new Refusal(`not a regular file: ${value}`);
  return value;
}

const read = (value) => fs.readFileSync(file(value), 'utf8');

// A hung connection cannot keep the process alive past its limit.
function withTimeout(promise, seconds, command) {
  const timer = setTimeout(() => {
    process.stderr.write(`${JSON.stringify({ error: `${command} timed out after ${seconds} s` })}\n`);
    process.exit(124);
  }, seconds * 1000);
  return promise.finally(() => clearTimeout(timer));
}

function entryOf(list, key) {
  const matches = list.filter((entry) => entry.key === key);
  if (matches.length === 0) throw new Refusal(`citation key not found: ${key}`);
  if (matches.length > 1) throw new Refusal(`${key} is in the file ${matches.length} times, on lines ${matches.map((entry) => entry.line).join(', ')}; remove one first`);
  return matches[0];
}

// The texts of a project: all written sections, or the named sections and files.
function texts(root, names = []) {
  const sections = require('./lib/document').sectionsOf(root).filter((section) => section.file);
  const relative = (name) => path.relative(root, path.resolve(name)).split(path.sep).join('/');
  if (names.length === 0) return sections.map((section) => ({ file: relative(section.file), text: section.text }));
  return names.map((name) => {
    const section = sections.find((entry) => entry.id === name);
    return section ? { file: relative(section.file), text: section.text } : { file: relative(file(name)), text: read(name) };
  });
}

function targetOf(flags) {
  const targets = require('./lib/target');
  const { projectRoot } = require('./lib/document');
  const target = flags.has('target') ? targets.read(file(flags.get('target'))) : targets.ofProject(projectRoot());
  if (!target) throw new Refusal('no target.yaml in this project; name one with --target=<file>, or copy one in with: target <id> --use');
  return target;
}

const RUN = {
  status: ({ positional: [section] }) => require('./lib/status').status(require('./lib/document').projectRoot(), section),
  answer({ flags, positional: [checkpoint] }) {
    if (!checkpoint) throw new Refusal('name the checkpoint');
    if (['option', 'done', 'drop'].filter((name) => flags.has(name)).length !== 1) throw new Refusal('give exactly one of --option=<id>, --done and --drop');
    return require('./lib/record').answer(require('./lib/document').projectRoot(), checkpoint, { option: text(flags, 'option'), outcome: flags.has('drop') ? 'waived' : 'done', note: text(flags, 'note') });
  },
  measure: () => require('./lib/record').measure(require('./lib/document').projectRoot()),
  archive({ flags, positional: [name] }) {
    const [record, root] = [require('./lib/record'), require('./lib/document').projectRoot()];
    if (!name) return { archives: record.archives(root) };
    return flags.has('compare') || flags.has('restore') ? record.compare(root, name, { restore: flags.has('restore') }) : record.archive(root, name);
  },
  target({ flags, positional: [name] }) {
    const targets = require('./lib/target');
    const root = require('./lib/document').projectRoot();
    if (flags.has('use')) {
      if (!name) throw new Refusal('name the target to use');
      return { copied_to: path.join(root, targets.FILE), ...overview(targets, targets.use(name, root)) };
    }
    const target = name ? targets.read(targets.shipped().some((entry) => entry.id === name) ? targets.pathOf(name) : file(name)) : targets.ofProject(root);
    if (flags.has('part')) return partOf(measured(targets, target ?? targetOf(flags)), text(flags, 'part', true));
    return target ? overview(targets, target) : { shipped: targets.shipped(), own: 'Any other call or venue: copy a shipped file to target.yaml and change it to the rules in the call document.' };
  },
  render({ flags, positional }) {
    return require('./lib/document').render({
      files: positional.map(file), document: text(flags, 'document'), target: flags.get('target'), title: text(flags, 'title'), author: text(flags, 'author'),
      formats: text(flags, 'to')?.split(',').map((format) => format.trim()), bibliography: flags.get('bib'), out: flags.get('out'),
      engine: flags.has('engine') ? oneOf(flags, 'engine', ['latex', 'web']) : undefined
    });
  },
  check({ flags, positional: [pdf] }) {
    const { run, program, PROGRAMS } = require('./lib/document');
    const target = targetOf(flags);
    const name = flags.get('document') ?? path.basename(file(pdf)).replace(/\.\w+$/u, '');
    const document = target.documents.find((entry) => entry.id === name) ?? (target.documents.length === 1 ? target.documents[0] : null);
    if (!document) throw new Refusal(`which document is this? --document=${target.documents.map((entry) => entry.id).join('|')}`);
    const report = require('./lib/check').check({ document, pdf, run, missingProgram: program('pdftohtml') ? null : PROGRAMS.pdftohtml.install });
    return { ok: !report.findings.some((finding) => finding.severity === 'error'), document: document.id, ...report };
  },
  print: ({ positional: [page] }) => require('./lib/document').print(file(page)),
  compile: ({ positional: [tex] }) => require('./lib/document').compile(file(tex)),
  'word-edits': ({ flags, positional: [docx] }) => require('./lib/document').review(file(docx), flags.has('against') ? file(flags.get('against')) : undefined),
  facts({ flags, positional }) {
    const { projectRoot, convert } = require('./lib/document');
    if (positional.length === 0 && !flags.has('all')) throw new Refusal('name the section or file to look at, or use --all');
    const root = projectRoot();
    return require('./lib/facts').facts(root, texts(root, positional), convert);
  },
  validate: () => require('./lib/project').validate(require('./lib/document').projectRoot()),
  'bib-check'({ flags }) {
    const { projectRoot, bibFiles, sourcesOf } = require('./lib/document');
    const root = projectRoot();
    return require('./lib/bib').check(root, texts(root), bibFiles(root, flags.get('bib')), sourcesOf(root));
  },
  async 'bib-verify'({ flags }) {
    const { projectRoot, bibFiles } = require('./lib/document');
    const [bib, pancite, root] = [require('./lib/bib'), require('./lib/pancite-client'), projectRoot()];
    const files = bibFiles(root, flags.get('bib'));
    if (files.length === 0) throw new Refusal('no .bib file in this project; name one with --bib=<file.bib>');
    const list = files.flatMap((name) => bib.entries(fs.readFileSync(name, 'utf8')));
    const cited = flags.has('all') ? null : new Set(texts(root).flatMap((entry) => bib.citations(entry.text)).map((use) => use.key));
    const chosen = cited ? list.filter((entry) => cited.has(entry.key)) : list;
    if (chosen.length === 0) throw new Refusal('the text cites no entry of this bibliography; check every entry with --all');
    const seconds = number(flags, 'timeout', 180, 1, LIMITS.seconds);
    return bib.verify(chosen, { limits: pancite.MAX_CHECK, ask: (bibliography) => pancite.check(bibliography, { timeoutSeconds: seconds }), onProgress: (done, total) => process.stderr.write(`bib-verify: ${done}/${total}\n`) });
  },
  'bib-index'({ flags, positional: [source] }) {
    const bib = require('./lib/bib');
    const list = bib.entries(read(source));
    if (flags.has('key')) return { key: text(flags, 'key', true), entry: entryOf(list, flags.get('key')).text };
    if (flags.has('query')) return bib.search(list, text(flags, 'query', true));
    return { entries: list.map(bib.row), doubled: bib.doubled(list) };
  },
  'bib-format'({ flags, positional: [source] }) {
    const bib = require('./lib/bib');
    const style = oneOf(flags, 'style', ['bibtex', 'al-folio'], 'bibtex');
    const entry = entryOf(bib.entries(read(source)), text(flags, 'key', true));
    return { key: entry.key, style, formatted: bib.format(entry, style), missing: bib.missing(entry) };
  },
  'bib-impact'({ flags, positional: [source] }) {
    // PanCite paces Semantic Scholar at one call a second, so a batch of 25 needs longer than a search.
    const seconds = number(flags, 'timeout', 90, 1, LIMITS.seconds);
    const onProgress = (done, total) => process.stderr.write(`bib-impact: ${done}/${total} entries queried\n`);
    return withTimeout(require('./lib/analyze-impact').analyze(file(source), { onProgress, timeoutSeconds: seconds }), seconds, 'bib-impact');
  },
  'citation-search'({ flags }) {
    const seconds = number(flags, 'timeout', 20, 1, LIMITS.seconds);
    return withTimeout(require('./lib/pancite-client').search(text(flags, 'query', true), {
      providers: flags.has('providers') ? flags.get('providers').split(',').map((entry) => entry.trim()) : undefined, timeoutSeconds: seconds,
      limit: number(flags, 'limit', 10, 1, LIMITS.results), year: flags.has('year') ? number(flags, 'year', null, 1000, 2200) : undefined
    }), seconds, 'citation-search');
  }
};

/** A target with the words that fit into each part. */
function measured(targets, target) {
  return {
    ...target,
    documents: target.documents.map((document) => ({
      ...document,
      ...(document.form || document.slides ? {} : { words_per_page: targets.wordsPerPage(document) }),
      parts: document.parts.map((part) => ({ outline_part: `${document.id}/${part.id}`, ...part, ...(part.max_pages && !document.form ? { about_words: part.max_pages * targets.wordsPerPage(document) } : part.max_characters ? { about_words: Math.floor(part.max_characters / 6.8) } : {}) }))
    }))
  };
}

/** The target on one page: every part with its limit first, the questions and hints of a part only with --part. */
function overview(targets, target) {
  const { documents, notes, examples, attachments, fields, ...rest } = measured(targets, target);
  return {
    id: rest.id, title: rest.title, deadline: rest.deadline, rules_checked: rest.checked,
    documents: documents.map(({ parts, page, text: type, ...document }) => ({
      ...document, paper: page.size, font: `${type.font} ${type.size} pt`,
      parts: parts.map(({ guide, ask, works, fails, id, ...part }) => part)
    })),
    more: 'target --part=<outline_part> gives the guide, the questions for the author, what works there and who reads it',
    fields, notes, examples, attachments, readers: rest.review?.readers.map((reader) => reader.who)
  };
}

/** What somebody who works on one part needs of the target. */
function partOf({ id, title, documents, review }, name) {
  const [document, part] = documents.flatMap((entry) => entry.parts.map((item) => [entry, item])).find(([, item]) => item.outline_part === name) ?? [];
  if (!part) throw new Refusal(`no part ${name}; use one of ${documents.flatMap((entry) => entry.parts.map((item) => item.outline_part)).join(', ')}`);
  const { parts, page, ...rules } = document;
  const readers = (review?.readers ?? []).filter((reader) => !reader.reads || reader.reads.includes(document.id));
  return { target: id, title, document: { ...rules, paper: page.size }, other_parts: parts.filter((item) => item !== part).map((item) => item.title), part, readers, ...(review?.not_judged ? { not_judged: review.not_judged } : {}) };
}

// In a project its author marked confidential, no words leave the machine that the author has not read.
function confidential() {
  const root = require('./lib/document').projectRoot();
  try {
    return JSON.parse(fs.readFileSync(path.join(root, '.planning/config.json'), 'utf8')).privacy?.confidential === true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw new Refusal(`.planning/config.json cannot be read, so it is unknown whether this project is confidential: ${error.message}`);
  }
}

async function main(argv) {
  const { flags, positional } = parseArguments(argv);
  const [command, ...rest] = positional;
  if (!command || command === 'list') return { tool: 'panwrite-tool', commands: COMMANDS };
  const declared = COMMANDS.find((entry) => entry.command === command);
  if (!declared) throw new Refusal(`unknown command: ${command}; run list for the commands`);
  if (flags.has('help')) return declared;
  for (const name of flags.keys()) if (!declared.options.includes(name) && !['offline', 'author-approved'].includes(name)) throw new Refusal(`unknown --${name} for ${command}: ${declared.usage}`);
  if (rest.length > ({ render: 200, facts: 200, validate: 0, measure: 0, 'bib-check': 0, 'bib-verify': 0, 'citation-search': 0 }[command] ?? 1)) throw new Refusal(`too many arguments: ${declared.usage}`);
  if (declared.effects.some((effect) => effect.startsWith('network.'))) {
    if (flags.has('offline') || /^(?:1|true)$/u.test(process.env.PANWRITE_TOOL_OFFLINE ?? '')) throw new Refusal(`${command} is refused in offline mode: it sends data to outside services`);
    if (!flags.has('author-approved') && confidential()) throw new Refusal(`this project is confidential: show the author the exact words ${command} would send and to whom, and repeat the command with --author-approved only after their yes to these words`);
  }
  return RUN[command]({ flags, positional: rest });
}

module.exports = { COMMANDS };

if (require.main === module) {
  main(process.argv.slice(2)).then((result) => process.stdout.write(`${JSON.stringify(result, null, 2)}\n`), (error) => {
    process.stderr.write(`${JSON.stringify({ error: error?.message ?? String(error) })}\n`);
    process.exit(error?.code === 'PANWRITE_TIMEOUT' ? 124 : 1);
  });
}
