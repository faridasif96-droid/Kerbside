// Desktop footer signature touches, shared by every desktop page (load after layout.js and products.js).
// - the same colourway bar as the header, across the top edge of the footer
// - eight colour dots under the tagline, each opening its shoe
// - the accent shoe's pattern (profile colour, else Brick) faintly in the bottom-right corner
// - links get a drawn underline in the accent; columns fade up when the footer scrolls into view
(function () {
  const ft = document.querySelector('.footer');
  if (!ft) return;
  const S = window.VANZ_SIG || {}, P = window.VANZ_PRODUCTS || [];

  document.head.insertAdjacentHTML('beforeend', `<style>
    .footer { position: relative; overflow: hidden; --f-acc: var(--accent); }
    .footer > * { position: relative; z-index: 1; }
    .footer .f-bar { position: absolute; left: 0; right: 0; top: 0; height: 3px; display: flex; z-index: 1; }
    .footer .f-bar i { flex: 1; }
    .footer .f-motif { position: absolute; right: -60px; bottom: -60px; width: 460px; height: 340px; z-index: 0; opacity: .07; pointer-events: none;
      -webkit-mask-image: radial-gradient(circle at 70% 75%, #000 15%, transparent 65%); mask-image: radial-gradient(circle at 70% 75%, #000 15%, transparent 65%); }
    .footer .f-motif i { position: absolute; inset: 0; background: var(--surface); -webkit-mask: var(--mask); mask: var(--mask); }
    .footer .f-dots { display: flex; gap: 8px; margin-top: 4px; }
    .footer .f-dots a { width: 14px; height: 14px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px rgba(255,255,255,.18);
      transition: transform .2s var(--ease-out), box-shadow .2s; }
    .footer .f-dots a:hover { box-shadow: 0 0 0 2px var(--ink), 0 0 0 3px rgba(255,255,255,.7); } @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .footer .f-dots a:hover { transform: scale(1.25); } }
    .footer .foot-col a { position: relative; align-self: flex-start; }
    .footer .foot-col a::after { content: ''; position: absolute; left: 0; right: 0; bottom: -2px; height: 1.5px; border-radius: 2px;
      background: var(--f-acc); transform: scaleX(0); transform-origin: left; transition: transform .3s var(--ease-out); }
    @media (hover: hover) and (pointer: fine) { .footer .foot-col a:hover::after { transform: none; } }
    .footer .logo { display: inline-block; align-self: flex-start; transition: transform .35s var(--ease-pop); }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .footer .logo:hover { transform: rotate(-4deg) scale(1.04); } }
    .footer .f-rv { opacity: 0; transform: translateY(16px); transition: opacity .7s ease, transform .7s var(--ease-out); transition-delay: var(--d, 0s); }
    .footer.f-in .f-rv { opacity: 1; transform: none; }
    /* logo letters hop on hover; dots name their pair; a back-to-top button sits on the divider; the strip fills in on arrival */
    .footer .logo .h-l { display: inline-block; }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .footer .logo:hover .h-l { animation: f-hop .45s var(--ease-pop) calc(var(--i) * 55ms); } }
    @keyframes f-hop { 40% { transform: translateY(-9px) rotate(-4deg); } }
    .footer .f-dots { position: relative; }
    .footer .f-name { position: absolute; left: 0; top: calc(100% + 10px); white-space: nowrap; font: 600 13px/1.2 'Source Sans 3', sans-serif; color: var(--c, #fff);
      opacity: 0; transform: translateY(4px); transition: opacity .2s, transform .2s var(--ease-out); pointer-events: none; }
    .footer .f-name span { color: var(--foot-muted, #a4a4a4); font-weight: 500; }
    .footer .f-name.on { opacity: 1; transform: none; }
    .footer .f-top { position: absolute; left: 50%; top: 0; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: #1e1e1e;
      box-shadow: inset 0 0 0 1px #3a3a3a; color: #fff; font: 400 18px/44px 'Source Sans 3', sans-serif; text-align: center; z-index: 2; cursor: pointer;
      transition: box-shadow .25s, color .25s, transform .25s var(--ease-pop); }
    .footer .f-top:focus-visible { box-shadow: inset 0 0 0 1.5px var(--f-acc); color: var(--f-acc); outline: none; } .footer .f-top:hover { box-shadow: inset 0 0 0 1.5px var(--f-acc); color: var(--f-acc); outline: none; } @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .footer .f-top:hover { transform: translateY(-4px); } }
    .footer .f-bar i { transform: scaleX(0); transform-origin: left; transition: transform .45s var(--ease-out); transition-delay: calc(var(--i) * 60ms); }
    .footer.f-in .f-bar i, .footer.f-static .f-bar i { transform: none; }
    @media (prefers-reduced-motion: reduce) { .footer .f-rv { opacity: 1; transform: none; transition: none; }
      .footer .logo:hover .h-l { animation: none; } .footer .f-bar i { transform: none; transition: none; } }
  </style>`);

  // Accent: the profile colour once one is picked, otherwise the Kerbside orange (pattern falls back to Brick)
  let fav = null;
  try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
  const acc = S[fav] || window.VANZ_DEFAULT;
  if (S[fav]) ft.style.setProperty('--f-acc', S[fav].m === '#1e1e1e' ? '#fff' : S[fav].m);
  if (acc) ft.style.setProperty('--mask', acc.mask);

  // Uppers, with Chalk deepened and Ink lifted so both read on the dark footer
  const upper = (p) => (p.id === 'white' ? '#d8d3c6' : p.id === 'black' ? '#565656' : S[p.id] ? S[p.id].cw[0][1] : p.bg);
  ft.insertAdjacentHTML('afterbegin', `<div class="f-bar" aria-hidden="true">${P.map((p, i) => `<i style="background:${upper(p)};--i:${i}"></i>`).join('')}</div>` +
    (acc ? '<div class="f-motif" aria-hidden="true"><i></i></div>' : ''));

  // (not on Home: the colours are already picked there, in the hero and in "Pick your colour")
  const brand = ft.querySelector('.foot-brand'), home = /(^|\/)(index\.html)?$/.test(location.pathname);
  if (brand && P.length && !home) {
    brand.insertAdjacentHTML('beforeend', `<div class="f-dots">${P.map((p) =>
      `<a href="product.html?shoe=${p.id}" title="${p.name}" aria-label="${p.name}" style="--c:${upper(p)}"></a>`).join('')}</div>`);
  }

  // Logo letters (they hop on hover)
  const logo = ft.querySelector('.logo');
  if (logo) {
    logo.setAttribute('aria-label', logo.textContent.trim());
    logo.innerHTML = [...logo.textContent.trim()].map((c, i) => `<span class="h-l" aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
  }

  // Dots name their pair (and price) just beneath the row
  const dots = ft.querySelector('.f-dots');
  if (dots) {
    dots.insertAdjacentHTML('beforeend', '<p class="f-name" aria-hidden="true"></p>');
    const nm = dots.querySelector('.f-name');
    dots.querySelectorAll('a').forEach((a, i) => {
      const p = P[i];
      const show = () => { nm.innerHTML = `${p.name} <span>· $${p.price.toFixed(2)}</span>`; nm.style.setProperty('--c', a.style.getPropertyValue('--c')); nm.classList.add('on'); };
      const hide = () => nm.classList.remove('on');
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
      a.addEventListener('mouseleave', hide); a.addEventListener('blur', hide);
    });
  }

  // Back to top, sitting on the divider
  const line = ft.querySelector('.foot-line');
  if (line) {
    line.insertAdjacentHTML('beforeend', '<button class="f-top" type="button" aria-label="Back to top">↑</button>');
    line.querySelector('.f-top').addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  }

  // Fade the brand block and columns up, one after another, when the footer comes into view
  const parts = ft.querySelectorAll('.foot-top > *');
  if ('IntersectionObserver' in window && parts.length) {
    parts.forEach((el, i) => { el.classList.add('f-rv'); el.style.setProperty('--d', `${i * 80}ms`); });
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ft.classList.add('f-in'); io.disconnect(); } }, { threshold: .2 });
    io.observe(ft);
  } else ft.classList.add('f-static');

  // ---- Keyboard shortcuts (every desktop page): / search · S shop · B bag · H home · ? this list ----
  // Ignored while typing in a field or with Ctrl / Cmd / Alt held, so they never get in the way.
  const KEYS = [['/', 'Search'], ['S', 'Shop all pairs'], ['B', 'Your bag'], ['H', 'Home'], ['← →', 'Next / previous colour (home and product pages)'], ['?', 'Show these shortcuts']];
  document.head.insertAdjacentHTML('beforeend', `<style>
    .f-keys { margin-left: 18px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
    .f-keys:hover, .f-keys:focus-visible { color: #fff; } .f-keys:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; border-radius: 2px; }
    .kb-scrim { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; background: rgba(20,20,20,.45); }
    .kb-dlg { width: 380px; padding: 24px 26px 22px; border-radius: 20px; background: var(--surface); color: var(--ink); font: 400 15px/1.4 'Source Sans 3', sans-serif; box-shadow: 0 24px 60px rgba(0,0,0,.3); }
    .kb-dlg h2 { margin: 0 0 14px; font: 400 26px/1.1 'Jockey One', sans-serif; }
    .kb-dlg dl { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; margin: 0; }
    .kb-dlg dt { justify-self: start; min-width: 28px; padding: 3px 8px; border-radius: 7px; background: var(--dk-surface-2, #f1f0ec); box-shadow: inset 0 -2px 0 var(--dk-line, #dcdad3); font-weight: 700; text-align: center; }
    .kb-dlg dd { margin: 0; align-self: center; color: var(--body); }
    .kb-dlg .kb-x { margin-top: 18px; width: 100%; height: 44px; border: 0; border-radius: 12px; background: var(--btn); color: var(--btn-fg); font: 600 15px/1 'Source Sans 3', sans-serif; cursor: pointer; }
  </style>`);
  let kbOpen = null;
  const kbClose = () => { if (!kbOpen) return; const back = kbOpen.back; kbOpen.remove(); kbOpen = null; if (back && back.focus) back.focus(); };
  const kbShow = () => {
    if (kbOpen) return kbClose();
    const sc = document.createElement('div'); sc.className = 'kb-scrim';
    sc.innerHTML = `<div class="kb-dlg" role="dialog" aria-modal="true" aria-labelledby="kb-h"><h2 id="kb-h">Keyboard shortcuts</h2>
      <dl>${KEYS.map(([k, d]) => `<dt>${k}</dt><dd>${d}</dd>`).join('')}</dl><button type="button" class="kb-x">Got it</button></div>`;
    sc.back = document.activeElement; document.body.append(sc); kbOpen = sc;
    sc.addEventListener('click', (e) => { if (e.target === sc || e.target.closest('.kb-x')) kbClose(); });
    sc.querySelector('.kb-x').focus();
  };
  const bottom = ft.querySelector('.foot-bottom p:last-child');
  if (bottom) {
    bottom.insertAdjacentHTML('beforeend', '<button type="button" class="f-keys" aria-keyshortcuts="?">Keyboard shortcuts</button>');
    bottom.querySelector('.f-keys').addEventListener('click', kbShow);
  }
  // Light / Dark / Auto, between the copyright line and the links (js/theme.js)
  const fb = ft.querySelector('.foot-bottom');
  if (fb && window.vanzTheme && !fb.querySelector('.mode-sw')) {
    const sw = document.createElement('div'); fb.firstElementChild.after(sw);
    vanzTheme.mountSwitch(sw, 'Appearance');
  }
  document.addEventListener('keydown', (e) => {
    if (kbOpen && (e.key === 'Escape' || e.key === 'Tab')) { e.preventDefault(); if (e.key === 'Escape') kbClose(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const el = document.activeElement;
    if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
    if (document.querySelector('.chg-scrim')) return; // a size or bag dialog is open
    const go = (url) => { e.preventDefault(); location.href = url; };
    if (e.key === '?') { e.preventDefault(); kbShow(); }
    else if (e.key === '/') { const q = document.querySelector('.q-field input, input[type="search"]'); if (q) { e.preventDefault(); q.focus(); } else go('search.html'); }
    else if (e.key === 's' || e.key === 'S') go('shop.html');
    else if (e.key === 'b' || e.key === 'B') go('cart.html');
    else if (e.key === 'h' || e.key === 'H') go('index.html');
  });
})();
