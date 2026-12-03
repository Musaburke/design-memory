# Setup page: design notes

Type: Tool. A product page for other people, so professional and calm, with one moment of personality.
Job: a new user rates ~24 screenshots fast, sees their taste form, meets their judge, finishes. Few screens, nothing long-winded.

## Agreed
- "make this whole setup user friendly with nice ui"; "setup is quick and simple not too many screens".
- Ground: dim green-ink (#1f2a2a, recoloured in round 7 to sit with the glass), not black; the screenshot is the brightest thing on screen.
- Personality: taste forming live. Reason chips gather into "You like" / "You reject" piles with counts; the ring closes as taste gets clear. It is also the progress bar.
- Accent: sage for like and the main action, terracotta for dislike. Warm, a step richer (3 Dec: "the colours on the page are slightly dull"): sage #a8cf9f, terracotta #d9906c. Nothing neon, no glow.
- Ready: offer to finish or keep sharpening ("not those words but something that theme").
- Desktop only for v1 (phone in v2). Keyboard first: L, D, S, number keys for chips, Enter for next.
- Background (round 7, final): live Three.js glass on the green-ink ground (#1f2a2a): one big ring that holds still on the right and a small glass pebble drifting low, kept mostly apart ("one big still and one small or medium", "make them not overlap too much"). Realistic glass, not forced gloss: no added light streaks ("it now looks like the glassy look is being forced"). Depth blur kept as before ("add a little blur more as the user is gonna be way too focused on the background"). Rest speed slightly up; each rating surges it briefly; rest speed rises with progress. Ink in water on each rating: green for like, red for dislike, peaks in about 1 s and is back to the glass's own green in about 3 s ("temporary... slowly but not too slow"). Reference studied: integratedbio.com (they allow copying the design, not their files). A path-traced Blender loop closer to theirs was tried and rejected: "way too similar", and video playback felt low quality. Half strength off the rating screen. Screen counter and pile headings made to stand out ("more visible").
- Background (round 6, replaced): "the background isn't alive enough, it's boring and not even noticeable, I want something that's nice" = warm aurora (sage + terracotta fields drifting slowly, leaning with likes vs dislikes, brightening on each rating). Sample with an A/B switch against living ripples; delete the loser. Loosens "no glow" for the background only. Earlier round-5 note: memory rings: faint warm rings (~6% ink, 1.5px) off the right edge behind the panel, one per rating, the newest sage for ~1s; 12s breathe; still on reduced motion.
- Steps: pills with checks; the Rate pill fills with the %, finished steps turn sage with a tick.
- "they should know there's more to pick from": opening the extra chips scrolls them into view; a "More below" cue sits above the pinned Next row.
- Messages about progress are positive: sage toast over the screenshot, never red ("make this text a different more stand out colour, not red, this should be positive"). Success lines in sage, real errors in terracotta.
- Not ready at the end: move straight back to the screens not rated or skipped (once per pass), no "Load more" first.
- The % must never feel stuck: Likes/Dislikes/Repeated reasons counters under the ring, plus a short nudge when a rating can't move it.
- Last screen: an end card, never a jump back. Meet your judge pulses gently (3 times) when it unlocks.
- Users see images, never visit the URLs. Site names stay hidden while rating.

## Stack
One HTML file, no build, system font, served by scripts/setup.mjs on 127.0.0.1.
