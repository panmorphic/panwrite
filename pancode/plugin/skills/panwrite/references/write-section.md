# Write a section

<!-- Built from protocol/actions/write-section.md; edit it there. -->

Write one section from its approved plan, the author's points and checked evidence.

Writes: `paper/<section>.md`, `.planning/sections/<section>/summary.md`, `.planning/validations/<validation>.json`, `.planning/checkpoints/<checkpoint>.json`, `.planning/project.json`, `.planning/sections/<section>/section.json`, `.planning/state.json`.

1. The section's current plan, the last one in `artifacts.plans`, must be approved for its current bytes (or `gates.confirm_plan` is off). Read it with the context, the research, the evidence it names, the decisions, and the end of the section before and the start of the one after.
2. If a claim that needs evidence has none, stop: create a checkpoint that names it, and name `research-gap` as next.
3. Have `section-writer` write `paper/<section>.md` and the summary. The text says what the author's points and the evidence say, in good prose, and nothing else. A missing fact stays visible as `[... NEEDED]`. The outline's title is the only level-one heading. Cite as `[@key]`; figures, tables and equations follow the skill's Markdown rules.
4. Measure the words of the file; never use a number someone reported. With a target, compare with the part's limit.
5. `panwrite-tool facts <section>` lists every number, name and quotation in the text that appears in none of the author's material. Correct each one, or put it to the author: "The text says X. Is it true, and where is it from?" Nothing on this list stays without an answer.
6. Read manuscript and summary back. Then record the validation, link both files, add the manuscript to the manifest, and set the section to `reviewing`, or to `writing` when the draft is incomplete.
