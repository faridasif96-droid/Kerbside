// Desktop header signature touches, shared by every desktop page (load after layout.js and products.js).
// - accent: the colour picked on the profile page (falls back to the Kerbside orange)
// - nav: an underline that draws in on hover / the current page
// - a colourway bar of all eight uppers that slides in along the bottom once the page scrolls
// - small hover moves on the logo and icons, and a staggered fade-in on load
(function () {
  const hdr = document.querySelector('.header');
  if (!hdr) return;

  document.head.insertAdjacentHTML('beforeend', `<style>
    .header { --h-acc: var(--accent); }
    .header .logo { display: inline-block; transition: color .3s, transform .35s cubic-bezier(.2,.9,.3,1.4); }
    .header .logo:hover { color: oklch(from var(--h-acc) clamp(var(--l-lo), l, 1) calc(c * var(--c-k, 1)) h); } @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .header .logo:hover { transform: rotate(-4deg) scale(1.04); } }
    .header .nav a.active, .header .nav a:hover { color: oklch(from color-mix(in srgb, var(--h-acc) 82%, #000) clamp(var(--l-lo), l, 1) calc(c * var(--c-k, 1)) h); }
    .header .nav a::after { content: ''; position: absolute; left: 0; right: -2px; bottom: -7px; height: 2px; border-radius: 2px;
      background: var(--h-acc); transform: scaleX(0); transform-origin: left; transition: transform .3s cubic-bezier(.2,.8,.2,1); }
    .header .nav a.active::after { transform: none; } @media (hover: hover) and (pointer: fine) { .header .nav a:hover::after { transform: none; } }
    .header .actions a { transition: transform .2s, opacity .2s; }
    .header .actions a:hover { opacity: 1; } @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .header .actions a:hover { transform: translateY(-2px); } }
    .header .h-bar { position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; display: flex; pointer-events: none;
      transform: scaleX(0); transform-origin: left; transition: transform .6s cubic-bezier(.2,.8,.2,1); }
    .header .h-bar i { flex: 1; }
    .header.scrolled .h-bar { transform: none; }
    .header .logo, .header .nav a, .header .actions a { animation: h-in .6s cubic-bezier(.2,.8,.2,1) both; }
    .header .nav a:nth-child(2) { animation-delay: .05s; } .header .nav a:nth-child(3) { animation-delay: .1s; }
    .header .actions a { animation-delay: .12s; } .header .actions a + a { animation-delay: .17s; } .header .actions a + a + a { animation-delay: .22s; }
    @keyframes h-in { from { opacity: 0; transform: translateY(-8px); } }
    /* only on the first page of a visit: after that the header is simply there (js/theme.js sets kb-seen) */
    html.kb-seen .header .logo, html.kb-seen .header .nav a, html.kb-seen .header .actions a, html.kb-seen .header .actions .h-me { animation: none; }
    /* logo letters hop one after another on hover */
    .header .logo .h-l { display: inline-block; }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .header .logo:hover .h-l { animation: h-hop .45s cubic-bezier(.2,.9,.3,1.4) calc(var(--i) * 55ms); } }
    @keyframes h-hop { 40% { transform: translateY(-8px) rotate(-4deg); } }
    /* the accent's pattern, faintly, behind the icons on the right */
    .header > .h-motif { position: absolute; right: 0; top: 0; bottom: 0; width: 420px; opacity: .08; pointer-events: none; z-index: 0;
      -webkit-mask-image: radial-gradient(ellipse at 100% 50%, #000 10%, transparent 70%); mask-image: radial-gradient(ellipse at 100% 50%, #000 10%, transparent 70%); }
    .header > .h-motif i { position: absolute; inset: 0; background: var(--h-acc); -webkit-mask: var(--h-mask); mask: var(--h-mask); }
    .header .actions { position: relative; z-index: 1; }
    /* icon names drop in beneath on hover; the account icon wears a dot of your colour once you've picked one */
    .header .actions a { position: relative; }
    .header .actions a::after { content: attr(aria-label); position: absolute; left: 50%; top: calc(100% + 8px); transform: translate(-50%, -4px);
      padding: 4px 9px; border-radius: 100px; background: var(--ink, #121212); color: #fff; white-space: nowrap; pointer-events: none;
      font: 600 11px/1.2 'Inter', sans-serif; letter-spacing: .3px; opacity: 0; transition: opacity .2s, transform .2s; }
    .header .actions a:focus-visible::after { opacity: 1; transform: translate(-50%, 0); } .header .actions a:hover::after { opacity: 1; } @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .header .actions a:hover::after { transform: translate(-50%, 0); } }
    .header .actions .h-me { position: absolute; right: -3px; top: -3px; width: 9px; height: 9px; border-radius: 50%; background: var(--h-acc);
      box-shadow: 0 0 0 2px var(--surface); animation: h-pop .45s cubic-bezier(.2,.9,.3,1.5) .5s both; }
    @keyframes h-pop { from { transform: scale(.9); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .header .logo, .header .nav a, .header .actions a, .header .logo:hover .h-l, .header .actions .h-me { animation: none; }
      .header .h-bar, .header .nav a::after { transition: none; }
    }
  </style>`);

  // Accent from the profile's "Your colour" (only once someone has picked one)
  const S = window.VANZ_SIG || {};
  let fav = null;
  try { fav = localStorage.getItem('vanz-fav'); } catch (e) {}
  if (S[fav]) hdr.style.setProperty('--h-acc', S[fav].m);
  const accSig = S[fav] || window.VANZ_DEFAULT;
  if (accSig) {
    hdr.style.setProperty('--h-mask', accSig.mask);
    hdr.insertAdjacentHTML('afterbegin', '<div class="h-motif" aria-hidden="true"><i></i></div>');
  }

  // Logo letters, for the hop
  const logo = hdr.querySelector('.logo');
  if (logo) {
    logo.setAttribute('aria-label', logo.textContent.trim());
    logo.innerHTML = [...logo.textContent.trim()].map((c, i) => `<span class="h-l" aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
  }

  // Account icon: a dot of your colour (once picked) and its name in the label
  const acct = hdr.querySelector('.actions a[href="profile.html"]');
  if (acct && S[fav]) {
    acct.insertAdjacentHTML('beforeend', '<span class="h-me" aria-hidden="true"></span>');
    acct.setAttribute('aria-label', `Account · ${S[fav].word.charAt(0) + S[fav].word.slice(1).toLowerCase()}`);
  }

  // Colourway bar: one segment per shoe upper
  if (window.VANZ_PRODUCTS) {
    hdr.insertAdjacentHTML('beforeend', `<div class="h-bar" aria-hidden="true">${VANZ_PRODUCTS.map((p) => `<i style="background:${p.id === 'white' ? '#d8d3c6' /* chalk, deep enough to read on white */ : S[p.id] ? S[p.id].cw[0][1] : p.bg}"></i>`).join('')}</div>`);
  }
})();
