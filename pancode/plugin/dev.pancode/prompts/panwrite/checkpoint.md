---
description: "Save the project as it is now, list saved versions, or restore one."
argument-hint: "[what you want]"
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
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
---

# Save or restore a version

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. **Save**: copy the chosen files byte for byte into `.planning/archives/checkpoints/<checkpoint>/`, hash each, and create a non-blocking `state-snapshot` checkpoint that names the archive, every resource, its revision and SHA-256. Link the archive from the manifest and read everything back.
2. **List**: show each saved version, when it was made and what it holds, and whether its hashes still match.
3. **Restore**: show exactly which files would change. First save the present state to `.planning/archives/recovery/` and check it. Then ask the author. Replace only what the saved version holds, check the hashes, and mark the checkpoint restored.

Never use Git to save or restore.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `.planning/archives/checkpoints/<checkpoint>` (create), `.planning/archives/recovery/<artifact>` (create)
- Records: `project://checkpoints/{checkpoint}` (create, update), `project://manifest` (update), `project://state` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan's address.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/checkpoint.md; edit it there. -->
