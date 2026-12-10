// Scroll reveal, shared by the desktop and phone pages: content below the fold rises 28px and fades in as it scrolls into view,
// and pieces that arrive together (a row of cards, a list) follow each other 70ms apart, left to right, top to bottom.
// Anything already on screen when the page opens, or scrolled past without being seen, just shows: nothing is ever
// hidden that the visitor is looking at. Off entirely under reduced motion.
// Loaded in <head> with defer + blocking="render", so the first frame already knows what waits below.
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // What reveals, page by page (selectors that match nothing on a page are skipped)
  const ITEMS = [
    '.catalog .sec-head', '.catalog .row > *', '.promise', '.kerb-photo', '.kerb-text > *',   // home
    '.p-card',                                                                                 // shop, search
    '.block-in > h2', '#features > *', '#related > *', '#banner-sec > *',                      // product
    '.believe > *', '.b-list > li', '#kerb > *', '#pairs', '#cta-h', '.cta-acts',              // about
    '.h-sec',                                                                                  // help
    '#picks > *',                                                                              // bag
    '.screen > .row', '.screen > .res', '.screen > .menu', '.screen > .kerb > *',           // phone (the footers reveal themselves)
  ].join(', ');
  // A card or row that already has one of these entrances, but starts below the fold, rises in with the scroll instead
  // (its own entrance would play off-screen, unseen); anything with other animations is left alone
  const ENTRANCES = /^(m-rise|p-rise|card-rise|rise)$/;

  const css = document.createElement('style');
  css.textContent = `.kb-rv { opacity: 0; }
.kb-rv-in { animation: kb-rv .8s cubic-bezier(.23, 1, .32, 1) var(--rv-d, 0ms) backwards; }
.kb-rv-own { animation: none !important; }
.kb-rv-own.kb-rv-in { animation: kb-rv .8s cubic-bezier(.23, 1, .32, 1) var(--rv-d, 0ms) backwards !important; }
@keyframes kb-rv { from { opacity: 0; translate: 0 28px; } }`;
  document.head.appendChild(css);

  const pending = new Set();
  let frame = 0;
  const line = () => innerHeight * 0.92;

  const check = () => {
    frame = 0;
    const now = [], atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; // nothing more to scroll: show the rest
    pending.forEach((el) => {
      if (!el.isConnected) { pending.delete(el); return; }
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;                                                       // hidden right now (a filtered-out card)
      if (r.bottom <= 0) { el.classList.remove('kb-rv'); pending.delete(el); return; }         // scrolled past unseen: just show it
      if (r.top < (atEnd ? innerHeight : line())) { now.push([el, r]); pending.delete(el); }
    });
    now.sort((a, b) => (a[1].top - b[1].top) || (a[1].left - b[1].left));
    now.forEach(([el], i) => {
      el.style.setProperty('--rv-d', Math.min(i * 70, 420) + 'ms');
      el.classList.remove('kb-rv'); el.classList.add('kb-rv-in');
      el.addEventListener('animationend', function done(e) {
        if (e.target !== el) return;
        el.classList.remove('kb-rv-in'); el.style.removeProperty('--rv-d'); el.removeEventListener('animationend', done);
      });
    });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };

  // Hide only what is still below the fold
  const scan = () => {
    document.querySelectorAll(ITEMS).forEach((el) => {
      if (pending.has(el) || el.dataset.kbRv) return;
      el.dataset.kbRv = '1';
      if (el.closest('header, footer, [aria-hidden="true"]')) return;
      const names = getComputedStyle(el).animationName.split(/,\s*/);
      const own = names[0] !== 'none';
      if (own && !names.every((n) => ENTRANCES.test(n))) return;
      if (el.getBoundingClientRect().top < innerHeight) return; // even partly on screen: leave it be
      el.classList.add('kb-rv'); if (own) el.classList.add('kb-rv-own'); // kb-rv-own stays, so the old entrance never replays
      pending.add(el);
    });
  };

  scan();
  new MutationObserver(() => { scan(); schedule(); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule); // back to a page from the cache: show what is in view
})();
