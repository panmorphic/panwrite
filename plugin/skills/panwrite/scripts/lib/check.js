'use strict';

// Measures a finished PDF against a target's rules: pages per part, paper,
// margins, fonts and sizes, links, and marks left open in the text. It reads the
// file a reviewer will open, never the source, so it also judges a PDF made in Word.

// What counts as the same typeface. Funders write "Times New Roman or similar".
const SAME_FONT = {
  'Times New Roman': /times|termes|liberationserif|nimbusrom|tinos|stix|xits|newtx/iu,
  Arial: /arial|helvet|heros|liberationsans|nimbussan|arimo/iu,
  'Palatino Linotype': /palat|pagella|palladio/iu,
  'Courier New': /courier|cursor|liberationmono|nimbusmon|cousine/iu,
  'Computer Modern': /^(?:cm|sf|lm|latinmodern|computermodern)/iu,
  Calibri: /calibri|carlito/iu
};
const MATH = /txsys|txmi|txex|newtxm|newpxm|pxsys|cmsy|cmmi|cmex|msam|msbm|math|symbol|dingbat|wasy|stmary/iu;
const OPEN = /\[[A-Z][A-Z0-9 .:/'-]*(?:NEEDED|MISSING)\]|\bTODO\b|\bTBD\b|\bFIXME\b|\bXXX+\b|\?\?|\bLorem ipsum\b|\[(?:citation|source) needed\]/gu;
const LINK = /https?:\/\/\S+|\bwww\.\S+/gu;

const entities = (text) => text.replace(/<[^>]+>/gu, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#34;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');

/** Every line of a PDF with its place, size and font, in points from the top left. */
function pagesOf(pdf, run) {
  const result = run('pdftohtml', ['-xml', '-i', '-stdout', '-hidden', '-zoom', '3', pdf]);
  if (result.status !== 0) throw new Error(`cannot read ${pdf}: ${String(result.stderr).trim()}`);
  const fonts = new Map();
  return [...String(result.stdout).matchAll(/<page number="(\d+)"[^>]*height="(\d+)" width="(\d+)">([\s\S]*?)<\/page>/gu)].map(([, number, height, width, body]) => {
    for (const [, id, size, family] of body.matchAll(/<fontspec id="(\d+)" size="(\d+)" family="([^"]*)"/gu)) fonts.set(id, { size: Number(size) / 3, family: family.replace(/^[A-Z]{6}\+/u, '') });
    const pieces = [...body.matchAll(/<text top="(-?\d+)" left="(-?\d+)" width="(-?\d+)" height="(-?\d+)" font="(\d+)">([\s\S]*?)<\/text>/gu)]
      .map(([, top, left, wide, high, font, text]) => ({ top: top / 3, left: left / 3, right: (Number(left) + Number(wide)) / 3, bottom: (Number(top) + Number(high)) / 3, bold: /<b>/u.test(text), ...fonts.get(font), text: entities(text) }))
      .filter((piece) => piece.text.trim());
    // Pieces on one baseline make a line; a gap wider than a column gutter starts a new one.
    const lines = [];
    for (const piece of pieces) {
      const middle = (piece.top + piece.bottom) / 2;
      const line = lines.findLast((entry) => middle > entry.top && middle < entry.bottom && piece.left - entry.right < 18 && piece.left > entry.left);
      if (!line) lines.push({ ...piece, pieces: [piece] });
      else {
        line.text += (piece.left - line.right > 1.5 && !/\s$/u.test(line.text) ? ' ' : '') + piece.text;
        line.right = Math.max(line.right, piece.right);
        line.top = Math.min(line.top, piece.top);
        line.bottom = Math.max(line.bottom, piece.bottom);
        line.pieces.push(piece);
      }
    }
    return { number: Number(number), width: width / 3, height: height / 3, lines: lines.sort((a, b) => a.top - b.top || a.left - b.left) };
  });
}

const flat = (text) => text.toLowerCase().replace(/[\s\u00a0]+/gu, ' ').replace(/[“”]/gu, '"').replace(/[’]/gu, "'").trim();

// The first line at or after `from` that starts the heading, which may wrap over up to four lines.
function findHeading(lines, title, from, body) {
  const wanted = flat(title);
  for (let at = from; at < lines.length; at += 1) {
    let text = '';
    for (let end = at; end < Math.min(at + 4, lines.length) && lines[end].page === lines[at].page; end += 1) {
      text = flat(`${text} ${lines[end].text}`);
      if (text.replace(/^(?:\d+(?:\.\d+)*\.?|[A-Z]\.)\s+/iu, '') === wanted || text === wanted) {
        if (lines[at].bold || lines[at].size > body + 0.4 || /bold|black|semib/iu.test(lines[at].family)) return { at, end };
      }
      if (!wanted.startsWith(text.replace(/^\d+(?:\.\d+)*\.?\s+/u, ''))) break;
    }
  }
  return null;
}

const share = (part, whole) => Math.round((part / Math.max(whole, 1)) * 1000) / 10;

function measure(pdf, run) {
  const pages = pagesOf(pdf, run);
  return { pages: pages.length, page_size_in: [pages[0]?.width, pages[0]?.height].map((value) => Math.round((value ?? 0) / 7.2) / 10) };
}

function check({ document, pdf, texts = {}, run, missingProgram = null }) {
  const findings = [];
  const add = (severity, what) => findings.push({ severity, what });
  const parts = [];
  for (const part of document.parts) {
    const text = texts[part.id];
    if (text === undefined) continue;
    for (const [mark] of text.matchAll(OPEN)) if (document.form) add('error', `${part.title}: open mark ${mark}`);
    const characters = [...text].length;
    const words = text.split(/\s+/u).filter(Boolean).length;
    if (part.max_characters) {
      parts.push({ id: part.id, title: part.title, characters, max_characters: part.max_characters });
      if (characters > part.max_characters) add('error', `${part.title}: ${characters} characters, ${characters - part.max_characters} over the limit of ${part.max_characters}`);
    }
    if (part.max_words && words > part.max_words) add('error', `${part.title}: ${words} words, ${words - part.max_words} over the limit of ${part.max_words}`);
  }
  if (!pdf) return { parts, findings };
  if (missingProgram) {
    add('warning', `page limits, fonts and margins are not checked: install ${missingProgram}`);
    return { parts, findings };
  }

  const { page, text } = document;
  const pages = pagesOf(pdf, run);
  const inBody = (line, sheet) => line.bottom > page.top - 1 && line.top < sheet.height - page.bottom + 1;
  const lines = pages.flatMap((sheet) => sheet.lines.filter((line) => inBody(line, sheet)).map((line) => ({ ...line, page: sheet.number })));
  if (lines.length === 0) add('error', 'the PDF has no readable text; a scan or an image is not machine-readable');

  // Paper and margins.
  const paper = pages.find((sheet) => Math.abs(sheet.width - page.width) > 2 || Math.abs(sheet.height - page.height) > 2);
  if (!document.template && paper) add('error', `page ${paper.number} is ${Math.round(paper.width / 0.72) / 100} x ${Math.round(paper.height / 0.72) / 100} in, not ${page.size}`);
  const wide = lines.filter((line) => line.left < page.left - 2.5 || line.right > pages[line.page - 1].width - page.right + 2.5);
  for (const line of wide.slice(0, 5)) add('error', `page ${line.page}: text outside the side margins: "${line.text.slice(0, 60)}"`);

  if (document.slides) for (const sheet of pages) {
    const words = sheet.lines.reduce((sum, line) => sum + line.text.split(/\s+/u).length, 0);
    const low = sheet.lines.find((line) => line.size > 10.5 && line.bottom > sheet.height * 0.93);
    if (low) add('error', `slide ${sheet.number}: text runs off the bottom: "${low.text.slice(0, 60)}"`);
    if (words > 90) add('warning', `slide ${sheet.number}: ${words} words; nobody reads that much on one slide`);
  }

  // Fonts and sizes, weighted by characters.
  const pieces = lines.flatMap((line) => line.pieces.map((piece) => ({ ...piece, page: line.page, whole: line })));
  const prose = pieces.filter((piece) => !MATH.test(piece.family));
  const count = (entries) => entries.reduce((sum, piece) => sum + piece.text.length, 0);
  const total = count(prose);
  const weights = new Map();
  for (const piece of prose) weights.set(piece.size, (weights.get(piece.size) ?? 0) + piece.text.length);
  const body = [...weights].sort((a, b) => b[1] - a[1])[0]?.[0] ?? text.size;
  if (text.allowed) {
    const foreign = prose.filter((piece) => !text.allowed.some((name) => (SAME_FONT[name] ?? new RegExp(name.replace(/\W/gu, ''), 'iu')).test(piece.family)));
    if (share(count(foreign), total) > 1) add('error', `${share(count(foreign), total)}% of the text is in ${[...new Set(foreign.map((piece) => piece.family))].slice(0, 4).join(', ')}; allowed: ${text.allowed.join(', ')}`);
  }
  if (text.min_size) {
    // Super- and subscripts are small by nature; a whole line of small text is not.
    const small = lines.filter((line) => line.text.length > 25 && line.pieces.every((piece) => piece.size < text.min_size - 0.35));
    if (small.length) add('error', `${small.length} lines are smaller than ${text.min_size} pt, first on page ${small[0].page} (${Math.round(small[0].size * 10) / 10} pt): "${small[0].text.slice(0, 60)}"`);
  }

  // Pages per part.
  const all = lines;
  const headings = [];
  let from = 0;
  for (const part of document.parts) {
    const heading = document.slides ? null : findHeading(all, part.title, from, body);
    if (heading) {
      headings.push({ part, ...heading });
      from = heading.end + 1;
    } else if (!document.slides && (part.max_pages || !document.latex)) add(part.max_pages ? 'error' : 'warning', `heading not found in the PDF, so its pages are not counted: ${part.title}`);
  }
  const lists = [];
  all.forEach((line, at) => { if (/^(?:\d+\.?\s+)?(?:references(?: cited)?|bibliography|literature)$/iu.test(line.text.trim()) && (line.bold || line.size > body)) lists.push(at); });
  const extent = (start, end) => {
    const used = all.slice(start, end);
    const last = used.at(-1);
    const depth = pages[0].height - page.top - page.bottom;
    const lastBottom = Math.max(...used.filter((line) => line.page === last.page).map((line) => line.bottom));
    const span = last.page - used[0].page + 1;
    // A part that starts in the middle of a page fills only the rest of it.
    const first = (used[0].top - page.top) / depth;
    return { from: used[0].page, to: last.page, pages: span, filled: Math.round((span - 1 + Math.min(1, (lastBottom - page.top) / depth) - (first > 0.03 ? first : 0)) * 10) / 10 };
  };
  headings.forEach(({ part, at, end }, index) => {
    const stop = Math.min(headings[index + 1]?.at ?? all.length, ...(part.references === 'after' ? lists.filter((line) => line > end) : []));
    const size = extent(at, stop);
    parts.push({ id: part.id, title: part.title, ...size, ...(part.max_pages ? { max_pages: part.max_pages } : {}), ...(part.suggested_pages ? { suggested_pages: part.suggested_pages } : {}) });
    if (part.max_pages && size.pages > part.max_pages) add('error', `${part.title}: ${size.pages} pages, the limit is ${part.max_pages}`);
    if (part.suggested_pages && size.filled > part.suggested_pages[1] + 0.5) add('warning', `${part.title}: ${size.filled} pages, suggested ${part.suggested_pages.join(' to ')}`);
  });
  let counted = null;
  if (document.max_pages || document.min_pages) {
    const inside = document.counts ? headings.filter(({ part }) => document.counts.includes(part.id)) : headings;
    if (document.slides || inside.length === 0) counted = { pages: pages.length, filled: pages.length };
    else {
      const next = headings[headings.indexOf(inside.at(-1)) + 1]?.at ?? all.length;
      const start = document.counts || document.cover_page ? inside[0].at : 0;
      counted = extent(start, Math.min(next, ...lists.filter((line) => line > inside.at(-1).end)));
    }
    if (document.max_pages && counted.pages > document.max_pages) add('error', `${document.title}: ${counted.pages} pages, the limit is ${document.max_pages}`);
    if (document.min_pages && counted.filled < document.min_pages - 1) add('error', `${document.title}: ${counted.filled} pages, the minimum is ${document.min_pages}`);
  }

  // Marks and links, in the text a reviewer sees.
  const running = pages.flatMap((sheet) => sheet.lines.map((line) => ({ ...line, page: sheet.number })));
  const marks = new Map();
  for (const line of running) for (const [mark] of line.text.matchAll(OPEN)) marks.set(mark, [...(marks.get(mark) ?? []), line.page]);
  for (const [mark, on] of marks) add('error', `open mark ${mark} on page ${[...new Set(on)].slice(0, 6).join(', ')}`);
  if (document.urls === false) {
    const stop = lists[0] ?? headings.find(({ part }) => part.references === 'here')?.at ?? all.length;
    for (const line of all.slice(0, stop)) for (const [link] of line.text.matchAll(LINK)) add('error', `page ${line.page}: a web address is not allowed here: ${link.slice(0, 80)}`);
  }
  const seen = new Set();
  return {
    pages: pages.length, ...(counted ? { counted: { pages: counted.pages, filled: counted.filled, max_pages: document.max_pages ?? null, min_pages: document.min_pages ?? null } } : {}),
    body_size: Math.round(body * 10) / 10, parts, findings: findings.filter((finding) => !seen.has(finding.what) && seen.add(finding.what))
  };
}

module.exports = { check, measure, pagesOf };
