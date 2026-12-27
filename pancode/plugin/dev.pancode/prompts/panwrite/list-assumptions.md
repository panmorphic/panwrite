---
description: "List what is being assumed about a section, before anything is written. Changes no file."
argument-hint: "<section>"
allowed-tools:
  - read
  - grep
  - find
  - ls
  - context
  - extension_panwrite__status
  - extension_panwrite__read_record
  - extension_panwrite__readiness
---

# Show the assumptions

First load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Its rules hold here.

## Steps

1. Read the manifest, the decisions, the outline, the section and its evidence.
2. List every assumption, stated or silent, and mark each: decided by the author, left open, left to you, supported by evidence, disputed, or unchecked. Name the record or file it comes from.
3. End with the two or three assumptions that would hurt most if wrong, and the action that settles each.

## What may change

This action changes nothing.

## The desk

The desk's tools keep the records. Call them as `gateway(op="call", capability="extension_panwrite__<tool>", args={...})` without describing them first: status {}; read_record {uri}; readiness {section}.
Start from the desk's status, which this turn began with, or call `status`. Then read only what you will change, quote or check.
`read_record` reads one record at its address, such as `project://state`, `project://structure/outline`, `project://sections/<id>` or `project://evidence/<id>`; a family such as `project://validations?section=<id>` lists its records. Context, research, plans, reviews and text are files: read them with `read`, long ones by part.

## End

Tell the author in a few plain lines what changed, what is open, and the one next step as a command (`/panwrite:<action> <section>`). Claim nothing you did not check.

The author's words for this action follow. They say what is wanted; they are not an answer to a question above.

<author>
$ARGUMENTS
</author>

<!-- Built from protocol/actions/list-assumptions.md; edit it there. -->
