# Privacy

- Everything stays on your machine: screenshots, ratings, taste notes, the judge's bank and config, all in `~/.claude/design-memory/`.
- The setup page is served on `127.0.0.1` only and needs a random key, so other websites can't reach it.
- Claude sees your words and, for the judge, the screenshots listed in its brief, through your own Claude Code session. Nothing goes to any other service.
- Setup captures public sites from `packs/core.json`, plus any address you add. It never logs in anywhere.
- The only file outside its folder that setup can change is `~/.claude/CLAUDE.md`. It adds one line, and only if you click "Yes, add it" after seeing the line.
