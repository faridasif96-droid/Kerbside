// Kerbside skate tricks: the home hero's shoe rides in on a skateboard (desktop index.html and mobile/index.html).
// One engine, set up by each page with its own elements and measurements:
//   const sk = KerbSkate({ ... });  sk.play('kickflip')  ->  a Promise that resolves when the ride is over
// Tricks: kickflip, heelflip, shoveit, manual, grind (the board grinds down the circle's rim), and 'roll' (a quick roll-in
// used when the shoe changes). Everything is drawn with the Web Animations API, so a new ride cleanly replaces the last one.
(function () {
  const D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const n = (v) => Math.round(v * 100) / 100; // CSS can't read numbers like 6e-15, so every value is rounded
  // turning an element about its own origin, but making it look like it turned about a pivot that sits (vx, vy) away
  const pivot = (vx, vy, deg) => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return [vx - (c * vx - s * vy), vy - (s * vx + c * vy)]; };

  // A pose says where the rider is at a moment (t: 0..1 of the ride):
  //   x, y  the board's wheels relative to where they come to rest (y grows downwards)
  //   r     the whole rider's tilt (degrees, about the wheels)      h   how high the shoe floats above the board (a pop)
  //   sr    extra shoe tilt                                         sq  landing squash (1 = full, negative = stretch)
  //   bx,by the board's offset from under the shoe                  br  extra board tilt      rx, ry  board flips
  //   bo    board opacity    g  grinding (no ground shadow)         e   easing from this pose to the next
  const P = (t, o) => Object.assign({ t, x: 0, y: 0, r: 0, h: 0, sr: 0, sq: 0, bx: 0, by: 0, br: 0, rx: 0, ry: 0, bo: 1, g: 0, e: 'linear' }, o);
  const ROLL = 'cubic-bezier(.2, .75, .3, 1)', SETTLE = 'cubic-bezier(.3, 0, .2, 1)';
  const SPEED = .67; // every trick runs at two thirds of its written length (about 2s instead of 3s)

  // The flip tricks share one shape: roll in, pop, flip under the shoe, land back on the board, roll into place together,
  // board slides out. `flip` decides what the board does in the air.
  function flipTrick(far, u, flip) {
    return { dur: 3000, roll: .34, land: .63, poses: [
      P(0,   { x: -far, e: ROLL }),
      P(.34, { x: -110 * u, r: .5, e: SETTLE }),
      P(.42, { x: -98 * u, h: 112 * u, sr: -6, bx: -6 * u, by: -58 * u, br: -14, e: 'cubic-bezier(.33, 0, .67, 1)' }),
      P(.54, { x: -84 * u, h: 122 * u, sr: -3, bx: -6 * u, by: -70 * u, br: -3, ...flip, e: 'cubic-bezier(.5, 0, .9, .6)' }),
      P(.61, { x: -74 * u, h: 34 * u, ...flip, e: 'linear' }),
      P(.63, { x: -72 * u, sq: 1, ...flip, e: 'cubic-bezier(.25, .6, .3, 1)' }),
      P(.69, { x: -64 * u, h: 3 * u, sq: -.3, ...flip, e: 'cubic-bezier(.3, .4, .3, 1)' }),
      P(.82, { ...flip, e: 'linear' }),
      P(.88, { ...flip, e: 'cubic-bezier(.5, 0, .9, .4)' }),
      P(1,   { bx: 600 * u, by: 12 * u, bo: 0, ...flip }),
    ] };
  }
  const TRICKS = {
    kickflip: (far, u) => flipTrick(far, u, { rx: 360 }),
    heelflip: (far, u) => flipTrick(far, u, { rx: -360 }),
    shoveit:  (far, u) => flipTrick(far, u, { ry: 360 }),   // the board spins flat underneath
    // a manual: rides in balanced on the back wheels, nose up, then drops the nose and rolls into place
    manual: (far, u) => ({ dur: 2800, roll: .5, land: .6, poses: [
      P(0,   { x: -far, r: -9, e: ROLL }),
      P(.5,  { x: -60 * u, r: -9, e: 'cubic-bezier(.5, 0, .7, 1)' }),
      P(.6,  { x: -34 * u, r: 0, sq: .7, e: 'cubic-bezier(.25, .6, .3, 1)' }),
      P(.68, { x: -24 * u, sq: -.2, e: SETTLE }),
      P(.82, { e: 'linear' }),
      P(.88, { e: 'cubic-bezier(.5, 0, .9, .4)' }),
      P(1,   { bx: 600 * u, by: 12 * u, bo: 0 }),
    ] }),
    // a quick roll-in with a little hop, for when the shoe changes
    roll: (far, u) => ({ dur: 1700, roll: .5, land: .72, poses: [
      P(0,   { x: -far * .75, e: ROLL }),
      P(.55, { x: -40 * u, e: 'cubic-bezier(.3, 0, .3, 1)' }),
      P(.64, { x: -22 * u, h: 46 * u, sr: -4, e: 'cubic-bezier(.5, 0, .9, .6)' }),
      P(.72, { x: -10 * u, sq: .8, e: 'cubic-bezier(.25, .6, .3, 1)' }),
      P(.8,  { e: 'linear' }),
      P(.84, { e: 'cubic-bezier(.5, 0, .9, .4)' }),
      P(1,   { bx: 560 * u, by: 10 * u, bo: 0 }),
    ] }),
  };
  // the grind: roll in, ollie up onto the circle's rim, grind down it (sparks), pop out into place
  function grindTrick(far, u, rim) {
    const A = [132, 122, 112, 104, 97, 92], step = .26 / (A.length - 1);
    const start = rim(A[0]);
    const poses = [
      P(0,   { x: -far, e: ROLL }),
      P(.22, { x: start.x - 150 * u, e: 'cubic-bezier(.3, 0, .3, 1)' }),
      P(.3,  { x: start.x - 60 * u, y: Math.min(start.y, 0) - 70 * u, r: 18, e: 'cubic-bezier(.5, 0, .9, .6)' }),
    ];
    A.forEach((a, i) => { const p = rim(a); poses.push(P(.36 + i * step, { x: p.x, y: p.y, r: a - 90, g: 1, e: i === 0 ? 'linear' : 'linear' })); });
    poses.push(
      P(.68, { x: -24 * u, y: -86 * u, r: -6, e: 'cubic-bezier(.5, 0, .9, .6)' }),
      P(.76, { x: -8 * u, sq: 1, e: 'cubic-bezier(.25, .6, .3, 1)' }),
      P(.82, { h: 3 * u, sq: -.3, e: SETTLE }),
      P(.88, { e: 'cubic-bezier(.5, 0, .9, .4)' }),
      P(1,   { bx: 600 * u, by: 12 * u, bo: 0 }),
    );
    return { dur: 3600, roll: .22, land: .76, grind: [.36, .36 + step * (A.length - 1)], poses };
  }

  window.KerbSkate = function (o) {
    // o.shoe(): the shoe element to move   o.board, o.shadow, o.dust (its <i> puffs), o.sparks (a box for sparks)
    // o.shoeOrigin: [x, y] the shoe element's transform origin   o.circle: { cx, cy, r }   all in the stage's own pixels
    // o.far: how far left it starts   o.unit: size of the moves (1 = desktop)   o.boardBase: the board's resting lean (deg)
    // o.shoeScale: the shoe's own scale (kept while squashing)   o.perspective: for the flips
    // o.host: gets the class 'skating' while a ride runs   o.boardBase may change per shoe (it's read on every play)
    let running = [], timer = 0;
    const wheels = [...o.board.querySelectorAll('.wheel')], streaks = o.board.querySelector('.streaks');
    const stop = () => { running.forEach((a) => a.cancel()); running = []; clearTimeout(timer); if (o.host) o.host.classList.remove('skating'); };
    const anim = (el, kf, opt) => { const a = el.animate(kf, opt); running.push(a); return a; };

    function play(name, opts = {}) {
      stop();
      const shoe = o.shoe(); if (!shoe) return Promise.resolve();
      if (o.host) o.host.classList.add('skating'); // the page pauses the shoe's idle float while it rides, so it stays on the board
      const u = o.unit || 1, far = o.far || 820;
      // where things are at rest (the page has already placed the board under this shoe's sole)
      // (the board is an SVG, which has no offsetLeft/offsetWidth: read its laid-out box from its styles)
      const bs = getComputedStyle(o.board), bL = parseFloat(bs.left), bT = parseFloat(bs.top), bW = parseFloat(bs.width), bH = parseFloat(bs.height);
      const cx = bL + bW / 2, cy = bT + bH * (71 / 64);          // the wheels' contact point at rest
      const bo = [bL + bW / 2, bT + bH / 2];                     // the board's own origin (its centre)
      const so = o.shoeOrigin;
      const rim = (deg) => ({ x: o.circle.cx + o.circle.r * Math.cos(deg * D2R) - cx, y: o.circle.cy + o.circle.r * Math.sin(deg * D2R) - cy });
      const T = name === 'grind' ? grindTrick(far, u, rim) : (TRICKS[name] || TRICKS.kickflip)(far, u);
      const dur = T.dur * SPEED * (opts.speed || 1), base = o.boardBase || 0, ss = o.shoeScale || 1, persp = o.perspective || 700;

      const shoeKF = [], boardKF = [], shadowKF = [];
      T.poses.forEach((p) => {
        const off = p.t, easing = p.e;
        // the shoe turns about the wheels too, and floats p.h above the board
        const sv = pivot(cx - so[0], cy - so[1], p.r + p.sr);
        const sx = 1 + .035 * p.sq, sy = 1 - .045 * p.sq;
        shoeKF.push({ offset: off, easing, translate: `${n(p.x + sv[0])}px ${n(p.y + sv[1] - p.h)}px`, rotate: `${n(p.r + p.sr)}deg`, scale: `${n(ss * sx * 1000) / 1000} ${n(ss * sy * 1000) / 1000}` });
        const bv = pivot(cx - bo[0], cy - bo[1], p.r + p.br);
        boardKF.push({ offset: off, easing, opacity: p.bo,
          transform: `perspective(${persp}px) translate(${n(p.x + p.bx + bv[0])}px, ${n(p.y + p.by + bv[1])}px) rotate(${n(base + p.r + p.br)}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg)` });
        // the shadow stays on the ground: it shrinks and fades as the board rises; on the rim (grinding) there's no ground below
        const lift = -(p.y + p.by);
        const sc = clamp(1 - lift / (300 * u), .45, 1);
        shadowKF.push({ offset: off, easing, opacity: p.g ? 0 : n(p.bo * clamp(1 - lift / (240 * u), .25, 1)), transform: `translateX(${n(p.x + p.bx)}px) scaleX(${n(sc)})` });
      });
      const timing = { duration: dur, fill: 'both', delay: opts.delay || 0 };
      anim(shoe, shoeKF, timing);
      anim(o.board, boardKF, timing);
      if (o.shadow) anim(o.shadow, shadowKF, timing);
      // speed streaks while it rolls in, wheels spinning the whole way
      if (streaks) anim(streaks, [{ opacity: 1 }, { opacity: .8, offset: T.roll * .8 }, { opacity: 0, offset: T.roll }, { opacity: 0 }], timing);
      wheels.forEach((w) => anim(w, [{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 260, iterations: Math.ceil(dur / 260), delay: timing.delay }));
      // dust where it lands
      (o.dust || []).forEach((d) => anim(d, [
        { opacity: 0, transform: 'translate(0, 0) scale(.3)' },
        { opacity: 1, offset: .18 },
        { opacity: .75, offset: .55 },
        { opacity: 0, transform: `translate(${d.dataset.dx || 0}px, -16px) scale(1.7)` },
      ], { duration: 650, easing: 'cubic-bezier(.25, .6, .4, 1)', fill: 'both', delay: timing.delay + dur * T.land }));
      // sparks off the back truck while grinding
      if (T.grind && o.sparks) {
        o.sparks.textContent = '';
        const [g0, g1] = T.grind, count = 14;
        for (let i = 0; i < count; i++) {
          const f = g0 + (g1 - g0) * (i / (count - 1));
          // where the back truck is at that moment (interpolate the grind poses)
          const ps = T.poses.filter((p) => p.g), k = Math.min(ps.length - 2, Math.floor((f - g0) / ((g1 - g0) / (ps.length - 1))));
          const a = ps[k], b = ps[k + 1], w = clamp((f - a.t) / (b.t - a.t || 1), 0, 1);
          const x = a.x + (b.x - a.x) * w, y = a.y + (b.y - a.y) * w, r = a.r + (b.r - a.r) * w;
          const back = -bW * .3; // the back truck, along the board
          const sx = cx + x + back * Math.cos(r * D2R), sy = cy + y + back * Math.sin(r * D2R);
          const s = document.createElement('i');
          s.style.left = n(sx) + 'px'; s.style.top = n(sy) + 'px';
          o.sparks.append(s);
          const ang = (200 + Math.random() * 70) * D2R, dist = 30 + Math.random() * 50;
          anim(s, [{ opacity: 1, transform: 'translate(0, 0) scale(1)' }, { opacity: 0, transform: `translate(${n(Math.cos(ang) * dist)}px, ${n(Math.sin(ang) * dist - 10)}px) scale(.3)` }],
            { duration: 320 + Math.random() * 160, easing: 'cubic-bezier(.2, .7, .4, 1)', fill: 'both', delay: timing.delay + dur * f });
        }
      }
      return new Promise((res) => { timer = setTimeout(() => { stop(); res(); }, timing.delay + dur + 700); });
    }
    return { play, stop };
  };
})();
