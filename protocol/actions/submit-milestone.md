---
title: Archive a version
description: Keep an exact, unchangeable copy of the project as it was sent.
takes: milestone
archive: ["archives/{archive}/{artifact}"]
update: [manifest, state]
create: ["validations/{validation}"]
asks: true
---

1. The whole document needs a passed check (`audit-milestone`), or the author says in this session that the open findings are accepted.
2. Settle the archive's name (lower case, not used before) and show what goes in: all records, `paper/`, `deliverables/` and `target.yaml`.
3. Make the archive, check it against its list of hashes, then record it in the manifest and the state and write the validation.
4. PanWrite sends nothing. Tell the author where the files are, what the target's `attachments` still ask for, and the deadline.
