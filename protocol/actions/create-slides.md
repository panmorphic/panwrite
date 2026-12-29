---
title: Make a talk
description: Turn a written document into a talk as a PowerPoint file with speaker notes.
takes: text
create: ["deliverables/slides/{artifact}"]
update: ["deliverables/slides/{artifact}"]
asks: true
tool: true
---

1. Ask for the length of the talk, the audience, and the one thing they should remember. Take speaker, affiliation and event from the author; leave `[... NEEDED]` where something is missing. For an interview about a proposal take the form and the likely questions from `interview` in `target.yaml`, make the talk from what the panel has already read, and add a page `answers.md` with each question, the author's answer in three sentences, and where the proposal says it. A pitch deck that is part of the target is written section by section instead and made by `make-document`.
2. Read {{template slides.md}} for the budget and the Markdown of a slide. Plan the talk as a story with one claim, not as the document's table of contents, and show the slide titles as a list. Each title is a full statement; read alone, they tell the story.
3. Write `deliverables/slides/slides.md`. Everything on a slide and in the notes comes from the written document, its evidence or the author. Reuse its figures by path.
4. `panwrite-tool render deliverables/slides/slides.md --to=pptx,pdf --title="..." --author="..."` makes the files. Look at every page image: text that runs out, too much text, a figure too small. Fix and repeat.
5. Report the files, the number of slides against the minutes, and what is still open.
