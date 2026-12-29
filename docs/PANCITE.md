# References and PanCite

[PanCite](https://github.com/panmorphic/pancite) asks the scholarly indexes. PanWrite decides what
is asked, keeps the results as records, and never treats a search result as a source that was read.
PanCite is a separate Python package. PanWrite does not install or update it.

## Install

```bash
uv tool install pancite          # or: pip install pancite; 0.6.0 or later for bib-verify
pancite-panwrite --check         # starts it once and lists the indexes; asks nothing
```

PanWrite runs `pancite-panwrite` from `PATH`. For another place, set
`PANWRITE_PANCITE_COMMAND` to its absolute path before you start the agent.

**In PanCode** the plugin also declares PanCite as an MCP server, started with `uvx`. PanCode starts
it only after your trust: `/mcp trust pancite` in the session, or `pancode mcp trust pancite` in the
project's folder. An update of the plugin needs the trust again. This is the way to check references
in PanCode, which asks you before it hands over the `.bib` file. With PanCite 0.6.0 a command in
PanCode's shell sandbox cannot reach the indexes. If you have `plugin:pancite` as well, PanCode keeps
one of the two declarations, and PanWrite works with either. Your own entry `pancite` in PanCode's
user `mcp.yaml` wins over both.

## What asks the indexes

| Command | Sends | Used by |
| --- | --- | --- |
| `citation-search` | Your search words | `research-gap` when the MCP server is not running |
| `bib-verify` | The cited entries of your `.bib` file | `check-refs`, `audit-milestone` |
| `bib-impact` | Key, title, DOI and year of each entry | `analyze-bib` |

`bib-check`, `bib-index` and `bib-format` stay on your machine.

- **Your text is never sent.** Searches use short public terms. In a [confidential
  project](GETTING_STARTED.md#confidential-projects) you see and approve each call first.
- `PANWRITE_TOOL_OFFLINE=1` or `--offline` refuses all three.

## Reading the answer of `bib-verify`

| Status | Meaning |
| --- | --- |
| `verified` | The work exists as written. `not_confirmed` names details the index does not hold |
| `mismatch` | The work exists, but a detail differs. The corrected entry is a proposal; an index can be wrong too |
| `not_found`, `ambiguous` | Look at it by hand. Books, reports and older papers may be missing in the indexes, and an invented reference looks exactly like this |
| `retracted` | The work was withdrawn |
| `unavailable` | An index did not answer. Run it again |

Whether the work says what your sentence claims is not part of this. That needs somebody who reads it,
and `research-gap` records what was read.

## Indexes and keys

Crossref, DataCite, Europe PMC and arXiv need no key. For `citation-search`, name others with
`--providers=`: `semantic_scholar`, `openalex`, `serpapi`, `scopus`, `wos`. They may need a key or cost
money; PanCite's provider guide lists them. PanWrite passes a key from your environment only to the
index you named. A key alone never selects a paid index.

Counts from different indexes cannot be compared, and a count says nothing about whether a source fits
your claim.
