---
description: Turn review findings into a bounded plan for revising one section.
takes: section
writes:
  - .planning/sections/<section>/plans/<plan>.md
  - .planning/checkpoints/<checkpoint>.json
  - .planning/sections/<section>/section.json
  - .planning/state.json
uses: [questions]
---

# Plan a revision

1. Read the section's latest review and failed validations, the draft, the plan it was written from, the context and the decisions.
2. Sort the findings: must be fixed, worth fixing, not to be done and why. State what must stay as it is. Where a fix needs something only the author knows, ask for it now and add the answer to the plan in the author's words.
3. Let the author set the priorities, then write a new plan file. Never overwrite the plan that produced the reviewed draft.
4. With `gates.confirm_plan` on, create a blocking `decision` checkpoint on the new plan's URI with the options `approve`, `revise` and `reject`, show the plan, and ask. Record the answer with `panwrite-tool answer`; `approve` links the plan and sets the section to `planned`. With the gate off, do both yourself.
