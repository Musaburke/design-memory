# Setup

## Install

In Claude Code, paste:

```
/plugin install design-memory --marketplace Musaburke/design-memory
```

You need Node 22 or newer and Google Chrome. Nothing else: the browser engine and screenshot tools install themselves on first use, about 10 MB.

## The taste setup (about 3 minutes)

The first time you ask Claude to design anything, design-memory opens a page in your browser. Rerun it any time with `/design-memory:setup`.

1. **Rate.** About 24 website screens appear one at a time: Like (L), Dislike (D) or Skip (S); Back (B) to change one. Tap reasons if you want (keys 1-0) and add a note in your own words. A ring fills as your taste gets clear: at least 6 likes, 6 dislikes, and 3 reasons you reject that you picked on two or more screens. Counters under the ring show what's still needed. Then you can finish, or keep sharpening with more screens and your own sites. The background reacts to each rating: a quiet glass scene that holds still if your system asks for reduced motion.
2. **Your judge.** Claude reads only your words and names your taste. Then your judge is tested on 6 screens you rated but it never saw, and you see its score. Pick what it may do: fix then show, advise only, gatekeeper, or off. The score suggests one; the choice is yours.
3. **Done.** Your taste in three lines. If other design skills could clash, you're asked once whether design-memory should lead. Saying yes adds one line to `~/.claude/CLAUDE.md`; the page shows the line and how to remove it. Nothing gets uninstalled.

Rating costs no Claude usage. The two short Claude runs after it cost about 50k tokens in all.

The screens are captured on your machine from a list of public sites in `packs/core.json`. You see images only; you never visit the sites. Sites that fail to load or show a bot check are swapped for spares.

## Later

- `node scripts/rate.mjs` (or `/design-memory:setup --more`) rates more screens.
- The first time you build a new kind of site (a dashboard, a docs site), Claude offers a one-minute rating for that type. Your core taste is used if you skip it.
- Every verdict you give on real work goes into your judge's bank, so it keeps learning.

## Where things live

Everything is in `~/.claude/design-memory/`: `config.json`, your taste notes (`taste/`), the judge's bank of rated screens (`labels/`), lessons and screenshots. Plugin updates never touch it. Set `DESIGN_MEMORY_HOME` to use another folder.
