---
description: Make a text clearer and tighter in the author's voice without changing what it says.
takes: target
writes:
  - .planning/validations/<validation>.json
  - paper/<section>.md
  - .planning/sections/<section>/section.json
  - .planning/state.json
roles: [prose-polisher]
uses: [questions]
---

# Polish the prose

1. Settle which text. Read a page the author wrote themselves, if there is one, to learn how they sound.
2. Have `prose-polisher` edit it. Meaning, claim strength, numbers, terms and citations stay.
3. Compare before and after. `panwrite-tool facts <section>` must list nothing new. Undo every edit that changed the meaning.
4. Show the edits that go beyond wording and keep only those the author wants. Then run `panwrite-tool measure`, and record a validation.
