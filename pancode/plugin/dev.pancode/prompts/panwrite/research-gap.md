---
description: "Find and check the literature or facts a section needs, and record what each source really supports."
argument-hint: "<section>"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - write
  - edit
  - verify
  - ask_user
  - dispatch
  - monitor
  - web_fetch
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
  - extension_panwrite__outside
  - mcp_pancite__search-papers
  - mcp_pancite__resolve-paper
  - mcp_pancite__verify-citation
  - mcp_pancite__get-citation
delegated-tools:
  - context
  - edit
  - find
  - grep
  - ledger
  - limitation
  - ls
  - read
  - write
---

# Research a section

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Turn the section's claims into questions a source can answer. Read the existing sources, evidence and bibliography first and search only for what they do not cover. Respect the decisions: do not search for what the author excluded.
2. Search PanCite for public literature: short queries of public terms, with named providers from `crossref`, `datacite`, `europe_pmc` and `arxiv`. Never send unpublished text, names of the project or its ideas in the author's words. In a confidential project, first show the author every query and its provider and wait for the yes. Any other provider also needs the author's yes.
3. Look for four kinds: the founding work, the present best result, the method the author builds on, and the strongest voice against the claim. A small set that is really read beats a long list.
4. Check each source you keep: identity (title, authors, year, venue, identifier) and what its text says. A title or search snippet proves nothing. Record how far it was read.
5. Write the research file: what is agreed, what is disputed, what is missing, which source carries which claim, and what was searched when with which words. A gap in your search is not a gap in the field.
6. Create one source record per source and one evidence record per claim it supports, contradicts or limits. In the section record give every claim the section must support `evidence_required: true` and its `evidence_uris`, and link the research file.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `.planning/sections/<section>/research.md` (create, update)
- Records: `project://sources/{source}` (create, update), `project://evidence/{evidence}` (create, update), `project://sections/{section}` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}; `outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.
Search with the attached PanCite tools through the gateway: `mcp_pancite__search-papers {query, providers, limit}` (at most 10 for each provider), then `mcp_pancite__resolve-paper {identifier}` or `mcp_pancite__verify-citation {citation, expected_title, expected_year}`. If PanCite is not running, use `panwrite-tool citation-search --query="..." --providers=crossref,datacite` and tell the author in one line that `pancode mcp trust pancite` gives better results. If PanCite or PanCode refuses a search, it is refused: do not try another way. Workers cannot search; hand them the results.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## Workers

Send each role's work to its own agent with `dispatch`: `panwrite-research-synthesizer`, no other. Name the files to read by their path in the project (never `project://` or an absolute path), give `intent.read_roots` and, for one that writes, `intent.write_roots` with exactly its files, and put into the task what the files do not say: the section, the reader, the limits.
A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/research-gap.md; edit it there. -->
