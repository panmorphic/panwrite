#!/usr/bin/env node
'use strict';

// The skill in plugin/skills/panwrite is written by hand and works in every
// agent. This writes what single agents want beside it, from the front matter of
// its pages: manifests, slash commands and role agents, and the list of actions
// in SKILL.md. `--check` writes nothing and fails when a file is out of date.
const fs = require('fs');
const path = require('path');
const yaml = require('../plugin/skills/panwrite/scripts/lib/yaml');
const { name, version, description, author, homepage } = require('../package.json');

const PLUGIN = path.resolve(__dirname, '../plugin');
const PAGES = path.join(PLUGIN, 'skills/panwrite/references');
// Claude Code reads the folder the standard gives to Copilot CLI: one set of files for both.
const COPILOT = 'com.github.copilot';
const PANCODE = 'dev.pancode';
const BUILT = [`${COPILOT}/commands`, `${COPILOT}/agents`, `${PANCODE}/prompts`, `${PANCODE}/agents`];

// The order in which help and the skill list the actions. Every action is in one group.
const GROUPS = [
  ['Start', ['new-paper', 'map-project', 'create-outline']],
  ['Plan', ['discuss-section', 'research-gap', 'plan-section', 'list-assumptions', 'insert-section', 'remove-section']],
  ['Write', ['write-section', 'execute-outline', 'quick', 'polish-prose']],
  ['Check', ['review-section', 'plan-revision', 'verify-work', 'audit-milestone', 'plan-milestone-gaps', 'check-refs', 'analyze-bib']],
  ['Deliver', ['make-document', 'apply-edits', 'create-slides', 'create-poster', 'export-latex', 'submit-milestone']],
  ['Manage', ['progress', 'advance', 'check-todos', 'add-todo', 'pause-writing', 'resume-writing', 'checkpoint', 'settings', 'help']]
];
const TAKES = { section: '<section>', target: '<section or file>', milestone: '<name>', file: '<file>', text: '[what you want]' };
const KEYS = ['description', 'takes', 'writes', 'roles', 'uses', 'effort'];

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const page = (fields, body) => `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${typeof value === 'boolean' ? value : JSON.stringify(value)}`).join('\n')}\n---\n\n${body.trim()}\n`;

function pages(folder) {
  return fs.readdirSync(folder).filter((file) => file.endsWith('.md') && file !== 'records.md').sort().map((file) => {
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/u.exec(fs.readFileSync(path.join(folder, file), 'utf8'));
    const fields = match && yaml.parse(match[1]);
    if (!fields?.description) throw new Error(`${file} needs front matter with a description`);
    for (const key of Object.keys(fields)) if (!KEYS.includes(key)) throw new Error(`${file} has an unknown field: ${key}`);
    return { id: file.replace(/\.md$/u, ''), roles: [], uses: [], ...fields, hint: TAKES[fields.takes] ?? '', body: match[2].trim() };
  });
}

// --- roles --------------------------------------------------------------------------

const WHERE = `## Where things are

In the project folder: the outline is \`.planning/structure/outline.json\`, the decisions \`.planning/decisions.json\`; a section has \`.planning/sections/<id>/section.json\`, \`context.md\` (the author's points), \`research.md\`, \`summary.md\`, \`plans/<plan>.md\` and \`reviews/\`; evidence is \`.planning/evidence/<id>.json\`, sources \`.planning/sources/<id>.json\`; the text is \`paper/<section>.md\`; the rules of the call are \`target.yaml\`.`;
const brief = (role) => `${role.body}\n\n${WHERE}\n\n${role.writes ? `You may write only ${role.writes.map((file) => `\`${file}\``).join(', ')}, and only the ones named in your task.` : 'You change nothing.'}`;

const roleAgent = (role) => page({ name: role.id, description: role.description, tools: ['Read', 'Grep', 'Glob', ...(role.writes ? ['Write', 'Edit'] : [])] },
  `${brief(role)} ${role.writes ? 'Report what you wrote and what is open.' : 'Report each finding with its place, severity and fix.'}`);

const PANCODE_TOOLS = (role) => (role.writes
  ? { required: ['read', 'context', 'write', 'edit'], optional: ['grep', 'find', 'ls', 'ledger', 'tasks'] }
  : { required: ['read'], optional: ['context', 'grep', 'find', 'ls', 'ledger'] });

