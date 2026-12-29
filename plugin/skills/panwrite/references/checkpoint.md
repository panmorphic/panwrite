---
description: Save the project as it is now, list saved versions, or restore one.
takes: text
writes:
  - .planning/archives/checkpoints/<checkpoint>/
  - .planning/archives/recovery/<archive>/
  - what a restored version holds
uses: [questions]
---

# Save or restore a version

1. **Save**: `panwrite-tool archive checkpoints/<name>` copies the records, the text, the finished files and the target, with a hash of each.
2. **List**: `panwrite-tool archive` names the saved versions with their time and size.
3. **Restore**: `panwrite-tool archive checkpoints/<name> --compare` lists the files that differ from now. Show them and ask the author. After the yes, `--restore` keeps the present state in `.planning/archives/recovery/` and brings those files back.

Never use Git to save or restore.
