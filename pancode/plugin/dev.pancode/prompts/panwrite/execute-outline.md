---
description: "Write all sections whose plans are approved, in the order their dependencies allow, and check that they fit together."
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
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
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

# Write several sections

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Take the sections with an approved plan and order them by their dependencies. Name the ones that are left out and why.
2. Write each wave with `section-writer`, at most `parallelism.max_workers` at once and never two on one file. Each section follows the steps of `write-section`, including `panwrite-tool facts <section>`.
3. After each wave read the files back, measure them, and update sections, manifest and state from what is on disk. A blocked section stops only the sections that depend on it.
4. At the end have `coherence-checker` read the sections together, and record its findings as a validation.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `paper/<section>.md` (create, update), `.planning/sections/<section>/summary.md` (create, update)
- Records: `project://checkpoints/{checkpoint}` (create, update), `project://validations/{validation}` (create), `project://sections/{section}` (update), `project://state` (update), `project://manifest` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`readiness` says whether a section may be written; when it says no, report its reasons and stop. `measure_section` counts the words of the text and records them: call it after every change to a section's text and use its number.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan's address.

## Workers

Send each role's work to its own agent with `dispatch`: `panwrite-section-writer`, `panwrite-coherence-checker`, no other. Name the files to read by their path in the project (never `project://` or an absolute path), give `intent.read_roots` and, for one that writes, `intent.write_roots` with exactly its files, and put into the task what the files do not say: the section, the reader, the limits, and the skill's Markdown rules.
`panwrite-coherence-checker` only reads: begin the task with "Review". The report is a verdict with checks. A failed check is a finding, not a failed run.
A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/execute-outline.md; edit it there. -->
