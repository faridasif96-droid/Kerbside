// Kerbside mobile — shared bottom nav, burger drawer, and shoe catalogue.
window.M_SHOES = {
  white:  { name: 'Chalk Low',   cat: 'Unisex · Low top',   price: 39.99, img: 'chalk',  plate: '#bfbfbf', page: '#e6e6e6' },
  red:    { name: 'Brick Low',   cat: 'Unisex · Low top',   price: 39.99, img: 'brick',  plate: '#cc7075', page: '#f5d6d6' },
  black:  { name: 'Ink High',    cat: 'Unisex · High top',   price: 59.99, img: 'ink',    plate: '#474747', page: '#e0e0e0' },
  orange: { name: 'Coast High',  cat: 'Unisex · High top',   price: 59.99, img: 'coast',  plate: '#e07347', page: '#ffdec4' },
  yellow: { name: 'Sun Low',     cat: 'Unisex · Low top', price: 39.99, img: 'sun',    plate: '#eccb6a', page: '#fdf3d2' },
  green:  { name: 'Forest Low',  cat: 'Unisex · Low top', price: 39.99, img: 'forest', plate: '#8fbf86', page: '#e2f0de' },
  purple: { name: 'Violet High', cat: 'Unisex · High top', price: 59.99, img: 'violet', plate: '#a98bc4', page: '#ece3f5' },
  pink:   { name: 'Rose High',   cat: 'Unisex · High top', price: 59.99, img: 'rose',   plate: '#e7a9b4', page: '#fbe3e8' },
};
// desktop product id → mobile shoe id (only Coast differs)
window.mFromDesk = (id) => (id === 'orange-blue' ? 'orange' : id);
// The pair a page's ?shoe= names. Desktop ids work too (a shared desktop link: orange-blue → Coast).
// An id that isn't a Kerbside pair falls back to Chalk Low and is flagged (.missing), so the page can say so.
window.mShoe = () => {
  const raw = new URLSearchParams(location.search).get('shoe'), id = raw && mFromDesk(raw);
  const ok = !!(id && M_SHOES[id]);
  return Object.assign({ id: ok ? id : 'white', missing: !!raw && !ok }, M_SHOES[ok ? id : 'white']);
};
window.money = (n) => '$' + n.toFixed(2);

// Shoe signatures (shared with the desktop pages via js/products.js): pattern, outlined word, accent colour.
window.mSig = (id) => (window.VANZ_SIG || {})[id === 'orange' ? 'orange-blue' : id];
// Put a shoe's pattern (and optionally its outlined name) inside a plate/thumbnail element.
// opts: { word: fontSizePx, ink: true to draw the pattern in the shoe colour instead of white }
window.mDecorate = (el, id, opts = {}) => {
  const g = mSig(id);
  if (!g || !el) return g;
  el.classList.add('m-sig-host');
  el.style.setProperty('--m', g.m);
  el.style.setProperty('--mask', g.mask);
  el.insertAdjacentHTML('afterbegin', `<div class="m-motif${opts.ink ? ' ink' : ''}" aria-hidden="true"><i></i></div>` +
    (opts.word ? `<div class="m-word" aria-hidden="true" style="font-size:${opts.word}px">${g.word}</div>` : ''));
  return g;
};

// Fit any phone: the screens are laid out on a 430px-wide frame, so on narrower phones (e.g. 320–414px)
// the whole frame is scaled down to the phone's width. window.mZoom() gives the current scale for scripts
// that turn finger/pointer distances into layout pixels.
window.mZoom = () => +(document.querySelector('.screen')?.style.zoom || 1);
(function () {
  const fitPhone = () => {
    const s = document.querySelector('.screen'); if (!s) return;
    const w = document.documentElement.clientWidth || window.innerWidth;
    const z = w < 430 ? Math.max(.6, w / 430) : 1;
    s.style.zoom = z === 1 ? '' : String(Math.floor(z * 1000) / 1000);
    fitType();
  };
  // iPhones zoom the whole page into any text box whose type is under 16px on screen. The scaled-down frame shrinks
  // the boxes' type with it, so each box is sized up by the same amount (never below its own size) to land at 16px.
  const fitType = (only) => {
    const z = mZoom();
    (only ? [only] : document.querySelectorAll('.screen :is(input:not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea)')).forEach((el) => {
      if (!el.dataset.fs) { el.style.fontSize = ''; el.dataset.fs = parseFloat(getComputedStyle(el).fontSize) || 16; }
      const want = Math.max(+el.dataset.fs, 16 / z);
      el.style.fontSize = want > +el.dataset.fs + .01 ? want.toFixed(2) + 'px' : '';
    });
  };
  fitPhone();
  window.addEventListener('resize', fitPhone);
  window.addEventListener('orientationchange', fitPhone);
  document.addEventListener('DOMContentLoaded', () => fitType());
  document.addEventListener('focusin', (e) => { if (e.target.matches('.screen :is(input, select, textarea)')) fitType(e.target); }, true);
})();

