# 002 — Add press feedback to the main buttons

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: MEDIUM
- **Category**: Physicality & origin
- **Estimated scope**: 7 files, about 12 small edits

## Problem

The site's most important buttons don't react when pressed, while small icon buttons do (for example
`.heart:active { transform: scale(.92); }`, `.chip:active { transform: scale(.96); }`). Pressing "Add to bag",
"Checkout" or "Place order" feels dead compared to a heart. The buttons without press feedback:

| Button | File:line of the rule that holds its `transition` | Current `transition` |
| --- | --- | --- |
| Product "Add to bag" `.bag` | `product.html:217-218` | `background .3s, color .3s, border-color .3s, filter .2s, box-shadow .2s, transform .2s` |
| Product size options `.s-opt` | `product.html:209` | `background .25s, color .25s, border-color .25s, box-shadow .25s` |
| Product ‹ › arrows `.pn-btn` | `product.html:121-123` | `background .2s, transform .2s` |
| Home hero button `.hero-cta` | `index.html:92-98` | `transform .2s, background-color .9s ease, filter .2s` |
| Home card button `.btn-sm` | `index.html:346-351` | none |
| Bag "Checkout" `.b-go` | `cart.html:140-141` | `background .2s, transform .2s` |
| Checkout "Place order" `.place` | `checkout.html:108` | `transform .2s, box-shadow .2s, filter .2s` |
| Back arrow `.back-btn` | `css/vanz.css:85-89` | `transform .2s` |
| Phone dark buttons `.btn-black` | `css/m.css:152` | `background .2s` |
| Phone "Add to bag" `.cta.ready` | `mobile/shoe.html:105` | `filter .2s` |
| Phone sheet "View bag" `.sheet .go` | `mobile/shoe.html:107` | `filter .2s` |
| Phone "Checkout" `#go` | `mobile/bag.html:43` | `transform .2s, box-shadow .2s, filter .2s` |
| Phone "Place order" `#buy` | `mobile/payment.html:47` | `transform .2s, box-shadow .2s, filter .2s` |

## Target

Press = `scale: .97` on `:active`, transitioned with `scale 160ms cubic-bezier(0.23, 1, 0.32, 1)`.

Use the **individual `scale` property**, not `transform`. Several of these buttons already lift on hover with
`transform: translateY(-2px)` (inside `@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)`
blocks). `scale` composes with `transform`, so the lift and the press work together and no hover rule needs to change.

Keep the press under reduced motion: it is feedback, not movement across the page.

```css
/* target pattern, per button */
.bag { transition: background .3s, color .3s, border-color .3s, filter .2s, box-shadow .2s, transform .2s, scale .16s cubic-bezier(0.23, 1, 0.32, 1); }
.bag:active { scale: .97; }
```

## Repo conventions to follow

- Press rules sit right after the element's other state rules, on one line, e.g. `cart.html` has
  `.b-heart:active, .b-rm:active { transform: scale(.92); }`.
- Each page keeps its own styles in its `<style>` block; shared phone styles live in `css/m.css`, shared desktop styles
  in `css/vanz.css`.
- If plan 006 has already run, write `var(--ease-out)` instead of `cubic-bezier(0.23, 1, 0.32, 1)`.

## Steps

For each row, (a) append `, scale .16s cubic-bezier(0.23, 1, 0.32, 1)` to the end of the existing `transition`
value (or add `transition: scale .16s cubic-bezier(0.23, 1, 0.32, 1);` where there is none), and (b) add a
`:active { scale: .97; }` rule directly after that rule.

1. `product.html:218` — `.bag` transition: append the scale entry. Add `.bag:active { scale: .97; }` after line 218.
2. `product.html:209` — `.s-opt` transition: append the scale entry. Add `.s-opt:active { scale: .97; }`.
3. `product.html:121-123` — `.pn-btn` transition: append the scale entry. Add `.pn-btn:active { scale: .94; }`
   (round icon button: a touch deeper, matching `.cw-arrow:active { transform: scale(.94); }` at `index.html:263`).
4. `index.html:92-98` — `.hero-cta` transition: append the scale entry. Add `.hero-cta:active { scale: .97; }`.
5. `index.html:346-351` — `.btn-sm`: add `transition: scale .16s cubic-bezier(0.23, 1, 0.32, 1);` inside the rule, but
   first check line 352 onwards for another `.btn-sm` transition; if one exists, append to it instead. Add
   `.btn-sm:active { scale: .97; }`.
6. `cart.html:141` — `.b-go` transition: append the scale entry. Add `.b-go:active { scale: .97; }`.
7. `checkout.html:108` — `.place` transition: append the scale entry. Add `.place:active { scale: .97; }`.
8. `css/vanz.css:85-89` — `.back-btn` transition: append the scale entry. Add `.back-btn:active { scale: .94; }`.
9. `css/m.css:152` — `.btn-black` transition: append the scale entry. Add `.btn-black:active { scale: .97; }`.
10. `mobile/shoe.html:105` — `.cta.ready` transition: append the scale entry. Add `.cta.ready:active { scale: .97; }`.
11. `mobile/shoe.html:107` — `.sheet .go` transition: append the scale entry. Add `.sheet .go:active { scale: .97; }`.
12. `mobile/bag.html:43` — `#go` and `mobile/payment.html:47` — `#buy`: append the scale entry to each; these are also
    `.btn-black` (step 9), and their own rule wins, so they need it too. No extra `:active` rule needed (step 9 covers them).

## Boundaries

- Do NOT use `transform` for the press (it would cancel the hover lifts).
- Do NOT change hover rules, colours, sizes or markup.
- Do NOT add press feedback to buttons that already have it (anything with an existing `:active` rule).
- If a `transition` value doesn't match the table, STOP and report.

## Verification

- **Mechanical**: open each page; no console errors.
- **Feel check**: with a mouse, press and hold each button:
  - It sinks to 97% immediately (about a sixth of a second) and comes back on release.
  - On buttons that lift on hover (`.b-go`, `.place`, `#go`, `#buy`, `.hero-cta`), the lift stays while the button
    shrinks, nothing jumps.
  - DevTools → Animations at 10%: the press starts fast and has no overshoot.
  - On a phone (or touch emulation) tapping gives the same brief press.
- **Done when**: every button in the table has an `:active` rule with `scale`, and its transition includes `scale .16s`.
