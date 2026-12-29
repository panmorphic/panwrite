'use strict';

// Reads BibTeX by its braces, not by patterns, so an "@" in an address, a brace
// inside a title and an entry on one line are all read right. Also compares the
// citations of the text with the bibliography.
const fs = require('fs');
const path = require('path');

/**
 * Every entry with its fields as written (outer braces or quotes removed), its text, its line and the file's @string
 * definitions. An entry whose brace is never closed ends where the next one starts, so it hides none after it.
 */
function entries(source) {
  const out = [];
  const definitions = [];
  const strings = {};
  for (let at = source.indexOf('@'); at >= 0; at = source.indexOf('@', at)) {
    const head = /^@\s*(\w+)\s*([{(])/u.exec(source.slice(at, at + 80));
    const lineStart = source.lastIndexOf('\n', at) + 1;
    if (!head || /\S/u.test(source.slice(lineStart, at).replace(/[}\s]/gu, ''))) { at += 1; continue; }
    const start = at + head[0].length;
    const next = /\n[ \t]*@\w+[ \t]*[{(]/u.exec(source.slice(start));
    const limit = next ? start + next.index : source.length;
    const end = Math.min(closing(source, start, head[2] === '{' ? '}' : ')'), limit);
    const type = head[1].toLowerCase();
    if (type === 'string') {
      Object.assign(strings, fieldsOf(source.slice(start, end), strings));
      definitions.push(source.slice(at, end + 1));
    }
    else if (!['comment', 'preamble'].includes(type)) {
      const inner = source.slice(start, end);
      const comma = inner.indexOf(',');
      const key = (comma < 0 ? inner : inner.slice(0, comma)).trim();
      if (key) out.push({ key, type, fields: comma < 0 ? {} : fieldsOf(inner.slice(comma + 1), strings), text: source.slice(at, end + 1), line: source.slice(0, at).split('\n').length, unclosed: end === limit, definitions });
    }
    at = end + 1;
  }
  return out;
}

// The place of the bracket that closes what was opened just before `at`.
function closing(source, at, bracket) {
  for (let depth = 0; at < source.length; at += 1) {
    if (source[at] === '\\') at += 1;
    else if (depth === 0 && source[at] === bracket) return at;
    else if (source[at] === '{') depth += 1;
    else if (source[at] === '}') depth -= 1;
  }
  return source.length;
}

function fieldsOf(body, strings) {
  const fields = {};
  const name = /\s*([\w-]+)\s*=\s*/uy;
  for (let match; (match = name.exec(body)); ) {
    let at = name.lastIndex;
    let value = '';
    // A value is braces, quotes or a bare word, joined by "#".
    for (;;) {
      if (body[at] === '{') { const end = closing(body, at + 1, '}'); value += body.slice(at + 1, end); at = end + 1; }
      else if (body[at] === '"') { let end = at + 1; for (let depth = 0; end < body.length && (depth > 0 || body[end] !== '"'); end += 1) { if (body[end] === '\\') end += 1; else if (body[end] === '{') depth += 1; else if (body[end] === '}') depth -= 1; } value += body.slice(at + 1, end); at = end + 1; }
      else { const bare = /^[^,#\s}]*/u.exec(body.slice(at))[0]; value += strings[bare.toLowerCase()] ?? bare; at += bare.length; }
      const joined = /^\s*#\s*/u.exec(body.slice(at));
      if (!joined) break;
      at += joined[0].length;
    }
    fields[match[1].toLowerCase()] = value.replace(/\s+/gu, ' ').trim();
    name.lastIndex = at + /^[^,]*,?/u.exec(body.slice(at))[0].length;
  }
  return fields;
}

const plain = (value) => (value ?? '').replace(/[{}]/gu, '');
const row = ({ key, type, fields, line }) => ({ key, type, title: plain(fields.title), author: plain(fields.author), year: fields.year ?? plain(fields.date).slice(0, 4), line });

function doubled(list) {
  const by = new Map();
  for (const entry of list) by.set(entry.key.toLowerCase(), [...(by.get(entry.key.toLowerCase()) ?? []), entry]);
  return [...by.values()].filter((same) => same.length > 1).map((same) => ({ key: same[0].key, lines: same.map((entry) => entry.line) }));
}

function search(list, query) {
  const wanted = query.toLowerCase();
  return list.filter((entry) => plain(entry.text).toLowerCase().includes(wanted)).map(row);
}

// --- clean output ---------------------------------------------------------------

const STANDARD = ['article', 'book', 'booklet', 'inbook', 'incollection', 'inproceedings', 'manual', 'mastersthesis', 'misc', 'phdthesis', 'proceedings', 'techreport', 'unpublished'];
const REQUIRED = { article: ['author', 'title', 'journal', 'year'], inproceedings: ['author', 'title', 'booktitle', 'year'], book: ['author|editor', 'title', 'publisher', 'year'], incollection: ['author', 'title', 'booktitle', 'publisher', 'year'], phdthesis: ['author', 'title', 'school', 'year'], mastersthesis: ['author', 'title', 'school', 'year'], techreport: ['author', 'title', 'institution', 'year'], misc: ['title'] };
const SAME = { journal: 'journaltitle', year: 'date', school: 'institution', booktitle: 'eventtitle' };

const typeOf = (entry) => { const type = { conference: 'inproceedings', journal: 'article' }[entry.type] ?? entry.type; return STANDARD.includes(type) ? type : 'misc'; };

/** The required fields an entry lacks; "author|editor" is met by either. */
function missing(entry) {
  return (REQUIRED[typeOf(entry)] ?? REQUIRED.misc).filter((names) => !names.split('|').some((name) => entry.fields[name] || entry.fields[SAME[name]]));
}

/** One entry as clean BibTeX, or as the al-folio site reads it. Nothing is made up: what is missing stays out. */
function format(entry, style = 'bibtex') {
  const type = typeOf(entry);
  const fields = { ...entry.fields };
  if (fields.doi) fields.doi = fields.doi.replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:)/iu, '');
  if (style === 'al-folio') {
    Object.assign(fields, { bibtex_show: fields.bibtex_show ?? 'true', selected: fields.selected ?? 'false', ...(fields.doi ? { html: fields.html ?? `https://doi.org/${fields.doi}` } : {}) });
  }
  const order = ['author', 'editor', 'title', 'journal', 'booktitle', 'school', 'institution', 'publisher', 'year', 'month', 'volume', 'number', 'pages', 'doi', 'url'];
  const names = [...order.filter((name) => fields[name]), ...Object.keys(fields).filter((name) => fields[name] && !order.includes(name)).sort()];
  return `@${type}{${entry.key},\n${names.map((name) => `  ${name} = {${fields[name]}}`).join(',\n')}\n}\n`;
}

// --- citations of the text ----------------------------------------------------------

/** Citation keys in Markdown or LaTeX with their line; figures, tables and code are left out. */
function citations(text) {
  const out = [];
  let fence = false;
  text.split('\n').forEach((line, index) => {
    if (/^\s{0,3}(?:```|~~~)/u.test(line)) fence = !fence;
    if (fence) return;
    const bare = line.replace(/`[^`]*`/gu, '');
    for (const [, braced, key] of bare.matchAll(/(?<![\p{L}\p{N}.\\])@(?:\{([^}]+)\}|([\p{L}\p{N}_](?:[\w:.#$%&+?<>~/-]*[\p{L}\p{N}_/])?))/gu)) if (!/^(?:fig|tbl|eq|sec):/u.test(braced ?? key)) out.push({ key: braced ?? key, line: index + 1 });
    for (const [, keys] of bare.matchAll(/\\(?:no)?cite\w*\*?(?:\[[^\]]*\])*\{([^}]*)\}/gu)) for (const key of keys.split(',')) if (key.trim() && key.trim() !== '*') out.push({ key: key.trim(), line: index + 1 });
  });
  return out;
}

/** The project's citations against its bibliography files and source records. */
function check(root, texts, files, sources) {
  const list = files.flatMap((file) => entries(fs.readFileSync(file, 'utf8')).map((entry) => ({ ...entry, file: path.relative(root, file) })));
  const used = texts.flatMap(({ file, text }) => citations(text).map((use) => ({ ...use, file })));
  const records = new Map(sources.filter((source) => source.citation_key).map((source) => [source.citation_key, source]));
  const known = new Set([...list.map((entry) => entry.key), ...records.keys()]);
  const where = (key) => used.filter((use) => use.key === key).map((use) => `${use.file}:${use.line}`);
  const cited = [...new Set(used.map((use) => use.key))];
  const identity = new Map();
  for (const entry of list) {
    const doi = entry.fields.doi?.toLowerCase().replace(/^.*doi\.org\//u, '');
    const name = doi || `${plain(entry.fields.title).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}|${entry.fields.year ?? ''}`;
    if (name !== '|') identity.set(name, [...(identity.get(name) ?? []), entry.key]);
  }
  const result = {
    citations: used.length, bibliography: files.map((file) => path.relative(root, file)), entries: list.length,
    not_in_bibliography: cited.filter((key) => !known.has(key)).map((key) => ({ key, where: where(key) })),
    doubled_keys: doubled(list), same_work_twice: [...identity.values()].filter((keys) => new Set(keys).size > 1),
    unclosed: list.filter((entry) => entry.unclosed).map(({ key, line }) => ({ key, line })),
    incomplete: list.filter((entry) => cited.includes(entry.key) && missing(entry).length).map((entry) => ({ key: entry.key, missing: missing(entry) })),
    retracted: cited.filter((key) => records.get(key)?.status === 'retracted').map((key) => ({ key, where: where(key) })),
    // A source nobody read is no support, whatever its bibliography entry looks like.
    not_verified: cited.filter((key) => known.has(key) && records.get(key)?.status !== 'verified').map((key) => ({ key, status: records.get(key)?.status ?? 'no source record' })),
    never_cited: list.filter((entry) => !cited.includes(entry.key)).map((entry) => entry.key)
  };
  return { ok: result.not_in_bibliography.length === 0 && result.doubled_keys.length === 0 && result.unclosed.length === 0 && result.retracted.length === 0, ...result };
}

/** Asks the public indexes whether each entry exists as written; entries they could not answer in time are asked once more. */
async function verify(list, { ask, limits, onProgress = () => {} }) {
  const results = new Map();
  const pass = async (open) => {
    for (let from = 0; from < open.length;) {
      const definitions = [...new Set(open.flatMap((entry) => entry.definitions))].join('\n');
      let to = from, bytes = Buffer.byteLength(definitions);
      while (to < open.length && to - from < limits.entries && (bytes += Buffer.byteLength(open[to].text) + 2) <= limits.bytes) to += 1;
      if (to === from) throw new Error(`the entry ${open[from].key} is too large to check`);
      const { results: found } = await ask([definitions, ...open.slice(from, to).map((entry) => entry.text)].join('\n\n').trim());
      for (const entry of found) results.set(entry.key, entry);
      onProgress(from = to, open.length);
    }
  };
  await pass(list);
  await pass(list.filter((entry) => results.get(entry.key)?.status === 'unavailable'));
  const rows = list.map((entry) => results.get(entry.key) ?? { key: entry.key, status: 'unavailable', explanation: 'no answer' });
  const unsure = (entry) => Object.entries(entry.fields ?? {}).filter(([, match]) => match === 'unknown').map(([field]) => field);
  const fine = rows.filter((entry) => entry.status === 'verified' && !(entry.notices ?? []).length);
  return {
    ok: rows.every((entry) => ['verified', 'unsupported'].includes(entry.status)), checked: rows.length,
    counts: rows.reduce((counts, { status }) => ({ ...counts, [status]: (counts[status] ?? 0) + 1 }), {}),
    verified: fine.map((entry) => ({ key: entry.key, identifier: entry.identifier ?? null, ...(unsure(entry).length ? { not_confirmed: unsure(entry) } : {}) })),
    look_at: rows.filter((entry) => !fine.includes(entry)).map(({ key, status, explanation, issues, differences, notices, duplicate_of: twin, correction, candidates }) => Object.fromEntries(Object.entries({
      key, status, explanation, issues, differences, notices, duplicate_of: twin, correction,
      candidates: (candidates ?? []).slice(0, 3).map((work) => `${work.author ?? '?'}: ${work.title} (${work.year ?? 'no year'}) ${work.id ?? ''}`.trim())
    }).filter(([, value]) => value != null && value.length !== 0)))
  };
}

module.exports = { verify, entries, row, doubled, search, format, missing, citations, check, plain };
