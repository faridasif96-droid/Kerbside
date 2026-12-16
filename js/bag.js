// Kerbside bag: remembers the pairs you add (in this browser) and shows the count on every cart icon, desktop and mobile.
// Load with defer in <head>:  <script src="js/bag.js" defer></script>
(function () {
  const KEY = 'vanz-bag';
  // the UI font each site actually loads: Inter on mobile, Source Sans 3 on desktop (Inter isn't loaded there, so it fell back to Arial)
  const UI = /\/mobile\//.test(location.pathname) ? "'Inter', sans-serif" : "'Source Sans 3', sans-serif";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const write = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} };
  const norm = (id) => (id === 'orange' ? 'orange-blue' : id); // mobile "orange" = desktop "orange-blue"
  const shoeFrom = (url) => { try { return new URL(url, location.href).searchParams.get('shoe'); } catch (e) { return null; } };

  // ---- Page entrances play once per visit ----
  // The first page you open arrives with its full entrance (header drop, cards rising, fades). After that, pages open
  // ready: one-off CSS entrance animations jump to their end. Endless loops, the home hero's own once-per-visit ride,
  // anything you set off yourself, and the order-confirmed celebration all play as before.
  (function () {
    // js/theme.js (a plain script, so it always runs before this deferred one) marks the visit and puts the kb-seen
    // class on every page after the first; reading sessionStorage here would find its mark on the first page too
    const seen = document.documentElement.classList.contains('kb-seen');
    if (!seen || /confirmation\.html$/.test(location.pathname) || !document.getAnimations) return;
    const settle = () => document.getAnimations().forEach((a) => {
      if (typeof CSSAnimation === 'undefined' || !(a instanceof CSSAnimation)) return;
      if (a.animationName === 'c-peek') return; // the swipe hint is a lesson, not an entrance: it shows until you've swiped once
      if (/^::view-transition/.test(a.effect && a.effect.pseudoElement || '')) return; // the card-to-page morph (js/vt.js)
      const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      if (!t || !isFinite(t.endTime) || t.endTime > 2500 || a.playState === 'finished') return; // loops and timers (carousel progress) stay
      try { a.finish(); } catch (e) {}
    });
    settle();
    document.addEventListener('DOMContentLoaded', () => { setTimeout(settle, 0); requestAnimationFrame(settle); });
  })();

  const bag = window.vanzBag = {
    items: read,
    count: () => read().reduce((n, i) => n + (i.qty || 1), 0),
    add(id, size) {
      if (!id) return;
      const b = read(), key = norm(id), hit = b.find((i) => i.id === key && i.size === (size || null));
      if (hit) hit.qty = (hit.qty || 1) + 1; else b.push({ id: key, size: size || null, qty: 1 });
      write(b); render(true);
      if (size) try { localStorage.setItem('vanz-size', size); } catch (e) {} // every add remembers the size, so the next pair starts on it
    },
    remove(id) { write(read().filter((i) => i.id !== norm(id))); render(); },
    // edit by position (used by the Cart pages)
    setQty(i, q) { const b = read(); if (!b[i]) return; if (q < 1) b.splice(i, 1); else b[i].qty = Math.min(q, 9); write(b); render(); },
    removeAt(i) {
      const b = read(), gone = b.splice(i, 1)[0]; write(b); render();
      if (gone && /\/(cart|bag)\.html$/.test(location.pathname)) undoToast(i, gone); // the bag pages offer Undo
    },
    // swap the pair at position i for another shoe / size, keeping its quantity (merges if that pair is already in the bag)
    replaceAt(i, id, size) {
      const b = read(); if (!b[i]) return;
      const key = norm(id), sz = size || null, q = b[i].qty || 1;
      const dup = b.findIndex((x, j) => j !== i && x.id === key && x.size === sz);
      if (dup > -1) { b[dup].qty = Math.min((b[dup].qty || 1) + q, 9); b.splice(i, 1); }
      else b[i] = { id: key, size: sz, qty: q };
      write(b); render();
    },
    clear() { write([]); render(); },
  };

  // Rolling digits: a price or total that changes rolls only its changed characters, like an odometer, up when the
  // number grows and down when it shrinks (0.3s, a little stagger from the right). Screen readers get the final text
  // straight away; the rolling copy is hidden from them. A new value mid-roll starts from the one it was heading to.
  let rollCss = false;
  bag.roll = (el, txt) => {
    if (!el) return;
    // no kerning on numbers it handles (set from the first fill): the rolling digits sit in their own slots and can't
    // kern, so plain text kerned differently would make the number shift a pixel or two as a roll starts and lands
    el.style.fontKerning = 'none';
    const from = el._rollTo != null ? el._rollTo : el.textContent;
    if (from === txt) return;
    if (el._rollAnims) { const old = el._rollAnims; el._rollAnims = null; old.forEach((a) => a.cancel()); }
    // only numbers roll: a first fill, a change of words ("Free" to "$5.00", "1 pair" to "2 pairs") or reduced motion just sets it
    const words = (s) => s.replace(/[\d.,]/g, '');
    if (!from || !/\d/.test(from) || !/\d/.test(txt) || words(from) !== words(txt) || matchMedia('(prefers-reduced-motion: reduce)').matches) { el._rollTo = null; el.textContent = txt; return; }
    if (!rollCss) {
      rollCss = true;
      const st = document.createElement('style');
      // own tag names, so the pages' span rules (row colours, the phone's absolute .qty span) never reach the pieces
      st.textContent = 'kb-roll{display:inline-grid;justify-items:center;clip-path:inset(0)}kb-roll>kb-d{grid-area:1/1;white-space:pre}'
        + 'kb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
      document.head.appendChild(st);
    }
    const num = (s) => parseFloat(s.replace(/[^\d.]/g, '')) || 0;
    // shared words before the number ("$", "Checkout · $") stay put; the rest lines up from the right
    let k = 0; while (k < from.length && k < txt.length && from[k] === txt[k] && !/\d/.test(from[k])) k++;
    const A = from.slice(k), B = txt.slice(k), up = num(txt) >= num(from), n = Math.max(A.length, B.length);
    const a = A.padStart(n), b = B.padStart(n);
    const sr = document.createElement('kb-sr'), vis = document.createElement('kb-n'), cells = [];
    sr.textContent = txt; vis.setAttribute('aria-hidden', 'true'); vis.append(txt.slice(0, k));
    for (let i = 0; i < n; i++) {
      if (a[i] === b[i]) { if (b[i] !== ' ' || i >= n - B.length) vis.append(b[i]); continue; }
      const c = document.createElement('kb-roll'), o = document.createElement('kb-d'), w = document.createElement('kb-d');
      // a gained or lost digit's empty side holds a zero-width space, so the slot still sits on the text's baseline
      o.textContent = i < n - A.length ? '​' : a[i]; w.textContent = i < n - B.length ? '​' : b[i];
      c.append(o, w); vis.append(c); cells.push([c, o, w]);
    }
    el.textContent = ''; el.append(sr, vis); el._rollTo = txt;
    // each slot eases from the old digit's width to the new one's, so a gained or lost digit (or a 1 turning into an 8)
    // slides the price over instead of snapping it at the start or the end
    // (CSS pixels from the used width, not the on-screen box: desktop pages are scaled to fit the window)
    const cssW = (d) => parseFloat(getComputedStyle(d).width) || 0;
    const widths = cells.map(([, o, w]) => [cssW(o), cssW(w)]);
    const ease = 'cubic-bezier(0.23, 1, 0.32, 1)', dir = up ? 1 : -1;
    el._rollAnims = [];
    cells.reverse(); widths.reverse();
    cells.forEach(([c, o, w], j) => {
      const t = { duration: 320, delay: Math.min(j, 4) * 20, easing: ease, fill: 'both' };
      // the old digit leaves with a touch of motion blur; the new one arrives out of it
      el._rollAnims.push(
        o.animate({ translate: ['0 0', `0 ${-100 * dir}%`], opacity: [1, 0], filter: ['blur(0)', 'blur(1.5px)'] }, t),
        w.animate({ translate: [`0 ${100 * dir}%`, '0 0'], opacity: [0, 1, 1], filter: ['blur(1.5px)', 'blur(0)'] }, t));
      const [wo, wn] = widths[j];
      if (Math.abs(wo - wn) > .01) el._rollAnims.push(c.animate({ width: [wo + 'px', wn + 'px'] }, t));
    });
    // once it has landed, plain text again (a newer roll cancels these, and its own finish takes over)
    const mine = el._rollAnims;
    Promise.all(mine.map((x) => x.finished)).then(() => { if (el._rollAnims !== mine) return; el._rollAnims = null; el._rollTo = null; el.textContent = txt; }, () => {});
  };

  // ---- "Removed … · Undo": a removed pair can be put back ----
  // The toast stays until Undo or × is pressed, or another pair is removed: no timer, so a slow reader never loses the undo.
  function undoToast(i, gone) {
    const name = ((window.VANZ_PRODUCTS || []).find((p) => p.id === gone.id) || {}).name || 'Pair';
    document.querySelectorAll('.undo-toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'undo-toast' + (/\/mobile\//.test(location.pathname) ? ' m' : '');
    t.setAttribute('role', 'status');
    t.innerHTML = `<span>Removed ${name}</span><button type="button">Undo</button><button type="button" class="x" aria-label="Dismiss">×</button>`;
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('on'));
    const hide = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 250); };
    t.querySelector('.x').addEventListener('click', hide);
    t.querySelector('button').addEventListener('click', () => {
      const b = read(); b.splice(Math.min(i, b.length), 0, gone); write(b); render(); hide();
    });
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* prices and totals: every digit the same width, so totals don't shift as the quantity changes and price columns line up */
    .price, .b-price, .pr, .nm b, #pr, #s-pr, #sub, #ship, #tax, #total, #sum, #s-sub, #s-ship, #s-tax, #s-total,
    .b-row span, .t-row span, .d-row span, #b-go, #place, #go { font-variant-numeric: tabular-nums; }
    .undo-toast { position: fixed; left: 50%; bottom: 28px; z-index: 1100; display: flex; align-items: center; gap: 18px; padding: 12px 12px 12px 20px;
      border-radius: 14px; background: #1e1e1e; color: #fff; font: 500 15px/1.2 ${UI}; box-shadow: 0 10px 30px rgba(0,0,0,.25);
      transform: translate(-50%, 20px); opacity: 0; transition: transform .25s var(--ease-out), opacity .2s; }
    .undo-toast.on { transform: translate(-50%, 0); opacity: 1; }
    .undo-toast.m { bottom: 100px; } /* above the mobile bottom nav */
    .undo-toast button { height: 36px; padding: 0 14px; border: 0; border-radius: 9px; background: var(--surface); color: var(--ink); font: 600 14px/1 ${UI}; cursor: pointer; }
    .undo-toast .x { width: 36px; margin-left: -12px; padding: 0; background: transparent; color: #fff; font: 400 22px/1 ${UI}; }
    .undo-toast button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .undo-toast { transition: none; } }
  </style>`);

  // ---- readable text on the shoe colours, on every page ----
  // Buttons and badges filled with a shoe's colour used white text, which can't be read on the light ones (Sun's gold,
  // Rose's pink: about 2.4:1 and 3.9:1). The text now turns ink when the fill is too light for white (lightness over 0.57,
  // where white drops under 4.5:1). And the colour used as text on a light background is deepened when it's too light.
  // (Browsers without relative colours keep white / the plain colour.)
  {
    const onFill = (v) => `color: #fff; color: oklch(from var(${v}, var(--accent, #1e1e1e)) clamp(0, (0.57 - l) * 1000, 1) 0 0) !important;`;
    // the colour, deepened to a lightness where white text reads (4.5:1 or more); colours already that deep stay as they are
    const deep = (v) => `oklch(from var(${v}, var(--accent, #1e1e1e)) min(l, 0.5) c h)`;
    const M_FILLS = ['#go', '.go-dock .go-face', '.bsheet .qa-acts .solid', '#buy', '.sheet .go', '.cta.ready', '.size.sel', '.s-tick', '.row .act', '.res .act', '.cell .act', '.card .yours',
      '.step.done', '.card-add', '.s-opt.sel', '.bag.ready', '.added .a-tick', '.added .a-go', '.place', '.co-sec.done h2 .n', '.trail li.done i',
      '.wash .w-tick', '.cont', '.cta.ready span', '.size.sel', '.wash b', '.track li.done i', '.pick .yours', '.p-card .yours', '.p-card:hover .bag-btn', '.card:hover .btn-sm',
      '.save.done', '.save:hover', '.qa-done .tick', '.m-trail li.done i'];
    const ACC_FILLS = ['.chip.active', '.chip[aria-pressed="true"]', '.continue:hover', '.b-go:hover', '.go-shop:hover', '.q-field button:hover'];
    const M_TEXT = ['.chg', '.edit', '.s-head .edit', '.t-row span:last-child', '.added .a-pr', '.s-note.ask', '.conf-main:not(.themed) .heads .num b', '.b-chg:hover',
      '.co-sec h2 .n', '.trail li.now i', '.step', '.pick .nm b', '.drawer a.item.here span', '.drawer .d-hi em', '.fav p b', '.av span', '.avatar .ini'];
    document.head.insertAdjacentHTML('beforeend', `<style>
      ${M_FILLS.join(', ')} { ${onFill('--m')} }
      ${ACC_FILLS.join(', ')} { ${onFill('--acc')} }
      .hero-cta, .hero .cta { ${onFill('--h-cta')} }
      .b-go { ${onFill('--lead')} } /* the bag page's Checkout: dark text on light colours (Sun, Rose), like their other buttons */
      /* Hovered or selected: the colour deepens just enough for white text and the text turns white, so light colours
         (Sun, Rose) visibly change state; darker colours already sit below that depth and keep their look. */
      .s-opt.sel, .size.sel { background: ${deep('--m')} !important; border-color: ${deep('--m')} !important; color: #fff !important; }
      .bag.ready:hover, .place:hover, .cta.ready:hover, #go:hover, #buy:hover, .sheet .go:hover, .card-add:hover, .added .a-go:hover,
      .bsheet .qa-acts .solid:hover, .go-dock a:hover .go-face { background: ${deep('--m')} !important; color: #fff !important; }
      .cta.ready:hover span { background: transparent !important; color: #fff !important; }
      .b-go:hover { background: ${deep('--lead')} !important; color: #fff !important; }
      ${M_TEXT.join(', ')} { color: oklch(from var(--m, var(--accent, #1e1e1e)) clamp(var(--l-lo), l, max(0.5, var(--l-hi))) calc(c * var(--c-k, 1)) h) !important; }
    </style>`);
  }

  // ---- Size guide, in place: any [data-size-guide] link opens it over the page (its href to Help stays as the fallback) ----
  const GUIDE = [['6', '7.5', '24.1'], ['6.5', '8', '24.5'], ['7', '8.5', '25.0'], ['7.5', '9', '25.4'], ['8', '9.5', '25.8'], ['8.5', '10', '26.2']];
  document.head.insertAdjacentHTML('beforeend', `<style>
    .sg-intro { margin: -4px 0 16px; font-size: 15px; line-height: 1.5; color: var(--body); }
    .sg-table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
    .sg-table th, .sg-table td { padding: 10px 8px; text-align: left; border-bottom: 1px solid var(--dk-line, #ececec); }
    .sg-table th { font-size: 12px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: var(--muted); }
    .sg-table tr.mine td { font-weight: 600; background: var(--dk-surface-2, #f6f6f4); }
    .sg-foot { margin-top: 16px; font-size: 14px; line-height: 1.5; color: var(--body); }
    .sg-foot a { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
  </style>`);
  bag.sizeGuide = () => {
    const back = document.activeElement, sheet = ROOT === '../';
    let last = null; try { last = localStorage.getItem('vanz-size'); } catch (e) {}
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="sg-h">
      <div class="chg-head"><h2 id="sg-h">Size guide</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      <p class="sg-intro">Every pair is unisex and fits true to size. Measure your foot from heel to longest toe and match it below.</p>
      <table class="sg-table"><thead><tr><th scope="col">US men</th><th scope="col">US women</th><th scope="col">Foot length</th></tr></thead>
        <tbody>${GUIDE.map(([m, w, cm]) => `<tr${last === `M ${m} / W ${w}` ? ' class="mine"' : ''}><td>${m}</td><td>${w}</td><td>${cm} cm</td></tr>`).join('')}</tbody></table>
      <p class="sg-foot">Between two sizes? Take the larger one; exchanges are free. Every colour comes in US men’s 6 to 8.5. <a href="${ROOT}help.html#sizes">More on sizing</a></p>
      <p class="sg-foot">Size not here? <button type="button" class="sg-wait">Tell us yours</button> and we’ll let you know when it lands.</p>
    </div>`;
    document.body.append(sc);
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x')) close();
      else if (e.target.closest('.sg-wait')) { close(); setTimeout(() => bag.sizeWaitlist(), 260); }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    requestAnimationFrame(() => { sc.classList.add('on'); sc.querySelector('.chg-x').focus(); });
  };
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-size-guide]');
    if (!g) return;
    e.preventDefault(); e.stopPropagation(); bag.sizeGuide();
  }, true);

  // ---- "Tell us your size": the range stops at M 8.5, so a shopper outside it can ask for theirs ----
  // Any [data-size-wait] link (or the size guide's "Tell us yours") opens it. The request is kept in this browser.
  const WAIT_SIZES = ['M 5 / W 6.5', 'M 5.5 / W 7', 'M 9 / W 10.5', 'M 9.5 / W 11', 'M 10 / W 11.5', 'M 10.5 / W 12', 'M 11 / W 12.5', 'M 12 / W 13.5'];
  document.head.insertAdjacentHTML('beforeend', `<style>
    .sg-wait { padding: 0; border: 0; background: none; color: var(--ink); font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
    .sw-intro { margin: -6px 0 18px; font-size: 15px; line-height: 1.5; color: var(--body); }
    .sw-email { display: flex; flex-direction: column; gap: 6px; margin: 0 0 22px; font-size: 13px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: var(--dk-muted, #6c6c6c); }
    .sw-email input { height: 46px; padding: 0 14px; border: 1px solid var(--dk-line, #d4d4d4); border-radius: 10px; font: 400 15px/1 ${UI}; color: var(--ink); letter-spacing: 0; text-transform: none; }
    .sw-email input:focus { outline: 2px solid #1e1e1e; outline-offset: 1px; }
  </style>`);
  bag.sizeWaitlist = () => {
    const sid = shoeFrom(location.href), p = sid ? prod(sid) : null, name = p && p.name ? p.name : 'your colour';
    const back = document.activeElement, sc = document.createElement('div');
    sc.className = 'chg-scrim' + (ROOT === '../' ? ' bsheet' : '');
    let size = null;
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="sw-h">
      <div class="chg-head"><h2 id="sw-h">Tell us your size</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      <p class="sw-intro">We make US men’s 6 to 8.5 for now. Pick yours and we’ll email you when it lands in ${name}.</p>
      <p class="chg-lbl">Your size <span>US men / women</span></p>
      <div class="chg-sizes" role="group" aria-label="Your size">${WAIT_SIZES.map((z) => `<button type="button" class="chg-size" data-size="${z}" aria-pressed="false">${z}</button>`).join('')}</div>
      <label class="sw-email">Email<input type="email" id="sw-em" autocomplete="email" value="${bag.profile.em}"></label>
      <div class="chg-foot"><button type="button" class="chg-ok" disabled>Pick your size</button></div>
    </div>`;
    document.body.append(sc);
    const dlg = sc.querySelector('.chg-dlg'), ok = sc.querySelector('.chg-ok');
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x') || e.target.closest('.sw-done')) return close();
      const z = e.target.closest('.chg-size');
      if (z) { size = z.dataset.size; sc.querySelectorAll('.chg-size').forEach((b) => b.setAttribute('aria-pressed', b === z)); ok.disabled = false; ok.textContent = `Notify me about ${size.split(' / ')[0]}`; }
      if (e.target.closest('.chg-ok') && size) {
        const em = (sc.querySelector('#sw-em').value || '').trim() || bag.profile.em;
        try { const w = JSON.parse(localStorage.getItem('vanz-wait') || '[]'); w.push({ id: sid, size, em, at: Date.now() }); localStorage.setItem('vanz-wait', JSON.stringify(w)); } catch (err) {}
        dlg.setAttribute('aria-labelledby', 'sw-done-h');
        dlg.innerHTML = `<div class="qa-done" role="status">
          <div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
          <h2 id="sw-done-h">You’re on the list</h2>
          <p>We’ll email ${em.replace(/</g, '&lt;')} when ${size} lands in ${name}.</p>
          <div class="qa-acts"><button type="button" class="solid sw-done">Done</button></div>
        </div>`;
        dlg.querySelector('.sw-done').focus();
      }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    requestAnimationFrame(() => { sc.classList.add('on'); const f = sc.querySelector('.chg-size') || sc.querySelector('button'); if (f) f.focus(); });
  };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-size-wait]')) return;
    e.preventDefault(); e.stopPropagation(); bag.sizeWaitlist();
  }, true);

  // ---- keep Tab inside an open dialog (size picker, change pair) ----
  bag.trapFocus = (box) => box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ---- the signed-in demo account (the profile pages show the same person); checkout starts filled in with it ----
  bag.profile = { name: 'Maya Chen', ad: '824 Rose Avenue', ci: 'Venice, CA', pc: '90291', em: 'maya@kerbside.example',
    card: { cn: '•••• •••• •••• 4242', ex: '08 / 29', cv: '•••' } }; // the saved card shows masked at checkout (the digits are the usual test-card ending)

  // ---- badge on the cart icons ----
  document.head.insertAdjacentHTML('beforeend', `<style>
    .bag-badge { position: absolute; top: -7px; right: -9px; z-index: 3; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 10px;
      background: #b9533d; color: #fff; border: 2px solid #fff; box-sizing: content-box; display: flex; align-items: center; justify-content: center;
      font: 600 11px/1 ${UI}; letter-spacing: 0; pointer-events: none; }
    .bag-badge[hidden] { display: none; }
    .bag-badge.pop { animation: bag-pop .45s var(--ease-pop-strong); }
    @keyframes bag-pop { 0% { transform: scale(.4); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
    .m-nav .bag-badge { top: -6px; right: -10px; left: auto; width: auto; height: 19px; } /* beats ".m-nav span" icon sizing */
    .drawer .bag-badge, .drawer a.item .bag-badge { top: 9px; right: auto; left: 30px; width: auto; height: 19px; font: 600 11px/1 ${UI}; color: #fff; } /* beats ".drawer a.item span" label sizing */
    @media (prefers-reduced-motion: reduce) { .bag-badge.pop { animation: none; } }
    .bag-fly { position: fixed; z-index: 2147483000; margin: 0; pointer-events: none; will-change: transform, opacity; filter: drop-shadow(0 10px 12px rgba(0, 0, 0, .18)); }
  </style>`);

  function targets() {
    // aria-label starts with "Bag" (it becomes "Bag, 2 items" once the badge is shown)
    return document.querySelectorAll('.header a[aria-label^="Bag"], .m-nav [aria-label^="Bag"], .drawer a.item[href$="bag.html"]');
  }
  let flying = 0, shownN = 0; // pairs in the air (bag.fly): the counts change as each one lands, not when it takes off
  const shown = () => (flying ? shownN : bag.count()); // the count the page shows right now
  function render(pop) {
    const n = bag.count();
    if (flying) return;
    shownN = n;
    targets().forEach((t) => {
      if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
      let b = t.querySelector('.bag-badge');
      if (!b) { b = document.createElement('span'); b.className = 'bag-badge'; t.append(b); }
      b.textContent = n > 9 ? '9+' : String(n);
      b.hidden = n === 0;
      t.setAttribute('aria-label', n ? `Bag, ${n} pair${n === 1 ? '' : 's'}` : 'Bag');
      if (pop && n) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    });
    // mobile "Added to bag" sheet: View bag (n)
    document.querySelectorAll('#view, .qa-view').forEach((vb) => { if (/^View bag/.test(vb.textContent.trim())) vb.textContent = `View bag (${Math.max(n, 1)})`; });
    document.dispatchEvent(new CustomEvent('vanzbag', { detail: { count: n } })); // Cart pages re-draw their lists
  }

  // ---- The pair flies into the bag ----
  // A copy of the shoe photo lifts off and is tossed along an arc into the bag: the header's bag on desktop, or on the
  // phone the "View bag" button of the sheet that opens over the tab bar. It lands with a squash and the count ticks up.
  // Call it just before bag.add(). Reduced motion, or no bag on screen: no flight, the count changes at once.
  const angleOf = (el) => { // the photo's own tilt plus its frames' (rotate property and transform)
    let a = 0;
    for (let e = el, k = 0; e && k < 4 && e !== document.body; e = e.parentElement, k++) {
      const cs = getComputedStyle(e), m = cs.transform, r = parseFloat(cs.rotate) || 0;
      a += r;
      if (m && m !== 'none') { const v = m.match(/-?[\d.e-]+/g).map(Number); a += Math.atan2(v[1], v[0]) * 180 / Math.PI; }
    }
    return a;
  };
  const flyTarget = () => {
    const sheetBtn = document.querySelector('.chg-scrim.on.bsheet .qa-view, .chg-scrim.bsheet .qa-view, #scr.sheet-open #view');
    if (sheetBtn) return { el: sheetBtn, size: 30 };
    const icon = [...targets()].find((t) => { const r = t.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
    return icon ? { el: icon, size: Math.min(icon.getBoundingClientRect().width, 32) * .8 } : null;
  };
  bag.fly = (src) => {
    if (!src || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const R = src.getBoundingClientRect();
    if (!R.width || R.bottom < 0 || R.top > innerHeight) return;
    const deg = angleOf(src), th = Math.abs(deg) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th), d = c * c - sn * sn;
    const w = d > .3 ? (R.width * c - R.height * sn) / d : R.width, h = d > .3 ? (R.height * c - R.width * sn) / d : R.height;
    const cs = getComputedStyle(src), img = document.createElement('img');
    img.className = 'bag-fly'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.src = src.currentSrc || src.src;
    Object.assign(img.style, { left: (R.left + R.width / 2 - w / 2) + 'px', top: (R.top + R.height / 2 - h / 2) + 'px', width: w + 'px', height: h + 'px',
      objectFit: cs.objectFit, objectPosition: cs.objectPosition, borderRadius: cs.borderRadius, transform: `rotate(${deg}deg)` });
    document.body.append(img);
    flying++;
    const x0 = R.left + R.width / 2, y0 = R.top + R.height / 2;
    let t0 = null, tg = null, D = 700, done = false;
    const land = () => {
      if (done) return; done = true;
      img.remove(); flying = Math.max(0, flying - 1); render(true);
      if (tg) tg.el.animate({ scale: [1, .86, 1.08, 1] }, { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    };
    const step = (now) => {
      if (done) return;
      if (t0 === null) { // decided a frame after the tap, once the page has opened its "Added" sheet or panel
        t0 = now; tg = flyTarget();
        if (!tg) return land();
        const r = tg.el.getBoundingClientRect();
        D = Math.min(760, Math.max(560, 420 + Math.hypot(r.left - x0, r.top - y0) * .4));
      }
      const r = tg.el.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
      const t = Math.min(1, (now - t0) / D);
      // a toss: an arc that rises above both ends, at an even pace across, so it falls into the bag like a thrown shoe
      const lift = Math.max(60, Math.hypot(x1 - x0, y1 - y0) * .3), cx = (x0 + x1) / 2, cy = Math.max(Math.min(y0, y1) - lift, -30); // the top of the arc stays on screen
      const u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const end = tg.size / Math.max(w, h), k = 1 - (1 - t) ** 3, s = (1 + (end - 1) * k) * (1 + .06 * Math.sin(Math.PI * Math.min(t / .25, 1)));
      const rot = deg + (x1 >= x0 ? 1 : -1) * 24 * t;
      img.style.transform = `translate(${x - x0}px, ${y - y0}px) rotate(${rot}deg) scale(${s})`;
      img.style.opacity = t < .85 ? 1 : (1 - t) / .15;
      if (t < 1) requestAnimationFrame(step); else land();
    };
    if (document.hidden) land(); else requestAnimationFrame(step); // a hidden tab runs no frames: count the pair at once
  };

  // ---- record adds (capture phase, so it runs before the buttons navigate) ----
  document.addEventListener('click', (e) => {
    const t = e.target;
    let el;
    // card "Add to bag" buttons (shop, search, related, home Local Favourites): ask for a size right here, don't leave the page
    if ((el = t.closest('.bag-btn[data-add], .card .btn-sm'))) {
      e.preventDefault(); e.stopPropagation();
      return bag.quickAdd(el.dataset.add || shoeFrom(el.closest('a').href));
    }
    if ((el = t.closest('a.bag#bag'))) {                                                              // desktop product page
      const s = document.querySelector('.s-opt.sel');
      if (s) bag.fly(document.querySelector('#hero-img img'));
      return bag.add(shoeFrom(location.href) || shoeFrom(el.href), s && s.textContent.trim());
    }
    if ((el = t.closest('#cta.ready'))) {                                                             // mobile shoe page
      const s = document.querySelector('.size.sel');
      bag.fly(document.getElementById('photo'));
      return bag.add(shoeFrom(location.href) || 'white', s && s.textContent.trim());
    }
    if ((el = t.closest('a')) && el.textContent.trim() === 'Remove item' && /bag\.html$/.test(location.pathname)) // mobile bag
      return bag.remove(shoeFrom(location.href) || 'white');
  }, true);

  // ---- pricing (checkout, cart and confirmation all use this) ----
  // One rule on every page and device, so the same bag always costs the same:
  // $5 delivery under $50 (free from $50, as the home and product pages promise) and 9% estimated tax.
  const prod = (id) => (window.VANZ_PRODUCTS || []).find((p) => p.id === norm(id)) || { price: 0 };
  bag.product = prod;
  // Only for orders placed before sizes were required; new pairs always carry the size the shopper picked.
  bag.defaultSize = (id) => (['yellow', 'green', 'purple', 'pink'].includes(norm(id)) ? 'M 6 / W 7.5' : 'M 8.5 / W 10');
  bag.totals = (kind, items) => { // `kind` is kept so older callers still work; both sites share the rule
    items = items || read();
    const r2 = (x) => Math.round(x * 100) / 100;
    const n = items.reduce((t, i) => t + (i.qty || 1), 0);
    const sub = r2(items.reduce((t, i) => t + prod(i.id).price * (i.qty || 1), 0));
    const ship = n && sub < 50 ? 5 : 0, tax = r2(sub * 0.09);
    return { n, sub, ship, tax, total: r2(sub + ship + tax) };
  };
  // Pairs added from a card or a swipe have no size yet; checkout asks for one before the order can go through
  bag.missingSize = () => read().findIndex((i) => !i.size); // index of the first pair without a size, or -1
  // Opening checkout straight from a product link with an empty bag: that pair becomes the bag
  bag.seed = (id, size, qty) => { if (!read().length && id) write([{ id: norm(id), size: size || null, qty: Math.max(1, +qty || 1) }]); };

  // ---- placing an order ----
  // Checkout's Place Order / Purchase links carry ?order=1. Arriving with that, the bag becomes the order and starts empty again.
  // What was typed at checkout (name and address), for the confirmation; nothing typed is fine (it's a mock-up)
  const SHIP = 'vanz-ship';
  // each field left blank at checkout comes from the signed-in account (Maya's saved details), so every order has
  // a full name, address and receipt email, like a real store's; whatever the shopper typed is kept
  bag.saveShip = (d) => {
    const pf = bag.profile, o = Object.assign({}, d);
    ['name', 'ad', 'ci', 'pc', 'em'].forEach((k) => { if (!o[k]) o[k] = pf[k]; });
    try { sessionStorage.setItem(SHIP, JSON.stringify(o)); } catch (e) {}
  };
  // (nothing saved yet, e.g. a confirmation opened straight from a link: the account's details)
  bag.shipTo = () => { let s = null; try { s = JSON.parse(sessionStorage.getItem(SHIP) || 'null'); } catch (e) {} return s && Object.keys(s).length ? s : Object.assign({}, bag.profile); };
  // (Checkout asks for nothing: Kerbside is a demo store, so every field is optional and Place order always goes through.)

  const ORDER = 'vanz-order';
  bag.lastOrder = () => { try { return JSON.parse(localStorage.getItem(ORDER) || 'null'); } catch (e) { return null; } };
  if (/confirmation\.html$/.test(location.pathname) && new URLSearchParams(location.search).get('order') === '1') {
    const items = read();
    if (items.length) {
      try { localStorage.setItem(ORDER, JSON.stringify({ items, no: 98133 + Math.floor(Math.random() * 1800), at: Date.now(), ship: bag.shipTo() })); } catch (e) {}
      write([]);
    }
  }

  // ---- The saved card at checkout: a summary line, like a real store's ----
  // "Visa •••• 4242 · Expires 08/29 · Use a different card". The card fields stay hidden (holding the masked saved
  // values, so the section counts as filled) until a different card is chosen; "Use my saved card" brings it back.
  // Nothing is erased by clicking or tabbing: only the explicit button switches.
  document.head.insertAdjacentHTML('beforeend', `<style>
    .saved-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; box-sizing: border-box; min-height: 52px; padding: 8px 8px 8px 16px;
      border-radius: 10px; background: var(--dk-surface-2, #f7f7f5); box-shadow: inset 0 0 0 1px var(--dk-line, #dcdcd8); font: 500 15px/1.3 ${UI}; color: var(--ink); }
    .saved-card b { font-weight: 700; letter-spacing: .3px; }
    .saved-card .sc-btn, .sc-back { min-height: 40px; padding: 0 10px; border: 0; border-radius: 8px; background: none; color: var(--ink); font: 600 14px/1 ${UI};
      text-decoration: underline; text-underline-offset: 3px; cursor: pointer; white-space: nowrap; }
    .saved-card .sc-btn:hover, .sc-back:hover { background: rgba(0,0,0,.05); }
    .saved-card .sc-btn:focus-visible, .sc-back:focus-visible { outline: 2px solid #1e1e1e; outline-offset: 2px; }
    .sc-back { padding: 0; min-height: 32px; font-size: 13px; }
  </style>`);
  bag.savedCard = ({ before, hide, back, place, onToggle }) => {
    const c = bag.profile.card; if (!c || !before) return null;
    const ids = ['cn', 'ex', 'cv'], inp = ids.map((id) => document.getElementById(id));
    const box = document.createElement('div'); box.className = 'saved-card';
    box.innerHTML = `<span style="white-space:nowrap"><b>VISA</b> •••• ${c.cn.slice(-4)} · Exp ${c.ex.replace(/\s/g, '')}</span><button type="button" class="sc-btn">Use a different card</button>`;
    before.before(box); if (place) place(box);
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'sc-back'; b2.textContent = 'Use my saved card';
    if (back) back(b2);
    const set = (use, focus) => {
      // (display, not the hidden attribute: the pages' own display rules would override hidden)
      box.style.display = use ? '' : 'none'; b2.style.display = use ? 'none' : ''; hide.forEach((el) => { el.style.display = use ? 'none' : ''; });
      inp.forEach((el, i) => { el.value = use ? c[ids[i]] : ''; });
      if (onToggle) onToggle(use);
      if (focus) (use ? box.querySelector('.sc-btn') : inp[0]).focus();
    };
    box.querySelector('.sc-btn').addEventListener('click', () => set(false, true));
    b2.addEventListener('click', () => set(true, true));
    set(true, false);
    return { set };
  };

  // ---- After the order: Buy again, or Cancel (with Undo) ----
  // bag.orderActions(host, order, apply) draws the buttons into host; apply(cancelled) lets the page update its
  // headline and tracker. Cancelling is remembered on the order, so Profile → My orders reopens it cancelled.
  bag.setCancelled = (on) => { const o = bag.lastOrder(); if (!o) return; o.cancelled = !!on; try { localStorage.setItem(ORDER, JSON.stringify(o)); } catch (e) {} };
  bag.reorder = (items) => (items || []).forEach((it) => { for (let k = 0; k < (it.qty || 1); k++) bag.add(it.id, it.size); });
  document.head.insertAdjacentHTML('beforeend', `<style>
    .oa-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px 14px; font: 600 15px/1.2 ${UI}; }
    .oa-row .oa-btn { height: 44px; padding: 0 20px; border-radius: 12px; border: 1.5px solid currentColor; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background .2s; }
    .oa-row .oa-btn:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
    .oa-row .oa-link { min-height: 44px; padding: 0 6px; border: 0; background: none; color: inherit; font: inherit; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; opacity: .9; }
    .oa-row .oa-ask { flex-basis: 100%; text-align: center; font-weight: 500; }
    .oa-row button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
    .oa-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  </style>`);
  bag.orderActions = (host, order, apply) => {
    if (!host || !order) return;
    host.classList.add('oa-row');
    const live = document.createElement('p'); live.className = 'oa-live'; live.setAttribute('role', 'status'); document.body.append(live);
    const draw = () => {
      host.innerHTML = order.cancelled
        ? '<button type="button" class="oa-btn oa-undo">Undo cancel</button><button type="button" class="oa-link oa-again">Put these back in my bag</button>'
        : '<button type="button" class="oa-btn oa-again">Buy again</button><button type="button" class="oa-link oa-cancel">Cancel order</button>';
      apply(!!order.cancelled);
    };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('oa-again')) { bag.reorder(order.items); location.href = BAG_PAGE; }
      else if (b.classList.contains('oa-cancel')) {
        host.innerHTML = '<span class="oa-ask">Cancel this order? Nothing has shipped yet.</span><button type="button" class="oa-btn oa-yes">Yes, cancel it</button><button type="button" class="oa-link oa-no">Keep my order</button>';
        host.querySelector('.oa-no').focus();
      } else if (b.classList.contains('oa-yes')) { order.cancelled = true; bag.setCancelled(true); draw(); live.textContent = 'Your order is cancelled.'; host.querySelector('button').focus(); }
      else if (b.classList.contains('oa-no')) { draw(); host.querySelector('.oa-cancel').focus(); }
      else if (b.classList.contains('oa-undo')) { order.cancelled = false; bag.setCancelled(false); draw(); live.textContent = 'Your order is back on.'; host.querySelector('button').focus(); }
    });
    draw();
  };

  // ---- Profile → My orders: opens your last order, or says there isn't one yet (and goes to the shop) ----
  document.querySelectorAll('a[data-my-orders]').forEach((a) => {
    const o = bag.lastOrder();
    if (o && o.items && o.items.length) { a.href = `confirmation.html?view=last&shoe=${o.items[0].id}`; return; }
    a.href = 'shop.html';
    const lbl = a.querySelector('span'); if (lbl) lbl.textContent += ' · none yet';
  });

  // ---- no unlabeled colourway dots ----
  // The three little dots (upper · laces · sole) on cards, bag/checkout rows and confirmations confused people, so they're hidden
  // everywhere, including the labelled "Colourway" row on the desktop product page.
  document.head.insertAdjacentHTML('beforeend', `<style>
    .cw, .p-cw, .cway { display: none !important; }
  </style>`);

  // ---- "Change this pair": pick a different shoe and/or size for a line in the bag ----
  // Any button with data-change="<index>" opens it (desktop cart, mobile Your Bag).
  const SIZES = ['M 6 / W 7.5', 'M 6.5 / W 8', 'M 7 / W 8.5', 'M 7.5 / W 9', 'M 8 / W 9.5', 'M 8.5 / W 10'];
  const ROOT = /\/mobile\//.test(location.pathname) ? '../' : '';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .chg-scrim { position: fixed; inset: 0; z-index: 1000; background: rgba(20,20,20,.45); display: flex; align-items: center; justify-content: center; padding: 24px;
      opacity: 0; transition: opacity .2s ease; font-family: ${UI}; color: var(--ink); }
    .chg-scrim.on { opacity: 1; }
    .chg-dlg { width: min(600px, 100%); max-height: calc(100vh - 48px); overflow: auto; background: var(--surface); border-radius: 20px; padding: 28px;
      box-shadow: 0 24px 60px rgba(0,0,0,.25); transform: translateY(16px) scale(.98); transition: transform .25s var(--ease-out); }
    .chg-scrim.on .chg-dlg { transform: none; }
    .chg-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
    .chg-head h2 { margin: 0; font: 400 28px/1.1 'Jockey One', sans-serif; }
    .chg-x { width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--surface-2); font-size: 24px; line-height: 1; cursor: pointer; color: var(--dk-muted, #6c6c6c); }
    .chg-x:hover { background: var(--dk-surface-2, #eaeaea); color: var(--ink); }
    .chg-dlg [hidden] { display: none !important; } /* asking only for a size: the shoe grid stays out of the way */
    .chg-why { margin: -6px 0 18px; font-size: 15px; line-height: 1.45; color: var(--body); }
    .chg-lbl { display: flex; justify-content: space-between; margin: 0 0 10px; font-size: 13px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: var(--dk-muted, #6c6c6c); }
    .chg-lbl span { font-weight: 400; text-transform: none; letter-spacing: 0; }
    .chg-shoes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 22px; }
    .chg-shoe { border: 0; padding: 0; background: none; cursor: pointer; text-align: left !important; font: inherit; color: inherit; }
    .chg-shoe .t { position: relative; display: block; aspect-ratio: 1; border-radius: 12px; overflow: hidden; background: var(--bg); box-shadow: 0 0 0 0 #1e1e1e; transition: box-shadow .15s; }
    .chg-shoe .t img { position: absolute; inset: 6%; width: 88%; height: 88%; object-fit: contain; transform: rotate(-6deg); }
    .chg-shoe .n { display: block; margin-top: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chg-shoe .p { display: block; font-size: 12px; color: var(--dk-muted, #6c6c6c); }
    .chg-shoe:hover .t { box-shadow: 0 0 0 2px var(--dk-line, #d4d4d4); }
    .chg-shoe[aria-pressed="true"] .t { box-shadow: 0 0 0 3px #1e1e1e; }
    .chg-shoe[aria-pressed="true"] .t::after { content: '✓'; position: absolute; right: 6px; top: 6px; width: 22px; height: 22px; border-radius: 50%; background: var(--btn); color: var(--btn-fg);
      font: 700 12px/22px ${UI}; text-align: center; }
    .chg-sizes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 24px; }
    .chg-size { text-align: center; height: 44px; border: 1px solid var(--dk-line, #d4d4d4); border-radius: 10px; background: var(--surface); font: 500 14px/1 ${UI}; color: var(--ink); cursor: pointer; transition: border-color .15s; }
    .chg-size:hover { border-color: #1e1e1e; }
    .chg-size[aria-pressed="true"] { background: var(--btn); border-color: #1e1e1e; color: var(--btn-fg); font-weight: 600; }
    .chg-foot { display: flex; align-items: center; gap: 16px; }
    .chg-foot .sum { flex: 1; font-size: 14px; color: var(--dk-muted, #6c6c6c); }
    .chg-foot .sum b { display: block; font: 400 22px/1.2 'Jockey One', sans-serif; color: var(--ink); }
    .chg-ok { height: 52px; padding: 0 28px; border: 0; border-radius: 12px; background: var(--btn); color: var(--btn-fg); font: 600 15px/1 ${UI}; cursor: pointer; transition: background .2s; }
    .chg-ok:hover { background: #a44b39; }
    .chg-ok:disabled { background: var(--dk-grey-3, #d4d4d4); color: var(--dk-muted, #6c6c6c); cursor: not-allowed; }
    /* phones: a bottom sheet */
    .chg-scrim.bsheet { align-items: flex-end; padding: 0; }
    .chg-scrim.bsheet .chg-dlg { width: min(430px, 100%); border-radius: 22px 22px 0 0; padding: 14px 20px 22px; max-height: 92vh; transform: translateY(100%); transition: transform .3s var(--ease-drawer); }
    .chg-scrim.bsheet.on .chg-dlg { transform: none; }
    .chg-scrim.bsheet .chg-dlg::before { content: ''; display: block; width: 44px; height: 4px; margin: 0 auto 14px; border-radius: 2px; background: var(--dk-grey-3, #d1d1d1); }
    .chg-scrim.bsheet .chg-head h2 { font-size: 26px; }
    .chg-scrim.bsheet .chg-sizes { grid-template-columns: repeat(2, 1fr); }
    .chg-scrim.bsheet .chg-ok { flex: 1; }
    /* on the phone the confirmation matches the shoe page's sheet: View bag on top in the shoe's colour, Keep shopping below */
    .chg-scrim.bsheet .qa-acts { flex-direction: column-reverse; }
    .chg-scrim.bsheet .qa-acts > * { flex: none; height: 54px; }
    .chg-scrim.bsheet .qa-acts .solid { background: var(--m, #1e1e1e); }
    @media (prefers-reduced-motion: reduce) { .chg-scrim, .chg-dlg { transition: none !important; } }
  </style>`);
  // onDone runs after a size is saved (checkout uses it to carry on placing the order)
  bag.openChange = (i, onDone) => {
    const it = read()[i]; if (!it || !window.VANZ_PRODUCTS) return;
    let pick = it.id, size = it.size || null;
    const asking = !it.size; // a pair added without a size: the sheet's job is to get one
    const placing = asking && !!onDone; // opened by Place order: say why, and say that saving carries on with the order
    const back = document.activeElement;
    const sheet = /\/mobile\//.test(location.pathname);
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="chg-h">
      <div class="chg-head"><h2 id="chg-h">${placing ? 'One more thing: your size' : asking ? `Choose a size for ${prod(it.id).name}` : 'Change this pair'}</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      ${placing ? `<p class="chg-why">${prod(it.id).name} needs a size before we can send it. Pick one and your order goes through.</p>` : ''}
      ${asking ? `<div class="qa-shoe"><span class="t" style="--bg:${prod(it.id).bg}"><img src="${ROOT}assets/shoes/${norm(it.id) === 'yellow' ? 'sun-pdp' : prod(it.id).img}.webp" alt=""></span><p><b>${prod(it.id).name}</b><span>$${prod(it.id).price.toFixed(2)}</span></p></div>` : ''}
      <p class="chg-lbl"${asking ? ' hidden' : ''}>Shoe</p>
      <div class="chg-shoes" role="group" aria-label="Shoe"${asking ? ' hidden' : ''}>${VANZ_PRODUCTS.map((p) => `<button type="button" class="chg-shoe" data-id="${p.id}" aria-pressed="false">
        <span class="t" style="--bg:${p.bg}"><img src="${ROOT}assets/shoes/${p.id === 'yellow' ? 'sun-pdp' : p.img}.webp" alt=""></span><span class="n">${p.name}</span><span class="p">$${p.price.toFixed(2)}</span></button>`).join('')}</div>
      <p class="chg-lbl">Size <span>US men / women</span></p>
      <div class="chg-sizes" role="group" aria-label="Size">${SIZES.map((z) => `<button type="button" class="chg-size" data-size="${z}" aria-pressed="false">${z}</button>`).join('')}</div>
      <div class="chg-foot"><p class="sum"><span class="sum-line"></span><b class="sum-price"></b></p><button type="button" class="chg-ok">Update bag</button></div>
    </div>`;
    document.body.append(sc);
    const q = it.qty || 1;
    const sync = () => {
      sc.querySelectorAll('.chg-shoe').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === pick));
      sc.querySelectorAll('.chg-size').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
      const p = prod(pick);
      sc.querySelector('.sum-line').textContent = `${p.name} · ${size || 'Pick a size'}${q > 1 ? ` · ×${q}` : ''}`;
      sc.querySelector('.sum-price').textContent = '$' + (p.price * q).toFixed(2);
      const same = pick === it.id && size === it.size;
      const ok = sc.querySelector('.chg-ok');
      ok.disabled = !size;
      ok.textContent = !size ? 'Pick a size' : placing ? 'Save & place order' : asking ? 'Save size' : same ? 'Keep this pair' : 'Update bag';
    };
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x')) return close();
      const s = e.target.closest('.chg-shoe'), z = e.target.closest('.chg-size');
      if (s) { pick = s.dataset.id; sync(); }
      if (z) { size = z.dataset.size; sync(); }
      if (e.target.closest('.chg-ok')) {
        if (!size) return;
        if (pick !== it.id || size !== it.size) bag.replaceAt(i, pick, size);
        close();
        if (onDone) setTimeout(onDone, 260);
      }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    sync();
    requestAnimationFrame(() => { sc.classList.add('on'); ((asking && sc.querySelector('.chg-size')) || sc.querySelector('.chg-shoe[aria-pressed="true"]') || sc.querySelector('.chg-x')).focus(); });
  };
  // keyboard: the card buttons sit inside the card link, so Enter / Space on them adds instead of opening the card
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('.bag-btn[data-add], .card .btn-sm');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation();
    bag.quickAdd(el.dataset.add || shoeFrom(el.closest('a').href));
  }, true);

  // ---- Quick add: "Add to bag" from a card or a swipe asks for a size in place, adds the pair, then says so ----
  // Same sheet as "Change this pair", so a pair never goes into the bag without a size and you never get sent to checkout.
  const BAG_PAGE = ROOT === '../' ? 'bag.html' : 'cart.html';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .qa-shoe { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
    .qa-shoe .t { position: relative; flex: 0 0 72px; height: 72px; border-radius: 12px; overflow: hidden; background: var(--bg); }
    .qa-shoe .t img { position: absolute; inset: 6%; width: 88%; height: 88%; object-fit: contain; transform: rotate(-6deg); }
    .qa-shoe b { display: block; font: 400 22px/1.15 'Jockey One', sans-serif; }
    .qa-shoe span { font-size: 14px; color: var(--muted); }
    .qa-done { text-align: center; padding: 6px 0 2px; }
    .qa-done .tick { width: 56px; height: 56px; margin: 0 auto 12px; border-radius: 50%; display: grid; place-items: center; background: var(--m, #1e1e1e); color: #fff; }
    .qa-done .tick svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    .qa-done .tick { animation: qa-tick-in .3s var(--ease-out) both; }
    .qa-done .tick path { stroke-dasharray: 20; stroke-dashoffset: 20; animation: qa-tick-draw .3s var(--ease-out) .12s forwards; }
    @keyframes qa-tick-in { from { scale: .9; opacity: 0; } }
    @keyframes qa-tick-draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) { .qa-done .tick { animation: none; } .qa-done .tick path { animation: none; stroke-dashoffset: 0; } }
    .qa-done h2 { margin: 0 0 6px; font: 400 28px/1.1 'Jockey One', sans-serif; }
    .qa-done p { margin: 0 0 22px; font-size: 15px; color: var(--muted); }
    .qa-acts { display: flex; gap: 10px; }
    .qa-acts > * { flex: 1; display: flex; align-items: center; justify-content: center; height: 52px; border-radius: 12px; font: 600 15px/1 ${UI}; text-decoration: none; cursor: pointer; }
    .qa-acts .ghost { border: 1px solid var(--dk-line, #d4d4d4); background: var(--surface); color: var(--ink); }
    .qa-acts .ghost:hover { border-color: #1e1e1e; }
    .qa-acts .solid { border: 0; background: var(--btn); color: var(--btn-fg); }
    .qa-acts .solid:hover { background: #3a3a3a; }
  </style>`);
  // The one "Added to your bag" confirmation, wherever a pair is added (shop and home cards, the product page, profile)
  const doneHTML = (p, size) => `<div class="qa-done" role="status">
      <div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h2 id="qa-done-h">Added to your bag</h2>
      <p>${p.name} · ${size} · $${p.price.toFixed(2)}</p>
      <div class="qa-acts"><button type="button" class="ghost qa-keep">Keep shopping</button><a class="solid qa-view" href="${BAG_PAGE}">View bag (${shown()})</a></div>
    </div>`;
  // a pair that's already in the bag (the product page adds it itself): just say so
  bag.showAdded = (id, size, onClose) => {
    const p = prod(id), sig = (window.VANZ_SIG || {})[norm(id)] || {};
    const back = document.activeElement, sc = document.createElement('div');
    sc.className = 'chg-scrim' + (ROOT === '../' ? ' bsheet' : '');
    sc.style.setProperty('--m', sig.m || '#1e1e1e');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="qa-done-h">${doneHTML(p, size)}</div>`;
    document.body.append(sc);
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus({ preventScroll: true }); if (onClose) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    sc.addEventListener('click', (e) => { if (e.target === sc || e.target.closest('.qa-keep')) close(); });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    requestAnimationFrame(() => { sc.classList.add('on'); sc.querySelector('.qa-keep').focus(); });
  };
  bag.quickAdd = (id, onAdded) => {
    if (!id || !window.VANZ_PRODUCTS) return;
    const p = prod(id), sig = (window.VANZ_SIG || {})[norm(id)] || {};
    let size = null;
    try { size = localStorage.getItem('vanz-size'); } catch (e) {} // the size you picked last time, ready to go
    if (!SIZES.includes(size)) size = null;
    const back = document.activeElement, sheet = ROOT === '../';
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.style.setProperty('--m', sig.m || '#1e1e1e');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="qa-h">
      <div class="chg-head"><h2 id="qa-h">Pick your size</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      <div class="qa-shoe"><span class="t" style="--bg:${p.bg}"><img src="${ROOT}assets/shoes/${norm(id) === 'yellow' ? 'sun-pdp' : p.img}.webp" alt=""></span><p><b>${p.name}</b><span>$${p.price.toFixed(2)} · ${p.cat || ''}</span></p></div>
      <p class="chg-lbl">Size <span>US men / women</span></p>
      <div class="chg-sizes" role="group" aria-label="Size">${SIZES.map((z) => `<button type="button" class="chg-size" data-size="${z}" aria-pressed="false">${z}</button>`).join('')}</div>
      <div class="chg-foot"><button type="button" class="chg-ok">Add to bag</button></div>
    </div>`;
    document.body.append(sc);
    const dlg = sc.querySelector('.chg-dlg');
    const sync = () => {
      sc.querySelectorAll('.chg-size').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
      const ok = sc.querySelector('.chg-ok');
      if (ok) { ok.disabled = !size; ok.textContent = size ? `Add to bag · $${p.price.toFixed(2)}` : 'Pick a size'; }
    };
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x') || e.target.closest('.qa-keep')) return close();
      const z = e.target.closest('.chg-size');
      if (z) { size = z.dataset.size; sync(); }
      if (e.target.closest('.chg-ok') && size) {
        bag.fly(sc.querySelector('.qa-shoe img'));
        bag.add(id, size);
        try { localStorage.setItem('vanz-size', size); } catch (err) {}
        dlg.setAttribute('aria-labelledby', 'qa-done-h');
        dlg.innerHTML = doneHTML(p, size);
        dlg.querySelector('.qa-keep').focus();
        if (onAdded) onAdded(size);
      }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    sync();
    requestAnimationFrame(() => { sc.classList.add('on'); const f = sc.querySelector('.chg-size[aria-pressed="true"]') || sc.querySelector('.chg-size'); if (f) f.focus(); });
  };

  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-change]');
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    bag.openChange(+c.dataset.change);
  }, true);

  // ---- saved hearts on product cards ----
  // Shared with the product pages, the bag and the profile pages ('vanz-saved', desktop ids).
  const SKEY = 'vanz-saved';
  const sread = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { return []; } };
  const swrite = (a) => { try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) {} };
  const HEART_D = 'M1.9992 9.50021C1.99922 8.3874 2.33682 7.30077 2.96741 6.38384C3.598 5.46691 4.49191 4.76282 5.53108 4.36456C6.57025 3.96629 7.7058 3.8926 8.78773 4.1532C9.86967 4.4138 10.8471 4.99644 11.5909 5.82417C11.6433 5.88019 11.7067 5.92484 11.777 5.95537C11.8474 5.9859 11.9233 6.00166 12 6.00166C12.0767 6.00166 12.1525 5.9859 12.2229 5.95537C12.2933 5.92484 12.3566 5.88019 12.409 5.82417C13.1505 4.99106 14.1282 4.40352 15.2118 4.13976C16.2955 3.87599 17.4339 3.9485 18.4753 4.34764C19.5168 4.74678 20.412 5.45362 21.0418 6.37408C21.6716 7.29454 22.0061 8.38496 22.0007 9.50021C22.0007 11.7902 20.5006 13.5002 19.0005 15.0003L13.5081 20.3133C13.3217 20.5273 13.092 20.6992 12.8341 20.8176C12.5762 20.936 12.296 20.9982 12.0123 21C11.7285 21.0018 11.4476 20.9432 11.1882 20.828C10.9288 20.7129 10.6969 20.5439 10.5079 20.3323L4.99943 15.0003C3.49932 13.5002 1.9992 11.8002 1.9992 9.50021Z';
  window.vanzSaved = {
    list: sread,
    has: (id) => sread().includes(norm(id)),
    toggle(id) { const k = norm(id), s = sread().filter((x) => x !== k), on = !sread().includes(k); if (on) s.push(k); swrite(s); syncHearts(); return on; },
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
    .card-heart { position: absolute; z-index: 4; display: flex; align-items: center; justify-content: center; border: 0; padding: 0; border-radius: 50%;
      background: var(--surface); box-shadow: 0 2px 8px rgba(0,0,0,.12); cursor: pointer; transition: transform .2s var(--ease-out); }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .card-heart:hover { transform: scale(1.08); } }
    .card-heart svg { overflow: visible; }
    .card-heart path { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linejoin: round; transition: fill .2s, stroke .2s; }
    .card-heart[aria-pressed="true"] path { fill: #e0303f; stroke: #e0303f; }
    .card-heart.pop svg { animation: ch-pop .45s var(--ease-pop-strong); }
    @keyframes ch-pop { 40% { transform: scale(1.3); } }
    .card-heart.ch-d { right: 12px; top: 12px; width: 38px; height: 38px; }  .card-heart.ch-d svg { width: 19px; height: 19px; }
    .card-heart.ch-mi { left: 80px; top: 6px; width: 28px; height: 28px; }   .card-heart.ch-mi svg { width: 15px; height: 15px; }
    .card-heart.ch-ms { right: 8px; top: 8px; width: 30px; height: 30px; }   .card-heart.ch-ms svg { width: 16px; height: 16px; }
    .card-heart.ch-mr { right: 4px; top: 4px; width: 24px; height: 24px; }   .card-heart.ch-mr svg { width: 13px; height: 13px; }
    @media (prefers-reduced-motion: reduce) { .card-heart.pop svg { animation: none; } }
    .card-add { position: absolute; right: 12px; bottom: 12px; z-index: 4; width: 36px; height: 36px; border: 0; padding: 0; border-radius: 50%;
      display: grid; place-items: center; background: var(--m, #1e1e1e); color: #fff; /* text turns ink on light colours (see "readable text" above) */ box-shadow: 0 2px 8px rgba(0,0,0,.16); cursor: pointer; transition: transform .15s var(--ease-out); }
    .card-add::after { content: ''; position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); }
    .card-add:active { transform: scale(.92); }
    .card-add:focus-visible { outline: 2px solid oklch(from var(--m, #1e1e1e) clamp(var(--l-lo), l, 1) calc(c * var(--c-k, 1)) h); outline-offset: 3px; }
    .card-add svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; }
  </style>`);
  const heartBtn = (id, cls) => id ? `<button type="button" class="card-heart ${cls}" data-save="${norm(id)}" aria-pressed="false" aria-label="Save to favourites"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_D}"/></svg></button>` : '';
  function syncHearts() {
    const s = sread();
    document.querySelectorAll('[data-save]').forEach((b) => {
      const on = s.includes(b.dataset.save);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? 'Remove from saved' : 'Save to favourites');
    });
  }
  const mobile = /\/mobile\//.test(location.pathname);
  function injectHearts() {
    let added = false;
    const put = (host, id, cls) => { if (host && !host.querySelector(':scope > .card-heart')) { host.insertAdjacentHTML('beforeend', heartBtn(id, cls)); added = true; } };
    document.querySelectorAll('.p-card').forEach((c) => put(c.querySelector('.p-img'), shoeFrom(c.href), 'ch-d'));               // shop, search, related
    document.querySelectorAll('.catalog .card').forEach((c) => put(c.querySelector('.pic') || c, shoeFrom(c.href), 'ch-d'));    // home Local Favorites
    if (mobile) {
      // a visible "+" on every mobile card (swiping left still works as the shortcut), so adding never depends on a hidden gesture
      const plus = (host, id) => {
        if (!host || !id || host.querySelector(':scope > .card-add')) return;
        const p = prod(id);
        host.insertAdjacentHTML('beforeend', `<button type="button" class="card-add bag-btn" data-add="${id}" aria-label="Add ${p.name || 'this pair'} to bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`);
      };
      document.querySelectorAll('a.card[data-id]').forEach((c) => plus(c, c.dataset.id));
      // (search rows have their own "+ Add" button in place of View; the photo and name still open the pair)
      const page = location.pathname.split('/').pop();
      document.querySelectorAll('a.card[data-id]').forEach((c) => put(c, c.dataset.id, page === 'shop.html' ? 'ch-ms' : 'ch-mi')); // Trending / Shop
      document.querySelectorAll('.res[data-id]').forEach((r) => put(r.querySelector('.th'), r.dataset.id, 'ch-mr'));                      // Search
    }
    if (added) syncHearts();
  }
  document.addEventListener('click', (e) => {
    const h = e.target.closest('[data-save]');
    if (!h) return;
    e.preventDefault(); e.stopPropagation(); // the heart sits on a card link: don't open the card
    vanzSaved.toggle(h.dataset.save);
    h.classList.remove('pop'); if (h.getAttribute('aria-pressed') === 'true') { void h.offsetWidth; h.classList.add('pop'); }
  }, true);
  injectHearts(); setTimeout(injectHearts, 0);
  // cards drawn later (filters, shuffles, related products) get their heart too
  new MutationObserver(() => { clearTimeout(injectHearts.t); injectHearts.t = setTimeout(injectHearts, 30); }).observe(document.documentElement, { childList: true, subtree: true });

  // other tabs / pages adding to the bag or changing hearts
  window.addEventListener('storage', (e) => { if (e.key === KEY) render(); if (e.key === SKEY) syncHearts(); });
  // returning via the back button (page restored from cache)
  window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });

  render();
  setTimeout(render, 0); // icons drawn by later scripts (drawer, nav)
})();
