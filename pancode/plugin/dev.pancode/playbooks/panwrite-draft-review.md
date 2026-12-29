---
version: 5
name: panwrite-draft-review
description: Draft one section from its approved plan and have it reviewed by another agent.
steps:
  - kind: agent
    id: draft
    agent: panwrite-section-writer
    scope: workspace
    writes: [paper/, .planning/sections/]
    dependencies: []
  - kind: agent
    id: review
    agent: panwrite-section-reviewer
    scope: readonly
    dependencies: [draft]
maxWorkers: 1
onFailure: stop
---

Section {{section}}. The writer follows its approved plan, the last one that `.planning/sections/{{section}}/section.json` links, writes `paper/{{section}}.md` and `.planning/sections/{{section}}/summary.md`, and nothing else. The reviewer then reads the text against the plan, the author's points in `.planning/sections/{{section}}/context.md`, the evidence and, if it is there, `target.yaml`. Records stay as they are.
