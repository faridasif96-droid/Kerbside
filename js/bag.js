// Kerbside bag: remembers the pairs you add (in this browser) and shows the count on every cart icon, desktop and mobile.
// Load with defer in <head>:  <script src="js/bag.js" defer></script>
(function () {
  const KEY = 'vanz-bag';
  // the UI font each site actually loads: Inter on mobile, Source Sans 3 on desktop (Inter isn't loaded there, so it fell back to Arial)
  const UI = /\/mobile\//.test(location.pathname) ? "'Inter', sans-serif" : "'Source Sans 3', sans-serif";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const write = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} };
  const norm = (id) => (id === 'orange' ? 'orange-blue' : id); // mobile "orange" = desktop "orange-blue"
  const shoeFrom = (url) => { try { return new URL(url, location.href).searchParams.get('shoe'); } catch (e) { return null; } };

  // ---- Page entrances play once per visit ----
  // The first page you open arrives with its full entrance (header drop, cards rising, fades). After that, pages open
  // ready: one-off CSS entrance animations jump to their end. Endless loops, the home hero's own once-per-visit ride,
  // anything you set off yourself, and the order-confirmed celebration all play as before.
  (function () {
    let seen = false;
    try { seen = sessionStorage.getItem('kb-seen') === '1'; sessionStorage.setItem('kb-seen', '1'); } catch (e) {}
    if (!seen || /confirmation\.html$/.test(location.pathname) || !document.getAnimations) return;
    const settle = () => document.getAnimations().forEach((a) => {
      if (typeof CSSAnimation === 'undefined' || !(a instanceof CSSAnimation)) return;
      const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      if (!t || !isFinite(t.endTime) || t.endTime > 2500 || a.playState === 'finished') return; // loops and timers (carousel progress) stay
      try { a.finish(); } catch (e) {}
    });
    settle();
    document.addEventListener('DOMContentLoaded', () => { setTimeout(settle, 0); requestAnimationFrame(settle); });
  })();

  const bag = window.vanzBag = {
    items: read,
    count: () => read().reduce((n, i) => n + (i.qty || 1), 0),
    add(id, size) {
      if (!id) return;
      const b = read(), key = norm(id), hit = b.find((i) => i.id === key && i.size === (size || null));
      if (hit) hit.qty = (hit.qty || 1) + 1; else b.push({ id: key, size: size || null, qty: 1 });
      write(b); render(true);
    },
    remove(id) { write(read().filter((i) => i.id !== norm(id))); render(); },
    // edit by position (used by the Cart pages)
    setQty(i, q) { const b = read(); if (!b[i]) return; if (q < 1) b.splice(i, 1); else b[i].qty = Math.min(q, 9); write(b); render(); },
    removeAt(i) {
      const b = read(), gone = b.splice(i, 1)[0]; write(b); render();
      if (gone && /\/(cart|bag)\.html$/.test(location.pathname)) undoToast(i, gone); // the bag pages offer Undo
    },
    // swap the pair at position i for another shoe / size, keeping its quantity (merges if that pair is already in the bag)
    replaceAt(i, id, size) {
      const b = read(); if (!b[i]) return;
      const key = norm(id), sz = size || null, q = b[i].qty || 1;
      const dup = b.findIndex((x, j) => j !== i && x.id === key && x.size === sz);
      if (dup > -1) { b[dup].qty = Math.min((b[dup].qty || 1) + q, 9); b.splice(i, 1); }
      else b[i] = { id: key, size: sz, qty: q };
      write(b); render();
    },
    clear() { write([]); render(); },
  };

  // ---- "Removed … · Undo": a removed pair can be put back for a few seconds ----
  let toastT = 0;
  function undoToast(i, gone) {
    const name = ((window.VANZ_PRODUCTS || []).find((p) => p.id === gone.id) || {}).name || 'Pair';
    document.querySelectorAll('.undo-toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'undo-toast' + (/\/mobile\//.test(location.pathname) ? ' m' : '');
    t.setAttribute('role', 'status');
    t.innerHTML = `<span>Removed ${name}</span><button type="button">Undo</button>`;
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('on'));
    const hide = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 250); };
    t.querySelector('button').addEventListener('click', () => {
      const b = read(); b.splice(Math.min(i, b.length), 0, gone); write(b); render(); hide();
    });
    clearTimeout(toastT); toastT = setTimeout(hide, 6000);
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
    .undo-toast { position: fixed; left: 50%; bottom: 28px; z-index: 1100; display: flex; align-items: center; gap: 18px; padding: 12px 12px 12px 20px;
      border-radius: 14px; background: #1e1e1e; color: #fff; font: 500 15px/1.2 ${UI}; box-shadow: 0 10px 30px rgba(0,0,0,.25);
      transform: translate(-50%, 20px); opacity: 0; transition: transform .25s cubic-bezier(.2,.8,.2,1), opacity .2s; }
    .undo-toast.on { transform: translate(-50%, 0); opacity: 1; }
    .undo-toast.m { bottom: 100px; } /* above the mobile bottom nav */
    .undo-toast button { height: 36px; padding: 0 14px; border: 0; border-radius: 9px; background: #fff; color: #1e1e1e; font: 600 14px/1 ${UI}; cursor: pointer; }
    .undo-toast button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .undo-toast { transition: none; } }
  </style>`);

  // ---- readable text on the shoe colours, on every page ----
  // Buttons and badges filled with a shoe's colour used white text, which can't be read on the light ones (Sun's gold,
  // Rose's pink: about 2.4:1 and 3.9:1). The text now turns ink when the fill is too light for white (lightness over 0.57,
  // where white drops under 4.5:1). And the colour used as text on a light background is deepened when it's too light.
  // (Browsers without relative colours keep white / the plain colour.)
  {
    const onFill = (v) => `color: #fff; color: oklch(from var(${v}, var(--accent, #1e1e1e)) clamp(0, (0.57 - l) * 1000, 1) 0 0) !important;`;
    const M_FILLS = ['#go', '.go-dock .go-face', '.bsheet .qa-acts .solid', '#buy', '.sheet .go', '.cta.ready', '.size.sel', '.s-tick', '.row .act', '.res .act', '.cell .act', '.card .yours',
      '.step.done', '.card-add', '.s-opt.sel', '.bag.ready', '.added .a-tick', '.added .a-go', '.place', '.co-sec.done h2 .n', '.trail li.done i',
      '.wash .w-tick', '.cont', '.cta.ready span', '.size.sel', '.wash b', '.track li.done i', '.pick .yours', '.p-card .yours', '.p-card:hover .bag-btn', '.card:hover .btn-sm',
      '.save.done', '.save:hover', '.qa-done .tick', '.m-trail li.done i'];
    const ACC_FILLS = ['.chip.active', '.chip[aria-pressed="true"]', '.continue:hover', '.b-go:hover', '.go-shop:hover', '.q-field button:hover'];
    const M_TEXT = ['.chg', '.edit', '.s-head .edit', '.t-row span:last-child', '.added .a-pr', '.s-note.ask', '.conf-main:not(.themed) .heads .num b', '.b-chg:hover',
      '.co-sec h2 .n', '.trail li.now i', '.step', '.pick .nm b', '.drawer a.item.here span', '.drawer .d-hi em', '.fav p b', '.av span', '.avatar .ini'];
    document.head.insertAdjacentHTML('beforeend', `<style>
      ${M_FILLS.join(', ')} { ${onFill('--m')} }
      ${ACC_FILLS.join(', ')} { ${onFill('--acc')} }
      .hero-cta, .hero .cta { ${onFill('--h-cta')} }
      ${M_TEXT.join(', ')} { color: oklch(from var(--m, var(--accent, #1e1e1e)) min(l, 0.5) c h) !important; }
    </style>`);
  }

  // ---- Size guide, in place: any [data-size-guide] link opens it over the page (its href to Help stays as the fallback) ----
  const GUIDE = [['6', '7.5', '24.1'], ['6.5', '8', '24.5'], ['7', '8.5', '25.0'], ['7.5', '9', '25.4'], ['8', '9.5', '25.8'], ['8.5', '10', '26.2']];
  document.head.insertAdjacentHTML('beforeend', `<style>
    .sg-intro { margin: -4px 0 16px; font-size: 15px; line-height: 1.5; color: #4a4a4a; }
    .sg-table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
    .sg-table th, .sg-table td { padding: 10px 8px; text-align: left; border-bottom: 1px solid #ececec; }
    .sg-table th { font-size: 12px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: #5f5f5f; }
    .sg-table tr.mine td { font-weight: 600; background: #f6f6f4; }
    .sg-foot { margin-top: 16px; font-size: 14px; line-height: 1.5; color: #4a4a4a; }
    .sg-foot a { color: #1e1e1e; text-decoration: underline; text-underline-offset: 3px; }
  </style>`);
  bag.sizeGuide = () => {
    const back = document.activeElement, sheet = ROOT === '../';
    let last = null; try { last = localStorage.getItem('vanz-size'); } catch (e) {}
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="sg-h">
      <div class="chg-head"><h2 id="sg-h">Size guide</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      <p class="sg-intro">Every pair is unisex and fits true to size. Measure your foot from heel to longest toe and match it below.</p>
      <table class="sg-table"><thead><tr><th scope="col">US men</th><th scope="col">US women</th><th scope="col">Foot length</th></tr></thead>
        <tbody>${GUIDE.map(([m, w, cm]) => `<tr${last === `M ${m} / W ${w}` ? ' class="mine"' : ''}><td>${m}</td><td>${w}</td><td>${cm} cm</td></tr>`).join('')}</tbody></table>
      <p class="sg-foot">Between two sizes? Take the larger one; exchanges are free. This demo store stocks US men’s 6 to 8.5. <a href="${ROOT}help.html#sizes">More on sizing</a></p>
    </div>`;
    document.body.append(sc);
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => { if (e.target === sc || e.target.closest('.chg-x')) close(); });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    requestAnimationFrame(() => { sc.classList.add('on'); sc.querySelector('.chg-x').focus(); });
  };
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-size-guide]');
    if (!g) return;
    e.preventDefault(); e.stopPropagation(); bag.sizeGuide();
  }, true);

  // ---- keep Tab inside an open dialog (size picker, change pair) ----
  bag.trapFocus = (box) => box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ---- the signed-in demo account (the profile pages show the same person); checkout starts filled in with it ----
  bag.profile = { name: 'Maya Chen', ad: '824 Rose Avenue', ci: 'Venice, CA', pc: '90291', em: 'maya@kerbside.example' };

  // ---- badge on the cart icons ----
  document.head.insertAdjacentHTML('beforeend', `<style>
    .bag-badge { position: absolute; top: -7px; right: -9px; z-index: 3; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 10px;
      background: #b9533d; color: #fff; border: 2px solid #fff; box-sizing: content-box; display: flex; align-items: center; justify-content: center;
      font: 600 11px/1 ${UI}; letter-spacing: 0; pointer-events: none; }
    .bag-badge[hidden] { display: none; }
    .bag-badge.pop { animation: bag-pop .45s cubic-bezier(.2,.9,.3,1.6); }
    @keyframes bag-pop { 0% { transform: scale(.4); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
    .m-nav .bag-badge { top: -6px; right: -10px; left: auto; width: auto; height: 19px; } /* beats ".m-nav span" icon sizing */
    .drawer .bag-badge, .drawer a.item .bag-badge { top: 9px; right: auto; left: 30px; width: auto; height: 19px; font: 600 11px/1 ${UI}; color: #fff; } /* beats ".drawer a.item span" label sizing */
    @media (prefers-reduced-motion: reduce) { .bag-badge.pop { animation: none; } }
  </style>`);

  function targets() {
    // aria-label starts with "Bag" (it becomes "Bag, 2 items" once the badge is shown)
    return document.querySelectorAll('.header a[aria-label^="Bag"], .m-nav [aria-label^="Bag"], .drawer a.item[href$="bag.html"]');
  }
  function render(pop) {
    const n = bag.count();
    targets().forEach((t) => {
      if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
      let b = t.querySelector('.bag-badge');
      if (!b) { b = document.createElement('span'); b.className = 'bag-badge'; t.append(b); }
      b.textContent = n > 9 ? '9+' : String(n);
      b.hidden = n === 0;
      t.setAttribute('aria-label', n ? `Bag, ${n} pair${n === 1 ? '' : 's'}` : 'Bag');
      if (pop && n) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    });
    // mobile "Added to bag" sheet: View bag (n)
    const vb = document.getElementById('view');
    if (vb && /^View bag/.test(vb.textContent.trim())) vb.textContent = `View bag (${Math.max(n, 1)})`;
    document.dispatchEvent(new CustomEvent('vanzbag', { detail: { count: n } })); // Cart pages re-draw their lists
  }

  // ---- record adds (capture phase, so it runs before the buttons navigate) ----
  document.addEventListener('click', (e) => {
    const t = e.target;
    let el;
    // card "Add to bag" buttons (shop, search, related, home Local Favourites): ask for a size right here, don't leave the page
    if ((el = t.closest('.bag-btn[data-add], .card .btn-sm'))) {
      e.preventDefault(); e.stopPropagation();
      return bag.quickAdd(el.dataset.add || shoeFrom(el.closest('a').href));
    }
    if ((el = t.closest('a.bag#bag'))) {                                                              // desktop product page
      const s = document.querySelector('.s-opt.sel');
      return bag.add(shoeFrom(location.href) || shoeFrom(el.href), s && s.textContent.trim());
    }
    if ((el = t.closest('#cta.ready'))) {                                                             // mobile shoe page
      const s = document.querySelector('.size.sel');
      return bag.add(shoeFrom(location.href) || 'white', s && s.textContent.trim());
    }
    if ((el = t.closest('a')) && el.textContent.trim() === 'Remove item' && /bag\.html$/.test(location.pathname)) // mobile bag
      return bag.remove(shoeFrom(location.href) || 'white');
  }, true);

  // ---- pricing (checkout, cart and confirmation all use this) ----
  // One rule on every page and device, so the same bag always costs the same:
  // $5 delivery under $50 (free from $50, as the home and product pages promise) and 9% estimated tax.
  const prod = (id) => (window.VANZ_PRODUCTS || []).find((p) => p.id === norm(id)) || { price: 0 };
  bag.product = prod;
  // Only for orders placed before sizes were required; new pairs always carry the size the shopper picked.
  bag.defaultSize = (id) => (['yellow', 'green', 'purple', 'pink'].includes(norm(id)) ? 'M 6 / W 7.5' : 'M 8.5 / W 10');
  bag.totals = (kind, items) => { // `kind` is kept so older callers still work; both sites share the rule
    items = items || read();
    const r2 = (x) => Math.round(x * 100) / 100;
    const n = items.reduce((t, i) => t + (i.qty || 1), 0);
    const sub = r2(items.reduce((t, i) => t + prod(i.id).price * (i.qty || 1), 0));
    const ship = n && sub < 50 ? 5 : 0, tax = r2(sub * 0.09);
    return { n, sub, ship, tax, total: r2(sub + ship + tax) };
  };
  // Pairs added from a card or a swipe have no size yet; checkout asks for one before the order can go through
  bag.missingSize = () => read().findIndex((i) => !i.size); // index of the first pair without a size, or -1
  // Opening checkout straight from a product link with an empty bag: that pair becomes the bag
  bag.seed = (id, size, qty) => { if (!read().length && id) write([{ id: norm(id), size: size || null, qty: Math.max(1, +qty || 1) }]); };

  // ---- placing an order ----
  // Checkout's Place Order / Purchase links carry ?order=1. Arriving with that, the bag becomes the order and starts empty again.
  // What was typed at checkout (name and address), for the confirmation; nothing typed is fine (it's a mock-up)
  const SHIP = 'vanz-ship';
  bag.saveShip = (d) => { try { sessionStorage.setItem(SHIP, JSON.stringify(d || {})); } catch (e) {} };
  bag.shipTo = () => { try { return JSON.parse(sessionStorage.getItem(SHIP) || '{}') || {}; } catch (e) { return {}; } };
  // ---- checking the checkout form ----
  // The address is needed (the confirmation prints it). Card fields can stay blank (demo store), but what is typed must look right.
  // bag.checkForm() marks each bad field (red edge, a line under it saying what to fix, aria-invalid), focuses the first and
  // announces the count; it returns true when the order can go ahead. A field clears its message as soon as it's edited.
  document.head.insertAdjacentHTML('beforeend', `<style>
    .fld-err { margin: 0; color: #b3261e; font: 500 12.5px/1.3 ${UI}; }
    .fld-err::before { content: '! '; font-weight: 700; }
    .field:has(input[aria-invalid="true"]) { border-color: #c4291f; box-shadow: 0 0 0 3px rgba(196,41,31,.12); }
    .co-errs { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  </style>`);
  const digits = (v) => v.replace(/\D/g, '');
  const RULES = {
    'nm-in': (v) => (v ? '' : 'Add the name to deliver to.'),
    ad: (v) => (v ? '' : 'Add a street address.'),
    ci: (v) => (v ? '' : 'Add a city.'),
    pc: (v) => (!v ? 'Add a postal code.' : /^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(v) ? '' : 'Check the postal code.'),
    em: (v) => (!v ? 'Add an email for your receipt.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Check the email address (like name@example.com).'),
    cn: (v) => (!v || /•/.test(v) || /^\d{13,19}$/.test(digits(v)) ? '' : 'Card numbers have 13 to 19 digits (or leave it blank).'),
    ex: (v) => {
      if (!v) return '';
      const m = /^(\d{2}) \/ (\d{2})$/.exec(v); if (!m) return 'Use MM / YY (or leave it blank).';
      if (+m[1] < 1 || +m[1] > 12) return 'The month goes from 01 to 12.';
      const now = new Date(), y = 2000 + +m[2];
      return y < now.getFullYear() || (y === now.getFullYear() && +m[1] < now.getMonth() + 1) ? 'This card has expired.' : '';
    },
    cv: (v) => (!v || /^\d{3,4}$/.test(v) ? '' : 'CVV is 3 or 4 digits (or leave it blank).'),
  };
  const errFor = (inp) => {
    let p = document.getElementById(inp.id + '-err'); if (p) return p;
    const box = inp.closest('.fld, .field'); p = document.createElement('p');
    p.className = 'fld-err'; p.id = inp.id + '-err';
    if (box.classList.contains('field')) { // mobile: absolutely placed, so the line sits just under the field
      p.classList.add('abs'); Object.assign(p.style, { left: box.style.left, width: box.style.width, top: (parseFloat(box.style.top) + box.offsetHeight + 3) + 'px' });
      box.after(p);
    } else box.append(p);
    inp.setAttribute('aria-describedby', p.id);
    inp.addEventListener('input', () => { if (inp.getAttribute('aria-invalid') === 'true') { inp.removeAttribute('aria-invalid'); p.hidden = true; } });
    return p;
  };
  bag.checkForm = () => {
    let first = null, n = 0;
    Object.keys(RULES).forEach((id) => {
      const inp = document.getElementById(id); if (!inp) return;
      const msg = RULES[id](inp.value.trim());
      if (msg) { const p = errFor(inp); p.textContent = msg; p.hidden = false; inp.setAttribute('aria-invalid', 'true'); n++; first = first || inp; }
      else if (inp.getAttribute('aria-invalid') === 'true') { inp.removeAttribute('aria-invalid'); errFor(inp).hidden = true; }
    });
    let live = document.querySelector('.co-errs');
    if (!live) { live = document.createElement('p'); live.className = 'co-errs'; live.setAttribute('role', 'alert'); document.body.append(live); }
    live.textContent = n ? `${n === 1 ? 'One detail needs' : n + ' details need'} fixing before you place the order.` : '';
    if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    return !first;
  };

  const ORDER = 'vanz-order';
  bag.lastOrder = () => { try { return JSON.parse(localStorage.getItem(ORDER) || 'null'); } catch (e) { return null; } };
  if (/confirmation\.html$/.test(location.pathname) && new URLSearchParams(location.search).get('order') === '1') {
    const items = read();
    if (items.length) {
      try { localStorage.setItem(ORDER, JSON.stringify({ items, no: 98133 + Math.floor(Math.random() * 1800), at: Date.now(), ship: bag.shipTo() })); } catch (e) {}
      write([]);
    }
  }

  // ---- Profile → My orders: opens your last order, or says there isn't one yet (and goes to the shop) ----
  document.querySelectorAll('a[data-my-orders]').forEach((a) => {
    const o = bag.lastOrder();
    if (o && o.items && o.items.length) { a.href = `confirmation.html?view=last&shoe=${o.items[0].id}`; return; }
    a.href = 'shop.html';
    const lbl = a.querySelector('span'); if (lbl) lbl.textContent += ' · none yet';
  });

  // ---- no unlabeled colourway dots ----
  // The three little dots (upper · laces · sole) on cards, bag/checkout rows and confirmations confused people, so they're hidden
  // everywhere, including the labelled "Colourway" row on the desktop product page.
  document.head.insertAdjacentHTML('beforeend', `<style>
    .cw, .p-cw, .cway { display: none !important; }
  </style>`);

  // ---- "Change this pair": pick a different shoe and/or size for a line in the bag ----
  // Any button with data-change="<index>" opens it (desktop cart, mobile Your Bag).
  const SIZES = ['M 6 / W 7.5', 'M 6.5 / W 8', 'M 7 / W 8.5', 'M 7.5 / W 9', 'M 8 / W 9.5', 'M 8.5 / W 10'];
  const ROOT = /\/mobile\//.test(location.pathname) ? '../' : '';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .chg-scrim { position: fixed; inset: 0; z-index: 1000; background: rgba(20,20,20,.45); display: flex; align-items: center; justify-content: center; padding: 24px;
      opacity: 0; transition: opacity .2s ease; font-family: ${UI}; color: #1e1e1e; }
    .chg-scrim.on { opacity: 1; }
    .chg-dlg { width: min(600px, 100%); max-height: calc(100vh - 48px); overflow: auto; background: #fff; border-radius: 20px; padding: 28px;
      box-shadow: 0 24px 60px rgba(0,0,0,.25); transform: translateY(16px) scale(.98); transition: transform .25s cubic-bezier(.2,.8,.2,1); }
    .chg-scrim.on .chg-dlg { transform: none; }
    .chg-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
    .chg-head h2 { margin: 0; font: 400 28px/1.1 'Jockey One', sans-serif; }
    .chg-x { width: 40px; height: 40px; border: 0; border-radius: 50%; background: #f5f5f5; font-size: 24px; line-height: 1; cursor: pointer; color: #6c6c6c; }
    .chg-x:hover { background: #eaeaea; color: #1e1e1e; }
    .chg-dlg [hidden] { display: none !important; } /* asking only for a size: the shoe grid stays out of the way */
    .chg-why { margin: -6px 0 18px; font-size: 15px; line-height: 1.45; color: #4a4a4a; }
    .chg-lbl { display: flex; justify-content: space-between; margin: 0 0 10px; font-size: 13px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: #6c6c6c; }
    .chg-lbl span { font-weight: 400; text-transform: none; letter-spacing: 0; }
    .chg-shoes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 22px; }
    .chg-shoe { border: 0; padding: 0; background: none; cursor: pointer; text-align: left !important; font: inherit; color: inherit; }
    .chg-shoe .t { position: relative; display: block; aspect-ratio: 1; border-radius: 12px; overflow: hidden; background: var(--bg); box-shadow: 0 0 0 0 #1e1e1e; transition: box-shadow .15s; }
    .chg-shoe .t img { position: absolute; inset: 6%; width: 88%; height: 88%; object-fit: contain; transform: rotate(-6deg); }
    .chg-shoe .n { display: block; margin-top: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chg-shoe .p { display: block; font-size: 12px; color: #6c6c6c; }
    .chg-shoe:hover .t { box-shadow: 0 0 0 2px #d4d4d4; }
    .chg-shoe[aria-pressed="true"] .t { box-shadow: 0 0 0 3px #1e1e1e; }
    .chg-shoe[aria-pressed="true"] .t::after { content: '✓'; position: absolute; right: 6px; top: 6px; width: 22px; height: 22px; border-radius: 50%; background: #1e1e1e; color: #fff;
      font: 700 12px/22px ${UI}; text-align: center; }
    .chg-sizes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 24px; }
    .chg-size { text-align: center; height: 44px; border: 1px solid #d4d4d4; border-radius: 10px; background: #fff; font: 500 14px/1 ${UI}; color: #1e1e1e; cursor: pointer; transition: border-color .15s; }
    .chg-size:hover { border-color: #1e1e1e; }
    .chg-size[aria-pressed="true"] { background: #1e1e1e; border-color: #1e1e1e; color: #fff; font-weight: 600; }
    .chg-foot { display: flex; align-items: center; gap: 16px; }
    .chg-foot .sum { flex: 1; font-size: 14px; color: #6c6c6c; }
    .chg-foot .sum b { display: block; font: 400 22px/1.2 'Jockey One', sans-serif; color: #1e1e1e; }
    .chg-ok { height: 52px; padding: 0 28px; border: 0; border-radius: 12px; background: #1e1e1e; color: #fff; font: 600 15px/1 ${UI}; cursor: pointer; transition: background .2s; }
    .chg-ok:hover { background: #a44b39; }
    .chg-ok:disabled { background: #d4d4d4; color: #6c6c6c; cursor: not-allowed; }
    /* phones: a bottom sheet */
    .chg-scrim.bsheet { align-items: flex-end; padding: 0; }
    .chg-scrim.bsheet .chg-dlg { width: min(430px, 100%); border-radius: 22px 22px 0 0; padding: 14px 20px 22px; max-height: 92vh; transform: translateY(100%); }
    .chg-scrim.bsheet.on .chg-dlg { transform: none; }
    .chg-scrim.bsheet .chg-dlg::before { content: ''; display: block; width: 44px; height: 4px; margin: 0 auto 14px; border-radius: 2px; background: #d1d1d1; }
    .chg-scrim.bsheet .chg-head h2 { font-size: 26px; }
    .chg-scrim.bsheet .chg-sizes { grid-template-columns: repeat(2, 1fr); }
    .chg-scrim.bsheet .chg-ok { flex: 1; }
    /* on the phone the confirmation matches the shoe page's sheet: View bag on top in the shoe's colour, Keep shopping below */
    .chg-scrim.bsheet .qa-acts { flex-direction: column-reverse; }
    .chg-scrim.bsheet .qa-acts > * { flex: none; height: 54px; }
    .chg-scrim.bsheet .qa-acts .solid { background: var(--m, #1e1e1e); }
    @media (prefers-reduced-motion: reduce) { .chg-scrim, .chg-dlg { transition: none !important; } }
  </style>`);
  // onDone runs after a size is saved (checkout uses it to carry on placing the order)
  bag.openChange = (i, onDone) => {
    const it = read()[i]; if (!it || !window.VANZ_PRODUCTS) return;
    let pick = it.id, size = it.size || null;
    const asking = !it.size; // a pair added without a size: the sheet's job is to get one
    const placing = asking && !!onDone; // opened by Place order: say why, and say that saving carries on with the order
    const back = document.activeElement;
    const sheet = /\/mobile\//.test(location.pathname);
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="chg-h">
      <div class="chg-head"><h2 id="chg-h">${placing ? 'One more thing: your size' : asking ? `Choose a size for ${prod(it.id).name}` : 'Change this pair'}</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      ${placing ? `<p class="chg-why">${prod(it.id).name} needs a size before we can send it. Pick one and your order goes through.</p>` : ''}
      ${asking ? `<div class="qa-shoe"><span class="t" style="--bg:${prod(it.id).bg}"><img src="${ROOT}assets/shoes/${norm(it.id) === 'yellow' ? 'sun-pdp' : prod(it.id).img}.png" alt=""></span><p><b>${prod(it.id).name}</b><span>$${prod(it.id).price.toFixed(2)}</span></p></div>` : ''}
      <p class="chg-lbl"${asking ? ' hidden' : ''}>Shoe</p>
      <div class="chg-shoes" role="group" aria-label="Shoe"${asking ? ' hidden' : ''}>${VANZ_PRODUCTS.map((p) => `<button type="button" class="chg-shoe" data-id="${p.id}" aria-pressed="false">
        <span class="t" style="--bg:${p.bg}"><img src="${ROOT}assets/shoes/${p.id === 'yellow' ? 'sun-pdp' : p.img}.png" alt=""></span><span class="n">${p.name}</span><span class="p">$${p.price.toFixed(2)}</span></button>`).join('')}</div>
      <p class="chg-lbl">Size <span>US men / women</span></p>
      <div class="chg-sizes" role="group" aria-label="Size">${SIZES.map((z) => `<button type="button" class="chg-size" data-size="${z}" aria-pressed="false">${z}</button>`).join('')}</div>
      <div class="chg-foot"><p class="sum"><span class="sum-line"></span><b class="sum-price"></b></p><button type="button" class="chg-ok">Update bag</button></div>
    </div>`;
    document.body.append(sc);
    const q = it.qty || 1;
    const sync = () => {
      sc.querySelectorAll('.chg-shoe').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === pick));
      sc.querySelectorAll('.chg-size').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
      const p = prod(pick);
      sc.querySelector('.sum-line').textContent = `${p.name} · ${size || 'Pick a size'}${q > 1 ? ` · ×${q}` : ''}`;
      sc.querySelector('.sum-price').textContent = '$' + (p.price * q).toFixed(2);
      const same = pick === it.id && size === it.size;
      const ok = sc.querySelector('.chg-ok');
      ok.disabled = !size;
      ok.textContent = !size ? 'Pick a size' : placing ? 'Save & place order' : asking ? 'Save size' : same ? 'Keep this pair' : 'Update bag';
    };
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x')) return close();
      const s = e.target.closest('.chg-shoe'), z = e.target.closest('.chg-size');
      if (s) { pick = s.dataset.id; sync(); }
      if (z) { size = z.dataset.size; sync(); }
      if (e.target.closest('.chg-ok')) {
        if (!size) return;
        if (pick !== it.id || size !== it.size) bag.replaceAt(i, pick, size);
        close();
        if (onDone) setTimeout(onDone, 260);
      }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    sync();
    requestAnimationFrame(() => { sc.classList.add('on'); ((asking && sc.querySelector('.chg-size')) || sc.querySelector('.chg-shoe[aria-pressed="true"]') || sc.querySelector('.chg-x')).focus(); });
  };
  // keyboard: the card buttons sit inside the card link, so Enter / Space on them adds instead of opening the card
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('.bag-btn[data-add], .card .btn-sm');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation();
    bag.quickAdd(el.dataset.add || shoeFrom(el.closest('a').href));
  }, true);

  // ---- Quick add: "Add to bag" from a card or a swipe asks for a size in place, adds the pair, then says so ----
  // Same sheet as "Change this pair", so a pair never goes into the bag without a size and you never get sent to checkout.
  const BAG_PAGE = ROOT === '../' ? 'bag.html' : 'cart.html';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .qa-shoe { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
    .qa-shoe .t { position: relative; flex: 0 0 72px; height: 72px; border-radius: 12px; overflow: hidden; background: var(--bg); }
    .qa-shoe .t img { position: absolute; inset: 6%; width: 88%; height: 88%; object-fit: contain; transform: rotate(-6deg); }
    .qa-shoe b { display: block; font: 400 22px/1.15 'Jockey One', sans-serif; }
    .qa-shoe span { font-size: 14px; color: #5f5f5f; }
    .qa-done { text-align: center; padding: 6px 0 2px; }
    .qa-done .tick { width: 56px; height: 56px; margin: 0 auto 12px; border-radius: 50%; display: grid; place-items: center; background: var(--m, #1e1e1e); color: #fff; }
    .qa-done .tick svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    .qa-done h2 { margin: 0 0 6px; font: 400 28px/1.1 'Jockey One', sans-serif; }
    .qa-done p { margin: 0 0 22px; font-size: 15px; color: #5f5f5f; }
    .qa-acts { display: flex; gap: 10px; }
    .qa-acts > * { flex: 1; display: flex; align-items: center; justify-content: center; height: 52px; border-radius: 12px; font: 600 15px/1 ${UI}; text-decoration: none; cursor: pointer; }
    .qa-acts .ghost { border: 1px solid #d4d4d4; background: #fff; color: #1e1e1e; }
    .qa-acts .ghost:hover { border-color: #1e1e1e; }
    .qa-acts .solid { border: 0; background: #1e1e1e; color: #fff; }
    .qa-acts .solid:hover { background: #3a3a3a; }
  </style>`);
  // The one "Added to your bag" confirmation, wherever a pair is added (shop and home cards, the product page, profile)
  const doneHTML = (p, size) => `<div class="qa-done" role="status">
      <div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h2 id="qa-done-h">Added to your bag</h2>
      <p>${p.name} · ${size} · $${p.price.toFixed(2)}</p>
      <div class="qa-acts"><button type="button" class="ghost qa-keep">Keep shopping</button><a class="solid" href="${BAG_PAGE}">View bag (${bag.count()})</a></div>
    </div>`;
  // a pair that's already in the bag (the product page adds it itself): just say so
  bag.showAdded = (id, size, onClose) => {
    const p = prod(id), sig = (window.VANZ_SIG || {})[norm(id)] || {};
    const back = document.activeElement, sc = document.createElement('div');
    sc.className = 'chg-scrim' + (ROOT === '../' ? ' bsheet' : '');
    sc.style.setProperty('--m', sig.m || '#1e1e1e');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="qa-done-h">${doneHTML(p, size)}</div>`;
    document.body.append(sc);
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus({ preventScroll: true }); if (onClose) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    sc.addEventListener('click', (e) => { if (e.target === sc || e.target.closest('.qa-keep')) close(); });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    requestAnimationFrame(() => { sc.classList.add('on'); sc.querySelector('.qa-keep').focus(); });
  };
  bag.quickAdd = (id, onAdded) => {
    if (!id || !window.VANZ_PRODUCTS) return;
    const p = prod(id), sig = (window.VANZ_SIG || {})[norm(id)] || {};
    let size = null;
    try { size = localStorage.getItem('vanz-size'); } catch (e) {} // the size you picked last time, ready to go
    if (!SIZES.includes(size)) size = null;
    const back = document.activeElement, sheet = ROOT === '../';
    const sc = document.createElement('div');
    sc.className = 'chg-scrim' + (sheet ? ' bsheet' : '');
    sc.style.setProperty('--m', sig.m || '#1e1e1e');
    sc.innerHTML = `<div class="chg-dlg" role="dialog" aria-modal="true" aria-labelledby="qa-h">
      <div class="chg-head"><h2 id="qa-h">Pick your size</h2><button type="button" class="chg-x" aria-label="Close">×</button></div>
      <div class="qa-shoe"><span class="t" style="--bg:${p.bg}"><img src="${ROOT}assets/shoes/${norm(id) === 'yellow' ? 'sun-pdp' : p.img}.png" alt=""></span><p><b>${p.name}</b><span>$${p.price.toFixed(2)} · ${p.cat || ''}</span></p></div>
      <p class="chg-lbl">Size <span>US men / women</span></p>
      <div class="chg-sizes" role="group" aria-label="Size">${SIZES.map((z) => `<button type="button" class="chg-size" data-size="${z}" aria-pressed="false">${z}</button>`).join('')}</div>
      <div class="chg-foot"><button type="button" class="chg-ok">Add to bag</button></div>
    </div>`;
    document.body.append(sc);
    const dlg = sc.querySelector('.chg-dlg');
    const sync = () => {
      sc.querySelectorAll('.chg-size').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
      const ok = sc.querySelector('.chg-ok');
      if (ok) { ok.disabled = !size; ok.textContent = size ? `Add to bag · $${p.price.toFixed(2)}` : 'Pick a size'; }
    };
    const close = () => { sc.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(() => sc.remove(), 250); if (back && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    sc.addEventListener('click', (e) => {
      if (e.target === sc || e.target.closest('.chg-x') || e.target.closest('.qa-keep')) return close();
      const z = e.target.closest('.chg-size');
      if (z) { size = z.dataset.size; sync(); }
      if (e.target.closest('.chg-ok') && size) {
        bag.add(id, size);
        try { localStorage.setItem('vanz-size', size); } catch (err) {}
        dlg.setAttribute('aria-labelledby', 'qa-done-h');
        dlg.innerHTML = doneHTML(p, size);
        dlg.querySelector('.qa-keep').focus();
        if (onAdded) onAdded(size);
      }
    });
    document.addEventListener('keydown', onKey);
    bag.trapFocus(sc);
    sync();
    requestAnimationFrame(() => { sc.classList.add('on'); const f = sc.querySelector('.chg-size[aria-pressed="true"]') || sc.querySelector('.chg-size'); if (f) f.focus(); });
  };

  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-change]');
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    bag.openChange(+c.dataset.change);
  }, true);

  // ---- saved hearts on product cards ----
  // Shared with the product pages, the bag and the profile pages ('vanz-saved', desktop ids).
  const SKEY = 'vanz-saved';
  const sread = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { return []; } };
  const swrite = (a) => { try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) {} };
  const HEART_D = 'M1.9992 9.50021C1.99922 8.3874 2.33682 7.30077 2.96741 6.38384C3.598 5.46691 4.49191 4.76282 5.53108 4.36456C6.57025 3.96629 7.7058 3.8926 8.78773 4.1532C9.86967 4.4138 10.8471 4.99644 11.5909 5.82417C11.6433 5.88019 11.7067 5.92484 11.777 5.95537C11.8474 5.9859 11.9233 6.00166 12 6.00166C12.0767 6.00166 12.1525 5.9859 12.2229 5.95537C12.2933 5.92484 12.3566 5.88019 12.409 5.82417C13.1505 4.99106 14.1282 4.40352 15.2118 4.13976C16.2955 3.87599 17.4339 3.9485 18.4753 4.34764C19.5168 4.74678 20.412 5.45362 21.0418 6.37408C21.6716 7.29454 22.0061 8.38496 22.0007 9.50021C22.0007 11.7902 20.5006 13.5002 19.0005 15.0003L13.5081 20.3133C13.3217 20.5273 13.092 20.6992 12.8341 20.8176C12.5762 20.936 12.296 20.9982 12.0123 21C11.7285 21.0018 11.4476 20.9432 11.1882 20.828C10.9288 20.7129 10.6969 20.5439 10.5079 20.3323L4.99943 15.0003C3.49932 13.5002 1.9992 11.8002 1.9992 9.50021Z';
  window.vanzSaved = {
    list: sread,
    has: (id) => sread().includes(norm(id)),
    toggle(id) { const k = norm(id), s = sread().filter((x) => x !== k), on = !sread().includes(k); if (on) s.push(k); swrite(s); syncHearts(); return on; },
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
    .card-heart { position: absolute; z-index: 4; display: flex; align-items: center; justify-content: center; border: 0; padding: 0; border-radius: 50%;
      background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.12); cursor: pointer; transition: transform .2s; }
    .card-heart:hover { transform: scale(1.08); }
    .card-heart svg { overflow: visible; }
    .card-heart path { fill: none; stroke: #1e1e1e; stroke-width: 2; stroke-linejoin: round; transition: fill .2s, stroke .2s; }
    .card-heart[aria-pressed="true"] path { fill: #e0303f; stroke: #e0303f; }
    .card-heart.pop svg { animation: ch-pop .45s cubic-bezier(.2,.9,.3,1.6); }
    @keyframes ch-pop { 40% { transform: scale(1.3); } }
    .card-heart.ch-d { right: 12px; top: 12px; width: 38px; height: 38px; }  .card-heart.ch-d svg { width: 19px; height: 19px; }
    .card-heart.ch-mi { left: 80px; top: 6px; width: 28px; height: 28px; }   .card-heart.ch-mi svg { width: 15px; height: 15px; }
    .card-heart.ch-ms { right: 8px; top: 8px; width: 30px; height: 30px; }   .card-heart.ch-ms svg { width: 16px; height: 16px; }
    .card-heart.ch-mr { right: 4px; top: 4px; width: 24px; height: 24px; }   .card-heart.ch-mr svg { width: 13px; height: 13px; }
    @media (prefers-reduced-motion: reduce) { .card-heart.pop svg { animation: none; } }
    .card-add { position: absolute; right: 12px; bottom: 12px; z-index: 4; width: 36px; height: 36px; border: 0; padding: 0; border-radius: 50%;
      display: grid; place-items: center; background: var(--m, #1e1e1e); color: #fff; /* text turns ink on light colours (see "readable text" above) */ box-shadow: 0 2px 8px rgba(0,0,0,.16); cursor: pointer; transition: transform .15s; }
    .card-add::after { content: ''; position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); }
    .card-add:active { transform: scale(.92); }
    .card-add:focus-visible { outline: 2px solid var(--m, #1e1e1e); outline-offset: 3px; }
    .card-add svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; }
  </style>`);
  const heartBtn = (id, cls) => id ? `<button type="button" class="card-heart ${cls}" data-save="${norm(id)}" aria-pressed="false" aria-label="Save to favourites"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_D}"/></svg></button>` : '';
  function syncHearts() {
    const s = sread();
    document.querySelectorAll('[data-save]').forEach((b) => {
      const on = s.includes(b.dataset.save);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? 'Remove from saved' : 'Save to favourites');
    });
  }
  const mobile = /\/mobile\//.test(location.pathname);
  function injectHearts() {
    let added = false;
    const put = (host, id, cls) => { if (host && !host.querySelector(':scope > .card-heart')) { host.insertAdjacentHTML('beforeend', heartBtn(id, cls)); added = true; } };
    document.querySelectorAll('.p-card').forEach((c) => put(c.querySelector('.p-img'), shoeFrom(c.href), 'ch-d'));               // shop, search, related
    document.querySelectorAll('.catalog .card').forEach((c) => put(c.querySelector('.pic') || c, shoeFrom(c.href), 'ch-d'));    // home Local Favorites
    if (mobile) {
      // a visible "+" on every mobile card (swiping left still works as the shortcut), so adding never depends on a hidden gesture
      const plus = (host, id) => {
        if (!host || !id || host.querySelector(':scope > .card-add')) return;
        const p = prod(id);
        host.insertAdjacentHTML('beforeend', `<button type="button" class="card-add bag-btn" data-add="${id}" aria-label="Add ${p.name || 'this pair'} to bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`);
      };
      document.querySelectorAll('a.card[data-id]').forEach((c) => plus(c, c.dataset.id));
      // (search rows have their own "+ Add" button in place of View; the photo and name still open the pair)
      const page = location.pathname.split('/').pop();
      document.querySelectorAll('a.card[data-id]').forEach((c) => put(c, c.dataset.id, page === 'shop.html' ? 'ch-ms' : 'ch-mi')); // Trending / Shop
      document.querySelectorAll('.res[data-id]').forEach((r) => put(r.querySelector('.th'), r.dataset.id, 'ch-mr'));                      // Search
    }
    if (added) syncHearts();
  }
  document.addEventListener('click', (e) => {
    const h = e.target.closest('[data-save]');
    if (!h) return;
    e.preventDefault(); e.stopPropagation(); // the heart sits on a card link: don't open the card
    vanzSaved.toggle(h.dataset.save);
    h.classList.remove('pop'); if (h.getAttribute('aria-pressed') === 'true') { void h.offsetWidth; h.classList.add('pop'); }
  }, true);
  injectHearts(); setTimeout(injectHearts, 0);
  // cards drawn later (filters, shuffles, related products) get their heart too
  new MutationObserver(() => { clearTimeout(injectHearts.t); injectHearts.t = setTimeout(injectHearts, 30); }).observe(document.documentElement, { childList: true, subtree: true });

  // other tabs / pages adding to the bag or changing hearts
  window.addEventListener('storage', (e) => { if (e.key === KEY) render(); if (e.key === SKEY) syncHearts(); });
  // returning via the back button (page restored from cache)
  window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });

  render();
  setTimeout(render, 0); // icons drawn by later scripts (drawer, nav)
})();
