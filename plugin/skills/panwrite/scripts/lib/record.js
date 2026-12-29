'use strict';

// What a project records by machine: the author's answers, the word counts, and
// exact copies of a version.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { load, concerns, entriesOf, questionHash, sha256, status, uriOf } = require('./status');
const { fileOf, json } = require('./project');

const ARCHIVES = '.planning/archives';

/** Writes a record in one step; a field that is undefined is left out. */
function save(root, name, record) {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.partial`, `${JSON.stringify(record, null, 2)}\n`);
  fs.renameSync(`${file}.partial`, file);
}

/** Copies a file with its time, which says whether a review is newer than the text. */
function copy(from, to, name) {
  const [source, target] = [path.join(from, name), path.join(to, name)];
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  const { atime, mtime } = fs.statSync(source);
  fs.utimesSync(target, atime, mtime);
}

/** Counts the words of every section and writes the counts into the section records and the state. */
function measure(root, { answered } = {}) {
  const { sections, state } = load(root);
  const at = new Date().toISOString();
  const recorded = sections.filter((section) => section.record);
  for (const { id, record, words } of recorded) if (record.word_count !== words) save(root, `.planning/sections/${id}/section.json`, { ...record, word_count: words, updated_at: at });
  const progress = { ...state.progress, sections_total: sections.length, sections_complete: sections.filter((section) => section.status === 'complete').length, word_count: sections.reduce((sum, section) => sum + section.words, 0) };
  const waiting = (state.active_checkpoint_uris ?? []).filter((uri) => uri !== answered);
  if (state.schema && (answered || JSON.stringify(progress) !== JSON.stringify(state.progress))) save(root, '.planning/state.json', { ...state, progress, active_checkpoint_uris: waiting, revision: state.revision + 1, updated_at: at });
  return { words: progress.word_count, sections: Object.fromEntries(recorded.map((section) => [section.id, `${section.words} of ${section.word_target}`])) };
}

/**
 * Records the author's answer to a checkpoint with the hash of what they were
 * shown. `approve` on a plan links the plan; `accept` on a check completes its section.
 */
function answer(root, id, { option, outcome, note }) {
  const project = load(root);
  const checkpoint = project.checkpoints.find((entry) => entry.id === id);
  if (!checkpoint) throw new Error(`no checkpoint ${id}`);
  if (checkpoint.status !== 'pending') throw new Error(`${id} is already ${checkpoint.status}; to ask again, create a new checkpoint`);
  const options = checkpoint.options.map((entry) => entry.id);
  const chosen = checkpoint.options.find((entry) => entry.id === option);
  if (option ? !chosen : outcome === 'done' && options.length > 0) throw new Error(`${id} needs --option= with one of: ${options.join(', ') || '(it has no options; use --done)'}`);
  const at = new Date().toISOString();
  const uri = uriOf('checkpoints', checkpoint);
  const about = path.join(root, fileOf(checkpoint.scope_uri));
  const artifact = fs.existsSync(about) && fs.statSync(about).isFile() ? { uri: checkpoint.scope_uri, sha256: sha256(fs.readFileSync(about)) } : undefined;
  const answerId = `${id}-${crypto.randomBytes(4).toString('hex')}`;
  save(root, `.planning/interactions/${answerId}.json`, {
    schema: 'panwrite.project.interaction/v1', id: answerId, project_id: checkpoint.project_id, kind: 'checkpoint-answer', subject_uri: uri, channel: 'host-prompt', outcome: option ? 'selected' : outcome, answered_by: 'author',
    selected_option: option, presented: { content_sha256: questionHash(checkpoint), options, artifact }, asked_at: at, answered_at: at
  });
  const said = chosen ? `The author chose "${chosen.label}".` : outcome === 'waived' ? 'The author dropped it.' : 'The author marked it done.';
  save(root, `.planning/checkpoints/${id}.json`, { ...checkpoint, status: outcome === 'waived' ? 'waived' : 'resolved', resolution: { resolved_by: 'author', selected_option: option, summary: note ? `${said} The author's note: ${note}` : said, resolved_at: at } });

  const change = (sectionId, edit) => {
    const record = project.sections.find((entry) => entry.id === sectionId)?.record;
    if (record) save(root, `.planning/sections/${sectionId}/section.json`, { ...record, ...edit(record), updated_at: at });
  };
  const plan = /^project:\/\/sections\/([^/]+)\/plans\/[^/]+$/u.exec(checkpoint.scope_uri);
  if (plan && option === 'approve') change(plan[1], ({ artifacts }) => ({ status: 'planned', artifacts: { ...artifacts, plans: [...artifacts.plans.filter((entry) => entry !== checkpoint.scope_uri), checkpoint.scope_uri] } }));
  const check = project.validations.find(({ record }) => uriOf('validations', record) === checkpoint.scope_uri)?.record;
  if (check?.action_id === 'verify-work' && option === 'accept') change(project.sections.find((section) => concerns(section, check.subject_uri))?.id, () => ({ status: 'complete' }));
  measure(root, { answered: uri });
  return { checkpoint: id, answer: option ?? outcome, recorded_in: `.planning/interactions/${answerId}.json`, next: status(root).next };
}

