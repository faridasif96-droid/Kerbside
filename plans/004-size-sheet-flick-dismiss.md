# 004 — Let the phone size sheet close on a flick, with resistance when dragged up

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: MEDIUM
- **Category**: Interruptibility
- **Estimated scope**: 1 file, about 15 lines

## Problem

The phone "Added to bag" sheet can be dragged down by its top to dismiss it, but it only closes past 90px. A quick
flick (fast, short) springs back, which feels like the sheet ignored you. Dragging upward hits a hard wall
(`Math.max(0, ...)`), with no give.

```js
/* mobile/shoe.html:465-485 — current */
  const grabZone = (t) => t.closest('#grab') || t.closest('#s-title') || (t === sheet);
  let dragY = null, dy = 0;
  sheet.addEventListener('pointerdown', (e) => {
    if (!grabZone(e.target)) return;
    dragY = e.clientY; dy = 0;
    try { sheet.setPointerCapture(e.pointerId); } catch (err) {}
    sheet.classList.add('dragging');
  });
  sheet.addEventListener('pointermove', (e) => {
    if (dragY === null) return;
    dy = Math.max(0, (e.clientY - dragY) / mZoom());
    sheet.style.setProperty('--dy', dy + 'px');
  });
  const endDrag = () => {
    if (dragY === null) return;
    dragY = null; sheet.classList.remove('dragging');
    if (dy > 90) closeSheet(); else sheet.style.removeProperty('--dy');
  };
```

```css
/* mobile/shoe.html:150-151 — current */
  .sheet-open .sheet { transform: translateY(var(--dy, 0px)); }
  .sheet.dragging { transition: none !important; }
```

## Target

- **Flick dismissal**: close if the drag passed 90px **or** its speed on release is above `0.11` px/ms
  (`Math.abs(distance) / elapsedMs > 0.11`), moving downward.
- **Rising resistance upward**: dragging up moves the sheet less and less: `dy = -(Math.sqrt(-raw) * 4)` for negative
  `raw` (about 12px of give at 9px of finger travel, 28px at 49px), instead of stopping at 0.
- Pointer capture (already present) stays.

## Repo conventions to follow

- The product carousel already has a flick check: `product.html:593`
  (`const fast = Math.abs(dx) > 25 && Date.now() - t0 < 250;`). Keep the same naming (`t0`, `fast`), but use the
  speed form in this plan (distance ÷ time > 0.11 px/ms), which also catches longer quick swipes.
- `mZoom()` already converts screen pixels to the 430px design space; keep using it.

## Steps

1. `mobile/shoe.html:466` — change `let dragY = null, dy = 0;` to `let dragY = null, dy = 0, t0 = 0;`
2. In the `pointerdown` handler, after `dragY = e.clientY; dy = 0;` add `t0 = performance.now();`
3. Replace the `pointermove` body's `dy = Math.max(0, (e.clientY - dragY) / mZoom());` with:
   ```js
   const raw = (e.clientY - dragY) / mZoom();
   dy = raw >= 0 ? raw : -Math.sqrt(-raw) * 4; // upward: gives a little, more slowly the further you pull
   ```
4. Replace the `endDrag` decision `if (dy > 90) closeSheet(); else sheet.style.removeProperty('--dy');` with:
   ```js
   const fast = dy > 0 && dy / Math.max(1, performance.now() - t0) > 0.11; // a flick down is enough
   if (dy > 90 || fast) closeSheet(); else sheet.style.removeProperty('--dy');
   ```

## Boundaries

- Do NOT change the open/close transitions (plan 001 owns those).
- Do NOT change `grabZone`, pointer capture, or `closeSheet`.
- Do NOT add a library.
- If the code doesn't match, STOP and report.

## Verification

- **Mechanical**: load `mobile/shoe.html` on a phone (or DevTools touch emulation); no console errors.
- **Feel check** (needs a real phone or touch emulation — gestures don't judge well with a mouse):
  - Pick a size so the sheet opens. A short, quick downward flick on the handle closes it.
  - A slow drag of under 90px springs back.
  - Dragging upward moves the sheet a little and resists more the further you pull; letting go returns it.
  - Rendering → `prefers-reduced-motion: reduce`: the sheet still drags and closes (no slide animation).
- **Done when**: a flick closes the sheet, slow short drags don't, and upward drags give a little.
