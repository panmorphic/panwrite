#!/usr/bin/env node
'use strict';

// Builds the two packages PanCode installs from the files people edit:
//   protocol/  the actions, roles, rules, targets, templates and records
//   tools/     the bundled program
//   hosts/     the PanCode desk
// `pancode/plugin` is an Agent Plugin that other agents install too;
// `pancode/extension` is the desk. `--check` writes nothing and fails when a
// built file is out of date.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const yaml = require('../tools/lib/yaml');

const ROOT = path.resolve(__dirname, '..');
const at = (...parts) => path.join(ROOT, ...parts);
const read = (...parts) => fs.readFileSync(at(...parts), 'utf8');
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const INVENTORY = '.panwrite-generated.json';

// --- reading protocol/ -----------------------------------------------------------

// The order in which help and the skill list the actions. Every action is in one group.
const GROUPS = [
  ['Start', ['new-paper', 'map-project', 'create-outline']],
  ['Plan', ['discuss-section', 'research-gap', 'plan-section', 'list-assumptions', 'insert-section', 'remove-section']],
  ['Write', ['write-section', 'execute-outline', 'quick', 'polish-prose']],
  ['Check', ['review-section', 'plan-revision', 'verify-work', 'audit-milestone', 'plan-milestone-gaps', 'check-refs', 'analyze-bib']],
  ['Deliver', ['make-document', 'apply-edits', 'create-slides', 'create-poster', 'export-latex', 'submit-milestone']],
  ['Manage', ['progress', 'advance', 'check-todos', 'add-todo', 'pause-writing', 'resume-writing', 'checkpoint', 'settings', 'help']]
];
const ACTION_KEYS = ['title', 'description', 'takes', 'create', 'update', 'archive', 'roles', 'asks', 'tool', 'search', 'web', 'drives', 'header'];
const ROLE_KEYS = ['description', 'writes', 'effort'];

function document(folder, name, keys) {
  const file = `protocol/${folder}/${name}`;
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/u.exec(read(file));
  if (!match) throw new Error(`${file} has no frontmatter`);
  const fields = yaml.parse(match[1]);
  for (const key of Object.keys(fields)) if (!keys.includes(key)) throw new Error(`${file} has an unknown field: ${key}`);
  if (!fields.description) throw new Error(`${file} has no description`);
  return { id: name.replace(/\.md$/u, ''), ...fields, body: match[2].trim() };
}
const documents = (folder, keys) => fs.readdirSync(at('protocol', folder)).filter((name) => name.endsWith('.md')).sort().map((name) => document(folder, name, keys));

function load() {
  const roles = documents('roles', ROLE_KEYS);
  const actions = documents('actions', ACTION_KEYS).map((action) => {
    const produces = ['create', 'update', 'archive'].flatMap((mode) => (action[mode] ?? []).map((name) => ({ uri: `project://${name}`, mode })));
    for (const role of action.roles ?? []) if (!roles.some((entry) => entry.id === role)) throw new Error(`${action.id} names an unknown role: ${role}`);
    return { ...action, roles: action.roles ?? [], produces };
  });
  const listed = GROUPS.flatMap(([, ids]) => ids);
  const known = actions.map((action) => action.id);
  if ([...listed].sort().join() !== known.join()) throw new Error(`the action groups and protocol/actions differ: ${[...listed.filter((id) => !known.includes(id)), ...known.filter((id) => !listed.includes(id))].join(', ')}`);
  return { roles, actions, version: JSON.parse(read('package.json')).version };
}

// --- where things are -------------------------------------------------------------

const RECORD = /^project:\/\/(?:manifest|config|state|decisions|structure\/outline|(?:sections|sources|evidence|checkpoints|validations)\/[^/]+)$/u;
const FIXED = { manifest: '.planning/project.json', config: '.planning/config.json', state: '.planning/state.json', decisions: '.planning/decisions.json', 'structure/outline': '.planning/structure/outline.json', target: 'target.yaml' };

