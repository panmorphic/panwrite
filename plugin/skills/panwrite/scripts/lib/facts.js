'use strict';

// Lists the numbers, names and quotations of a text that appear nowhere in what
// the author supplied or a source record holds. It cannot say that a sentence is
// true; it shows where one came from nowhere.
const fs = require('fs');
const path = require('path');

const WORDS = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((word, value) => [word, value]).concat([['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90], ['hundred', 100], ['half', 0.5], ['dozen', 12]]));
const SCALE = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, mio: 1e6, bn: 1e9, b: 1e9, billion: 1e9 };
const NUMBER = /(?<![\p{L}\p{N}_.-])[+−-]?(\d{1,3}(?:[,\u00a0\u202f\u2009 .']\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)(?:\s?(thousand|million|billion|mio|bn|[kMb](?=[\s$€£.,;)]|$)))?/gu;
// Numbers that only count parts of the document itself.
const LABEL = /(?:\b(?:objective|aim|goal|task|step|phase|part|section|chapter|figure|fig\.?|table|equation|appendix|milestone|deliverable|hypothesis|question|package|level|stage|version|month|year|q)\s*|\b(?:WP|O|T|H|RQ|M|D|P|Q)\.?)$/iu;
const COMMON = new Set('monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december i the a an in on at of for to and or but we our this that these those it its as if when while with by from'.split(' '));
const MEDIA = { docx: 'pandoc', odt: 'pandoc', pptx: null, pdf: 'pdftotext' };

const UNIT = { '€': 'EUR', eur: 'EUR', euro: 'EUR', euros: 'EUR', $: 'USD', usd: 'USD', dollar: 'USD', dollars: 'USD', '£': 'GBP', gbp: 'GBP', pounds: 'GBP', '%': '%', percent: '%', 'per cent': '%' };

/** The currency or percent sign beside a number, or '' where there is none. */
function unitOf(text, match) {
  const after = text.slice(match.index + match[0].length, match.index + match[0].length + 12).match(/^[\s\u00a0\u202f-]?(€|\$|£|%|(?:eur|euros?|usd|dollars?|gbp|pounds|percent|per cent)\b)/iu);
  const before = text.slice(Math.max(0, match.index - 5), match.index).match(/(€|\$|£|\b(?:eur|usd|gbp))\s?$/iu);
  return UNIT[(before ?? after)?.[1].toLowerCase()] ?? '';
}

// 24,000 and 24 000 and 24.000 are one value; 1.5 and 1,5 are one value; 3 million is 3,000,000 and not 3.
function values(text, scale) {
  const digits = text.replace(/[\s\u00a0\u202f\u2009']/gu, '');
  const grouped = /^\d{1,3}(?:[.,]\d{3})+$/u.test(digits);
  const found = [Number(digits.replace(/[,](?=\d{3}(?:\D|$))/gu, '').replace(',', '.'))];
  if (grouped) found.push(Number(digits.replace(/[.,]/gu, '')));
  const factor = SCALE[scale?.toLowerCase()] ?? 1;
  return found.filter(Number.isFinite).map((value) => Number((value * factor).toPrecision(12)));
}

const flat = (text) => text.toLowerCase().replace(/[“”„]/gu, '"').replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ');

/** What the author's material holds, as sets that can be asked. */
function material(files, read) {
  const known = { numbers: new Map(), words: new Set(), text: '', files: 0, unread: [] };
  const count = (value, unit) => known.numbers.set(value, (known.numbers.get(value) ?? new Set()).add(unit));
  for (const file of files) {
    const text = read(file);
    if (text === null) { known.unread.push(file); continue; }
    known.files += 1;
    known.text += ` ${flat(text)}`;
    for (const match of text.matchAll(NUMBER)) for (const value of values(match[1], match[2])) count(value, unitOf(text, match));
    for (const [word] of text.toLowerCase().matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)) {
      known.words.add(word);
      for (const piece of word.split(/['’-]/u)) known.words.add(piece);
      if (word in WORDS) count(WORDS[word], '');
    }
  }
  return known;
}

/** The items of one text that the material does not hold. */
function unsupported(text, known) {
  const out = { numbers: [], names: [], quotations: [] };
  let fence = false;
  text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u, (front) => front.replace(/[^\n]/gu, '')).split('\n').forEach((raw, index) => {
    if (/^\s{0,3}(?:```|~~~)/u.test(raw)) fence = !fence;
    if (fence || /^\s*:::/u.test(raw)) return;
    const line = raw.replace(/`[^`]*`|\$(?!\s)[^$]*?(?<!\s)\$(?!\d)|\{[#.][^}]*\}|\[[^\]]*NEEDED\]/gu, ' ').replace(/\]\([^)]*\)/gu, ']').replace(/https?:\/\/\S+/gu, ' ').replace(/-?@[\w{][\w:.#$%&+?<>~/{}-]*/gu, ' ').replace(/^\s*(?:\d+[.)]|#+)\s/u, ' ');
    const add = (kind, item) => { if (!out[kind].some((entry) => entry.what === item)) out[kind].push({ what: item, line: index + 1, in: raw.trim().slice(0, 160) }); };
    for (const match of line.matchAll(NUMBER)) {
      const [whole, digits, scale] = match;
      if (LABEL.test(line.slice(0, match.index)) && !/^\s?[%€$£]/u.test(line.slice(match.index + whole.length))) continue;
      const units = values(digits, scale).map((value) => known.numbers.get(value)).filter(Boolean);
      const unit = unitOf(line, match);
      if (units.length === 0) add('numbers', whole.trim());
      else if (unit && !units.some((set) => set.has('') || set.has(unit))) add('numbers', `${whole.trim()} ${unit} (the material has it in ${[...units[0]].join(', ')})`);
    }
    for (const [, quoted] of line.replace(/[“”„]/gu, '"').matchAll(/"([^"]{12,})"/gu)) if (!known.text.includes(flat(quoted).replace(/[.,;:]$/u, ''))) add('quotations', quoted);
    if (/^\s{0,3}#/u.test(raw)) return;
    // A name: capitalized or with capitals inside, and not only because it begins a sentence.
    for (const match of line.matchAll(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}]*(?:[-&]?[\p{L}\p{N}]+)*(?:\s+\p{Lu}[\p{L}\p{N}-]*)*/gu)) {
      const begins = /(?:^|[.!?:|*]\s*|^\s*[-*]\s+)["'(*_]*$/u.test(line.slice(0, match.index));
      const words = match[0].split(/\s+/u);
      if (begins && words.length > 1 && COMMON.has(words[0].toLowerCase())) words.shift();
      if (begins && words.length === 1 && !/\p{Lu}.*\p{Lu}/u.test(words[0])) continue;
      const strange = words.filter((word) => !COMMON.has(word.toLowerCase()) && !known.words.has(word.toLowerCase()) && !word.toLowerCase().split('-').every((piece) => known.words.has(piece)));
      if (strange.length) add('names', words.join(' '));
    }
  });
  return out;
}

const SKIP = new Set(['node_modules', 'deliverables', 'paper', 'preview']);
const TEXT = /\.(?:md|markdown|txt|csv|tsv|json|ya?ml|bib|tex|html?|rst|org)$/iu;

/** Files that hold what the author supplied: everything in the project but the text, the plans and what was made from them. */
function supplied(root) {
  const out = [];
  const visit = (folder, depth) => {
    for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true })) {
      const relative = path.posix.join(folder, entry.name);
      if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
      if (entry.isDirectory() && depth < 4) visit(relative, depth + 1);
      else if (entry.isFile() && (TEXT.test(entry.name) || path.extname(entry.name).slice(1).toLowerCase() in MEDIA) && fs.statSync(path.join(root, relative)).size < 8e6) out.push(relative);
    }
  };
  visit('', 0);
  const planning = path.join(root, '.planning');
  const add = (relative) => { if (fs.existsSync(path.join(root, relative))) out.push(relative); };
  for (const name of ['project.json', 'decisions.json']) add(`.planning/${name}`);
  for (const folder of ['sources', 'evidence', 'checkpoints']) if (fs.existsSync(path.join(planning, folder))) for (const name of fs.readdirSync(path.join(planning, folder))) add(`.planning/${folder}/${name}`);
  if (fs.existsSync(path.join(planning, 'sections'))) for (const id of fs.readdirSync(path.join(planning, 'sections'))) for (const name of ['context.md', 'research.md']) add(`.planning/sections/${id}/${name}`);
  return out;
}

/** Checks the named texts of a project; `convert` reads the formats that are no plain text. */
function facts(root, texts, convert) {
  const own = new Set(texts.map((entry) => entry.file));
  const known = material(supplied(root).filter((file) => !own.has(file)), (file) => {
    const program = MEDIA[path.extname(file).slice(1).toLowerCase()];
    return TEXT.test(file) ? fs.readFileSync(path.join(root, file), 'utf8') : program ? convert(program, path.join(root, file)) : null;
  });
  const checked = texts.map(({ file, text }) => ({ file, ...unsupported(text, known) }));
  return { ok: checked.every((entry) => entry.numbers.length + entry.names.length + entry.quotations.length === 0), compared_with: known.files, not_read: known.unread, texts: checked };
}

module.exports = { facts, unsupported, material };
