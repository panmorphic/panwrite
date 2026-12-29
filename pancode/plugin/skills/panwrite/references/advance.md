# Go on until I am needed

<!-- Built from protocol/actions/advance.md; edit it there. -->

Run the next steps one after the other and stop when only the author can decide.

Writes: `.planning/sections/<section>/section.json`, `.planning/validations/<validation>.json`, `.planning/sections/<section>/context.md`, `.planning/checkpoints/<checkpoint>.json`, `.planning/sources/<source>.json`, `.planning/evidence/<evidence>.json`, `.planning/sections/<section>/research.md`, `.planning/sections/<section>/plans/<plan>.md`, `paper/<section>.md`, `.planning/sections/<section>/summary.md`, `.planning/sections/<section>/reviews/<review>.md`, `deliverables/<kind>/<artifact>`, `.planning/structure/outline.json`, `.planning/decisions.json`, `.planning/state.json`, `.planning/project.json`, `target.yaml`, `.planning/archives/<archive>/<artifact>`.

This action needs the PanCode desk, which picks each step. Elsewhere take the steps one at a time with `progress`.

1. This continues a project. Without one, name `new-paper` or `map-project` and stop.
2. The next step comes from `progress`: the first unfinished section in the outline's order goes through discuss, research, plan, write, review, accept. Never skip, repeat or reorder.
3. Run each step exactly as its own action says, with every question to the author it contains. Then take the next.
4. Stop at a question the author did not answer or left open, at a step that failed or changed nothing, and when the document is delivered.

The run is automatic between questions, never across them. A timeout, silence or a recommended option is not the author's answer.