/** Every file of the project that a version consists of. */
function files(root) {
  const walk = (folder) => entriesOf(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const name = path.posix.join(folder, entry.name);
    return entry.name.startsWith('.') || name === ARCHIVES ? [] : entry.isDirectory() ? walk(name) : entry.isFile() ? [name] : [];
  });
  return ['.planning', 'paper', 'deliverables'].flatMap(walk).concat(fs.readdirSync(root).filter((name) => name === 'target.yaml' || name.endsWith('.bib')));
}

/** Copies the project as it is now into an archive that is never changed again. */
function archive(root, name) {
  if (!/^(?:checkpoints\/|recovery\/|(?!(?:checkpoints|recovery)$))[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(name)) throw new Error(`${name} is no archive name; use lower case, digits and hyphens, with checkpoints/ before a saved version`);
  const folder = path.join(root, ARCHIVES, name);
  if (fs.existsSync(folder)) throw new Error(`${ARCHIVES}/${name} exists and is not changed; choose another name`);
  const list = files(root).map((file) => ({ path: file, sha256: sha256(fs.readFileSync(path.join(root, file))) }));
  for (const file of list) copy(root, folder, file.path);
  save(folder, 'manifest.json', { archive: `project://archives/${name}`, created_at: new Date().toISOString(), files: list });
  return { archive: `${ARCHIVES}/${name}`, files: list.length };
}

/** What an archive holds against the project as it is now; with `restore` its files come back, after the present ones are kept. */
function compare(root, name, { restore = false } = {}) {
  const folder = path.join(root, ARCHIVES, name);
  const manifest = json(path.join(folder, 'manifest.json'));
  if (!manifest) throw new Error(`no archive ${ARCHIVES}/${name}`);
  const hash = (file) => (fs.existsSync(file) ? sha256(fs.readFileSync(file)) : null);
  const changedIn = (base) => manifest.files.filter((file) => hash(path.join(base, file.path)) !== file.sha256).map((file) => file.path);
  const [damaged, differs] = [changedIn(folder), changedIn(root)];
  const report = { archive: `${ARCHIVES}/${name}`, made: manifest.created_at, files: manifest.files.length, damaged, differs };
  if (!restore) return report;
  if (damaged.length > 0) throw new Error(`the archive is damaged and nothing was restored: ${damaged.join(', ')}`);
  const kept = archive(root, `recovery/${crypto.randomBytes(4).toString('hex')}`);
  for (const file of differs) copy(folder, root, file);
  return { ...report, restored: differs.length, kept_before: kept.archive };
}

function archives(root) {
  return ['', 'checkpoints', 'recovery'].flatMap((group) => {
    const folder = path.join(root, ARCHIVES, group);
    return entriesOf(folder).flatMap((name) => { const manifest = json(path.join(folder, name, 'manifest.json')); return manifest ? [{ name: path.posix.join(group, name), made: manifest.created_at, files: manifest.files?.length }] : []; });
  });
}

module.exports = { answer, measure, archive, compare, archives };
