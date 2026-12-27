# Take in existing material

<!-- Built from protocol/actions/map-project.md; edit it there. -->

Find the drafts, notes, data, figures and references that already exist and list them in the project.

Writes: `.planning/sources/<source>.json`, `.planning/evidence/<evidence>.json`, `.planning/state.json`, `.planning/project.json`.

1. Read the manifest and the state, then look through the project folder. Do not follow links that lead out of it.
2. List drafts, notes, bibliographies, data, figures and tables, with where each came from as far as the files say.
3. Read the existing source and evidence records before adding any. Match by identifier; keep ids, the author's notes and the stronger verification state. Report two records for one source and two sources with one citation key; do not merge them yourself.
4. Add the files to `artifacts.materials` and `artifacts.manuscripts` in the manifest without removing entries. Change no file the author wrote.
5. Read the records back, then set the state's phase to `mapped`. Pending questions stay.
