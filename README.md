# design-memory

**A design skill for Claude Code that learns your taste.**

Most design skills bring their own taste, so everything comes out looking like everyone else's. design-memory learns yours in a three-minute setup, builds from your references, and runs a judge trained on your own calls that stops work you'd reject before you see it.

```
/plugin install design-memory --marketplace Musaburke/design-memory
```

Paste that into Claude Code, then ask for any page. Setup opens by itself the first time.

![Rating screens during setup: like or dislike, tap a reason, and your taste builds up in the piles below](assets/setup.gif)

## How it works

- **It learns your taste in about 3 minutes.** You rate about 24 real website screens: like, dislike, or skip, plus a reason if you want. No typing needed, and rating costs no tokens.
- **It builds the way you would.** Every design job starts with a short interview, works from your references, and keeps the first sample in the real build. It checks phone and desktop screenshots and scroll smoothness before you see anything.
- **A judge that knows you.** A separate reviewer compares each milestone with screens you've liked and rejected, then fixes or flags what you'd turn down. You choose what it may do: fix then show, advise only, gatekeeper, or off.
- **It keeps learning.** Every piece of feedback becomes a dated lesson, and every verdict you give teaches the judge.

## Does the judge work?

On one person's locked set of 20 screens (never used for tuning), a judge learning from their own rated examples got **17/20**. Judging from written taste notes got 11/20, and a rules checklist 14/20. It caught 8 of 10 bad screens and rejected none of the good ones. Each run costs about 21k tokens. [More on the judge](docs/judge.md).

Your own judge is tested during setup on 6 screens you rated but it never saw, so you know from day one whether it reads you.

## Requirements

- Claude Code
- Node 22 or newer
- Google Chrome

Everything else installs itself on first use. Everything stays on your machine. [Privacy](docs/privacy.md).

Other agents (Cursor, Codex, Gemini CLI): planned.

## Docs

[Setup](docs/setup.md) · [How it learns](docs/how-it-learns.md) · [The judge](docs/judge.md) · [Config](docs/config.md) · [Scripts](docs/scripts.md) · [Privacy](docs/privacy.md)

## License

MIT
