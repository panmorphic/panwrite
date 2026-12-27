---
description: "Make a text clearer and tighter in the author's voice without changing what it says."
argument-hint: "<section or file>"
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

# Polish the prose

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Settle which text. Read a page the author wrote themselves, if there is one, to learn how they sound.
2. Have `prose-polisher` edit it. Meaning, claim strength, numbers, terms and citations stay.
3. Compare before and after. `panwrite-tool facts <section>` must list nothing new. Undo every edit that changed the meaning.
4. Show the edits that go beyond wording and keep only those the author wants. Then measure the section, update its record and the state, and record a validation.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `paper/<section>.md` (update)
- Records: `project://validations/{validation}` (create), `project://sections/{section}` (update), `project://state` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`readiness` says whether a section may be written; when it says no, report its reasons and stop. `measure_section` counts the words of the text and records them: call it after every change to a section's text and use its number.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## Workers

Send each role's work to its own agent with `dispatch`: `panwrite-prose-polisher`, no other. Name the files to read by their path in the project (never `project://` or an absolute path), give `intent.read_roots` and, for one that writes, `intent.write_roots` with exactly its files, and put into the task what the files do not say: the section, the reader, the limits.
A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/polish-prose.md; edit it there. -->
