'use strict';

// Word and PowerPoint files: the zip container, the style templates pandoc
// fills (made here from pandoc's own defaults, to the target's page, font and
// color rules), and reading what a colleague changed in a returned Word file.
const zlib = require('zlib');

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function readZip(data) {
  const end = data.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('not an Office file (no zip directory)');
  const files = new Map();
  let at = data.readUInt32LE(end + 16);
  for (let left = data.readUInt16LE(end + 10); left > 0; left -= 1) {
    const method = data.readUInt16LE(at + 10);
    const size = data.readUInt32LE(at + 20);
    const nameLength = data.readUInt16LE(at + 28);
    const local = data.readUInt32LE(at + 42);
    const name = data.toString('utf8', at + 46, at + 46 + nameLength);
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const body = data.subarray(start, start + size);
    if (!name.endsWith('/')) files.set(name, method === 8 ? zlib.inflateRawSync(body) : Buffer.from(body));
    at += 46 + nameLength + data.readUInt16LE(at + 30) + data.readUInt16LE(at + 32);
  }
  return files;
}

function writeZip(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, content] of files) {
    const body = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const packed = zlib.deflateRawSync(body);
    const label = Buffer.from(name, 'utf8');
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0);
    head.writeUInt16LE(0x0800, 2);
    head.writeUInt16LE(8, 4);
    head.writeUInt32LE(0x00210000, 6);
    head.writeUInt32LE(crc32(body), 10);
    head.writeUInt32LE(packed.length, 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt16LE(label.length, 22);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), head, label, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    directory.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), head, tail, label);
    offset += 30 + label.length + packed.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, central, end]);
}

const xml = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function edit(files, name, change) {
  const before = files.get(name)?.toString('utf8');
  if (before === undefined) throw new Error(`pandoc's template has no ${name}`);
  files.set(name, change(before));
}

