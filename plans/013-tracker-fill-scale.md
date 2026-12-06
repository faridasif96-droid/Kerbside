# 013 — Fill the order tracker's line with a transform instead of animating its width

- **Status**: DONE
- **Commit**: 9fd95c1 (plus the uncommitted interface-review fixes in the working tree; line numbers are from that tree)
- **Severity**: LOW
- **Category**: Performance
- **Estimated scope**: 2 files, 2–3 lines each

## Problem

On the order confirmation page, the tracker's progress line ("Ordered → Packed → …") grows from nothing to the first
quarter. It does that by animating `width`, which makes the browser recalculate layout on every frame. It is a one-off,
small element, but it plays during the busiest moment of the page (the celebration, the tick, the rings), so it should
use a compositor-only property.

```css
/* confirmation.html:120-122 — current */
  .track ol::before, .track ol::after { content: ''; position: absolute; left: 12.5%; right: 12.5%; top: 9px; height: 3px; border-radius: 2px; background: var(--grey-3); }
  .track ol::after { right: auto; width: 0; background: var(--m); animation: track-fill .5s var(--ease-out) .3s forwards; }
  @keyframes track-fill { to { width: 25%; } }
```

```css
/* confirmation.html:131 — current (reduced motion) */
  @media (prefers-reduced-motion: reduce) { .wash { display: none; } .track ol::after { animation: none; width: 25%; } .track li i { animation: none !important; } }
```

```css
/* mobile/confirmation.html:57-59 — current */
  .track ol::before, .track ol::after { content: ''; position: absolute; left: 12.5%; right: 12.5%; top: 8px; height: 2px; border-radius: 2px; background: var(--line); }
  .track ol::after { right: auto; width: 0; background: var(--fg); animation: t-fill 1s var(--ease-out) 1s forwards; }
  @keyframes t-fill { to { width: 25%; } }
```

```css
/* mobile/confirmation.html:65 — current (reduced motion) */
  @media (prefers-reduced-motion: reduce) { .track ol::after { animation: none; width: 25%; } .track li i { animation: none !important; } }
```

## Target

The filled line is always its final width (25%) and grows by `transform: scaleX()` from its left edge. Timing and
curve stay exactly as they are now (desktop .5s after .3s, phone 1s after 1s, both `var(--ease-out)`).

```css
/* confirmation.html:121-122 — target */
  .track ol::after { right: auto; width: 25%; transform: scaleX(0); transform-origin: left center; background: var(--m); animation: track-fill .5s var(--ease-out) .3s forwards; }
  @keyframes track-fill { to { transform: scaleX(1); } }
/* confirmation.html:131 — target: in the reduced-motion block, replace `.track ol::after { animation: none; width: 25%; }` with */
  .track ol::after { animation: none; transform: none; }
```

```css
/* mobile/confirmation.html:58-59 — target */
  .track ol::after { right: auto; width: 25%; transform: scaleX(0); transform-origin: left center; background: var(--fg); animation: t-fill 1s var(--ease-out) 1s forwards; }
  @keyframes t-fill { to { transform: scaleX(1); } }
/* mobile/confirmation.html:65 — target: in the reduced-motion block, replace `.track ol::after { animation: none; width: 25%; }` with */
  .track ol::after { animation: none; transform: none; }
```

The line is 2–3px tall with a 2px radius, so the slight squash of the rounded ends while it scales is invisible.

## Repo conventions to follow

- Exemplar of the same technique: the phone header's underline grows with `transform: scaleX(0); transform-origin:
  left; animation: h-bar .6s var(--ease-out) .35s forwards;` in `css/m.css:85`.
- Keep `var(--ease-out)` (`css/theme.css:27`).

## Steps

1. `confirmation.html:121`: replace the line with the target `.track ol::after` rule.
2. `confirmation.html:122`: replace the keyframes with `@keyframes track-fill { to { transform: scaleX(1); } }`.
3. `confirmation.html:131`: inside the reduced-motion block, change `.track ol::after { animation: none; width: 25%; }`
   to `.track ol::after { animation: none; transform: none; }`. Leave the rest of that line as it is.
4. `mobile/confirmation.html:58-59` and `:65`: the same three edits, with the phone's values shown in **Target**.

## Boundaries

- Do NOT change the delays, durations, colours, or the `::before` track.
- Do NOT check for themed overrides elsewhere and "fix" them; if another rule later in either file sets `width` on
  `.track ol::after`, STOP and report.
- If a line doesn't match the "current" code above, STOP and report.

## Verification

- **Mechanical**: `grep -n "width: 25%" confirmation.html mobile/confirmation.html` shows the width only on the
  `.track ol::after` rule, and no `@keyframes` animates `width`.
- **Feel check**: open `confirmation.html?shoe=purple` (desktop) and `mobile/confirmation.html?shoe=purple`.
  - The line grows from the "Ordered" dot towards "Packed" and stops exactly where it stopped before (a quarter of the
    track, ending under the "Packed" dot's left edge as before).
  - In DevTools, Animations panel at 10%: it grows from its left end only, never from the centre.
  - Performance panel while the page opens: no Layout events during the line's growth.
  - Reduced motion on: the line is simply there, filled to the quarter.
- **Done when**: both tracker lines grow with `scaleX` and end at the same place as before.
