# Build the outline

<!-- Built from protocol/actions/create-outline.md; edit it there. -->

Build the outline with the author. Sections, what each must achieve, claims, order and word budgets.

Writes: `.planning/sections/<section>/section.json`, `.planning/validations/<validation>.json`, `.planning/structure/outline.json`, `.planning/decisions.json`, `.planning/state.json`.

1. Read the manifest, the outline, the decisions and the state. With `target.yaml`, run `panwrite-tool target`: its parts and limits (`about_words` is what fits without figures) are the frame, `--part=<outline_part>` says what a part must do, and every part the author writes needs at least one section with its `part`. Without one, start from [paper-outline.md](templates/paper-outline.md).
2. For each section state its one job in the argument, what the reader must believe after it, the claims it carries (each with an id no other section uses), what those claims need as evidence, which sections it depends on, and its word budget. A summary comes last in the order, since it is written from the finished text. Claims come from what the author said; a claim you would like to see is a question to the author.
3. Mark `research.required` where a claim needs outside evidence that no source record covers yet. What the author says about themselves, their own results and their plan rests on the author's points: it gets no `evidence_required` and no research.
4. Budgets: the sections' `word_target` add up to `target_words` exactly, and a part's sections stay inside its page limit with room for figures.
5. Settle open choices with the author only where the outline needs them. When the author settles a `deferred` decision, keep that item, set it to `superseded`, and append a new `locked` item by `author` that names it in `supersedes`. Leave every other decision alone, and never replace a locked one.
6. Show the whole outline as one table (section, job, claims, words, depends on), with the changed decisions, and ask for approval. If it contradicts a locked decision or assumes a deferred one, say so, record a validation that is not `passed`, and stop.
7. After the yes, write together: the outline, the decisions if they changed, one section record per section (`not-started`, `artifacts` with empty `plans` and `reviews`), the state, and one validation with `subject_uri: project://structure/outline`, `action_id: create-outline` and `status: passed`.
