# The judge

An examples judge. Its one job is to stop work the user would reject from reaching them, judged for what the screen is for. It learns their taste from their own past calls: each run it sees 3 screens they liked and 3 they rejected that look most like the build, with their notes, and decides which side the build sits on. One judge, never a panel. It runs as a fresh `design-judge` subagent (`~/.claude/agents/design-judge.md`: Read tool only; send just the brief file's path) at the three milestones (hero, first page, end) and never loops. Skipping a milestone run to save usage is the user's call, not yours: ask first.

Why examples (2 Dec 2026, locked check set of 20): the taste-notes brief got 11/20 right, the 6-flag checklist 14/20 (it let most bad screens through), and "one flag rejects" 11/20 (it rejected 9 of 10 good screens). The examples judge got 17/20: 8 of 10 bad screens caught, 0 good screens rejected, 2 unsure. Rules could not tell which kind of dark or plain the user is happy with; their own pictures can. Research agrees: personal taste beats general rules, and a person's own labelled examples are what teaches it. Each run costs about 21k tokens with the `design-judge` agent (51k with a general-purpose one; measured 3 Dec 2026 on Jarvis home, same verdict).

## Pick the examples

`node scripts/pick-examples.mjs <site type> <the key screenshot>` prints 6 examples from `config.judgeBank` (same site type first, then nearest brightness). Use the build's main screen. After every check-in, add each screen the user gave a verdict on: `node scripts/pick-examples.mjs add <id> <type> <accept|reject> <screenshot> "<what it is>" "<their note, their words>"`. The bank grows with every round.

## Brief to send (fill in the brackets, send nothing else)

> You judge web screens for one person, the user. Your job: predict whether they would accept or reject a new screen, so work they would reject never reaches them. Their taste is personal, not general good design, so learn it from their own past calls below. Be blunt, no praise.
>
> Their past calls on similar screens (open each image):
> [the 6 examples from pick-examples.mjs, pasted as printed]
>
> Names for what they reject (use these to say what you see):
> 1 Plain: one flat colour behind everything, flat cards, nothing lit, textured or moving.
> 2 Empty: a big unplanned blank area, or small text on a big blank or dark field.
> 3 Underlined links: rows of underlined links, an unstyled footer, the default browser look.
> 4 Boxy: hard rectangle or thin outlined buttons, cut-out boxes, a basic search bar.
> 5 Cluttered: content thrown on without grouping, a packed header or sidebar, promo strips.
> 6 Cheap colour: loud toy colours, clashing colour families, murky tones, cartoon or fake visuals.
>
> This site's own notes (they win; never flag what they chose): [the "Agreed" list and chosen look from design-notes.md, at most 10 lines; "none" if no notes]
> The build: [numbered screenshot paths, desktop and phone; for each, one line: whose site and what type, what the screen is for, and where it sits (top, partway down a long page). Key screens only, at most 6 so the total stays at 12 images]
>
> Open every image listed (examples and build) with the Read tool, one call per path. Not one may be skipped. Open nothing else.
>
> How to decide: compare the build with the examples. Which ones does it most resemble in the things their notes care about? If it shares what made them reject an example, reject. If it is closer to the liked ones, accept, even with a small flaw they accepted in a liked example. Say unsure only if it truly sits between. Judge the screen for what it is for. Also reject a visible draft leftover (a TODO, placeholder text, a dev switch), a broken layout, or motion whose in-between frames look odd.
> Never propose a glow field or colour wash; colour goes in small accents.
>
> Answer in at most 6 lines:
> OPENED: every image you opened, and how many were listed ("1-10 of 10")
> CLOSEST: the example(s) the build most resembles, and why, 12 words max
> FLAGS: flags you clearly see as "number name: where", or none
> VERDICT: accept | reject | unsure
> TOP FIX: the one change that would most help, or none
> ONLY THE USER CAN JUDGE: what stills cannot show (true motion feel, Safari)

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

## Model

`config.judgeModel`. It is set by test: run the candidate models on the held-back teaching pairs, and keep the cheapest one unless a stronger one clearly matches the user more often. Re-test when new models come out.

## Kill switch

After 2 real sites, if agreement is under 8 in 10 (verdicts and calls together), stop running the judge and tell the user. It is not earning its cost.
