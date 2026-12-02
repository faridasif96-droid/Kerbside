# 001 — Make the phone "Added to bag" sheet close fast and open on a drawer curve

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: HIGH
- **Category**: Easing & duration
- **Estimated scope**: 1 file, 4 lines

## Problem

On the phone product page, the "Added to bag" sheet slides up when you pick a size. It **closes over 806ms** with the
weak built-in `ease`, and opens over 300ms with `ease`. Closing is the system's response, so it should be the fast part;
today it's the slow part, and the user waits almost a second with the page blocked.

```css
/* mobile/shoe.html:51-60 — current */
  .sheet {
    left: 0; width: 430px; height: 352px; border-radius: 24px 24px 0 0; background: var(--surface); z-index: 8;
    filter: drop-shadow(1px -8px 2.65px rgba(0,0,0,.25));
    transform: translateY(110%); transition: transform .806s ease;
  }
  .sheet::after { ... }
  .sheet-open .sheet { transform: none; transition-duration: .3s; }
  /* the screen is taller now (footer), so hide the closed sheet instead of relying on it sliding off the edge */
  .sheet { visibility: hidden; transition: transform .806s ease, visibility 0s linear .806s; }
  .sheet-open .sheet { visibility: visible; transition: transform .3s ease, visibility 0s; }
```

## Target

Open: 300ms. Close: 200ms. Both on the iOS-style drawer curve `cubic-bezier(0.32, 0.72, 0, 1)`. The `visibility`
delay on close must match the new close duration (200ms) so the sheet is hidden exactly when it finishes sliding.

```css
/* target */
  .sheet {
    left: 0; width: 430px; height: 352px; border-radius: 24px 24px 0 0; background: var(--surface); z-index: 8;
    filter: drop-shadow(1px -8px 2.65px rgba(0,0,0,.25));
    transform: translateY(110%); transition: transform .2s cubic-bezier(0.32, 0.72, 0, 1);
  }
  .sheet-open .sheet { transform: none; transition-duration: .3s; }
  .sheet { visibility: hidden; transition: transform .2s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s linear .2s; }
  .sheet-open .sheet { visibility: visible; transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s; }
```

## Repo conventions to follow

- Motion values are written inline in each page's `<style>` block (no tokens yet — plan 006 adds them; if plan 006 has
  already run, use `var(--ease-drawer)` instead of the literal curve).
- Exemplar of the same shape: `js/bag.js:454` (`.chg-scrim.bsheet .chg-dlg { ... transform: translateY(100%); }`).

## Steps

1. `mobile/shoe.html:54` — change `transition: transform .806s ease;` to `transition: transform .2s cubic-bezier(0.32, 0.72, 0, 1);`.
2. `mobile/shoe.html:59` — change `transition: transform .806s ease, visibility 0s linear .806s;` to
   `transition: transform .2s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s linear .2s;`.
3. `mobile/shoe.html:60` — change `transition: transform .3s ease, visibility 0s;` to
   `transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s;`.
4. Leave line 57 (`transition-duration: .3s`) as it is.

## Boundaries

- Do NOT touch the drag logic (`mobile/shoe.html:464-485`) — that is plan 004.
- Do NOT change `.sheet.dragging { transition: none !important; }` (line 151) or the reduced-motion rule in `css/m.css:25`.
- Do NOT change markup.
- If the lines above don't match what you find, STOP and report.

## Verification

- **Mechanical**: open `mobile/shoe.html` in a browser; no console errors.
- **Feel check**: pick a size, then close the sheet with "Keep shopping", the × and the scrim:
  - The sheet leaves in about a fifth of a second; the page is usable immediately.
  - Opening is quick to start and settles softly (no slow start).
  - DevTools → Animations at 10%: the close starts fast and has no long tail; `visibility` flips as the slide ends
    (no blank flash, no sheet hanging at the bottom edge).
  - Rendering → `prefers-reduced-motion: reduce`: the sheet appears and disappears with no slide.
- **Done when**: no `.806s` remains in `mobile/shoe.html`, and the three transitions above are in place.
