# Export LaTeX

<!-- Built from protocol/actions/export-latex.md; edit it there. -->

Make an editable LaTeX project in the class of the venue, with figures and bibliography, and compile it.

Writes: `deliverables/<kind>/<artifact>`, `target.yaml`, `.planning/project.json`.

1. The class, its options and the bibliography style stand under `latex:` in `target.yaml`. If they are missing, ask for the venue's author kit, put its `.cls` and `.bst` files in the project folder, and set them.
2. `panwrite-tool render --to=latex` writes `deliverables/<document>/latex/main.tex` with `references.bib` and `media/`. If the author edited `main.tex` by hand, ask before replacing it.
3. `panwrite-tool compile deliverables/<document>/latex/main.tex` reports errors with their line, citations without an entry, and text that runs into the margin. Fix the cause in `paper/` or `target.yaml`, not in the generated file, and repeat.
4. Report the folder, the result of the compile, the pages against the venue's limit, and what the author must still fill in (authors, keywords, copyright block).
