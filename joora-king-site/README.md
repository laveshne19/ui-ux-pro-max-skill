# Joora King website

Static storefront for Joora King string patkas. No build step. Edit, upload, done.

## Files

| File | What it controls |
| --- | --- |
| `js/config.js` | Prices, minimum order, contact details, payment mode, the 45 colours |
| `index.html` | Page text and sections |
| `css/style.css` | Colours, fonts, layout |
| `assets/` | Photos and logo |
| `shipping-returns.html`, `terms.html`, `privacy.html` | Policy pages (template text, complete before launch) |
| `netlify/functions/` | Payment functions for Razorpay |

## Current offer (set in `js/config.js`)

- List price Rs 800, prepaid price Rs 600 per patka, Rs 200 off
- Tax and shipping included
- Minimum order 10 units, any mix of colours and sizes
- Bag blocks checkout until 10 units are in

Change `mrp`, `sale` or `moq` in `config.js` and every price on the site updates. If you change the price or minimum, also change `PRICE_PER_UNIT` and `MOQ` in the Netlify environment variables, because the server checks them again.

## Go live on Netlify (free plan is enough to start)

1. Create an account at netlify.com and add a new site from this folder (drag the folder in, or connect the Git repo).
2. Under Site settings, Domain management, add your own domain.
3. Fill in the contact details in `js/config.js` (email, phone, WhatsApp, address, GSTIN) and re-upload.
4. Complete the three policy pages. Razorpay checks that these exist before approving a live account.

## Turn on payments (Razorpay)

1. Create a Razorpay account and finish business verification. Get test keys first.
2. In Netlify, Site settings, Environment variables, add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET` (keep private, never put it in `config.js`)
3. In `js/config.js` set:
   ```js
   payment: { mode: 'razorpay', razorpayKeyId: 'rzp_test_xxxxx', ... }
   ```
4. Redeploy. Place a test order with Razorpay test cards or UPI. Check it in the Razorpay dashboard. Customer name, phone, address and the order lines are saved in the order notes.
5. Swap to live keys when ready, and set the Razorpay webhook (`payment.captured`) if you want a second confirmation path.

How it works: the browser sends the bag to `create-order`, which recalculates the amount on the server (units x price), creates the Razorpay order and returns its id. Razorpay Checkout takes the payment. `verify-payment` then checks the signature before the site shows "Order confirmed".

Not included yet, add when needed: order emails to you and the customer, an orders database or Google Sheet, invoices, and a Razorpay webhook handler. Razorpay's dashboard lists every order meanwhile.

Other gateways (Cashfree, PayU, Stripe) fit the same pattern: replace the two functions and the `payRazorpay` function in `js/app.js`.

## Before launch checklist

- [ ] Real contact details and GSTIN in `config.js`
- [ ] Policy pages completed
- [ ] Delivery timeline written in shipping page and FAQ
- [ ] Test order completed in Razorpay test mode
- [ ] Photos replaced with final product shots if available (`assets/`, keep file names)
- [ ] Colour list and names confirmed against real stock
