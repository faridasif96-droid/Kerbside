# 011 — Slide the remaining pairs up when one is removed (Cart, Checkout, phone Bag)

- **Status**: DONE (Cart and phone Bag; Checkout dropped, see the note below)
- **Commit**: 9fd95c1 (plus the uncommitted interface-review fixes in the working tree; line numbers are from that tree)
- **Severity**: MEDIUM
- **Category**: Missed opportunities (a state change that teleports)
- **Estimated scope**: 3 files, about 20 lines each

> **Note added when this plan was run:** Checkout's remove control is a link to the Cart
> (`<a class="i-rm" href="cart.html">`, checkout.html:351), and no element on that page has a `data-rm` attribute, so
> the in-place removal handler at checkout.html:399-416 never runs and nothing collapses there. Step 2 was not applied.

## Problem

Removing a pair slides its row out over 260ms (class `leaving`), then the bag changes and the page redraws. At that
moment every row below, and everything after the list, **jumps up instantly** by the removed row's height. The eye is
following the row that left; the rest of the list teleports into the gap.

`vanzBag.removeAt(i)` (in `js/bag.js:42-45`) calls `render()`, which dispatches the `vanzbag` event **synchronously**
(`js/bag.js:261`), and each page redraws in that listener. So positions can be measured right before `removeAt` and
right after it returns.

```js
/* cart.html:337-342 — current (desktop Cart; the list is rebuilt with innerHTML in draw(), cart.html:303) */
      if (rm) {
        // the card slides out before the pair leaves the cart
        const i = +rm.dataset.rm, card = rm.closest('.b-item');
        if (card && !matchMedia('(prefers-reduced-motion: reduce)').matches) { card.classList.add('leaving'); setTimeout(() => vanzBag.removeAt(i), 260); }
        else vanzBag.removeAt(i);
      }
```

```js
/* checkout.html:405-415 — current (desktop Checkout; drawItems() rebuilds #items with innerHTML, checkout.html:343) */
      const go = () => {
        vanzBag.removeAt(i);
        const b = vanzBag.items();
        if (!b.length) { location.href = 'cart.html'; return; }
        if (b[0].id !== id) {
          try { sessionStorage.setItem('vanz-co-form', JSON.stringify(Object.fromEntries(fields.map((f) => [f.id, f.value])))); } catch (err) {}
          location.replace('checkout.html'); return;
        }
        busy = false;
      };
      if (reduce) go(); else { row.classList.add('leaving'); setTimeout(go, 260); }
```

```js
/* mobile/bag.html:316-321 — current (phone Bag; draw() rebuilds the cards as absolutely positioned .gen elements and
   moves .sum, .m-foot and .m-nav by setting style.top, mobile/bag.html:248-256) */
    if (rm) {
      // the pair slides out before it's taken from the bag
      const i = +rm.dataset.rm, gone = [...scr.querySelectorAll('.b-card')][i];
      if (gone && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gone.classList.add('leaving'); setTimeout(() => vanzBag.removeAt(i), 260);
      } else vanzBag.removeAt(i);
    }
```

(The phone Details page, `mobile/payment.html:214-220`, navigates away after removing, so it has no collapse and is
out of scope here.)

## Target

A FLIP slide, the same technique the Shop sort already uses:

1. Right before `removeAt`, record the on-screen position of every element that may move, under a **key** that
   survives the redraw.
2. Call `removeAt` (the page redraws synchronously).
3. For each element that now exists under the same key, compute how far it moved and play
   `translate: <old − new>` → `translate: 0 0`.

Values:
- Duration **250ms**, easing **`cubic-bezier(0.23, 1, 0.32, 1)`** (this is `--ease-out`; the Web Animations API
  `easing` option cannot read `var()`, so the literal is required — same as `shop.html:226`).
- Animate only the individual `translate` property. Rows already use `transform` for the slide-out and hover lift;
  `translate` stays independent of those.
- Divide the measured pixel deltas by the page scale: `window.kbZoom || 1` on desktop (set by `js/device.js`),
  `mZoom()` on the phone (defined in `js/m.js:41`). `getBoundingClientRect()` returns scaled screen pixels, while
  `translate` is in the page's own pixels.
- Reduced motion: skip the slide entirely (the existing code already skips the slide-out).
- Elements that exist only after the redraw (no key match) are not animated.

Shared helper for Cart and the phone Bag (Checkout uses a position-matched version, see step 2). Copy it into those two pages, inside the script that handles removal, above the click
handler):

```js
  // the pairs left behind slide up into the gap instead of jumping (FLIP: measure, change, play the difference)
  const settle = (els, keyOf, change, scale) => {
    const before = new Map(els().map((el) => [keyOf(el), el.getBoundingClientRect()]));
    change();
    const k = scale() || 1;
    els().forEach((el) => {
      const b = before.get(keyOf(el)); if (!b) return;
      const r = el.getBoundingClientRect(), dx = (b.left - r.left) / k, dy = (b.top - r.top) / k;
      if (dx || dy) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
  };
```

## Repo conventions to follow

