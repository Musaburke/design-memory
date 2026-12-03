# Feedback and learning

Read this whenever the user gives feedback on the work, before acting on it (from SKILL.md step 9).

- **Never act on vague feedback** ("basic", "don't like it", "off"). Ask one pinpoint question with 2-3 concrete guesses ("too plain in colour, too still, or too empty?"), then fix only that.
- "Barely any better" means rethink the approach, not tweak it.
- Save each lesson at once and report it in one line: `Learned: <lesson> (all sites | <type> | this site)`. The user can say no or narrow the scope.
  - all sites goes to the core taste note, a type goes to that type's note, this site goes to `design-notes.md`, and a technical lesson goes to `config.lessons`.
  - Record what the user's vague words mean ("basic = no texture and flat light") in `config.words`, so you ask less next time.
- Every lesson carries a date and a confirmed count: `- <lesson> (2026-11-27, x1)`. When a build that follows it gets accepted, raise the count.
- A lesson moves up a layer only when it shows on 2+ types, and only after asking.
- When the user contradicts an old lesson, ask once: "You used to say X. Has that changed?" Never overwrite silently.
- Every note has a cap of 60 lines. At the cap, merge overlapping lessons and offer the oldest unconfirmed ones to keep or drop.
- Writing to the user's notes follows that folder's own rules (its CLAUDE.md, if any).
