# Contributing

PanWrite needs Node.js 20 or later and has no package dependencies.

```bash
git clone https://github.com/panmorphic/panwrite && cd panwrite
npm test
```

## Where things are

```text
plugin/
  skills/panwrite/        the skill, written by hand, the same for every agent
    SKILL.md              the rules every action follows, and each agent's own tools
    references/           one page for each action; roles/ has the seven readers and writers
    assets/               targets, templates, record schemas and examples
    scripts/              panwrite-tool: status, answers, files, checks, facts, bibliography
  mcp.json                the PanCite server
  dev.pancode/playbooks/  two playbooks for PanCode, written by hand
  everything else         built from the pages; never edit
scripts/build.js          the build
test/                     tests of the tool and the package
```

Change a page, run `npm run build`, and commit the page and the built files together.

## An action

The front matter says what the action takes, what it `writes`, which `roles` get work, and what it
`uses`: `questions` to the author, `literature` through PanCite, the `web`. The build turns it into the
slash command of each agent and, in PanCode, into the tools a turn may use. The body is a short list of
numbered steps in plain words. It names no agent's tool; `SKILL.md` says which tool that is in each.

## A target

Copy the nearest file in `plugin/skills/panwrite/assets/targets/`. Every limit needs its official source in `sources`, and
`checked` is the day you read it. `works` and `fails` need evidence: funded or accepted documents, reports,
or what reviewers said in public. Put opinions of your own nowhere. `npm test` loads every target.

## Before a pull request

- `npm test` passes.
- A change to `SKILL.md` or the build was tried in the agents it touches.
- A new test proves behaviour that nothing else proves. A smaller change is better than a complete one.
- Never test with your own agent configuration or a real unpublished document.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/).

Questions go to [Discussions](https://github.com/panmorphic/panwrite/discussions), faults to
[Issues](https://github.com/panmorphic/panwrite/issues). Leave out keys, unpublished text and private bibliographies.