- Exemplar: the sort FLIP at `shop.html:218-227` (`flip(els, change)`): same duration, same literal curve, same
  `translate` keyframes, same division by `window.kbZoom`.
- Reduced motion is checked with `matchMedia('(prefers-reduced-motion: reduce)').matches` at the call site, as the
  current removal code already does.

## Steps

1. **cart.html** — add the `settle` helper above `$('b-list').addEventListener('click', …)` (cart.html:335). Then in
   the removal branch replace `setTimeout(() => vanzBag.removeAt(i), 260);` with:
   ```js
   setTimeout(() => settle(
     () => [...document.querySelectorAll('#b-list .b-item')],
     (el) => el.dataset.id + '|' + el.dataset.size,
     () => vanzBag.removeAt(i),
     () => window.kbZoom), 260);
   ```
   Leave the reduced-motion `else vanzBag.removeAt(i);` as it is. The key `data-id|data-size` is unique per row
   because the bag merges identical pairs.

2. **checkout.html** — checkout rows have no data attributes, so they are matched by position instead of by key,
   and this page does **not** need the `settle` helper. In `go()` (checkout.html:405), replace its first line
   `vanzBag.removeAt(i);` with exactly:
   ```js
        const rowsOld = [...document.querySelectorAll('#items .item')];
        const after = [...document.querySelectorAll('.summary > #items ~ *')]; // hr, breakdown, Place order, notes: same elements before and after
        const oldRect = new Map([...rowsOld.map((el, j) => ['row' + j, el.getBoundingClientRect()]), ...after.map((el) => [el, el.getBoundingClientRect()])]);
        vanzBag.removeAt(i);
        if (!reduce) {
          const k = window.kbZoom || 1;
          const play = (el, b) => { if (!b) return; const r = el.getBoundingClientRect(), dy = (b.top - r.top) / k;
            if (dy) el.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); };
          // new row j sat at old index j (before the gap) or j + 1 (after it)
          [...document.querySelectorAll('#items .item')].forEach((el, j) => play(el, oldRect.get('row' + (j < i ? j : j + 1))));
          after.forEach((el) => play(el, oldRect.get(el)));
        }
   ```
   Keep the rest
   of `go()` (the redirect checks and `busy = false;`) unchanged after these lines. The redirects (`location.href`,
   `location.replace`) still happen when they apply; the animation simply doesn't matter then.

3. **mobile/bag.html** — add the `settle` helper above `scr.addEventListener('click', …)` (mobile/bag.html:313). In
   the removal branch replace `setTimeout(() => vanzBag.removeAt(i), 260);` with:
   ```js
   setTimeout(() => settle(
     () => [...scr.querySelectorAll('.b-card'), ...scr.querySelectorAll('.sum'), scr.querySelector('.m-foot')].filter(Boolean),
     (el) => el.classList.contains('b-card') ? el.dataset.id + '|' + el.dataset.size : el,
     () => vanzBag.removeAt(i),
     () => mZoom()), 260);
   ```
   `.sum` elements and `.m-foot` persist across the redraw (only `.gen` elements are recreated), so they key by
   identity. Do **not** include `.m-nav`: it is fixed to the bottom of the screen frame and sliding it would look wrong.
   When the bag goes from two pairs to one, the phone layout switches to the one-pair design (quantity and heart move
   under the card): those new controls have no key and simply appear, which is expected.

## Boundaries

- Do NOT change the slide-out itself (`.leaving` rules, the 260ms timeout) — plan 012 retunes its easing separately.
- Do NOT change `js/bag.js`, `draw()`, `drawItems()` or the markup they build.
- Do NOT animate on quantity changes or Undo; only on removal.
- Do NOT add dependencies.
- If the "current" code above doesn't match what you find, STOP and report.

## Verification

- **Mechanical**: open each page with 3 pairs in the bag (set
  `localStorage['vanz-bag'] = '[{"id":"red","size":"M 8 / W 9.5","qty":1},{"id":"green","size":"M 8 / W 9.5","qty":1},{"id":"purple","size":"M 8 / W 9.5","qty":1}]'`
  and reload). Console: no errors.
- **Feel check**:
  - Remove the **first** pair: it slides out, then the two below glide up into its place; nothing jumps.
  - Remove the **middle** pair: the pair above stays still, the one below glides up. On Checkout, the totals, the hr and
    the Place order button glide up with it.
  - Remove the last remaining pair: Cart shows the empty state; Checkout goes back to Cart; phone Bag shows the empty
    state. No errors.
  - Remove two pairs quickly in a row: the second removal starts from wherever the rows are; nothing flashes.
  - In DevTools, Animations panel at 10%: each row moves straight up, at the same speed as its neighbours, and ends
    exactly in place (no 1px settle at the end).
  - Desktop at a 1280px-wide window (the page is scaled to 0.888): the glide distance still matches the gap (no
    overshoot or short stop). That is what the `kbZoom` division is for.
  - Reduced motion on: removal is instant, with no slide-out and no glide.
- **Done when**: on all three pages, removing a pair leaves no instant jump in anything that stays on screen.
