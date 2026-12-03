# The judge

The judge is a small, separate reviewer. Its one job is to stop work you would reject before you see it. It doesn't know good design in general. It learns **your** taste from your own past calls.

## How it decides

Each run, `scripts/judge-brief.mjs` picks six screens from your bank: three you liked and three you rejected, the ones closest to the build. It prefers the same site type, then the nearest brightness, so a dark build is compared with dark examples. It writes one brief from `templates/judge-brief.md` with your notes on each example. A fresh `design-judge` subagent then opens every image and decides which side the build sits on.

It answers in six lines: what it opened, the closest example, the flags it sees, the verdict (accept, reject or unsure), the top fix, and what only you can judge (real motion feel, Safari).

Safeguards:
- **Void verdicts:** if it didn't open every image, the answer is thrown away and the run repeats once.
- **Unsure goes to Opus:** an unsure verdict is re-run once on a stronger model.
- **No stake in the work:** it never sees the code, the builder's reasoning or earlier verdicts.

## Modes

Set `judgeMode` in your config, or just say "judge: advise".

| Mode | What it does |
| --- | --- |
| `off` | Never runs. |
| `advise` | Shows its verdict and issues. Changes nothing. |
| `fix` (default) | Fixes the issues it agrees with, re-judges once, shows you both verdicts and a before/after page. You can undo any fix. |
| `gate` | Like `fix`, but work still rejected after the fix round isn't shown. You get the reasons instead. |

Setup suggests a mode from your day-one score (below). You can always pick another.

## Your words, not ours

`rejectNames` in your config is the list of names the judge uses for what you reject, for example "Boxy: hard rectangle buttons, cut-out boxes". Setup writes it from the reasons you tapped while rating. Someone who loves brutalist sites will never have "Boxy" on their list. `judgeRules` holds any extra lines of yours, for example "never propose a glow".

## How it gets better

- Every verdict you give at a check-in goes into your bank. The judge's misses matter most.
- `node scripts/rate.mjs` reopens the rating page any time, so you can rate more screens.
- `node scripts/judge-score.mjs` shows how often it has agreed with you. After two real sites, if agreement is under 8 in 10, it switches itself off and tells you, because it isn't earning its cost.

## Day-one test

Setup holds back 6 of your ratings (3 liked, 3 disliked). The judge guesses them in one batched run, about 25k tokens. You see the score before choosing a mode, so you know from the start whether it reads your taste.

## Evidence

Tested on one person's locked check set of 20 screens (2 Dec 2026). Locked means it was never used for tuning.

| Judge | Right |
| --- | --- |
| Written taste notes | 11/20 |
| 6-flag checklist | 14/20 (let most bad screens through) |
| "One flag rejects" | 11/20 (rejected 9 of 10 good screens) |
| **Own examples** (this judge) | **17/20**: 8 of 10 bad screens caught, 0 good screens rejected, 2 unsure |

Rules couldn't tell which kind of dark or plain the person was happy with. Their own pictures could. Personal taste beats general rules, and a person's own labelled examples are what teach it.

A second locked set of 10 (3 Dec 2026) caught 5/5 rejects. Across both sets: 27 of 30 calls the person would accept.

**Cost:** about 21k tokens per run with the lean `design-judge` agent, against 51k with a general-purpose agent (same verdict, measured 3 Dec 2026).

## Model

The model is set by test. Candidate models run on held-back screens, and the cheapest one is kept unless a stronger one clearly matches the user more often. Re-test when new models come out.
