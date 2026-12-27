# Writing a proposal

A proposal is read by people with little time, many others on the desk, and a form to fill in.
PanWrite starts from that form. [Getting started](GETTING_STARTED.md) explains the steps; this
page explains the target file and what is special about the calls PanWrite knows.

## The target file

`new-paper` copies the rules of the call to `target.yaml`. For each part they say how long it may
be, what it must do, what to ask you (`ask`), what funded texts do there (`works`) and what
reviewers complain about (`fails`). They name the readers with their questions, what is not judged,
and what you must attach yourself. The `notes` are for you: eligibility, deadlines, points on which
advice differs. PanWrite shows them once.

```bash
panwrite-tool target                                  # the calls it knows
panwrite-tool target erc-2027-cog                     # one call on one page
panwrite-tool target erc-2027-cog --part=b1/part-i    # one part in full
```

`panwrite-tool` stands for `node <plugin>/tools/panwrite-tool.js`. The agent runs it for you.

**Check the rules yourself.** `checked` is the day they were read, and `sources` links the official
documents. When a call changes, the document of the call is right and the target is wrong.

**Another call.** Give PanWrite the call document. It copies the nearest target, changes it to what
the document says, and shows you each limit with the place it comes from.

## ERC Consolidator Grant 2027

- **Two parts, two readers.** At Step 1 panel members read only Part B1, as generalists. Specialists
  join at Step 2 and read both parts. `audit-milestone` therefore uses two reviewers and gives the
  first one B1 alone. A term that stops the generalist is a finding.
- **Part II must not repeat Part I.** `make-document` lists sentences that stand in both.
- **One reader must be won.** A proposal is certain to be discussed only when one of its three readers
  marks it above 3.5. PanWrite therefore looks for the one idea and not for completeness.
- **The hints come from texts, not from taste.** Fifteen funded proposals, three rejection cases, the ERC
  President's explanation of the new form and talks by panel members were read for `works` and `fails`.
  No funded proposal in the form used since 2026 was public, so `examples` links older ones.
- **The interview.** `create-slides` for the interview takes the likely questions from the target and
  writes a page with your answers beside the slides.

## NSF and DOE

- **NSF SBIR/STTR Phase I** needs an invitation after the Project Pitch. The target holds the Project
  Description and the one-page summary with its three required parts.
- **DOE SBIR/STTR Phase I** begins with a short pitch in form fields. PanWrite writes one text file for
  each field and counts its characters.
- **DOE Genesis Mission Phase II** is open only to teams that passed Phase I.

## Investors

`investor-pitch` makes a deck and a one-page summary from the same points, so that both show the same
numbers. `facts` finds a number that you never supplied. Keep the project confidential when the round is
not public.

## Budgets, forms and letters

PanWrite does not write amounts, commitments of a host institution or letters of support. It lists them
under `attachments` and tells you when the text disagrees with a number you gave.
