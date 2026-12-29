# Getting started

This page takes one document from an empty folder to a finished file. The commands are the same in
Claude Code, Copilot CLI and PanCode. In Codex write `$panwrite` and the action:
`$panwrite discuss-section background`.

## Before you begin

- PanWrite in your agent. See the [README](../README.md#install).
- `pandoc`, and `pdflatex` or Google Chrome for the files.
- A folder for the document, with what you have: the call, notes, drafts, data, figures,
  a `.bib` file. PanWrite reads what you name.

## 1. Start

```text
/panwrite:new-paper Our grant proposal on crash recovery. Notes in notes.md, references in refs.bib.
```

PanWrite asks through your agent's question tool: choose an answer or write your own. It confirms
the call, shows you its deadline and notes, and asks what the document
must achieve, who decides about it, and how you want to work:

- **With approvals.** You approve the outline and each section's plan before text is written.
- **Fast.** You answer, the text follows at once, and you correct it.

It asks whether the content is confidential ([below](#confidential-projects)), proposes the
outline, and creates the project after your yes.

## 2. Go on

```text
/panwrite:advance
```

`advance` picks the next step from the state of the project and stops when it needs you.
You can also run any step yourself. For each section:

1. `discuss-section` asks the questions a reader of this part will have. Your answers are
   stored as numbered points in your own words.
2. `research-gap` runs where a claim needs an outside source.
3. `plan-section` orders the points. Every paragraph names the points it rests on. You approve.
4. `write-section` writes exactly that. Missing facts stay as `[... NEEDED]`.
5. `review-section` reads it as the call's reviewer. `verify-work` asks whether you accept it.

`quick` makes a small change, `polish-prose` improves the language, `plan-revision` answers a review.

## 3. Make the files

```text
/panwrite:make-document
```

The files go to `deliverables/`. PanWrite measures them and shows, for each part, the pages
used and allowed, wrong fonts and margins, open marks, and text that runs off a slide.

`audit-milestone` then reads the whole document as each of its readers. `submit-milestone`
keeps an unchangeable copy of what you send. You submit it yourself.

**Your own layout.** Put a Word or PowerPoint file with your styles into the folder and name
it in `target.yaml`: `template: ourstyle.docx`.

**A colleague's changes.** Save the returned Word file and run
`/panwrite:apply-edits review-by-anna.docx`. You decide about each change.

## Confidential projects

Say yes when `new-paper` asks, or run `/panwrite:settings`. This is what holds, and how:

| | Held by |
| --- | --- |
| PanWrite's own searches and reference checks refuse to run until you have seen their exact words | The tool, in code |
| Other searches, web pages and commands wait for your yes | The agent, by instruction |
| A model that is not on your list stops before it reads the project. Name a model id or the start of one, such as `qwen4` | The agent, by instruction |

An instruction can be missed, and a model does not always know its own name. When the text must
not reach a model or a service, use the lock your agent has:

- **PanCode**: its information flow lets files go only to the connections you name. In
  `.pancode/safety.yaml` of the project, then `pancode config trust safety` and a restart:

  ```yaml
  version: 1
  informationFlow:
    connections:
      local: { runtime: llamacpp, endpoint: http://127.0.0.1:8080/v1 }
    sources:
      - { id: document, paths: [.planning/, paper/, deliverables/, notes.md], recipients: ["connection:local"] }
  ```

- **Claude Code**: `availableModels` in the project's `.claude/settings.json` limits the models one can
  choose, and `permissions.deny` with `WebSearch` and `WebFetch` closes the web.
- **Codex**: `web_search = "disabled"` in the project's `.codex/config.toml` closes the web search.
- **Copilot CLI**: start it with `--deny-tool=url`, which wins over every allow rule.

## Where things are

| Path | What |
| --- | --- |
| `target.yaml` | The rules of the call. Yours to change |
| `paper/` | The text, one Markdown file for each section |
| `deliverables/` | The finished files and their checks |
| `.planning/` | The outline, your points, plans, reviews, sources and decisions |

Everything is plain text and works with Git. PanWrite does not commit for you.

## When something does not work

| You see | Do |
| --- | --- |
| A question is open | `/panwrite:check-todos` asks it |
| A section may not be written | `/panwrite:progress` names the reason: an open question, a plan without your approval, or a missing source |
| It asks again for a plan you approved | The plan changed after your yes, or an older version did not record which plan you saw |
| "pandoc is not installed" or the like | Install the program it names and run the step again |
| A model that wanders off | Run single steps in place of `advance`, or use a larger model |
| A project from PanWrite 1.x | It keeps working. Add a target with `panwrite-tool target <id> --use`, or go on without one |
