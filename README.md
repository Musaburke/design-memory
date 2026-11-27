# design-memory

A design skill for coding agents that builds from your references and remembers your taste.

Most design skills bring their own taste. This one learns yours: it grills you before building, works from sites you point at, shows a first sample that stays in the build rather than being thrown away, checks motion and quality before you see anything, and saves every piece of feedback so the next first try lands closer.

## What's in it

- `SKILL.md`: the run, from grill to check-in.
- `layers/`: core rules for every site, plus one starter file per site type (showpiece, story, interactive, tool, guide, business). Your own taste notes sit beside these, outside the repo.
- `judge.md`: one strict reviewer that predicts your verdict and is scored against your real calls.
- `checks/not-basic.md`: the quality bar read against screenshots.
- `scripts/`: screenshots, a Chrome + WebKit motion check, token use per check-in, the judge's score, a chat-log feedback extractor and a privacy check.

## Setup

```bash
git clone <this repo> ~/Projects/design-memory
ln -s ~/Projects/design-memory ~/.claude/skills/design-memory
cd ~/Projects/design-memory && npm install && npm run setup
cp config.example.json config.json   # then point it at your own notes
```

Needs Node 22+ and Google Chrome.
