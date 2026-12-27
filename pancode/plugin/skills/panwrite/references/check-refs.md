# Check the references

<!-- Built from protocol/actions/check-refs.md; edit it there. -->

Find citations without a source, sources never cited, doubled entries and wrong details. Changes no manuscript and no bibliography.

Writes: `deliverables/bibliography/<artifact>`, `.planning/validations/<validation>.json`.

1. `panwrite-tool bib-check` compares every citation in `paper/` with the bibliography and the source records: missing keys, unused entries, doubled entries, missing fields.
2. For each cited source check that it says what the sentence claims, from its evidence record or the source itself. A sentence stronger than its source is an error.
3. To check details against public indexes, name the entries and the provider to the author and wait for the yes. Then compare title, authors, year, venue and identifier, and look for retractions. Report differences; an index can be wrong too.
4. If the author wants it, write a corrected copy to `deliverables/bibliography/`. Never invent a field, merge two entries that may differ, or rename a key without listing every place that uses it.
5. Record the result as a validation: errors first, each with file and line.
