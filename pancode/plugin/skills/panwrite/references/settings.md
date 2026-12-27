# Change the settings

<!-- Built from protocol/actions/settings.md; edit it there. -->

Show and change how PanWrite works in this project.

Writes: `.planning/config.json`.

1. Show the settings in plain words: approvals (`gates`), checks (`workflow`), depth, language, citation style, privacy.
2. Settle what to change. `privacy.confidential` stops every outside search until the author approves its words; `privacy.models` lists the only models that may then read the project, each by its id or the start of it.
3. Show the exact difference and write it after the author's yes. Unknown fields are refused.