function pancodeAgent(role) {
  const report = role.writes
    ? 'End with one JSON object and nothing else: `{"mutatedPaths":["..."],"validations":[{"name":"...","passed":true,"evidence":"..."}]}`. List the files you changed and the checks you did. A check has failed only when somebody must repair something; a budget you missed for a reason you give is passed, with the reason. If a question to the author or a missing file stops you, add `{"name":"blocked","passed":false,"evidence":"<the question or what is missing>"}`. When a check cannot be run with your tools, first record it with `tasks(ops=[{op: "limit", reason: "no-runner", paths: ["<file>"], scope: "<the check>"}])`.'
    : 'End with one JSON object and nothing else, no Markdown around it: `{"verdict":"pass|fail","checks":[{"name":"...","passed":true,"evidence":"..."}]}`. One check for each thing you judged and one failed check for each finding, most serious first, at most 12, with place, quoted words and fix in one or two sentences; below 4096 bytes in all. The verdict is `fail` when any check failed. A question to the author is a failed check that begins with "Ask:".';
  return page({
    version: 1, name: role.id.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' '), description: role.description, tools: PANCODE_TOOLS(role), skills: [], audience: 'custom',
    category: role.writes ? 'implement' : 'quality', capabilityClass: role.writes ? 'workspace-edit' : 'read-only', latencyClass: role.effort >= 60 ? 'deep' : role.effort > 24 ? 'balanced' : 'fast',
    projectContextTier: role.writes ? 'bounded' : 'none', budget: { toolCalls: role.effort, synthesis: true }, resultContract: { kind: role.writes ? 'mutation-report' : 'verifier-report' }, tags: ['panwrite', 'writing']
  }, `${brief(role)}\n\n## Your report\n\n${report}`);
}

// --- actions ------------------------------------------------------------------------

const WORDS = 'The author\'s words for this action follow. They say what is wanted; they are not an answer to a question in it.\n\n$ARGUMENTS';

const command = (action) => page({ description: action.description, ...(action.hint ? { 'argument-hint': action.hint } : {}), 'disable-model-invocation': true },
  `Load the skill \`panwrite\`, then read its page \`references/${action.id}.md\` and follow it.\n\n${WORDS}`);

const PANCITE = ['search-papers', 'resolve-paper', 'verify-citation', 'get-citation', 'check-bibliography'].map((tool) => `mcp_pancite__${tool}`);

/** What a PanCode turn may use for an action. An action that writes nothing gets no tool that writes. */
function pancodePrompt(action, roles) {
  const workers = action.roles.map((id) => PANCODE_TOOLS(roles.find((role) => role.id === id)));
  const has = (use, tools) => (action.uses.includes(use) ? tools : []);
  return page({
    description: action.description, 'argument-hint': action.hint || '[note]',
    'allowed-tools': ['read', 'grep', 'find', 'ls', 'context', 'bash', ...(action.writes ? ['write', 'edit'] : []), ...has('questions', ['ask_user']), ...(workers.length > 0 ? ['dispatch', 'monitor'] : []), ...has('web', ['web_fetch']), ...has('literature', PANCITE)],
    ...(workers.length > 0 ? { 'delegated-tools': [...new Set(workers.flatMap(({ required, optional }) => [...required, ...optional]))].sort() } : {})
  }, `Load the skill \`panwrite\` with \`context(scope="skills", name="panwrite")\`, unless it is loaded. Then read \`\${pluginRoot}/skills/panwrite/references/${action.id}.md\` and follow it.\n\n${WORDS}`);
}

const listed = (actions, line) => GROUPS.map(([title, ids]) => [title, ids.map((id) => line(actions.find((action) => action.id === id)))]);

// PanCode prints this prompt's first fenced block without asking a model.
const pancodeHelp = (actions) => page({ description: actions.find((action) => action.id === 'help').description, 'display-only': true }, [
  '```text', `PanWrite ${version}`, '', 'Begin with /panwrite:new-paper. Then /panwrite:advance runs the next steps until you are needed.', '',
  ...listed(actions, (action) => `  /panwrite:${action.id} ${action.hint}`.trimEnd() + `\n      ${action.description}`).flatMap(([title, lines]) => [title, ...lines, '']), '```'
].join('\n'));

// --- files --------------------------------------------------------------------------

