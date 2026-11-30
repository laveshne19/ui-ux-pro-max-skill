# Joora King website (jooraking.in)

Static website. No build step, no server. Orders are taken on WhatsApp +91 99967 55666.

## How ordering works

Customers build a bag on the site (any mix of colours and sizes, minimum 7 units). The bag button opens WhatsApp with the full order already typed: items by size, quantities, total, name and address. You confirm delivery and payment on the chat. No money is handled by the website.

## Prices (set in `js/config.js`)

| Size | Age | Price per patka |
| --- | --- | --- |
| Small | 4-7 | Rs 50 |
| Medium | 8-11 | Rs 60 |
| Large | 12-15 | Rs 70 |

Minimum order 7 units. Change `price` on any size, or `moq`, in `config.js` and every price and total on the site updates.

## Files

| File | What it controls |
| --- | --- |
| `js/config.js` | Prices, minimum order, WhatsApp number, contact details, the 45 colours |
| `index.html` | Page text and sections |
| `css/style.css` | Colours, fonts, layout |
| `assets/` | Photos and logo (replace a file, keep its name) |
| `shipping-returns.html`, `terms.html`, `privacy.html` | Policy pages |

## Put it live on jooraking.in (about 10 minutes)

1. Go to netlify.com and sign up (free plan is enough).
2. Add new site, Deploy manually, and drag the whole `joora-king-site` folder (or the `joora-king-site.zip` file) onto the page. The site is live on a `something.netlify.app` address straight away.
3. In Netlify open Domain management, Add a domain, enter `jooraking.in`.
4. In GoDaddy open My Products, jooraking.in, DNS. Set:
   - `A` record, name `@`, value `75.2.60.5` (replace any existing A record for `@`)
   - `CNAME` record, name `www`, value your `something.netlify.app` address
   Netlify shows the exact values on its domain page. If they differ from the above, use Netlify's.
5. Back in Netlify, press Verify DNS, then Provision certificate. HTTPS turns on automatically. DNS can take from a few minutes up to a few hours.

To update the site later, edit the files and drag the folder onto Netlify again (Deploys, drag and drop).

## Before you hand it over

- [ ] Open the live site on a phone, add 7 patkas, tap the WhatsApp button and check the message
- [ ] Add email, address, Instagram link in `config.js` if wanted (empty fields stay hidden)
- [ ] Replace placeholder drawn patkas and photos with real product shots when available
- [ ] Confirm the 45 colour names against real stock
- [ ] Add delivery time and charges to `shipping-returns.html` if you want them stated
