---
description: "Turn a written document into a talk as a PowerPoint file with speaker notes."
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
  - extension_panwrite__gate
---

# Make a talk

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Ask for the length of the talk, the audience, and the one thing they should remember. Take speaker, affiliation and event from the author; leave `[... NEEDED]` where something is missing. For an interview about a proposal take the form and the likely questions from `interview` in `target.yaml`, make the talk from what the panel has already read, and add a page `answers.md` with each question, the author's answer in three sentences, and where the proposal says it. A pitch deck that is part of the target is written section by section instead and made by `make-document`.
2. Read `${pluginRoot}/skills/panwrite/references/templates/slides.md` for the budget and the Markdown of a slide. Plan the talk as a story with one claim, not as the document's table of contents, and show the slide titles as a list. Each title is a full statement; read alone, they tell the story.
3. Write `deliverables/slides/slides.md`. Everything on a slide and in the notes comes from the written document, its evidence or the author. Reuse its figures by path.
4. `panwrite-tool render deliverables/slides/slides.md --to=pptx,pdf --title="..." --author="..."` makes the files. Look at every page image: text that runs out, too much text, a figure too small. Fix and repeat.
5. Report the files, the number of slides against the minutes, and what is still open.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `deliverables/slides/<artifact>` (create, update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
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

<!-- Built from protocol/actions/create-slides.md; edit it there. -->
