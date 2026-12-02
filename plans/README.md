# Animation plans

Written by an animation audit on commit `7a213e0` (with the second review's uncommitted fixes in the working tree).
Each plan is self-contained: hand one file to an agent (or run it yourself) and follow its Steps and Verification.

| # | Plan | Severity | Status |
| --- | --- | --- | --- |
| 001 | [Make the phone "Added to bag" sheet close fast and open on a drawer curve](001-size-sheet-timing.md) | HIGH | DONE |
| 002 | [Add press feedback to the main buttons](002-press-feedback-main-buttons.md) | MEDIUM | DONE |
| 003 | [Drive the pointer parallax with direct transforms](003-parallax-direct-transforms.md) | MEDIUM | DONE |
| 004 | [Let the phone size sheet close on a flick](004-size-sheet-flick-dismiss.md) | MEDIUM | DONE |
| 005 | [Put the phone menu drawer and bottom sheets on the drawer curve](005-drawer-curve.md) | MEDIUM | DONE |
| 006 | [Consolidate the hand-typed easing curves into shared tokens](006-easing-tokens.md) | LOW | DONE |
| 007 | [Animate the Home hero circle's entrance with transform keyframes](007-hero-circle-transform-keyframes.md) | LOW | DONE |
| 008 | [Draw in the "Added to your bag" tick](008-added-tick-draw-in.md) | LOW | DONE |
| 009 | [Slide cards to their new places when you sort](009-sort-flip.md) | LOW | DONE |

## Recommended order

1. **001**, then **004** — same file and component (`mobile/shoe.html`, the size sheet); do 001 first.
2. **005**, **002**, **003**, **007**, **008**, **009** — independent of each other.
3. **006** last — it sweeps every file and also converts the literal curves the earlier plans add into tokens. If you
   prefer to run it first, the other plans already say to use the token names instead of the literals.

## Dependencies

- 004 depends on 001 only by file (run 001 first to avoid edit conflicts in `mobile/shoe.html`).
- 006 touches every file the others touch; run it alone, after the rest.
- 009 uses the Web Animations API, so its easing stays a literal curve even after 006.

## Note before publishing

This folder is not in `.vercelignore`, so the next deploy would publish these plans at `/plans/...`. Add `plans` to
`.vercelignore` (and decide whether you want them in git) before the next publish.
