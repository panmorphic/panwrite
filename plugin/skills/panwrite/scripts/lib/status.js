'use strict';

// Where a project stands and which action comes next, read from its records and
// files alone. Nothing here writes; record.js keeps the author's answers.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { sectionsOf } = require('./document');
const { fileOf, json, validate } = require('./project');

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const changedAt = (file) => { try { return fs.statSync(file).mtimeMs; } catch { return null; } };
const entriesOf = (folder, options) => (fs.existsSync(folder) ? fs.readdirSync(folder, options) : []);
const uriOf = (kind, record) => `project://${kind}/${record.id}`;
// A checkout or a copy gives all files nearly one time; only a real gap makes one older.
const older = (a, b) => a < b - 5000;

const bare = (uri) => uri.replace(/\.(?:md|tex|typ)$/u, '');
/** Whether an address names the section, one of its files, or its text. */
const concerns = (section, uri) => [`project://sections/${section.id}`, section.record?.artifacts.manuscript ?? `project://paper/${section.id}`]
  .some((own) => uri.startsWith(`${own}/`) || bare(uri) === bare(own));

/** JSON with its keys in order, so that one content has one hash. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  return `{${Object.keys(value).filter((key) => value[key] !== undefined).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
}

/** The hash of what a checkpoint asks, whether or not it is answered. */
const questionHash = ({ status, resolution, ...asked }) => sha256(canonical(asked));

