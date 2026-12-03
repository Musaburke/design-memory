---
name: design-memory
description: Main design skill for building, redesigning or restyling any website or app screen, in any stack. Grills first, builds from the user's own references and remembered taste (not a house style), keeps the first sample in the build, gates motion and quality, runs a judge trained on the user's own calls, and learns from feedback. Use when a page's look is made or changed, when it looks basic, generic or AI-made, or when given a reference site, screenshot or reel. Not for one-line tweaks.
---

# design-memory

Build the site the user would have designed, on the first try, and get closer every build.
Usage and quality are joint top priorities. When two ways give the same quality, take the cheaper one.

## 0. Load only what this build needs

1. Find the config: `node scripts/lib/where.mjs` prints its path (`~/.claude/design-memory/config.json`; an old install may keep it in this folder). None yet: read `steps/setup.md` and run setup first, then carry on with the task.
   Scripts below are in this skill's folder (`${CLAUDE_PLUGIN_ROOT}` in a plugin install); run them with its full path.
2. Load, and nothing else:
   - `layers/core.md` plus the user's core taste note (`config.taste.core`).
   - The one site type for this build: `layers/types/<type>.md` plus the user's note for that type (`config.taste.types`, `<Type>` filled in). Never load another type.
   - This site's `design-notes.md` at the repo root, if it exists. Never read another site's notes.
   - `config.lessons` (technical lessons) only for the sections that match this build.
   - `config.judgeLessons`: read its "How they decide" section before offering picks; the judge no longer reads it; it learns from `config.judgeBank` (the user's labelled screens).
3. A repo's own design rules (its CLAUDE.md or AGENTS.md) are this site's layer and win over core.

Small tweaks (a typo, a colour, one line) skip this skill.

## 1. Grill

One question at a time, plain words, your recommended answer first with one line of why.
Product first: whose site it is (the user's own, a client's, or meant to look professional; the user's own sites need a stand-out moment of personality, the others may be clean and simple), who it is for, what it is for, the one thing a visitor should do or feel.
Then design: site type, level (dramatic / clean and professional / simple but never boring), reference, light or dark, motion, how much the phone matters, stack.
Skip anything the notes already answer. Roughly 6-12 questions for a new site, 0-2 for a change.
Stop when the remaining answers would not change what gets built. Write the answers to `design-notes.md`.
Also keep an **Agreed** list there: every condition the user set, quoted in their own words ("not the rope, the texture of it", "top quality, no slop"), and every amount word turned into a concrete dose ("a little purple" = violet in rims, logo and links; no background field). Add to it whenever they set a new one. The build, the match check and the judge all read it.

## 2. Stack

By type, unless the repo already has one (then keep it):
Astro + Tailwind for Showpiece, Story, Interactive, Guide and Business; add Three.js for a 3D centrepiece.
React or Next only for Tool sites that are real apps (logins, live data).

## 3. Study the reference

The user's reference wins over everything, including the no-slop defaults in core. To study one, read `steps/reference.md` first.

## 4. Sample: the first stop on the road, never a detour

Build it inside the real project with the real stack, tokens and components. An approved sample is the final hero and is never rebuilt.
- New site or new look: two takes as **one build with a switch**. Shared code; the takes differ only in tokens, layout and motion settings. The user flips between them live and can mix ("A's layout, B's colours"). Delete the losing settings.
- A change to an existing look: one take, no switch.
- Quality over ambition: if an idea can't look top quality without heavy usage, say so before building, give a cheaper idea that can look great, and let the user choose. A big idea done badly loses to a smaller one done well.
- 3D or visual centrepiece: realistic from the first sample. Prefer vetted CC0 models, textures and photos over hand-coded detail. Ask before each download and record licence, creator and URL in `design-notes.md`. Polish only what is in the first view.
- Build nothing else on an unapproved centrepiece's motif (no matching logo, footer or sidebar). If it gets cut, all of that gets cut with it.
- Gallery (`config.gallery`): reuse invisible plumbing freely (renderer setup, hold-still handling, drawer logic, reveal timing). Use a signature piece (anything a visitor would notice) only when this site's reference or grill points to it. Check `config.galleryLog` first and warn before repeating a piece another site already uses; log every use.

## 5. Check-ins

Hero, then the first full page, then the rest. Build without asking between them.
"Just build it": check in at the end only. "Show me every section": after each section (the judge still runs only at the three milestones).

## 6. Gates, before anything is shown

Run all of these yourself. Show nothing that fails one.
- **Phone and desktop:** `node scripts/screenshot.mjs <path> --full` (390 and 1440). Read both. No horizontal overflow.
- **Motion:** `node scripts/motion-check.mjs <path>` on a production build. Chrome frame times plus a WebKit run. No default linear easing; motion flows with the scroll. WebKit is not Safari: name anything only Safari could show as unchecked.
- **Not basic:** `checks/not-basic.md` against the screenshots.
- **Core musts:** reduced-motion path, pause offscreen and on a hidden tab, content visible without JS.
- **Match:** `checks/match.md` after every fix round, against the Agreed list and each fix's before/after crops.

## 7. Judge

`config.judgeMode` sets what it may do: `off`, `advise` (judge box only, change nothing), `fix` (fix, then show both verdicts; the default) or `gate` (as fix, but work rejected twice is held back with its reasons). The user changes it any time ("judge: advise"); write it to config.
At each milestone (unless the mode is `off`), follow `judge.md`: `scripts/judge-brief.mjs` writes the brief, the `design-judge` agent answers, and judge.md says what to do next. Every screen the user judged goes into the bank (`pick-examples.mjs add`), the ones it got wrong above all.

## 8. Words

Write them yourself under the user's rules: summary first, detail on click; titles of a few words; no dumps; the user's voice.
Unknown fact: `TODO(<user>): ...`. Never invent metrics, clients, quotes or results.
Load `copywriting` only for pages whose job is to sell.

## 9. Feedback and learning

Whenever the user gives feedback, read `steps/learning.md` before acting on it. Never act on vague feedback: ask one pinpoint question first.

## 10. Report each check-in

The judge box first (`judge.md`), then at most 5 lines: what is shown, gate results, anything only the user can judge (true feel, Safari), and cost:
`node scripts/usage.mjs` gives this session's tokens since the last check-in, judge included.
If one part keeps costing more than its share, say so and suggest a cut.

## Helpers

`emil-design-eng` and `apple-design` handle polish and motion feel only. They never set the style.
No other design skill runs alongside this one. If another style-setting design skill already loaded for this task, ignore its style rules; this skill and the user's taste decide the look.

## Unattended runs

Only as `steps/unattended.md` allows. Read it before any run the user isn't watching.
