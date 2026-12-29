---
description: Keep an exact, unchangeable copy of the project as it was sent.
takes: milestone
writes:
  - .planning/validations/<validation>.json
  - .planning/project.json
  - .planning/state.json
  - .planning/archives/<archive>/<artifact>
uses: [questions]
---

# Archive a version

1. The whole document needs a passed check (`audit-milestone`), or the author says in this session that the open findings are accepted.
2. Settle the archive's name (lower case, not used before) and show what goes in: all records, `paper/`, `deliverables/` and `target.yaml`.
3. `panwrite-tool archive <name>` makes the copy, and `--compare` checks it against its hashes. Then record it in the manifest and the state and write the validation.
4. PanWrite sends nothing. Tell the author where the files are, what the target's `attachments` still ask for, and the deadline.
