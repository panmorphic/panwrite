# Accept a section

<!-- Built from protocol/actions/verify-work.md; edit it there. -->

Check a section against its plan and ask the author to accept it.

Writes: `.planning/validations/<validation>.json`, `.planning/checkpoints/<checkpoint>.json`, `.planning/sections/<section>/section.json`, `.planning/state.json`.

1. Check the draft against each criterion of its plan, the locked decisions, the citations and, with a target, the part's limits. `panwrite-tool facts <section>` must be empty or every entry answered. Change no text.
2. Write the validation as you go: what passed, what failed and where, what could not be checked.
3. Create one blocking `decision` checkpoint on that validation's URI with the options `accept` and `revise` and `resume_action: verify-work`, and ask the author. Say in two lines what is good and what is weak, and offer to show the text.
4. Only the author's `accept` completes the section; in PanCode the desk marks it `complete` with that answer. `revise` leaves it at `reviewing`, and `plan-revision` is next. If that question was already answered, apply the answer instead of asking again.
