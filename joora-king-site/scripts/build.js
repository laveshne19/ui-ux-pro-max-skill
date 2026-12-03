#!/usr/bin/env node
/*
  Joora King site generator. No dependencies. Run after editing js/config.js
  or the FAQ in index.html:

      node scripts/build.js

  It keeps everything that must exist in the raw HTML (for search engines and
  AI crawlers that do not run JavaScript) in sync with js/config.js:
    - prices, minimum order and size labels written into index.html
    - the colour grid pre-rendered inside index.html
    - title, description, Open Graph and Twitter tags
    - JSON-LD structured data (Organization, WebSite, Product, FAQPage)
    - llms.txt, robots.txt, sitemap.xml, site.webmanifest
    - the three policy pages and 404.html
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(root, f), s);

/* ---- load config and templates ---- */
const sandbox = { window: {} };
vm.runInNewContext(read('js/config.js'), sandbox);
const JK = sandbox.window.JK;
const R = require(path.join(root, 'js/render.js'));
const URL = JK.url.replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
const inr = (n) => R.inr(JK, n);
const S = JK.sizes;
const prices = R.SIZE_ORDER.map((k) => S[k].price);
const lo = Math.min(...prices), hi = Math.max(...prices);
const waNumber = JK.whatsapp;
const phoneIntl = '+' + waNumber;
const phonePretty = JK.brand.phone || phoneIntl;
const esc = R.esc;
const waUrl = (t) => `https://wa.me/${waNumber}?text=${encodeURIComponent(t)}`;

/* ---- copy used in several places ---- */
const title = 'Joora King | String Patka for Boys, 45 Colours, Age 4-15';
const description =
  `Joora King string patkas for young Singhs. 100% cotton, easy tie, ${JK.colours.length} colours, ages 4 to 15. ` +
  `${S.S.name} ${inr(S.S.price)}, ${S.M.name} ${inr(S.M.price)}, ${S.L.name} ${inr(S.L.price)}. Minimum ${JK.moq} units. Order on WhatsApp.`;
const ogImage = `${URL}/assets/og-image.jpg`;
const ogAlt = 'Joora King string patka in its orange pack';

/* ---- index.html ---- */
let html = read('index.html');
const between = (src, name, inner) => {
  const re = new RegExp(`(<!--${name}:start-->)[\\s\\S]*?(<!--${name}:end-->)`);
  if (!re.test(src)) throw new Error(`marker ${name} missing`);
  return src.replace(re, (_, a, b) => `${a}\n${inner}\n${b}`);
};

const metaBlock = `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${URL}/">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(JK.brand.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${URL}/">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:image:alt" content="${esc(ogAlt)}">`;
html = between(html, 'meta', metaBlock);

/* FAQ pairs, read from the page so the page stays the single source */
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const faq = [];
html.replace(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>\s*<\/details>/g, (_, q, a) => { faq.push({ q: strip(q), a: strip(a) }); return _; });

