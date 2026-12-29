---
title: Talk a section through
description: Interview the author about one section and keep the answers in the author's own words.
takes: section
create: ["sections/{section}/context", "checkpoints/{checkpoint}"]
update: ["sections/{section}/context", "sections/{section}", decisions]
asks: true
tool: true
header: Discuss the section | the questions about the section
---

1. Read the section in the outline, its earlier context, and the decisions. With a target, `panwrite-tool target --part=<the section's part>` prints the part's `guide`, its limits, the questions it puts to the author (`ask`), what funded or accepted texts do there (`works`) and what readers complain about (`fails`).
2. Interview the author, one question at a time. Ask the target's questions first, each in terms of this project. Then ask for what the section still lacks: the claim, the reason, the proof, the number with its unit and source, the example, the objection a hard reader would raise, what must not be said. Skip what is already answered. Use `works` and `fails` to find the next question, not to answer it.
3. Push once where an answer is general ("significant", "novel", "large market"): ask for the figure, the comparison or the case. When the author has none, note that as open. Offer an answer of your own only as a clearly marked suggestion that follows from what they said.
4. Write the context file: a `## Points` list, each point numbered (`P1`, `P2`, ...) and in the author's own words, with the file or source they named; then `## Tone and limits` (what to avoid, whom it addresses) and `## Open` (what is still missing and who can supply it). Correct slips of the pen, never the meaning.
5. Show the points and ask whether anything is wrong or missing. Then link the context from the section record. Put choices the author fixed into the decisions, and a missing answer that blocks the section into a checkpoint. Leave the section's status as it is.
