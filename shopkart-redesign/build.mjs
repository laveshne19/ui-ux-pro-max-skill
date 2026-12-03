#!/usr/bin/env node
/*
  Shop Kart site generator. No dependencies.

      node build.mjs                 builds ./site (preview: search engines told not to index)
      PREVIEW=0 SITE_URL=https://shop-kart.com node build.mjs     production build

  Reads src/data/catalog.json (made by tools/prep-catalog.py) and writes
  every page as plain HTML: home, shop, 9 category pages, one page per
  product, cart, checkout, account and the help and policy pages.
*/
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const R = require('./src/js/render.js');
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'site');
const SITE = (process.env.SITE_URL || 'https://shop-kart.com').replace(/\/$/, '');
const PREVIEW = process.env.PREVIEW !== '0';
const STORE = 'Shop Kart';
const TODAY = new Date().toISOString().slice(0, 10);
const { icon, esc, money } = R;

/* ------------------------------------------------------------------ data */
const raw = JSON.parse(fs.readFileSync(path.join(SRC, 'data/catalog.json'), 'utf8'));

const CATS = [
  { slug: 'earpods', name: 'Earpods', short: 'Earpods', rep: 482, blurb: 'True wireless earbuds with ANC, long playtime and low-latency modes.', icon: 'headset' },
  { slug: 'smartwatches', name: 'Smartwatches', short: 'Smartwatches', rep: 305, blurb: 'AMOLED smartwatches and fitness trackers for every wrist and every workout.', icon: 'bolt' },
  { slug: 'headphones', name: 'Headphones', short: 'Headphones', rep: 445, blurb: 'Over-ear headphones with deep sound, noise cancellation and marathon battery life.', icon: 'headset' },
  { slug: 'adapters-power-banks', name: 'Adapters & Power Banks', short: 'Power & Chargers', rep: 474, blurb: 'Power banks, GaN chargers and cables to keep every device topped up.', icon: 'bolt' },
  { slug: 'neckbands', name: 'Neckbands', short: 'Neckbands', rep: 424, blurb: 'Wireless neckbands built for workouts, commutes and long calls.', icon: 'headset' },
  { slug: 'speakers', name: 'Speakers', short: 'Speakers', rep: 63, blurb: 'Portable Bluetooth speakers for home, travel and parties.', icon: 'headset' },
  { slug: 'soundbars', name: 'Soundbars', short: 'Soundbars', soon: true, blurb: 'Soundbars are on their way to Shop Kart.', icon: 'headset' },
  { slug: 'tablets', name: 'Tablets', short: 'Tablets', soon: true, blurb: 'Tablets are on their way to Shop Kart.', icon: 'box' },
  { slug: 'gift-combos', name: 'Gift Combos', short: 'Gift Combos', soon: true, blurb: 'Gift combos are on their way to Shop Kart.', icon: 'box' }
];
const catByName = (n) => CATS.find((c) => c.name.toLowerCase() === n.toLowerCase() || c.name.toLowerCase() === n.toLowerCase().replace('neckbands', 'neckbands'));
const slugify = (s) => s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const catalog = raw.map((p) => {
  const c = catByName(p.cat);
  const chips = [];
  p.features.slice(0, 3).forEach((f) => { if (f.t.length <= 30) chips.push(f.t); });
  if (!chips.length) p.specs.slice(0, 3).forEach((s) => { if (s[1].length <= 26) chips.push(s[1]); });
  return { ...p, catSlug: c ? c.slug : slugify(p.cat), chips: chips.slice(0, 2), brandSlug: slugify(p.brand) };
});
const byId = new Map(catalog.map((p) => [p.id, p]));
const live = CATS.filter((c) => !c.soon);
const BRANDS = [...new Set(catalog.map((p) => p.brand))].map((b) => ({ name: b, slug: slugify(b), count: catalog.filter((p) => p.brand === b).length })).sort((a, b) => b.count - a.count);
const catCount = (slug) => catalog.filter((p) => p.catSlug === slug).length;
const prices = catalog.map((p) => p.price);
const minPrice = Math.min(...prices);

/* ------------------------------------------------------------------ files */
const written = [];
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
  written.push(rel);
}
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

/* ------------------------------------------------------------------ shared markup */
const LOGO_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="#C6F432"/><path d="M17.5 5.5L8.5 18h6l-1 8.5L23 14h-6l.5-8.5z" fill="#0A0D14"/></svg>';
const logo = (base) => `<a class="logo" href="${base}index.html" aria-label="shopkart home">${LOGO_SVG}<span>shop<b>kart</b></span></a>`;
const catHref = (base, c) => `${base}category/${c.slug}.html`;

function topbar() {
  return `<aside class="topbar" aria-label="Store highlights"><div class="wrap topbar-in"><span>${icon('cash')}Cash on delivery available</span><span>${icon('card')}Visa, Mastercard, PayPal and bank transfer</span><span>${icon('bolt')}Your destination for kickass deals</span></div></aside>`;
}

function header(base, active) {
  const a = (k) => (active === k ? ' aria-current="page"' : '');
  const megaCats = CATS.map((c) => {
    const rep = byId.get(c.rep);
    const thumb = rep ? `<span class="thumb"><img src="${base}images/products/${rep.img[0].f}" alt="" width="${rep.img[0].w}" height="${rep.img[0].h}" loading="lazy" decoding="async"></span>` : `<span class="thumb">${icon(c.icon)}</span>`;
    return `<a href="${catHref(base, c)}"${c.soon ? ' class="soon"' : ''}>${thumb}<span><strong>${esc(c.name)}</strong><small>${c.soon ? 'Coming soon' : catCount(c.slug) + ' products'}</small></span></a>`;
  }).join('');
  const megaBrands = BRANDS.map((b) => `<a href="${base}shop.html#b-${b.slug}">${esc(b.name)}<span>${b.count}</span></a>`).join('');
  return `${topbar()}
<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    <button class="icon-btn menu-btn" type="button" data-open="menu" aria-label="Open menu" aria-haspopup="dialog">${icon('menu')}</button>
    ${logo(base)}
    <nav class="nav" aria-label="Main">
      <button type="button" id="megaBtn" aria-expanded="false" aria-controls="mega">Shop ${icon('chevron')}</button>
      <a href="${base}category/earpods.html"${a('earpods')}>Earpods</a>
      <a href="${base}category/smartwatches.html"${a('smartwatches')}>Smartwatches</a>
      <a href="${base}category/headphones.html"${a('headphones')}>Headphones</a>
      <a class="hide-md" href="${base}category/adapters-power-banks.html"${a('adapters-power-banks')}>Power</a>
      <a class="hide-md" href="${base}shop.html"${a('shop')}>All products</a>
    </nav>
    <button class="hdr-search" type="button" data-open="search" aria-haspopup="dialog" aria-label="Search gadgets">${icon('search')}<span>Search gadgets</span><kbd>/</kbd></button>
    <div class="hdr-actions">
      <a class="icon-btn" href="${base}wishlist.html" aria-label="Wishlist">${icon('heart')}<span class="count" data-count="wish" data-n="0" aria-hidden="true"></span></a>
      <a class="icon-btn" href="${base}account.html" aria-label="My account">${icon('user')}</a>
      <button class="icon-btn" type="button" data-open="cart" aria-label="Open cart" aria-haspopup="dialog">${icon('bag')}<span class="count" data-count="cart" data-n="0" aria-hidden="true"></span></button>
    </div>
  </div>
  <div class="mega" id="mega" hidden><div class="wrap mega-in"><div class="mega-cats">${megaCats}</div><div class="mega-brands"><h3>Shop by brand</h3>${megaBrands}<a href="${base}shop.html">All products<span>${catalog.length}</span></a></div></div></div>
</header>`;
}

