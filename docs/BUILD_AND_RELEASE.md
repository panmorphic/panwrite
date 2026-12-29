# Building and releasing

`plugin/` is the package every agent installs, an [Agent Plugin 1.0.0](https://agent-plugins.org).
The skill in it is written by hand. `npm run build` writes what single agents want beside it:

| Agent | Installs through | Reads |
| --- | --- | --- |
| Claude Code | `.claude-plugin/marketplace.json` | `.claude-plugin/plugin.json`, which names the commands, the agents and `mcp.json`, and `skills/` |
| Codex | `.agents/plugins/marketplace.json` | `plugin.json`, `skills/`, `mcp.json`. Codex plugins hold no commands or agents |
| Copilot CLI | `.github/plugin/marketplace.json` | `plugin.json`, `skills/`, `mcp.json`, `com.github.copilot/` |
| PanCode | its hub | `plugin.json`, `skills/`, `mcp.json`, `dev.pancode/` |

Claude Code and Copilot CLI share the commands and agents in `com.github.copilot/`.

**Two limits of the standard.** PanCode 0.9.19 reads version 1.0.0 only, so the plugin stays on it. And
`mcp.json` holds nothing the standard does not name, because strict agents drop a server with an extra
field. PanCode's own fields, such as `toolActionClasses`, have no place there.

```bash
npm run build     # after every change to a page, a role or the version
npm test          # package, tool, bibliography, records; about ten seconds
```

The file tests need `pandoc`, `poppler-utils` and Chrome or `pdflatex`; without them they are skipped.

## Trying a build

Use a scratch configuration, or load the plugin for one session:

```bash
claude --plugin-dir ./plugin
export CODEX_HOME=/path/to/scratch      # codex plugin marketplace add . && codex plugin add panwrite@panwrite
export COPILOT_HOME=/path/to/scratch    # copilot plugin marketplace add . && copilot plugin install panwrite@panwrite
```

For PanCode set `PANCODE_CONFIG_DIR`, `PANCODE_DATA_DIR`, `PANCODE_STATE_DIR` and `PANCODE_CACHE_DIR` to
scratch folders and run `pancode hub install ./plugin --user`.

## Release

1. Set the version in `package.json` and `CITATION.cff` (with `date-released`), and write the changelog.
2. `npm run build`, `npm test`, `claude plugin validate ./plugin`, `pancode hub validate ./plugin`.
3. Install the plugin in all four agents and take one section from plan to review in each.
4. Merge to `main` and push an annotated tag `v<version>`.
5. PanCode users get the release when PanCode's hub names it. The row
   `hub/community/panmorphic/panwrite.yaml` in PanCode's repository holds the commit, the folder `plugin`
   and its hash; `pnpm hub:pin` there writes them.

Nothing is published to npm. `package.json` serves development.
