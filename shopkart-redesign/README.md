# Shop Kart redesign ("Volt & Ink")

A complete multi-page design preview for https://shop-kart.com, built from the store's real catalogue
(107 products, 9 categories, 4 brands). It is plain HTML, CSS and JavaScript, so it opens anywhere.

## What is in `site/`

| Pages | Files |
| --- | --- |
| Home | `index.html` |
| Shop with filters, sorting and search | `shop.html` |
| 9 category pages (3 are "coming soon" with a notify form) | `category/*.html` |
| 107 product pages | `product/*.html` |
| Cart, checkout, order confirmation | `cart.html`, `checkout.html`, `order-confirmation.html` |
| Account (orders, returns, information, email preferences), wishlist, order tracking | `account.html`, `wishlist.html`, `track-order.html` |
| Support, FAQ, contact, about, payments, shipping, returns, privacy, terms | `*.html` |
| 404 page | `404.html` |

Cart, wishlist, checkout, accounts and tracking are stored in the visitor's browser, so the preview works with
no server. Nothing is charged and nothing is shipped.

## Rebuild

```
node build.mjs                      # preview build (search engines told not to index)
PREVIEW=0 SITE_URL=https://shop-kart.com node build.mjs    # production build
```

Needs Node.js 18 or newer. No packages to install.

## Refresh the catalogue from the live store

```
pip install Pillow scipy
python3 tools/prep-catalog.py       # downloads products and photos, cleans text, removes photo backdrops
node build.mjs
```

`tools/prep-catalog.py` reads the public WooCommerce Store API. It fixes obvious typos in product text
(for example "Powebank", "Universlly"), tidies long names, and skips two product descriptions that clearly belong
to other products (ids 61 and 30). Review these in WooCommerce.

## Design system

Tokens are at the top of `src/css/style.css`: studio-white canvas, ink type, one electric volt accent
(`--volt`). Fonts (Bricolage Grotesque and Inter) are self-hosted and subset, about 60 KB in total.

## Going live on WordPress

This folder is the design and the proof that it works. The live store stays on WordPress and WooCommerce, so
the design has to become a WooCommerce theme. See the notes in the project hand-over.
