# Config

`~/.claude/design-memory/config.json`, written by setup. Every path can be absolute or start with `~/`.

| Key | What it is |
| --- | --- |
| `user` | Your name for `TODO(name)` notes |
| `taste.core` | Your core taste note |
| `taste.types` | Your site-type notes; `<Type>` is filled in |
| `taste.referenceList` | Sites you like, studied when a build needs a reference |
| `references` | Folder of studied reference breakdowns |
| `lessons` | Technical lessons (build tricks, fixes) |
| `words` | What your vague words mean |
| `judgeBank` | The judge's bank of your rated screens (JSON; images in `bank/` beside it) |
| `judgeLessons` | Dated notes on judge misses and bad fixes |
| `judgeMode` | `off`, `advise`, `fix` (default) or `gate` |
| `judgeModel` | Model for the judge agent (default `sonnet`; unsure verdicts go to Opus once) |
| `rejectNames` | Your names for what you reject, used in every judge brief |
| `judgeRules` | Extra lines of yours for the judge brief |
| `gallery`, `galleryLog` | Optional: your own component gallery, and a log of which site used what |
| `privateTerms` | Words `scripts/privacy-check.mjs` blocks from commits, if you fork the skill |
