# Archive a version

<!-- Built from protocol/actions/submit-milestone.md; edit it there. -->

Keep an exact, unchangeable copy of the project as it was sent.

Writes: `.planning/validations/<validation>.json`, `.planning/project.json`, `.planning/state.json`, `.planning/archives/<archive>/<artifact>`.

1. The whole document needs a passed check (`audit-milestone`), or the author says in this session that the open findings are accepted.
2. Settle the archive's name (lower case, not used before) and show what goes in: all records, `paper/`, `deliverables/` and `target.yaml`.
3. Make the archive, check it against its list of hashes, then record it in the manifest and the state and write the validation.
4. PanWrite sends nothing. Tell the author where the files are, what the target's `attachments` still ask for, and the deadline.
