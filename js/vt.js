// One continuous site: every page change is a cross-document view transition (Chrome, Edge, Safari 18.2+; other
// browsers load the page as before). The header and the phone's bottom nav stay put while the page under them
// fades across and settles 8px, and tapping a shoe card in Shop or Search morphs the card into the product page:
// the photo grows into the big shoe and the card's colour panel into the product's colour plate; Back reverses it.
// Loaded as a plain script in <head> on every page, so the handlers exist before the first frame, and a
// <link rel="expect" href="#kb-built" blocking="render"> holds that frame until the end of <body> is parsed, so the
// scripts have drawn the page before it shows: nothing pops in mid-fade.
(function () {
  // pages download while the pointer rests on (or presses) a link, so they are already here when it's clicked
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({ prefetch: [{ where: { href_matches: '/*' }, eagerness: 'moderate' }] });
    document.head.appendChild(rules);
  }

  if (!('onpagereveal' in window)) return;

  const style = document.createElement('style');
  style.textContent = `@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
  .header { view-transition-name: kb-head; }
  .m-nav { view-transition-name: kb-nav; }
  ::view-transition-group(kb-head), ::view-transition-group(kb-nav) { animation-duration: .32s; animation-timing-function: cubic-bezier(.23, 1, .32, 1); }
  ::view-transition-old(root) { animation: kb-page-out .18s cubic-bezier(.23, 1, .32, 1) both; }
  ::view-transition-new(root) { animation: kb-page-in .36s cubic-bezier(.23, 1, .32, 1) both; }
  @keyframes kb-page-out { to { opacity: 0; } }
  @keyframes kb-page-in { from { opacity: 0; translate: 0 8px; } }
  ::view-transition-group(kb-shoe), ::view-transition-group(kb-wash) { animation-duration: .7s; animation-timing-function: var(--ease-drawer); }
  ::view-transition-old(kb-shoe), ::view-transition-new(kb-shoe), ::view-transition-old(kb-wash), ::view-transition-new(kb-wash) { height: 100%; }
}`;
  document.head.appendChild(style);

  // [card, its colour panel, its shoe photo]: desktop cards, phone Shop cards, phone Search rows
  const LIST = [['.p-card', '.p-img', '.p-art img'], ['.cell .card', '.plate', '.plate img'], ['.res', '.th', '.th img']];
  // [colour plate, shoe] on the product page (desktop, phone)
  const HERO = [['#pdp .plate', '#hero-img .img-box'], ['#plate', '#photo']];

  const idOf = (u) => { try { return new URL(u, location.href).searchParams.get('shoe'); } catch (e) { return null; } };
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const pair = (root, [, w, s]) => { const wash = root.querySelector(w), shoe = root.querySelector(s); return wash && shoe && inView(wash) ? [wash, shoe] : null; };
  const fromCard = (a) => { for (const l of LIST) { const c = a.closest(l[0]); if (c) return pair(c, l); } return null; };
  const cardFor = (id) => {
    for (const l of LIST) for (const c of document.querySelectorAll(l[0])) {
      const a = c.matches('a') ? c : c.querySelector('a[href*="shoe="]');
      if (a && idOf(a.href) === id) { const p = pair(c, l); if (p) return p; }
    }
    return null;
  };
  const hero = () => { for (const [w, s] of HERO) { const p = pair(document, ['', w, s]); if (p) return p; } return null; };

  let named = [], hid = [], tap = null;
  const name = (p) => { if (!p) return; p[0].style.viewTransitionName = 'kb-wash'; p[1].style.viewTransitionName = 'kb-shoe'; named = p; };
  // the page being left drops the heart and arrow buttons on its panel, which would stretch as the panel changes shape
  const hideControls = () => { if (!named[0]) return; hid = [...named[0].querySelectorAll('button, [role="button"], .pn-hint')]; hid.forEach((el) => el.style.visibility = 'hidden'); };
  const clear = () => { named.forEach((el) => el.style.removeProperty('view-transition-name')); hid.forEach((el) => el.style.removeProperty('visibility')); named = []; hid = []; };

  addEventListener('click', (e) => { tap = e.target.closest && e.target.closest('a[href]'); }, true);

  // Leaving: the tapped card, or else this page's own big shoe (going back, or to another colour)
  addEventListener('pageswap', (e) => {
    clear();
    const to = e.activation && e.activation.entry && e.activation.entry.url;
    if (e.viewTransition) {
      name((tap && (!to || tap.href === to) && fromCard(tap)) || hero());
      hideControls();
      e.viewTransition.finished.finally(clear);
    }
    tap = null;
  });

  // Arriving: the product page's big shoe, or back on a list, the card of the shoe just left
  addEventListener('pagereveal', (e) => {
    clear();
    if (!e.viewTransition) return;
    const act = window.navigation && navigation.activation, from = act && act.from ? act.from.url : document.referrer;
    const id = idOf(from);
    name(hero() || (id && cardFor(id)));
    e.viewTransition.finished.finally(clear);
  });
})();