function shell(base) {
  const menuCats = CATS.map((c) => `<a href="${catHref(base, c)}">${esc(c.name)}${c.soon ? ' <span class="badge">Soon</span>' : ''}</a>`).join('');
  return `
<div class="scrim" id="scrim"></div>
<div class="srch" id="search" role="dialog" aria-modal="true" aria-label="Search products" aria-hidden="true">
  <div class="srch-top">${icon('search')}<input id="q" type="search" placeholder="Search earbuds, watches, power banks..." autocomplete="off" enterkeyhint="search" aria-label="Search products" role="combobox" aria-expanded="false" aria-controls="qres"><button class="icon-btn" type="button" data-close aria-label="Close search">${icon('close')}</button></div>
  <div class="srch-body" id="qres" role="listbox" aria-label="Search results"></div>
</div>
<aside class="drawer right" id="cart" role="dialog" aria-modal="true" aria-labelledby="cartTitle" aria-hidden="true">
  <header><h2 id="cartTitle">Your cart</h2><button class="icon-btn" type="button" data-close aria-label="Close cart">${icon('close')}</button></header>
  <div class="drawer-body" id="cartBody"></div>
  <div class="drawer-foot" id="cartFoot"></div>
</aside>
<aside class="drawer left" id="menu" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden="true">
  <header>${logo(base)}<button class="icon-btn" type="button" data-close aria-label="Close menu">${icon('close')}</button></header>
  <nav class="drawer-body mnav" aria-label="Mobile">
    <h2 class="sr">Categories</h2>
    ${menuCats}
    <a href="${base}shop.html">All products</a><a href="${base}wishlist.html">Wishlist</a><a href="${base}account.html">My account</a><a href="${base}track-order.html">Track order</a><a href="${base}support.html">Support</a><a href="${base}contact.html">Contact us</a>
  </nav>
</aside>
<div class="modal" id="qv" role="dialog" aria-modal="true" aria-label="Quick view" aria-hidden="true"><div class="modal-box"><button class="icon-btn modal-x" type="button" data-close aria-label="Close quick view">${icon('close')}</button><div id="qvBody"></div></div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

function footer(base) {
  return `<footer class="ftr"><div class="wrap">
  <div class="fgrid">
    <div>${logo(base)}<p>Earbuds, smartwatches, headphones and power gear from Noise, boAt, JBL and Ambrane.</p><div class="paylist" aria-label="Accepted payments"><span>Visa</span><span>Mastercard</span><span>PayPal</span><span>Cash on delivery</span><span>Bank transfer</span></div></div>
    <nav aria-label="Shop"><h2>Shop</h2>${live.map((c) => `<a href="${catHref(base, c)}">${esc(c.name)}</a>`).join('')}<a href="${base}shop.html">All products</a></nav>
    <nav aria-label="My account"><h2>My account</h2><a href="${base}account.html#orders">My orders</a><a href="${base}account.html#returns">My returns</a><a href="${base}account.html#information">My information</a><a href="${base}account.html#email-preferences">Email preferences</a><a href="${base}wishlist.html">Wishlist</a></nav>
    <nav aria-label="Customer service"><h2>Customer service</h2><a href="${base}payments.html">Payments</a><a href="${base}shipping-delivery.html">Shipping &amp; delivery</a><a href="${base}returns.html">Returns</a><a href="${base}track-order.html">Track your order</a><a href="${base}support.html">Support</a><a href="${base}contact.html">Contact us</a></nav>
    <nav aria-label="Company"><h2>Company</h2><a href="${base}about.html">About Shop Kart</a><a href="${base}faq.html">FAQ</a><a href="${base}privacy.html">Privacy policy</a><a href="${base}terms.html">Terms of sale</a></nav>
  </div>
  <div class="fbase"><span>&copy; ${new Date().getFullYear()} Shop-Kart.com. All rights reserved.</span><span>Design preview. Products and prices from shop-kart.com.</span></div>
</div></footer>`;
}

function page({ file, title, desc, body, active = '', pageName = '', schema = [], ogImage, noindex = false, extraScripts = '', bodyClass = '' }) {
  const base = file.includes('/') ? '../' : '';
  const url = `${SITE}/${file === 'index.html' ? '' : file}`;
  const og = ogImage || `${SITE}/images/brand/og-image.jpg`;
  const robots = PREVIEW || noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large';
  const ld = schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#F4F5F7">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${STORE}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="${base}favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="${base}images/brand/favicon-32.png">
<link rel="apple-touch-icon" href="${base}images/brand/apple-touch-icon.png">
<link rel="manifest" href="${base}site.webmanifest">
<link rel="preload" href="${base}fonts/Bricolage-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/Inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}css/style.css">
${ld}
</head>
<body data-page="${pageName}" data-base="${base}" class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<div id="page">
${header(base, active)}
<main id="main">
${body}
</main>
${footer(base)}
</div>
${shell(base)}
<script src="${base}js/catalog.js" defer></script>
<script src="${base}js/render.js" defer></script>
<script src="${base}js/app.js" defer></script>
${extraScripts}
</body>
</html>
`;
}

const crumbs = (base, items) => `<nav class="wrap" aria-label="Breadcrumb"><ol class="crumbs">${items.map((it, i) => i < items.length - 1 ? `<li><a href="${it[1]}">${esc(it[0])}</a></li>` : `<li aria-current="page">${esc(it[0])}</li>`).join('')}</ol></nav>`;
const breadcrumbLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], item: it[1] })) });
const sampleNote = '<p class="sample">' + icon('shield') + '<span>Sample policy text for the design preview. Replace it with Shop Kart\'s own terms before launch.</span></p>';

