// Kerbside product catalogue + shared product-grid renderer (shop & search pages).
window.VANZ_PRODUCTS = [
  { id: 'white',       name: 'Chalk Low',   cat: 'Unisex · Low top',   price: 34.99, img: 'chalk',  bg: '#b8b7b7',
    art: `<div class="f160"><div class="abs" style="left:-44.89px;top:-26px;width:255.781px;height:213px"><div style="transform:rotate(7.45deg);width:233.867px;height:184.232px;flex:none"><img class="fill" src="assets/shoes/chalk.webp" alt="Chalk Low"></div></div></div>` },
  { id: 'red',         name: 'Brick Low',   cat: 'Unisex · Low top',   price: 40.99, img: 'brick',  bg: '#cc787b',
    art: `<div style="width:195.088px;height:195.088px;display:flex;align-items:center;justify-content:center;flex-shrink:0"><div class="f160" style="transform:rotate(14.56deg);flex:none"><div class="abs" style="left:-72.27px;top:-67.71px;width:304.094px;height:295.549px"><div style="transform:rotate(-9.71deg);width:264.965px;height:254.506px;flex:none"><img class="fill" src="assets/shoes/brick.webp" alt="Brick Low"></div></div></div></div>` },
  { id: 'black',       name: 'Ink High',    cat: 'Unisex · High top',   price: 50.99, img: 'ink',    bg: '#cacaca',
    art: `<div class="f160"><div class="abs" style="left:-15px;top:-14px;width:198px;height:174px"><img src="assets/shoes/ink.webp" alt="Ink High"></div></div>` },
  { id: 'orange-blue', name: 'Coast High',  cat: 'Unisex · High top',   price: 62.99, img: 'coast',  bg: '#f6a78d',
    art: `<div class="f160"><div class="abs" style="left:-21px;top:-14px;width:201px;height:189px"><img src="assets/shoes/coast.webp" alt="Coast High"></div></div>` },
  { id: 'yellow',      name: 'Sun Low',     cat: 'Unisex · Low top', price: 38.99, img: 'sun',    bg: '#fff3b0' },
  { id: 'green',       name: 'Forest Low',  cat: 'Unisex · Low top', price: 42.99, img: 'forest', bg: '#bfe3b6' },
  { id: 'purple',      name: 'Violet High', cat: 'Unisex · High top', price: 55.99, img: 'violet', bg: '#d5c1ef' },
  { id: 'pink',        name: 'Rose High',   cat: 'Unisex · High top', price: 65.99, img: 'rose',   bg: '#fbd5e0' },
];

window.vanzProduct = (id) => window.VANZ_PRODUCTS.find((p) => p.id === id) || window.VANZ_PRODUCTS[0];

