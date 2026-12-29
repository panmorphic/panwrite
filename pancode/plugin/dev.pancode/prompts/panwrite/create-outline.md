---
description: "Build the outline with the author. Sections, what each must achieve, claims, order and word budgets."
argument-hint: "[note]"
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
---

# Build the outline

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Read the manifest, the outline, the decisions and the state. With `target.yaml`, run `panwrite-tool target`: its parts and limits (`about_words` is what fits without figures) are the frame, `--part=<outline_part>` says what a part must do, and every part the author writes needs at least one section with its `part`. Without one, start from `${pluginRoot}/skills/panwrite/references/templates/paper-outline.md`.
2. For each section state its one job in the argument, what the reader must believe after it, the claims it carries (each with an id no other section uses), what those claims need as evidence, which sections it depends on, and its word budget. A summary comes last in the order, since it is written from the finished text. Claims come from what the author said; a claim you would like to see is a question to the author.
3. Mark `research.required` where a claim needs outside evidence that no source record covers yet. What the author says about themselves, their own results and their plan rests on the author's points: it gets no `evidence_required` and no research.
4. Budgets: the sections' `word_target` add up to `target_words` exactly, and a part's sections stay inside its page limit with room for figures.
5. Settle open choices with the author only where the outline needs them. When the author settles a `deferred` decision, keep that item, set it to `superseded`, and append a new `locked` item by `author` that names it in `supersedes`. Leave every other decision alone, and never replace a locked one.
6. Show the whole outline as one table (section, job, claims, words, depends on), with the changed decisions, and ask for approval. If it contradicts a locked decision or assumes a deferred one, say so, record a validation that is not `passed`, and stop.
7. After the yes, write together: the outline, the decisions if they changed, one section record per section (`not-started`, `artifacts` with empty `plans` and `reviews`), the state, and one validation with `subject_uri: project://structure/outline`, `action_id: create-outline` and `status: passed`.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Records: `project://sections/{section}` (create), `project://validations/{validation}` (create), `project://structure/outline` (update), `project://decisions` (update), `project://state` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
`panwrite-tool` stands for `node ${pluginRoot}/tools/panwrite-tool.js`. Run it alone, with `bash`, from the project folder.

## Questions

Ask with `ask_user`: one question in each call, with options where they help and always `operator_only: true`. Only the answer that comes back counts. No answer, a timeout or a cancelled question means: not decided. Then stop and say what waits.
For the approval of the proposed outline, use the `header` "Approve the outline" every time.
When the desk's status lists a pending checkpoint that belongs to this action, call `gate` with its id instead of asking yourself. Never write an answer into a checkpoint yourself.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/create-outline.md; edit it there. -->