const images = ['og-image.jpg', 'pouch-900.webp', 'kids-1280.webp', 'flatlay-950.webp'].map((f) => `${URL}/assets/${f}`);
const graph = [
  {
    '@type': 'Organization', '@id': `${URL}/#org`, name: JK.brand.name, url: `${URL}/`,
    logo: { '@type': 'ImageObject', url: `${URL}/assets/icon-512.png`, width: 512, height: 512 },
    contactPoint: [{ '@type': 'ContactPoint', contactType: 'sales', telephone: phoneIntl, url: `https://wa.me/${waNumber}` }],
    ...(JK.brand.instagram ? { sameAs: [JK.brand.instagram] } : {})
  },
  { '@type': 'WebSite', '@id': `${URL}/#website`, url: `${URL}/`, name: JK.brand.name, inLanguage: 'en-IN', publisher: { '@id': `${URL}/#org` } },
  {
    '@type': 'WebPage', '@id': `${URL}/#webpage`, url: `${URL}/`, name: title, description, inLanguage: 'en-IN',
    isPartOf: { '@id': `${URL}/#website` }, about: { '@id': `${URL}/#product` },
    primaryImageOfPage: { '@type': 'ImageObject', url: ogImage, width: 1200, height: 630 }, dateModified: today
  },
  {
    '@type': 'Product', '@id': `${URL}/#product`, name: 'Joora King String Patka',
    description: `String patka for boys aged 4 to 15, cut from 100% cotton with easy-tie cotton strings. Available in ${JK.colours.length} colours and three sizes: ${R.SIZE_ORDER.map((k) => `${S[k].name} (${S[k].age.toLowerCase()})`).join(', ')}. Sold as a pack of 1.`,
    brand: { '@type': 'Brand', name: JK.brand.name }, category: 'Patka',
    image: images, material: '100% cotton', color: JK.colours.map((c) => c[0]),
    size: R.SIZE_ORDER.map((k) => `${S[k].name} (${S[k].age})`),
    audience: { '@type': 'PeopleAudience', suggestedMinAge: 4, suggestedMaxAge: 15, suggestedGender: 'male' },
    offers: {
      '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: lo, highPrice: hi, offerCount: R.SIZE_ORDER.length,
      offers: R.SIZE_ORDER.map((k) => ({
        '@type': 'Offer', name: `${S[k].name} (${S[k].age})`, price: String(S[k].price), priceCurrency: 'INR',
        availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', url: `${URL}/#collection`,
        eligibleQuantity: { '@type': 'QuantitativeValue', minValue: JK.moq, unitText: 'units per order, any mix of colours and sizes' },
        seller: { '@id': `${URL}/#org` }
      }))
    }
  },
  { '@type': 'FAQPage', '@id': `${URL}/#faq`, mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
];
const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
html = between(html, 'schema', `<script type="application/ld+json">\n${ld}\n</script>`);

/* Pre-rendered colour grid (Small, all colours), same markup the page script builds */
html = between(html, 'grid', R.grid(JK, JK.colours, 'S', {}));

/* Stamp config values into the static text */
const stamp = (attr, fn) => {
  const re = new RegExp(`(<(\\w+)\\b[^>]*\\b${attr}(?:="([^"]*)")?[^>]*>)([^<]*)(</\\2>)`, 'g');
  html = html.replace(re, (_, open, tag, val, inner, close) => open + fn(val) + close);
};
stamp('data-price', (k) => inr(S[k].price));
stamp('data-moq', () => String(JK.moq));
stamp('data-from', () => `${inr(lo)} per patka`);
stamp('data-tab', (k) => `${S[k].age} | ${inr(S[k].price)}`);
html = html.replace(/(<button[^>]*\bdata-s="([SML])"[^>]*>)[\s\S]*?(<\/button>)/g, (_, open, k, close) =>
  `${open}<span>${esc(S[k].name)} ${esc(S[k].age.replace('Age ', ''))}</span><small>${inr(S[k].price)}</small>${close}`);
html = html.replace(/(<span id="szLabel">)[^<]*(<\/span>)/, `$1${S.S.name}, ${S.S.age.toLowerCase()}, ${inr(S.S.price)}$2`);
write('index.html', html);

/* ---- shared chrome for generated pages ---- */
const head = (t, d, pathName, extra = '') => `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${URL}/${pathName}">
<meta name="robots" content="${extra || 'index,follow'}">
<meta name="theme-color" content="#0D0A08">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(JK.brand.name)}">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${URL}/${pathName}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="assets/fonts/CormorantGaramond-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/Manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="wrap hdr-in">
  <a class="brand" href="index.html" aria-label="Joora King home"><img src="assets/logo-96.webp" width="83" height="96" alt="" decoding="async"><span>Joora King</span></a>
  <a class="btn btn-ghost" href="index.html#collection">Back to shop</a>
</div></header>
`;
const foot = `
<footer class="ftr"><div class="wrap">
  <div class="fgrid" style="padding-bottom:24px">
    <div><a class="brand" href="index.html" aria-label="Joora King home"><span>Joora King</span></a><p class="fsmall">String patkas for young Singhs.</p></div>
    <div><h2 class="fh">Policies</h2><a href="shipping-returns.html">Shipping and returns</a><a href="terms.html">Terms of sale</a><a href="privacy.html">Privacy policy</a></div>
    <div><h2 class="fh">Contact</h2><a href="${waUrl('Hello Joora King')}" target="_blank" rel="noopener">WhatsApp ${esc(phonePretty)}</a></div>
  </div>
  <div class="fbase"><span>&copy; ${new Date().getFullYear()} ${esc(JK.brand.legalName || JK.brand.name)}</span><span>Orders are taken on WhatsApp.</span></div>
</div></footer>
</body>
</html>
`;
const page = (file, t, h1, d, body) => write(file,
  head(`${t} | Joora King`, d, file) +
  `<main id="main" class="wrap doc">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <span aria-current="page">${esc(t)}</span></nav>
<h1>${esc(h1)}</h1>
${body}
</main>
` + foot);

const priceList = R.SIZE_ORDER.map((k) => `${S[k].name} (${S[k].age.toLowerCase()}) ${inr(S[k].price)}`).join(', ');

page('shipping-returns.html', 'Shipping and returns', 'Shipping and returns',
  'How Joora King orders are placed on WhatsApp, how delivery is confirmed and what to do if something arrives damaged.', `
<h2>Placing an order</h2>
<p>All orders are placed on WhatsApp at ${esc(phonePretty)}. Build your bag on this website and send it to us in one tap. The minimum order is ${JK.moq} patkas, and you can mix any colours and sizes.</p>
<h2>Delivery</h2>
<p>After you send your order, we reply on the same chat to confirm availability, delivery charges, payment method and the expected delivery time for your address. Nothing is dispatched before you have agreed to these details.</p>
<h2>Damaged or wrong items</h2>
<p>If something arrives damaged or is not what you ordered, message us on WhatsApp with a photo as soon as you receive it and we will sort it out with you.</p>
<h2>Changes and cancellations</h2>
<p>To change or cancel an order, message us on WhatsApp as early as possible, before it is dispatched.</p>`);

page('terms.html', 'Terms of sale', 'Terms of sale',
  'Prices, minimum order and how Joora King orders are confirmed.', `
<h2>Prices</h2>
<p>All prices are in Indian rupees, per patka: ${esc(priceList)}.</p>
<h2>Minimum order</h2>
<p>The minimum order is ${JK.moq} units per order. Colours and sizes can be mixed to reach the minimum.</p>
<h2>How orders work</h2>
<p>Orders are sent to us as a WhatsApp message from this website. An order is accepted only when we confirm it in the chat, where we also confirm delivery and payment details. This website does not take payments.</p>
<h2>Colours</h2>
<p>Colours on screen can look slightly different from the fabric because of screen settings and lighting. Small variations between fabric lots are normal.</p>
<h2>Availability</h2>
<p>Items are subject to availability. If a colour or size is not available we will tell you on WhatsApp and offer an alternative.</p>`);

page('privacy.html', 'Privacy policy', 'Privacy policy',
  'What details Joora King receives when you order and how they are used.', `
<h2>What we collect</h2>
<p>When you place an order, the details you enter (name, city, address and any note) and your WhatsApp number are sent to us in a WhatsApp message so we can fulfil the order and reply to you.</p>
<h2>Payments</h2>
<p>This website does not take payments and does not store card, UPI or bank details. Payment is agreed with you directly on WhatsApp.</p>
<h2>How we use your information</h2>
<p>We use your details only to process and deliver your order and to answer your questions. We share them only with delivery partners who need them to complete your order.</p>
<h2>Your choices</h2>
<p>You can ask us to delete your details at any time by messaging us on WhatsApp at ${esc(phonePretty)}.</p>
<h2>Storage on this website</h2>
<p>Your bag is saved in your own browser so it is still there when you return. This website does not use advertising cookies or analytics.</p>`);

write('404.html', head('Page not found | Joora King', 'This page does not exist. Go back to the Joora King string patka collection.', '404.html', 'noindex,follow') +
`<main id="main" class="wrap page404">
<p class="eyebrow">Error 404</p>
<h1>Page not found</h1>
<p class="lede" style="margin-inline:auto">That page does not exist. The patkas are right where you left them.</p>
<p><a class="btn btn-primary" href="index.html#collection">See all ${JK.colours.length} colours</a></p>
</main>
` + foot);

/* ---- text files ---- */
const pages = [['', '1.0'], ['shipping-returns.html', '0.3'], ['terms.html', '0.3'], ['privacy.html', '0.3']];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([p, pr]) => `  <url><loc>${URL}/${p}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);

const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
write('robots.txt', `# ${JK.brand.name}. Public site, all crawlers welcome, including AI search assistants.
User-agent: *
Allow: /

${aiBots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}

Sitemap: ${URL}/sitemap.xml
`);

write('llms.txt', `# ${JK.brand.name}

> ${JK.brand.name} sells string patkas (cotton head coverings with ties) for young Singhs, boys aged 4 to 15. One design in ${JK.colours.length} colours and three sizes. Orders are taken on WhatsApp.

## Key facts

- Product: string patka, 100% cotton, easy-tie cotton strings, sold as a pack of 1
- Sizes and prices (per patka, Indian rupees): ${priceList}
- Minimum order: ${JK.moq} units per order, any mix of colours and sizes
- Colours (${JK.colours.length}): ${JK.colours.map((c) => c[0]).join(', ')}
- How to order: build a bag on the website, then send it on WhatsApp ${phoneIntl}. Delivery and payment are confirmed over WhatsApp. The website does not take payments.
- Website: ${URL}/

## Pages

- [Home and collection](${URL}/): product details, sizes, all colours, ordering steps and FAQ
- [Shipping and returns](${URL}/shipping-returns.html): how delivery is confirmed and what to do if an item arrives damaged
- [Terms of sale](${URL}/terms.html): prices and minimum order
- [Privacy policy](${URL}/privacy.html): what details are received when you order

## Contact

- WhatsApp: ${phoneIntl} (${waUrl('Hello Joora King')})
`);

write('site.webmanifest', JSON.stringify({
  name: JK.brand.name, short_name: JK.brand.name, description, lang: 'en-IN', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#0D0A08', theme_color: '#0D0A08',
  icons: [
    { src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
  ]
}, null, 2) + '\n');

console.log(`built: ${faq.length} FAQ entries, ${JK.colours.length} colours, prices ${prices.join('/')}, MOQ ${JK.moq}`);
