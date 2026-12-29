---
title: Make a poster
description: Turn a written document into a printed poster as a PDF.
takes: text
create: ["deliverables/poster/{artifact}"]
update: ["deliverables/poster/{artifact}"]
asks: true
tool: true
---

1. Ask for the size and orientation, the venue's template if there is one, the audience, and the one claim the poster must land. Take names, affiliations, contact and funding from the author; leave `[... NEEDED]` where something is missing.
2. Start from {{template poster.md}}. Drop every panel the document does not support. Each claim, number and figure comes from the document, its evidence or a named file; say under each figure where it is from. Draw a diagram only from files you read.
3. Write `deliverables/poster/poster.html`, then `panwrite-tool print deliverables/poster/poster.html` makes the PDF and a page image. Look at the image: the headline readable from three meters, nothing cut off, no empty column, the main result largest. Fix and repeat.
4. Report the PDF, its size, and what is still open.