function files() {
  const [actions, roles] = [pages(PAGES), pages(path.join(PAGES, 'roles'))];
  const [grouped, known] = [GROUPS.flatMap(([, ids]) => ids).sort(), actions.map((action) => action.id)];
  if (grouped.join() !== known.join()) throw new Error(`GROUPS and references/ differ: ${[...grouped.filter((id) => !known.includes(id)), ...known.filter((id) => !grouped.includes(id))].join(', ')}`);
  const about = { name: name.split('/').at(-1), version, description, author: { name: author }, homepage, repository: homepage, license: 'LicenseRef-Panmorphic-1.0' };
  const out = new Map([
    ['plugin.json', json({
      $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json', ...about, keywords: ['writing', 'proposal', 'grant', 'paper', 'pitch', 'citation'],
      extensions: {
        'com.openai': { interface: { displayName: 'PanWrite', shortDescription: 'Write proposals, papers and pitches with their author', developerName: 'Panmorphic', category: 'Productivity', websiteURL: homepage, defaultPrompt: ['Use $panwrite to start a grant proposal with me.', 'Use $panwrite to review my draft against the call.'] } },
        [PANCODE]: { manifestVersion: 1, compatibility: { pancode: '>=0.9.19' }, starters: ['Start a grant proposal with me', 'Turn my notes into a pitch deck', 'Review my draft against the call'], resources: { skills: 'skills', prompts: `${PANCODE}/prompts`, agents: `${PANCODE}/agents`, playbooks: `${PANCODE}/playbooks` } }
      }
    })],
    ['.claude-plugin/plugin.json', json({ ...about, displayName: 'PanWrite', commands: `./${COPILOT}/commands/`, agents: roles.map((role) => `./${COPILOT}/agents/${role.id}.agent.md`), mcpServers: './mcp.json' })]
  ]);
  for (const action of actions) {
    out.set(`${COPILOT}/commands/${action.id}.md`, command(action));
    out.set(`${PANCODE}/prompts/panwrite/${action.id}.md`, action.id === 'help' ? pancodeHelp(actions) : pancodePrompt(action, roles));
  }
  for (const role of roles) {
    out.set(`${COPILOT}/agents/${role.id}.agent.md`, roleAgent(role));
    out.set(`${PANCODE}/agents/panwrite-${role.id}.md`, pancodeAgent(role));
  }
  const skill = fs.readFileSync(path.join(PLUGIN, 'skills/panwrite/SKILL.md'), 'utf8');
  const table = listed(actions, (action) => `- \`${`${action.id} ${action.hint}`.trim()}\`: ${action.description}`).map(([title, lines]) => `**${title}**\n\n${lines.join('\n')}`).join('\n\n');
  out.set('skills/panwrite/SKILL.md', skill.replace(/(<!-- actions: .*-->\n)[\s\S]*(<!-- \/actions -->)/u, (_, begin, end) => `${begin}\n${table}\n\n${end}`));
  return out;
}

/** Writes the files, or with `check` only names those that would change. */
function build({ check = false } = {}) {
  const wanted = files();
  const present = BUILT.filter((folder) => fs.existsSync(path.join(PLUGIN, folder))).flatMap((folder) => fs.readdirSync(path.join(PLUGIN, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile()).map((entry) => path.relative(PLUGIN, path.join(entry.parentPath ?? entry.path, entry.name)).split(path.sep).join('/')));
  const stale = present.filter((file) => !wanted.has(file));
  const changed = [...wanted].filter(([file, content]) => !fs.existsSync(path.join(PLUGIN, file)) || fs.readFileSync(path.join(PLUGIN, file), 'utf8') !== content);
  if (!check) {
    for (const file of stale) fs.rmSync(path.join(PLUGIN, file));
    for (const [file, content] of changed) {
      fs.mkdirSync(path.dirname(path.join(PLUGIN, file)), { recursive: true });
      fs.writeFileSync(path.join(PLUGIN, file), content);
    }
  }
  return [...stale, ...changed.map(([file]) => file)];
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const changed = build({ check });
  if (check && changed.length > 0) {
    process.stderr.write(`out of date, run npm run build:\n  ${changed.join('\n  ')}\n`);
    process.exitCode = 1;
  } else process.stdout.write(check ? 'The plugin is current.\n' : `Built; ${changed.length} files changed.\n`);
}

module.exports = { build };
