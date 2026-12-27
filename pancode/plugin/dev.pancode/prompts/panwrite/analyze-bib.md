---
description: "Show what a bibliography covers. Which sources carry which claims, what is missing, what is doubled."
argument-hint: "[what you want]"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - ask_user
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
  - extension_panwrite__outside
---

# Map a bibliography

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. `panwrite-tool bib-index <file.bib>` lists the entries and doubled keys. Read the outline's claims and what the manuscript cites.
2. For each claim say which entries support it, how well, and which claims have none. Judge a source by its content, not by its title; mark what you could not read.
3. Citation counts (`panwrite-tool bib-impact <file.bib>`) ask an outside service about every entry. Run it only after the author's yes. Counts change over time and say nothing about whether a source fits the claim.
4. Record new sources and evidence as `provisional` unless you checked them, and the analysis as one validation.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Records: `project://sources/{source}` (create, update), `project://evidence/{evidence}` (create, update), `project://validations/{validation}` (create)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}; `outside {calls: [{tool, args}]}` shows the author the exact calls that would leave a confidential project. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
In a confidential project a search or fetch is refused until the author has approved its exact words: put all of them into one `outside` call, then make the approved ones unchanged.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/analyze-bib.md; edit it there. -->
