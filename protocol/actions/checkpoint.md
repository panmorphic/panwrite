---
title: Save or restore a version
description: Save the project as it is now, list saved versions, or restore one.
takes: text
create: ["checkpoints/{checkpoint}", "archives/checkpoints/{checkpoint}", "archives/recovery/{artifact}"]
update: ["checkpoints/{checkpoint}", manifest, state]
asks: true
---

1. **Save**: copy the chosen files byte for byte into `.planning/archives/checkpoints/<checkpoint>/`, hash each, and create a non-blocking `state-snapshot` checkpoint that names the archive, every resource, its revision and SHA-256. Link the archive from the manifest and read everything back.
2. **List**: show each saved version, when it was made and what it holds, and whether its hashes still match.
3. **Restore**: show exactly which files would change. First save the present state to `.planning/archives/recovery/` and check it. Then ask the author. Replace only what the saved version holds, check the hashes, and mark the checkpoint restored.

Never use Git to save or restore.