(function () {
  const A = '../assets/m/';
  const screen = document.querySelector('.screen');
  if (!screen) return;

  // Bottom navigation: <div data-nav="home|shop|search|cart|profile|none|hide" data-top="852">
  // Five tabs, 86px apart (Shop is the main place to browse, so it sits next to Home). "hide": no nav (checkout).
  document.querySelectorAll('[data-nav="hide"]').forEach((el) => el.remove());
  document.querySelectorAll('[data-nav]').forEach((el) => {
    const cur = el.dataset.nav, top = el.dataset.top || (screen.offsetHeight - 80);
    const item = (key, href, icon, left, label, cls = '') => cur === key
      ? `<span class="${cls}" style="left:${left}px" aria-current="page" aria-label="${label}"><img src="${A}${icon}.svg" alt=""><em class="n-lbl" aria-hidden="true">${label}</em></span>`
      : `<a class="${cls}" href="${href}" style="left:${left}px" aria-label="${label}"><img src="${A}${icon}.svg" alt=""><em class="n-lbl" aria-hidden="true">${label}</em></a>`;
    el.outerHTML = `<nav class="m-nav" style="top:${top}px">
      ${item('home', 'index.html', 'nav-home', 22, 'Home')}
      ${item('shop', 'shop.html', 'nav-store', 108, 'Shop')}
      ${item('search', 'search.html', 'nav-search', 194, 'Search')}
      ${item('cart', 'bag.html', 'nav-shop', 280, 'Bag')}
      ${item('profile', 'profile.html', 'nav-user', 366, 'Profile', 'n-me')}
    </nav>`;
  });

  // Compact footer (not in the Figma frames): sits after the page content, above the bottom nav.
  // The screen grows by its height and the nav moves down below it.
  {
    const FH = 236, nav = screen.querySelector('.m-nav');
    const S = window.VANZ_SIG || {}, P = window.VANZ_PRODUCTS || [];
    let fav = null;
    try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
    const acc = S[fav] || window.VANZ_DEFAULT;
    const h = screen.offsetHeight, top = nav ? parseFloat(nav.style.top) : h;
    const up = (p) => (p.id === 'white' ? '#d8d3c6' : p.id === 'black' ? '#565656' : S[p.id] ? S[p.id].cw[0][1] : p.bg);
    screen.insertAdjacentHTML('beforeend', `
      <footer class="m-foot" style="top:${top}px;height:${FH}px;${acc ? `--mask:${acc.mask.replace(/"/g, '&quot;')};--m:${acc.m}` : ''}">
        <div class="mf-bar" aria-hidden="true">${P.map((p) => `<i style="background:${up(p)}"></i>`).join('')}</div>
        <div class="mf-motif" aria-hidden="true"><i></i></div>
        <a class="mf-logo logo" href="index.html">Kerbside</a>
        <p class="mf-tag">Canvas classics for every day. Find your colour, lace up, make the streets your own.</p>
        <nav class="mf-links" aria-label="Footer"><a href="shop.html">Shop all</a><a href="../about.html">About</a><a href="../help.html">Help</a><a href="../index.html">Desktop site</a></nav>
        <div class="mf-line"></div>
        <p class="mf-copy">© 2026 Kerbside Inc. · <a href="../case-study/index.html">The case study</a></p><p class="mf-legal">Privacy · Terms</p>
      </footer>`);
    const ft = screen.querySelector('.m-foot');
    // black accent reads as nothing on the dark footer, so lift it to white
    if (acc && acc.m === '#1e1e1e') ft.style.setProperty('--m', '#fff');
    // logo letters (they hop on hover)
    const fl = ft.querySelector('.mf-logo');
    fl.setAttribute('aria-label', 'Kerbside home');
    fl.innerHTML = [...'Kerbside'].map((c, i) => `<span class="h-l" aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
    ft.insertAdjacentHTML('beforeend', '<button class="mf-top" type="button" aria-label="Back to top">↑</button>');
    // where you are: the current page's link is marked
    const page = location.pathname.split('/').pop() || 'index.html';
    ft.querySelectorAll('.mf-links a').forEach((a) => { if (a.getAttribute('href') === page) { a.classList.add('here'); a.setAttribute('aria-current', 'page'); } });
    ft.querySelector('.mf-top').addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    // fade the parts up when the footer scrolls into view
    if ('IntersectionObserver' in window) {
      ['.mf-logo', '.mf-tag', '.mf-links', '.mf-top', '.mf-copy', '.mf-legal'].forEach((q, i) => {
        const el = ft.querySelector(q); el.classList.add('mf-rv'); el.style.setProperty('--d', `${i * 70}ms`); });
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ft.classList.add('mf-in'); io.disconnect();
        setTimeout(() => ft.querySelectorAll('.mf-rv').forEach((el) => el.classList.remove('mf-rv')), 1200); } }, { threshold: .25 });
      io.observe(ft);
    }
    screen.style.height = (h + FH) + 'px';
    if (nav) nav.style.top = (top + FH) + 'px';
  }

  // Header signature touches: accent (page's shoe colour, else the profile colour, else Brick) on the logo hover
  // and a short accent bar drawn in under the page title; the logo, burger and back link drop in on load.
  {
    let fav = null;
    try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
    const S = window.VANZ_SIG || {}, acc = S[fav] || window.VANZ_DEFAULT;
    if (acc) {
      screen.style.setProperty('--h-acc', acc.m); screen.style.setProperty('--h-mask', acc.mask);
      // the profile colour's pattern, faintly, in the top-right corner (not on the confirmation, which has its own,
      // nor on the bag and checkout, which stay plain so the pairs and the total lead)
      if (!screen.querySelector('.bg-motif') && !/\/(bag|payment)\.html$/.test(location.pathname)) screen.insertAdjacentHTML('afterbegin', '<div class="h-motif" aria-hidden="true"><i></i></div>');
    }
    const logo = screen.querySelector(':scope > p.logo');
    if (logo) { logo.classList.add('h-logo');
      logo.setAttribute('aria-label', logo.textContent.trim());
      logo.innerHTML = [...logo.textContent.trim()].map((c, i) => `<span class="h-l" aria-hidden="true" style="--i:${i}">${c}</span>`).join(''); logo.setAttribute('role', 'link'); logo.tabIndex = 0;
      const go = () => { location.href = 'index.html'; };
      logo.addEventListener('click', go); logo.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); }
    const h1 = screen.querySelector(':scope > h1');
    // (not on centred titles, nor the shoe page's name, which sits right on top of the price)
    if (h1 && !h1.classList.contains('ctr') && h1.id !== 'nm') h1.classList.add('h-title');
    screen.querySelectorAll(':scope > a[aria-label="Back"], :scope > a.back').forEach((b) => b.classList.add('h-back'));
  }

  // Bottom-nav signature touches: accent from the profile colour (default Brick), a colourway strip along the top edge
  screen.querySelectorAll('.m-nav').forEach((nav) => {
    let fav = null;
    try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
    const S = window.VANZ_SIG || {}, acc = S[fav] || window.VANZ_DEFAULT;
    if (acc) {
      nav.style.setProperty('--m', acc.m); nav.style.setProperty('--mask', acc.mask);
      // the profile colour's pattern, faintly, around the current tab
      const cur = nav.querySelector('span[aria-current]');
      if (cur) nav.insertAdjacentHTML('afterbegin', `<div class="n-motif" aria-hidden="true" style="left:${parseFloat(cur.style.left)}px"><i></i></div>`);
    }
    // the Profile tab wears a small dot of your colour once you've picked one
    const me = nav.querySelector('.n-me');
    if (me && S[fav]) {
      me.insertAdjacentHTML('beforeend', `<b class="n-dot" aria-hidden="true" style="background:${S[fav].cw[0][1]}"></b>`);
      me.setAttribute('aria-label', `Profile · your colour ${S[fav].word.charAt(0) + S[fav].word.slice(1).toLowerCase()}`);
    }
    if (window.VANZ_PRODUCTS) {
      const up = (p) => (p.id === 'white' ? '#d8d3c6' : S[p.id] ? S[p.id].cw[0][1] : p.bg);
      nav.insertAdjacentHTML('afterbegin', `<div class="n-bar" aria-hidden="true">${VANZ_PRODUCTS.map((p) => `<i style="background:${up(p)}"></i>`).join('')}</div>`);
    }
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('pointerdown', () => {
      nav.querySelectorAll('a.tap').forEach((o) => o.classList.remove('tap'));
      void a.offsetWidth; a.classList.add('tap'); nav.classList.add('n-go');
    }));
  });

  // Sticky bottom nav: the browser keeps it on the bottom of the view (position: sticky in m.css), so it never lags
  // or clips while scrolling. Its resting spot at the end of the page is its style.top (some pages move it); a sticky
  // nav sits in the normal flow, so an empty spacer of that height goes in front of it (a margin would pin it in place).
  // The shadow shows only while it's lifted off that spot.
  screen.querySelectorAll('.m-nav').forEach((nav) => {
    const gap = document.createElement('div');
    gap.className = 'n-gap'; gap.setAttribute('aria-hidden', 'true');
    nav.before(gap);
    const sync = () => { gap.style.height = nav.style.top; };
    let lastTop = nav.style.top;
    new MutationObserver(() => { if (nav.style.top !== lastTop) { lastTop = nav.style.top; sync(); } }).observe(nav, { attributes: true, attributeFilter: ['style'] });
    sync();
    let queued = false;
    const shade = () => {
      queued = false;
      const z = mZoom(), rest = screen.getBoundingClientRect().top + (parseFloat(nav.style.top) + 80) * z;
      nav.classList.toggle('n-float', rest - nav.getBoundingClientRect().bottom > 1);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(shade); } };
    ['scroll', 'resize'].forEach((e) => window.addEventListener(e, queue, { passive: true }));
    shade();
  });

  window.addEventListener('pageshow', () => screen.querySelectorAll('.m-nav').forEach((n) => { n.classList.remove('n-go'); n.querySelectorAll('a.tap').forEach((a) => a.classList.remove('tap')); }));

  // Burger + drawer: <button data-burger></button>
  const burger = document.querySelector('[data-burger]');
  if (burger) {
    burger.className = 'burger';
    burger.setAttribute('aria-label', 'Open menu');
    burger.innerHTML = `<img src="${A}burger.svg" alt="">`;
    screen.insertAdjacentHTML('beforeend', `
      <div class="scrim"></div>
      <aside class="drawer" aria-label="Menu">
        <p class="abs t logo" style="left:24px;top:20px;width:170px;font-size:54px;color: oklch(from var(--m-ink) clamp(var(--l-lo), l, 1) calc(c * var(--c-k, 1)) h)">Kerbside</p>
        <button class="d-close" type="button" aria-label="Close menu"></button>
        <a class="d-me" href="profile.html"><span class="d-av" aria-hidden="true"><i></i><b>MC</b></span><span class="d-hi">Hi, Maya<small>Your colour: <em class="d-fav"></em></small></span></a>
        <!-- the tab bar already has Home, Shop, Search, Bag and Profile: the menu holds only what it doesn't -->
        <a class="item" href="../about.html" style="top:138px"><img src="${A}nav-about.svg" alt="" style="width:24px;height:24px"><span>About Kerbside</span></a>
        <a class="item" href="../help.html" style="top:214px"><img src="${A}nav-help.svg" alt="" style="width:24px;height:24px"><span>Help &amp; sizing</span></a>
        <a class="item" href="../index.html" style="top:290px"><img src="${A}nav-desktop.svg" alt="" style="width:24px;height:24px"><span>Desktop site</span></a>
        <div class="abs d-mode" style="left:16px;top:368px"></div>
        <div class="d-foot">
          <div class="df-bar" aria-hidden="true"></div>
          <div class="d-motif" aria-hidden="true"><i></i></div>
          <p class="df-tag t jk">Find your next pair.</p>
          <p class="df-copy">© 2026 Kerbside Inc.</p>
        </div>
      </aside>`);
    // Signature touches: accent = the colour picked on the profile (default Brick), current page marked,
    // and the accent's pattern faintly behind the tagline.
    const drawer = screen.querySelector('.drawer');
    let fav = null;
    try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
    const acc = (window.VANZ_SIG || {})[fav] || window.VANZ_DEFAULT;
    if (acc) { drawer.style.setProperty('--m', acc.m); drawer.style.setProperty('--mask', acc.mask); }
    const here = location.pathname.split('/').pop() || 'index.html';
    drawer.querySelectorAll('a.item').forEach((a, i) => {
      a.style.setProperty('--i', i);
      if (a.getAttribute('href') === here) a.classList.add('here');
    });
    // Drawer footer: the colourway strip along its top edge
    const S8 = window.VANZ_SIG || {};
    const dfUp = (p) => (p.id === 'white' ? '#d8d3c6' : S8[p.id] ? S8[p.id].cw[0][1] : p.bg);
    drawer.querySelector('.df-bar').innerHTML = (window.VANZ_PRODUCTS || []).map((p, i) =>
      `<i style="background:${dfUp(p)};--i:${i}"></i>`).join('');
    // mini colour dots (each opens its pair); hovering one shows its name where the copyright line sits
    const dfoot = drawer.querySelector('.d-foot'), mShoeFor = Object.fromEntries((window.VANZ_PRODUCTS || []).map((p) => [p.id, mFromDesk(p.id)]));
    dfoot.insertAdjacentHTML('beforeend', `<p class="df-name" aria-hidden="true"></p><div class="df-dots">${(window.VANZ_PRODUCTS || []).map((p) =>
      `<a href="${mShoeFor[p.id] ? `shoe.html?shoe=${mShoeFor[p.id]}` : `../product.html?shoe=${p.id}`}" title="${p.name}" aria-label="${p.name}" style="--c:${dfUp(p)}"></a>`).join('')}</div>`);
    const dfName = dfoot.querySelector('.df-name'), dfCopy = dfoot.querySelector('.df-copy');
    dfoot.querySelectorAll('.df-dots a').forEach((a) => {
      const show = () => { dfName.textContent = a.title; dfName.style.color = a.style.getPropertyValue('--c') === '#d8d3c6' ? '#8f8a7c' : a.style.getPropertyValue('--c');
        dfName.classList.add('on'); dfCopy.classList.add('swap'); };
      const hide = () => { dfName.classList.remove('on'); dfCopy.classList.remove('swap'); };
      a.addEventListener('pointerenter', show); a.addEventListener('focus', show);
      a.addEventListener('pointerleave', hide); a.addEventListener('blur', hide);
    });
    // Light / Dark / Auto (js/theme.js)
    if (window.vanzTheme) vanzTheme.mountSwitch(drawer.querySelector('.d-mode'), 'Appearance');
    if (acc) drawer.querySelector('.d-fav').textContent = acc.isDefault ? 'Default' : acc.word.charAt(0) + acc.word.slice(1).toLowerCase();

    // Saved: the pairs you've hearted, as small tiles under the menu (hidden when there are none)
    let hearts = [];
    try { hearts = JSON.parse(localStorage.getItem('vanz-saved') || '[]'); } catch (e) {}
    const savedIds = hearts.map(mFromDesk).filter((id) => window.M_SHOES && M_SHOES[id]);
    if (savedIds.length) {
      drawer.insertAdjacentHTML('beforeend', `<p class="abs t jk d-head" style="left:24px;top:436px;width:238px;font-size:18px">Saved <span>${savedIds.length}</span></p>
        <div class="d-saved">${savedIds.slice(0, 4).map((id, i) => `<a href="shoe.html?shoe=${id}" aria-label="${M_SHOES[id].name} (saved)" data-id="${id}"
          style="background:${M_SHOES[id].plate};--i:${i + 5}"><img src="../assets/shoes/${M_SHOES[id].img}.webp" alt=""></a>`).join('')}</div>`);
      drawer.querySelectorAll('.d-saved a').forEach((el) => mDecorate(el, el.dataset.id));
    }

    // Fit the drawer to the part of the screen you're looking at, so its footer is always in view,
    // and hold the page still while it's open
    const fit = () => {
      const r = screen.getBoundingClientRect(), z = mZoom(); // rects are in scaled pixels on small phones
      const top = Math.max(0, -r.top) / z, h = (Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top)) / z;
      drawer.style.top = top + 'px';
      drawer.style.height = Math.min(screen.offsetHeight - top, Math.max(h, 700)) + 'px';
    };
    // Open: the menu takes focus and the page behind it can't be reached (Tab stays in the menu).
    // Closed: the menu's links are out of the tab order, and focus goes back to the burger.
    drawer.id = 'm-drawer'; drawer.inert = true;
    drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true');
    burger.setAttribute('aria-controls', 'm-drawer'); burger.setAttribute('aria-expanded', 'false');
    const behind = new Set(); // what this menu made inert, so it only undoes its own
    let open = false;
    const toggle = (on) => {
      if (on === open) return;
      open = on;
      if (on) fit();
      screen.classList.toggle('drawer-open', on);
      document.documentElement.style.overflow = on ? 'hidden' : '';
      burger.setAttribute('aria-expanded', String(on));
      drawer.inert = !on;
      if (on) {
        [...screen.children].forEach((el) => { if (el !== drawer && !el.inert) { el.inert = true; behind.add(el); } });
        drawer.querySelector('.d-close').focus({ preventScroll: true });
      } else {
        behind.forEach((el) => { el.inert = false; }); behind.clear();
        burger.focus({ preventScroll: true });
      }
    };
    drawer.querySelector('.d-close').addEventListener('click', () => toggle(false));
    burger.addEventListener('click', () => toggle(true));
    screen.querySelector('.scrim').addEventListener('click', () => toggle(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
  }
})();
