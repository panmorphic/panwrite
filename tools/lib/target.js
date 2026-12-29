'use strict';

// A target file states what a call, venue or reader expects of a document:
// parts, limits, page, font, review criteria, and the questions that get the
// content out of the author. PanWrite ships some; `target.yaml` in the project
// is the author's own copy and the one that counts.
const fs = require('fs');
const path = require('path');
const yaml = require('./yaml');

const SHIPPED = ['../../targets', '../../protocol/targets'].map((folder) => path.resolve(__dirname, folder)).find((folder) => fs.existsSync(folder));
const FILE = 'target.yaml';
const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] };
const SLIDE = [720, 405];
const UNIT = { pt: 1, in: 72, cm: 72 / 2.54, mm: 72 / 25.4 };

const KEYS = {
  target: ['schema', 'id', 'title', 'kind', 'checked', 'deadline', 'sources', 'fields', 'notes', 'documents', 'review', 'interview', 'examples', 'attachments', 'brand'],
  document: ['id', 'title', 'form', 'slides', 'template', 'page', 'text', 'header', 'cover', 'cover_page', 'title_block', 'max_pages', 'min_pages', 'counts', 'urls', 'references', 'citation_style', 'latex', 'engine', 'parts'],
  page: ['size', 'top', 'bottom', 'left', 'right', 'numbers'],
  text: ['font', 'allowed', 'size', 'min_size'],
  part: ['id', 'title', 'max_pages', 'suggested_pages', 'max_characters', 'max_words', 'references', 'no_repeat_of', 'guide', 'ask', 'works', 'fails'],
  review: ['scale', 'readers', 'not_judged'],
  reader: ['id', 'who', 'reads', 'criteria'],
  latex: ['class', 'options', 'bibliography_style'],
  brand: ['accent', 'second', 'font']
};

function length(value, label) {
  const match = /^(\d+(?:\.\d+)?)(pt|in|cm|mm)$/u.exec(String(value));
  if (!match) throw new Error(`${label} must be a length such as 2cm or 1in, not ${value}`);
  return Number(match[1]) * UNIT[match[2]];
}

function known(object, kind, label) {
  for (const key of Object.keys(object)) if (!KEYS[kind].includes(key)) throw new Error(`${label} has an unknown key: ${key} (known: ${KEYS[kind].join(', ')})`);
}

/** The target with every default filled in and every length in points. */
function resolve(raw, file) {
  try {
    if (!raw || raw.schema !== 'panwrite.target/v1') throw new Error('schema must be panwrite.target/v1');
    known(raw, 'target', 'the target');
    if (!Array.isArray(raw.documents) || raw.documents.length === 0) throw new Error('documents must list at least one document');
    const names = new Set();
    const documents = raw.documents.map((document) => {
      const label = `document ${document.id}`;
      known(document, 'document', label);
      if (!/^[a-z][a-z0-9-]*$/u.test(document.id ?? '') || names.has(document.id)) throw new Error(`${label} needs its own id in lower case`);
      names.add(document.id);
      const page = document.page ?? {};
      known(page, 'page', `${label} page`);
      const paper = document.slides ? SLIDE : PAPER[page.size ?? 'Letter'];
      if (!paper) throw new Error(`${label} page size must be ${Object.keys(PAPER).join(' or ')}`);
      // A slide's last lines are its footer; a venue's own class sets the margins it wants.
      const usual = (name) => document.slides ? (name === 'bottom' ? '28pt' : '0pt') : document.latex ? '0.5in' : '1in';
      const side = (name) => length(page[name] ?? usual(name), `${label} ${name} margin`);
      const text = document.text ?? {};
      known(text, 'text', `${label} text`);
      if (document.latex) known(document.latex, 'latex', `${label} latex`);
      const ids = new Set();
      const parts = (document.parts ?? []).map((part) => {
        known(part, 'part', `${label} part ${part.id}`);
        if (!/^[a-z][a-z0-9-]*$/u.test(part.id ?? '') || ids.has(part.id)) throw new Error(`${label} part ${part.id} needs its own id in lower case`);
        ids.add(part.id);
        if (typeof part.title !== 'string') throw new Error(`${label} part ${part.id} needs a title`);
        return { ...part, title: String(part.title) };
      });
      for (const id of document.counts ?? []) if (!ids.has(id)) throw new Error(`${label} counts an unknown part: ${id}`);
      return {
        ...document,
        parts,
        page: { width: paper[0], height: paper[1], size: document.slides ? 'widescreen' : page.size ?? 'Letter', top: side('top'), bottom: side('bottom'), left: side('left'), right: side('right'), numbers: page.numbers !== false },
        text: { font: 'Times New Roman', size: 11, ...text }
      };
    });
    if (raw.brand) known(raw.brand, 'brand', 'brand');
    if (raw.review) known(raw.review, 'review', 'review');
    for (const reader of raw.review?.readers ?? []) {
      known(reader, 'reader', 'a reader in review');
      for (const id of reader.reads ?? []) if (!names.has(id)) throw new Error(`a reader in review reads an unknown document: ${id}`);
    }
    return { ...raw, file, fields: raw.fields ?? {}, documents };
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
}

function read(file) {
  let raw;
  try {
    raw = yaml.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${file}: ${error.code === 'ENOENT' ? 'no such file' : error.message}`);
  }
  return resolve(raw, file);
}

function shipped() {
  return fs.readdirSync(SHIPPED).filter((name) => name.endsWith('.yaml')).sort()
    .map((name) => read(path.join(SHIPPED, name)))
    .map(({ id, title, kind, checked, deadline }) => ({ id, title, kind, checked, deadline: deadline ?? null }));
}

/** The project's own target, or null when it has none. */
function ofProject(root) {
  const file = path.join(root, FILE);
  return fs.existsSync(file) ? read(file) : null;
}

const pathOf = (id) => path.join(SHIPPED, `${id}.yaml`);

/** Copies a shipped target into the project, where it becomes the author's to edit. */
function use(id, root) {
  const source = pathOf(id);
  if (!/^[a-z0-9-]+$/u.test(id) || !fs.existsSync(source)) throw new Error(`no target named ${id}; run target without arguments for the list`);
  const file = path.join(root, FILE);
  if (fs.existsSync(file)) throw new Error(`${FILE} is already in this project; edit it, or move it away first`);
  fs.copyFileSync(source, file);
  return read(file);
}

// Words of running text that fit on a page, without figures. Rendered pages of this
// tool hold one character per 0.55 of the font size; scientific English has 6.8
// characters to a word, spaces included (measured on funders' own documents).
function wordsPerPage({ page, text, engine }) {
  const lines = (page.height - page.top - page.bottom) / (text.size * (engine === 'web' && !text.min_size ? 1.38 : 1.15));
  const characters = (page.width - page.left - page.right) / (text.size * 0.55);
  return Math.floor((lines * characters) / 6.8 / 10) * 10;
}

/** Fills {surname} and the like; a field the author left empty stays visible. */
function fill(template, fields) {
  return template.replace(/\{([a-z_]+)\}/gu, (_all, name) => String(fields[name] ?? '').trim() || `[${name.replaceAll('_', ' ').toUpperCase()} NEEDED]`);
}

module.exports = { FILE, read, resolve, shipped, pathOf, ofProject, use, wordsPerPage, fill };
