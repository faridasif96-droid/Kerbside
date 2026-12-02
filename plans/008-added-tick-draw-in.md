# 008 — Draw in the "Added to your bag" tick

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: LOW (missed opportunity — additive)
- **Category**: Missed opportunities
- **Estimated scope**: 1 file, 4 lines of CSS

## Problem

"Added to your bag" is the site's most common success moment (shop cards, Home cards, the product page, Profile all
end there). The dialog slides in, but the tick inside it is static: it is simply there. A success tick that draws
itself is the clearest "done" signal, and this moment is occasional, so it can afford a little delight.

```css
/* js/bag.js:537-538 (inside a <style> template string) — current */
    .qa-done .tick { width: 56px; height: 56px; margin: 0 auto 12px; border-radius: 50%; display: grid; place-items: center; background: var(--m, #1e1e1e); color: #fff; }
    .qa-done .tick svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
```

```html
<!-- js/bag.js:549-551 (and the same tick at js/bag.js:194) — the markup -->
<div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
```

The path is about 20 units long (6.4 + 13.4).

## Target

- The circle enters from `scale: .9` + `opacity: 0` over 300ms on `cubic-bezier(0.23, 1, 0.32, 1)`.
- The check then draws from start to end: `stroke-dashoffset` 20 → 0 over 300ms on `cubic-bezier(0.23, 1, 0.32, 1)`,
  starting 120ms after the circle (so it draws onto a circle that's already there).
- Reduced motion: no draw, no scale — the tick is simply shown (the dialog's own fade remains).

```css
/* target, added after line 538 */
    .qa-done .tick { animation: qa-tick-in .3s cubic-bezier(0.23, 1, 0.32, 1) both; }
    .qa-done .tick path { stroke-dasharray: 20; stroke-dashoffset: 20; animation: qa-tick-draw .3s cubic-bezier(0.23, 1, 0.32, 1) .12s forwards; }
    @keyframes qa-tick-in { from { scale: .9; opacity: 0; } }
    @keyframes qa-tick-draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) { .qa-done .tick { animation: none; } .qa-done .tick path { animation: none; stroke-dashoffset: 0; } }
```

Keyframes are right here: the tick appears once per dialog and is never toggled rapidly.

## Repo conventions to follow

- `js/bag.js` keeps each component's CSS in one `insertAdjacentHTML('beforeend', `<style>...</style>`)` template;
  reduced-motion rules sit in the same block, e.g. `js/bag.js:236`:
  `@media (prefers-reduced-motion: reduce) { .bag-badge.pop { animation: none; } }`.
- If plan 006 has already run, use `var(--ease-out)` instead of the literal curve.

## Steps

1. In `js/bag.js`, directly after line 538 (`.qa-done .tick svg { ... }`), insert the five target lines above, inside
   the same template string.

## Boundaries

- Do NOT change the tick's markup, size or colours, or the dialog's own transitions.
- Do NOT add JavaScript.

## Verification

- **Mechanical**: `node --check js/bag.js` passes.
- **Feel check**: on Shop, use a card's quick add, pick a size and add:
  - The dialog arrives, the circle settles in, then the check draws left to right in about a third of a second.
  - DevTools → Animations at 10%: the stroke draws from the short arm to the long arm, with no flash of the full
    tick before it starts.
  - Dark mode: the same (the colours come from `--m`).
  - Rendering → `prefers-reduced-motion: reduce`: the full tick is shown at once, nothing scales or draws.
- **Done when**: both "Added" dialogs (`js/bag.js:194` and `:549`) show the drawn tick.
