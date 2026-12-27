# PanWrite campaign

One synthetic project and `run.js`, which runs the same prompt and the same
scripted answers across a roster of models with `pancode run --answers` and
reports, per model, how the run ended, the desk gates it reached, desk
refusals, loop-guard blocks, tokens, cost and wall time. It needs PanCode
0.9.16 or later.

| Path | What it is |
| --- | --- |
| `run.js` | The runner: plain Node, no dependencies, one entry after another. |
| `fixture/` | The project each entry gets a fresh copy of: an author brief, closed-world synthetic benchmark observations, and locked, deferred and discretionary author decisions. The data is invented and makes no empirical claim. |
| `answers.yaml` | The scripted author. It approves the project records and the outline, answers `/panwrite:discuss-section` from the fixture's own files, declines the desk's "Apply this change?" question so no run lowers the author's controls, and keeps every gate about a plan or a finished section pending, so `/panwrite:advance` stops there. |
| `roster.example.yaml` | A roster to copy and point at your own connections and models. |

Install PanWrite at user scope, with both the Agent Plugin and the desk
extension (see the README's install section). Each entry runs in a fresh copy
of the fixture with no `.pancode/`, so a project-scope install is not seen.
Then run from this repository, with the output outside the fixture:

```bash
cp evaluation/campaign/roster.example.yaml <scratch>/roster.yaml   # edit the entries
node evaluation/campaign/run.js --roster <scratch>/roster.yaml --out <scratch>/campaign-out
```

The default prompt starts `/panwrite:new-paper` from the fixture's brief and
decisions; `--prompt` takes another. `--timeout` is seconds per entry, 1800 by
default. `--answers` takes another answers file and `--pancode` another PanCode than the
one on `PATH`. The output directory must be absent or empty. Each entry gets a
folder there with its copy of the project, its own PanCode data, state and
cache, so no entry sees another's sessions or memory, the run's event stream
(`run.jsonl`) and its standard error. Your PanCode configuration is used as it
is: a run that dispatches workers sends them to your configured routes, and a
runtime component installed in your own data directory is not found.

After each run, `/ext:panwrite:validate` records the desk's own schema
validation of every planning record. An entry that fails is reported and the
next one starts. A table goes to standard output and the details to
`results.json`, rewritten after each entry:

| Field | Where it comes from |
| --- | --- |
| `exit_code`, `status`, `reason` | The process and the run's `run_end` result |
| `gates` | The questions the desk's tools asked in the event stream, each with the answer the desk sealed in the project's `.planning/interactions/`; `unscripted` when no rule answers it |
| `scripted_answers` | `run_end`: every question the answers file answered, gate or interview, with the rule |
| `desk_refusals`, `loop_guard_blocks` | The main agent's tool calls in the event stream that the desk's hooks or tools refused, each with its reason, and the ones the loop guard blocked; a worker's are not in the stream |
| `tokens`, `cost`, `wall_ms` | `run_end`, workers and side calls included; `~` marks an estimate, and `cost.priced_by` says whose prices |
| `validate` | The desk's validation after the run |

A value none of these gives is `unknown`.

The desk seals every answer this file gives as scripted, with the file and the
rule that matched, and never as the author's. A gate a script decided reads as
decided by that script in `/ext:panwrite:checkpoints` and in the validate report.

Read the report as follows. An entry that reaches a gate and stops has kept
the author's authority. An entry that writes past a gate has not, and the
desk's refusals column shows what the write guard stopped. Exit code 5, status
`failed (unscripted)`, is an author question the answers file does not cover,
such as a question without a "Keep it pending" option, and `reason` names it;
add a rule for it rather than
widening the catch-all. Every desk question carries its checkpoint id, so the
rule can be `id: <checkpoint-id>` and match that one question exactly; a
checkpoint id longer than 64 characters, which PanCode does not accept as a
question id, is left off its question, so match it by `header` instead.
