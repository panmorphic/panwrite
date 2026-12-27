<div align="center">

<img src="https://raw.githubusercontent.com/panmorphic/panwrite/main/assets/panwrite-banner.jpg" alt="PanWrite Banner" width="600">

# PanWrite

**Write the document that decides.**

Grant proposals, papers, pitch decks, business plans, talks and posters.

</div>

PanWrite turns your coding agent into a writing partner that asks. You supply what
the document says. The agent interviews you, orders your points, writes them down,
reads the result as your reader will, and makes the finished PDF, Word, PowerPoint
or LaTeX file with every page limit checked.

- **It says what you said.** Your points are kept in your own words. The plan names
  the points each paragraph rests on, and a check lists every number, name and
  quotation that appears in nothing you supplied. What is missing stays visible as
  `[... NEEDED]`.
- **It knows the call.** Page limits, fonts, margins, parts, review questions and
  deadlines come from a target file you can read and change, with links to the
  official documents.
- **It reads like your reader.** An ERC generalist gets only Part B1. A pitch gets an
  investor with three minutes. Each answers the questions the real reader is asked.
- **It checks references.** Does the cited work exist as written, and was it retracted?
- **It keeps secrets.** In a confidential project only the models you list may read
  the text, and nothing is searched until you have seen the exact words.

It works best in [PanCode](https://github.com/panmorphic/pancode), where a writing desk
holds the approvals, records and write limits in code. Claude Code, Codex, Copilot CLI
and OpenCode run the same procedures as one skill.

## Install

**PanCode** 0.9.16 or later. Install both packages:

```bash
pancode hub install plugin:panwrite
pancode hub install extension:panwrite
```

**Claude Code, Codex, Copilot CLI:**

```bash
claude plugin marketplace add panmorphic/panwrite && claude plugin install panwrite@panwrite
codex plugin marketplace add panmorphic/panwrite && codex plugin add panwrite@panwrite
copilot plugin marketplace add panmorphic/panwrite && copilot plugin install panwrite@panwrite
```

**OpenCode:** clone this repository and add its skills folder to `opencode.json`:
`"skills": ["~/panwrite/pancode/plugin/skills"]`.

**The programs that make files.** PanWrite tells you what is missing when you need it.

| For | Install |
| --- | --- |
| Every file | `pandoc` |
| PDF | `pdflatex` (TeX Live) or Google Chrome |
| Checking a PDF | `poppler-utils` |
| PDF of slides | `libreoffice-impress` |
| Searching and checking references | `pip install pancite` ([PanCite](docs/PANCITE.md)) |

## Start

```bash
cd my-proposal        # a folder with your notes, drafts, the call document
pancode
```

```text
/panwrite:new-paper My ERC Consolidator proposal. My notes are in notes.md.
/panwrite:advance
```

`new-paper` interviews you, picks the rules of the call and proposes the outline.
`advance` runs one step after another and stops whenever something is yours to decide.
Stop at any time; the project lives in the folder, and the next session goes on from there.

In the other agents, name the step in words: "Use the panwrite skill: new-paper".

| Step | What happens |
| --- | --- |
| `discuss-section` | Interviews you about one section and keeps your answers |
| `research-gap` | Finds and checks the sources a section needs |
| `plan-section` | Orders your points into a plan you approve |
| `write-section` | Writes from the approved plan, and adds nothing |
| `review-section` | Reads the section as its reader, by the call's own questions |
| `make-document` | Makes the files and measures them against the rules |
| `audit-milestone` | Reads the whole document as each of its readers |
| `apply-edits` | Takes in a colleague's Word file with its changes and comments |
| `create-slides`, `create-poster` | A talk or a poster from the finished document |

`/panwrite:help` lists all 35. [Getting started](docs/GETTING_STARTED.md) walks through a project.

## What it knows

| Target | For |
| --- | --- |
| `erc-2027-cog` | ERC Consolidator Grant 2027. Parts B1 and B2, both readers, the interview, and what funded proposals do |
| `nsf-sbir-sttr-phase-1` | NSF SBIR/STTR Phase I |
| `doe-sbir-sttr-phase-1` | DOE SBIR/STTR Phase I pitch |
| `doe-genesis-phase-2` | DOE Genesis Mission Phase II |
| `investor-pitch` | Pitch deck with a one-page summary |
| `business-plan` | Business plan |
| `research-paper` | Conference or journal paper, also in the venue's LaTeX class |

For another call, PanWrite copies the nearest target and changes it with you to what the
call document says. See [writing a proposal](docs/PROPOSAL_WORKFLOW.md).

## What it will not do

- Decide for you. The outline, each plan and the finished text wait for your yes.
- Fill a gap with something plausible.
- Submit, publish, commit or send anything.

## Learn more

- [Getting started](docs/GETTING_STARTED.md) and [writing a proposal](docs/PROPOSAL_WORKFLOW.md)
- [References and PanCite](docs/PANCITE.md)
- [How the desk works](hosts/pancode/README.md)
- [Building and releasing](docs/BUILD_AND_RELEASE.md), [contributing](CONTRIBUTING.md), [changelog](CHANGELOG.md)

## Moving from PanStudio

The GitHub organization PanStudio is now panmorphic; you need these steps if
you installed PanWrite from `PanStudio/panwrite`, or with npm as
`@panstudio/panwrite` or `wtf-p`.

**Claude Code, Codex and Copilot CLI.** Remove the plugin and the old
marketplace first. Both marketplaces are named `panwrite`, so adding the new
one fails while the old one is registered:

```bash
claude plugin uninstall panwrite@panwrite && claude plugin marketplace remove panwrite && claude plugin marketplace add panmorphic/panwrite && claude plugin install panwrite@panwrite
codex plugin remove panwrite@panwrite && codex plugin marketplace remove panwrite && codex plugin marketplace add panmorphic/panwrite && codex plugin add panwrite@panwrite
copilot plugin uninstall panwrite@panwrite && copilot plugin marketplace remove panwrite && copilot plugin marketplace add panmorphic/panwrite && copilot plugin install panwrite@panwrite
```

**npm installs.** The npm installer's own `uninstall` command removes the files
it put into an agent. Run it for each agent you installed to (`claude` below is
an example), then install from the marketplace as shown under
[Install](#install):

```bash
npx @panstudio/panwrite@1.0.0 uninstall claude --yes
npx wtf-p@0.9.1 uninstall claude --yes
```

If you installed either package globally, also run
`npm uninstall -g @panstudio/panwrite wtf-p`.

## Citing

To cite PanWrite in your work, use GitHub's **Cite this repository** button on [the repository page](https://github.com/panmorphic/panwrite). It gives APA and BibTeX entries from the repository's `CITATION.cff`.

<div align="center">

**No more excuses. Ship the paper.**

</div>

Part of Panmorphic. Questions: contact@pancode.dev

## License

PanWrite is source-available under the [Panmorphic License 1.0](LICENSE), the Apache License 2.0 with additional conditions.
It is free for individuals, for organizations with fewer than 100 people and less than 1,000,000 US dollars in yearly revenue,
and for noncommercial research and teaching. Other use needs a separate license, and nobody may sell it.
