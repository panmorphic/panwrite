'use strict';

// Turns the approved Markdown sections into the files a reader gets: PDF, Word,
// PowerPoint, LaTeX, or plain text for a web form. One source, every format,
// and each PDF is measured against the target's rules (check.js).
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const targets = require('./target');
const office = require('./office');
const checker = require('./check');
const bib = require('./bib');
const { json } = require('./project');

const ASSETS = path.resolve(__dirname, '../assets');
const FORMATS = ['pdf', 'docx', 'pptx', 'latex', 'txt'];
const MARKDOWN = 'markdown+east_asian_line_breaks-implicit_figures+implicit_figures';
const REFERENCES = 'References';
const VENUE_ERROR = 'LaTeX error in main.tex,';

// --- programs ------------------------------------------------------------------

const PROGRAMS = {
  pandoc: { names: ['pandoc'], install: 'pandoc (https://pandoc.org/installing.html)' },
  pdflatex: { names: ['pdflatex'], install: 'TeX Live (Debian/Ubuntu: texlive-latex-extra texlive-fonts-recommended texlive-science)' },
  chrome: { names: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'msedge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'], install: 'Google Chrome or Chromium' },
  soffice: { names: ['soffice', 'libreoffice', '/Applications/LibreOffice.app/Contents/MacOS/soffice'], install: 'LibreOffice with Impress (Debian/Ubuntu: libreoffice-impress)' },
  pdftohtml: { names: ['pdftohtml'], install: 'poppler (Debian/Ubuntu: poppler-utils)' },
  pdftotext: { names: ['pdftotext'], install: 'poppler (Debian/Ubuntu: poppler-utils)' },
  pdftoppm: { names: ['pdftoppm'], install: 'poppler (Debian/Ubuntu: poppler-utils)' }
};
const found = new Map();

function program(name) {
  if (!found.has(name)) {
    const folders = (process.env.PATH ?? '').split(path.delimiter);
    const endings = process.platform === 'win32' ? ['.exe', '.cmd'] : [''];
    const candidates = PROGRAMS[name].names.flatMap((entry) => path.isAbsolute(entry) ? [entry] : folders.flatMap((folder) => endings.map((ending) => path.join(folder, entry + ending))));
    found.set(name, candidates.find((file) => { try { fs.accessSync(file, fs.constants.X_OK); return fs.statSync(file).isFile(); } catch { return false; } }) ?? null);
  }
  return found.get(name);
}

function need(name) {
  const file = program(name);
  if (!file) throw new Error(`${name} is not installed; install ${PROGRAMS[name].install}`);
  return file;
}

function run(name, args, options = {}) {
  const result = spawnSync(need(name), args, { encoding: options.binary ? 'buffer' : 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024, ...options });
  if (result.error) throw new Error(`${name}: ${result.error.code === 'ETIMEDOUT' ? 'stopped after 120 s' : result.error.message}`);
  return result;
}

// --- the project's text ----------------------------------------------------------

/** The folder that holds the project: the nearest one with .planning/ or target.yaml, else the current one. */
function projectRoot(from = process.cwd()) {
  for (let folder = path.resolve(from); ; folder = path.dirname(folder)) {
    if (fs.existsSync(path.join(folder, '.planning')) || fs.existsSync(path.join(folder, targets.FILE))) return folder;
    if (folder === path.dirname(folder)) return path.resolve(from);
  }
}

// The sections in outline order, each with its manuscript text and the part of the target it belongs to.
function sectionsOf(root) {
  const outline = json(path.join(root, '.planning/structure/outline.json'));
  return (outline?.sections ?? []).map((section) => {
    const record = json(path.join(root, '.planning/sections', section.id, 'section.json'));
    const name = /^project:\/\/paper\/([\w.~-]+(?:\/[\w.~-]+)*)$/u.exec(record?.artifacts?.manuscript ?? '')?.[1] ?? section.id;
    const file = [name, `${name}.md`].map((entry) => path.join(root, 'paper', entry)).find((entry) => fs.existsSync(entry) && fs.statSync(entry).isFile());
    return { id: section.id, title: section.title, part: section.part ?? null, status: record?.status ?? 'not-started', file: file ?? null, text: file ? fs.readFileSync(file, 'utf8') : null };
  });
}

/** The bibliography files of a project. */
function bibFiles(root, given) {
  const files = given ? [path.resolve(given)] : ['references', 'paper', '.'].flatMap((folder) => {
    const at = path.join(root, folder);
    return fs.existsSync(at) ? fs.readdirSync(at).filter((name) => name.endsWith('.bib')).map((name) => path.join(at, name)) : [];
  });
  for (const file of files) if (!fs.existsSync(file)) throw new Error(`no such bibliography: ${file}`);
  return files;
}

function sourcesOf(root) {
  const folder = path.join(root, '.planning/sources');
  return (fs.existsSync(folder) ? fs.readdirSync(folder) : []).map((name) => json(path.join(folder, name))).filter(Boolean);
}

