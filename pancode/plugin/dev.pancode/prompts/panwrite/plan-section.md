---
description: "Turn the author's points and the evidence into a writing plan for one section, have it checked, and get it approved."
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

# Plan a section

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Check that planning can start. The outline has exactly one validation with `subject_uri: project://structure/outline`, `action_id: create-outline`, `status: passed` and `executed_at` not older than the outline's `updated_at`; outline and section agree with the locked decisions and treat deferred ones as open; the section has a context file with the author's points. If one of these is missing, stop and name the action that supplies it (`create-outline` or `discuss-section`).
2. If the section needs research (`research.required`), its research file and evidence records must cover the claims that need evidence. If not, stop: create a checkpoint that names the uncovered claims, and name `research-gap` as next.
3. Have `section-planner` write the plan, with a target from what `panwrite-tool target --part=<the section's part>` prints. Every paragraph or unit names what it rests on: the author's points (`P3`), evidence records or a named file. A unit that rests on nothing is a question for the author, not a unit.
4. With `workflow.plan_validation` on, have `plan-checker` check it. Give its findings back to the planner, at most twice, and check again. A finding that contradicts the author goes to the author. Record each check as a validation of the plan it read. A plan that still fails is not offered for approval: create a checkpoint with the open findings and stop.
5. With `gates.confirm_plan` on, create a blocking `decision` checkpoint on the plan's URI with the options `approve`, `revise` and `reject`, show the plan in a few lines (what the reader will read, in order, and what is still open), and ask. Only `approve` for the plan as it now is counts, and any later edit voids it. With the gate off, go on.
6. Append the approved plan to the section's `artifacts.plans`, set the section to `planned`, and update the state. Otherwise leave it unlinked.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `.planning/sections/<section>/plans/<plan>.md` (create)
- Records: `project://validations/{validation}` (create), `project://checkpoints/{checkpoint}` (create), `project://sections/{section}` (update), `project://state` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan's address.

## Workers

Send each role's work to its own agent with `dispatch`: `panwrite-section-planner`, `panwrite-plan-checker`, no other. Name the files to read by their path in the project (never `project://` or an absolute path), give `intent.read_roots` and, for one that writes, `intent.write_roots` with exactly its files, and put into the task what the files do not say: the section, the reader, the limits.
`panwrite-plan-checker` only reads: begin the task with "Review". The report is a verdict with checks. A failed check is a finding, not a failed run.
A worker cannot ask the author. When it reports a question, ask the author and send it again with the answer. When it reports that it is blocked, stop and say why. Read back what a worker wrote before you rely on it.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/plan-section.md; edit it there. -->
