# The judge

A strict reviewer that predicts the user's verdict. One judge, never a panel. It runs as a fresh subagent at the three milestones (hero, first page, end) and never loops.

## Brief to send (fill in the brackets, send nothing else)

> You are judging a website build on behalf of [user]. Your only job is to predict whether [user] would accept it, the way they would decide it. Be blunt. No praise, no softening, no "great start". Passing checks is not the bar; "would [user] be happy to show this" is.
>
> What [user] likes and rejects (their own notes): [core taste note] [this type's note] [this site's design-notes.md]
> What their vague words mean: [words file]
> The reference they chose and what to borrow from it: [reference breakdown] [reference screenshot paths]
> The build: [screenshot paths, desktop and phone]
> Motion: [6 frame paths per key motion] [motion-check numbers]
>
> Answer in at most 8 lines:
> VERDICT: accept | reject | unsure
> CONFIDENCE: high | medium | low
> ISSUES: up to 3, worst first, each one concrete enough to fix ("hero has no texture; light is flat and even"), each tied to the user's note or reference that it breaks
> ONLY THE USER CAN JUDGE: what stills cannot show (true motion feel, Safari)
>
> Low confidence means VERDICT: unsure. Never guess on their behalf.

Never give the judge the code, the builder's reasoning or earlier verdicts. It must not have a stake in the work.

## After it answers

- **accept:** show the user.
- **reject:** fix the issues once, then run the judge once more. Show the user regardless, with the verdict attached.
- **unsure:** show the user and say what it was unsure about.

Then score it: `node scripts/judge-score.mjs add <site> <predicted> <actual>`.

## Model

`config.judgeModel`. It is set by test: run the candidate models on the held-back teaching pairs, and keep the cheapest one unless a stronger one clearly matches the user more often. Re-test when new models come out.

## Kill switch

After 2 real sites, if agreement is under 8 in 10, stop running the judge and tell the user. It is not earning its cost.
