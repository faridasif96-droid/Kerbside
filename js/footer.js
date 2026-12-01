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
    .footer .f-motif i { position: absolute; inset: 0; background: #fff; -webkit-mask: var(--mask); mask: var(--mask); }
    .footer .f-dots { display: flex; gap: 8px; margin-top: 4px; }
    .footer .f-dots a { width: 14px; height: 14px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px rgba(255,255,255,.18);
      transition: transform .2s, box-shadow .2s; }
    .footer .f-dots a:hover { transform: scale(1.25); box-shadow: 0 0 0 2px var(--ink), 0 0 0 3px rgba(255,255,255,.7); }
    .footer .foot-col a { position: relative; align-self: flex-start; }
    .footer .foot-col a::after { content: ''; position: absolute; left: 0; right: 0; bottom: -2px; height: 1.5px; border-radius: 2px;
      background: var(--f-acc); transform: scaleX(0); transform-origin: left; transition: transform .3s cubic-bezier(.2,.8,.2,1); }
    .footer .foot-col a:hover::after { transform: none; }
    .footer .logo { display: inline-block; align-self: flex-start; transition: transform .35s cubic-bezier(.2,.9,.3,1.4); }
    .footer .logo:hover { transform: rotate(-4deg) scale(1.04); }
    .footer .f-rv { opacity: 0; transform: translateY(16px); transition: opacity .7s ease, transform .7s cubic-bezier(.2,.8,.2,1); transition-delay: var(--d, 0s); }
    .footer.f-in .f-rv { opacity: 1; transform: none; }
    /* logo letters hop on hover; dots name their pair; a back-to-top button sits on the divider; the strip fills in on arrival */
    .footer .logo .h-l { display: inline-block; }
    .footer .logo:hover .h-l { animation: f-hop .45s cubic-bezier(.2,.9,.3,1.4) calc(var(--i) * 55ms); }
    @keyframes f-hop { 40% { transform: translateY(-9px) rotate(-4deg); } }
    .footer .f-dots { position: relative; }
    .footer .f-name { position: absolute; left: 0; top: calc(100% + 10px); white-space: nowrap; font: 600 13px/1.2 'Source Sans 3', sans-serif; color: var(--c, #fff);
      opacity: 0; transform: translateY(4px); transition: opacity .2s, transform .2s; pointer-events: none; }
    .footer .f-name span { color: var(--foot-muted, #a4a4a4); font-weight: 500; }
    .footer .f-name.on { opacity: 1; transform: none; }
    .footer .f-top { position: absolute; left: 50%; top: 0; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: var(--ink, #121212);
      box-shadow: inset 0 0 0 1px #3a3a3a; color: #fff; font: 400 18px/44px 'Source Sans 3', sans-serif; text-align: center; z-index: 2; cursor: pointer;
      transition: box-shadow .25s, color .25s, transform .25s cubic-bezier(.2,.9,.3,1.4); }
    .footer .f-top:hover, .footer .f-top:focus-visible { box-shadow: inset 0 0 0 1.5px var(--f-acc); color: var(--f-acc); transform: translateY(-4px); outline: none; }
    .footer .f-bar i { transform: scaleX(0); transform-origin: left; transition: transform .45s cubic-bezier(.2,.8,.2,1); transition-delay: calc(var(--i) * 60ms); }
    .footer.f-in .f-bar i, .footer.f-static .f-bar i { transform: none; }
    @media (prefers-reduced-motion: reduce) { .footer .f-rv { opacity: 1; transform: none; transition: none; }
      .footer .logo:hover .h-l { animation: none; } .footer .f-bar i { transform: none; transition: none; } }
  </style>`);

  // Accent: the profile colour once one is picked, otherwise the Kerbside orange (pattern falls back to Brick)
  let fav = null;
  try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
  const acc = S[fav] || S.red;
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
})();
