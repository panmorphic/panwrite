---
description: Turn the author's points and the evidence into a writing plan for one section, have it checked, and get it approved.
takes: section
writes:
  - .planning/sections/<section>/plans/<plan>.md
  - .planning/validations/<validation>.json
  - .planning/checkpoints/<checkpoint>.json
  - .planning/sections/<section>/section.json
  - .planning/state.json
roles: [section-planner, plan-checker]
uses: [questions]
---

# Plan a section

1. Check that planning can start. The outline has exactly one validation with `subject_uri: project://structure/outline`, `action_id: create-outline`, `status: passed` and `executed_at` not older than the outline's `updated_at`; outline and section agree with the locked decisions and treat deferred ones as open; the section has a context file with the author's points. If one of these is missing, stop and name the action that supplies it (`create-outline` or `discuss-section`).
2. If the section needs research (`research.required`), its research file and evidence records must cover the claims that need evidence. If not, stop: create a checkpoint that names the uncovered claims, and name `research-gap` as next.
3. Have `section-planner` write the plan, with a target from what `panwrite-tool target --part=<the section's part>` prints. Every paragraph or unit names what it rests on: the author's points (`P3`), evidence records or a named file. A unit that rests on nothing is a question for the author, not a unit.
4. With `workflow.plan_validation` on, have `plan-checker` check it. Give its findings back to the planner, at most twice, and check again. A finding that contradicts the author goes to the author. Record each check as a validation of the plan it read. A plan that still fails is not offered for approval: create a checkpoint with the open findings and stop.
5. With `gates.confirm_plan` on, create a blocking `decision` checkpoint on the plan's URI with the options `approve`, `revise` and `reject`, show the plan in a few lines (what the reader will read, in order, and what is still open), and ask. Record the answer with `panwrite-tool answer`: `approve` links the plan to the section and sets it to `planned`, for the plan as it now is; a later edit voids it.
6. With the gate off, append the plan to the section's `artifacts.plans` and set the section to `planned` yourself. A plan without a yes stays unlinked.
