# Poster page

One HTML file with the page size in `@page`. `panwrite-tool print <file>` makes the PDF and a picture of it. A venue's own PowerPoint or LaTeX template wins over this page.

- Ask for size and orientation (48 × 36 in is common in the US, A0 portrait in Europe), the venue's branding, the one claim, and the exact line of authors, affiliations and funding.
- It is read from three metres (title and claim) and from one metre (panels). 400 to 800 words in all. What does not fit belongs in the paper.
- Title 90 to 110 pt, claim 54 to 60, panel titles 40 to 48, text 26 to 32, captions 20 to 24. One dark ink, one light ground, one accent.
- The strongest result is the largest thing after the title. Under each figure: one line that reads it, and its file.
- For portrait, change `@page` and `body` to the size, use `repeat(2, 1fr)` in `main`, and drop `span-2`.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>[Poster title]</title>
<style>
  @page { size: 48in 36in; margin: 0; }
  :root {
    --ink: #1b1f24; --ground: #fbfaf7; --accent: #1f4e79; --highlight: #c8553d; --muted: #5a6270;
    --margin: 1in; --gutter: 0.75in;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: var(--ground); color: var(--ink); }
  body { width: 48in; height: 36in; padding: var(--margin); font: 28pt/1.35 "Source Sans 3", "Helvetica Neue", Arial, sans-serif;
         display: grid; grid-template-rows: auto auto 1fr auto; gap: var(--gutter); }
  header h1 { font-size: 100pt; line-height: 1.05; margin: 0 0 0.2in; }
  header .byline { font-size: 34pt; color: var(--muted); }
  .claim { background: var(--accent); color: var(--ground); font-size: 56pt; font-weight: 600; padding: 0.4in 0.6in; }
  main { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--gutter); align-items: start; }
  section h2 { font-size: 44pt; color: var(--accent); border-bottom: 4pt solid var(--accent); margin: 0 0 0.25in; }
  section + section { margin-top: var(--gutter); }
  .span-2 { grid-column: span 2; }
  figure { margin: 0.2in 0; }
  figure img, figure svg { width: 100%; height: auto; }
  figcaption, .source { font-size: 22pt; color: var(--muted); }
  footer { font-size: 22pt; color: var(--muted); display: flex; justify-content: space-between; gap: var(--gutter); }
  .placeholder { outline: 4pt dashed var(--highlight); padding: 0.3in; color: var(--highlight); }
</style>
</head>
<body>
  <header>
    <h1>[Title: the claim, not the topic]</h1>
    <div class="byline">[AUTHORS NEEDED] · [AFFILIATIONS NEEDED] · [contact or repository link]</div>
  </header>

  <div class="claim">[Headline claim in one sentence, that a visitor can repeat]</div>

  <main>
    <div class="column">
      <section>
        <h2>Why this matters</h2>
        <ul>
          <li>[Problem, in the audience's terms]</li>
          <li>[What breaks today, with the number that shows it and its source]</li>
        </ul>
      </section>
      <section>
        <h2>What we did</h2>
        <p>[Approach in one sentence]</p>
        <figure>
          [Inline SVG drawn from the named files, or a .placeholder box that names the files needed]
          <figcaption>[What the diagram shows] <span class="source">Source: [paths]</span></figcaption>
        </figure>
      </section>
    </div>

    <div class="column span-2">
      <section>
        <h2>What we found</h2>
        <figure>
          <img src="[figure path inside the project]" alt="[accessible description]">
          <figcaption>[One-line reading of the primary figure, with the measured value] <span class="source">Source: [path or record]</span></figcaption>
        </figure>
        <ul>
          <li>[Second result, with its condition]</li>
          <li>[What the result does not show]</li>
        </ul>
      </section>
      <section>
        <h2>What it means</h2>
        <ul>
          <li>[Consequence for the audience]</li>
          <li>[Stated limitation]</li>
        </ul>
      </section>
    </div>
  </main>

  <footer>
    <div>[References with a source record]</div>
    <div>[FUNDING NEEDED] · [artifact or data links]</div>
  </footer>
</body>
</html>
```
