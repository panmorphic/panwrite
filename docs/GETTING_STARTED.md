# Getting started

This page takes one document from an empty folder to a finished file, in PanCode. Another
agent runs the same steps when you name them: "Use the panwrite skill: discuss-section background".

## Before you begin

- PanCode 0.9.16 or later with both packages: `pancode hub install plugin:panwrite` and
  `pancode hub install extension:panwrite`. The first is the method, the second the desk
  that keeps approvals and records.
- `pandoc`, and `pdflatex` or Google Chrome. See the [README](../README.md#install).
- A folder for the document, with what you have: the call, notes, drafts, data, figures,
  a `.bib` file. PanWrite reads what you name.

## 1. Start

```text
/panwrite:new-paper Our grant proposal on crash recovery. Notes in notes.md, references in refs.bib.
```

PanWrite confirms the call, shows you its deadline and notes, and asks what the document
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

## The desk

`/ext:panwrite:desk` shows the sections, their state, the open questions and the files.
`Ctrl+G` then `F` fills in the next step, `A` advances, `C` answers an open question,
`V` checks the records, `H` shows the help.

## Confidential projects

Say yes when `new-paper` asks, or run `/panwrite:settings`. From then on:

- Only the models you list may read the project. Name a model id or the start of one, such
  as `qwen4` or `mini/`. On any other model PanWrite refuses the turn.
- Every search, web page and network command waits until you have seen its exact words.
- Workers must run on a listed model.

Two limits. PanCode shows the desk no calls of other extensions' tools, so leave out any that
search or upload while you work on a confidential project. And a command is judged by its text;
a program that sends something without saying so is not seen.

The desk holds this for its own turns and tools. PanCode itself also sends text to a model
when it compacts a session, writes memory or suggests a prompt. Close that way too with
PanCode's information flow, in `.pancode/safety.yaml` of the project:

```yaml
version: 1
informationFlow:
  connections:
    local: { runtime: llamacpp, endpoint: http://127.0.0.1:8080/v1 }
  sources:
    - id: document
      paths: [.planning/, paper/, deliverables/, notes.md]
      tools: [extension_panwrite__status, extension_panwrite__read_record, extension_panwrite__readiness]
      recipients: ["connection:local"]
```

Approve it with `pancode config trust safety` and restart. PanCode's guide "Information flow"
explains the fields. In another agent the skill follows the same rule, but nothing enforces it.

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
| "waits on a gate" | `/panwrite:check-todos` asks you the open question |
| A section may not be written | `/panwrite:progress` names the reason: an open question, a plan without your approval, or a missing source |
| "pandoc is not installed" or the like | Install the program it names and run the step again |
| A model that wanders off | Run single steps in place of `advance`, or use a larger model |
| A project from PanWrite 1.x | It keeps working. Add a target with `panwrite-tool target <id> --use`, or go on without one |
