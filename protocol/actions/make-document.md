---
title: Make the files
description: Make the PDF, Word, PowerPoint, LaTeX or form texts from the written sections and check them against the call's rules.
takes: text
create: ["deliverables/{kind}/{artifact}"]
update: ["deliverables/{kind}/{artifact}", target, manifest]
asks: true
tool: true
---

1. `panwrite-tool render` makes every document of the target in its usual formats and checks each one. `--document=<id>` makes one; `--to=pdf,docx,pptx,latex,txt` chooses the formats. Existing files in `deliverables/` are replaced; ask first when the author changed one there.
2. When it names a missing program, tell the author the install line it gives and go on with the formats that work.
3. Look at the page images it lists (`preview/page-*.png`), at least the first page, every page with a figure or table, and the last. Look for what a check cannot see: a figure too small to read, a heading alone at the foot of a page, a table that runs out, an empty half page. Say so if you cannot see images.
4. Ask the author for each empty field on the cover and write it into `fields` in `target.yaml`. Fix figure sizes and layout marks with `quick`. A text over its limit needs `plan-revision`: say how many words must go and where the text is weakest.
5. Make the files again until nothing is left that you can fix. Index them in the manifest.
6. Report each file with its path, the pages used and allowed, every open finding, and what was not checked.
