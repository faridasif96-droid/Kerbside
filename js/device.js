// Links the desktop site (/) and the mobile site (/mobile/).
// Load in <head> with data-site="desktop" or data-site="mobile":
//   <script src="js/device.js" data-site="desktop"></script>
// - Phones opening a desktop page go to its mobile twin; computers (≥ 1024px) opening a mobile page go to the desktop twin.
// - The "Mobile site" link (desktop footer) and the "Desktop site" links (mobile footer + drawer) switch by hand;
//   that choice lasts for the visit (this tab) only, so the device is detected again next time.
// - The shoe being viewed (and size / quantity) carries across.
(function () {
  const me = document.currentScript, site = me.dataset.site, root = site === 'mobile' ? '../' : '';
  const KEY = 'vanz-site';
  const page = location.pathname.split('/').pop() || 'index.html';
  const q = new URLSearchParams(location.search);
  const toM = (id) => (id === 'orange-blue' ? 'orange' : id);
  const toD = (id) => (id === 'orange' ? 'orange-blue' : id);

  // page twins: [target page, keep the shoe/size/qty?]
  const D2M = { 'index.html': 'index.html', 'shop.html': 'shop.html', 'search.html': 'search.html', 'cart.html': 'bag.html',
    'profile.html': 'profile.html', 'product.html': 'shoe.html', 'checkout.html': 'bag.html', 'confirmation.html': 'confirmation.html' };
  const M2D = { 'index.html': 'index.html', 'shop.html': 'shop.html', 'search.html': 'search.html',
    'profile.html': 'profile.html', 'shoe.html': 'product.html', 'bag.html': 'cart.html', 'payment.html': 'checkout.html',
    'confirmation.html': 'confirmation.html' };

  function twin() {
    const map = site === 'desktop' ? D2M : M2D, target = map[page];
    if (!target) return null; // e.g. About has no mobile version
    const p = new URLSearchParams();
    if (q.get('shoe')) p.set('shoe', site === 'desktop' ? toM(q.get('shoe')) : toD(q.get('shoe')));
    ['size', 'qty'].forEach((k) => { if (q.get(k)) p.set(k, q.get(k)); });
    const s = p.toString();
    return (site === 'desktop' ? 'mobile/' : '../') + target + (s ? '?' + s : '') + location.hash;
  }
  window.vanzTwin = twin;

  // Automatic switch: phones get the mobile site, computers get the desktop site, every time the site is opened.
  // Picking a site by hand ("Mobile site" / "Desktop site" links) only lasts for that visit (this tab), so the next time
  // the site is opened it detects the device again. (It used to be remembered for good, which kept phones on the desktop site.)
  let pref = null;
  try { localStorage.removeItem(KEY); } catch (e) {}              // forget the old, permanent choice
  try { pref = sessionStorage.getItem(KEY); } catch (e) {}
  const t = twin();
  // Desktop pages use a fixed 1440px viewport, so media queries can't see a phone: use the real screen size.
  // The screen's shorter side catches phones held sideways too; a phone-like browser (touch + phone user agent) counts as well.
  const sw = screen.width || Infinity, sh = screen.height || Infinity;
  const short = Math.min(sw, sh);
  const phoneUA = /iPhone|iPod|Android.+Mobile|Windows Phone|Mobi/i.test(navigator.userAgent || '');
  const isPhone = short <= 760 || (phoneUA && (navigator.maxTouchPoints || 0) > 0);
  // the screen's width the way it is held now (iOS always reports the portrait size, so ask which way round it is)
  const across = matchMedia('(orientation: portrait)').matches ? short : Math.max(sw, sh);
  // a touch tablet held upright (an iPad or Android tablet under 1024px across) would show the 1440px desktop page at
  // about half size, with 8px text: it gets the mobile site instead, and the desktop site once it is turned sideways
  const touchOnly = (navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer: coarse)').matches;
  const narrowTablet = touchOnly && across < 1024;
  const w = Math.min(across, window.outerWidth || Infinity, site === 'mobile' ? window.innerWidth : Infinity);
  // a computer window narrower than half the 1440px frame (720px, counting browser zoom back in) can't fit the desktop
  // page even scaled down, and would scroll sideways: the mobile site fits it
  const narrowWin = (window.innerWidth || Infinity) * zoomGuess() < 720;
  if (t && !pref && window.top === window.self) {
    if (site === 'desktop' && (isPhone || narrowTablet || narrowWin)) { location.replace(t); return; }
    if (site === 'mobile' && !isPhone && w >= 1024) { location.replace(t); return; }
  }

  // Desktop pages are laid out on a 1440px frame. On a narrower window (a 1280 or 1366px laptop, a tablet, or 1440 less
  // its scrollbar) the frame is scaled down to fit, instead of being cut off on the right and scrolling sideways.
  // A style tag (rather than a style on .page) so it applies before the page is drawn; it follows window resizes.
  if (site === 'desktop') {
    const fit = document.createElement('style');
    document.head.appendChild(fit);
    // the scrollbar's room is kept from the start, so the width measured now is the width the page will have
    const GUTTER = 'html { scrollbar-gutter: stable; }';
    fit.textContent = GUTTER;
    const fitDesktop = () => {
      const cw = document.documentElement.clientWidth || window.innerWidth;
      // Browser zoom (Ctrl +) narrows the page in CSS pixels; scaling the frame down by that much would undo the zoom and
      // leave the text the same size. So count the zoom back in: only a window that is really narrow gets scaled.
      const zl = zoomGuess();
      const z = cw * zl < 1440 ? Math.max(.5, Math.floor(cw * zl / 1440 * 1000) / 1000) : 1;
      window.kbZoom = z;
      fit.textContent = GUTTER + (z < 1 ? ` .page { zoom: ${z}; }` : '');
    };
    fitDesktop();
    window.addEventListener('resize', fitDesktop);
    // the scrollbar appears once the page is taller than the window, which narrows it: fit again then
    document.addEventListener('DOMContentLoaded', fitDesktop);
    window.addEventListener('load', fitDesktop);
  }

  // Browser zoom, as best a page can tell: the window's outer size over the page's inner size (Chrome, Edge and Safari
  // report the outer size unzoomed). The width alone is fooled by anything that takes room beside the page (DevTools
  // docked at the side, an app's browser pane), while zoom scales the height by the same amount: so the height has to
  // agree, after allowing about 120px for the browser's own toolbars. Anything under 1.1 is just the window's borders.
  function zoomGuess() {
    const ow = window.outerWidth || 0, oh = window.outerHeight || 0, iw = window.innerWidth || 1, ih = window.innerHeight || 1;
    const r = Math.min(ow / iw, oh / (ih + 120));
    return r > 1.1 ? Math.min(r, 5) : 1;
  }

  // manual switch link
  function link(label, cls) {
    const a = document.createElement('a');
    a.className = cls; a.textContent = label;
    a.href = twin() || (site === 'desktop' ? 'mobile/index.html' : '../index.html');
    a.addEventListener('click', () => { try { sessionStorage.setItem(KEY, site === 'desktop' ? 'mobile' : 'desktop'); } catch (e) {} });
    return a;
  }
  function place() {
    if (site === 'desktop') {
      // footer bottom row, next to Privacy / Terms
      const fb = document.querySelector('.foot-bottom');
      if (fb && !fb.querySelector('.site-switch')) {
        const a = link('Mobile site', 'site-switch');
        a.style.cssText = 'color:inherit;text-decoration:underline;text-underline-offset:3px;margin-left:16px';
        (fb.lastElementChild || fb).append(a);
      }
    } else {
      // the mobile footer and drawer already carry "Desktop site" links: point them at this page's desktop twin
      const existing = [...document.querySelectorAll('a')].filter((a) => a.textContent.trim() === 'Desktop site' && !a.classList.contains('site-switch'));
      existing.forEach((a) => {
        a.classList.add('site-switch');
        a.href = twin() || '../index.html';
        a.addEventListener('click', () => { try { sessionStorage.setItem(KEY, 'desktop'); } catch (e) {} });
      });
      if (!existing.length && !document.querySelector('.site-switch')) {
        const a = link('Desktop site', 'site-switch');
        a.style.cssText = 'display:block;width:100%;text-align:center;padding:14px 0 24px;font:400 13px/1.3 Inter,sans-serif;color:#5c5c5c;text-decoration:underline;text-underline-offset:3px';
        document.body.style.flexDirection = 'column'; document.body.style.alignItems = 'center';
        document.body.append(a);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(place, 0));
  else setTimeout(place, 0);
})();
