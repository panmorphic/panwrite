---
description: "Say what is done, what is open and what to do next. Changes no file."
argument-hint: "[note]"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - ask_user
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__gate
---

# Show where we are

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Read the records and compare them with the files: a section is written when its manuscript is there. Report contradictions; do not repair them.
2. Say in a few lines: the document and its deadline, each section with status and words against budget, open questions, and the pages of the last render if there is one (`deliverables/*/check.json`).
3. Recommend one next action with its reason.

## What may change

This action changes nothing.

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/progress.md; edit it there. -->