/** The words a reader reads: no headings, code, comments, equations, citations or images. */
function words(text) {
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u, '').replace(/```[\s\S]*?```|`[^`\n]*`|<!--[\s\S]*?-->|\$\$[\s\S]*?\$\$|\$(?=\S)[^$\n]*(?<=\S)\$(?!\d)/gu, ' ')
    .replace(/^\s{0,3}#{1,6}\s.*$/gmu, ' ').replace(/\[@[^\]]+\]|@[A-Za-z][\w:-]+/gu, ' ').replace(/!\[[^\]]*\]\([^)]*\)/gu, ' ').replace(/\[([^\]]*)\]\([^)]*\)/gu, '$1');
  return (body.match(/[\p{L}\p{N}]+(?:(?:['’-]|[.,](?=\p{N}))[\p{L}\p{N}]+)*/gu) ?? []).length;
}

function load(root) {
  const planning = path.join(root, '.planning');
  const list = (kind) => entriesOf(path.join(planning, kind)).filter((name) => name.endsWith('.json')).map((name) => path.join(planning, kind, name))
    .map((file) => ({ record: json(file), at: changedAt(file) })).filter(({ record }) => record);
  const records = (kind) => list(kind).map(({ record }) => record);
  const byUri = (kind) => new Map(records(kind).map((record) => [uriOf(kind, record), record]));
  const [outline, manifest] = ['structure/outline.json', 'project.json'].map((name) => json(path.join(planning, name)));
  if (!manifest && fs.existsSync(path.join(planning, 'project.json'))) throw new Error('.planning/project.json is there, but it is not readable JSON; repair it before anything else');
  return {
    root, outline, manifest, config: json(path.join(planning, 'config.json')) ?? {}, state: json(path.join(planning, 'state.json')) ?? {},
    checkpoints: records('checkpoints'), interactions: records('interactions'), validations: list('validations'), sources: byUri('sources'), evidence: byUri('evidence'),
    sections: sectionsOf(root).map((section, index) => ({ ...section, ...outline.sections[index], file: section.file, record: json(path.join(planning, 'sections', section.id, 'section.json')), writtenAt: section.file ? changedAt(section.file) : null, words: section.text ? words(section.text) : 0 }))
  };
}

/** The recorded answer to a resolved checkpoint: it counts while the checkpoint still asks what the author was asked. */
function answerTo(project, checkpoint) {
  return project.interactions.filter((entry) => entry.kind === 'checkpoint-answer' && entry.subject_uri === uriOf('checkpoints', checkpoint)
    && entry.outcome === (checkpoint.resolution?.selected_option ? 'selected' : 'done') && entry.selected_option === checkpoint.resolution?.selected_option
    && entry.presented.content_sha256 === questionHash(checkpoint)).sort((a, b) => b.answered_at.localeCompare(a.answered_at))[0];
}

/** The newest answered checkpoint about one thing, with its recorded answer. */
const decided = (project, uri) => project.checkpoints.filter((checkpoint) => checkpoint.scope_uri === uri && checkpoint.status === 'resolved')
  .map((checkpoint) => ({ checkpoint, answer: answerTo(project, checkpoint) })).sort((a, b) => b.checkpoint.resolution.resolved_at.localeCompare(a.checkpoint.resolution.resolved_at))[0];

/** Whether the section's current plan may be written from. An approval holds for exactly the plan the author saw. */
function planOf(project, section) {
  const uri = section.record?.artifacts.plans.at(-1);
  if (!uri) return { state: 'none', why: 'it has no plan' };
  const file = path.join(project.root, fileOf(uri));
  if (!fs.existsSync(file)) return { state: 'missing', why: `its plan ${fileOf(uri)} is not there` };
  const last = decided(project, uri);
  const option = last?.checkpoint.resolution.selected_option;
  if (option && option !== 'approve') return { state: 'declined', why: `the author answered "${option}" to its plan` };
  if (last?.answer?.presented.artifact?.sha256 === sha256(fs.readFileSync(file))) return { state: 'approved', at: Date.parse(last.answer.answered_at) };
  if (project.config.gates?.confirm_plan === false) return { state: 'not asked' };
  return { state: 'open', why: !last ? 'the author has not approved its plan' : last.answer ? 'its plan changed after the author approved it' : 'its approval does not say which plan the author saw' };
}

/** The claims that need a source and have none that was read and checked. */
function unsupported(project, section) {
  const holds = (claim) => (uri) => {
    const evidence = project.evidence.get(uri);
    return evidence?.claim_id === claim.id && evidence.relation === 'supports' && evidence.inspection_depth !== 'metadata' && project.sources.get(evidence.source_uri)?.status === 'verified';
  };
  return (section.record?.claims ?? []).filter((claim) => claim.evidence_required && claim.status !== 'rejected' && !claim.evidence_uris.some(holds(claim))).map((claim) => claim.id);
}

/** The newest validation an action recorded about a section, its artifacts or its text. */
function checked(project, section, action) {
  return project.validations.filter(({ record }) => record.action_id === action && concerns(section, record.subject_uri)).sort((a, b) => b.at - a.at)[0];
}

/** The next action for one section, and why. */
function sectionStep(project, section) {
  const step = (action, why) => ({ action, section: section.id, why });
  const file = (name) => fs.existsSync(path.join(project.root, '.planning/sections', section.id, `${name}.md`));
  const plan = planOf(project, section);
  const written = checked(project, section, 'write-section');
  const applied = section.file && (plan.state !== 'approved' || (written && !older(section.writtenAt, plan.at) && !older(written.at, plan.at)));
  if (section.status === 'reviewing' && applied) {
    const [review, verified] = ['review-section', 'verify-work'].map((action) => checked(project, section, action));
    if (!review || older(review.at, section.writtenAt)) return step('review-section', 'its text has not been reviewed as it is now');
    if (!verified || older(verified.at, review.at)) return step('verify-work', 'it is reviewed and waits for the author to accept it');
    return decided(project, uriOf('validations', verified.record))?.checkpoint.resolution.selected_option === 'revise'
      ? step('plan-revision', 'the author sent it back') : step('verify-work', 'the author has not accepted it');
  }
  if (!file('context') && !section.file && plan.state !== 'approved') return step('discuss-section', 'the author has not said what it must say');
  const open = unsupported(project, section);
  if (section.research?.required && (open.length > 0 || !file('research'))) return step('research-gap', open.length > 0 ? `no checked source supports ${open.join(', ')}` : 'it needs sources that nobody has looked for');
  if (plan.why) return step('plan-section', plan.why);
  return step('write-section', section.file && plan.at && !older(section.writtenAt, plan.at) ? 'its text is saved, but not measured and recorded; finish that without rewriting it' : 'its plan is ready');
}

function nextStep(project) {
  const { sections, validations } = project;
  if (!project.manifest) return fs.existsSync(path.join(project.root, 'paper')) ? { action: 'map-project', why: 'there is text but no project' } : { action: 'new-paper', why: 'there is no project here' };
  const question = project.checkpoints.filter((checkpoint) => checkpoint.blocking && checkpoint.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  if (question) return { action: question.resume_action === 'resume-writing' ? 'resume-writing' : 'check-todos', checkpoint: question.id, why: `the author has not answered: ${question.request}` };
  const unrecorded = sections.filter((section) => !section.record).map((section) => section.id);
  if (sections.length === 0 || unrecorded.length > 0) return { action: 'create-outline', why: unrecorded.length > 0 ? `the outline is not approved yet, and ${unrecorded.join(', ')} have no record` : 'there is no outline' };
  const complete = new Set(sections.filter((section) => section.status === 'complete').map((section) => section.id));
  const section = [...sections].sort((a, b) => a.wave - b.wave).find((entry) => !complete.has(entry.id) && (entry.status !== 'not-started' || entry.depends_on.every((id) => complete.has(id))));
  if (section) return sectionStep(project, section);
  const stuck = sections.filter((entry) => !complete.has(entry.id)).map((entry) => entry.id);
  if (stuck.length > 0) return { action: 'create-outline', why: `${stuck.join(' and ')} cannot start: each waits for the other, or for a section that is not there` };
  const text = Math.max(...sections.map((entry) => entry.writtenAt ?? 0));
  const latest = (action) => validations.filter((entry) => entry.record.action_id === action && !older(entry.at, text)).sort((a, b) => b.at - a.at)[0];
  if (latest('submit-milestone')?.record.status === 'passed') return { action: null, why: 'every section is accepted and this version is archived' };
  const audit = latest('audit-milestone');
  if (audit) return audit.record.status === 'passed' ? { action: 'submit-milestone', why: 'the whole document passed its check' } : { action: 'plan-milestone-gaps', why: 'the check of the whole document found something to fix' };
  const made = path.join(project.root, 'deliverables');
  if (entriesOf(made).every((name) => older(changedAt(path.join(made, name, 'check.json')) ?? 0, text))) return { action: 'make-document', why: 'the files are not made from the present text' };
  return { action: 'audit-milestone', why: 'every section is accepted' };
}

/** The project on one page, or with a section's name whether that section may be written. */
function status(root, name) {
  const project = load(root);
  const next = nextStep(project);
  if (name) {
    const section = project.sections.find((entry) => entry.id === name);
    if (!section) throw new Error(`no section ${name}; the outline has ${project.sections.map((entry) => entry.id).join(', ') || 'none'}`);
    const step = section.record ? sectionStep(project, section) : { action: 'create-outline', why: 'it has no record' };
    const questions = project.checkpoints.filter((entry) => entry.blocking && entry.status === 'pending' && concerns(section, entry.scope_uri)).map((entry) => `the author has not answered ${entry.id}: ${entry.request}`);
    const missing = ['discuss-section', 'research-gap', 'plan-section', 'create-outline'].includes(step.action) ? [step.why] : [];
    return { section: name, may_be_written: questions.length + missing.length === 0, missing: [...questions, ...missing], plan: planOf(project, section).state, words: section.words, word_target: section.word_target, next: step };
  }
  if (!project.manifest) return { project: null, next };
  const { ok, problems } = validate(root);
  const doubts = project.sections.filter((section) => section.file && section.record).flatMap((section) => {
    const plan = planOf(project, section);
    return plan.why && section.record.artifacts.plans.length > 0 ? [`${section.id} has text, but ${plan.why}`] : [];
  });
  const against = [...project.evidence.values()].filter((evidence) => evidence.relation === 'contradicts').map((evidence) => `${evidence.id} speaks against ${evidence.claim_id}`);
  return {
    project: project.manifest.title, deadline: project.manifest.target?.deadline ?? null, state: project.state.status, confidential: project.config.privacy?.confidential === true,
    words: project.sections.reduce((sum, section) => sum + section.words, 0), word_target: project.outline?.target_words,
    sections: project.sections.map((section) => ({ id: section.id, title: section.title, status: section.status, words: section.words, word_target: section.word_target, plan: planOf(project, section).state })),
    questions: project.checkpoints.filter((entry) => entry.status === 'pending').map((entry) => ({ checkpoint: entry.id, asks: entry.request, holds_up: entry.blocking ? entry.scope_uri : null })),
    ...(doubts.length > 0 || against.length > 0 ? { look_at: [...doubts, ...against] } : {}), ...(ok ? {} : { broken_records: problems }), next
  };
}

module.exports = { load, status, concerns, entriesOf, questionHash, sha256, uriOf };
