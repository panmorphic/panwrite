---
description: "Turn the author's points and the evidence into a writing plan for one section, have it checked, and get it approved."
argument-hint: "<section>"
allowed-tools: ["read","grep","find","ls","context","bash","write","edit","ask_user","dispatch","monitor"]
delegated-tools: ["context","edit","find","grep","ledger","limitation","ls","read","write"]
---

Load the skill `panwrite` with `context(scope="skills", name="panwrite")`, unless it is loaded. Then read `${pluginRoot}/skills/panwrite/references/plan-section.md` and follow it.

The author's words for this action follow. They say what is wanted; they are not an answer to a question in it.

$ARGUMENTS
