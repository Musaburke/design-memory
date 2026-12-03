# Scripts

All in `scripts/`. Run them with Node 22+.

| Script | Does |
| --- | --- |
| `setup.mjs` | The taste setup page (`--more` to rate more, `--type <Type>` for one site type) |
| `rate.mjs` | Same as `setup.mjs --more` |
| `screenshot.mjs <path or url>` | Desktop 1440 and phone 390 screenshots (`--full`, `--size WxH`, `--scroll`, `--click`) |
| `motion-check.mjs <path>` | Scroll smoothness in Chrome plus a WebKit run; `--frames 6` saves stills for the judge |
| `judge-brief.mjs <type> <build.txt>` | Writes the judge brief from the template, with your 6 nearest examples |
| `pick-examples.mjs` | Picks examples from your bank; `add` puts a rated screen in it |
| `judge-score.mjs` | How often the judge agrees with you; `add` and `call` log verdicts |
| `usage.mjs` | Tokens used in this session since the last check-in, judge included |
| `extract-feedback.mjs` | Pulls design feedback out of your Claude Code chat logs (one-off bootstrap) |
| `privacy-check.mjs` | Fails if tracked files hold home paths or your private terms |
| `nothing-lost.mjs` | Release check: no instruction from the baseline skill went missing |
