# 010 — Stop the previous size from vanishing and rising again when you pick another size

- **Status**: DONE
- **Commit**: 9fd95c1 (plus the uncommitted interface-review fixes in the working tree; line numbers are from that tree)
- **Severity**: HIGH
- **Category**: Purpose & frequency (an entrance replaying on a high-frequency interaction)
- **Estimated scope**: 2 files, 1 line each

## Problem

Picking a size is one of the most frequent actions on the site. On the desktop product page and the phone shoe page,
picking a **second** size makes the **previously selected** size button disappear (opacity 0, shifted 10px down) and
then rise back in over 0.5s, after its stagger delay. Measured in Chromium: the old button reads
`opacity: 0; transform: matrix(1, 0, 0, 1, 0, 10)` with a running `s-rise` animation right after the second click.

Why: each size button has an entrance animation (`s-rise`). The selected state *replaces* the `animation` property with
`s-pick`. When the button is deselected, `animation` goes back to `s-rise`. Because the animation *name* changed, the
browser starts `s-rise` again from zero, with `backwards` fill and the button's stagger delay `--d`, so it hides first.

```css
/* product.html:185 — current */
  .s-opt.sel { animation: s-pick .35s var(--ease-pop-soft); }
```

```css
/* product.html:210-211 — current (this later rule sets the entrance for every size button) */
  .s-opt { background: var(--surface); border: 1px solid var(--dk-line, #d1d1d1); padding: 15px; transition: background .25s, color .25s, border-color .25s, box-shadow .25s, scale .16s var(--ease-out);
    animation: s-rise .5s var(--ease-out) var(--d, 0s) backwards; }
```

```css
/* mobile/shoe.html:95 and :98 — current */
  .size { animation: s-rise .5s var(--ease-out) var(--d, 0s) backwards; }
  ...
  .size.sel { animation: s-pick .35s var(--ease-pop-soft); }
```

## Target

Keep `s-rise` as the **first** item in the selected state's animation list, with exactly the same values as the base
rule, and add `s-pick` second. The browser matches animations by name and position: `s-rise` stays in slot 1 in both
states, so it is never restarted (it has long finished), and only `s-pick` comes and goes.

```css
/* product.html:185 — target */
  .s-opt.sel { animation: s-rise .5s var(--ease-out) var(--d, 0s) backwards, s-pick .35s var(--ease-pop-soft); }
```

```css
/* mobile/shoe.html:98 — target */
  .size.sel { animation: s-rise .5s var(--ease-out) var(--d, 0s) backwards, s-pick .35s var(--ease-pop-soft); }
```

Nothing else changes: same durations, same curves, same keyframes.

## Repo conventions to follow

- Curves are tokens in `css/theme.css:26-31` (`--ease-out`, `--ease-pop-soft`). Use them as written above.
- Reduced motion is already handled and must keep working:
  `product.html:228` — `@media (prefers-reduced-motion: reduce) { .s-opt, .s-grid.nudge, .bag.ready { animation: none; } }`
  (`.s-opt` covers `.s-opt.sel`, and it comes later in the file), and `css/m.css:25` turns off animations inside `.screen`
  on the phone.

## Steps

1. In `product.html`, replace line 185 exactly with the `product.html:185 — target` line above.
2. In `mobile/shoe.html`, replace line 98 exactly with the `mobile/shoe.html:98 — target` line above.

## Boundaries

- Do NOT change the `s-rise` or `s-pick` keyframes, durations or curves.
- Do NOT touch `.cta.ready` / `.bag.ready` (they don't have an entrance, so they are not affected).
- Do NOT change markup or JavaScript.
- If either line doesn't match the "current" code above, STOP and report instead of improvising.

## Verification

- **Mechanical**: open `product.html?shoe=green` (desktop) and `mobile/shoe.html?shoe=green` (phone width) with the
  console open: no errors.
- **Scripted check** (Playwright or the DevTools console): pick size 2, wait 800ms, pick size 4, then read the size-2
  button immediately: `getComputedStyle(el).opacity` must be `1`, and `el.getAnimations()` must not contain a running
  `s-rise`.
- **Feel check**:
  - Tap through four sizes quickly: only the size you tap pops; no other button blinks or moves.
  - Reload the page: the sizes still rise in, staggered, on first load.
  - In DevTools, Animations panel at 10%: when you pick a new size, the old one changes colour and nothing else.
  - With reduced motion on (Rendering panel): no rise and no pop, and the selected colour still changes.
- **Done when**: picking a different size never hides or moves the previously selected size, on both pages.
