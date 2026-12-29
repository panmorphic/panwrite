# Writing a proposal

A proposal is read by people with little time, many others on the desk, and a form to fill in.
PanWrite starts from that form. [Getting started](GETTING_STARTED.md) explains the steps; this
page explains the target file.

## The target file

`new-paper` copies the rules of the call to `target.yaml`. For each part they say how long it may
be, what it must do, what to ask you (`ask`), what funded texts do there (`works`) and what
reviewers complain about (`fails`). They name the readers with their questions, what is not judged,
and what you must attach yourself. The `notes` are for you: eligibility, deadlines, points on which
advice differs. PanWrite shows them once.

```bash
panwrite-tool target                                   # the targets it has
panwrite-tool target grant-proposal                    # one target on one page
panwrite-tool target grant-proposal --part=short/idea  # one part in full
```

`panwrite-tool` stands for `node <plugin>/skills/panwrite/scripts/panwrite-tool.js`. The agent runs it for you.

**Check the rules yourself.** `checked` is the day they were read, and `sources` links the official
documents. When a call changes, the document of the call is right and the target is wrong.

**Your call.** Give PanWrite the call document. It copies the nearest target, changes it to what the
document says, and shows you each limit with the place it comes from. The result is `target.yaml` in your
project. It stays there; to use it again, copy the file into the next project.

## Two parts, two readers

`grant-proposal` has a short part for a generalist and a full part for a specialist, as many calls do.

- **Each reader gets what the real one gets.** `audit-milestone` uses one reviewer for each reader and gives
  the first one the short part alone. A term that stops the generalist is a finding.
- **The full part must not repeat the short one.** `make-document` lists sentences that stand in both.
- **The interview.** When the target has an `interview`, `create-slides` takes the likely questions from it and
  writes a page with your answers beside the slides.

## Investors

`investor-pitch` makes a deck and a one-page summary from the same points, so that both show the same
numbers. `facts` finds a number that you never supplied. Keep the project confidential when the round is
not public.

## Budgets, forms and letters

PanWrite does not write amounts, commitments of a host institution or letters of support. It lists them
under `attachments` and tells you when the text disagrees with a number you gave.
