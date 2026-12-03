# Joora King website (jooraking.in)

Static website. No framework, no server, no tracking. Orders are taken on WhatsApp +91 99967 55666.

## How ordering works

Customers build a bag on the site (any mix of colours and sizes, minimum 7 units). The bag button opens WhatsApp with the full order already typed: items by size, quantities, total, name and address. You confirm delivery and payment on the chat. The website never handles money.

## Everything you will want to edit

All settings are in one file: `js/config.js`.

| Setting | Where |
| --- | --- |
| Prices per size (Small 50, Medium 60, Large 70) | `sizes` in `config.js` |
| Minimum order (7) | `moq` |
| WhatsApp number | `whatsapp` (digits with country code) |
| Phone, email, address, GSTIN, Instagram | `brand` (empty fields stay hidden) |
| The 45 colours (name, hex, family) | `colours` |
| Domain | `domain` and `url` |

**After any change to `config.js` (or the FAQ in `index.html`) run:**

```
node scripts/build.js
```

This needs Node.js (nodejs.org, free). It rewrites the prices, colour grid, search tags, structured data, `llms.txt`, sitemap and the policy pages so Google and AI assistants see the new prices without running JavaScript. If you skip it, visitors still see the right prices (the page script reads `config.js`), but search engines may show old ones.

Other files:

| File | What it controls |
| --- | --- |
| `index.html` | Page text and sections |
| `css/style.css` | Colours, fonts, spacing (tokens at the top) |
| `js/app.js`, `js/render.js` | Behaviour and card templates |
| `assets/` | Photos, logo, icons, fonts |
| `scripts/optimize-images.py` | Turns new photos into fast AVIF and WebP files |
| `_headers`, `.htaccess` | Security headers and caching for Netlify and Apache hosts |

## Replacing photos

1. Put the new photo anywhere on your computer.
2. `pip install Pillow`, then `python scripts/optimize-images.py my-photo.jpg --widths 640,1280`
3. It writes `my-photo-640.avif/.webp` and `my-photo-1280.avif/.webp` into `assets/` and prints a ready `<picture>` snippet to paste into `index.html`. Always write a real description in `alt`.

## Put it live on jooraking.in

### Option A: Netlify (free)

1. netlify.com, sign up, Add new site, Deploy manually, drag the `joora-king-site` folder (or the zip) onto the page.
2. Domain management, Add a domain, `jooraking.in`.
3. GoDaddy, My Products, jooraking.in, DNS. Set an `A` record `@` to `75.2.60.5` and a `CNAME` record `www` to your `something.netlify.app` address (use the values Netlify shows if they differ).
4. Netlify: Verify DNS, then Provision certificate. HTTPS turns on by itself.

Netlify reads `_headers` automatically, which applies the security headers and caching rules.

### Option B: Hostinger or any Apache host

Upload the contents of the folder to `public_html` (File Manager or FTP). The `.htaccess` file turns on HTTPS, redirects `www` to `jooraking.in`, compresses files, sets caching and security headers and serves the 404 page. Point the domain to the host in GoDaddy as Hostinger instructs.

### After it is live

- Open Google Search Console, add `https://jooraking.in`, submit `https://jooraking.in/sitemap.xml`.
- Test the share card by pasting the link into WhatsApp.
- Test an order on a phone: add 7 patkas, tap the WhatsApp button, check the message.

## What is built in

- **Speed:** self-hosted fonts (no Google requests), AVIF with WebP fallback, sized images, lazy loading, no layout shift, deferred scripts, under 330 KB for the first screen of a first visit.
- **Accessibility:** keyboard use throughout, skip link, focus kept inside the bag and checkout, tabs with arrow keys, 44px touch targets, reduced-motion respected, no axe violations.
- **Search and AI:** page title and description, Open Graph and Twitter cards, canonical URL, JSON-LD (Organization, WebSite, Product with per-size offers and minimum quantity, FAQ), `llms.txt`, `robots.txt` that welcomes search and AI crawlers, sitemap, web manifest, favicons.
- **Security:** strict Content-Security-Policy (no inline scripts, no third-party hosts), clickjacking and sniffing protection, referrer and permissions policies, HTTPS enforced, all text escaped before it is placed in the page.

## Before you hand it over

- [ ] Phone test of a full order on the live domain
- [ ] Email, address, Instagram link added in `config.js` if wanted, then `node scripts/build.js`
- [ ] Colour names confirmed against real stock
- [ ] Shipping and returns page: add delivery time and charges if you want them stated (edit the text in `scripts/build.js`, then rebuild)
- [ ] Real product photos swapped in when available
