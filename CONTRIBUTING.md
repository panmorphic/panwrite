# Contributing

PanWrite needs Node.js 20 or later and has no package dependencies.

```bash
git clone https://github.com/panmorphic/panwrite && cd panwrite
npm test
```

## Where things are

```text
protocol/
  actions/     one Markdown file for each action: what it may change, and its steps
  roles/       the seven readers and writers an action can give work to
  skill.md     the rules every action follows
  targets/     the rules of calls and venues
  templates/   scaffolds for outlines, slides and posters
  project/     the record schemas and examples
tools/         panwrite-tool: files, checks, facts, bibliography
hosts/pancode/ the desk for PanCode and two playbooks
pancode/       built from the above; never edit
test/          tests of the tools and packages; the desk's tests stand beside it
```

Change a source, run `npm run build:adapters`, and commit the source and the built files together.

## An action

The front matter says what the action takes and what it may `create`, `update` or `archive`. The build
turns it into the prompt, the page of the skill and the desk's write limit, so there is one place to
change. `roles` names who gets work, `asks` whether it asks the author, `tool` whether it runs
`panwrite-tool`, `search` and `web` whether it goes out. The body is a short list of numbered steps in plain words.

## A target

Copy the nearest file in `protocol/targets/`. Every limit needs its official source in `sources`, and
`checked` is the day you read it. `works` and `fails` need evidence: funded or accepted documents, reports,
or what reviewers said in public. Put opinions of your own nowhere. `npm test` loads every target.

## Before a pull request

- `npm test` passes, and `npm run test:desk` when you changed `hosts/pancode/`.
- A new test proves behaviour that nothing else proves. A smaller change is better than a complete one.
- Never test with your own PanCode configuration or a real unpublished document.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/).

Questions go to [Discussions](https://github.com/panmorphic/panwrite/discussions), faults to
[Issues](https://github.com/panmorphic/panwrite/issues). Leave out keys, unpublished text and private bibliographies.
