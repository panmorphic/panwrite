---
description: Run the next steps one after the other and stop when only the author can decide.
writes:
  - what the page of each step lists
roles: [section-planner, plan-checker, section-writer, section-reviewer, coherence-checker, research-synthesizer]
uses: [questions, literature, web]
---

# Go on until I am needed

1. `panwrite-tool status` gives the next step under `next`: an action, its section or checkpoint, and the reason. Take that one. Never skip, repeat or choose a step yourself.
2. Read `references/<action>.md` and do it exactly as if the author had asked for it alone, with every question to the author it contains.
3. When it is done, run `panwrite-tool status` again and go on with its new `next`.
4. Stop when the next step is the one you just finished, when a step failed, when the author did not answer or left a question open, when `next` is `new-paper`, `map-project` or `plan-milestone-gaps`, and when it is empty. Say what you did and what waits.

The run is automatic between questions, never across them. A timeout, silence or a recommended option is not the author's answer.
