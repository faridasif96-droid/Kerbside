# 014 — Move the last hand-typed curves (swipe-hint peek, confirmation rings) onto shared tokens

- **Status**: DONE
- **Commit**: 9fd95c1 (plus the uncommitted interface-review fixes in the working tree; line numbers are from that tree)
- **Severity**: LOW
- **Category**: Cohesion & tokens
- **Estimated scope**: 1 token added, 5 lines changed in 5 files

> **Found when this plan was run:** the peek currently never plays. `js/bag.js:16-27` jumps one-off CSS animations
> (2.5s or shorter) to their end on every page after the first of a visit. It is loaded with `defer`, so it runs after
> `js/theme.js:43` has already stored `kb-seen`, and it treats the first page as a repeat visit too. The new curve was
> verified by stepping the paused animation by hand.

## Problem

Plan 006 moved the site's curves into tokens in `css/theme.css`. Two curves are still typed by hand in several
places:

1. The "swipe a card to add it" hint peek on the phone: the same keyframes and the same literal curve
   `cubic-bezier(.4,0,.2,1)` in three files. That curve is a mild general-purpose in-out; the card moves on screen and
   back, which calls for the site's strong in-out, and there is no token for it.

```css
/* mobile/shop.html:89 — current */
  .cell.peek .card { animation: c-peek 1.4s cubic-bezier(.4,0,.2,1) 1.1s both; }
/* mobile/search.html:99 — current */
  .res.peek .slide { animation: c-peek 1.4s cubic-bezier(.4,0,.2,1) 1.1s both; }
/* mobile/index.html:88 — current */
  .row.peek .card { animation: c-peek 1.4s cubic-bezier(.4,0,.2,1) 1.1s both; }
```

2. The pulsing rings around the success tick on the confirmation pages use `cubic-bezier(.2,.7,.3,1)`, a near-copy of
   the existing `--ease-out` token.

```css
/* confirmation.html:61 — current */
    animation: ring 2.6s cubic-bezier(.2,.7,.3,1) .15s infinite; }
/* mobile/confirmation.html:28 — current (the end of the .ring rule) */
  ... opacity: 0; animation: ring 2.6s cubic-bezier(.2,.7,.3,1) .4s infinite; }
```

## Target

- Add one token to `css/theme.css`, in the motion group, right after `--ease-drawer` (line 28):
  ```css
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);    /* moving across the screen and back: the swipe-hint peek */
  ```
- The three peeks use `var(--ease-in-out)`; duration and delay unchanged:
  ```css
  .cell.peek .card { animation: c-peek 1.4s var(--ease-in-out) 1.1s both; }   /* mobile/shop.html:89 */
  .res.peek .slide { animation: c-peek 1.4s var(--ease-in-out) 1.1s both; }   /* mobile/search.html:99 */
  .row.peek .card { animation: c-peek 1.4s var(--ease-in-out) 1.1s both; }    /* mobile/index.html:88 */
  ```
  The `c-peek` keyframes (out by 35%, held to 55%, back by 100%) apply the curve to each leg separately, so each leg
  starts and ends gently and moves decisively in the middle.
- The two ring animations use `var(--ease-out)`; duration, delay and keyframes unchanged:
  ```css
  animation: ring 2.6s var(--ease-out) .15s infinite;   /* confirmation.html:61 */
  animation: ring 2.6s var(--ease-out) .4s infinite;    /* mobile/confirmation.html:28 */
  ```

## Repo conventions to follow

- Tokens live in `css/theme.css:26-31`, one per line, with a short comment saying what they are for, aligned like the
  existing ones:
  ```css
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* entering, leaving, most UI */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);     /* drawers and bottom sheets */
  ```
- Every page that uses these animations already loads `css/theme.css`.

## Steps

1. `css/theme.css`: insert the `--ease-in-out` line after line 28 (`--ease-drawer`).
2. `mobile/shop.html:89`, `mobile/search.html:99`, `mobile/index.html:88`: replace `cubic-bezier(.4,0,.2,1)` with
   `var(--ease-in-out)`.
3. `confirmation.html:61` and `mobile/confirmation.html:28`: replace `cubic-bezier(.2,.7,.3,1)` with
   `var(--ease-out)`.

## Boundaries

- Do NOT touch the other literal curves: the Home page's hero curves (`index.html:198,285,296`,
  `mobile/index.html:129,138`) are one-off choreography; `js/skate.js` uses physics curves on purpose; the Web
  Animations calls (`shop.html:226`, `search.html:292`, `index.html:811`) need literal curves because the `easing`
  option can't read `var()`.
- Do NOT change durations, delays or keyframes.
- If a line doesn't match the "current" code above, STOP and report.

## Verification

- **Mechanical**: `grep -n "cubic-bezier(.4,0,.2,1)\|cubic-bezier(.2,.7,.3,1)" *.html mobile/*.html` returns nothing;
  `grep -n "ease-in-out:" css/theme.css` returns the new token.
- **Feel check**:
  - The peek only plays until you've swiped once. To see it again, run
    `localStorage.removeItem('vanz-card-swiped')` in the console and reload `mobile/shop.html` at phone width.
    The first card slides left to show the + button, pauses, and slides back. Each leg should feel deliberate:
    a soft start, a quick middle, a soft landing, with no linear-looking drift.
  - In DevTools, Animations panel at 10%: the card never overshoots its resting position on the way back.
  - Confirmation pages: the rings still pulse out from the tick and fade; they should look essentially the same as
    before (the curve was already close to `--ease-out`).
  - Reduced motion on: no peek and no rings, as before.
- **Done when**: no hand-typed copy of either curve remains, and the new token is used by all three peeks.
