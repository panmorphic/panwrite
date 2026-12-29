# Note something

<!-- Built from protocol/actions/add-todo.md; edit it there. -->

Write down a task or question for later without interrupting the work.

Writes: `.planning/checkpoints/<checkpoint>.json`, `.planning/state.json`.

1. Take what the author wants to keep, in their words, and which section it concerns. Do not start on it.
2. Create a `human-action` checkpoint for it (blocking only when the author says that the work must wait) and link it from the state's `active_checkpoint_uris`.
