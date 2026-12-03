# Setup (first run)

Read this when `scripts/lib/where.mjs` prints `none`, or when the user asks to set up, redo setup or "rate more".

1. Tell the user in one line: "Quick 3-minute taste setup first. It opens in your browser; rating costs no tokens."
2. Run `node <skill folder>/scripts/setup.mjs` in the background (it waits until the user clicks Finish), and wait for it to exit. Don't poll the page or read its screenshots: everything happens there.
   - If it prints that Node or Chrome is missing, pass on its exact message and stop.
   - Rate more later: `scripts/setup.mjs --more`. One site type: `scripts/setup.mjs --type <Type>`.
3. When it exits, it prints the config path, a three-line taste summary and the day-one judge score. Relay those in at most 3 lines, then carry on with the user's original task from step 0 of SKILL.md.

What it does, for when the user asks:
- Captures about 24 website screens on this machine. The user sees the images and never has to visit the sites.
- Rating: Like, Dislike or Skip (Back to change one), with optional reason chips and a note. Ready means 6 likes, 6 dislikes and 3 reject reasons each picked on 2+ screens. Then they can finish or keep sharpening (spares and their own URLs).
- One headless Claude run reads only their words and names their taste (`rejectNames` in config, a core taste note). A second runs the day-one judge test: 6 held-back screens, one batched run. The score preselects a judge mode; the user picks.
- It lists other design skills. If the user agrees, it adds one routing line to `~/.claude/CLAUDE.md`. It never uninstalls anything.
- First build of a new site type: offer "rate 6 screens of this type (1 min) or use your core taste". Core taste is the default. Run `--type` only if they pick it.
