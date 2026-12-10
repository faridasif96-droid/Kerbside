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
      // a neutral grey or black (Chalk's and Ink's type): flipped, so the darkest heading becomes the brightest at night
      // instead of every grey landing on the same dull mid-grey
      var g = /^#([0-9a-f]{6})$/i.exec(val);
      if (g) { var q = parseInt(g[1], 16), qr = q >> 16, qg = q >> 8 & 255, qb = q & 255; if (Math.max(qr, qg, qb) - Math.min(qr, qg, qb) < 12) return 'oklch(from ' + val + ' clamp(.76, 1.16 - l, .93) 0 0)'; }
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
// A big colour change, done by the graphics card: the element takes its new background at once, and a layer of the
// old colour on top of that background (under all its content) fades away. Fading background-color itself repaints
// the whole area on every frame, which is what made the Home slideshow's colour changes heavy.
// Call kbWash.before(els) before changing the colours, then kbWash.fade(snapshot) after. Only positioned elements
// can hold the layer; give a static one a CSS background-color transition instead.
window.kbWash = {
  before: function (els) { return els.filter(Boolean).map(function (el) { return [el, getComputedStyle(el).backgroundColor]; }); },
  fade: function (snap, ms) {
    snap.forEach(function (pair) {
      var el = pair[0], from = pair[1];
      var cs = getComputedStyle(el);
      if (!el.animate || cs.position === 'static' || from === cs.backgroundColor) return;
      var w = document.createElement('i');
      w.setAttribute('aria-hidden', 'true');
      w.style.cssText = 'position:absolute;inset:0;border-radius:inherit;background:' + from + ';z-index:-1;pointer-events:none';
      el.style.isolation = 'isolate'; // the layer sits above the element's own background and below everything in it
      el.appendChild(w);
      var a = w.animate({ opacity: [1, 0] }, { duration: ms || 900, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
      a.finished.then(function () { w.remove(); }, function () { w.remove(); });
    });
  },
};
