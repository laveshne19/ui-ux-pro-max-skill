/*
  Verifies the signature Razorpay returns after a payment, so the site only
  shows "Order confirmed" for payments that are genuine.
  Uses the same RAZORPAY_KEY_SECRET environment variable.
*/
const crypto = require('crypto');

const reply = (code, body) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }

  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = d;
  if (!o || !p || !s || !process.env.RAZORPAY_KEY_SECRET) return reply(400, { verified: false });

  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(o + '|' + p).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(s));
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  return reply(200, { verified: ok });
};
