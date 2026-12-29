---
description: "Start a document with the author. Picks the rules of the call or venue, interviews, and creates the project."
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
---

# Start a project

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. If the folder already holds a project (`.planning/project.json`), change nothing. Say what it is and point to `progress`, `settings` or `create-outline`.
2. List the folder. Read the call document, notes or drafts the author names, and only those.
3. Set the rules. `panwrite-tool target` lists the calls and document kinds that are ready. When one fits, ask the author to confirm it and run `panwrite-tool target <id> --use`, which copies it to `target.yaml`. When the author has a call document that is not in the list, copy the nearest one, change it to what the document says, and show the author each limit with the place it comes from. Never take a rule from memory. Without a call or venue there is no `target.yaml`.
4. Show the author the target's `deadline`, `notes`, `examples` and `attachments` once, unchanged, with the date the rules were checked. They inform the author; they do not change how you work. Ask which attachments are not requested yet and keep those as `deferred` decisions, since letters and certificates take weeks.
5. Interview, one question at a time, and follow up where an answer is vague. You are done when you can say all of this in the author's own words: who decides about this document and what they must believe at the end; what is new or better here; what exists today that proves it; what must be in it and what must stay out; the deadline and the length. Leave the questions inside the target's parts for `discuss-section`.
6. Ask how to work. **With approvals**: the author approves the outline and every section plan before the text is written. **Fast**: the author answers questions, the text follows at once, and the author corrects it (`depth: quick`, `gates.confirm_plan: false`, `workflow.plan_validation: false`, `workflow.research: false`).
7. Ask whether the content is confidential or unpublished. If it is, set `privacy.confidential: true` and, in `privacy.models`, the models the author allows to read it (a model id or the start of one, at least one).
8. Propose the first outline: with a target, one section for each part of each document the author will write, with `part: "<document>/<part>"` and the word budget that `panwrite-tool target` prints for it; without one, the sections of `${pluginRoot}/skills/panwrite/references/templates/paper-outline.md` that fit. The sections' `word_target` must add up to `target_words`.
9. Show what will be created: title, purpose, audience, sections with budgets, way of working. After the author's yes, create the five records together. What the author did not decide goes into the decisions as `deferred`, never as a guess. Put what is known of the target's `fields` into `target.yaml`.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `target.yaml` (create)
- Records: `project://manifest` (create), `project://config` (create), `project://state` (create), `project://decisions` (create), `project://structure/outline` (create)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
For the approval of what will be created, use the `header` "Create the project" every time.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/new-paper.md; edit it there. -->