/* ------------------------------------------------------------------ HOME */
function home() {
  const P = (id) => byId.get(id);
  const t1 = P(446), t2 = P(305), t3 = P(482);
  const tile = (cls, p, label, sub, href) => `<a class="tile ${cls}" href="${href}"><div class="t-top"><span class="t-label">${label}<span class="t-sub">${sub}</span></span><span class="t-go">${icon('arrow')}</span></div><img src="images/products/${p.img[0].f}" width="${p.img[0].w}" height="${p.img[0].h}" alt="${esc(p.name)}" ${cls === 't1' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></a>`;
  const catTiles = CATS.map((c) => {
    const rep = P(c.rep);
    const media = rep ? `<img src="images/products/${rep.img[0].f}" width="${rep.img[0].w}" height="${rep.img[0].h}" alt="" loading="lazy" decoding="async">` : icon(c.icon);
    return `<a class="cat${c.soon ? ' soon' : ''}" href="category/${c.slug}.html">${media}<span>${c.soon ? '<span class="badge">Coming soon</span><br>' : ''}<strong>${esc(c.short)}</strong><br><small>${c.soon ? 'Notify me' : catCount(c.slug) + ' products'}</small></span></a>`;
  }).join('');
  const sets = {
    all: [446, 445, 482, 474, 473, 305, 272, 156],
    earpods: [482, 481, 352, 319, 312, 405, 402, 338],
    watches: [305, 272, 308, 306, 296, 267, 307, 311],
    power: [474, 473, 472, 471, 470, 458, 457, 177]
  };
  const tabs = [['all', 'Top picks'], ['earpods', 'Earpods'], ['watches', 'Smartwatches'], ['power', 'Power']];
  const tabBtns = tabs.map(([k, l], i) => `<button class="tab" role="tab" id="tab-${k}" aria-selected="${i === 0}" aria-controls="panel-${k}" data-tab="${k}" tabindex="${i === 0 ? 0 : -1}" type="button">${l}</button>`).join('');
  const tabPanels = tabs.map(([k], i) => `<div role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}"${i ? ' hidden' : ''}><ul class="pgrid">${R.grid(sets[k].map(P).filter(Boolean), '')}</ul></div>`).join('');
  const power = P(474), watch = P(272);
  const tiers = [['Under ₹1,500', 0, 1499], ['₹1,500 to ₹3,999', 1500, 3999], ['₹4,000 to ₹6,999', 4000, 6999], ['₹7,000 and up', 7000, 1e9]];
  const tierTiles = tiers.map(([l, a, b]) => `<a class="pricetile" href="shop.html#p-${a}-${b >= 1e9 ? 'up' : b}"><small>${catalog.filter((p) => p.price >= a && p.price <= b).length} products</small><strong>${l}</strong></a>`).join('');
  const body = `
<section class="hero" aria-labelledby="h1"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow in">Your destination for kickass deals</p>
    <h1 id="h1" class="in d1">Gadgets that <mark>keep up</mark> with you.</h1>
    <p class="lede in d2">Earbuds, smartwatches, headphones and power gear from Noise, boAt, JBL and Ambrane. Pay by card, PayPal or bank transfer, or pay when it arrives.</p>
    <div class="cta-row in d3"><a class="btn btn-ink" href="shop.html">Shop all ${catalog.length} gadgets ${icon('arrow')}</a><a class="btn btn-line" href="category/earpods.html">Browse earpods</a></div>
    <div class="hero-facts in d3"><span class="pill">${icon('cash')}Cash on delivery</span><span class="pill">${icon('card')}Cards &amp; PayPal</span><span class="pill">${icon('shield')}${BRANDS.length} trusted brands</span></div>
  </div>
  <div class="bento">
    ${tile('t1', t1, 'Headphones', 'Adaptive ANC, up to 60 hrs', 'category/headphones.html')}
    ${tile('t2', t2, 'Smartwatches', `${catCount('smartwatches')} to choose from`, 'category/smartwatches.html')}
    ${tile('t3', t3, 'Earpods', `from ${money(Math.min(...catalog.filter((p) => p.catSlug === 'earpods').map((p) => p.price)))}`, 'category/earpods.html')}
  </div>
</div></section>

<section class="sec-tight" aria-labelledby="cats-h"><div class="wrap">
  <div class="sh rv"><div><p class="eyebrow">Shop by category</p><h2 id="cats-h">Find your next favourite</h2></div><a class="link-arrow" href="shop.html">View everything ${icon('arrow')}</a></div>
  <div class="cats rv">${catTiles}</div>
</div></section>

<section class="sec" aria-labelledby="trend-h"><div class="wrap">
  <div class="sh rv"><div><p class="eyebrow">Trending now</p><h2 id="trend-h">Top picks this week</h2></div><div class="tabs" role="tablist" aria-label="Product groups">${tabBtns}</div></div>
  <div class="rv" id="trend">${tabPanels}</div>
</div></section>

<section class="sec-tight" aria-label="Featured collections"><div class="wrap promos rv">
  <div class="promo ink on-ink"><span class="eyebrow">Power</span><h3>Power that keeps up.</h3><p>${esc(power.name)} and a full range of GaN chargers, cables and power banks.</p><a class="btn btn-volt" href="category/adapters-power-banks.html">Shop power ${icon('arrow')}</a><img src="images/products/${power.img[0].f}" width="${power.img[0].w}" height="${power.img[0].h}" alt="${esc(power.name)}" loading="lazy" decoding="async"></div>
  <div class="promo volt"><span class="eyebrow">Smartwatches</span><h3>Wrist-worthy tech.</h3><p>AMOLED displays, GPS and week-long battery. Pick your watch.</p><a class="btn btn-ink" href="category/smartwatches.html">Shop watches ${icon('arrow')}</a><img src="images/products/${watch.img[0].f}" width="${watch.img[0].w}" height="${watch.img[0].h}" alt="${esc(watch.name)}" loading="lazy" decoding="async"></div>
</div></section>

<section class="sec" aria-labelledby="brand-h"><div class="wrap">
  <div class="sh rv"><div><p class="eyebrow">Brands</p><h2 id="brand-h">Names you know</h2></div></div>
  <div class="brands rv">${BRANDS.map((b) => `<a class="brand" href="shop.html#b-${b.slug}"><strong>${esc(b.name)}</strong><small>${b.count} product${b.count > 1 ? 's' : ''}</small></a>`).join('')}</div>
</div></section>

<section class="sec-tight" aria-labelledby="price-h"><div class="wrap">
  <div class="sh rv"><div><p class="eyebrow">Shop by budget</p><h2 id="price-h">Whatever you want to spend</h2></div></div>
  <div class="pricegrid rv">${tierTiles}</div>
</div></section>

<section class="sec-tight" aria-label="Why shop with us"><div class="wrap"><div class="vals rv">
  <div class="val">${icon('cash')}<div><strong>Pay on delivery</strong><span>Cash on delivery is available.</span></div></div>
  <div class="val">${icon('card')}<div><strong>Pay your way</strong><span>Visa, Mastercard, PayPal or bank transfer.</span></div></div>
  <div class="val">${icon('box')}<div><strong>${catalog.length} gadgets live</strong><span>Earbuds, watches, headphones and power.</span></div></div>
  <div class="val">${icon('headset')}<div><strong>Real support</strong><span>Questions about an order? We are one message away.</span></div></div>
</div></div></section>

<section class="sec-tight" aria-labelledby="news-h"><div class="wrap"><div class="news on-ink rv">
  <div><p class="eyebrow">Newsletter</p><h2 id="news-h">New drops and kickass deals, first.</h2></div>
  <div><form class="news-form" data-form="newsletter" novalidate><label class="sr" for="nl-email">Email address</label><input id="nl-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required><button class="btn btn-volt" type="submit">Subscribe</button></form><p class="form-note" data-note>No spam. Unsubscribe any time.</p></div>
</div></div></section>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#org`, name: STORE, url: `${SITE}/`, logo: `${SITE}/images/brand/icon-512.png` },
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: STORE, inLanguage: 'en-IN', publisher: { '@id': `${SITE}/#org` } }
  ];
  write('index.html', page({ file: 'index.html', title: 'Shop Kart | Earbuds, Smartwatches, Headphones & Power Banks in India', desc: `Shop ${catalog.length} gadgets from Noise, boAt, JBL and Ambrane. Earbuds, smartwatches, headphones, power banks and chargers. Cash on delivery available.`, body, active: 'home', pageName: 'home', schema }));
}

