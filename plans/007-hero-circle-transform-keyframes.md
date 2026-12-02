# 007 — Animate the Home hero circle's entrance with transform keyframes

- **Status**: DONE
- **Commit**: 7a213e0 (plus the uncommitted second animation-review changes in the working tree)
- **Severity**: LOW
- **Category**: Performance
- **Estimated scope**: 1 file, about 25 lines

## Problem

On the first visit, the big circle behind the Home hero shoe rises and grows into place. It does this by animating
three registered custom properties (`@property --m-rotate`, `--m-scale`, `--m-ty`) that feed a `transform: calc(...)`.
Animated custom properties run on the main thread and repaint every frame, at the moment the page is busiest (fonts,
images and scripts are still loading), so the entrance can stutter. It only plays on the first Home visit of a session
(`.hero-played .depth-shape { animation: none; }`).

```css
/* index.html:106-118 — current */
  @property --m-rotate { syntax: '<number>'; initial-value: 0; inherits: false; }
  @property --m-scale  { syntax: '<number>'; initial-value: 1; inherits: false; }
  @property --m-ty     { syntax: '<number>'; initial-value: 0; inherits: false; }
  .depth-shape {
    position: relative; width: 449.288px; height: 449.288px; flex-shrink: 0;
    border-radius: 224.644px;
    transform-origin: 50% 50%;
    transform: translateY(calc(var(--m-ty) * 1px)) rotate(calc(var(--m-rotate) * 1rad)) scale(var(--m-scale));
    --m-rotate: 0; --m-scale: 1.2; --m-ty: 0;
    animation: /* the circle rises and grows into place (it used to spin a quarter turn; now the shoe makes the entrance) */
      ds-scale  .969247s linear both,
      ds-ty     .969247s linear both,
      ds-fade   .969247s linear both;
  }
```

```css
/* index.html:283-303 — current keyframes */
  @keyframes ds-rotate { ... }   /* no longer used */
  @keyframes ds-ty {
    0%      { --m-ty: 116; animation-timing-function: cubic-bezier(.07,.97,.58,1); }
    92.555% { --m-ty: 0; }
    100%    { --m-ty: 0; }
  }
  @keyframes ds-scale {
    0% { --m-scale: 1; } 10.317% { --m-scale: 1.033087; } 20.635% { --m-scale: 1.063474; }
    30.952% { --m-scale: 1.091528; } 41.269% { --m-scale: 1.1172; } 51.586% { --m-scale: 1.140303; }
    61.904% { --m-scale: 1.160524; } 72.221% { --m-scale: 1.177408; } 82.538% { --m-scale: 1.190298; }
    92.555% { --m-scale: 1.198065; } 100% { --m-scale: 1.2; }
  }
  @keyframes ds-fade { ... opacity ... }   /* fine as it is */
```

## Target

The same motion, the same timings, using the individual `translate` and `scale` properties (which the compositor can
animate) instead of custom properties. The resting state stays `scale 1.2`, no translate, no rotation.

```css
/* target */
  .depth-shape {
    position: relative; width: 449.288px; height: 449.288px; flex-shrink: 0;
    border-radius: 224.644px;
    transform-origin: 50% 50%;
    scale: 1.2;
    animation: /* the circle rises and grows into place */
      ds-scale  .969247s linear both,
      ds-ty     .969247s linear both,
      ds-fade   .969247s linear both;
  }
  @keyframes ds-ty {
    0%      { translate: 0 116px; animation-timing-function: cubic-bezier(.07,.97,.58,1); }
    92.555% { translate: 0 0; }
    100%    { translate: 0 0; }
  }
  @keyframes ds-scale {
    0% { scale: 1; } 10.317% { scale: 1.033087; } 20.635% { scale: 1.063474; }
    30.952% { scale: 1.091528; } 41.269% { scale: 1.1172; } 51.586% { scale: 1.140303; }
    61.904% { scale: 1.160524; } 72.221% { scale: 1.177408; } 82.538% { scale: 1.190298; }
    92.555% { scale: 1.198065; } 100% { scale: 1.2; }
  }
```

## Repo conventions to follow

- `index.html` keeps the hero's CSS in its own `<style>` block; the reduced-motion block at `index.html:304-311`
  already sets `.depth-shape { animation: none; }`, and `.hero-played .depth-shape { animation: none; }` (line 314)
  skips it on return visits. Both keep working unchanged.

## Steps

1. Search `index.html` for `--m-rotate`, `--m-scale`, `--m-ty`. If they appear anywhere other than lines 106-118 and
   283-297 (for example set from JavaScript), STOP and report.
2. Delete the three `@property` lines (106-108).
3. In `.depth-shape`, replace the `transform: translateY(...) rotate(...) scale(...);` line and the
   `--m-rotate: 0; --m-scale: 1.2; --m-ty: 0;` line with `scale: 1.2;`.
4. Replace the bodies of `@keyframes ds-ty` and `@keyframes ds-scale` with the target versions above.
5. Delete the unused `@keyframes ds-rotate { ... }` block.

## Boundaries

- Do NOT change `ds-fade`, the durations, the `.tint`/`.tex` children, or the reduced-motion and `.hero-played` rules.
- Do NOT change markup.

## Verification

- **Mechanical**: load `index.html` in a fresh tab (new session, so the entrance plays); no console errors.
- **Feel check**:
  - The circle fades in, rises about 116px and grows from 1 to 1.2, exactly as before, and rests at the same size.
  - DevTools → Animations at 10%: `ds-ty` eases out on the same curve; the scale growth is smooth.
  - DevTools → Performance during load: the circle's animation no longer shows per-frame "Recalculate style" for
    custom properties.
  - Reload in the same session: no entrance (`.hero-played`). Reduced motion: no entrance.
- **Done when**: no `@property` and no `--m-*` remain in `index.html`, and the entrance looks identical.
