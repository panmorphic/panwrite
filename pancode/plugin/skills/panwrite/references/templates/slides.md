# Slides in Markdown

A level-one or level-two heading starts a slide and is its title. A list is the usual body. `::: notes` holds what the speaker says.

```markdown
## Logging loses half its time waiting for the flush

- 48 of 97 µs per commit are flush time
- Group commit only moves the wait

::: notes
Show the bar first, then the number. Thirty seconds.
:::

## Two racks, same result

:::: columns
::: {.column width="55%"}
![](figures/racks.png)
:::
::: {.column width="45%"}
- Median 31 µs on both
- Not measured: more than two racks
:::
::::
```

- About one slide for each minute of talk, without the questions. Fewer than 40 words on a slide, one figure or one short list.
- Order for a talk about finished work: the problem in one picture, why it is open, the claim in one sentence the audience can repeat, how it works, the choice a skeptic would question, the main result, the condition that matters, what it does not show, the claim again. After that, backup slides for the questions the work invites.
- A pitch or another fixed order comes from the target.
- Speaker notes follow the same rule about facts as the slides.