/** The file a project:// address stands for. */
function fileOf(uri) {
  const name = uri.replace('project://', '').replace(/\{(\w+)\}/gu, '<$1>');
  if (FIXED[name]) return FIXED[name];
  if (/^sections\/[^/]+$/u.test(name)) return `.planning/${name}/section.json`;
  if (/^(?:sources|evidence|checkpoints|validations)\/[^/]+$/u.test(name)) return `.planning/${name}.json`;
  if (name.startsWith('sections/')) return `.planning/${name}.md`;
  if (name === 'paper/<artifact>') return 'paper/<section>.md';
  if (name.startsWith('archives/')) return `.planning/${name}`;
  return name;
}

const isRecord = (output) => RECORD.test(output.uri);
const unique = (list) => [...new Set(list)];
const code = (list) => list.map((item) => `\`${item}\``).join(', ');
const banner = (source) => `<!-- Built from ${source}; edit it there. -->`;

// --- the skill every agent reads ----------------------------------------------------

const TAKES = { section: '<section>', target: '<section or file>', milestone: '<name>', file: '<file>', text: '[what you want]' };
const takes = (action) => (action.takes ? ` ${TAKES[action.takes]}` : '');

function actionTable({ actions }) {
  return GROUPS.map(([title, ids]) => [`**${title}**`, '', ...ids.map((id) => {
    const action = actions.find((entry) => entry.id === id);
    return `- \`${id}${takes(action)}\`: ${action.description}`;
  })].join('\n')).join('\n\n');
}

// How an agent without the desk works: files instead of tools, this skill's folder instead of a plugin root.
const OTHER_HOSTS = `## Working without the PanCode desk

Skip this part on PanCode: the prompt of the action tells you how the desk works there.

- **Read \`references/<action>.md\` before you act**, and follow it. Not sure which action? Read the project's state, then \`references/progress.md\`.
- \`panwrite-tool\` stands for \`node <folder of this file>/../../tools/panwrite-tool.js\`. Without a command it lists what it can do. It needs Node 20.
- The project is plain files. Records are JSON in \`.planning/\`: \`project.json\` (the manifest), \`config.json\`, \`state.json\`, \`decisions.json\`, \`structure/outline.json\`, \`sections/<id>/section.json\`, and one file each in \`sources/\`, \`evidence/\`, \`checkpoints/\` and \`validations/\`. Next to a section's record lie its \`context.md\`, \`research.md\`, \`summary.md\`, \`plans/\` and \`reviews/\`. The text is in \`paper/\`, the finished files in \`deliverables/\`, the rules in \`target.yaml\`. An address such as \`project://sections/intro/plans/plan-1\` inside a record means \`.planning/sections/intro/plans/plan-1.md\`.
- Start a new record from \`../../project/templates/<kind>.json\`. When you change a record, raise its \`revision\` if it has one and set \`updated_at\`. After every action run \`panwrite-tool validate\` and repair what it names.
- Ask the author in the chat, or with this host's question tool, and wait. Record the answer in the checkpoint with \`resolved_by: author\` only when they gave it in this session.
- Where an action names a role, start a separate agent with \`references/roles/<role>.md\` as its whole instruction plus the files it needs. A checker or reviewer must not be the one who wrote. If the host has no separate agents, do the role yourself in a fresh pass and say so.
`;

function portable(body, action) {
  return body.replace(/\{\{template ([\w.-]+)\}\}/gu, '[$1](templates/$1)');
}

