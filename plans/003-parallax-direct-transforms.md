# 003 — Drive the pointer parallax with direct transforms, not parent CSS variables

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: MEDIUM
- **Category**: Performance
- **Estimated scope**: 2 files, about 10 lines

## Problem

The Home hero and the product page move the shoe a few pixels with the pointer. Both write CSS custom properties on a
**parent** element, and children read them in `transform: calc(...)`. Changing a custom property on a parent forces a
style recalculation for every element inside it — the whole hero (title, shoe stack, dots, buttons, background) on Home,
on every animation frame while the pointer moves.

```js
/* index.html:838-851 — current (a smoothed rAF loop) */
  // Pointer parallax (smoothed)
  if (!reduce) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * .08; y += (ty - y) * .08;
      hero.style.setProperty('--px', x.toFixed(4)); hero.style.setProperty('--py', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .001 ? requestAnimationFrame(tick) : 0;
    };
    hero.addEventListener('pointermove', (e) => { ... });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }
```

```css
/* index.html:130 and :184 — current */
  .shoe-stage .parallax { position: absolute; inset: 0; transform: translate(calc(var(--px, 0) * 22px), calc(var(--py, 0) * 16px)); }
  .hero-bg { transform: translate(calc(var(--px, 0) * -10px), calc(var(--py, 0) * -8px)) scale(1.06); }
```

```js
/* product.html:521-529 — current */
  // A little pointer parallax on the plate
  if (!reduce) {
    plate.addEventListener('pointermove', (e) => {
      const r = plate.getBoundingClientRect();
      plate.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * 2);
      plate.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * 2);
    });
    plate.addEventListener('pointerleave', () => { plate.style.setProperty('--px', 0); plate.style.setProperty('--py', 0); });
  }
```

```css
/* product.html:98 and :113 — current */
  .plate { --px: 0; --py: 0; }
  #hero-img { position: absolute; inset: 0; transform: translate(calc(var(--px) * 10px), calc(var(--py) * 6px)); transition: transform .5s cubic-bezier(.2,.7,.2,1); }
```

## Target

Same motion, same distances, same smoothing — but each moving element gets its own `style.transform`, so only those
elements are touched.

- Home: `.shoe-stage .parallax` moves `x * 22px, y * 16px`; `.hero-bg` moves `x * -10px, y * -8px` and keeps `scale(1.06)`.
- Product: `#hero-img` moves `px * 10px, py * 6px`, keeping its existing `transition: transform .5s cubic-bezier(.2,.7,.2,1)`
  (that transition is what smooths it there). `#hero-img` also uses the separate `translate` property for the swap
  (`product.html:115-117`) — do not touch `translate`.

## Repo conventions to follow

- Elements are looked up once with `document.querySelector` / `getElementById` near the top of the page script
  (e.g. `index.html:701`: `const hero = document.getElementById('hero'), stage = document.getElementById('stage');`).
- Number formatting in this loop uses `.toFixed(4)`; for pixels use `.toFixed(2)`.

## Steps

1. `index.html`, inside the `if (!reduce) {` block at line 839, before `let tx = 0 ...`, add:
   `const par = document.querySelector('.shoe-stage .parallax'), bg = document.querySelector('.hero-bg');`
2. `index.html:843` — replace
   `hero.style.setProperty('--px', x.toFixed(4)); hero.style.setProperty('--py', y.toFixed(4));`
   with
   ``par.style.transform = `translate(${(x * 22).toFixed(2)}px, ${(y * 16).toFixed(2)}px)`; bg.style.transform = `translate(${(x * -10).toFixed(2)}px, ${(y * -8).toFixed(2)}px) scale(1.06)`;``
3. `index.html:130` — change `.shoe-stage .parallax`'s transform to `transform: none;` (JS sets it).
4. `index.html:184` — change `.hero-bg` to `.hero-bg { transform: scale(1.06); }` (JS adds the translate).
5. `product.html`, inside the `if (!reduce) {` block at line 522, add first:
   `const img = document.getElementById('hero-img'), park = (px, py) => { img.style.transform = \`translate(${(px * 10).toFixed(2)}px, ${(py * 6).toFixed(2)}px)\`; };`
6. `product.html:525-526` — replace the two `setProperty` lines with
   `park(((e.clientX - r.left) / r.width - .5) * 2, ((e.clientY - r.top) / r.height - .5) * 2);`
7. `product.html:528` — replace the `pointerleave` body with `park(0, 0);`
8. `product.html:113` — change `#hero-img`'s `transform: translate(calc(var(--px) * 10px), calc(var(--py) * 6px));` to
   `transform: none;` (keep the rest of the rule, including its transition).
9. `product.html:98` — delete `.plate { --px: 0; --py: 0; }` only after confirming with a search that nothing else in
   `product.html` reads `--px` / `--py`. If something does, leave line 98 alone.

## Boundaries

- Do NOT touch the `mobile/` pages (they use `--px` for a different purpose, the swipe).
- Do NOT touch `#hero-img`'s `translate`, `--dx`, `.dragging` or `.leaving` rules.
- Do NOT change the smoothing factor (`.08`) or the distances.
- If the code doesn't match the excerpts, STOP and report.

## Verification

- **Mechanical**: load `index.html` and `product.html`; no console errors. Search both files: no `setProperty('--px'`.
- **Feel check**:
  - Home: move the pointer across the hero. The shoe drifts with the pointer, the background drifts the other way,
    exactly as before; leaving the hero eases both back to centre.
  - Product: the shoe drifts on the plate and eases back on leave; swiping or pressing ‹ › still slides it.
  - DevTools → Performance, record 3 seconds of pointer movement over the Home hero: "Recalculate style" entries
    touch a handful of elements per frame, not the whole hero.
  - Rendering → `prefers-reduced-motion: reduce`: no parallax at all (the `if (!reduce)` guard is unchanged).
- **Done when**: neither file writes `--px` / `--py` from pointer events, and the motion looks identical.
