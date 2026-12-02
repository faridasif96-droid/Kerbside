# 006 — Consolidate the hand-typed easing curves into shared tokens

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: LOW
- **Category**: Cohesion & tokens
- **Estimated scope**: 22 files, mechanical find-and-replace (about 165 occurrences)

## Problem

Every curve on the site is typed by hand. There are 20 distinct `cubic-bezier`s, including two near-identical ease-outs
and five versions of the same "pop" overshoot:

| Curve | Uses | Role |
| --- | --- | --- |
| `cubic-bezier(.2,.8,.2,1)` | 78 | ease-out (older, weaker) |
| `cubic-bezier(0.23, 1, 0.32, 1)` | 31 | ease-out (the target strong curve) |
| `cubic-bezier(.2,.9,.3,1.25)` | 11 | soft pop (frequent picks, counters) |
| `cubic-bezier(.2,.9,.3,1.3)` | 2 | soft pop |
| `cubic-bezier(.2,.9,.3,1.4)` | 19 | pop |
| `cubic-bezier(.2,.9,.3,1.5)` | 14 | pop |
| `cubic-bezier(.2,.9,.3,1.6)` | 10 | strong pop (heart fill, ticks) |

The same intent ends up with slightly different motion from page to page, and changing the site's feel means editing
dozens of files.

## Target

Six tokens in `css/theme.css` (loaded on every page), and every use of the curves above replaced by a token:

```css
/* css/theme.css, inside the existing :root { ... } block — target */
  /* motion: one set of curves for the whole site */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* entering, leaving, most UI */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);     /* drawers and bottom sheets */
  --ease-pop-soft: cubic-bezier(.2, .9, .3, 1.25);   /* frequent picks and counters: a small overshoot */
  --ease-pop: cubic-bezier(.2, .9, .3, 1.4);         /* occasional pops: badges, logos, avatar */
  --ease-pop-strong: cubic-bezier(.2, .9, .3, 1.6);  /* rare, celebratory: the heart fill, success ticks */
```

Mapping (match with or without spaces after commas; `0.23` and `.23` style both count):

| Find | Replace with |
| --- | --- |
| `cubic-bezier(.2,.8,.2,1)` | `var(--ease-out)` |
| `cubic-bezier(0.23, 1, 0.32, 1)` | `var(--ease-out)` |
| `cubic-bezier(0.32, 0.72, 0, 1)` (from plans 001/005, if done) | `var(--ease-drawer)` |
| `cubic-bezier(.2,.9,.3,1.25)` and `cubic-bezier(.2,.9,.3,1.3)` | `var(--ease-pop-soft)` |
| `cubic-bezier(.2,.9,.3,1.4)` and `cubic-bezier(.2,.9,.3,1.5)` | `var(--ease-pop)` |
| `cubic-bezier(.2,.9,.3,1.6)` | `var(--ease-pop-strong)` |

Leave every other curve as it is (the skateboard physics in `js/skate.js`, the hero entrance curves in `index.html`,
`cubic-bezier(.2,.7,.2,1)` on `#hero-img`, and so on).

## Repo conventions to follow

- `css/theme.css` already holds the site's shared role tokens in `:root { ... }` with a short comment per line
  (e.g. `--btn: #1e1e1e;          /* solid dark buttons */`). Add the motion tokens at the end of that first `:root` block.
- CSS custom properties work in `<style>` blocks, in CSS template strings inside JS (`js/header.js`, `js/footer.js`,
  `js/bag.js`) and in `element.style.x = '...'` assignments.

## Steps

1. Add the six token lines above to the end of the first `:root { ... }` block in `css/theme.css`.
2. In these files, apply the mapping table: `about.html cart.html checkout.html confirmation.html index.html product.html
   profile.html search.html shop.html mobile/bag.html mobile/confirmation.html mobile/index.html mobile/payment.html
   mobile/profile.html mobile/search.html mobile/shoe.html mobile/shop.html css/m.css css/vanz.css js/bag.js
   js/footer.js js/header.js`.
3. **Exception**: never replace a curve that is passed to the Web Animations API (an `easing:` option in
   `element.animate(...)`): `var()` does not work there. Today none of the mapped curves are used that way
   (only `js/skate.js` uses `easing:`, with other curves), but check each JS match before replacing.
4. Do not edit `js/cursor.js` (it has no curves) or anything under `.taste-skill/` or `plans/`.

## Boundaries

- Do NOT change durations, delays or which properties animate — curves only.
- Do NOT rename or remove any other token in `css/theme.css`.
- Do NOT touch curves outside the mapping table.

## Verification

- **Mechanical**: `node --check` passes for `js/bag.js`, `js/footer.js` and `js/header.js`. A search for the seven
  mapped `cubic-bezier` strings (in the files listed) finds nothing. Every page loads with no console errors.
- **Feel check**: the old ease-out `(.2,.8,.2,1)` becomes the slightly stronger `(0.23, 1, 0.32, 1)`, so entrances now
  settle a little sooner. Check:
  - Home: the hero entrance and the card hovers.
  - Product: a pair swap, picking a size (soft pop), saving with the heart (strong pop).
  - Phone: open the menu drawer (drawer curve), tap a tab.
  - DevTools → Animations at 10%: nothing overshoots more than before; the soft pops barely overshoot.
- **Done when**: the six tokens exist in `css/theme.css` and the mapped curves are gone from the listed files.
