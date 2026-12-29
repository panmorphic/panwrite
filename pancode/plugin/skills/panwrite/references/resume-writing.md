# Go on after a pause

<!-- Built from protocol/actions/resume-writing.md; edit it there. -->

Pick up the work where the last session left it.

Writes: `.planning/checkpoints/<checkpoint>.json`, `.planning/state.json`.

1. Read, in this session, the manifest, config, state, decisions and every pending checkpoint, then the handoff and what it points to. If something is missing or contradicts the files, say so and change nothing.
2. Tell the author what is done, what is open, and what the next step is. Then ask the pause checkpoint. The words of the request are not the answer to it.
3. Only after the answer: close the checkpoint as chosen, set `state.status` to `active` when the author goes on, and leave the phase alone. Keep the handoff file.
