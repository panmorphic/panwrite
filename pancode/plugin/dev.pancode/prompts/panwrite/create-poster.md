---
description: "Turn a written document into a printed poster as a PDF."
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

# Make a poster

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Ask for the size and orientation, the venue's template if there is one, the audience, and the one claim the poster must land. Take names, affiliations, contact and funding from the author; leave `[... NEEDED]` where something is missing.
2. Start from `${pluginRoot}/skills/panwrite/references/templates/poster.md`. Drop every panel the document does not support. Each claim, number and figure comes from the document, its evidence or a named file; say under each figure where it is from. Draw a diagram only from files you read.
3. Write `deliverables/poster/poster.html`, then `panwrite-tool print deliverables/poster/poster.html` makes the PDF and a page image. Look at the image: the headline readable from three meters, nothing cut off, no empty column, the main result largest. Fix and repeat.
4. Report the PDF, its size, and what is still open.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Files: `deliverables/poster/<artifact>` (create, update)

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

<!-- Built from protocol/actions/create-poster.md; edit it there. -->
