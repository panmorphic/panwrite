# Roadmap

What was done stands in the [changelog](CHANGELOG.md). This page holds what may come. Ideas are welcome in
[Discussions](https://github.com/panmorphic/panwrite/discussions).

## Next

- [ ] More targets: ERC Starting and Advanced Grant 2028, NIH, patents
- [ ] Hints from funded documents for the NSF, DOE and investor targets, as the ERC target has them
- [ ] A comparison of models on whole documents with `evaluation/campaign/run.js`
- [ ] A review of figures and charts by a model that sees them
- [ ] Zotero and Overleaf

## Principles

1. The author says it. PanWrite asks, orders, words, checks and lays out.
2. A gap stays visible.
3. The rules of a call are data with a source, not knowledge of a model.
4. The project is plain files that any agent can continue.
5. What code can check, code checks.
6. The author sends, submits and commits.

## Anti-Features (Explicitly Excluded)

These will NOT be built, even if they seem useful:

| Feature | Rationale |
|---------|-----------|
| Real-time collaboration | Outside the focused research-workflow and agent-adapter scope. |
| Local ML/NLP models | Offload intelligence to LLM, keep tools dumb and fast. |
| GUI/Web interface | CLI-only. Stay in the terminal. |
| Autonomous publishing | Human always in loop for external actions. |
| Hidden Git automation | Checkpoints and workflow state must not move branches or create commits incidentally. |
| Vendor model policy in the canonical kernel | Model selection belongs to the active host and operator. |
| Unverified first-class labels | Schema validity alone is not runtime compatibility. |
