---
description: Judge the complete document as its reader will. Completeness, limits, coherence, evidence and the criteria of the call.
writes:
  - .planning/validations/<validation>.json
roles: [coherence-checker, section-reviewer]
uses: [questions, literature]
---

# Check the whole document

1. `panwrite-tool render` makes every document and checks it against the target: missing parts, page limits, fonts, margins, open marks. `panwrite-tool bib-check` checks the citations, `bib-verify` whether the cited works exist as written, and `panwrite-tool facts --all` the numbers and names.
2. Have `coherence-checker` read all sections together: one story, one name for each thing, the same number everywhere, every promise kept.
3. For each of the target's `review.readers`, have one `section-reviewer` read only the documents that reader gets (`reads`; all without it), as that person, criterion by criterion: what the text says to it, where, how convincing, and the one change that would help most. Pass on `not_judged` and what each part `fails` at most often. Keep the readers apart; a generalist who stumbles over a term is a finding even when the specialist does not.
4. Record one validation: each check with its result and evidence, the issues, and what could not be checked. `passed` only when every required check passed. Repair nothing here.
5. Tell the author whether it can go out today, what stops it, and in which order to fix it. List the target's `attachments` as what the author still has to supply.
