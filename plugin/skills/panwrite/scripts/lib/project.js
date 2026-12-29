'use strict';

// Checks a project's records: each against its schema, and the links and sums
// between them.
const fs = require('fs');
const path = require('path');
const { SchemaRegistry, validateInstance } = require('./json-schema');
const targets = require('./target');

const SCHEMAS = path.resolve(__dirname, '../../assets/schemas');

const json = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };

/** The file behind a project:// address in a record. */
function fileOf(uri) {
  const name = uri.replace(/^project:\/\//u, '').replace(/\?.*$/u, '');
  const fixed = { manifest: 'project.json', config: 'config.json', state: 'state.json', decisions: 'decisions.json', 'structure/outline': 'structure/outline.json' };
  if (fixed[name]) return `.planning/${fixed[name]}`;
  if (/^sections\/[^/]+$/u.test(name)) return `.planning/${name}/section.json`;
  if (/^(?:sources|evidence|checkpoints|validations|interactions)\/[^/]+$/u.test(name)) return `.planning/${name}.json`;
  if (name.startsWith('sections/')) return `.planning/${name}.md`;
  if (name.startsWith('archives/')) return `.planning/${name}`;
  return name.replace(/^materials\//u, '');
}

function validate(root) {
  const planning = path.join(root, '.planning');
  if (!fs.existsSync(path.join(planning, 'project.json'))) throw new Error('no project here: .planning/project.json does not exist');
  const registry = new SchemaRegistry(fs.readdirSync(SCHEMAS).filter((name) => name.endsWith('.schema.json')).map((name) => path.join(SCHEMAS, name)));
  const problems = [];
  const records = new Map();
  const add = (file, what) => problems.push({ file, what });
  for (const entry of fs.readdirSync(planning, { withFileTypes: true, recursive: true })) {
    const file = path.relative(root, path.join(entry.parentPath ?? entry.path, entry.name)).split(path.sep).join('/');
    if (!entry.isFile() || !file.endsWith('.json') || /\/(?:archives\/|\.)/u.test(file)) continue;
    let record;
    try { record = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); } catch (error) { add(file, `not JSON: ${error.message}`); continue; }
    const schema = path.join(SCHEMAS, `${/^panwrite\.project\.([a-z-]+)\/v1$/u.exec(record?.schema)?.[1]}.schema.json`);
    if (!fs.existsSync(schema)) { add(file, 'its "schema" names no record kind; begin from assets/records/'); continue; }
    for (const what of validateInstance(record, registry.get(schema), schema, registry)) add(file, what);
    records.set(file, record);
  }
  const project = records.get('.planning/project.json');
  const outline = records.get('.planning/structure/outline.json');
  const exists = (uri) => ['', '.md', '.tex', '.typ'].some((ending) => fs.existsSync(path.join(root, fileOf(uri) + ending)));
  const claims = new Map();
  for (const [file, record] of records) {
    if (project && record.project_id !== undefined && record.project_id !== project.id) add(file, `belongs to project ${record.project_id}, not ${project.id}`);
    const id = /\/([^/]+)\/section\.json$/u.exec(file)?.[1] ?? (/^\.planning\/(?:sources|evidence|checkpoints|validations)\/(.+)\.json$/u.exec(file)?.[1]);
    if (id && record.id !== id) add(file, `holds the id ${record.id}, but its name says ${id}`);
    if (record.artifacts?.plans) {
      const { plans, reviews, ...single } = record.artifacts;
      for (const uri of [...plans, ...reviews, ...Object.values(single), ...record.checkpoint_uris, ...record.validation_uris]) if (!exists(uri)) add(file, `links ${uri}, but there is no such file`);
      for (const claim of record.claims) {
        if (claims.has(claim.id)) add(file, `claim ${claim.id} is also in ${claims.get(claim.id)}`);
        claims.set(claim.id, file);
        for (const uri of claim.evidence_uris) if (!exists(uri)) add(file, `claim ${claim.id} names ${uri}, but there is no such record`);
      }
    }
  }
  if (outline?.sections) {
    const file = '.planning/structure/outline.json';
    const ids = outline.sections.map((section) => section.id);
    const sum = outline.sections.reduce((total, section) => total + section.word_target, 0);
    if (sum !== outline.target_words) add(file, `the sections' word_target add up to ${sum}, target_words says ${outline.target_words}`);
    for (const id of new Set(ids.filter((entry, index) => ids.indexOf(entry) !== index))) add(file, `section ${id} is listed twice`);
    for (const section of outline.sections) for (const id of section.depends_on) if (!ids.includes(id)) add(file, `${section.id} depends on ${id}, which is no section`);
    let stuck = outline.sections;
    for (let before; before !== stuck.length;) {
      before = stuck.length;
      const waiting = stuck.map((section) => section.id);
      stuck = stuck.filter((section) => section.depends_on.some((id) => waiting.includes(id)));
    }
    if (stuck.length > 0) add(file, `${stuck.map((section) => section.id).join(', ')} can never start: their depends_on lead in a circle`);
    const target = targets.ofProject(root);
    const parts = target?.documents.flatMap((document) => document.parts.map((part) => `${document.id}/${part.id}`));
    for (const section of outline.sections) if (parts && section.part && !parts.includes(section.part)) add(file, `${section.id} belongs to ${section.part}, which target.yaml does not have`);
  }
  return { ok: problems.length === 0, records: records.size, problems };
}

module.exports = { validate, fileOf, json };
