# Pause

<!-- Built from protocol/actions/pause-writing.md; edit it there. -->

Leave a note so that the next session can go on without guessing.

Writes: `.planning/sections/<section>/handoff.md`, `.planning/checkpoints/<checkpoint>.json`, `.planning/sections/<section>/section.json`, `.planning/state.json`.

1. Compare the records with the files: what is finished, what is half done, what blocks, what comes next.
2. Write the section's handoff file: where the work stands, what the author said in this session that is recorded nowhere else (in their words), and the exact next step.
3. Create a blocking `human-action` checkpoint with the options `resume` (sets the state's status to `active`) and `expire` (closes it and leaves the project paused). Link both from the section and the checkpoint from the state, and set `state.status` to `paused`. The phase stays as it is; `paused` is not a phase.
