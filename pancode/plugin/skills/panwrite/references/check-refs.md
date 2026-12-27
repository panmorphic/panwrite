# Check the references

<!-- Built from protocol/actions/check-refs.md; edit it there. -->

Find citations without a source, sources never cited, doubled entries and wrong details. Changes no manuscript and no bibliography.

Writes: `deliverables/bibliography/<artifact>`, `.planning/validations/<validation>.json`.

1. `panwrite-tool bib-check` compares every citation in `paper/` with the bibliography and the source records: missing keys, unused entries, doubled entries, missing fields.
2. For each cited source check that it says what the sentence claims, from its evidence record or the source itself. A sentence stronger than its source is an error.
3. `panwrite-tool bib-verify` compares each cited entry with the public indexes: whether the work exists, title, authors, year, venue, pages, retractions. It sends the entries and nothing of the text; in a confidential project list those entries to the author before you ask for the yes, since the approval itself shows only the command. `not_found` and `ambiguous` may be an invented reference: ask the author where it comes from. A `correction` is a proposal, since an index can be wrong too, and `not_confirmed` names what the index could not confirm.
4. If the author wants it, write a corrected copy to `deliverables/bibliography/`. Never invent a field, merge two entries that may differ, or rename a key without listing every place that uses it.
5. Record the result as a validation: errors first, each with file and line.
