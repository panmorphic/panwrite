---
description: "Judge the complete document as its reader will. Completeness, limits, coherence, evidence and the criteria of the call."
argument-hint: "[note]"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - ask_user
  - dispatch
  - monitor
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
  - extension_panwrite__outside
  - mcp_pancite__check-bibliography
delegated-tools:
  - context
  - find
  - grep
  - ledger
  - ls
  - read
---

# Check the whole document

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. `panwrite-tool render` makes every document and checks it against the target: missing parts, page limits, fonts, margins, open marks. `panwrite-tool bib-check` checks the citations, `bib-verify` whether the cited works exist as written, and `panwrite-tool facts --all` the numbers and names.
2. Have `coherence-checker` read all sections together: one story, one name for each thing, the same number everywhere, every promise kept.
3. For each of the target's `review.readers`, have one `section-reviewer` read only the documents that reader gets (`reads`; all without it), as that person, criterion by criterion: what the text says to it, where, how convincing, and the one change that would help most. Pass on `not_judged` and what each part `fails` at most often. Keep the readers apart; a generalist who stumbles over a term is a finding even when the specialist does not.
4. Record one validation: each check with its result and evidence, the issues, and what could not be checked. `passed` only when every required check passed. Repair nothing here.
5. Tell the author whether it can go out today, what stops it, and in which order to fix it. List the target's `attachments` as what the author still has to supply.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Records: `project://validations/{validation}` (create)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}; `outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.
Here `bib-verify` is the PanCite tool `mcp_pancite__check-bibliography {file: "<the .bib file>"}`, called through the gateway: it runs outside the shell's sandbox, which lets no command reach the indexes before the author allows each one. Only when PanCite is not running, use the command `panwrite-tool bib-verify`, and tell the author in one line that `/mcp trust pancite` makes this work. An answer `unavailable` or a refused network says nothing about a reference.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## Workers

Send each role's work to its own agent with `dispatch`: `panwrite-coherence-checker`, `panwrite-section-reviewer`, no other. Name the files to read by their path in the project (never `project://` or an absolute path), give `intent.read_roots`, and put into the task what the files do not say: the section, the reader, the limits.
`panwrite-coherence-checker`, `panwrite-section-reviewer` only read: begin the task with "Review". The report is a verdict with checks. A failed check is a finding, not a failed run.
A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/audit-milestone.md; edit it there. -->
