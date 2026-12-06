# 012 — Put the "remove a pair" slide-out on the strong ease-out curve, and make it quicker

- **Status**: DONE
- **Commit**: 9fd95c1 (plus the uncommitted interface-review fixes in the working tree; line numbers are from that tree)
- **Severity**: LOW
- **Category**: Easing & duration
- **Estimated scope**: 4 files, 2 small edits each

> **Note:** on Checkout the slide-out and its timer (checkout.html:195, :415) belong to a removal handler that never
> runs (its remove control is a link to the Cart; see plan 011). Editing them is harmless but changes nothing visible.

## Problem

When you remove a pair, its row slides right and fades out. The slide uses the browser's built-in `ease`, which is
weak and starts slowly, at 250–260ms. An exit should start moving at once and finish faster than an entrance (the
rows enter in 400–600ms on `--ease-out`).

```css
/* cart.html:158-159 — current */
  .b-item { position: relative; overflow: hidden; padding: 20px 24px 20px 20px !important; border: 0; border-radius: 20px;
    background: color-mix(in srgb, var(--m) 5%, var(--dk-page, #f7f7f4)); transition: transform .26s ease, opacity .26s ease, box-shadow .25s; }
```

```css
/* checkout.html:194-195 — current */
  .items .item { overflow: hidden; gap: 12px; padding: 10px 6px 10px 10px; border-radius: 16px; background: color-mix(in srgb, var(--m) 6%, var(--dk-page, #f7f7f4));
    transition: opacity .25s ease, transform .25s ease; }
```

```css
/* mobile/bag.html:108 — current */
  .b-card { transition: transform .26s ease, opacity .26s ease; }
```

```css
/* mobile/payment.html:62 — current */
  .leaving { transition: opacity .25s ease, transform .25s ease; opacity: 0; transform: translateX(30px); }
```

Each page waits for the slide with a matching timer before removing the pair:

```js
/* cart.html:341 */          ... card.classList.add('leaving'); setTimeout(() => vanzBag.removeAt(i), 260); }
/* checkout.html:415 */      if (reduce) go(); else { row.classList.add('leaving'); setTimeout(go, 260); }
/* mobile/bag.html:320 */    gone.classList.add('leaving'); setTimeout(() => vanzBag.removeAt(i), 260);
/* mobile/payment.html:218 */ else { card.classList.add('leaving'); setTimeout(go, 260); }
```

## Target

- Slide-out: **200ms** on **`var(--ease-out)`** (`cubic-bezier(0.23, 1, 0.32, 1)`, defined in `css/theme.css:27`),
  for both `transform` and `opacity`. Keep any other property in the list (the Cart's `box-shadow .25s`) as it is.
- The removal timers wait **200ms** instead of 260ms, so the pair leaves the bag as the slide ends.

```css
/* cart.html:159 — target (the transition part only; keep the rest of the line) */
  transition: transform .2s var(--ease-out), opacity .2s var(--ease-out), box-shadow .25s;
/* checkout.html:195 — target */
    transition: opacity .2s var(--ease-out), transform .2s var(--ease-out); }
/* mobile/bag.html:108 — target */
  .b-card { transition: transform .2s var(--ease-out), opacity .2s var(--ease-out); }
/* mobile/payment.html:62 — target */
  .leaving { transition: opacity .2s var(--ease-out), transform .2s var(--ease-out); opacity: 0; transform: translateX(30px); }
```

## Repo conventions to follow

- All curves are tokens in `css/theme.css:26-31`; write `var(--ease-out)`, never a literal curve, in CSS.
- Exemplar of an exit on the token: `css/m.css:78` and nearby header rules use `var(--ease-out)`.

## Steps

1. `cart.html:159`: in `transition: transform .26s ease, opacity .26s ease, box-shadow .25s;` change both `.26s ease`
   to `.2s var(--ease-out)`.
2. `checkout.html:195`: change `transition: opacity .25s ease, transform .25s ease;` to
   `transition: opacity .2s var(--ease-out), transform .2s var(--ease-out);`.
3. `mobile/bag.html:108`: replace the line with the target above.
4. `mobile/payment.html:62`: replace the line with the target above.
5. In the four removal handlers listed in **Problem** (cart.html:341, checkout.html:415, mobile/bag.html:320,
   mobile/payment.html:218), change the timer's `260` to `200`. If plan 011 has already been applied, the
   `setTimeout(…, 260)` in cart.html and mobile/bag.html now wraps a `settle(…)` call over several lines; change the
   `260` that closes that `setTimeout`.

## Boundaries

- Do NOT change the distance of the slide (`translateX(60px)`, `30px`, `40px`) or the `.leaving` end states.
- Do NOT change the reduced-motion rules (cart.html:189, checkout.html:220, css/m.css:25); they already turn these
  transitions off.
- Do NOT change hover transitions or anything else on these rows.
- If a line doesn't match the "current" code above, STOP and report.

## Verification

- **Mechanical**: `grep -n "\.26s ease\|\.25s ease" cart.html checkout.html mobile/bag.html mobile/payment.html` lists
  none of the four rules above; `grep -n "260)" ...` finds no removal timer.
- **Feel check**: with two pairs in the bag, remove one on each page.
  - The row starts moving the instant you press remove and is gone in about a fifth of a second.
  - In DevTools, Animations panel at 10%: the row covers most of its distance in the first third of the slide, then
    eases into place; the pair is taken out of the list just as the fade ends (no frozen, invisible row lingering, and
    no row vanishing before it has faded).
  - Reduced motion on: removal is instant, as before.
- **Done when**: all four slide-outs run 200ms on `var(--ease-out)` and every removal timer is 200ms.
