---
title: Write several sections
description: Write all sections whose plans are approved, in the order their dependencies allow, and check that they fit together.
create: ["paper/{artifact}", "sections/{section}/summary", "checkpoints/{checkpoint}", "validations/{validation}"]
update: ["paper/{artifact}", "sections/{section}/summary", "checkpoints/{checkpoint}", "sections/{section}", state, manifest]
roles: [section-writer, coherence-checker]
asks: true
tool: true
---

1. Take the sections with an approved plan and order them by their dependencies. Name the ones that are left out and why.
2. Write each wave with `section-writer`, at most `parallelism.max_workers` at once and never two on one file. Each section follows the steps of `write-section`, including `panwrite-tool facts <section>`.
3. After each wave read the files back, measure them, and update sections, manifest and state from what is on disk. A blocked section stops only the sections that depend on it.
4. At the end have `coherence-checker` read the sections together, and record its findings as a validation.
