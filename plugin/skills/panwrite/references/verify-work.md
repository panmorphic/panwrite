---
description: Check a section against its plan and ask the author to accept it.
takes: section
writes:
  - .planning/validations/<validation>.json
  - .planning/checkpoints/<checkpoint>.json
  - .planning/sections/<section>/section.json
  - .planning/state.json
uses: [questions]
---

# Accept a section

1. Check the draft against each criterion of its plan, the locked decisions, the citations and, with a target, the part's limits. `panwrite-tool facts <section>` must be empty or every entry answered. Change no text.
2. Write the validation as you go: what passed, what failed and where, what could not be checked.
3. Create one blocking `decision` checkpoint on that validation's URI with the options `accept` and `revise` and `resume_action: verify-work`, and ask the author. Say in two lines what is good and what is weak, and offer to show the text. Record what they choose with `panwrite-tool answer`; `accept` marks the section `complete`.
4. Only the author's `accept` completes the section. `revise` leaves it at `reviewing`, and `plan-revision` is next. If that question was already answered, apply the answer instead of asking again.
