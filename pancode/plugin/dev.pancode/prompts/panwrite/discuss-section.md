---
description: "Interview the author about one section and keep the answers in the author's own words."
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
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
---

# Talk a section through

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Read the section in the outline, its earlier context, and the decisions. With a target, `panwrite-tool target --part=<the section's part>` prints the part's `guide`, its limits, the questions it puts to the author (`ask`), what funded or accepted texts do there (`works`) and what readers complain about (`fails`).
2. Interview the author, one question at a time. Ask the target's questions first, each in terms of this project. Then ask for what the section still lacks: the claim, the reason, the proof, the number with its unit and source, the example, the objection a hard reader would raise, what must not be said. Skip what is already answered. Use `works` and `fails` to find the next question, not to answer it.
3. Push once where an answer is general ("significant", "novel", "large market"): ask for the figure, the comparison or the case. When the author has none, note that as open. Offer an answer of your own only as a clearly marked suggestion that follows from what they said.
4. Write the context file: a `## Points` list, each point numbered (`P1`, `P2`, ...) and in the author's own words, with the file or source they named; then `## Tone and limits` (what to avoid, whom it addresses) and `## Open` (what is still missing and who can supply it). Correct slips of the pen, never the meaning.
5. Show the points and ask whether anything is wrong or missing. Then link the context from the section record. Put choices the author fixed into the decisions, and a missing answer that blocks the section into a checkpoint. Leave the section's status as it is.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `.planning/sections/<section>/context.md` (create, update)
- Records: `project://checkpoints/{checkpoint}` (create), `project://sections/{section}` (update), `project://decisions` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
For the questions about the section, use the `header` "Discuss the section" every time.
A question that a record must remember is a checkpoint: write it as `pending`, then call `gate` with its id. The desk shows it, seals the answer and unlocks what waited for it. Do not ask the same thing with `ask_user` as well, and never write an answer into a checkpoint yourself. A plan counts as approved only through `approve` on the checkpoint for that plan's address.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/discuss-section.md; edit it there. -->