// Signature per shoe, shared by the product and checkout pages: watermark word, accent colour (m; t = a darker
// shade for small text where m is too light to read),
// a pattern used as a CSS mask, an entrance offset, the product-page ground-shadow y, and its colourway
const sigSvg = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round'>${body}</svg>`)}") 0 0 / ${w}px ${h}px repeat`;
window.VANZ_SIG = {
  white: { word: 'CHALK', m: '#1e1e1e', in: ['0', '-36px', '0deg'], ground: 442,
    mask: sigSvg(34, 34, `<g fill='black' stroke='none'><circle cx='5' cy='7' r='1.4'/><circle cx='21' cy='4' r='1'/><circle cx='14' cy='19' r='1.7'/><circle cx='29' cy='25' r='1.1'/><circle cx='7' cy='28' r='.9'/><circle cx='27' cy='13' r='.7'/></g>`),
    cw: [['Upper', '#f3f1ea'], ['Laces', '#ffffff'], ['Sole', '#eae2cf']] },
  red: { word: 'BRICK', m: '#bc2d2d', in: ['-48px', '0', '-4deg'], ground: 420,
    mask: sigSvg(64, 32, `<path d='M0 1H64M0 17H64M16 1V17M48 17V32'/>`),
    cw: [['Upper', '#bc2d2d'], ['Laces', '#f6f0e6'], ['Sole', '#ece3d1']] },
  black: { word: 'INK', m: '#1e1e1e', hv: 15, ring: 70, in: ['0', '28px', '0deg'], ground: 424,
    mask: 'repeating-radial-gradient(circle at 50% 50%, #000 0 1.4px, transparent 1.6px 24px)',
    cw: [['Upper', '#1e1e1e'], ['Laces', '#ffffff'], ['Sole', '#f2f2f2']] },
  'orange-blue': { word: 'COAST', m: '#137ea2', t: '#0f6585', in: ['44px', '0', '4deg'], ground: 420,
    mask: sigSvg(80, 22, `<path d='M0 11C10 3 30 3 40 11S70 19 80 11'/>`),
    cw: [['Upper', '#e5612c'], ['Laces', '#ffffff'], ['Sole', '#137ea2']] },
  yellow: { word: 'SUN', m: '#d29f41', t: '#8a6414', in: ['0', '44px', '0deg'], ground: 412,
    mask: 'repeating-conic-gradient(from 0deg at 50% 50%, #000 0 3deg, transparent 3deg 15deg)',
    cw: [['Upper', '#dea52e'], ['Laces', '#ffffff'], ['Sole', '#eee4cc']] },
  green: { word: 'FOREST', m: '#316736', in: ['-36px', '20px', '-3deg'], ground: 410,
    mask: sigSvg(96, 96, `<path d='M8 30C20 12 44 10 58 20S90 26 92 8M4 62C22 44 40 46 54 54S82 70 94 52M2 92C16 78 34 74 50 84S76 96 92 84'/>`),
    cw: [['Upper', '#3f7a45'], ['Laces', '#ffffff'], ['Sole', '#eee4cc']] },
  purple: { word: 'VIOLET', m: '#725284', in: ['0', '0', '0deg'], ground: 444,
    mask: sigSvg(90, 90, `<g fill='black' stroke='none'><path d='M20 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2z'/><path d='M66 52l1.4 4.2 4.2 1.4-4.2 1.4-1.4 4.2-1.4-4.2-4.2-1.4 4.2-1.4z'/><circle cx='70' cy='16' r='1.3'/><circle cx='28' cy='70' r='1.6'/><circle cx='48' cy='38' r='.9'/></g>`),
    cw: [['Upper', '#6e4d8e'], ['Laces', '#ffffff'], ['Sole', '#eee4cc']] },
  pink: { word: 'ROSE', m: '#b56f6b', t: '#9a4f4b', in: ['30px', '24px', '5deg'], ground: 462,
    mask: sigSvg(80, 80, `<path d='M20 14c6-8 16-6 16 2s-10 12-16 6M60 54c-6 8-16 6-16-2s10-12 16-6'/><circle cx='62' cy='18' r='1.4' fill='black' stroke='none'/><circle cx='16' cy='60' r='1.4' fill='black' stroke='none'/>`),
    cw: [['Upper', '#e3a4a1'], ['Laces', '#ffffff'], ['Sole', '#eee4cc']] },
};
// Where each colour came from: something you can see from the kerb (About, and each pair's page)
Object.entries({
  white: 'The hopscotch grid chalked on the pavement outside the school gates.',
  red: 'The warm wall everyone leans on while they wait for the bus.',
  black: 'A gig poster pasted over last week’s, the ink still wet.',
  'orange-blue': 'The strip of sea at the end of the road when the tide is in.',
  yellow: 'Four o’clock light on warm tarmac.',
  green: 'The park gates, and the long way round through them.',
  purple: 'The sky over the bus stop, just after the streetlights come on.',
  pink: 'Roses over somebody’s front fence, every June.',
}).forEach(([id, from]) => { if (window.VANZ_SIG[id]) window.VANZ_SIG[id].from = from; });
// Dark mode: Chalk and Ink use near-black as their accent, which vanishes on a dark page; at night it becomes a light
// grey, so their buttons turn light (the labels flip to ink by themselves) and their accent text reads
if (document.documentElement.getAttribute('data-theme') === 'dark') [ 'white', 'black' ].forEach((id) => { if (window.VANZ_SIG[id]) window.VANZ_SIG[id].m = '#d9d9d9'; });
// Default (no colour picked): the Kerbside orange, with Brick's pattern; pages fall back to this instead of Brick
window.VANZ_DEFAULT = Object.assign({}, window.VANZ_SIG.red, { m: '#b9533d', t: undefined, word: 'KERBSIDE', isDefault: true });

(function () {
  // Each card carries its shoe's signature: pattern + hover word on the image, colourway dots, accent colour (--m)
  const card = (p, i) => {
    const s = window.VANZ_SIG[p.id];
    return `
    <a class="p-card${s.hv > 20 ? ' dk' : ''}" href="product.html?shoe=${p.id}" style="--i:${i};--m:${s.m};--hv:${s.hv || 9}%;--ring:${s.ring || 30}%;--mt:${s.t || s.m};--mask:${s.mask.replace(/"/g, '&quot;')}">
      <div class="p-img" style="background:${p.bg}">
        <div class="p-motif"><i></i></div><div class="p-word" aria-hidden="true">${s.word}</div>
        <div class="p-art">${p.art || `<img class="photo" style="background:${p.bg}" src="assets/shoes/${p.img}.webp" alt="${p.name}">`}</div>
      </div>
      <div class="p-info"><p class="name">${p.name}</p><p class="cat">${p.cat}<span class="p-cw" title="${s.cw.map((x) => x[0]).join(' · ')}">${s.cw.map(([, c]) => `<i style="background:${c}"></i>`).join('')}</span></p><p class="price">$${p.price.toFixed(2)}</p></div>
      <span class="bag-btn" data-add="${p.id}" role="button" tabindex="0" aria-label="Add ${p.name} to bag">Add to bag</span>
    </a>`;
  };
  window.vanzCard = card; // also used for "Related Products" on product.html
  document.querySelectorAll('[data-product-grid]').forEach((el) => {
    const ps = window.VANZ_PRODUCTS;
    el.innerHTML = `<div class="grid-row">${ps.slice(0, 4).map(card).join('')}</div><div class="grid-row">${ps.slice(4).map((p, i) => card(p, i + 4)).join('')}</div>`;
    // Add to bag on a card opens the size picker in place (js/bag.js quickAdd)

  });
})();
