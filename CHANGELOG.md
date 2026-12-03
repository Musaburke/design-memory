# Changelog

## 0.2.0 (3 Dec 2026)

- Setup page redesign: fits one screen, keyboard first (L, D, S, B), Back keeps every rating, counters and a short nudge whenever a rating can't move the %, an end card, and a move straight back to unrated screens when more are needed.
- Live glass background that reacts to each rating (holds still with reduced motion; a flat fallback without WebGL).
- Add your own sites by bare domain; private, local and login addresses are refused.
- The last step warns clearly that "Yes" edits `~/.claude/CLAUDE.md` and shows how to undo it.
- The judge no longer rejects work for `TODO(...)` notes: they are honest gaps, not leftovers.
- `setup.mjs --watch` reloads the page on save, for anyone working on it.

## 0.1.0 (3 Dec 2026)

- Claude Code plugin: one-line install, judge agent included.
- Taste setup: a local rating page (about 3 minutes, no tokens while rating), a words-only pass that names your taste, and a day-one judge test on 6 held-back screens.
- Judge modes: off, advise, fix, gate. Your own reject names in config.
- Asks once to lead design work when other style-setting skills are installed.
- Config and data in `~/.claude/design-memory/`. Playwright installs on first use; ffmpeg optional.
- Leaner runtime: shorter description, rarely used steps load on demand, judge brief filled by a script.
