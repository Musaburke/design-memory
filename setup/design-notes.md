# Setup page: design notes

Type: Tool. A product page for other people, so professional and calm, with one moment of personality.
Job: a new user rates ~24 screenshots fast, sees their taste form, meets their judge, finishes. Few screens, nothing long-winded.

## Agreed
- "make this whole setup user friendly with nice ui"; "setup is quick and simple not too many screens".
- Ground: dim warm neutral (soft charcoal-taupe, not black); the screenshot is the brightest thing on screen.
- Personality: taste forming live. Reason chips gather into "You like" / "You reject" piles with counts; the ring closes as taste gets clear. It is also the progress bar.
- Accent: muted sage for like and the main action, dim terracotta for dislike. Both warm, both dim. Nothing bright, no glow.
- Ready: offer to finish or keep sharpening ("not those words but something that theme").
- Desktop only for v1 (phone in v2). Keyboard first: L, D, S, number keys for chips, Enter for next.
- Users see images, never visit the URLs. Site names stay hidden while rating.

## Stack
One HTML file, no build, system font, served by scripts/setup.mjs on 127.0.0.1.
