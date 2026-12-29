---
description: Write all sections whose plans are approved, in the order their dependencies allow, and check that they fit together.
writes:
  - paper/<section>.md
  - .planning/sections/<section>/summary.md
  - .planning/checkpoints/<checkpoint>.json
  - .planning/validations/<validation>.json
  - .planning/sections/<section>/section.json
  - .planning/state.json
  - .planning/project.json
roles: [section-writer, coherence-checker]
uses: [questions]
---

# Write several sections

1. Take the sections whose plan `panwrite-tool status` calls `approved` or `not asked` and order them by their dependencies. Name the ones that are left out and why.
2. Write each wave with `section-writer`, at most `parallelism.max_workers` at once and never two on one file. Each section follows the steps of `write-section`, including `panwrite-tool facts <section>`.
3. After each wave read the files back, run `panwrite-tool measure`, and update sections, manifest and state from what is on disk. A blocked section stops only the sections that depend on it.
4. At the end have `coherence-checker` read the sections together, and record its findings as a validation.
