---
description: "Find citations without a source, sources never cited, doubled entries and wrong details. Changes no manuscript and no bibliography."
argument-hint: "[note]"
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
  - mcp_pancite__check-bibliography
---

# Check the references

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. `panwrite-tool bib-check` compares every citation in `paper/` with the bibliography and the source records: missing keys, unused entries, doubled entries, missing fields.
2. For each cited source check that it says what the sentence claims, from its evidence record or the source itself. A sentence stronger than its source is an error.
3. `panwrite-tool bib-verify` compares each cited entry with the public indexes: whether the work exists, title, authors, year, venue, pages, retractions. It sends the entries and nothing of the text; in a confidential project list those entries to the author before you ask for the yes, since the approval itself shows only the command. `not_found` and `ambiguous` may be an invented reference: ask the author where it comes from. A `correction` is a proposal, since an index can be wrong too, and `not_confirmed` names what the index could not confirm.
4. If the author wants it, write a corrected copy to `deliverables/bibliography/`. Never invent a field, merge two entries that may differ, or rename a key without listing every place that uses it.
5. Record the result as a validation: errors first, each with file and line.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `deliverables/bibliography/<artifact>` (create)
- Records: `project://validations/{validation}` (create)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}; `outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.
Here `bib-verify` is the PanCite tool `mcp_pancite__check-bibliography {file: "<the .bib file>"}`, called through the gateway: it runs outside the shell's sandbox, which lets no command reach the indexes before the author allows each one. Only when PanCite is not running, use the command `panwrite-tool bib-verify`, and tell the author in one line that `/mcp trust pancite` makes this work. An answer `unavailable` or a refused network says nothing about a reference.
Search with the attached PanCite tools through the gateway: `mcp_pancite__search-papers {query, providers, limit}` (at most 10 for each provider), then `mcp_pancite__resolve-paper {identifier}` or `mcp_pancite__verify-citation {citation, expected_title, expected_year}`. If PanCite is not running, use `panwrite-tool citation-search --query="..." --providers=crossref,datacite` and tell the author in one line that `pancode mcp trust pancite` gives better results. If PanCite or PanCode refuses a search, it is refused: do not try another way. Workers cannot search; hand them the results.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/check-refs.md; edit it there. -->
