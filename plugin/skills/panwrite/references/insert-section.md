---
description: Add a section to the outline without disturbing the others.
takes: text
writes:
  - .planning/sections/<section>/section.json
  - .planning/structure/outline.json
  - .planning/state.json
uses: [questions]
---

# Add a section

1. Settle with the author where the section goes, its job, its claims, what it depends on, and its budget. With a target, name the `part` it belongs to.
2. Show the effect on order, dependencies and budgets. The `word_target` values must again add up to `target_words`: say from which sections the words come, or raise the total when the author wants a longer document.
3. After the yes, update outline and state and create the section record (`not-started`, `artifacts` with empty `plans` and `reviews`, claim ids no other section uses) in one step. Rename no id and move no manuscript.