// The bibliography files, and the source records for keys no file has.
function bibliography(root, given, work) {
  const files = bibFiles(root, given);
  const known = new Set(files.flatMap((file) => bib.entries(fs.readFileSync(file, 'utf8')).map((entry) => entry.key)));
  const records = sourcesOf(root).filter((record) => record.citation_key && !known.has(record.citation_key));
  const KIND = { 'journal-article': 'article-journal', 'conference-paper': 'paper-conference', book: 'book', 'book-chapter': 'chapter', preprint: 'article', thesis: 'thesis', dataset: 'dataset', software: 'software' };
  if (records.length > 0) {
    const file = path.join(work, 'sources.json');
    fs.writeFileSync(file, JSON.stringify(records.map((record) => ({
      id: record.citation_key, type: KIND[record.kind] ?? 'webpage', title: record.title,
      author: record.creators.map((name) => ({ literal: name })),
      ...(record.year ? { issued: { 'date-parts': [[record.year]] } } : {}),
      ...(record.identifiers.doi ? { DOI: record.identifiers.doi } : {}), ...(record.identifiers.url ? { URL: record.identifiers.url } : {})
    }))));
    files.push(file);
  }
  return files;
}

const unmatter = (text) => text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)\r?\n/u, '').trim();

function shiftHeadings(text, by) {
  let fence = null;
  return text.split('\n').map((line) => {
    const mark = /^\s{0,3}(```+|~~~+)/u.exec(line)?.[1];
    if (mark) fence = fence === null ? mark : line.trim().startsWith(fence) ? null : fence;
    return fence === null && /^#{1,6}\s/u.test(line) ? '#'.repeat(by) + line : line;
  }).join('\n');
}

// One part's body: a single section that is the part goes straight under the
// part's title; several sections become its subsections.
function partBody(part, sections) {
  const written = sections.filter((section) => section.text !== null);
  const alone = sections.length === 1;
  return written.map((section) => {
    const text = unmatter(section.text);
    return alone ? shiftHeadings(text.replace(/^#\s[^\n]*\n?/u, ''), 0) : shiftHeadings(text, 1);
  }).join('\n\n');
}

const list = '::: {#refs}\n:::';
const cites = (text) => bib.citations(text).length > 0;
const referenceList = (level) => `${'#'.repeat(level)} ${REFERENCES} {#references-title .unnumbered}\n\n${list}`;

// The document as one Markdown text, in the target's order of parts.
function assemble(document, sections, fields) {
  const missing = [];
  const blocks = [];
  document.parts.forEach((part, index) => {
    const mine = sections.filter((section) => section.part === `${document.id}/${part.id}` || (section.part === null && section.id === part.id));
    if (part.references === 'here') return blocks.push(`# ${part.title}`, list);
    const empty = mine.length === 0 ? [part.title] : mine.filter((section) => section.text === null).map((section) => section.title);
    missing.push(...empty);
    const limited = (entry) => entry && (entry.max_pages || entry.references === 'after');
    if (index > 0 && !document.slides && (limited(part) || limited(document.parts[index - 1]))) blocks.push('::: new-page\n:::');
    blocks.push(document.slides ? partBody(part, mine) : `# ${part.title} {#${part.id}}\n\n${partBody(part, mine)}`);
    if (part.references === 'after') blocks.push(referenceList(2));
  });
  if (!document.parts.some((part) => part.references) && document.references !== 'none' && cites(blocks.join('\n'))) blocks.push(referenceList(1));
  const cover = (document.cover ?? []).map((line) => targets.fill(line, fields));
  if (cover.length) blocks.unshift(`${cover.join('\\\n')}${document.cover_page ? '\n\n::: new-page\n:::' : ''}`);
  return { markdown: blocks.join('\n\n'), missing };
}

// --- styling ---------------------------------------------------------------------

const TEX_FONTS = {
  'Times New Roman': '\\usepackage{tgtermes}\\usepackage{newtxmath}', Arial: '\\usepackage{tgheros}\\renewcommand{\\familydefault}{\\sfdefault}\\usepackage{newtxsf}',
  'Palatino Linotype': '\\usepackage{tgpagella}\\usepackage{newpxmath}', 'Courier New': '\\usepackage{tgcursor}\\renewcommand{\\familydefault}{\\ttdefault}', 'Computer Modern': '\\usepackage{lmodern}'
};
const WEB_FONTS = {
  'Times New Roman': '"Times New Roman", "Liberation Serif", "TeX Gyre Termes", serif', Arial: 'Arial, "Liberation Sans", "TeX Gyre Heros", sans-serif', Calibri: 'Calibri, Carlito, Arial, sans-serif'
};

// Characters pdflatex cannot print by itself. Anything else it stops on is named in the report.
const TEX_CHARACTERS = Object.fromEntries([
  ...[...'αβγδεζηθικλμνξπρστυφχψω'].map((char, index) => [char, ['alpha', 'beta', 'gamma', 'delta', 'varepsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'varphi', 'chi', 'psi', 'omega'][index]]),
  ...[...'ΓΔΘΛΞΠΣΦΨΩ'].map((char, index) => [char, ['Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega'][index]]),
  ...Object.entries({ '≤': 'le', '≥': 'ge', '≠': 'ne', '≈': 'approx', '∼': 'sim', '≡': 'equiv', '≪': 'll', '≫': 'gg', '∞': 'infty', '∂': 'partial', '∇': 'nabla', '∑': 'sum', '∏': 'prod', '∫': 'int', '√': 'surd', '∈': 'in', '∉': 'notin', '⊂': 'subset', '⊆': 'subseteq', '∪': 'cup', '∩': 'cap', '∅': 'emptyset', '∀': 'forall', '∃': 'exists', '→': 'rightarrow', '←': 'leftarrow', '↔': 'leftrightarrow', '⇒': 'Rightarrow', '⇔': 'Leftrightarrow', '↑': 'uparrow', '↓': 'downarrow', '−': '-', '∝': 'propto', '⊕': 'oplus', '⊗': 'otimes', '★': 'star', '✓': 'checkmark', '✔': 'checkmark', '✗': 'times', '✘': 'times', '●': 'bullet', '■': 'blacksquare', '□': 'square', '▲': 'blacktriangle' })
].map(([char, name]) => [char, /^[a-z]+$/iu.test(name) ? `\\ensuremath{\\${name}}` : `\\ensuremath{${name}}`]).concat(
  [...'⁰⁴⁵⁶⁷⁸⁹'].map((char) => [char, `\\textsuperscript{${'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(char)}}`]), [...'₀₁₂₃₄₅₆₇₈₉'].map((char, index) => [char, `\\textsubscript{${index}}`]),
  [['⁻', '\\textsuperscript{-}'], ['⁺', '\\textsuperscript{+}'], ['\u2009', '\\,'], ['\u202f', '\\,'], ['\u2011', '\\mbox{-}'], ['\u2002', '\\enspace{}'], ['\u200b', ''], ['\u2212', '\\ensuremath{-}'], ['‐', '-']]));

function texHeader(document, header) {
  const { size, min_size: least, font } = document.text;
  const lead = (points) => `{${points}bp}{${(points * 1.15).toFixed(2)}bp}`;
  const small = Math.max(least ?? 0, size - 1);
  const foot = Math.max(least ?? 0, size - 2);
  const heading = (level, points, style, before, after) => `\\titleformat*{\\${level}}{${style}\\fontsize${lead(points)}\\selectfont}\\titlespacing*{\\${level}}{0pt}{${before}pt plus 2pt}{${after}pt}`;
  return [
    TEX_FONTS[font] ?? TEX_FONTS['Times New Roman'],
    '\\usepackage{longtable,microtype,titlesec,fancyhdr,enumitem,caption}',
    `\\makeatletter\\renewcommand\\normalsize{\\@setfontsize\\normalsize${lead(size)}\\abovedisplayskip 5pt plus 2pt\\belowdisplayskip 5pt plus 2pt}\\renewcommand\\small{\\@setfontsize\\small${lead(small)}}\\renewcommand\\footnotesize{\\@setfontsize\\footnotesize${lead(foot)}}\\normalsize`,
    // A compact title: a proposal's page is too scarce for LaTeX's default one.
    `\\renewcommand\\maketitle{{\\centering\\bfseries\\fontsize${lead(size + 5)}\\selectfont\\@title\\par\\ifx\\@author\\@empty\\else\\vskip 4pt\\normalfont\\normalsize\\@author\\par\\fi\\ifx\\@date\\@empty\\else\\vskip 2pt\\normalfont\\normalsize\\@date\\par\\fi\\vskip 8pt}}\\makeatother`,
    heading('section', size + 2, '\\bfseries', 9, 3), heading('subsection', size + 0.5, '\\bfseries', 7, 2), heading('subsubsection', size, '\\bfseries\\itshape', 5, 2),
    '\\captionsetup{labelformat=empty,labelsep=none,font=small,justification=raggedright,singlelinecheck=false,skip=4pt}',
    '\\setlist{nosep,leftmargin=1.4em}\\setlength{\\parindent}{0pt}\\setlength{\\parskip}{4pt plus 1pt minus 1pt}\\setlength{\\textfloatsep}{8pt plus 2pt minus 2pt}\\setlength{\\intextsep}{6pt plus 2pt minus 2pt}\\setlength{\\LTpre}{4pt}\\setlength{\\LTpost}{6pt}',
    '\\widowpenalty=9000\\clubpenalty=9000\\emergencystretch=2em',
    `\\pagestyle{fancy}\\fancyhf{}\\renewcommand{\\headrulewidth}{0pt}\\fancyhead[C]{\\fontsize{9bp}{10bp}\\selectfont ${header.replace(/[&%$#_{}]/gu, '\\$&')}}\\fancyfoot[C]{${document.page.numbers ? '\\fontsize{9bp}{10bp}\\selectfont\\thepage' : ''}}`
  ].join('\n');
}

function geometry({ page }) {
  const edge = Math.min(page.top, page.bottom);
  return `paperwidth=${page.width}bp,paperheight=${page.height}bp,top=${page.top}bp,bottom=${page.bottom}bp,left=${page.left}bp,right=${page.right}bp,headheight=11pt,headsep=${(edge * 0.3).toFixed(1)}bp,footskip=${(edge * 0.6).toFixed(1)}bp`;
}

function webStyle(document, header, brand) {
  const { page, text } = document;
  const quote = (value) => `"${value.replace(/["\\]/gu, '\\$&')}"`;
  const mark = `font: 9pt ${WEB_FONTS[text.font] ?? quote(text.font)}; color: #4b545d;`;
  return `<style>@page { size: ${page.width}pt ${page.height}pt; margin: ${page.top}pt ${page.right}pt ${page.bottom}pt ${page.left}pt; ${header ? `@top-center { content: ${quote(header)}; ${mark} }` : ''} ${page.numbers ? `@bottom-center { content: counter(page); ${mark} }` : ''} }
:root { --size: ${text.size}pt; --font: ${WEB_FONTS[text.font] ?? `${quote(text.font)}, sans-serif`}; --accent: #${brand.accent}; --leading: ${text.min_size ? 1.15 : 1.38}; }
${fs.readFileSync(path.join(ASSETS, 'document.css'), 'utf8')}</style>`;
}

// --- making the files --------------------------------------------------------------

function pandoc(context, args, options) {
  const result = run('pandoc', args, { cwd: context.root, ...options });
  const said = String(result.stderr);
  for (const line of said.split('\n')) {
    const key = /citation (\S+) not found/iu.exec(line)?.[1];
    if (key) context.unresolved.add(key);
    else if (/Could not (?:fetch|find)|not found in resource/iu.test(line)) context.problems.push(line.replace(/^\[WARNING\]\s*/u, '').trim());
  }
  if (result.status !== 0) throw new Error(`pandoc: ${said.trim().split('\n').slice(-12).join('\n')}`);
  return result.stdout;
}

function common(context, document, extra = {}) {
  const metadata = path.join(context.work, 'metadata.json');
  fs.writeFileSync(metadata, JSON.stringify({ lang: context.language, 'link-citations': false, ...extra.metadata }));
  const style = document.citation_style ?? context.citationStyle;
  const csl = !style || style === 'numeric' ? path.join(ASSETS, 'numeric.csl') : style === 'author-date' ? null : path.resolve(context.root, style);
  if (csl && !fs.existsSync(csl)) throw new Error(`no such citation style: ${csl}; use numeric, author-date or a .csl file`);
  return [
    `--from=${MARKDOWN}`, `--metadata-file=${metadata}`, `--resource-path=${[context.root, path.join(context.root, 'paper')].join(path.delimiter)}`,
    `--lua-filter=${path.join(ASSETS, 'filter.lua')}`,
    ...(extra.native ? [] : ['--citeproc', ...(csl ? [`--csl=${csl}`] : [])]),
    ...context.bibliography.map((file) => `--bibliography=${file}`),
    ...(document.references === 'separate' && !extra.native ? [`--lua-filter=${path.join(ASSETS, 'references-only.lua')}`] : [])
  ];
}

function latexToPdf(context, tex, output) {
  const source = fs.readFileSync(tex, 'utf8');
  const strange = new Set([...source].filter((char) => char.codePointAt(0) > 0x7e && !TEX_CHARACTERS[char] && !/[\p{Script=Latin}\u00a0-\u00ff\u2010-\u2026\u20ac\u2116\u2122\u2030]/u.test(char)));
  if (strange.size > 0) throw new Error(`the LaTeX here cannot print ${[...strange].slice(0, 12).join(' ')}; use --engine=web, or write these characters as math`);
  fs.writeFileSync(tex, source.replace(/[^\u0000-\u007e]/gu, (char) => TEX_CHARACTERS[char] ?? char));
  const folder = path.dirname(tex);
  const name = path.basename(tex, '.tex');
  for (let pass = 0; pass < 2; pass += 1) {
    const result = run('pdflatex', ['-interaction=nonstopmode', '-halt-on-error', '-no-shell-escape', name], { cwd: folder, env: { ...process.env, TEXINPUTS: `${folder}${path.delimiter}${context.root}${path.delimiter}${path.join(context.root, 'paper')}${path.delimiter}` } });
    if (result.status !== 0) throw new Error(`LaTeX: ${texErrors(fs.readFileSync(path.join(folder, `${name}.log`), 'latin1')).errors.join('; ') || String(result.stdout).slice(-600)}`);
  }
  for (const line of texErrors(fs.readFileSync(path.join(folder, `${name}.log`), 'latin1')).overflow) context.problems.push(line);
  fs.copyFileSync(path.join(folder, `${name}.pdf`), output);
}

function texErrors(log) {
  const lines = log.split('\n');
  const errors = lines.flatMap((line, index) => line.startsWith('!') ? [`${line.slice(2)} ${lines.slice(index + 1, index + 8).find((next) => /^l\.\d+/u.test(next)) ?? ''}`.trim()] : []);
  const overflow = lines.filter((line) => /^Overfull \\hbox \((\d+)/u.test(line) && Number(/\((\d+)/u.exec(line)[1]) > 4).map((line) => `text runs ${/\(([\d.]+)pt/u.exec(line)[1]} pt past the right margin (${/lines? [\d-]+/u.exec(line)?.[0] ?? 'unknown line'} of the LaTeX)`);
  const undefinedNames = [...new Set([...log.matchAll(/(?:Citation|Reference) [`']([^']+)'[^\n]*undefined/gu)].map((match) => match[1]))];
  return { errors, overflow, undefined: undefinedNames };
}

function webToPdf(context, html, output) {
  const profile = path.join(context.work, 'chrome');
  // Chrome's own sandbox needs user namespaces a container or an agent's sandbox may not give; the page is this project's own.
  const result = run('chrome', ['--headless', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${profile}`, `--print-to-pdf=${output}`, pathToFileURL(html).href]);
  if (!fs.existsSync(output)) throw new Error(`Chrome made no PDF: ${String(result.stderr).trim().split('\n').at(-1)}`);
}

function officeToPdf(context, file, output) {
  const folder = path.join(context.work, 'office');
  run('soffice', [`-env:UserInstallation=${pathToFileURL(path.join(context.work, 'office-profile')).href}`, '--headless', '--convert-to', 'pdf', '--outdir', folder, file]);
  const made = path.join(folder, `${path.basename(file).replace(/\.\w+$/u, '')}.pdf`);
  if (!fs.existsSync(made)) throw new Error(`LibreOffice could not turn ${path.basename(file)} into a PDF; install ${file.endsWith('.pptx') ? 'libreoffice-impress' : 'libreoffice-writer'}`);
  fs.copyFileSync(made, output);
}

/** Page images of a PDF, for eyes: the agent's and the author's. */
function preview(pdf, folder, dpi = 70) {
  if (!program('pdftoppm')) return [];
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  run('pdftoppm', ['-r', String(dpi), '-png', pdf, path.join(folder, 'page')]);
  return fs.readdirSync(folder).sort().map((name) => path.join(folder, name));
}

function renderOne(context, document, formats) {
  const folder = path.join(context.out, document.id);
  fs.mkdirSync(folder, { recursive: true });
  context.unresolved = new Set();
  context.problems = [];
  const header = document.header ? targets.fill(document.header, context.fields) : '';
  const given = context.files?.map((file) => unmatter(fs.readFileSync(file, 'utf8'))).join('\n\n');
  const { markdown, missing } = context.files
    ? { markdown: document.slides || document.references === 'none' || !cites(given) ? given : `${given}\n\n${referenceList(1)}`, missing: [] }
    : assemble(document, context.sections, context.fields);
  const source = path.join(context.work, `${document.id}.md`);
  fs.writeFileSync(source, markdown);
  const title = document.title_block === false ? {} : { title: context.title, ...(document.subtitle ? { subtitle: document.subtitle } : {}), ...(context.author ? { author: context.author } : {}) };
  const at = (extension) => path.join(folder, `${document.id}.${extension}`);
  const files = [];
  const failed = [];
  const attempt = (format, make) => {
    try {
      const made = make();
      files.push(...(Array.isArray(made) ? made : [made]));
    } catch (error) {
      failed.push({ format, reason: error.message });
    }
  };
  // The reference list a funder wants as a file of its own comes from the same run of the same text.
  const parts = document.references === 'separate' && !context.files ? [['', { ...title }], ['-references', { 'only-references': true }]] : [['', title]];

  for (const format of formats) {
    if (format === 'docx') attempt(format, () => parts.map(([suffix, metadata]) => {
      const template = path.join(context.work, 'template.docx');
      if (document.template) fs.copyFileSync(path.resolve(context.root, document.template), template);
      else fs.writeFileSync(template, office.wordTemplate(run('pandoc', ['--print-default-data-file', 'reference.docx'], { binary: true }).stdout, { page: document.page, text: document.text, header, accent: context.styled ? context.brand.accent : null }));
      const output = at('docx').replace(/\.docx$/u, `${suffix}.docx`);
      pandoc(context, [...common(context, document, { metadata }), `--reference-doc=${template}`, source, '-o', output]);
      return output;
    }));
    if (format === 'pptx' || (format === 'pdf' && document.slides && !formats.includes('pptx'))) attempt(format, () => {
      const template = path.join(context.work, 'template.pptx');
      if (document.template) fs.copyFileSync(path.resolve(context.root, document.template), template);
      else fs.writeFileSync(template, office.slideTemplate(run('pandoc', ['--print-default-data-file', 'reference.pptx'], { binary: true }).stdout, { font: document.text.font, ...context.brand }));
      const output = format === 'pptx' ? at('pptx') : path.join(context.work, `${document.id}.pptx`);
      pandoc(context, [...common(context, document, { metadata: title }), '--slide-level=2', `--reference-doc=${template}`, source, '-o', output]);
      if (!document.template) fs.writeFileSync(output, office.finishSlides(fs.readFileSync(output), header));
      context.slides = output;
      return format === 'pptx' ? output : [];
    });
    if (format === 'latex') attempt(format, () => latexProject(context, document, source, title));
    if (format === 'txt') attempt(format, () => document.parts.map((part) => {
      const mine = context.sections.filter((section) => section.part === `${document.id}/${part.id}` || (section.part === null && section.id === part.id));
      const file = path.join(folder, `${part.id}.txt`);
      const input = path.join(context.work, 'part.md');
      fs.writeFileSync(input, partBody(part, mine));
      fs.writeFileSync(file, `${String(pandoc(context, [...common(context, document, { metadata: { 'suppress-bibliography': true } }), '--to=plain', '--wrap=none', input])).trim()}\n`);
      return file;
    }));
  }
  if (formats.includes('pdf')) attempt('pdf', () => {
    if (document.slides) {
      if (!context.slides) throw new Error('the slides could not be made');
      officeToPdf(context, context.slides, at('pdf'));
      return at('pdf');
    }
    if (document.latex && !context.engine) {
      const [main] = latexProject(context, document, source, title);
      const made = compile(main);
      for (const key of made.undefined) context.unresolved.add(key);
      context.problems.push(...made.overflow, ...made.errors.map((line) => `${VENUE_ERROR} ${line}`));
      if (!made.pdf) throw new Error(`LaTeX: ${made.errors.join('; ')}`);
      fs.renameSync(made.pdf, at('pdf'));
      return at('pdf');
    }
    const engine = context.engine ?? document.engine ?? (program('pdflatex') ? 'latex' : 'web');
    return parts.map(([suffix, metadata]) => {
      const output = at('pdf').replace(/\.pdf$/u, `${suffix}.pdf`);
      if (engine === 'web') {
        const html = path.join(context.work, `${document.id}.html`);
        const head = path.join(context.work, 'head.html');
        fs.writeFileSync(head, webStyle(document, header, context.brand));
        pandoc(context, [...common(context, document, { metadata: { pagetitle: context.title, 'document-css': false, ...metadata } }), '--to=html5', '--standalone', '--embed-resources', '--mathml', '--section-divs=false', '-V', 'document-css=', `--include-in-header=${head}`, source, '-o', html].filter((arg) => arg !== '--section-divs=false'));
        webToPdf(context, html, output);
      } else {
        const head = path.join(context.work, 'head.tex');
        fs.writeFileSync(head, texHeader(document, header));
        const tex = path.join(context.work, `${document.id}.tex`);
        pandoc(context, [...common(context, document, { metadata }), '--to=latex', '--standalone', '-V', 'fontsize=11pt', '-V', `geometry=${geometry(document)}`, `--include-in-header=${head}`, source, '-o', tex]);
        latexToPdf(context, tex, output);
      }
      return output;
    });
  });

  const pdf = files.find((file) => file === at('pdf')) ?? null;
  const texts = document.form ? document.parts.map((part) => [part.id, path.join(folder, `${part.id}.txt`)]).filter(([, file]) => fs.existsSync(file)) : partTexts(context, document);
  const report = checker.check({
    document, pdf, texts: Object.fromEntries(texts.map(([id, value]) => [id, document.form ? fs.readFileSync(value, 'utf8').trim() : value])), run, missingProgram: program('pdftohtml') ? null : PROGRAMS.pdftohtml.install
  });
  for (const part of document.parts.filter((entry) => entry.no_repeat_of)) {
    const said = plainWords(textOf(context, part.no_repeat_of));
    const again = textOf(context, `${document.id}/${part.id}`).split(/(?<=[.!?])\s+/u).filter((sentence) => plainWords(sentence).split(' ').length > 7 && said.includes(plainWords(sentence)));
    if (again.length) report.findings.push({ severity: 'warning', what: `${part.title} repeats ${again.length} sentence${again.length === 1 ? '' : 's'} of ${part.no_repeat_of}, which its readers already have: "${again[0].trim().slice(0, 120)}"` });
  }
  for (const name of missing) report.findings.unshift({ severity: 'error', what: `not written yet: ${name}` });
  for (const key of context.unresolved) report.findings.unshift({ severity: 'error', what: `cited but in no bibliography: ${key}` });
  for (const line of new Set(context.problems)) report.findings.push({ severity: line.startsWith(VENUE_ERROR) || /Could not|not found/u.test(line) ? 'error' : 'warning', what: line });
  const result = {
    id: document.id, title: document.title ?? document.id, files: files.map(context.relative), failed, ...report,
    ok: failed.length === 0 && !report.findings.some((finding) => finding.severity === 'error'),
    preview: pdf ? preview(pdf, path.join(folder, 'preview')).map(context.relative) : []
  };
  if (!context.files) fs.writeFileSync(path.join(folder, 'check.json'), `${JSON.stringify({ schema: 'panwrite.check/v1', made_at: new Date().toISOString(), ...result }, null, 2)}\n`);
  return result;
}

/** The text of a file that is no plain text, or null when it cannot be read here. */
function convert(name, file) {
  if (!program(name)) return null;
  const result = name === 'pandoc' ? run(name, ['--to=plain', '--wrap=none', file]) : run(name, ['-q', file, '-']);
  return result.status === 0 ? String(result.stdout) : null;
}

const textOf = (context, name) => context.sections.filter((section) => section.part === name).map((section) => section.text ?? '').join('\n');
const plainWords = (text) => text.toLowerCase().replace(/\[[^\]]*@[^\]]*\]|[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/gu, ' ').trim();

// Plain text of the parts that have a limit in characters or words.
function partTexts(context, document) {
  return document.parts.filter((part) => part.max_characters || part.max_words).map((part) => {
    const mine = context.sections.filter((section) => section.part === `${document.id}/${part.id}` || (section.part === null && section.id === part.id));
    const input = path.join(context.work, 'part.md');
    fs.writeFileSync(input, partBody(part, mine));
    return [part.id, String(pandoc(context, [`--from=${MARKDOWN}`, '--to=plain', '--wrap=none', input])).trim()];
  });
}

// An editable LaTeX project for a venue: its class, native numbering, \citep and a .bib file.
function latexProject(context, document, source, title) {
  const folder = path.join(context.out, document.id, 'latex');
  fs.mkdirSync(folder, { recursive: true });
  const { class: name = 'article', options = [], bibliography_style: style } = document.latex ?? {};
  const main = path.join(folder, 'main.tex');
  const cited = context.bibliography.length > 0 && cites(fs.readFileSync(source, 'utf8'));
  const numeric = (document.citation_style ?? context.citationStyle ?? 'numeric') !== 'author-date';
  const input = path.join(context.work, 'native.md');
  fs.writeFileSync(input, fs.readFileSync(source, 'utf8')
    .replace(/(?:^|\n)#+ References \{#references-title[^\n]*\n+::: \{#refs\}\n:::/gu, '').replace(/::: \{#refs\}\n:::/gu, '').replace(/::: new-page\n:::/gu, ''));
  pandoc(context, [
    ...common({ ...context, bibliography: [] }, document, { native: true, metadata: { ...title, 'native-numbers': true } }),
    '--to=latex', '--standalone', `--template=${path.join(ASSETS, 'venue.tex')}`, '--natbib', '-V', `documentclass=${name}`, ...options.flatMap((option) => ['-V', `classoption=${option}`]),
    ...(numeric ? ['-V', 'numeric=true'] : []), ...(cited ? ['-V', 'bibliography=references', '-V', `biblio-style=${style ?? 'plainnat'}`] : []), `--extract-media=${path.join(folder, 'media')}`, input, '-o', main
  ]);
  fs.writeFileSync(main, venueTex(fs.readFileSync(main, 'utf8'), folder));
  if (!cited) return [main];
  const bib = path.join(folder, 'references.bib');
  fs.writeFileSync(bib, pandoc(context, ['--to=bibtex', ...context.bibliography]));
  return [main, bib];
}

// pandoc's LaTeX as a person would write it: floating tables, numbered equations, an abstract, no anchors.
function venueTex(source, folder) {
  return source.replaceAll(`${folder.split(path.sep).join('/')}/`, '')
    .replace(/\\hypertarget\{[^}]*\}\{%\n(\\(?:(?:sub)*section|(?:sub)?paragraph)\*?\{[\s\S]*?\}\\label\{[^}]*\})\}/gu, '$1')
    .replace(/\\hypertarget\{[^}]*\}\{%\n(\\centering[\s\S]*?)\n\}\n\\end\{figure\}/gu, '$1\n\\end{figure}')
    .replace(/(\\includegraphics\[width=[\d.]*)\\textwidth,height=\\textheight/gu, '$1\\linewidth')
    .replace(/\\\[((?:(?!\\\])[\s\S])*?)\s*(\\label\{eq:[^}]*\})\\\]/gu, '\\begin{equation}\n$1 $2\n\\end{equation}')
    .replace(/(\\label\{([^}]+)\})\}\s*\\label\{\2\}/gu, '$1}')
    .replace(/\\begin\{longtable\}\[\]\{([^\n]*(?:\n(?!\\caption|\\toprule)[^\n]*)*)\}\n([\s\S]*?)\\end\{longtable\}/gu, (_all, columns, content) => {
      const [, caption = '', rest] = /^(\\caption\{[\s\S]*?\})\\tabularnewline\n([\s\S]*)$/u.exec(content) ?? [null, '', content];
      const head = rest.split(/\\end(?:first)?head\n/u);
      const rows = head.at(-1).replace(/^[\s\S]*\\end(?:last)?foot\n/u, '').replace(/\\bottomrule[^\n]*\n?$/u, '');
      return `\\begin{table}[tb]\n\\centering\n${caption}\n\\begin{tabular}{${columns}}\n${head.length > 1 ? head[0] : ''}${rows}\\bottomrule\n\\end{tabular}\n\\end{table}`;
    })
    .replaceAll('\\noalign{}', '').replace(/\\def\\labelenumi\{[^\n]*\}\n/gu, '')
    .replace(/\\section\{Abstract\}(?:\\label\{[^}]*\})?\s*([\s\S]*?)\s*(?=\\section|\\bibliographystyle|\\end\{document\})/u, '\\begin{abstract}\n$1\n\\end{abstract}\n\n')
    .replace(/[^\u0000-\u007e]/gu, (char) => TEX_CHARACTERS[char] ?? char);
}

/** Compiles a LaTeX project, with its bibliography, and reports errors by line. */
function compile(file) {
  const folder = path.dirname(path.resolve(file));
  const name = path.basename(file).replace(/\.tex$/u, '');
  const before = new Set(fs.readdirSync(folder));
  const pass = () => run('pdflatex', ['-interaction=nonstopmode', '-no-shell-escape', '-file-line-error', name], { cwd: folder });
  pass();
  const read = (extension) => { try { return fs.readFileSync(path.join(folder, `${name}.${extension}`), 'latin1'); } catch { return ''; } };
  let bibliographyLog = '';
  if (/\\bibdata/u.test(read('aux')) || fs.existsSync(path.join(folder, `${name}.bcf`))) {
    const tool = fs.existsSync(path.join(folder, `${name}.bcf`)) ? 'biber' : 'bibtex';
    bibliographyLog = String(spawnSync(tool, [name], { cwd: folder, encoding: 'utf8', timeout: 120000 }).stdout ?? '');
    pass();
  }
  pass();
  const { errors, overflow, undefined: names } = texErrors(read('log').replace(/^(?:\.\/)?[^:\n]+:(\d+): /gmu, '! line $1: '));
  const pdf = path.join(folder, `${name}.pdf`);
  for (const extension of ['aux', 'log', 'out', 'blg', 'toc', 'bcf', 'run.xml']) if (!before.has(`${name}.${extension}`)) fs.rmSync(path.join(folder, `${name}.${extension}`), { force: true });
  return {
    ok: errors.length === 0 && names.length === 0 && fs.existsSync(pdf), pdf: fs.existsSync(pdf) ? pdf : null, errors: errors.slice(0, 20),
    undefined: names, overflow: overflow.slice(0, 20), bibliography: bibliographyLog.split('\n').filter((line) => /^(?:Warning|I couldn't|ERROR|WARN)/u.test(line)).slice(0, 20)
  };
}

function withWork(task) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'panwrite-'));
  try {
    return task(work);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

/** Makes the asked formats of the asked documents and checks them. */
function render(options) {
  need('pandoc');
  const root = options.root ?? projectRoot();
  const manifest = json(path.join(root, '.planning/project.json'));
  const config = json(path.join(root, '.planning/config.json'));
  const target = options.target ? targets.read(path.resolve(options.target)) : targets.ofProject(root);
  const loose = Boolean(options.files?.length);
  // A Markdown file that should become PowerPoint is a talk, also in a project whose target describes other documents.
  const talk = loose && !options.document && options.formats?.includes('pptx');
  const name = loose ? path.basename(options.files[0]).replace(/\.\w+$/u, '').toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^[^a-z]+|-$/gu, '') || 'document' : manifest?.id ?? 'document';
  const plain = targets.resolve({ schema: 'panwrite.target/v1', documents: [{ id: name, ...(talk ? { slides: true, text: { font: 'Calibri', size: 18 } } : {}) }] }, name).documents[0];
  const documents = talk || !target ? [plain] : target.documents;
  const chosen = options.document ? documents.filter((document) => document.id === options.document) : documents;
  if (chosen.length === 0) throw new Error(`the target has no document ${options.document}; it has ${documents.map((document) => document.id).join(', ')}`);
  if (loose && chosen.length > 1) throw new Error(`name the document these files are: --document=${documents.map((document) => document.id).join('|')}`);
  const sections = loose ? [] : sectionsOf(root);
  if (!loose && sections.length === 0) throw new Error('no outline in .planning/ here; name the Markdown files to render, or run this in the project folder');
  if (!target && !loose) plain.parts = sections.map((section) => ({ id: section.id, title: section.title }));
  const stray = target ? sections.filter((section) => !documents.some((document) => document.parts.some((part) => section.part === `${document.id}/${part.id}` || (section.part === null && section.id === part.id)))) : [];
  return withWork((work) => {
    const context = {
      root, work, sections, engine: options.engine,
      files: loose ? options.files.map((file) => path.resolve(file)) : null,
      fields: target?.fields ?? {}, title: options.title ?? manifest?.title ?? '', author: options.author ?? null, language: config?.language ?? 'en-US',
      citationStyle: config?.citation_style, bibliography: bibliography(root, options.bibliography, work),
      brand: { accent: '1F4E79', second: 'C8553D', ...target?.brand }, styled: Boolean(target?.brand),
      out: path.resolve(options.out ?? path.join(root, 'deliverables')), relative: (file) => path.relative(root, file).split(path.sep).join('/')
    };
    const made = chosen.map((document) => {
      const formats = options.formats ?? (document.form ? ['txt'] : document.slides ? ['pptx', 'pdf'] : ['pdf', 'docx']);
      for (const format of formats) if (!FORMATS.includes(format)) throw new Error(`unknown format ${format}; use ${FORMATS.join(', ')}`);
      return renderOne(context, document, document.form ? ['txt'] : formats);
    });
    return { ok: made.every((entry) => entry.ok) && stray.length === 0, target: target?.id ?? null, documents: made, ...(stray.length ? { unplaced: stray.map((section) => `${section.id}: give this outline section a part, one of ${documents.flatMap((document) => document.parts.map((part) => `${document.id}/${part.id}`)).join(', ')}`) } : {}) };
  });
}

/** Prints an HTML page, such as a poster, to PDF at the page size its own @page rule states. */
function print(file) {
  return withWork((work) => {
    const output = path.resolve(file).replace(/\.html?$/u, '.pdf');
    webToPdf({ work }, path.resolve(file), output);
    return { ok: true, pdf: output, preview: preview(output, path.join(path.dirname(output), 'preview'), 20), ...checker.measure(output, run) };
  });
}

/** What a colleague changed in a Word file, against the file that was sent when it is still there. */
function review(file, against) {
  const tree = (input) => JSON.parse(run('pandoc', ['--from=docx', '--to=json', '--track-changes=all', path.resolve(input)]).stdout);
  const sent = against ?? [path.join(projectRoot(), 'deliverables', path.basename(file).replace(/\.docx$/iu, ''), path.basename(file))].find((entry) => fs.existsSync(entry) && path.resolve(entry) !== path.resolve(file));
  return { against: sent ?? null, ...office.reviewOf(tree(file), sent ? tree(sent) : null) };
}

module.exports = { render, compile, print, review, run, program, PROGRAMS, projectRoot, sectionsOf, bibFiles, sourcesOf, convert };
