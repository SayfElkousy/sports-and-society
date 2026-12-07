# User writing still required

Everything a visitor reads about an exhibit comes from `src/content/exhibits.ts`. Run `npm run writing` for this list at
any time. Nothing below has been filled in for you, and the published site shows no placeholder for any of it: a blank
step shows only its heading while the city carries it. While drafting (`npm run dev`, or `?drafts` at the end of the
address) blank steps show their labels.

## Summary
- **02 · Kroc Gym — The UFC Monopoly:** your "UFC Pay" section is in, lightly edited, across The fight, The second
  cage, Fighter labor and Market power. Still to write:
  - Oligarchy `[USER EXPLANATION]` (the last step: the office above the fighters; it shows only its heading until written)
  - Sources `[USER SOURCES]`: the study behind the 18.6% and the league percentages, the 2025 lawsuit (the ~90%
    figure), and the $4 billion to $12 billion valuation.
- **01 · Soccer Stadium — The Gulf States Buying Sports:** revisions, if any; any missing citations (3 links supplied).
  "The club" (the first step) has no text: it shows the trophy wall and the supporters.
- **03 · Football Stadium — The NFL Owners:** a source list (none supplied yet); revisions, if any. "The field" has no
  text: it shows the stadium.
- **04 · The Clubhouse — Golf Romance:** additional sources (1 link supplied); revisions, if any. "Golf and power" has
  no text: it shows the deal table inside the club.
- **05 · Sports Media District — The Sports Megaphone** (first titled "Stephen A. Smith: A Political Podcaster?"):
  written by Claude at your request, with 17 news sources and 6 scholarly works. Read it, check the facts against the sources, and revise anything you would
  say differently.
- **Landmarks:** nothing required. They are city, not exhibits.
- **Optional:** artwork notes (`src/content/artworks.ts`; a plaque opens only once you write one),
  the guide, statement and about pages, and the bibliography. Each stays hidden until written.

## Numbers painted in the city
The trophy wall, financial room, Clubhouse calendar and one street mural show numbers copied from your essays.
They live in `FIGURES` in the same file. If you revise a number in an essay, change it there too
(a test fails if an essay and a painted number stop matching).

## Full list
```
CONTENT STILL NEEDED  (edit src/content/exhibits.ts)

Soccer Stadium — The Gulf States Buying Sports
  - written: 3 steps (revisions, if any)
  - sources: 3 supplied, as links only (title, author, publisher, date and note are optional); add any missing citations

Kroc Gym — The UFC Monopoly
  - written: 4 steps (revisions, if any)
  - step “Oligarchy” [USER EXPLANATION]
  - sources: none yet [USER SOURCES]

Football Stadium — The NFL Owners
  - written: 4 steps (revisions, if any)
  - sources: none yet [USER SOURCES]
  - grass / turf comparison (14 of 14 cells, optional; blank cells are not shown)

The Clubhouse — Golf Romance: The Trump Family and the Saudi Royals
  - written: 3 steps (revisions, if any)
  - sources: 1 supplied, as links only (title, author, publisher, date and note are optional); add any missing citations

Sports Media District — The Sports Megaphone
  - written: 6 steps (revisions, if any)
  - sources: 23 supplied; add any missing citations

Artworks (src/content/artworks.ts, optional; blank ones show only the artwork’s name)
  - Claiborne Court: explanation, source
  - The Podium: explanation, source
  - Pacquiao Street: explanation, source
  - Biles Way: explanation, source
  - Kroc Gym: explanation, source
  - Iverson Lane: explanation, source
  - The Long Three: explanation, source
  - Suni Square: explanation, source
  - Wall of Names: explanation, source
  - The Athlete / The Asset: explanation, source
  - The Crowd: explanation, source
  - Athlete / Activist: explanation, source

Pages (optional; blank pages are hidden from the published site)
  - guide
  - statement
  - about
  - bibliography

```
