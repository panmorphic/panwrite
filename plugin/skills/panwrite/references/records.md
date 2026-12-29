# The project format

What a PanWrite project stores, the same in every agent. The JSON records are the source of truth; `assets/schemas/` holds their schemas and `assets/records/` a valid example of each. `panwrite-tool validate` checks a project against them.

## Logical resources

A record names another file by a logical address:

| Logical URI | Conventional project-relative location | Record |
|---|---|---|
| `project://manifest` | `.planning/project.json` | Project identity and artifact index |
| `project://config` | `.planning/config.json` | User-visible workflow policy |
| `project://state` | `.planning/state.json` | Current lifecycle and progress |
| `project://decisions` | `.planning/decisions.json` | Locked, deferred, and discretionary decisions |
| `project://structure/outline` | `.planning/structure/outline.json` | Argument and section structure |
| `project://sections/{section}` | `.planning/sections/{section}/section.json` | Section status, claims, and artifact links |
| `project://sources/{source}` | `.planning/sources/{source}.json` | Bibliographic or data-source identity |
| `project://evidence/{evidence}` | `.planning/evidence/{evidence}.json` | Claim-level interpretation of a source |
| `project://checkpoints/{checkpoint}` | `.planning/checkpoints/{checkpoint}.json` | A question to the author, or a task for them |
| `project://validations/{validation}` | `.planning/validations/{validation}.json` | Read-only verification result |
| `project://interactions/{interaction}` | `.planning/interactions/{interaction}.json` | What the author answered, and to what |

Records hold no absolute path, and an address never leads out of the project's folder.

## Authored artifact resources

Text, research and finished files keep the format an author works in:

| Logical URI pattern | Conventional project-relative location | Purpose |
|---|---|---|
| `project://materials/{artifact}` | author-selected path inside the project root | Existing notes, data, figures, bibliographies, or prior drafts discovered during mapping |
| `project://paper/{artifact}` | `paper/{artifact}` | Manuscript source, normally Markdown, LaTeX, or another author-selected text format |
| `project://sections/{section}/context` | `.planning/sections/{section}/context.md` | Author-approved section guidance |
| `project://sections/{section}/research` | `.planning/sections/{section}/research.md` | Evidence-grounded research synthesis |
| `project://sections/{section}/plans/{plan}` | `.planning/sections/{section}/plans/{plan}.md` | Immutable executable writing or revision plan |
| `project://sections/{section}/reviews/{review}` | `.planning/sections/{section}/reviews/{review}.md` | Detailed review notes linked to a validation record |
| `project://sections/{section}/summary` | `.planning/sections/{section}/summary.md` | Concise handoff from completed section work |
| `project://sections/{section}/handoff` | `.planning/sections/{section}/handoff.md` | Narrative session-continuity note linked to a checkpoint |
| `project://target` | `target.yaml` | The rules of the call or venue: documents, parts, limits, fields, and the reader's criteria |
| `project://deliverables/{kind}/{artifact}` | `deliverables/{kind}/{artifact}` | The files made from the text (PDF, Word, PowerPoint, LaTeX, form texts), talks and posters |
| `project://archives/{archive}/{artifact}` | `.planning/archives/{archive}/{artifact}` | Immutable milestone snapshot and delivery manifest |

`panwrite-tool archive` makes archives. `project://archives/checkpoints/{checkpoint}` is a saved version, `project://archives/recovery/{artifact}` the state from before a restore. Git has no part in either.

`{section}`, `{source}`, `{evidence}`, and other placeholders stand for one path-safe stable identifier, not an arbitrary path. `{artifact}` may hold a path below its folder. Records always contain concrete URIs.

## Rules for the files

- Read and validate a record before changing it. Keep its identifiers, use no unknown field, advance `revision` and the times where the schema asks for them, and replace the file whole.
- The manifest's `materials`, `manuscripts`, `deliverables` and `archives` name every authored file. A section record links its plans, reviews, handoff and checkpoints.
- Text, context, research, plans, reviews, summaries and deliverables keep their own format. A Markdown file is never project state.
- An action writes only the outputs its file declares, and never initializes, commits to or pushes a repository on the side.

## Invariants

- Every record carries a versioned `schema` discriminator and a stable project or record identifier.
- Unknown object properties are rejected. Protocol evolution uses a new schema version instead of silently accepting misspelled fields.
- Source records establish identity and provenance. Evidence records separately state what a source supports, contradicts, or contextualizes.
- Author-controlled decisions are explicit data. Locked decisions cannot be silently weakened; deferred decisions stay out of active work.
- Roles never ask the author. The agent that gave them work does.
- `config.privacy.confidential` closes the project to every model not named in `config.privacy.models`, and to every outside service until the author has approved the exact words. `panwrite-tool` refuses its own network commands without that approval; the rest the agent holds itself to.
- Validation records report findings and never imply that a mutation was applied.
- Timestamps use RFC 3339 date-time strings. Dates use ISO 8601 calendar dates.

## The author's answers

A checkpoint is a question or a task that waits. `blocking: true` holds up what `scope_uri` names until it is answered. The agent asks with its own question tool and then runs `panwrite-tool answer`, which writes two records:

- the checkpoint's `resolution`: `resolved_by: author`, the `selected_option`, the time, and the author's note;
- an interaction in `.planning/interactions/`: the `outcome` (`selected`, `done` or `waived`) and, under `presented`, the hash of the question and of the file it was about.

An answered checkpoint is not changed again. Asking again is a new checkpoint. `resolved_by: policy` is only for checkpoints that block nothing.

**A plan may be written from** when it is the last entry of the section's `artifacts.plans` and an interaction holds the author's `approve` for the plan as it is now. Any change to the file voids the approval. With `gates.confirm_plan: false` a linked plan needs none, but a `revise` or `reject` still counts. A plan that was linked is not edited; a revision is a new plan with its own approval.

**A section is complete** when the author chose `accept` on the checkpoint of its `verify-work` validation.

These records say what was answered and to what. They do not prove who typed it: an agent that ignores its instructions could write them too. `panwrite-tool status` shows a text whose plan was not approved or was changed afterwards.

Projects from earlier versions keep their records and approvals. An approval that was recorded without an interaction is asked once more.

## Writing records

Records that belong together, such as an outline and its sections, are written one after the other; run `panwrite-tool validate` after them. Read a record before you change it, and replace the file whole.
