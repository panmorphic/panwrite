# Building and releasing

`protocol/`, `tools/` and `hosts/pancode/` are the sources. `scripts/build-adapters.js` builds two
packages from them. Never edit a file under `pancode/`.

| Package | What it is |
| --- | --- |
| `pancode/plugin` | The method: the skill `panwrite`, the targets and the tool. Under `dev.pancode/` the prompts, roles and playbooks for PanCode. An [Agent Plugin 1.0.0](https://agent-plugins.org) that Claude Code, Codex and Copilot CLI install too, through the marketplace files in `.claude-plugin/`, `.agents/` and `.github/plugin/` |
| `pancode/extension` | The desk for PanCode, from `hosts/pancode/` |

```bash
npm run build:adapters    # after every change to a source
npm test                  # packages current, tools, bibliography, records; about ten seconds
npm run test:desk         # the desk, with PanCode installed
```

The file tests need `pandoc`, `poppler-utils` and Chrome or `pdflatex`; without them they are skipped.
`.panwrite-generated.json` in each package lists every built file with its hash, so that a file that is
no longer built is removed and nothing else is.

## Trying a build in PanCode

Use a scratch configuration, never your own:

```bash
export PANCODE_CONFIG_DIR=/path/to/scratch/config PANCODE_DATA_DIR=/path/to/scratch/data \
  PANCODE_STATE_DIR=/path/to/scratch/state PANCODE_CACHE_DIR=/path/to/scratch/cache
pancode hub install ./pancode/plugin --user
pancode hub install ./pancode/extension --user
```

`evaluation/campaign/run.js` runs `new-paper` with a scripted author on several models and reports what
each did. Report a run answered by a script as that, never as an author's.

## Release

1. Set the version in `package.json` and `CITATION.cff` (with `date-released`), and write the changelog.
2. `npm run build:adapters`, `npm test`, `npm run test:desk`, `pancode hub validate ./pancode/plugin`.
3. Install both packages in a scratch PanCode and run one document through. Install the plugin in Claude
   Code, Codex and Copilot CLI and check that each finds the skill.
4. Merge to `main` and push an annotated tag `v<version>`.
5. PanCode users get the release when PanCode's hub names it. The row
   `hub/community/panmorphic/panwrite.yaml` in PanCode's repository holds the commit and the hash of both
   packages; `pnpm hub:pin` there writes them.

Nothing is published to npm. `package.json` serves development.
