---
description: "Find the drafts, notes, data, figures and references that already exist and list them in the project."
argument-hint: "[note]"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
  - extension_panwrite__record
  - extension_panwrite__measure_section
  - extension_panwrite__gate
---

# Take in existing material

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Read the manifest and the state, then look through the project folder. Do not follow links that lead out of it.
2. List drafts, notes, bibliographies, data, figures and tables, with where each came from as far as the files say.
3. Read the existing source and evidence records before adding any. Match by identifier; keep ids, the author's notes and the stronger verification state. Report two records for one source and two sources with one citation key; do not merge them yourself.
4. Add the files to `artifacts.materials` and `artifacts.manuscripts` in the manifest without removing entries. Change no file the author wrote.
5. Read the records back, then set the state's phase to `mapped`. Pending questions stay.

## What may change

This action may change these and nothing else; the desk refuses the rest. When the author asks for more, do your part and name the action that does the other.

- Records: `project://sources/{source}` (create, update), `project://evidence/{evidence}` (create, update), `project://state` (update), `project://manifest` (update)

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}; record {uri, record, expect_revision | expect_sha256} or {writes: [{uri, record, expect_...}]}; measure_section {section}; gate {checkpoint}. Call `extension_panwrite__gate` directly when attached.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.
`record` writes records. Read a record first and pass back its `revision` as `expect_revision` (state, outline, decisions) or its hash as `expect_sha256` (all others); a new record needs neither, but read its address before you create it: the answer shows a record of that kind. Put records that belong together into one call as `writes`. The desk sets revisions and times, checks every field and reads back. When it says a record would not validate or was read too long ago, repair or read again and resend. Any other refusal ends the action: never write a record by hand or by shell.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/map-project.md; edit it there. -->
