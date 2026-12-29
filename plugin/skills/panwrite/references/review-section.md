---
description: Have one section read by an independent, critical reader who judges it by the call's or venue's criteria.
takes: section
writes:
  - .planning/sections/<section>/reviews/<review>.md
  - .planning/validations/<validation>.json
  - .planning/sections/<section>/section.json
roles: [section-reviewer]
uses: [questions]
---

# Review a section

1. Read the section, its goal and claims, the context, the plans that shaped it and the evidence. With a target, `panwrite-tool target --part=<the section's part>` gives the `readers` of this document: take the first with those criteria, and pass on `fails` and `not_judged`. Without a target, use a skeptical expert in the author's field. The author may ask for another reader.
2. `panwrite-tool facts <section>` lists numbers, names and quotations that appear in none of the author's material. `panwrite-tool bib-check` lists citations without a source. Both lists go to the reviewer.
3. Have `section-reviewer` read it as that reader. Ask once more only when the answer cannot be used, never because it is unfavorable.
4. Write the review file: the verdict in two sentences as the reader would tell a colleague; then the findings, most serious first, each with the place, the quoted words, why it costs the document, and what would fix it; then what is strong and must stay. Mark what only the author can answer as a question.
5. Record a validation with one issue for each failed check (`issues-found` when there are any), and link both from the section. Change no text and no state here: fixing is `plan-revision` or `quick`.
6. Show the author the verdict and the three findings that matter most. A finding the author rejects stays in the file with the reason.
