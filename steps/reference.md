# Study the reference

Read this when a build has a reference to study (from SKILL.md step 3).

The user's reference wins over everything, including the no-slop defaults in core.
- Look in `config.references` (studied breakdowns) and `config.taste.referenceList` (sites the user likes) first. A reference studied before is never studied again.
- Default: one small screenshot per part you need (`scripts/screenshot.mjs <url> --size 1440x900`), then a breakdown of at most 10 lines: what to borrow, exact where it matters ("drawer staggers 60 ms, eases out, 0.4 s"). Save it as `config.references/<host>.md`.
- Reels and videos: run `video-learn`, keep key frames only.
- Need one exact value (a curve, a font)? Read only that bit of the site's code.
- "Go deep" from the user: read the code or sweep the whole site.
- Galleries that block browsers (land-book, deck.gallery): ask for a screenshot.
