---
description: "Make the PDF, Word, PowerPoint, LaTeX or form texts from the written sections and check them against the call's rules."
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
  - bash
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
---

# Make the files

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. `panwrite-tool render` makes every document of the target in its usual formats and checks each one. `--document=<id>` makes one; `--to=pdf,docx,pptx,latex,txt` chooses the formats. Existing files in `deliverables/` are replaced; ask first when the author changed one there.
2. When it names a missing program, tell the author the install line it gives and go on with the formats that work.
3. Look at the page images it lists (`preview/page-*.png`), at least the first page, every page with a figure or table, and the last. Look for what a check cannot see: a figure too small to read, a heading alone at the foot of a page, a table that runs out, an empty half page. Say so if you cannot see images.
4. Ask the author for each empty field on the cover and write it into `fields` in `target.yaml`. Fix figure sizes and layout marks with `quick`. A text over its limit needs `plan-revision`: say how many words must go and where the text is weakest.
5. Make the files again until nothing is left that you can fix. Index them in the manifest.
6. Report each file with its path, the pages used and allowed, every open finding, and what was not checked.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `deliverables/<kind>/<artifact>` (create, update), `target.yaml` (update)
- Records: `project://manifest` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.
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

<!-- Built from protocol/actions/make-document.md; edit it there. -->
