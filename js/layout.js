// Renders the shared Kerbside header and footer.
// Usage: <div data-header="shop"></div> (home | shop | about | none)
//        <div data-footer="jeju"></div> (sans | jeju | sm | inter)
(function () {
  // checkout keeps its header quiet: the logo and a reassurance line, no browsing links to wander off through
  const coHeader = () => `
  <header class="header co-header">
    <a class="logo" href="index.html">Kerbside</a>
    <p class="co-secure"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Secure checkout</p>
  </header>
  <style>.co-header .co-secure { display: flex; align-items: center; gap: 8px; margin-left: auto; font-family: var(--f-sans); font-weight: 600; font-size: 15px; color: #4a4a4a; }
    .co-header .co-secure svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }</style>`;
  const header = (active) => active === 'checkout' ? coHeader() : `
  <header class="header">
    <a class="logo" href="index.html">Kerbside</a>
    <nav class="nav">
      <a ${active === 'home' ? 'class="active" aria-current="page" ' : ''}href="index.html">Home</a>
      <a ${active === 'shop' ? 'class="active" aria-current="page" ' : ''}href="shop.html">Shop</a>
      <a ${active === 'about' ? 'class="active" aria-current="page" ' : ''}href="about.html">About</a>
    </nav>
    <div class="actions">
      <a href="search.html" aria-label="Search"><img src="assets/search.svg" alt=""></a>
      <a href="cart.html" aria-label="Bag"><img src="assets/cart.svg" alt=""></a>
      <a href="profile.html" aria-label="Account"><img src="assets/user.svg" alt=""></a>
    </div>
  </header>`;

  const footer = (variant) => `
  <footer class="footer ${variant || ''}">
    <div class="foot-top">
      <div class="foot-brand">
        <div class="logo">Kerbside</div>
        <p>Canvas sneakers for skate days and city nights. Find your colour, lace up, and make the streets your own.</p>
      </div>
      <div class="foot-col"><h4>Shop</h4><a href="shop.html?f=low">Canvas lows</a><a href="shop.html?f=high">Canvas highs</a><a href="shop.html">Colour edit</a><a href="shop.html">New arrivals</a></div>
      <div class="foot-col"><h4>Help</h4><a href="help.html">Help centre</a><a href="help.html#orders">Order tracking</a><a href="help.html#returns">Shipping &amp; returns</a><a href="help.html#contact">Contact us</a></div>
      <div class="foot-col"><h4>Follow us</h4><a href="help.html#follow">Instagram</a><a href="help.html#follow">TikTok</a><a href="help.html#follow">Facebook</a><a href="help.html#follow">Pinterest</a></div>
    </div>
    <div class="foot-line"></div>
    <div class="foot-bottom"><p>© 2026 Kerbside Inc. A design demo: no orders are processed and nothing is charged.</p><p>Privacy policy · Terms of service</p></div>
  </footer>`;

  // Confirmation pages use their own footer copy and sizes
  const confFooter = () => `
  <footer class="footer conf">
    <div class="foot-top">
      <div class="foot-brand">
        <div class="logo">Kerbside</div>
        <p>Canvas classics for everyday adventures. Find your colour, lace up, and make the streets your own.</p>
      </div>
      <div class="foot-col"><h4>SHOP</h4><a href="shop.html">All shoes</a><a href="shop.html">New arrivals</a><a href="shop.html">Trending now</a></div>
      <div class="foot-col"><h4>SUPPORT</h4><a href="help.html#orders">Order status</a><a href="help.html#shipping">Shipping &amp; delivery</a><a href="help.html#returns">Returns &amp; exchanges</a></div>
      <div class="foot-col"><h4>COMPANY</h4><a href="about.html">Our story</a><a href="help.html#contact">Careers</a><a href="about.html">Sustainability</a></div>
    </div>
    <div class="foot-line"></div>
    <div class="foot-bottom"><p>© 2026 Kerbside Inc. A design demo: no orders are processed and nothing is charged.</p><p>Privacy policy · Terms of service</p></div>
  </footer>`;

  document.querySelectorAll('[data-footer="conf"]').forEach((el) => { el.outerHTML = confFooter(); });
  document.querySelectorAll('[data-header]').forEach((el) => { el.outerHTML = header(el.dataset.header); });
  document.querySelectorAll('[data-footer]').forEach((el) => { el.outerHTML = footer(el.dataset.footer); });

  // "Skip to content": the first Tab on any page jumps past the header to the page's main content
  {
    const hd = document.querySelector('.header');
    const tgt = document.querySelector('main') || (hd && hd.nextElementSibling);
    if (tgt) {
      if (!tgt.id) tgt.id = 'main';
      if (!tgt.hasAttribute('tabindex')) tgt.setAttribute('tabindex', '-1');
      document.body.insertAdjacentHTML('afterbegin', `<a class="skip-link" href="#${tgt.id}">Skip to content</a>
        <style>.skip-link { position: fixed; left: 16px; top: -64px; z-index: 2000; padding: 12px 18px; border-radius: 10px; background: #1e1e1e; color: #fff;
          font: 600 15px/1 'Source Sans 3', sans-serif; text-decoration: none; transition: top .2s; }
          .skip-link:focus { top: 16px; outline: 2px solid #fff; outline-offset: 2px; }
          #${tgt.id}:focus { outline: none; }</style>`);
    }
  }

  // Sticky header: add a soft shadow once the page has scrolled
  const hdr = document.querySelector('.header');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
