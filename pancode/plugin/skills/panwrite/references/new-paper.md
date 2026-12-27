# Start a project

<!-- Built from protocol/actions/new-paper.md; edit it there. -->

Start a document with the author. Picks the rules of the call or venue, interviews, and creates the project.

Writes: `.planning/project.json`, `.planning/config.json`, `.planning/state.json`, `.planning/decisions.json`, `.planning/structure/outline.json`, `target.yaml`.

1. If the folder already holds a project (`.planning/project.json`), change nothing. Say what it is and point to `progress`, `settings` or `create-outline`.
2. List the folder. Read the call document, notes or drafts the author names, and only those.
3. Set the rules. `panwrite-tool target` lists the calls and document kinds that are ready. When one fits, ask the author to confirm it and run `panwrite-tool target <id> --use`, which copies it to `target.yaml`. When the author has a call document that is not in the list, copy the nearest one, change it to what the document says, and show the author each limit with the place it comes from. Never take a rule from memory. Without a call or venue there is no `target.yaml`.
4. Show the author the target's `deadline`, `notes`, `examples` and `attachments` once, unchanged, with the date the rules were checked. They inform the author; they do not change how you work. Ask which attachments are not requested yet and keep those as `deferred` decisions, since letters and certificates take weeks.
5. Interview, one question at a time, and follow up where an answer is vague. You are done when you can say all of this in the author's own words: who decides about this document and what they must believe at the end; what is new or better here; what exists today that proves it; what must be in it and what must stay out; the deadline and the length. Leave the questions inside the target's parts for `discuss-section`.
6. Ask how to work. **With approvals**: the author approves the outline and every section plan before the text is written. **Fast**: the author answers questions, the text follows at once, and the author corrects it (`depth: quick`, `gates.confirm_plan: false`, `workflow.plan_validation: false`, `workflow.research: false`).
7. Ask whether the content is confidential or unpublished. If it is, set `privacy.confidential: true` and, in `privacy.models`, the models the author allows to read it (a model id or the start of one, at least one).
8. Propose the first outline: with a target, one section for each part of each document the author will write, with `part: "<document>/<part>"` and the word budget that `panwrite-tool target` prints for it; without one, the sections of [paper-outline.md](templates/paper-outline.md) that fit. The sections' `word_target` must add up to `target_words`.
9. Show what will be created: title, purpose, audience, sections with budgets, way of working. After the author's yes, create the five records together. What the author did not decide goes into the decisions as `deferred`, never as a guess. Put what is known of the target's `fields` into `target.yaml`.