/* ------------------------------------------------------------------ SHOP + CATEGORY */
function filtersPanel(base, scope) {
  const catOpts = live.map((c) => `<label class="fopt"><input type="radio" name="cat" value="${c.slug}"${scope && scope.slug === c.slug ? ' checked' : ''}><span>${esc(c.name)}</span><span>${catCount(c.slug)}</span></label>`).join('');
  const brandOpts = BRANDS.map((b) => `<label class="fopt"><input type="checkbox" name="brand" value="${b.slug}"><span>${esc(b.name)}</span><span>${b.count}</span></label>`).join('');
  return `<aside class="filters" id="filters" aria-label="Filters">
  <div class="filters-head"><strong>Filters</strong><button class="icon-btn" type="button" data-close-filters aria-label="Close filters">${icon('close')}</button></div>
  <details class="fgroup" open><summary>Category ${icon('chevron')}</summary><label class="fopt"><input type="radio" name="cat" value=""${scope ? '' : ' checked'}><span>All categories</span><span>${catalog.length}</span></label>${catOpts}</details>
  <details class="fgroup" open><summary>Brand ${icon('chevron')}</summary>${brandOpts}</details>
  <details class="fgroup" open><summary>Price ${icon('chevron')}</summary>
    <div class="range"><label class="sr" for="pmin">Minimum price</label><input id="pmin" type="number" inputmode="numeric" min="0" placeholder="Min ₹"><span aria-hidden="true">to</span><label class="sr" for="pmax">Maximum price</label><input id="pmax" type="number" inputmode="numeric" min="0" placeholder="Max ₹"></div></details>
  <div class="fgroup"><button class="btn btn-line btn-sm btn-block" type="button" data-reset>Clear all filters</button></div>
  <div class="filters-foot"><button class="btn btn-ink btn-block" type="button" data-close-filters>Show results</button></div>
</aside>`;
}

function listing({ file, title, desc, h1, lede, scope, list, heroImg, active, schema }) {
  const base = file.includes('/') ? '../' : '';
  const trail = scope ? [['Home', `${base}index.html`], ['Shop', `${base}shop.html`], [scope.name, `${base}${file}`]] : [['Home', `${base}index.html`], ['All products', `${base}shop.html`]];
  const head = scope
    ? `<div class="wrap"><div class="cat-hero on-ink">${heroImg ? `<img src="${base}images/products/${heroImg.img[0].f}" width="${heroImg.img[0].w}" height="${heroImg.img[0].h}" alt="" decoding="async">` : ''}<p class="eyebrow">Category</p><h1 id="h1">${esc(h1)}</h1><p>${esc(lede)}</p></div></div>`
    : `<div class="wrap page-head"><p class="eyebrow">Shop</p><h1 id="h1">${esc(h1)}</h1><p class="lede">${esc(lede)}</p></div>`;
  const empty = !list.length ? `<div class="empty">${icon('box')}<h2>${esc(scope.name)} are coming soon</h2><p>We are adding this range to Shop Kart. Leave your email and we will tell you the day it lands.</p><form class="news-form" data-form="notify" novalidate style="max-width:460px;width:100%"><label class="sr" for="nt-email">Email address</label><input id="nt-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required style="border-color:var(--line-2)"><button class="btn btn-ink" type="submit">Notify me</button></form><p class="form-note" data-note style="color:var(--muted)"></p><a class="link-arrow" href="${base}shop.html">Browse everything else ${icon('arrow')}</a></div>` : '';
  const body = `${crumbs(base, trail)}
${head}
<div class="wrap sec-tight">
${list.length ? `<div class="shop" data-scope="${scope ? scope.slug : ''}">
  ${filtersPanel(base, scope)}
  <div>
    <div class="tools"><p class="count" id="count" role="status">${list.length} products</p><div class="tools-r"><button class="btn btn-line btn-sm filter-btn" type="button" data-open-filters>${icon('sliders')}Filters</button><label class="sr" for="sort">Sort by</label><select class="select" id="sort"><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name: A to Z</option></select></div></div>
    <div class="active-filters" id="active" role="group" aria-label="Active filters"></div>
    <h2 class="sr">Products</h2>
    <ul class="pgrid" id="grid">${R.grid(list, base, 4)}</ul>
    <div class="more"><button class="btn btn-line" type="button" id="more" hidden>Show more</button></div>
  </div>
</div>` : empty}
</div>`;
  write(file, page({ file, title, desc, body, active, pageName: scope ? 'category' : 'shop', schema }));
}

