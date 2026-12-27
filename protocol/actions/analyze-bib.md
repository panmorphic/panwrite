---
title: Map a bibliography
description: Show what a bibliography covers. Which sources carry which claims, what is missing, what is doubled.
takes: text
create: ["sources/{source}", "evidence/{evidence}", "validations/{validation}"]
update: ["sources/{source}", "evidence/{evidence}"]
asks: true
tool: true
---

1. `panwrite-tool bib-index <file.bib>` lists the entries and doubled keys. Read the outline's claims and what the manuscript cites.
2. For each claim say which entries support it, how well, and which claims have none. Judge a source by its content, not by its title; mark what you could not read.
3. Citation counts (`panwrite-tool bib-impact <file.bib>`) ask an outside service about every entry. Run it only after the author's yes. Counts change over time and say nothing about whether a source fits the claim.
4. Record new sources and evidence as `provisional` unless you checked them, and the analysis as one validation.