function skillFiles(model) {
  const files = new Map();
  files.set('SKILL.md', `${read('protocol/skill.md').replace('{{hosts}}', OTHER_HOSTS).replace('{{actions}}', actionTable(model)).trim()}\n`);
  for (const action of model.actions) {
    files.set(`references/${action.id}.md`, [
      `# ${action.title}`, '', banner(`protocol/actions/${action.id}.md`), '', action.description, '',
      ...(action.produces.length ? [`Writes: ${code(unique(action.produces.map((output) => fileOf(output.uri))))}.`, ''] : []),
      ...(action.drives ? ['This action needs the PanCode desk, which picks each step. Elsewhere take the steps one at a time with `progress`.', ''] : []),
      portable(action.body, action), ''
    ].join('\n'));
  }
  for (const role of model.roles) {
    files.set(`references/roles/${role.id}.md`, [`# ${role.id}`, '', banner(`protocol/roles/${role.id}.md`), '', role.description, '', role.body, '', role.writes ? `You write only ${code(role.writes.map((name) => fileOf(`project://${name}`)))}. Report what you wrote and what is open.` : 'You change nothing. Report each finding with its place, severity and fix.', ''].join('\n'));
  }
  for (const name of fs.readdirSync(at('protocol/templates'))) files.set(`references/templates/${name}`, read('protocol/templates', name));
  return files;
}

// --- PanCode: prompts ------------------------------------------------------------------

const desk = (tool) => `extension_panwrite__${tool}`;
const DESK_CALLS = {
  outside: '`outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project',
  status: 'status {}', read_record: 'read_record {uri}', record: 'record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}',
  readiness: 'readiness {section}', measure_section: 'measure_section {section}', gate: 'gate {checkpoint}', archive: 'archive {archive}', next_step: 'next_step {after}'
};
const PANCITE = ['search-papers', 'resolve-paper', 'verify-citation', 'get-citation'].map((tool) => `mcp_pancite__${tool}`);
const writesRecords = (action) => action.produces.some(isRecord);
const writesFiles = (action) => action.produces.some((output) => !isRecord(output));

const verifies = (action) => /`(?:panwrite-tool )?bib-verify/u.test(action.body);
// Actions that may send words out, which a confidential project's author sees first.
const goesOut = (action) => action.search || action.web || /`(?:panwrite-tool )?(?:bib-verify|bib-impact|citation-search)/u.test(action.body);

function deskTools(action) {
  return ['status', 'read_record', 'readiness',
    ...(writesRecords(action) ? ['record', 'measure_section'] : []),
    ...(writesRecords(action) || action.asks ? ['gate'] : []),
    ...(goesOut(action) ? ['outside'] : []), ...(action.archive ? ['archive'] : []), ...(action.drives ? ['next_step'] : [])];
}

// What one PanCode turn may use. A project's own checks (quality.yaml) run through verify.
function promptTools(action) {
  return ['read', 'grep', 'find', 'ls', 'context',
    ...(writesFiles(action) ? ['write', 'edit', 'verify'] : []), ...(action.asks ? ['ask_user'] : []), ...(action.roles.length ? ['dispatch', 'monitor'] : []),
    ...(action.web ? ['web_fetch'] : []), ...(action.tool ? ['bash'] : []), ...deskTools(action).map(desk), ...(action.search ? PANCITE : []), ...(verifies(action) ? ['mcp_pancite__check-bibliography'] : [])];
}

const roleTools = (role) => (role.writes
  ? { required: ['read', 'context', 'limitation', 'write', 'edit'], optional: ['grep', 'find', 'ls', 'ledger'] }
  : { required: ['read'], optional: ['context', 'grep', 'find', 'ls', 'ledger'] });

function changes(action) {
  const list = (name, outputs) => (outputs.length ? [`- ${name}: ${outputs.map((output) => `\`${isRecord(output) ? output.uri : fileOf(output.uri)}\` (${output.modes.join(', ')})`).join(', ')}`] : []);
  const merged = unique(action.produces.map((output) => output.uri)).map((uri) => ({ uri, modes: action.produces.filter((output) => output.uri === uri).map((output) => output.mode) }));
  return merged.length === 0 ? ['This action changes nothing.'] : [
    'This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.', '',
    ...list('Files', merged.filter((output) => !isRecord(output))), ...list('Records', merged.filter(isRecord))
  ];
}

function deskSection(action) {
  const tools = deskTools(action);
  const lines = [
    `The desk's tools keep the records. Call them as \`gateway(op="call", capability="${desk('<tool>')}", args={...})\` without describing them first: ${tools.map((tool) => DESK_CALLS[tool]).join('; ')}. ${tools.includes('gate') || tools.includes('next_step') ? `Call ${code(['next_step', 'gate'].filter((tool) => tools.includes(tool)).map(desk))} directly when attached.` : ''}`.trim(),
    'Start from the desk\'s status, which this turn began with, or call `status`. Then read only what you will change, quote or check.',
    '`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.'
  ];
  if (writesRecords(action)) lines.push('`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.');
  if (action.produces.some((output) => output.uri.startsWith('project://paper'))) lines.push('`readiness` says whether a section may be written; when it says no, report its reasons and stop. `measure_section` counts the words of the text and records them: call it after every change to a section\'s text and use its number.');
  if (goesOut(action)) lines.push('In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.');
  if (action.archive) lines.push('`archive` copies the whole project into the archive with a hash list. Never copy by hand.');
  if (action.tool) lines.push('`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.');
  if (verifies(action)) lines.push('Here `bib-verify` is the PanCite tool `mcp_pancite__check-bibliography {file: "<the .bib file>"}`, called through the gateway: it runs outside the shell\'s sandbox, which lets no command reach the indexes before the author allows each one. Only when PanCite is not running, use the command `panwrite-tool bib-verify`, and tell the author in one line that `/mcp trust pancite` makes this work. An answer `unavailable` or a refused network says nothing about a reference.');
  if (action.search) lines.push('Search with the attached PanCite tools through the gateway: `mcp_pancite__search-papers {query, providers, limit}` (at most 10 for each provider), then `mcp_pancite__resolve-paper {identifier}` or `mcp_pancite__verify-citation {citation, expected_title, expected_year}`. If PanCite is not running, use `panwrite-tool citation-search --query="..." --providers=crossref,datacite` and tell the author in one line that `pancode mcp trust pancite` gives better results. If PanCite or PanCode refuses a search, it is refused: do not try another way. Workers cannot search; hand them the results.');
  return lines;
}

function questionSection(action) {
  if (!action.asks) return [];
  const creates = action.create?.includes('checkpoints/{checkpoint}');
  const [header, what] = (action.header ?? '').split('|').map((part) => part.trim());
  return ['## Questions', '',
    'Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.',
    ...(header ? [`For ${what}, use the \`header\` "${header}" every time.`] : []),
    creates
      ? 'A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan\'s address.'
      : 'When the desk\'s status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.', ''];
}

function roleSection(action, roles) {
  const mine = action.roles.map((id) => roles.find((role) => role.id === id));
  if (mine.length === 0) return [];
  const readers = mine.filter((role) => !role.writes);
  return ['## Workers', '',
    `Send each role's work to its own agent with \`dispatch\`: ${code(mine.map((role) => `panwrite-${role.id}`))}, no other. Name the files to read by their path in the project (never \`project://\` or an absolute path), give \`intent.read_roots\`${mine.some((role) => role.writes) ? ' and, for one that writes, `intent.write_roots` with exactly its files' : ''}, and put into the task what the files do not say: the section, the reader, the limits${mine.some((role) => role.id === 'section-writer') ? ', and the skill\'s Markdown rules' : ''}.`,
    ...(readers.length ? [`${code(readers.map((role) => `panwrite-${role.id}`))} only read${readers.length === 1 ? 's' : ''}: begin the task with "Review". The report is a verdict with checks. A failed check is a finding, not a failed run.`] : []),
    'A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.', ''];
}

const DRIVER = `## The desk picks the steps

Call \`next_step\` with \`after: "start"\`, later with the step you just finished, such as \`"write-section introduction"\`. It returns one of:

- \`step\`: an action, its section, and the path of its prompt below \`\${pluginRoot}/\`. Read that whole file and follow it as if the author had typed the command with that section. The desk has opened exactly what this step may change. When it is done, call \`next_step\` again.
- \`gate\`: a checkpoint. Call \`gate\` with it, then \`next_step\` again.
- \`stop\`: the reason the run ends. Report it with the steps taken.

Never choose, skip or repeat a step yourself, and never call \`next_step\` to get past a failure. If \`next_step\` does not exist, the PanWrite desk is not installed: say so and stop. After a compaction go on from its last result.
`;

function prompt(action, model) {
  const body = action.body.replace(/\{\{template ([\w.-]+)\}\}/gu, '`${pluginRoot}/skills/panwrite/references/templates/$1`');
  const workers = action.roles.map((id) => model.roles.find((role) => role.id === id)).map(roleTools);
  const delegated = unique(workers.flatMap(({ required, optional }) => [...required, ...optional])).sort();
  return [
    '---', `description: ${JSON.stringify(action.description)}`, `argument-hint: ${JSON.stringify(takes(action).trim() || '[note]')}`,
    'allowed-tools:', ...promptTools(action).map((tool) => `  - ${tool}`), ...(delegated.length ? ['delegated-tools:', ...delegated.map((tool) => `  - ${tool}`)] : []), '---', '',
    `# ${action.title}`, '',
    'First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.', '',
    '## Steps', '', body, '', ...(action.drives ? [DRIVER] : []),
    '## What may change', '', ...(action.drives ? ['You change nothing by yourself. Each step changes what its own prompt lists.'] : changes(action)), '',
    '## The desk', '', ...deskSection(action), '', ...questionSection(action), ...(action.drives ? [] : roleSection(action, model.roles)),
    '## End', '', 'Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.', '',
    'The author\'s words for this action follow. They say what is wanted; they are not an answer to a question above.', '', '<author>', '$ARGUMENTS', '</author>', '',
    banner(`protocol/actions/${action.id}.md`), ''
  ].join('\n');
}

// PanCode prints a display-only prompt's first fenced block without a model.
function helpPrompt(model) {
  const lines = GROUPS.flatMap(([title, ids]) => [title, ...ids.map((id) => {
    const action = model.actions.find((entry) => entry.id === id);
    return `  /panwrite:${id}${takes(action)}\n      ${action.description}`;
  }), '']);
  return ['---', `description: ${JSON.stringify(model.actions.find((action) => action.id === 'help').description)}`, 'display-only: true', '---', '', '```text', `PanWrite ${model.version}`, '',
    'Begin with /panwrite:new-paper. Then /panwrite:advance runs the next steps until you are needed.', '', ...lines, '```', '', banner('protocol/actions'), ''].join('\n');
}

// --- PanCode: agents, manifest, desk ----------------------------------------------------

function agent(role) {
  const { required, optional } = roleTools(role);
  const report = role.writes
    ? 'End with one JSON object and nothing else: `{"mutatedPaths":["..."],"validations":[{"name":"...","passed":true,"evidence":"..."}]}`. List the files you changed and the checks you did. If a question to the author or a missing file stops you, add `{"name":"blocked","passed":false,"evidence":"<the question or what is missing>"}`. When a check cannot be run with your tools, call `limitation` with the file and the check first.'
    : 'End with one JSON object and nothing else, no Markdown around it: `{"verdict":"pass|fail","checks":[{"name":"...","passed":true,"evidence":"..."}]}`. One check for each thing you judged and one failed check for each finding, most serious first, at most 12, with place, quoted words and fix in one or two sentences; below 4096 bytes in all. The verdict is `fail` when any check failed. A question to the author is a failed check that begins with "Ask:".';
  return [
    '---', 'version: 1', `name: ${JSON.stringify(role.id.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' '))}`, `description: ${JSON.stringify(role.description)}`,
    `tools: {required: [${required.join(', ')}], optional: [${optional.join(', ')}]}`, 'skills: []', 'audience: custom',
    `category: ${role.writes ? 'implement' : 'quality'}`, `capabilityClass: ${role.writes ? 'workspace-edit' : 'read-only'}`,
    `latencyClass: ${role.effort >= 60 ? 'deep' : role.effort > 24 ? 'balanced' : 'fast'}`, `projectContextTier: ${role.writes ? 'bounded' : 'none'}`,
    `budget: {toolCalls: ${role.effort}, synthesis: true}`, `resultContract: {kind: ${role.writes ? 'mutation-report' : 'verifier-report'}}`, 'tags: [panwrite, writing]', '---', '', banner(`protocol/roles/${role.id}.md`), '',
    role.body, '', '## Where things are', '',
    'In the project folder: the outline is `.planning/structure/outline.json`, the decisions `.planning/decisions.json`; a section has `.planning/sections/<id>/section.json`, `context.md` (the author\'s points), `research.md`, `summary.md`, `plans/<plan>.md` and `reviews/`; evidence is `.planning/evidence/<id>.json`, sources `.planning/sources/<id>.json`; the text is `paper/<section>.md`; the rules of the call are `target.yaml`.', '',
    role.writes ? `You may write only ${code(role.writes.map((name) => fileOf(`project://${name}`)))}, and only the ones named in your task.` : 'You change nothing.', '', '## Your report', '', report, ''
  ].join('\n');
}

function pluginManifest(model) {
  return json({
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json', name: 'panwrite', version: model.version,
    description: 'Write grant proposals, papers, pitch decks, business plans, posters and talks together with their author.',
    author: { name: 'Anthony Kougkas' }, homepage: 'https://github.com/panmorphic/panwrite', repository: 'https://github.com/panmorphic/panwrite', license: 'LicenseRef-Panmorphic-1.0',
    extensions: { 'dev.pancode': {
      manifestVersion: 1, compatibility: { pancode: '>=0.9.16' },
      starters: ['Start a grant proposal with me', 'Turn my notes into a pitch deck', 'Review my draft against the call'],
      resources: { skills: 'skills', prompts: 'dev.pancode/prompts', agents: 'dev.pancode/agents', playbooks: 'dev.pancode/playbooks' },
      components: [
        { kind: 'skill', id: 'panwrite', path: 'skills/panwrite/SKILL.md' },
        ...model.actions.map((action) => ({ kind: 'prompt', id: action.id, path: `dev.pancode/prompts/panwrite/${action.id}.md`, requires: ['skill:panwrite', ...action.roles.map((role) => `agent:${role}`)] })),
        ...model.roles.map((role) => ({ kind: 'agent', id: role.id, path: `dev.pancode/agents/panwrite-${role.id}.md` })),
        ...fs.readdirSync(at('hosts/pancode/playbooks')).sort().map((name) => ({ kind: 'playbook', id: name.replace(/\.md$/u, ''), path: `dev.pancode/playbooks/${name}` }))
      ]
    } }
  });
}

/** What the desk enforces for each action, and who may write text for it. */
function writeGuard(model) {
  const writers = model.roles.filter((role) => role.writes?.some((name) => name.startsWith('paper/'))).map((role) => `panwrite-${role.id}`);
  return json({
    schema: 'panwrite.pancode-write-guard/v5', paperWriters: writers,
    actions: Object.fromEntries(model.actions.map((action) => [action.id, action.drives ? { agents: [], produces: [] } : { agents: action.roles.map((role) => `panwrite-${role}`).sort(), produces: action.produces }]))
  });
}

const helpData = (model) => json({
  schema: 'panwrite.pancode-help/v2',
  groups: GROUPS.map(([title, ids]) => ({ title, actions: ids.map((id) => {
    const action = model.actions.find((entry) => entry.id === id);
    return { id, takes: takes(action).trim(), description: action.description };
  }) }))
});

// --- writing ------------------------------------------------------------------------------

function tree(folder, skip = () => false) {
  return fs.readdirSync(at(folder), { withFileTypes: true, recursive: true }).filter((entry) => entry.isFile())
    .map((entry) => path.relative(at(folder), path.join(entry.parentPath ?? entry.path, entry.name)).split(path.sep).join('/')).filter((name) => !skip(name)).sort();
}

function plans() {
  const model = load();
  const plugin = new Map([['plugin.json', pluginManifest(model)], ['mcp.json', read('protocol/mcp.json')]]);
  const copy = (files, from, to, skip) => { for (const name of tree(from, skip)) files.set(`${to}/${name}`, fs.readFileSync(at(from, name))); };
  for (const [name, text] of skillFiles(model)) plugin.set(`skills/panwrite/${name}`, text);
  for (const action of model.actions) plugin.set(`dev.pancode/prompts/panwrite/${action.id}.md`, action.id === 'help' ? helpPrompt(model) : prompt(action, model));
  for (const role of model.roles) plugin.set(`dev.pancode/agents/panwrite-${role.id}.md`, agent(role));
  copy(plugin, 'hosts/pancode/playbooks', 'dev.pancode/playbooks');
  copy(plugin, 'tools', 'tools');
  copy(plugin, 'protocol/targets', 'targets');
  copy(plugin, 'protocol/project', 'project');

  const extension = new Map([['pancode-extension.yaml', read('hosts/pancode/pancode-extension.yaml').replace(/^version: .*$/mu, `version: ${model.version}`)]]);
  copy(extension, 'hosts/pancode/runtime', 'runtime');
  copy(extension, 'hosts/pancode/skins', 'skins');
  extension.set('runtime/json-schema.cjs', read('tools/lib/json-schema.js'));
  extension.set('runtime/write-guard.json', writeGuard(model));
  extension.set('runtime/help.json', helpData(model));
  copy(extension, 'protocol/project', 'project', (name) => name === 'README.md');
  return { 'pancode/plugin': plugin, 'pancode/extension': extension };
}

/** Writes the packages, or with `check` only says what would change. Files an earlier build made and this one does not are removed. */
function build({ check = false } = {}) {
  const changed = [];
  for (const [root, files] of Object.entries(plans())) {
    const hashes = [...files].map(([name, content]) => ({ path: name, sha256: crypto.createHash('sha256').update(content).digest('hex') })).sort((a, b) => (a.path < b.path ? -1 : 1));
    files.set(INVENTORY, json({ schema: 'panwrite.generated/v2', files: hashes }));
    const before = fs.existsSync(at(root, INVENTORY)) ? JSON.parse(read(root, INVENTORY)).files.map((file) => file.path) : [];
    for (const [name, content] of files) {
      const file = at(root, name);
      if (fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(content))) continue;
      changed.push(`${root}/${name}`);
      if (!check) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content);
      }
    }
    for (const name of before.filter((entry) => !files.has(entry) && !entry.split('/').includes('..'))) {
      changed.push(`${root}/${name} (removed)`);
      if (check) continue;
      fs.rmSync(at(root, name), { force: true });
      for (let folder = path.posix.dirname(name); folder !== '.' && fs.existsSync(at(root, folder)) && fs.readdirSync(at(root, folder)).length === 0; folder = path.posix.dirname(folder)) fs.rmdirSync(at(root, folder));
    }
  }
  return changed;
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const changed = build({ check });
  if (check && changed.length) {
    process.stderr.write(`out of date, run npm run build:adapters:\n  ${changed.slice(0, 20).join('\n  ')}\n`);
    process.exitCode = 1;
  } else process.stdout.write(check ? 'The built packages are current.\n' : `Built; ${changed.length} files changed.\n`);
}

module.exports = { load, plans, build, promptTools, GROUPS };