function shopPages() {
  listing({ file: 'shop.html', title: `Shop all gadgets | ${STORE}`, desc: `Browse all ${catalog.length} gadgets: earbuds, smartwatches, headphones, neckbands, speakers and power banks from Noise, boAt, JBL and Ambrane.`, h1: 'All gadgets', lede: `${catalog.length} products from ${BRANDS.length} brands. Filter by category, brand and price.`, list: catalog, active: 'shop',
    schema: [breadcrumbLd([['Home', `${SITE}/`], ['All products', `${SITE}/shop.html`]])] });
  for (const c of CATS) {
    const list = catalog.filter((p) => p.catSlug === c.slug);
    const rep = byId.get(c.rep);
    listing({ file: `category/${c.slug}.html`, title: `${c.name} | ${STORE}`, desc: `${c.blurb} ${list.length ? `Shop ${list.length} ${c.name.toLowerCase()} from ${[...new Set(list.map((p) => p.brand))].join(', ')}.` : ''}`.trim(), h1: c.name, lede: c.blurb, scope: c, list, heroImg: rep, active: c.slug,
      schema: [breadcrumbLd([['Home', `${SITE}/`], ['Shop', `${SITE}/shop.html`], [c.name, `${SITE}/category/${c.slug}.html`]]),
        ...(list.length ? [{ '@context': 'https://schema.org', '@type': 'ItemList', name: c.name, numberOfItems: list.length, itemListElement: list.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/product/${p.slug}.html`, name: p.name })) }] : [])] });
  }
}

/* ------------------------------------------------------------------ PRODUCT PAGES */
function productPages() {
  for (const p of catalog) {
    const c = CATS.find((x) => x.slug === p.catSlug);
    const base = '../';
    const imgs = p.img;
    const keyFeat = p.features.slice(0, 4).map((f) => `<li>${icon('check')}<span>${esc(f.t)}</span></li>`).join('') ||
      p.specs.slice(0, 4).map((s) => `<li>${icon('check')}<span>${esc(s[1])}</span></li>`).join('');
    const featList = p.features.map((f) => `<li>${icon('check')}<span><strong>${esc(f.t)}</strong>${f.d ? ' ' + esc(f.d) : ''}</span></li>`).join('');
    const specs = p.specs.map((s) => `<div><dt>${esc(s[0])}</dt><dd>${esc(s[1])}</dd></div>`).join('');
    const sections = [];
    if (featList) sections.push(`<details open><summary>Features ${icon('chevron')}</summary><div class="in"><ul class="flist">${featList}</ul></div></details>`);
    if (specs) sections.push(`<details${featList ? '' : ' open'}><summary>Specifications ${icon('chevron')}</summary><div class="in"><dl class="specs">${specs}</dl></div></details>`);
    if (p.about) sections.push(`<details${!featList && !specs ? ' open' : ''}><summary>About this product ${icon('chevron')}</summary><div class="in"><p>${esc(p.about)}</p></div></details>`);
    if (!sections.length) sections.push(`<details open><summary>Details ${icon('chevron')}</summary><div class="in"><p>Full specifications for this product are available on request. <a href="${base}contact.html"><u>Contact us</u></a> and we will help.</p></div></details>`);
    sections.push(`<details><summary>Shipping, payment &amp; returns ${icon('chevron')}</summary><div class="in"><p>Pay by card, PayPal or bank transfer, or choose cash on delivery. See <a href="${base}shipping-delivery.html"><u>shipping &amp; delivery</u></a>, <a href="${base}returns.html"><u>returns</u></a> and <a href="${base}payments.html"><u>payments</u></a>.</p></div></details>`);
    const related = catalog.filter((x) => x.catSlug === p.catSlug && x.id !== p.id).sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 4);
    const trail = [['Home', `${base}index.html`], [c ? c.name : 'Shop', `${base}category/${p.catSlug}.html`], [p.name, `${base}product/${p.slug}.html`]];
    const main = imgs[0];
    const thumbs = imgs.length > 1 ? `<div class="thumbs" role="group" aria-label="Product images">${imgs.map((im, i) => `<button type="button" data-gal="${i}" aria-current="${i === 0}" aria-label="Show image ${i + 1}"><img src="${base}images/products/${im.f}" width="${im.w}" height="${im.h}" alt=""${im.opaque ? ' class="opaque"' : ''} loading="lazy" decoding="async"></button>`).join('')}</div>` : '';
    const descSeo = (p.features.slice(0, 4).map((f) => f.t).join(', ') || p.about || p.specs.slice(0, 3).map((s) => s[1]).join(', ')).slice(0, 140);
    const body = `${crumbs(base, trail)}
<div class="wrap"><div class="pdp" data-id="${p.id}">
  <div class="gal"><div class="panel${main.dark ? ' is-dark' : ''}" id="galMain"><img id="galImg" class="pimg${main.opaque ? ' opaque' : ''} big" src="${base}images/products/${main.f}" width="${main.w}" height="${main.h}" alt="${esc(p.name)}" fetchpriority="high" decoding="async"></div>${thumbs}</div>
  <div class="pinfo">
    <div class="brandline"><a href="${base}shop.html#b-${p.brandSlug}">${esc(p.brand)}</a>${p.tag ? `<span class="badge volt">${esc(p.tag)}</span>` : ''}<span class="stock${p.inStock ? '' : ' out'}">${p.inStock ? 'In stock' : 'Out of stock'}</span></div>
    <h1 id="h1">${esc(p.name)}</h1>
    ${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}
    <div class="pprice">${money(p.price)}<small>Pay by card, PayPal or bank transfer, or choose cash on delivery.</small></div>
    ${keyFeat ? `<ul class="keyfeat">${keyFeat}</ul>` : ''}
    <div class="buy">
      <div class="qty" role="group" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Decrease quantity">${icon('minus')}</button><output id="qty" aria-live="polite">1</output><button type="button" data-q="1" aria-label="Increase quantity">${icon('plus')}</button></div>
      <button class="btn btn-ink" type="button" id="addBtn" data-add="${p.id}"${p.inStock ? '' : ' disabled'}>${icon('bag')}Add to cart</button>
      <button class="btn btn-volt" type="button" id="buyBtn" data-buy="${p.id}"${p.inStock ? '' : ' disabled'}>Buy now</button>
      <button class="icon-btn" style="box-shadow:inset 0 0 0 2px var(--ink)" type="button" data-wish="${p.id}" aria-pressed="false" aria-label="Save ${esc(p.name)} to wishlist">${icon('heart')}</button>
    </div>
    <div class="assure"><div>${icon('cash')}<span>Cash on delivery available</span></div><div>${icon('card')}<span>Visa, Mastercard, PayPal and bank transfer accepted</span></div><div>${icon('headset')}<span>Questions? <a href="${base}support.html"><u>Talk to support</u></a></span></div></div>
    <div class="acc">${sections.join('')}</div>
  </div>
</div></div>
<section class="sec-tight" aria-labelledby="rel-h"><div class="wrap"><div class="sh"><div><p class="eyebrow">More like this</p><h2 id="rel-h">You might also like</h2></div><a class="link-arrow" href="${base}category/${p.catSlug}.html">See all ${esc(c ? c.name : 'products')} ${icon('arrow')}</a></div><ul class="pgrid">${R.grid(related, base)}</ul></div></section>
<section class="sec-tight" id="recent" hidden aria-labelledby="rec-h"><div class="wrap"><div class="sh"><div><p class="eyebrow">Your history</p><h2 id="rec-h">Recently viewed</h2></div></div><ul class="pgrid" id="recentGrid"></ul></div></section>
<div class="stickybuy" id="sticky"><div><span class="price">${money(p.price)}</span><small>${esc(p.name)}</small></div><button class="btn btn-ink" type="button" data-add="${p.id}"${p.inStock ? '' : ' disabled'}>${icon('bag')}Add to cart</button></div>`;
    const abs = (f) => `${SITE}/images/products/${f}`;
    const schema = [breadcrumbLd(trail.map((t) => [t[0], t[1].replace('../', SITE + '/')])),
      { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: String(p.id), image: imgs.map((i) => abs(i.f)), description: descSeo || p.name, brand: { '@type': 'Brand', name: p.brand }, category: c ? c.name : undefined,
        offers: { '@type': 'Offer', url: `${SITE}/product/${p.slug}.html`, priceCurrency: 'INR', price: String(p.price), availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition' } }];
    write(`product/${p.slug}.html`, page({ file: `product/${p.slug}.html`, title: `${p.name} | ${p.brand} ${c ? c.name : ''} | ${STORE}`.replace(/\s+\|\s+\|/, ' |'), desc: `Buy ${p.name} for ${money(p.price)}. ${descSeo ? descSeo + '. ' : ''}Cash on delivery available.`, body, active: p.catSlug, pageName: 'product', schema, ogImage: abs(main.f) }));
  }
}

/* ------------------------------------------------------------------ CART / CHECKOUT / ACCOUNT */
function transactional() {
  const wrap = (inner) => `<div class="wrap">${inner}</div>`;
  write('cart.html', page({ file: 'cart.html', title: `Your cart | ${STORE}`, desc: 'Review the items in your Shop Kart cart.', pageName: 'cart', noindex: true,
    body: `${crumbs('', [['Home', 'index.html'], ['Cart', 'cart.html']])}${wrap(`<div class="page-head"><h1 id="h1">Your cart</h1></div><div class="cart" id="cartPage"><p class="lede">Loading your cart...</p></div>`)}` }));
  write('checkout.html', page({ file: 'checkout.html', title: `Checkout | ${STORE}`, desc: 'Secure checkout at Shop Kart.', pageName: 'checkout', noindex: true,
    body: `${crumbs('', [['Home', 'index.html'], ['Cart', 'cart.html'], ['Checkout', 'checkout.html']])}${wrap(`<div class="page-head"><h1 id="h1">Checkout</h1></div><div id="checkoutPage"><p class="lede">Loading...</p></div>`)}` }));
  write('order-confirmation.html', page({ file: 'order-confirmation.html', title: `Order confirmed | ${STORE}`, desc: 'Your Shop Kart order is confirmed.', pageName: 'confirmation', noindex: true,
    body: `${wrap(`<div id="confirmPage"><p class="lede">Loading...</p></div>`)}` }));
  write('wishlist.html', page({ file: 'wishlist.html', title: `Wishlist | ${STORE}`, desc: 'Products you saved at Shop Kart.', pageName: 'wishlist', noindex: true,
    body: `${crumbs('', [['Home', 'index.html'], ['Wishlist', 'wishlist.html']])}${wrap(`<div class="page-head"><h1 id="h1">Your wishlist</h1><p class="lede">Saved on this device.</p></div><div id="wishPage"></div>`)}` }));
  write('account.html', page({ file: 'account.html', title: `My account | ${STORE}`, desc: 'Sign in to view your orders, returns and details.', pageName: 'account', noindex: true,
    body: `${crumbs('', [['Home', 'index.html'], ['My account', 'account.html']])}${wrap(`<div class="page-head"><h1 id="h1">My account</h1></div><div id="accountPage"><p class="lede">Loading...</p></div>`)}` }));
  write('track-order.html', page({ file: 'track-order.html', title: `Track your order | ${STORE}`, desc: 'Check the status of your Shop Kart order.', pageName: 'track', noindex: true,
    body: `${crumbs('', [['Home', 'index.html'], ['Track order', 'track-order.html']])}${wrap(`<div class="page-head"><h1 id="h1">Track your order</h1><p class="lede">Enter your order number to see its status.</p></div><div id="trackPage"></div>`)}` }));
}

/* ------------------------------------------------------------------ CONTENT PAGES */
const POLICY_NAV = [['payments', 'Payments'], ['shipping-delivery', 'Shipping & delivery'], ['returns', 'Returns'], ['support', 'Support'], ['faq', 'FAQ'], ['contact', 'Contact us'], ['privacy', 'Privacy policy'], ['terms', 'Terms of sale']];
function policy(slug, title, lede, inner) {
  const toc = POLICY_NAV.map(([s, l]) => `<a href="${s}.html"${s === slug ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('');
  write(`${slug}.html`, page({ file: `${slug}.html`, title: `${title} | ${STORE}`, desc: lede, pageName: 'doc', active: '',
    body: `${crumbs('', [['Home', 'index.html'], [title, `${slug}.html`]])}<div class="wrap"><div class="page-head"><h1 id="h1">${esc(title)}</h1><p class="lede">${esc(lede)}</p></div><div class="doc-grid"><nav class="toc" aria-label="Help topics">${toc}</nav><div class="prose">${sampleNote}${inner}</div></div></div>` }));
}

function content() {
  policy('payments', 'Payments', 'The ways you can pay at Shop Kart.', `
<h2>Payment methods</h2>
<p>Shop Kart accepts these payment methods at checkout:</p>
<ul><li>Visa and Mastercard credit and debit cards</li><li>PayPal</li><li>Bank transfer</li><li>Cash on delivery</li></ul>
<h2>Cash on delivery</h2>
<p>Choose cash on delivery at checkout and pay when your order arrives.</p>
<h2>Bank transfer</h2>
<p>Choose bank transfer at checkout. We confirm your order once the payment reaches us.</p>
<h2>Questions about a payment</h2>
<p>If something looks wrong, <a href="contact.html">contact us</a> with your order number and we will look into it.</p>`);

  policy('shipping-delivery', 'Shipping & delivery', 'How your order reaches you.', `
<h2>Placing your order</h2>
<p>Add products to your cart, enter your delivery address at checkout and choose how you want to pay. You receive an order number straight away.</p>
<h2>Delivery details</h2>
<p>Delivery charges and estimated delivery times depend on your address and are shown to you before you confirm the order.</p>
<h2>Tracking</h2>
<p>Use <a href="track-order.html">Track your order</a> with your order number to see where it is.</p>
<h2>Problems with a delivery</h2>
<p>If your parcel arrives damaged or something is missing, tell us as soon as you can through <a href="support.html">Support</a>.</p>`);

  policy('returns', 'Returns', 'What to do if you want to send something back.', `
<h2>Starting a return</h2>
<p>Sign in to <a href="account.html#returns">My returns</a> and choose the order and the item you want to return, or <a href="contact.html">contact us</a> with your order number.</p>
<h2>Condition of items</h2>
<p>Keep the product, its accessories and its packaging together so we can process your return smoothly.</p>
<h2>Refunds</h2>
<p>Once your return is checked we refund you using the same method you paid with, or by bank transfer for cash on delivery orders.</p>
<h2>Faulty or wrong items</h2>
<p>If you receive a faulty or wrong item, contact <a href="support.html">Support</a> with a photo and your order number.</p>`);

  policy('privacy', 'Privacy policy', 'What information Shop Kart collects and how it is used.', `
<h2>What we collect</h2>
<p>When you create an account or place an order we collect your name, email address, phone number and delivery address.</p>
<h2>How we use it</h2>
<p>We use your details to process and deliver orders, send order updates and answer your questions. If you subscribe to our newsletter we also use your email to send you offers. You can unsubscribe at any time from My account.</p>
<h2>Payments</h2>
<p>Card payments are handled by the payment provider. Shop Kart does not store full card numbers.</p>
<h2>Your choices</h2>
<p>You can update your details and email preferences in <a href="account.html#information">My account</a>, or ask us to delete your information through <a href="contact.html">Contact us</a>.</p>`);

  policy('terms', 'Terms of sale', 'The terms that apply when you buy from Shop Kart.', `
<h2>Prices</h2>
<p>All prices are in Indian rupees. The price you see when you place the order is the price you pay.</p>
<h2>Orders</h2>
<p>An order is confirmed when you receive your order number. We may contact you if a product is unavailable.</p>
<h2>Product information</h2>
<p>Product details come from the brand. Colours on screen can differ slightly from the real product.</p>
<h2>Returns and refunds</h2>
<p>See our <a href="returns.html">returns</a> page for how returns and refunds work.</p>`);

  const faqs = [
    ['Which payment methods do you accept?', 'You can pay by Visa or Mastercard, PayPal or bank transfer, or choose cash on delivery.'],
    ['Is cash on delivery available?', 'Yes. Choose cash on delivery at checkout and pay when your order arrives.'],
    ['Which brands do you sell?', `${BRANDS.map((b) => b.name).join(', ')}.`],
    ['What can I buy at Shop Kart?', `Earpods, smartwatches, headphones, neckbands, speakers, power banks and chargers. Soundbars, tablets and gift combos are coming soon.`],
    ['How do I track my order?', 'Open Track your order and enter your order number.'],
    ['How do I return something?', 'Sign in, open My returns and choose the item. You can also contact support with your order number.'],
    ['How do I change my details?', 'Sign in to My account and open My information.'],
    ['How can I contact you?', 'Use the Contact us page or the Support page. We reply by email.']
  ];
  const faqHtml = `<div class="faqs">${faqs.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const toc = POLICY_NAV.map(([s, l]) => `<a href="${s}.html"${s === 'faq' ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('');
  write('faq.html', page({ file: 'faq.html', title: `FAQ | ${STORE}`, desc: 'Answers to common questions about payments, delivery, returns and products at Shop Kart.', pageName: 'doc', schema: [faqLd],
    body: `${crumbs('', [['Home', 'index.html'], ['FAQ', 'faq.html']])}<div class="wrap"><div class="page-head"><h1 id="h1">Frequently asked questions</h1><p class="lede">Quick answers about ordering at Shop Kart.</p></div><div class="doc-grid"><nav class="toc" aria-label="Help topics">${toc}</nav><div>${faqHtml}</div></div></div>` }));

  write('support.html', page({ file: 'support.html', title: `Support | ${STORE}`, desc: 'Get help with orders, payments, delivery and returns at Shop Kart.', pageName: 'support',
    body: `${crumbs('', [['Home', 'index.html'], ['Support', 'support.html']])}<div class="wrap">
<div class="page-head"><h1 id="h1">How can we help?</h1><p class="lede">Find an answer fast, or send us a message.</p></div>
<div class="help-grid">
  <a class="help-card" href="track-order.html">${icon('box')}<strong>Track an order</strong><span>See where your parcel is.</span></a>
  <a class="help-card" href="returns.html">${icon('undo')}<strong>Returns</strong><span>How to send something back.</span></a>
  <a class="help-card" href="shipping-delivery.html">${icon('truck')}<strong>Shipping &amp; delivery</strong><span>How your order reaches you.</span></a>
  <a class="help-card" href="payments.html">${icon('card')}<strong>Payments</strong><span>Cards, PayPal, bank transfer and COD.</span></a>
  <a class="help-card" href="account.html">${icon('user')}<strong>My account</strong><span>Orders, details and preferences.</span></a>
  <a class="help-card" href="contact.html">${icon('mail')}<strong>Contact us</strong><span>Send us a message.</span></a>
</div>
<div class="sec-tight"><div class="sh"><div><p class="eyebrow">FAQ</p><h2>Popular questions</h2></div><a class="link-arrow" href="faq.html">All questions ${icon('arrow')}</a></div>${faqHtml}</div></div>` }));

  write('contact.html', page({ file: 'contact.html', title: `Contact us | ${STORE}`, desc: 'Send a message to the Shop Kart team.', pageName: 'contact',
    body: `${crumbs('', [['Home', 'index.html'], ['Contact us', 'contact.html']])}<div class="wrap"><div class="page-head"><h1 id="h1">Contact us</h1><p class="lede">Questions about an order or a product? Send us a message and we will reply by email.</p></div>
<div class="contact-grid"><div class="panel-card"><h2>Send a message</h2><form id="contactForm" novalidate>
<div class="fgrid2"><div class="fld"><label for="c-name">Your name</label><input id="c-name" name="name" autocomplete="name" required maxlength="80"><span class="err" data-err></span></div>
<div class="fld"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required><span class="err" data-err></span></div>
<div class="fld full"><label for="c-topic">Topic</label><select id="c-topic" name="topic"><option>Order question</option><option>Product question</option><option>Returns</option><option>Payments</option><option>Something else</option></select></div>
<div class="fld full"><label for="c-order">Order number (optional)</label><input id="c-order" name="order" maxlength="30"></div>
<div class="fld full"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required maxlength="1500"></textarea><span class="err" data-err></span></div></div>
<p class="form-note" data-note style="color:var(--muted);margin:10px 0"></p><button class="btn btn-ink" type="submit">Send message ${icon('arrow')}</button></form></div>
<div class="info-list"><div class="info-item">${icon('mail')}<div><strong>Email</strong><span>We reply by email, usually within a working day.</span></div></div><div class="info-item">${icon('box')}<div><strong>Order help</strong><span>Have your order number ready. <a href="track-order.html"><u>Track your order</u></a>.</span></div></div><div class="info-item">${icon('undo')}<div><strong>Returns</strong><span>Start in <a href="account.html#returns"><u>My returns</u></a>.</span></div></div></div></div></div>` }));

  write('about.html', page({ file: 'about.html', title: `About ${STORE}`, desc: 'Shop Kart is an online gadget store for earbuds, smartwatches, headphones and power gear.', pageName: 'doc',
    body: `${crumbs('', [['Home', 'index.html'], ['About', 'about.html']])}<div class="wrap">
<div class="about-hero"><div><p class="eyebrow">About us</p><h1 id="h1" style="font-size:clamp(2.4rem,5.2vw,4.4rem);font-weight:800;letter-spacing:-.04em;margin:12px 0 18px">An online gadget store with a simple idea.</h1><p class="lede">Shop Kart brings the gadgets people actually want, earbuds, smartwatches, headphones and power gear, to one easy-to-browse store, with payment options that suit you.</p><div class="cta-row"><a class="btn btn-ink" href="shop.html">Shop gadgets ${icon('arrow')}</a><a class="btn btn-line" href="contact.html">Get in touch</a></div></div>
<div class="stats"><div class="stat"><strong>${catalog.length}</strong><span>gadgets live</span></div><div class="stat"><strong>${BRANDS.length}</strong><span>brands</span></div><div class="stat"><strong>${live.length}</strong><span>categories</span></div><div class="stat"><strong>COD</strong><span>cash on delivery available</span></div></div></div>
<div class="sec-tight"><div class="steps"><div class="step"><b>1</b><h2>Browse</h2><p>Filter by category, brand and price to find the right gadget quickly.</p></div><div class="step"><b>2</b><h2>Order</h2><p>Add to cart and check out with a card, PayPal, bank transfer or cash on delivery.</p></div><div class="step"><b>3</b><h2>Get support</h2><p>Track your order and reach us any time through the support page.</p></div></div></div></div>` }));
}

/* ------------------------------------------------------------------ 404, text files, assets */
function extras() {
  write('404.html', page({ file: '404.html', title: `Page not found | ${STORE}`, desc: 'That page does not exist.', pageName: 'notfound', noindex: true,
    body: `<div class="wrap page404"><h1><mark>404</mark></h1><h2 style="font-size:2rem">This page took a different charger.</h2><p class="lede">The page you want is not here. Try the shop or search for what you need.</p><div class="cta-row"><a class="btn btn-ink" href="index.html">Back to home</a><button class="btn btn-line" type="button" data-open="search">Search gadgets</button></div></div>` }));

  const urls = ['', 'shop.html', ...CATS.map((c) => `category/${c.slug}.html`), ...catalog.map((p) => `product/${p.slug}.html`), 'about.html', 'contact.html', 'support.html', 'faq.html', 'payments.html', 'shipping-delivery.html', 'returns.html', 'privacy.html', 'terms.html', 'track-order.html'];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}/${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'];
  write('robots.txt', PREVIEW ? `# Design preview: not for search engines.\nUser-agent: *\nDisallow: /\n` : `User-agent: *\nAllow: /\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /account.html\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nSitemap: ${SITE}/sitemap.xml\n`);
  write('llms.txt', `# ${STORE}

> ${STORE} is an online gadget store in India selling earbuds, smartwatches, headphones, neckbands, speakers, power banks and chargers from ${BRANDS.map((b) => b.name).join(', ')}. ${catalog.length} products. Prices in Indian rupees. Cash on delivery, cards, PayPal and bank transfer are accepted.

## Key facts

- Categories: ${live.map((c) => `${c.name} (${catCount(c.slug)})`).join(', ')}. Coming soon: ${CATS.filter((c) => c.soon).map((c) => c.name).join(', ')}.
- Brands: ${BRANDS.map((b) => `${b.name} (${b.count})`).join(', ')}
- Price range: ${money(minPrice)} to ${money(Math.max(...prices))}
- Payments: Visa, Mastercard, PayPal, bank transfer, cash on delivery

## Pages

- [Shop all products](${SITE}/shop.html)
${live.map((c) => `- [${c.name}](${SITE}/category/${c.slug}.html): ${c.blurb}`).join('\n')}
- [Payments](${SITE}/payments.html)
- [Shipping and delivery](${SITE}/shipping-delivery.html)
- [Returns](${SITE}/returns.html)
- [FAQ](${SITE}/faq.html)
- [Contact](${SITE}/contact.html)
`);
  write('site.webmanifest', JSON.stringify({ name: STORE, short_name: STORE, lang: 'en-IN', start_url: '/', display: 'standalone', background_color: '#F4F5F7', theme_color: '#C6F432', icons: [{ src: 'images/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' }, { src: 'images/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 2) + '\n');
  write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'\n\n/images/*\n  Cache-Control: public, max-age=2592000\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n`);

  // data for the browser: the whole catalogue in a small form, categories and brands
  const min = catalog.map((p) => ({ id: p.id, slug: p.slug, name: p.name, sub: p.sub || '', brand: p.brand, tag: p.tag || '', cat: p.catSlug, price: p.price, inStock: p.inStock, chips: p.chips, img: p.img.map((i) => ({ f: i.f, w: i.w, h: i.h, opaque: i.opaque, dark: !!i.dark })), kw: [...p.features.map((f) => f.t), ...p.specs.map((s) => s[1])].join(' ').slice(0, 220) }));
  write('js/catalog.js', `window.SK=${JSON.stringify({ catalog: min, cats: CATS.map((c) => ({ slug: c.slug, name: c.name, short: c.short, soon: !!c.soon })), brands: BRANDS })};\n`);
}

/* ------------------------------------------------------------------ run */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });
copyDir(path.join(SRC, 'css'), path.join(OUT, 'css'));
copyDir(path.join(SRC, 'fonts'), path.join(OUT, 'fonts'));
copyDir(path.join(SRC, 'images'), path.join(OUT, 'images'));
for (const f of ['render.js', 'app.js']) {
  if (fs.existsSync(path.join(SRC, 'js', f))) fs.copyFileSync(path.join(SRC, 'js', f), path.join(OUT, 'js', f));
}
if (fs.existsSync(path.join(SRC, 'images/brand/favicon.ico'))) fs.copyFileSync(path.join(SRC, 'images/brand/favicon.ico'), path.join(OUT, 'favicon.ico'));

home();
shopPages();
productPages();
transactional();
content();
extras();
console.log(`built ${written.length} files -> site/ (${PREVIEW ? 'preview, noindex' : 'production'}), ${catalog.length} products, ${CATS.length} categories`);
