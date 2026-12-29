'use strict';

// The YAML that target files use: nested maps and lists, one-line [lists] and
// {maps}, quoted and plain scalars, | and > blocks, comments. Anything else is
// an error with its line, because a rule read wrong is worse than a rule refused.

function fail(line, message) {
  throw new Error(`line ${line}: ${message}`);
}

function scalar(text, line) {
  const value = text.trim();
  if (value === '' || value === '~' || value === 'null') return null;
  if (value === 'true' || value === 'false') return value === 'true';
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u.test(value)) return Number(value);
  if (value[0] === '"') {
    try { return JSON.parse(value); } catch { fail(line, `bad quoted text ${value}`); }
  }
  if (value[0] === "'") {
    if (!/^'(?:[^']|'')*'$/u.test(value)) fail(line, `bad quoted text ${value}`);
    return value.slice(1, -1).replaceAll("''", "'");
  }
  if (/^[&*!%@`|>]/u.test(value)) fail(line, `unsupported YAML: ${value}`);
  return value;
}

// One-line collections: [a, "b, c"] and {size: A4, sides: 2cm}.
function inline(text, line) {
  let at = 0;
  const space = () => { while (text[at] === ' ') at += 1; };
  const token = (stops) => {
    space();
    const start = at;
    if (text[at] === '"' || text[at] === "'") {
      const quote = text[at];
      for (at += 1; at < text.length && text[at] !== quote; at += 1) if (quote === '"' && text[at] === '\\') at += 1;
      at += 1;
    } else while (at < text.length && !stops.includes(text[at])) at += 1;
    return text.slice(start, at);
  };
  const value = () => {
    space();
    if (text[at] !== '[' && text[at] !== '{') return scalar(token(',]}'), line);
    const map = text[at] === '{';
    const close = map ? '}' : ']';
    const out = map ? {} : [];
    at += 1;
    for (space(); text[at] !== close; space()) {
      if (at >= text.length) fail(line, `missing ${close}`);
      if (map) {
        const key = scalar(token(':'), line);
        if (text[at] !== ':') fail(line, 'missing : in a one-line map');
        at += 1;
        out[key] = value();
      } else out.push(value());
      space();
      if (text[at] === ',') at += 1;
      else if (text[at] !== close) fail(line, `expected , or ${close}`);
    }
    at += 1;
    return out;
  };
  const result = value();
  space();
  if (at < text.length) fail(line, `unexpected text: ${text.slice(at)}`);
  return result;
}

// Cuts a trailing comment, leaving # inside quotes and inside words alone.
function uncomment(text) {
  let quote = null;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quote) {
      if (char === '\\' && quote === '"') at += 1;
      else if (char === quote) quote = null;
    } else if ((char === '"' || char === "'") && (at === 0 || /[\s[{,:]/u.test(text[at - 1]))) quote = char;
    else if (char === '#' && (at === 0 || text[at - 1] === ' ')) return text.slice(0, at).trimEnd();
  }
  return text.trimEnd();
}

const KEY = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s"'[{#][^:#]*?)\s*:(?:\s+(.*))?$/u;

function parse(source) {
  const raw = source.replace(/^\uFEFF/u, '').split(/\r?\n/u);
  const lines = [];
  raw.forEach((text, index) => {
    if (/^\s*\t/u.test(text)) fail(index + 1, 'indent with spaces, not tabs');
    const body = uncomment(text);
    if (body.trim() !== '' && body !== '---') lines.push({ number: index + 1, indent: body.search(/\S/u), body: body.trim() });
  });
  let at = 0;

  function block(style, parentIndent, number) {
    const taken = [];
    let index = number;
    for (; index < raw.length; index += 1) {
      if (raw[index].trim() !== '' && raw[index].search(/\S/u) <= parentIndent) break;
      taken.push(raw[index]);
    }
    while (at < lines.length && lines[at].number <= index) at += 1;
    const depth = Math.min(...taken.filter((text) => text.trim()).map((text) => text.search(/\S/u)));
    const text = taken.map((entry) => entry.slice(depth)).join('\n').trimEnd();
    return style === '|' ? text : text.replace(/([^\n])\n(?!\n)/gu, '$1 ');
  }

  function valueOf(text, line, indent) {
    if (text === '|' || text === '>') return block(text, indent, line.number);
    if (text !== '') return text[0] === '[' || text[0] === '{' ? inline(text, line.number) : scalar(text, line.number);
    const next = lines[at];
    if (next && (next.indent > indent || (next.indent === indent && /^- |^-$/u.test(next.body)))) return node(next.indent);
    return null;
  }

  function node(indent) {
    const list = /^-(?: |$)/u.test(lines[at].body);
    const out = list ? [] : {};
    while (at < lines.length && lines[at].indent === indent && /^-(?: |$)/u.test(lines[at].body) === list) {
      const line = lines[at];
      if (list) {
        const rest = line.body.slice(1).trimStart();
        const inner = indent + (line.body.length - rest.length);
        if (rest && KEY.test(rest) && !/^[[{"']/u.test(rest)) {
          lines[at] = { number: line.number, indent: inner, body: rest };
          out.push(node(inner));
        } else {
          at += 1;
          out.push(valueOf(rest, line, indent));
        }
        continue;
      }
      const match = KEY.exec(line.body);
      if (!match) fail(line.number, `expected "key: value", found: ${line.body}`);
      const key = String(scalar(match[1], line.number));
      if (Object.hasOwn(out, key)) fail(line.number, `${key} is given twice`);
      at += 1;
      out[key] = valueOf((match[2] ?? '').trim(), line, indent);
    }
    if (at < lines.length && lines[at].indent > indent) fail(lines[at].number, 'unexpected indentation');
    return out;
  }

  if (lines.length === 0) return null;
  const result = node(lines[0].indent);
  if (at < lines.length) fail(lines[at].number, 'unexpected indentation');
  return result;
}

module.exports = { parse };
