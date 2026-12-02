# 005 — Put the phone menu drawer and the bottom sheets on the drawer curve

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: MEDIUM
- **Category**: Easing & duration
- **Estimated scope**: 2 files, 3 lines

## Problem

The phone's slide-in menu (the burger drawer) uses the generic built-in `ease`, which starts gently and makes the
drawer feel a beat late. The phone "change size / added" bottom sheet in `js/bag.js` reuses the desktop dialog's
general ease-out instead of a drawer curve.

```css
/* css/m.css:109-110 — current */
.scrim { inset: 0; background: rgba(0,0,0,.35); opacity: 0; pointer-events: none; transition: opacity .3s ease; z-index: 20; }
.drawer { left: 0; top: 0; width: 286px; height: 100%; background: var(--surface); transform: translateX(-100%); transition: transform .3s ease; z-index: 21; }
```

```css
/* js/bag.js:421-422 (inside a <style> template string) — current; the desktop dialog, also used by the phone sheet */
    .chg-dlg { ...; transform: translateY(16px) scale(.98); transition: transform .25s cubic-bezier(.2,.8,.2,1); }
/* js/bag.js:454 — the phone variant (bottom sheet) */
    .chg-scrim.bsheet .chg-dlg { width: min(430px, 100%); border-radius: 22px 22px 0 0; padding: 14px 20px 22px; max-height: 92vh; transform: translateY(100%); }
```

## Target

- Drawer: `transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1);` (iOS-like drawer curve, 300ms is inside the
  200–500ms drawer budget). The scrim keeps `opacity .3s ease` (a colour/opacity change).
- Phone bottom sheet only: `transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1);`. The desktop dialog keeps its
  current 250ms curve (it's a modal, not a drawer).

## Repo conventions to follow

- If plan 006 has already run, write `var(--ease-drawer)` instead of the literal curve.
- `js/bag.js` CSS is a template string inserted with `insertAdjacentHTML`; edit it as plain CSS text, keep it on one line.

## Steps

1. `css/m.css:110` — in `.drawer`, change `transition: transform .3s ease;` to
   `transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1);`.
2. `js/bag.js:454` — at the end of the `.chg-scrim.bsheet .chg-dlg { ... }` declarations (before the closing `}`), add
   `transition: transform .3s cubic-bezier(0.32, 0.72, 0, 1);`.

## Boundaries

- Do NOT change the drawer's item stagger (`css/m.css:143-149`) or its reduced-motion rule (`css/m.css:25`).
- Do NOT change the desktop `.chg-dlg` transition.
- Do NOT change durations.

## Verification

- **Mechanical**: `node --check js/bag.js` passes; the phone pages load with no console errors.
- **Feel check**:
  - Phone Home: tap the burger. The drawer starts moving at once and glides to a stop; close it the same way.
  - On a phone page, open something that uses the bottom sheet (search `js/bag.js` for `bsheet` to find the trigger,
    e.g. changing a pair from the phone Bag page). It rises quickly and settles.
  - DevTools → Animations at 10%: both start fast and decelerate smoothly, with no overshoot.
- **Done when**: the two transitions above use `cubic-bezier(0.32, 0.72, 0, 1)` (or `var(--ease-drawer)`).
