---
title: Go on until I am needed
description: Run the next steps one after the other and stop when only the author can decide.
create: ["sections/{section}", "validations/{validation}", "sections/{section}/context", "checkpoints/{checkpoint}", "sources/{source}", "evidence/{evidence}", "sections/{section}/research", "sections/{section}/plans/{plan}", "paper/{artifact}", "sections/{section}/summary", "sections/{section}/reviews/{review}", "deliverables/{kind}/{artifact}"]
update: [structure/outline, decisions, state, "validations/{validation}", "sections/{section}/context", "sections/{section}", "sources/{source}", "evidence/{evidence}", "sections/{section}/research", "paper/{artifact}", manifest, "sections/{section}/summary", "deliverables/{kind}/{artifact}", target]
archive: ["archives/{archive}/{artifact}"]
roles: [section-planner, plan-checker, section-writer, section-reviewer, coherence-checker, research-synthesizer]
asks: true
tool: true
search: true
web: true
drives: true
---

1. This continues a project. Without one, name `new-paper` or `map-project` and stop.
2. The next step comes from `progress`: the first unfinished section in the outline's order goes through discuss, research, plan, write, review, accept. Never skip, repeat or reorder.
3. Run each step exactly as its own action says, with every question to the author it contains. Then take the next.
4. Stop at a question the author did not answer or left open, at a step that failed or changed nothing, and when the document is delivered.

The run is automatic between questions, never across them. A timeout, silence or a recommended option is not the author's answer.
