/*
  Creates a Razorpay order. The amount is calculated here on the server
  so a customer cannot change the price from the browser.
  Environment variables (set in Netlify > Site settings > Environment variables):
    RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
  Optional (defaults match js/config.js): PRICE_PER_UNIT=600, MOQ=10
*/
const Razorpay = require('razorpay');

const PRICE = Number(process.env.PRICE_PER_UNIT || 600);
const MOQ = Number(process.env.MOQ || 10);
const SIZES = ['S', 'M', 'L'];

const reply = (code, body) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return reply(500, { error: 'Payments are not configured yet.' });
  }

  let data;
  try { data = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }

  const items = Array.isArray(data.items) ? data.items : [];
  const c = data.customer || {};
  const lines = items.filter(l =>
    l && typeof l.colour === 'string' && SIZES.includes(l.size) &&
    Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 5000
  );
  const units = lines.reduce((a, l) => a + l.qty, 0);

  if (units < MOQ) return reply(400, { error: 'Minimum order is ' + MOQ + ' units.' });
  if (!c.name || !/^[6-9]\d{9}$/.test(c.phone || '') || !c.email || !c.address || !/^\d{6}$/.test(c.pincode || '')) {
    return reply(400, { error: 'Please check your contact and delivery details.' });
  }

  const amount = units * PRICE * 100; // paise

  // Razorpay notes: max 15 keys, 256 chars each. Order lines are split across notes.
  const text = lines.map(l => l.colour + ' ' + l.size + ' x' + l.qty).join('; ');
  const notes = {
    customer: String(c.name).slice(0, 120),
    phone: String(c.phone),
    email: String(c.email).slice(0, 120),
    address: [c.address, c.city, c.state, c.pincode].filter(Boolean).join(', ').slice(0, 250),
    gstin: String(c.gstin || '').slice(0, 20),
    units: String(units)
  };
  for (let i = 0; i < 6 && text.length > i * 250; i++) notes['items_' + (i + 1)] = text.slice(i * 250, (i + 1) * 250);

  try {
    const rz = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const order = await rz.orders.create({
      amount,
      currency: 'INR',
      receipt: 'JK-' + Date.now().toString(36).toUpperCase(),
      notes
    });
    return reply(200, { orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    console.error('Razorpay order error', err);
    return reply(502, { error: 'Could not start payment. Please try again.' });
  }
};
