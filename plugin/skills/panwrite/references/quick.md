---
description: Make one small, clear change to the text.
takes: text
writes:
  - paper/<section>.md
  - .planning/sections/<section>/section.json
  - .planning/state.json
uses: [questions]
---

# Make a small change

1. Find the one place the author means. Ask when more than one fits. A change to a claim, to several sections or to the structure is not small: name `plan-revision` or `create-outline` instead.
2. Read the paragraph, its neighbors and the decisions that touch it.
3. Make the change and nothing else. Keep citations, numbers and terms. If the change brings a new fact, it comes from the author or a named source.
4. Show before and after, and run `panwrite-tool measure`.
