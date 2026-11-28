// Renders the shared Kerbside header and footer.
// Usage: <div data-header="shop"></div> (home | shop | about | none)
//        <div data-footer="jeju"></div> (sans | jeju | sm | inter)
(function () {
  const header = (active) => `
  <header class="header">
    <a class="logo" href="index.html">Kerbside</a>
    <nav class="nav">
      <a ${active === 'home' ? 'class="active" ' : ''}href="index.html">Home</a>
      <a ${active === 'shop' ? 'class="active" ' : ''}href="shop.html">Shop</a>
      <a ${active === 'about' ? 'class="active" ' : ''}href="about.html">About</a>
    </nav>
    <div class="actions">
      <a href="search.html" aria-label="Search"><img src="assets/search.svg" alt=""></a>
      <a href="cart.html" aria-label="Cart"><img src="assets/cart.svg" alt=""></a>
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
      <div class="foot-col"><h4>Shop</h4><a href="shop.html">Canvas Lows</a><a href="shop.html">Canvas Highs</a><a href="shop.html">Colour Edit</a><a href="shop.html">New Arrivals</a></div>
      <div class="foot-col"><h4>Help</h4><a href="#">Support Center</a><a href="#">Order Tracking</a><a href="#">Shipping &amp; Returns</a><a href="#">Contact Us</a></div>
      <div class="foot-col"><h4>Follow Us</h4><a href="#">Instagram</a><a href="#">TikTok</a><a href="#">Facebook</a><a href="#">Pinterest</a></div>
    </div>
    <div class="foot-line"></div>
    <div class="foot-bottom"><p>© 2026 Kerbside Inc. All rights reserved.</p><p>Privacy Policy · Terms of Service</p></div>
  </footer>`;

  // Confirmation pages use their own footer copy and sizes
  const confFooter = () => `
  <footer class="footer conf">
    <div class="foot-top">
      <div class="foot-brand">
        <div class="logo">Kerbside</div>
        <p>Canvas classics for everyday adventures. Find your colour, lace up, and make the streets your own.</p>
      </div>
      <div class="foot-col"><h4>SHOP</h4><a href="shop.html">All Shoes</a><a href="shop.html">New Arrivals</a><a href="shop.html">Trending Now</a></div>
      <div class="foot-col"><h4>SUPPORT</h4><a href="#">Order Status</a><a href="#">Shipping &amp; Delivery</a><a href="#">Returns &amp; Exchanges</a></div>
      <div class="foot-col"><h4>COMPANY</h4><a href="about.html">Our Story</a><a href="#">Careers</a><a href="#">Sustainability</a></div>
    </div>
    <div class="foot-line"></div>
    <div class="foot-bottom"><p>© 2026 Kerbside Inc. All rights reserved.</p><p>Privacy Policy · Terms of Service</p></div>
  </footer>`;

  document.querySelectorAll('[data-footer="conf"]').forEach((el) => { el.outerHTML = confFooter(); });
  document.querySelectorAll('[data-header]').forEach((el) => { el.outerHTML = header(el.dataset.header); });
  document.querySelectorAll('[data-footer]').forEach((el) => { el.outerHTML = footer(el.dataset.footer); });

  // Sticky header: add a soft shadow once the page has scrolled
  const hdr = document.querySelector('.header');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
