# Polish the prose

<!-- Built from protocol/actions/polish-prose.md; edit it there. -->

Make a text clearer and tighter in the author's voice without changing what it says.

Writes: `.planning/validations/<validation>.json`, `paper/<section>.md`, `.planning/sections/<section>/section.json`, `.planning/state.json`.

1. Settle which text. Read a page the author wrote themselves, if there is one, to learn how they sound.
2. Have `prose-polisher` edit it. Meaning, claim strength, numbers, terms and citations stay.
3. Compare before and after. `panwrite-tool facts <section>` must list nothing new. Undo every edit that changed the meaning.
4. Show the edits that go beyond wording and keep only those the author wants. Then measure the section, update its record and the state, and record a validation.
