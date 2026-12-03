# How it learns

design-memory keeps your taste in plain Markdown notes and a bank of screens you've rated. It reads only what a build needs.

## Layers

| Layer | File | Holds |
| --- | --- | --- |
| Core | `layers/core.md` + your `taste/core.md` | What's true on every site you make |
| Site type | `layers/types/<type>.md` + your type note | Showpiece, Story, Interactive, Tool, Guide or Business |
| This site | `design-notes.md` in the project | Grill answers and an **Agreed** list in your own words |

A build loads core, one type and this site's notes, never another site's. A repo's own design rules (`CLAUDE.md`, `AGENTS.md`) count as the site layer and win.

## Feedback becomes lessons

- Vague feedback ("looks basic") gets one pinpoint question with 2-3 guesses before anything changes.
- Each lesson is saved at once, with one line in chat: `Learned: <lesson> (all sites | <type> | this site)`. You can say no or narrow it.
- Lessons carry a date and a count that rises each time a build following them is accepted.
- A lesson moves up a layer only when it shows on two or more site types, and only after asking.
- What your words mean ("basic" = flat light, no texture) goes in `words.md`, so you're asked less over time.
- Each note is capped at 60 lines. At the cap, overlapping lessons merge.

## The build loop

Grill → reference study → a sample built inside the real project (kept, never thrown away) → gates (phone and desktop screenshots, motion frame times in Chrome and WebKit, the "not basic" check, the match check) → judge → check-in. See `SKILL.md` for each step.
