---
description: "Run the next steps one after the other and stop when only the author can decide."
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
  - extension_panwrite__archive
  - extension_panwrite__next_step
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

# Go on until I am needed

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. This continues a project. Without one, name `new-paper` or `map-project` and stop.
2. The next step comes from `progress`: the first unfinished section in the outline's order goes through discuss, research, plan, write, review, accept. Never skip, repeat or reorder.
3. Run each step exactly as its own action says, with every question to the author it contains. Then take the next.
4. Stop at a question the author did not answer or left open, at a step that failed or changed nothing, and when the document is delivered.

The run is automatic between questions, never across them. A timeout, silence or a recommended option is not the author's answer.

## The desk picks the steps

Call `next_step` with `after: "start"`, later with the step you just finished, such as `"write-section introduction"`. It returns one of:

- `step`: an action, its section, and the path of its prompt below `${pluginRoot}/`. Read that whole file and follow it as if the author had typed the command with that section. The desk has opened exactly what this step may change. When it is done, call `next_step` again.
- `gate`: a checkpoint. Call `gate` with it, then `next_step` again.
- `stop`: the reason the run ends. Report it with the steps taken.

Never choose, skip or repeat a step yourself, and never call `next_step` to get past a failure. If `next_step` does not exist, the PanWrite desk is not installed: say so and stop. After a compaction go on from its last result.

## What may change

You change nothing by yourself. Each step changes what its own prompt lists.

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}; `outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project; archive {archive}; next_step {after}. Call `extension_panwrite__next_step`, `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`readiness` says whether a section may be written; when it says no, report its reasons and stop. `measure_section` counts the words of the text and records them: call it after every change to a section's text and use its number.
In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.
`archive` copies the whole project into the archive with a hash list. Never copy by hand.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.
Search with the attached PanCite tools through the gateway: `mcp_pancite__search-papers {query, providers, limit}` (at most 10 for each provider), then `mcp_pancite__resolve-paper {identifier}` or `mcp_pancite__verify-citation {citation, expected_title, expected_year}`. If PanCite is not running, use `panwrite-tool citation-search --query="..." --providers=crossref,datacite` and tell the author in one line that `pancode mcp trust pancite` gives better results. If PanCite or PanCode refuses a search, it is refused: do not try another way. Workers cannot search; hand them the results.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan's address.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/advance.md; edit it there. -->
