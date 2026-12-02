# 009 — Slide cards to their new places when you sort (Shop and Search)

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: LOW (missed opportunity — additive)
- **Category**: Missed opportunities
- **Estimated scope**: 2 files, about 20 lines each

## Problem

On Shop and Search, choosing a sort reorders the cards by setting the CSS `order` of each card. The cards teleport:
you can't tell where your pair went, and the grid flashes into a new arrangement.

```js
/* shop.html:216-221 — current (Sort is a <select>) */
    sortSel.addEventListener('change', () => {
      mode = +sortSel.value;
      sortBtn.dataset.mode = mode;
      const order = VANZ_PRODUCTS.map((p, i) => i).sort((a, b) => MODES[mode][1](VANZ_PRODUCTS[a], VANZ_PRODUCTS[b]) || a - b);
      order.forEach((idx, pos) => { cards[idx].style.order = pos; });
    });
```

```js
/* search.html:283-292 — current (Sort is a button; sortNow also runs on every keystroke from run()) */
  sortNow = () => {
    const key = (i) => mode === 1 ? P[i].price : mode === 2 ? -P[i].price : (cards[i].classList.contains('miss') ? 1 : 0);
    P.map((p, i) => i).sort((a, b) => key(a) - key(b) || a - b).forEach((idx, pos) => { cards[idx].style.order = pos; });
  };
  sortBtn.addEventListener('click', () => {
    mode = (mode + 1) % MODES.length;
    ...
    sortNow();
  });
```

## Target

A FLIP slide on **sort only**: record each card's position, apply the new order, then animate each card from its old
position to the new one with the Web Animations API, animating only the individual `translate` property (cards
already use `transform` for their hover lift, so `translate` keeps the two independent).

- Duration 250ms, easing `cubic-bezier(0.23, 1, 0.32, 1)` (WAAPI needs the literal curve; `var()` does not work in
  the `easing` option).
- On Search, typing must **not** animate: `sortNow()` runs from `run()` on every keystroke, so only the Sort button
  click uses the slide.
- Reduced motion: no slide (just reorder).
- A second sort while cards are moving: cancel running slides first, then measure (so it restarts from where the
  cards visually are — `getAnimations()` + `cancel()` before measuring is fine for a 250ms slide).

```js
/* target helper, defined once per page near the sort code */
  const reduceSort = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flip = (els, change) => {
    if (reduceSort) { change(); return; }
    els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    const before = els.map((el) => el.getBoundingClientRect());
    change();
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect(), dx = before[i].left - r.left, dy = before[i].top - r.top;
      if (dx || dy) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }],
        { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
  };
```

## Repo conventions to follow

- Each page's script is a plain IIFE in the page; helpers are `const` arrow functions next to their use
  (e.g. `shop.html:216` area).
- Reduced motion is read with `matchMedia('(prefers-reduced-motion: reduce)').matches` (e.g. `product.html`'s `reduce`).

## Steps

1. `shop.html`: paste the helper above just before `sortSel.addEventListener('change', ...)` (line 216). Change the
   handler's last line `order.forEach((idx, pos) => { cards[idx].style.order = pos; });` to
   `flip(cards, () => order.forEach((idx, pos) => { cards[idx].style.order = pos; }));`.
2. `search.html`: paste the helper just before `sortNow = () => {` (line 283). Leave `sortNow` itself unchanged. In the
   `sortBtn` click handler, change the final `sortNow();` to `flip(cards, sortNow);`.

## Boundaries

- Do NOT animate on typing, on filter chips, or on page load.
- Do NOT use `transform` in the animation (it would fight the hover lift).
- Do NOT change sort logic, labels or markup.

## Verification

- **Mechanical**: both pages load with no console errors.
- **Feel check**:
  - Shop: switch Sort to "Price ↑", then "Price ↓", then "Featured". Each card glides to its new place in about a
    quarter of a second; no card flashes or jumps first.
  - Change the sort twice quickly: cards don't jump back to an old position before moving.
  - Search: type "high" — results still update instantly with no sliding. Then press the Sort button: cards glide.
  - Hover a card while it is still moving: its lift still works.
  - DevTools → Animations at 10%: only `translate` animates.
  - Rendering → `prefers-reduced-motion: reduce`: sorting reorders instantly.
- **Done when**: both sort controls slide the cards, and nothing else in either page animates differently.
