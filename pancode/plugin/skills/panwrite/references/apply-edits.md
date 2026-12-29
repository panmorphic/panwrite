# Take in Word edits

<!-- Built from protocol/actions/apply-edits.md; edit it there. -->

Bring a colleague's changes and comments from a returned Word file back into the text.

Writes: `.planning/checkpoints/<checkpoint>.json`, `paper/<section>.md`, `.planning/sections/<section>/section.json`, `.planning/state.json`.

1. `panwrite-tool word-edits <file.docx>` lists the tracked changes, the comments, and the changes made without tracking, compared with the file that was sent (`--against=<file>` names another one).
2. Find the place of each in `paper/`. Sort them: pure wording, changes of content (a number, a claim, a name, something added or cut), and comments.
3. Show the wording changes together and ask once whether to take them. Put each change of content to the author by itself, with old and new. A colleague's new fact needs a source like any other.
4. Apply what the author took, keeping the Markdown, citations and labels. Answer or apply comments the same way; what stays open becomes a checkpoint.
5. Measure the changed sections, update their records and the state, and list what was taken, what was not, and what is open.
