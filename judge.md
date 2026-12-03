# The judge

An examples judge. Its one job is to stop work the user would reject from reaching them, judged for what the screen is for. It learns their taste from their own past calls: each run it sees 3 screens they liked and 3 they rejected that look most like the build, with their notes, and decides which side the build sits on. One judge, never a panel. It runs as a fresh `design-judge` subagent (this skill's `agents/design-judge.md`, shipped with the plugin; an older install has it in `~/.claude/agents/`; Read tool only; send just the brief file's path) at the three milestones (hero, first page, end) and never loops. Skipping a milestone run to save usage is the user's call, not yours: ask first.

Why examples, how it was tested and what each run costs: `docs/judge.md`.

## Write the brief

Run `node scripts/judge-brief.mjs <site type> <build.txt> --notes <notes.txt>`. It picks the 6 examples itself (`pick-examples.mjs`: same site type first, then nearest brightness, from `config.judgeBank`) and fills `templates/judge-brief.md`, so the words never drift.
- `build.txt`: one line per screen, `path | whose site and what type, what the screen is for, where it sits (top, partway down a long page)`. Key screens only, at most 6, desktop and phone, so the total stays at 12 images. The first is the key screen for picking examples.
- `notes.txt`: the "Agreed" list and chosen look from `design-notes.md`, at most 10 lines. Leave it out if there are no notes.
- Reject names and extra rules come from `config.rejectNames` and `config.judgeRules`: each user's own words.
Send the agent only the printed path.

After every check-in, add each screen the user gave a verdict on: `node scripts/pick-examples.mjs add <id> <type> <accept|reject> <screenshot> "<what it is>" "<their note, their words>"`. The bank grows with every round.

Screenshots must be sharp and taken at rest (not mid-scroll or mid-fade). The judge sees only stills, and a soft or cropped capture of good work reads as bad work.

Keep the image count low: at most 12 in total (the 6 examples, build and motion frames together). Pick the key screens, not every scroll step. Send each at about 800px wide (1x JPEG; viewport shots, not full-page strips): `sips --resampleWidth 800 <file>` after `scripts/screenshot.mjs`. Phone shots stay at 390.

**Void verdicts.** If the OPENED line is missing, or lists fewer images than were sent, the verdict is void. Do not show it, log it or act on it. Re-run once with the same images (this uses the milestone's second run); if it still skips, show the user `Judge · [milestone] · void (opened X of Y)`.

**Unsure goes to Opus.** If the verdict is unsure, run the same brief once more on Opus (same `design-judge` agent with the model set to opus, same examples, same images) and use its verdict. If Opus is also unsure, show the user the screen as unsure with both answers. Only unsure runs get this, about 1 in 10, so it adds little cost.

Never give the judge the code, the builder's reasoning or earlier verdicts. It must not have a stake in the work.

## After it answers

1. **Fix** the issues you agree with (all of them on reject). Before each one, save a crop of that spot; after, save the same crop again.
2. **Match check** each fix and each user request from this round (`checks/match.md`). Show nothing that fails it.
3. **Before/after page:** one local HTML page with the crop pairs side by side, one row per call. Open it for the user.
4. **Show the user the judge box** (below), then the check-in report.
5. **Log** the verdict (`node scripts/judge-score.mjs add <site> <predicted> <actual>`), and log each call once the user answers (`node scripts/judge-score.mjs call <site> <agree|disagree> <good|bad|none>`: was the call right, and was your fix good). Then add every screen the user gave a verdict on to the bank (`node scripts/pick-examples.mjs add ...`, their note in their words). A screen the judge got wrong is the most important one to add: that is how it learns. A bad fix becomes a line in `config.judgeLessons`, dated. One `Learned:` line in chat.

On reject, after fixing, run the judge once more. Show the user regardless, with both verdicts.

## The judge box

Its own block, apart from your words, so the user sees what the judge thinks and knows what to reply:

> **Judge · [milestone] · [verdict]**
> **Closest to:** [the past screen of yours it most resembles, and why]
> **Saw:** [one line: the main flag it noticed, or none]
> 1. [issue in plain words] → [fixed / not fixed, why]
> 2. ...
> **Only you can judge:** [motion feel, Safari]
> **Before/after:** [path]
> **Reply with:** "all good", "undo 2", "2 your way: ...", or your own call.

If the judge did not run at a milestone, the box still appears with one line: `Judge · [milestone] · not run ([reason])`.

## Modes

`config.judgeMode`: `off` skips the run (the box says `not run (off)`); `advise` shows the box and changes nothing (skip "After it answers" steps 1-3); `fix` is the full flow below; `gate` is `fix`, but work still rejected after the fix round is not shown: report the reasons and the top fix instead.

## Model

`config.judgeModel`. Chosen by test (`docs/judge.md`); re-test when new models come out.

## Kill switch

After 2 real sites, if agreement is under 8 in 10 (verdicts and calls together), stop running the judge and tell the user.
