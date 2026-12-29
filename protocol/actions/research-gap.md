---
title: Research a section
description: Find and check the literature or facts a section needs, and record what each source really supports.
takes: section
create: ["sources/{source}", "evidence/{evidence}", "sections/{section}/research"]
update: ["sources/{source}", "evidence/{evidence}", "sections/{section}/research", "sections/{section}"]
roles: [research-synthesizer]
asks: true
tool: true
search: true
web: true
---

1. Turn the section's claims into questions a source can answer. Read the existing sources, evidence and bibliography first and search only for what they do not cover. Respect the decisions: do not search for what the author excluded.
2. Search PanCite for public literature: short queries of public terms, with named providers from `crossref`, `datacite`, `europe_pmc` and `arxiv`. Never send unpublished text, names of the project or its ideas in the author's words. In a confidential project, first show the author every query and its provider and wait for the yes. Any other provider also needs the author's yes.
3. Look for four kinds: the founding work, the present best result, the method the author builds on, and the strongest voice against the claim. A small set that is really read beats a long list.
4. Check each source you keep: identity (title, authors, year, venue, identifier) and what its text says. A title or search snippet proves nothing. Record how far it was read.
5. Write the research file: what is agreed, what is disputed, what is missing, which source carries which claim, and what was searched when with which words. A gap in your search is not a gap in the field.
6. Create one source record per source and one evidence record per claim it supports, contradicts or limits. In the section record give every claim the section must support `evidence_required: true` and its `evidence_uris`, and link the research file.
