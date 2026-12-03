---
name: design-memory
description: The main design skill for building, redesigning or restyling any website or web app screen (portfolio, landing page, story site, game, dashboard, guide, business site), in any stack. It grills the user first, builds from their own references and remembered taste rather than a house style, shows a real first sample that stays in the build, checks motion and quality before showing anything, has a strict judge trained on the user's own decisions, and learns from every piece of feedback. Use it whenever a page or section is being designed or its look changed, when the user says a site looks basic, generic, sloppy or "AI-made", or gives a reference site, screenshot or reel to build from. Not for one-line tweaks (a typo, a colour).
---

# design-memory

Build the site the user would have designed, on the first try, and get closer every build.
Usage and quality are joint top priorities. When two ways give the same quality, take the cheaper one.

## 0. Load only what this build needs

1. Read `config.json` in this skill's folder (copy `config.example.json` if it is missing and ask the user for their paths).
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

The user's reference wins over everything, including the no-slop defaults in core.
- Look in `config.references` (studied breakdowns) and `config.taste.referenceList` (sites the user likes) first. A reference studied before is never studied again.
- Default: one small screenshot per part you need (`scripts/screenshot.mjs <url> --size 1440x900`), then a breakdown of at most 10 lines: what to borrow, exact where it matters ("drawer staggers 60 ms, eases out, 0.4 s"). Save it as `config.references/<host>.md`.
- Reels and videos: run `video-learn`, keep key frames only.
- Need one exact value (a curve, a font)? Read only that bit of the site's code.
- "Go deep" from the user: read the code or sweep the whole site.
- Galleries that block browsers (land-book, deck.gallery): ask for a screenshot.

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

At each milestone, run `judge.md` as a fresh subagent (model from `config.judgeModel`). Give it only what that file lists: 6 examples from `scripts/pick-examples.mjs`, the site's own notes and the screens. After each check-in, add the screens the user judged to the bank.
Then follow its "After it answers": fix, match check, before/after page, the judge box in chat, and log the verdict and every call the user answers. Every screen the user judged goes into the judge's bank (`pick-examples.mjs add`), the ones it got wrong above all.

## 8. Words

Write them yourself under the user's rules: summary first, detail on click; titles of a few words; no dumps; the user's voice.
Unknown fact: `TODO(<user>): ...`. Never invent metrics, clients, quotes or results.
Load `copywriting` only for pages whose job is to sell.

## 9. Feedback and learning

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

## 10. Report each check-in

The judge box first (`judge.md`), then at most 5 lines: what is shown, gate results, anything only the user can judge (true feel, Safari), and cost:
`node scripts/usage.mjs` gives this session's tokens since the last check-in, judge included.
If one part keeps costing more than its share, say so and suggest a cut.

## Helpers

`emil-design-eng` and `apple-design` handle polish and motion feel only. They never set the style.
No other design skill runs alongside this one.

## Unattended runs

Only when `node scripts/judge-score.mjs` shows 9 or more in 10 agreement on held-back work. Even then, only build past an approved hero, never a new look, and leave every "unsure" for the user.
