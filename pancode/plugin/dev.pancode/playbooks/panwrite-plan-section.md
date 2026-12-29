---
version: 5
name: panwrite-plan-section
description: Plan one section from the author's points and have the plan checked by another agent.
steps:
  - kind: agent
    id: plan
    agent: panwrite-section-planner
    scope: workspace
    writes: [.planning/sections/]
    dependencies: []
  - kind: agent
    id: check
    agent: panwrite-plan-checker
    scope: readonly
    dependencies: [plan]
maxWorkers: 1
onFailure: stop
---

Section {{section}}. The planner writes one new file in `.planning/sections/{{section}}/plans/` from the author's points in `.planning/sections/{{section}}/context.md`, the research and evidence, the outline and the decisions. The checker judges that plan. Records stay as they are; the author approves the plan afterwards with `/panwrite:plan-section {{section}}`.
