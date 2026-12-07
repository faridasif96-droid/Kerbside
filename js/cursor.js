// Kerbside's cursor: a real canvas low top (a 3D scan, pre-rendered into 49 turning frames, assets/cursor).
// The toe is the click point. It turns and leans with your movement and swings a little as it settles, steps forward
// and brightens over links and buttons, squashes when you click, and hands over to the normal text cursor in fields.
// Its colour: on a product page, the pair you're looking at; elsewhere, your colour from Profile; with none, white.
// Mouse and trackpad only (never on touch); with reduced motion it stays still. js/theme.js hides the system cursor
// from the first paint (and brings it back if the shoe fails to load).
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const script = document.currentScript;
  const base = script ? script.src : location.href;
  const src = new URL('../assets/cursor/shoe-cursor.webp', base).href;
  const partsSrc = new URL('../assets/cursor/shoe-cursor-parts.webp', base).href; // three rows: canvas, rubber, and the lace panel and collar
  const FRAMES = 49, SIZE = 80;              // each frame is 160px in the strip, shown at 80px (sharp on retina)
  const HX = 4.5, HY = 25;                   // the toe tip in the middle frame (9, 50 at 160px)
  const MID = (FRAMES - 1) / 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, select, [contenteditable=""], [contenteditable="true"]';
  const ACTIVE = 'a[href], button, [role="button"], label[for], summary, select, [data-add], [tabindex]:not([tabindex="-1"])';

  const img = new Image();
  img.onload = start;
  img.src = src;

  // the toe in every frame (it moves a little as the shoe turns), so the click point never drifts off the pointer
  function toes() {
    const hot = [];
    try {
      const W = img.naturalWidth / FRAMES, H = img.naturalHeight, k = SIZE / W;
      const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = H;
      const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
      const px = cx.getImageData(0, 0, cv.width, H).data;
      for (let f = 0; f < FRAMES; f++) {
        let best = Infinity, hx = HX / k, hy = HY / k;
        for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
          if (xx + yy >= best || px[(yy * cv.width + f * W + xx) * 4 + 3] < 128) continue;
          best = xx + yy; hx = xx; hy = yy;
        }
        hot.push([hx * k, hy * k]);
      }
    } catch (e) { hot.length = 0; for (let f = 0; f < FRAMES; f++) hot.push([HX, HY]); }
    return hot;
  }

  // pairs whose cursor needs more than an upper and a sole colour: Coast is orange canvas with a blue lace panel and
  // collar on a cream sole (its data keeps that blue as its sole colour, for the rest of the site)
  const DRESS = { 'orange-blue': { sole: '#eee4cc', accent: '#137ea2' } };

  // which colours to wear: [canvas, rubber, lace panel], or null for the plain white shoe
  function colours() {
    const S = window.VANZ_SIG || {};
    let id = null;
    if (/(?:^|\/)(?:product|shoe)\.html$/.test(location.pathname)) id = new URLSearchParams(location.search).get('shoe') || 'white';
    else { try { id = localStorage.getItem('vanz-fav'); } catch (e) {} }
    const cw = S[id] && S[id].cw;
    if (!cw) return null;
    const get = (name) => (cw.find((c) => c[0] === name) || [])[1];
    const d = DRESS[id] || {};
    return [get('Upper'), d.sole || get('Sole'), d.accent || get('Upper')];
  }

  function start() {
    const hot = toes();
    document.head.insertAdjacentHTML('beforeend', `<style>
      html.kb-shoe, html.kb-shoe * { cursor: none !important; }
      html.kb-shoe :is(${TEXT}) { cursor: text !important; }
      /* no browser drag-and-drop of pictures and links: it would swap the shoe for the system drag cursor */
      html.kb-shoe :is(img, a) { -webkit-user-drag: none; }
      .kb-cursor { position: fixed; left: 0; top: 0; z-index: 2147483647; width: ${SIZE}px; height: ${SIZE}px; pointer-events: none;
        background: url("${src}") no-repeat 0 0 / ${FRAMES * SIZE}px ${SIZE}px; transform-origin: ${HX}px ${HY}px; isolation: isolate;
        opacity: 0; transition: opacity .15s, filter .2s ease-out; will-change: transform, filter; --kb-b: 1;
        /* a thin dark rim keeps a white canvas clear on light pages; then a soft shadow lifts it off the page */
        filter: brightness(var(--kb-b)) drop-shadow(0 0 .7px rgba(0,0,0,.75)) drop-shadow(0 0 .4px rgba(0,0,0,.5)) drop-shadow(0 3px 3px rgba(0,0,0,.26)) drop-shadow(0 9px 14px rgba(0,0,0,.16)); }
      html[data-theme="dark"] .kb-cursor { filter: brightness(var(--kb-b)) drop-shadow(0 0 .8px rgba(255,255,255,.45)) drop-shadow(0 3px 4px rgba(0,0,0,.55)) drop-shadow(0 10px 16px rgba(0,0,0,.45)); }
      .kb-cursor.on { opacity: 1; }
      /* page transitions (js/vt.js) photograph the page: the shoe gets a layer of its own that stays live, so a frozen
         copy never hangs where the pointer was */
      .kb-cursor { view-transition-name: kb-cursor; }
      ::view-transition-group(kb-cursor), ::view-transition-new(kb-cursor) { animation: none; }
      ::view-transition-old(kb-cursor) { display: none; }
      /* it lights up over anything clickable, and flashes brighter as you click */
      .kb-cursor.hot { --kb-b: 1.14; }
      .kb-cursor.down { --kb-b: 1.32; transition: opacity .15s, filter .06s; }
      /* the colour: dyed into the canvas, the rubber and the lace panel (the laces stay white), keeping the scan's own shading */
      .kb-cursor i { position: absolute; inset: 0; mix-blend-mode: multiply; display: none; background: var(--kb-c);
        -webkit-mask: url("${partsSrc}") no-repeat 0 0 / ${FRAMES * SIZE}px ${SIZE * 3}px; mask: url("${partsSrc}") no-repeat 0 0 / ${FRAMES * SIZE}px ${SIZE * 3}px; }
      .kb-cursor.dyed i { display: block; }
      .kb-cursor i + i { -webkit-mask-position: 0 -${SIZE}px; mask-position: 0 -${SIZE}px; }
      .kb-cursor i + i + i { -webkit-mask-position: 0 -${SIZE * 2}px; mask-position: 0 -${SIZE * 2}px; }
    </style>`);
    const el = document.createElement('div');
    el.className = 'kb-cursor'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><i></i><i></i>';
    const [upper, rubber, panel] = el.children;
    document.body.append(el);
    document.documentElement.classList.add('kb-shoe');
    window.kbShoeOn = true; // js/theme.js hid the system cursor at first paint and waits for this

    // the colour follows the page: a new pair on the product page, or a new colour picked in Profile (here or in another tab)
    let worn = '';
    const dye = () => {
      const c = colours(), key = c ? c.join() : '';
      if (key === worn) return;
      worn = key;
      el.classList.toggle('dyed', !!c);
      if (c) { upper.style.setProperty('--kb-c', c[0] || '#fff'); rubber.style.setProperty('--kb-c', c[1] || '#fff'); panel.style.setProperty('--kb-c', c[2] || '#fff'); }
    };
    dye();
    addEventListener('storage', (e) => { if (e.key === 'vanz-fav') dye(); });
    addEventListener('vanzmodechange', dye);
    addEventListener('pageshow', dye);

    let x = -100, y = -100, lastX = 0, lastT = 0, vx = 0;     // pointer, and its sideways speed (px per ms)
    let frame = MID, lean = 0, leanV = 0, tip = 0, tipV = 0, squash = 1, grow = 1;  // what's drawn
    let overActive = false, pressed = false, raf = 0, prev = 0, at = '';

    const place = (hx, hy) => {
      el.style.transform = `translate3d(${x - hx}px, ${y - hy}px, 0) rotate(${lean + tip}deg) scale(${grow * (2 - squash)}, ${grow * squash})`; // the stomp spreads as it flattens
    };
    const draw = (now) => {
      raf = 0;
      const n = Math.min(3, prev ? (now - prev) / 16.67 : 1); prev = now;   // frames of 60Hz since the last draw: the same feel at 120Hz
      const ease = (k) => 1 - Math.pow(1 - k, n);
      const calm = still.matches;
      const tFrame = calm ? MID : MID + Math.max(-1, Math.min(1, vx * .9)) * MID;   // move right: the shoe turns toward you
      const tLean = calm ? 0 : Math.max(-14, Math.min(14, vx * 9));                // ...and leans into the move
      const tTip = overActive ? -16 : 0;                                            // over something clickable: steps forward
      const tGrow = overActive ? 1.1 : 1;                                           // ...and grows a little
      const tSquash = pressed ? .86 : 1;                                            // click: a quick stomp
      if (calm) { frame = tFrame; lean = tLean; tip = tTip; grow = tGrow; squash = tSquash; leanV = tipV = 0; }
      else {
        frame += (tFrame - frame) * ease(.22);
        // lean and tip are springs: they swing a touch past rest and settle, like a shoe with some weight to it
        // (stepped at 60Hz, so a slow or busy frame never damps the swing away)
        for (let s = Math.max(1, Math.round(n)); s > 0; s--) {
          leanV += (tLean - lean) * .12 - leanV * .14; lean += leanV;
          tipV += (tTip - tip) * .16 - tipV * .36; tip += tipV;
        }
        squash += (tSquash - squash) * ease(.45); grow += (tGrow - grow) * ease(.3);
      }
      vx *= Math.pow(.7, n);                                                       // speed fades when the pointer stops
      const f = Math.max(0, Math.min(FRAMES - 1, Math.round(frame)));
      const [hx, hy] = hot[f];
      el.style.backgroundPositionX = `${-f * SIZE}px`;
      if (worn) {
        upper.style.webkitMaskPosition = upper.style.maskPosition = `${-f * SIZE}px 0`;
        rubber.style.webkitMaskPosition = rubber.style.maskPosition = `${-f * SIZE}px -${SIZE}px`;
        panel.style.webkitMaskPosition = panel.style.maskPosition = `${-f * SIZE}px -${SIZE * 2}px`;
      }
      el.style.transformOrigin = `${hx}px ${hy}px`;
      place(hx, hy);
      const busy = Math.abs(tFrame - frame) > .05 || Math.abs(tLean - lean) > .05 || Math.abs(leanV) > .01 || Math.abs(tTip - tip) > .05 || Math.abs(tipV) > .01
        || Math.abs(tSquash - squash) > .005 || Math.abs(tGrow - grow) > .003 || Math.abs(vx) > .002;
      if (busy) raf = requestAnimationFrame(draw);
      else {                                                                        // at rest: land exactly on the targets
        prev = 0; frame = tFrame; lean = tLean; tip = tTip; grow = tGrow; squash = tSquash; leanV = tipV = 0;
        place(hx, hy);
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

    // A new page: the mouse hasn't moved, so the shoe goes straight back where it was on the page just left (saved as
    // that page closed), instead of showing nothing until the mouse moves.
    try {
      const last = JSON.parse(sessionStorage.getItem('kb-xy') || 'null');
      if (last && Date.now() - last.t < 10000 && last.x >= 0 && last.y >= 0 && last.x < innerWidth && last.y < innerHeight) {
        x = lastX = last.x; y = last.y;
        const under = document.elementFromPoint(x, y);
        if (!(under && under.closest(TEXT))) {
          overActive = !!(under && under.closest(ACTIVE));
          el.classList.toggle('hot', overActive);
          el.classList.add('on');
        }
        kick();
      }
    } catch (e) {}
    addEventListener('pagehide', () => { try { sessionStorage.setItem('kb-xy', JSON.stringify({ x, y, t: Date.now() })); } catch (e) {} });

    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const t = e.timeStamp, dt = Math.max(8, t - lastT);
      vx = vx * .6 + ((e.clientX - lastX) / dt) * .4;
      lastX = e.clientX; lastT = t; x = e.clientX; y = e.clientY;
      if (location.search !== at) { at = location.search; dye(); }   // the product page moved to another pair
      const target = e.target instanceof Element ? e.target : null;
      const inText = !!(target && target.closest(TEXT));
      overActive = !inText && !!(target && target.closest(ACTIVE));
      el.classList.toggle('hot', overActive);
      el.classList.toggle('on', !inText);            // in a text field the normal text cursor takes over
      kick();
    }, { passive: true });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { pressed = true; el.classList.add('down'); kick(); } }, { passive: true });
    const release = () => { pressed = false; el.classList.remove('down'); kick(); };
    addEventListener('pointerup', release, { passive: true });
    addEventListener('pointercancel', release, { passive: true });
    // holding the button and moving on a link or picture would start the browser's own drag, which draws the system
    // cursor (CSS can't hide it) and stops pointer events, so the shoe would freeze; nothing here is meant to be dragged
    // that way (the product carousel drags with pointer events), so it's switched off, unless an element opts in
    addEventListener('dragstart', (e) => { if (!(e.target instanceof Element && e.target.closest('[draggable="true"]'))) e.preventDefault(); }, true);
    // a click can change the pair (the colour dots, ‹ ›) or your colour (Profile): check once the page has reacted
    addEventListener('click', () => setTimeout(() => { at = location.search; dye(); }, 0));
    document.addEventListener('pointerleave', () => el.classList.remove('on'));
    addEventListener('blur', () => el.classList.remove('on'));
    // a touch anywhere (a hybrid laptop): the shoe steps aside until the mouse moves again
    addEventListener('touchstart', () => el.classList.remove('on'), { passive: true });
  }
})();
