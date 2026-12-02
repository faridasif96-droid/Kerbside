/* Kerbside theme: light / dark mode and the page tint from "Your colour".
   Runs in <head> (before the page paints), so dark mode and the tint never flash.
   - vanz-theme: 'light' (the default, also when nothing is saved), 'dark' or 'auto' (follow the device)
   - vanz-fav:   your colour; none = the default Kerbside look (white pages, orange accent)
   Sets on <html>: data-theme="light|dark", data-fav="<id>" (or none), and --fav-tint (the colour behind the page wash). */
(function () {
  var d = document.documentElement;
  // the wash behind each page: a colour from the shoe itself (Chalk = its warm canvas, not black)
  var TINT = { white: '#cdbf9c', red: '#bc2d2d', black: '#3a3f47', 'orange-blue': '#137ea2', yellow: '#d29f41', green: '#316736', purple: '#725284', pink: '#b56f6b' };
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var put = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

  // a short cross-fade when you switch mode or colour (never on page load; skipped with reduced motion)
  var fadeT = 0;
  function fade() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    d.classList.add('theme-fade'); clearTimeout(fadeT); fadeT = setTimeout(function () { d.classList.remove('theme-fade'); }, 420);
  }
  function mode() { var m = get('vanz-theme'); return m === 'dark' || m === 'auto' ? m : 'light'; } // light unless you choose otherwise
  function apply() {
    var m = mode(), dark = m === 'dark' || (m === 'auto' && mq.matches);
    d.setAttribute('data-theme', dark ? 'dark' : 'light');
    d.setAttribute('data-mode', m);
    d.style.colorScheme = dark ? 'dark' : 'light';
    var fav = get('vanz-fav');
    if (TINT[fav]) { d.setAttribute('data-fav', fav); d.style.setProperty('--fav-tint', TINT[fav]); }
    else { d.removeAttribute('data-fav'); d.style.removeProperty('--fav-tint'); }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = dark ? '#141414' : '#ffffff';
  }
  apply();
  // the header and the phone's nav play their entrance once per visit; after that they're already in place on every page
  try { if (sessionStorage.getItem('kb-seen')) d.classList.add('kb-seen'); else sessionStorage.setItem('kb-seen', '1'); } catch (e) {}

  // Page to page (css/theme.css): the shoe glides between pages. A picture named kb-shoe on the old page and one on the
  // new page are morphed into each other by the browser; everything else crossfades. Only one picture per page may
  // carry the name.
  //  - Into a product page: the card picture you clicked glides into the product page's big shoe.
  //  - Out of a product page (Back, or to any page with a card for that pair, like the bag): the big shoe glides back
  //    into that pair's card picture.
  // The two pages agree through sessionStorage (kb-glide), since neither can see the other's markup.
  var SHOE = /\/(product|shoe)\.html$/, clicked = null;
  var HERO = '#hero-img .img-box, #photo';
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } };
  // a card's picture: on the Home hero the link holds every colourway, so the one showing
  var picOf = function (a) { return a && (a.querySelector('img.is-active') || a.querySelector('img')); };
  var cardFor = function (href) { return [].find.call(document.querySelectorAll('a[href*="shoe="]'), function (a) { return a.href === href && picOf(a); }); };
  window.addEventListener('click', function (e) { clicked = e.target.closest ? e.target.closest('a[href]') : null; }, true);
  window.addEventListener('pageswap', function (e) {
    ss('kb-glide', null);
    if (!e.viewTransition || !e.activation || !e.activation.entry) return;
    var to = new URL(e.activation.entry.url), hero = document.querySelector(HERO);
    if (SHOE.test(to.pathname)) {
      // the card you clicked (a colour dot or a text link to the same pair has no picture to glide)
      var link = clicked && clicked.href === to.href && picOf(clicked) ? clicked : cardFor(to.href);
      if (!link) { if (hero) hero.style.viewTransitionName = 'none'; return; }
      if (hero) hero.style.viewTransitionName = 'none'; // a related card on a product page: the big shoe steps aside
      picOf(link).style.viewTransitionName = 'kb-shoe';
      ss('kb-glide', 'in:' + to.href);
    } else if (hero && SHOE.test(location.pathname)) {
      ss('kb-glide', 'out:' + location.href); // leaving a product page: its big shoe may land in a card over there
    }
  });
  window.addEventListener('pagereveal', function (e) {
    // a page restored by Back keeps the names it was left with: clear them (two kb-shoe pictures would cancel the glide)
    document.querySelectorAll('[style*="view-transition-name"]').forEach(function (el) { el.style.viewTransitionName = ''; });
    var g = ss('kb-glide'); ss('kb-glide', null);
    if (!e.viewTransition || !g) return;
    if (g === 'in:' + location.href) { d.classList.add('kb-morph'); return; } // arrived by the glide: skip the slide-in (stays for this page view)
    if (g.indexOf('out:') === 0) {
      var pic = picOf(cardFor(g.slice(4)));
      if (!pic) return;
      pic.style.viewTransitionName = 'kb-shoe';
      e.viewTransition.finished.finally(function () { pic.style.viewTransitionName = ''; });
    }
  });
  if (mq.addEventListener) mq.addEventListener('change', function () { if (mode() === 'auto') { apply(); window.dispatchEvent(new CustomEvent('vanzthemechange')); } });
  // another tab changed the mode or colour
  window.addEventListener('storage', function (e) {
    if (e.key !== 'vanz-theme' && e.key !== 'vanz-fav') return;
    var was = d.getAttribute('data-theme'); apply();
    if (d.getAttribute('data-theme') !== was) window.dispatchEvent(new CustomEvent('vanzthemechange'));
  });
  // coming back with Back: the page may be from the cache, so re-read the settings
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var was = d.getAttribute('data-theme'), fav = d.getAttribute('data-fav'); apply();
    // the mode or colour changed on another page: pages that colour themselves in script redraw, switches resync
    if (d.getAttribute('data-theme') !== was) window.dispatchEvent(new CustomEvent('vanzthemechange'));
    if (d.getAttribute('data-theme') !== was || d.getAttribute('data-fav') !== fav) window.dispatchEvent(new CustomEvent('vanzmodechange'));
  });

  window.vanzTheme = {
    mode: mode,
    dark: function () { return d.getAttribute('data-theme') === 'dark'; },
    setMode: function (m) {
      var was = d.getAttribute('data-theme');
      fade(); put('vanz-theme', m === 'dark' || m === 'auto' ? m : null); apply();
      window.dispatchEvent(new CustomEvent('vanzmodechange')); // every switch on the page shows the new choice
      // pages that colour themselves in script (product, confirmation) redraw on this event
      if (d.getAttribute('data-theme') !== was) window.dispatchEvent(new CustomEvent('vanzthemechange'));
    },
    // id = a colour, or null for the default look
    setFav: function (id) { fade(); put('vanz-fav', TINT[id] ? id : null); apply(); },
    apply: apply,
    // A confirmation theme (bg / fg / sub / icon, and on the phone line / ph) at night: a light band (Sun, Rose, Coast)
    // swaps its pair, so the band takes the deep colour and the type the bright one. Dark bands are left as they are.
    nightBand: function (t) {
      if (d.getAttribute('data-theme') !== 'dark' || !t) return t;
      var h = /^#([0-9a-f]{6})$/i.exec(t.bg); if (!h) return t;
      var n = parseInt(h[1], 16), lum = (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
      if (lum < 0.45) return t;
      var o = {}; for (var k in t) o[k] = t[k];
      o.bg = 'color-mix(in srgb, ' + t.fg + ' 88%, #000)'; o.fg = t.bg; o.icon = t.bg;
      o.sub = 'color-mix(in srgb, ' + t.bg + ' 80%, #fff)'; // the softer line: the bright colour, lightened
      if ('line' in t) o.line = 'color-mix(in srgb, ' + t.bg + ' 34%, ' + t.fg + ')';
      if ('ph' in t) o.ph = 'rgba(255,255,255,.1)';
      return o;
    },
    reload: function () { location.reload(); }, // one shared listener: adding it twice registers it once
    // A page's own colour theme (product page panels, confirmation band) in dark mode: panels become a faint wash of
    // their colour over the dark surface, text colours are lifted until they read. Light mode: unchanged.
    // kind: 'bg' (a panel or fill), 'text' (type and icons on the page), 'keep' (a solid button and its label)
    adapt: function (kind, val) {
      if (d.getAttribute('data-theme') !== 'dark' || !val || kind === 'keep') return val;
      // a solid button fill: near-black (Chalk and Ink's buttons) would vanish at night, so it becomes the light button colour
      if (kind === 'fill') { var h = /^#([0-9a-f]{6})$/i.exec(val); if (h) { var n = parseInt(h[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; if (Math.max(r, g, b) < 70 && Math.max(r, g, b) - Math.min(r, g, b) < 16) return '#ececec'; } return val; }
      if (kind === 'page') return 'color-mix(in srgb, ' + val + ' 7%, var(--page))'; // a whole page: a faint wash on the dark page
      if (kind === 'bg') return 'color-mix(in srgb, ' + val + ' 11%, var(--surface))';
      return 'oklch(from ' + val + ' clamp(.76, l, 1) calc(c * .85) h)';
    },
    // a Light / Dark / Auto switch inside el (footer, profile); label names it for screen readers
    mountSwitch: function (el, label) {
      var I = {
        light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
        auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
      };
      var names = { light: 'Light', dark: 'Dark', auto: 'Auto' };
      el.classList.add('mode-sw'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', label || 'Appearance');
      el.innerHTML = ['light', 'dark', 'auto'].map(function (m) {
        return '<button type="button" data-mode="' + m + '"' + (m === 'auto' ? ' title="Follow your device"' : '') + '>' + I[m] + '<span>' + names[m] + '</span></button>';
      }).join('');
      var sync = function () { var cur = mode(); el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === cur)); }); };
      el.addEventListener('click', function (e) { var b = e.target.closest('button[data-mode]'); if (!b) return; window.vanzTheme.setMode(b.dataset.mode); sync(); });
      window.addEventListener('storage', sync); window.addEventListener('vanzmodechange', sync);
      sync();
      return el;
    },
  };
})();
