# Drop a section

<!-- Built from protocol/actions/remove-section.md; edit it there. -->

Take an unwritten section out of the outline. Its files stay on disk.

Writes: `.planning/structure/outline.json`, `.planning/state.json`.

1. Find the section. Refuse when another section depends on it, or when it has a manuscript with text: name what must change first.
2. Show what follows: the order, where its claims go or that they are dropped, and how its words are shared so that the `word_target` values again add up to `target_words`.
3. After the yes, update outline and state in one step. The section's folder stays where it is; say so, and that the author may delete it.