// A Word paragraph style in points. Spacing in a Word file counts twentieths, sizes count halves.
function paragraphStyle(id, name, options) {
  const { basedOn = 'Normal', next = 'BodyText', size, bold, italic, color, before = 0, after = 0, keep, level, align, hanging } = options;
  return [
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>`,
    id === 'Normal' ? '' : `<w:basedOn w:val="${basedOn}"/><w:next w:val="${next}"/>`,
    '<w:qFormat/><w:pPr>',
    keep ? '<w:keepNext/><w:keepLines/>' : '',
    `<w:spacing w:before="${Math.round(before * 20)}" w:after="${Math.round(after * 20)}" w:line="240" w:lineRule="auto"/>`,
    hanging ? `<w:ind w:left="${hanging * 20}" w:hanging="${hanging * 20}"/>` : '',
    align ? `<w:jc w:val="${align}"/>` : '',
    level === undefined ? '' : `<w:outlineLvl w:val="${level}"/>`,
    '</w:pPr><w:rPr>',
    bold ? '<w:b/><w:bCs/>' : '',
    italic ? '<w:i/><w:iCs/>' : '',
    color ? `<w:color w:val="${color}"/>` : '',
    size ? `<w:sz w:val="${Math.round(size * 2)}"/><w:szCs w:val="${Math.round(size * 2)}"/>` : '',
    '</w:rPr></w:style>'
  ].join('');
}

const PART = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const WORD = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

/** pandoc's Word template with the target's page, margins, font, sizes, header and page number. */
function wordTemplate(defaults, { page, text, header, accent }) {
  const files = readZip(defaults);
  const { size, font } = text;
  const color = accent ?? '000000';
  const styles = {
    BodyText: ['Body Text', { after: size * 0.4 }],
    Compact: ['Compact', { after: 1 }],
    Title: ['Title', { size: size + 6, bold: true, color, after: 6, keep: true }],
    Subtitle: ['Subtitle', { size: size + 2, after: 6, keep: true }],
    Author: ['Author', { size, after: 2, keep: true }],
    Date: ['Date', { size, after: 6, keep: true }],
    Heading1: ['heading 1', { size: size + 3, bold: true, color, before: 10, after: 4, keep: true, level: 0 }],
    Heading2: ['heading 2', { size: size + 1, bold: true, color, before: 8, after: 3, keep: true, level: 1 }],
    Heading3: ['heading 3', { size, bold: true, italic: true, before: 6, after: 2, keep: true, level: 2 }],
    Heading4: ['heading 4', { size, italic: true, before: 4, after: 2, keep: true, level: 3 }],
    Bibliography: ['Bibliography', { after: 2, hanging: 18 }],
    Caption: ['caption', { size: text.min_size ?? size - 1, after: 6 }],
    FootnoteText: ['footnote text', { size: text.min_size ?? size - 2 }]
  };
  edit(files, 'word/styles.xml', (source) => {
    let out = source
      .replace(/<w:rFonts w:asciiTheme="m(?:ajor|inor)HAnsi"[^>]*\/>/gu, `<w:rFonts w:ascii="${xml(font)}" w:hAnsi="${xml(font)}" w:cs="${xml(font)}" w:eastAsia="${xml(font)}"/>`)
      .replace(/(<w:rPrDefault>[\s\S]*?)<w:sz w:val="\d+" \/>\s*<w:szCs w:val="\d+" \/>/u, `$1<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>`)
      .replace(/<w:pPrDefault>[\s\S]*?<\/w:pPrDefault>/u, '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault>');
    for (const [id, [name, options]] of Object.entries(styles)) {
      const known = new RegExp(`<w:style [^>]*w:styleId="${id}">[\\s\\S]*?</w:style>`, 'u');
      const made = paragraphStyle(id, name, options);
      out = known.test(out) ? out.replace(known, made) : out.replace('</w:styles>', `${made}</w:styles>`);
    }
    return out;
  });
  const twips = (points) => Math.round(points * 20);
  const line = (content, align) => `<w:p><w:pPr><w:jc w:val="${align}"/></w:pPr>${content}</w:p>`;
  const extra = [];
  if (header) extra.push(['header', 'headerReference', `<w:hdr ${WORD}>${line(`<w:r><w:t xml:space="preserve">${xml(header)}</w:t></w:r>`, 'center')}</w:hdr>`]);
  if (page.numbers !== false) extra.push(['footer', 'footerReference', `<w:ftr ${WORD}>${line('<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>', 'center')}</w:ftr>`]);
  for (const [kind, , body] of extra) {
    files.set(`word/${kind}1.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${body}`);
    edit(files, 'word/_rels/document.xml.rels', (source) => source.replace('</Relationships>', `<Relationship Type="${PART}/${kind}" Id="rIdPw${kind}" Target="${kind}1.xml"/></Relationships>`));
    edit(files, '[Content_Types].xml', (source) => source.replace('</Types>', `<Override PartName="/word/${kind}1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml"/></Types>`));
  }
  const edge = Math.min(page.top, page.bottom) / 2;
  edit(files, 'word/document.xml', (source) => source.replace(/<w:sectPr\s*\/>|<w:sectPr>[\s\S]*?<\/w:sectPr>/u, [
    '<w:sectPr>',
    ...extra.map(([kind, reference]) => `<w:${reference} w:type="default" r:id="rIdPw${kind}"/>`),
    `<w:pgSz w:w="${twips(page.width)}" w:h="${twips(page.height)}"/>`,
    `<w:pgMar w:top="${twips(page.top)}" w:right="${twips(page.right)}" w:bottom="${twips(page.bottom)}" w:left="${twips(page.left)}" w:header="${twips(edge)}" w:footer="${twips(edge)}" w:gutter="0"/>`,
    '</w:sectPr>'
  ].join('')));
  return writeZip(files);
}

/** pandoc's PowerPoint template: left titles, one accent color, dark opening and section slides. */
function slideTemplate(defaults, { font, accent, second }) {
  const files = readZip(defaults);
  const EMU = 12700;
  const box = (x, y, w, h) => `<a:off x="${x * EMU}" y="${y * EMU}"/><a:ext cx="${w * EMU}" cy="${h * EMU}"/>`;
  const place = (source, name, position) => source.replace(new RegExp(`(name="${name}[^"]*"[\\s\\S]*?<p:spPr>)(?:<a:xfrm>[\\s\\S]*?</a:xfrm>)?`, 'u'), `$1<a:xfrm>${position}</a:xfrm>`).replace(new RegExp(`(name="${name}[^"]*"(?:(?!</p:sp>)[\\s\\S])*?)<p:spPr\\s*/>`, 'u'), `$1<p:spPr><a:xfrm>${position}</a:xfrm></p:spPr>`);
  const bar = (id, position) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Accent"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm>${position}</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:schemeClr val="accent1"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;
  edit(files, 'ppt/theme/theme1.xml', (source) => source
    .replace(/<a:dk2>[\s\S]*?<\/a:dk2>/u, `<a:dk2><a:srgbClr val="${accent}"/></a:dk2>`)
    .replace(/<a:accent1>[\s\S]*?<\/a:accent1>/u, `<a:accent1><a:srgbClr val="${accent}"/></a:accent1>`)
    .replace(/<a:accent2>[\s\S]*?<\/a:accent2>/u, `<a:accent2><a:srgbClr val="${second}"/></a:accent2>`)
    .replace(/<a:hlink>[\s\S]*?<\/a:hlink>/u, `<a:hlink><a:srgbClr val="${accent}"/></a:hlink>`)
    .replace(/<a:(majorFont|minorFont)><a:latin typeface="[^"]*"/gu, `<a:$1><a:latin typeface="${xml(font)}"`));
  edit(files, 'ppt/slideMasters/slideMaster1.xml', (source) => {
    let out = place(source, 'Title Placeholder', box(36, 18, 648, 52));
    out = place(out, 'Text Placeholder', box(36, 82, 648, 280));
    out = place(out, 'Slide Number Placeholder', box(634, 378, 50, 18));
    out = place(out, 'Footer Placeholder', box(36, 378, 420, 18));
    out = out.replace('</p:grpSpPr>', `</p:grpSpPr>${bar(90, box(0, 0, 720, 5))}`)
      .replace(/(name="Footer Placeholder[\s\S]*?)<a:lvl1pPr algn="ctr">/u, '$1<a:lvl1pPr algn="l">')
      .replace(/<p:titleStyle><a:lvl1pPr algn="ctr"([\s\S]*?)<a:defRPr sz="3300" kern="1200"><a:solidFill><a:schemeClr val="tx1"\/>/u, '<p:titleStyle><a:lvl1pPr algn="l"$1<a:defRPr sz="2400" b="1" kern="1200"><a:solidFill><a:schemeClr val="tx2"/>');
    const body = /<p:bodyStyle>[\s\S]*?<\/p:bodyStyle>/u.exec(out)[0];
    const sizes = { 2400: 1800, 2100: 1600, 1800: 1400, 1500: 1400 };
    return out.replace(body, body.replace(/sz="(2400|2100|1800|1500)"/gu, (_all, size) => `sz="${sizes[size]}"`)
      .replaceAll('<a:spcPct val="20000"/>', '<a:spcPts val="700"/>')
      .replace(/marL="342900" indent="-342900"/u, 'marL="228600" indent="-228600"')
      .replace(/marL="685800" indent="-342900"/u, 'marL="457200" indent="-228600"'));
  });
  const dark = (source) => source.replace(/<p:cSld name="([^"]*)">/u, '<p:cSld name="$1"><p:bg><p:bgPr><a:solidFill><a:schemeClr val="tx2"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>').replace('<p:sldLayout ', '<p:sldLayout showMasterSp="0" ');
  const white = (source, name, sz, anchor, bold) => source.replace(new RegExp(`(name="${name}[^"]*"[\\s\\S]*?<p:txBody>)[\\s\\S]*?(<a:p>)`, 'u'), `$1<a:bodyPr anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${sz}" b="${bold ? 1 : 0}"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:defRPr></a:lvl1pPr></a:lstStyle>$2`);
  edit(files, 'ppt/slideLayouts/slideLayout1.xml', (source) => white(white(place(place(dark(source), 'Title', box(48, 90, 624, 130)), 'Subtitle', box(48, 232, 624, 90)), 'Title', 3400, 'b', true), 'Subtitle', 1800, 't', false));
  edit(files, 'ppt/slideLayouts/slideLayout3.xml', (source) => white(white(place(place(dark(source), 'Title', box(48, 120, 624, 100)), 'Text Placeholder', box(48, 230, 624, 80)), 'Title', 3000, 'b', true), 'Text Placeholder', 1600, 't', false));
  edit(files, 'ppt/slideLayouts/slideLayout4.xml', (source) => place(place(source, 'Content Placeholder 2', box(36, 82, 314, 280)), 'Content Placeholder 3', box(370, 82, 314, 280)).replace(/sz="2100"/gu, 'sz="1600"').replace(/sz="1800"/gu, 'sz="1400"').replace(/sz="(?:1500|1350)"/gu, 'sz="1400"'));
  // pandoc's "Content with Caption": text beside a figure or table, under the usual title.
  edit(files, 'ppt/slideLayouts/slideLayout8.xml', (source) => place(place(place(source, 'Title', box(36, 18, 648, 52)), 'Content Placeholder', box(290, 82, 394, 280)), 'Text Placeholder', box(36, 82, 236, 280))
    .replace(/(name="Title[\s\S]*?)sz="1500" b="1"/u, '$1sz="2400" b="1"').replace(/sz="(?:1050|900|750|675)"/gu, 'sz="1600"').replace(/sz="2400"(?! b)/u, 'sz="1600"').replace(/sz="(?:2100|1800|1500)"/gu, 'sz="1400"'));
  return writeZip(files);
}

/** What pandoc leaves out of the slides it writes: footer, slide number, and a table text size that can be read. */
function finishSlides(slides, footer) {
  const files = readZip(slides);
  const small = '<a:rPr lang="en-US" sz="900"><a:solidFill><a:srgbClr val="6B7480"/></a:solidFill><a:latin typeface="+mn-lt"/></a:rPr>';
  const holder = (id, name, type, idx, content) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="${type}" sz="quarter" idx="${idx}"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p>${content}</a:p></p:txBody></p:sp>`;
  for (const name of files.keys()) {
    const number = /^ppt\/slides\/slide(\d+)\.xml$/u.exec(name)?.[1];
    if (!number || /slideLayout[13]\.xml/u.test(files.get(`ppt/slides/_rels/slide${number}.xml.rels`).toString('utf8'))) continue;
    edit(files, name, (source) => source
      .replace(/<a:tbl>[\s\S]*?<\/a:tbl>/gu, (table) => {
        const rows = table.split('<a:tr ').length - 1;
        const size = rows <= 7 ? 1600 : rows <= 10 ? 1400 : 1200;
        return table.replace(/<a:rPr\b(?![^>]*\bsz=)/gu, `<a:rPr sz="${size}"`);
      })
      .replace('</p:spTree>', `${footer ? holder(9001, 'Footer', 'ftr', 11, `<a:pPr algn="l"/><a:r>${small}<a:t>${xml(footer)}</a:t></a:r>`) : ''}${holder(9002, 'Slide Number', 'sldNum', 12, `<a:fld id="{C5EF2332-01BF-834F-8236-50238282D533}" type="slidenum">${small}<a:t>${number}</a:t></a:fld>`)}</p:spTree>`));
  }
  return writeZip(files);
}

// --- a colleague's edits -------------------------------------------------------

// Reads pandoc's syntax tree of a Word file with every tracked change kept.
// Each paragraph becomes its text before and after the changes, plus the comments on it.
function paragraphsOf(tree) {
  const out = [];
  const comments = new Map();
  let heading = null;
  const attributes = (attr) => Object.fromEntries(attr[2]);
  function inlines(list, into, state) {
    const add = (text) => {
      if (!state.inserted) into.old += text;
      if (!state.deleted) into.new += text;
      for (const id of state.open) comments.get(id).on += text;
    };
    for (const item of list) {
      const { t, c } = item;
      if (t === 'Str') add(c);
      else if (t === 'Space' || t === 'SoftBreak' || t === 'LineBreak') add(' ');
      else if (t === 'Code' || t === 'Math') add(c[1]);
      else if (t === 'Span') {
        const kinds = c[0][1];
        const about = attributes(c[0]);
        if (kinds.includes('comment-start')) {
          const note = { author: about.author, date: about.date, on: '', text: plain(c[1]) };
          comments.set(about.id, note);
          into.comments.push(note);
          state.open.add(about.id);
        } else if (kinds.includes('comment-end')) state.open.delete(about.id);
        else {
          const inserted = kinds.includes('insertion') || kinds.includes('paragraph-insertion');
          const deleted = kinds.includes('deletion') || kinds.includes('paragraph-deletion');
          if (inserted || deleted) into.authors.add(about.author);
          inlines(c[1], into, { ...state, inserted: state.inserted || inserted, deleted: state.deleted || deleted });
        }
      } else if (t === 'Note') blocks(c);
      else if (Array.isArray(c)) {
        const nested = c.filter(Array.isArray).at(t === 'Link' || t === 'Image' ? 1 : -1) ?? c;
        inlines(nested.every((entry) => entry?.t) ? nested : c.filter((entry) => entry?.t), into, state);
      }
    }
  }
  function plain(list) {
    const into = { old: '', new: '', comments: [], authors: new Set() };
    inlines(list, into, { open: new Set() });
    return into.new.trim();
  }
  const open = new Set();
  function blocks(list) {
    for (const block of list) {
      if (['Para', 'Plain', 'Header'].includes(block.t)) {
        const into = { heading, old: '', new: '', comments: [], authors: new Set() };
        inlines(block.t === 'Header' ? block.c[2] : block.c, into, { open });
        into.old = into.old.replace(/\s+/gu, ' ').trim();
        into.new = into.new.replace(/\s+/gu, ' ').trim();
        if (block.t === 'Header') heading = into.new;
        out.push(into);
      } else if (block.t === 'BulletList') block.c.forEach(blocks);
      else if (block.t === 'OrderedList') block.c[1].forEach(blocks);
      else if (block.t === 'BlockQuote') blocks(block.c);
      else if (block.t === 'Div' || block.t === 'Figure') blocks(block.c.at(-1));
      else if (block.t === 'Table') JSON.stringify(block.c, (_key, value) => {
        if (Array.isArray(value) && value.length && value.every((entry) => entry && ['Para', 'Plain'].includes(entry.t))) { blocks(value); return null; }
        return value;
      });
    }
  }
  blocks(tree.blocks);
  return out;
}

// The paragraphs that differ between two versions, by longest common subsequence.
function changedParagraphs(before, after) {
  const width = after.length + 1;
  const table = new Uint32Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i -= 1) for (let j = after.length - 1; j >= 0; j -= 1) {
    table[i * width + j] = before[i].text === after[j].text ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i].text === after[j].text) { i += 1; j += 1; continue; }
    const removed = [];
    const added = [];
    while ((i < before.length || j < after.length) && !(i < before.length && j < after.length && before[i].text === after[j].text)) {
      if (j >= after.length || (i < before.length && table[(i + 1) * width + j] >= table[i * width + j + 1])) removed.push(before[i++]);
      else added.push(after[j++]);
    }
    for (let k = 0; k < Math.max(removed.length, added.length); k += 1) out.push({
      heading: (removed[k] ?? added[k]).heading, old: removed[k]?.text ?? '', new: added[k]?.text ?? ''
    });
  }
  return out;
}

/** Tracked changes and comments of a returned Word file, and its untracked changes against the file that was sent. */
function reviewOf(returned, sent = null) {
  const paragraphs = paragraphsOf(returned);
  const tracked = paragraphs.filter((entry) => entry.old !== entry.new)
    .map(({ heading, old, new: text, authors }) => ({ heading, old, new: text, authors: [...authors] }));
  const comments = paragraphs.flatMap((entry) => entry.comments.map((comment) => ({ heading: entry.heading, ...comment, on: comment.on.trim(), ...(comment.on.trim() === entry.new ? {} : { paragraph: entry.new }) })));
  const texts = (list, key) => list.map((entry) => ({ heading: entry.heading, text: entry[key] })).filter((entry) => entry.text);
  const untracked = sent ? changedParagraphs(texts(paragraphsOf(sent), 'new'), texts(paragraphs, 'old')) : null;
  return { tracked, comments, untracked };
}

module.exports = { wordTemplate, slideTemplate, finishSlides, reviewOf };
