# Importing a research workflow into PanWrite

A research plugin can hand its results to PanWrite through three separate public actions. Keep research artifacts in their authored format and location. Only PanWrite's actions create or update portable `.planning/` records, after their declared gates.

1. `panwrite:new-paper`: provide the document type, working title, core argument, audience, venue constraints, known findings, limitations, exclusions, author decisions, and open questions. When materials already exist, explicitly choose initialization first. PanWrite interviews the author and previews five records before writing. An existing manifest stops initialization; inspect that project instead of overwriting it.
2. `panwrite:map-project`: provide an explicit list of contained, project-relative material paths, source metadata, inspection depth, provenance, claim interpretations, locators, and uncertainty. Explicitly include hidden `.research/` material when intended. Mapping is local and does not upload, rewrite, or move the files. Repeat mapping reads existing records, preserves stronger verification and curated annotations, reports identity collisions, and reconciles manifest material/manuscript indexes without dropping existing entries.
3. `panwrite:create-outline`: provide structural preferences and unresolved author choices grounded in the mapped records. The agent asks the author what is open and obtains approval of the outline and decision diffs. Section word targets must sum exactly to the approved target.

## How to start them

Claude Code, Copilot CLI and PanCode: `/panwrite:new-paper`, `/panwrite:map-project` and `/panwrite:create-outline`, each with its payload behind it. Codex: `$panwrite new-paper` and so on. Run each step separately.

A handoff should contain three paste-ready payloads, each usable separately. For example:

```text
Action: panwrite:new-paper
Initialize first, then offer mapping. Write a research article for [audience].
Contribution: [claim]. Evidence available: [observations].
Limitations and unresolved choices: [items]. Interview me before initialization.
```

```text
Action: panwrite:map-project
Inspect only .research/data/paper-notes.md and .research/results/measurements.csv
inside this project. Hidden .research material is explicitly included.
Source identity/provenance: [author-supplied metadata and inspection depth].
Claim interpretations: [claim, source locator, relation, uncertainty].
Preserve provisional status where identity or findings have not been verified.
```

```text
Action: panwrite:create-outline
Use the mapped evidence to propose [structure and word target].
Keep [locked choice]; ask me to resolve [open choice]. Preview the full diff.
```

`panwrite-tool bib-index <file.bib>` reads a bibliography, and `research-gap`, `analyze-bib` and `check-refs` take it from there.

No bridge initializes Git, commits research, creates Git-tag checkpoints, or writes legacy `.planning/PROJECT.md`. Research checkpoint archives and task completion do not substitute for PanWrite author gates or readback.
