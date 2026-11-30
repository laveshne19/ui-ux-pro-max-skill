/* Joora King storefront. Reads all settings from js/config.js */
(function () {
  'use strict';
  var JK = window.JK, P = JK.price, SZ = JK.sizes, FAM = JK.families, C = JK.colours;
  var KEY = 'jk_bag_v1';
  var state = { size: 'S', fam: 'all', q: '', bag: {} };
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var inr = function (n) { return P.currency + Number(n).toLocaleString('en-IN'); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var art = function (hex) { return '<svg viewBox="0 0 200 210" aria-hidden="true" style="--c:' + hex + '"><use href="#patka"/></svg>'; };
  var save = P.mrp - P.sale;

  /* ---------- static text driven by config ---------- */
  $$('[data-mrp]').forEach(function (e) { e.textContent = inr(P.mrp); });
  $$('[data-sale]').forEach(function (e) { e.textContent = inr(P.sale); });
  $$('[data-save]').forEach(function (e) { e.textContent = inr(save); });
  $$('[data-moq]').forEach(function (e) { e.textContent = P.moq; });
  $$('[data-sale-line]').forEach(function (e) { e.textContent = inr(P.sale) + ' per patka (list ' + inr(P.mrp) + ')'; });
  $$('[data-moq-line]').forEach(function (e) { e.textContent = 'Minimum order ' + P.moq + ' units'; });
  $('ann').innerHTML = '<span>Prepaid offer: <s>' + inr(P.mrp) + '</s> <b>' + inr(P.sale) + '</b> per patka. Save ' + inr(save) + '. Tax and shipping included. Minimum order ' + P.moq + ' units.</span>';

  var B = JK.brand, ct = '';
  if (B.email) ct += '<a href="mailto:' + esc(B.email) + '">' + esc(B.email) + '</a>';
  if (B.phone) ct += '<a href="tel:' + esc(B.phone.replace(/[^\d+]/g, '')) + '">' + esc(B.phone) + '</a>';
  if (B.whatsapp) ct += '<a href="https://wa.me/' + esc(B.whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a>';
  if (B.instagram) ct += '<a href="' + esc(B.instagram) + '" target="_blank" rel="noopener">Instagram</a>';
  if (B.address) ct += '<span class="fsmall">' + esc(B.address) + '</span>';
  if (!ct) ct = '<span class="fsmall">Contact details are added in js/config.js</span>';
  $('contact').insertAdjacentHTML('beforeend', ct);
  $('legal').textContent = '© ' + new Date().getFullYear() + ' ' + (B.legalName || B.name) + (B.gstin ? '  |  GSTIN ' + B.gstin : '');

  /* ---------- marquee and filters ---------- */
  var mq = C.map(function (c) { return '<span><i style="--c:' + c[1] + '"></i>' + esc(c[0]) + '</span>'; }).join('');
  $('track').innerHTML = mq + mq;

  var ch = '<button class="chipf" aria-pressed="true" data-f="all">All ' + C.length + '</button>';
  Object.keys(FAM).forEach(function (k) {
    var n = C.filter(function (c) { return c[2] === k; }).length;
    if (n) ch += '<button class="chipf" aria-pressed="false" data-f="' + k + '">' + FAM[k] + ' ' + n + '</button>';
  });
  $('chips').innerHTML = ch;

  /* ---------- product grid ---------- */
  function qtyOf(name) {
    var n = 0;
    Object.keys(state.bag).forEach(function (k) { if (k.split('|')[0] === name) n += state.bag[k]; });
    return n;
  }
  function renderGrid() {
    var q = state.q.trim().toLowerCase();
    var list = C.filter(function (c) { return (state.fam === 'all' || c[2] === state.fam) && (!q || c[0].toLowerCase().indexOf(q) > -1); });
    $('count').textContent = 'Showing ' + list.length + ' of ' + C.length + ' colours in ' + SZ[state.size].name + ' (' + SZ[state.size].age + ')';
    if (!list.length) { $('grid').innerHTML = '<p class="empty">No colour matches that search. Try another name.</p>'; return; }
    $('grid').innerHTML = list.map(function (c) {
      var inBag = state.bag[c[0] + '|' + state.size] || 0;
      return '<article class="card" style="--c:' + c[1] + '">' +
        '<div class="art"><span class="tag">' + FAM[c[2]] + '</span>' + (inBag ? '<span class="inbag">' + inBag + ' in bag</span>' : '') + art(c[1]) + '</div>' +
        '<div class="body"><h3><i></i>' + esc(c[0]) + '</h3>' +
        '<span class="meta">' + SZ[state.size].name + ' &middot; ' + SZ[state.size].age + ' &middot; Pack of 1</span>' +
        '<div class="row"><span class="price"><s>' + inr(P.mrp) + '</s> ' + inr(P.sale) + '</span>' +
        '<button class="add" data-n="' + esc(c[0]) + '">Add to bag</button></div></div></article>';
    }).join('');
  }

  document.querySelector('.seg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.size = b.dataset.s;
    $$('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    renderGrid();
  });
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.fam = b.dataset.f;
    $$('.chipf').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    renderGrid();
  });
  $('find').addEventListener('input', function (e) { state.q = e.target.value; renderGrid(); });
  $('grid').addEventListener('click', function (e) {
    var b = e.target.closest('.add'); if (!b) return;
    bump(b.dataset.n + '|' + state.size, 1);
    toast(b.dataset.n + ' added. ' + totalUnits() + ' in bag');
  });

  /* ---------- size tabs ---------- */
  var tabTitle = { S: 'Slate blue shown', M: 'Mustard shown', L: 'Maroon shown' };
  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      var k = t.dataset.k;
      $$('.tab').forEach(function (x) { x.setAttribute('aria-selected', x === t); });
      $$('.szphoto img').forEach(function (im) { im.classList.toggle('on', im.dataset.k === k); });
      $('szLabel').textContent = SZ[k].name + ', ' + SZ[k].age.toLowerCase();
      $('szTitle').textContent = tabTitle[k];
    });
  });

  /* ---------- bag ---------- */
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(s).forEach(function (k) { var p = k.split('|'); if (C.some(function (c) { return c[0] === p[0]; }) && SZ[p[1]] && s[k] > 0) state.bag[k] = Math.floor(s[k]); }); } catch (e) {} }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state.bag)); } catch (e) {} }
  function totalUnits() { return Object.keys(state.bag).reduce(function (a, k) { return a + state.bag[k]; }, 0); }
  function bump(k, d) {
    state.bag[k] = (state.bag[k] || 0) + d;
    if (state.bag[k] <= 0) delete state.bag[k];
    persist(); renderBag(); renderGrid();
  }
  function renderBag() {
    var keys = Object.keys(state.bag), n = totalUnits(), html = '';
    keys.forEach(function (k) {
      var p = k.split('|'), c = C.filter(function (x) { return x[0] === p[0]; })[0], q = state.bag[k];
      html += '<div class="it" style="--c:' + c[1] + '"><div class="th">' + art(c[1]) + '</div>' +
        '<div><h4>' + esc(p[0]) + '</h4><small>' + SZ[p[1]].name + ' &middot; ' + SZ[p[1]].age + '</small><br>' +
        '<span class="qty"><button data-k="' + esc(k) + '" data-d="-1" aria-label="Fewer">&minus;</button><span>' + q + '</span><button data-k="' + esc(k) + '" data-d="1" aria-label="More">+</button></span></div>' +
        '<span class="pr">' + inr(q * P.sale) + '</span></div>';
    });
    $('items').innerHTML = html || '<p class="none">Your bag is empty.<br>Pick colours from the collection.</p>';
    $('bagCount').textContent = n;
    $('sMrp').textContent = inr(n * P.mrp);
    $('sDisc').textContent = '-' + inr(n * save);
    $('sub').textContent = inr(n * P.sale);
    var need = Math.max(0, P.moq - n);
    $('moqTxt').innerHTML = need ? 'Add <b>' + need + ' more</b> to reach the minimum order of ' + P.moq : 'Minimum order reached';
    $('moqFill').style.width = Math.min(100, n / P.moq * 100) + '%';
    var cb = $('checkout');
    cb.disabled = need > 0;
    cb.textContent = need ? 'Add ' + need + ' more to checkout' : 'Checkout and pay ' + inr(n * P.sale);
  }
  $('items').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    bump(b.dataset.k, +b.dataset.d);
  });

  /* ---------- drawer and modal focus handling ---------- */
  var lastFocus = null;
  function openBag(o) {
    $('drawer').classList.toggle('open', o); $('ov').classList.toggle('open', o);
    $('drawer').setAttribute('aria-hidden', !o);
    if (o) { lastFocus = document.activeElement; $('closeBag').focus(); } else if (lastFocus) { lastFocus.focus(); }
  }
  $('openBag').addEventListener('click', function () { openBag(true); });
  $('closeBag').addEventListener('click', function () { openBag(false); });
  $('ov').addEventListener('click', function () { openBag(false); });
  function openModal(o) {
    $('modal').classList.toggle('open', o);
    $('modal').setAttribute('aria-hidden', !o);
    document.body.style.overflow = o ? 'hidden' : '';
  }
  $('closeModal').addEventListener('click', function () { openModal(false); });
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) openModal(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if ($('modal').classList.contains('open')) openModal(false);
    else if ($('drawer').classList.contains('open')) openBag(false);
  });

  var tt;
  function toast(m) {
    var t = $('toast'); t.textContent = m; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- checkout ---------- */
  function orderLines() {
    return Object.keys(state.bag).map(function (k) { var p = k.split('|'); return { colour: p[0], size: p[1], qty: state.bag[k] }; });
  }
  function summaryHtml() {
    var n = totalUnits();
    var rows = orderLines().map(function (l) { return '<li><span>' + esc(l.colour) + ' &middot; ' + SZ[l.size].name + '</span><b>x ' + l.qty + '</b></li>'; }).join('');
    return '<ul class="osum">' + rows + '</ul>' +
      '<div class="ln"><span>List price</span><s>' + inr(n * P.mrp) + '</s></div>' +
      '<div class="ln good"><span>Prepaid discount</span><b>-' + inr(n * save) + '</b></div>' +
      '<div class="ln"><span>Tax and shipping</span><b>Included</b></div>' +
      '<div class="tot"><span>Total to pay</span><b>' + inr(n * P.sale) + '</b></div>';
  }
  function field(id, label, attrs, wide) {
    return '<div class="fld' + (wide ? ' wide2' : '') + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" name="' + id + '" ' + attrs + '></div>';
  }
  function showCheckout() {
    if (totalUnits() < P.moq) return;
    var demo = JK.payment.mode !== 'razorpay';
    $('mBody').innerHTML =
      '<h2 id="mTitle">Checkout</h2>' +
      (demo ? '<p class="demo">Demo mode. No payment is taken on this site yet.</p>' : '') +
      '<div class="cols"><form id="cf" novalidate>' +
      '<div class="fgrid2">' +
      field('c_name', 'Full name', 'required autocomplete="name"', true) +
      field('c_phone', 'Mobile number', 'required inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10 digits"') +
      field('c_email', 'Email', 'required type="email" autocomplete="email"') +
      field('c_addr', 'Delivery address', 'required autocomplete="street-address"', true) +
      field('c_city', 'City', 'required autocomplete="address-level2"') +
      field('c_state', 'State', 'required autocomplete="address-level1"') +
      field('c_pin', 'Pincode', 'required inputmode="numeric" maxlength="6" autocomplete="postal-code"') +
      field('c_gst', 'GSTIN (optional)', 'autocomplete="off" maxlength="15"') +
      '</div><p class="err" id="cerr" role="alert"></p>' +
      '<button class="btn btn-primary full" type="submit" id="payBtn">Pay ' + inr(totalUnits() * P.sale) + '</button>' +
      '<p class="fsmall secure">Prepaid orders only. Payments are handled by a secure gateway.</p></form>' +
      '<div class="ord"><h3>Your order</h3>' + summaryHtml() + '</div></div>';
    openBag(false); openModal(true);
    $('c_name').focus();
    $('cf').addEventListener('submit', onPay);
  }
  $('checkout').addEventListener('click', showCheckout);

  function valid() {
    var v = function (id) { return $(id).value.trim(); };
    if (v('c_name').length < 2) return 'Enter your full name.';
    if (!/^[6-9]\d{9}$/.test(v('c_phone'))) return 'Enter a valid 10 digit mobile number.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('c_email'))) return 'Enter a valid email address.';
    if (v('c_addr').length < 8) return 'Enter your full delivery address.';
    if (v('c_city').length < 2) return 'Enter your city.';
    if (v('c_state').length < 2) return 'Enter your state.';
    if (!/^\d{6}$/.test(v('c_pin'))) return 'Enter a valid 6 digit pincode.';
    return '';
  }
  function customer() {
    var v = function (id) { return $(id).value.trim(); };
    return { name: v('c_name'), phone: v('c_phone'), email: v('c_email'), address: v('c_addr'), city: v('c_city'), state: v('c_state'), pincode: v('c_pin'), gstin: v('c_gst') };
  }
  function onPay(e) {
    e.preventDefault();
    var msg = valid(); $('cerr').textContent = msg;
    if (msg) return;
    var btn = $('payBtn'); btn.disabled = true; btn.textContent = 'Please wait...';
    var cust = customer(), items = orderLines();
    if (JK.payment.mode === 'razorpay') return payRazorpay(cust, items, btn);
    setTimeout(function () { done('JK-DEMO-' + Date.now().toString(36).toUpperCase(), cust, true); }, 700);
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (window.Razorpay) return res();
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function fail(btn, text) {
    $('cerr').textContent = text;
    btn.disabled = false; btn.textContent = 'Pay ' + inr(totalUnits() * P.sale);
  }
  function payRazorpay(cust, items, btn) {
    var cfg = JK.payment;
    fetch(cfg.createOrderUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items, customer: cust }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Could not start payment.'); return j; }); })
      .then(function (order) {
        return loadScript('https://checkout.razorpay.com/v1/checkout.js').then(function () {
          var rz = new window.Razorpay({
            key: order.keyId || cfg.razorpayKeyId,
            amount: order.amount, currency: order.currency || 'INR', order_id: order.orderId,
            name: JK.brand.name, description: items.reduce(function (a, l) { return a + l.qty; }, 0) + ' string patkas',
            prefill: { name: cust.name, email: cust.email, contact: cust.phone },
            theme: { color: '#E0662A' },
            modal: { ondismiss: function () { fail(btn, 'Payment was not completed. You can try again.'); } },
            handler: function (resp) {
              btn.textContent = 'Confirming payment...';
              fetch(cfg.verifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) })
                .then(function (r) { return r.json(); })
                .then(function (j) { if (j.verified) done(order.orderId, cust, false); else fail(btn, 'We could not confirm the payment. If money was deducted, contact us with ' + resp.razorpay_payment_id + '.'); })
                .catch(function () { fail(btn, 'Could not confirm the payment. If money was deducted, contact us with ' + resp.razorpay_payment_id + '.'); });
            }
          });
          rz.on('payment.failed', function (r) { fail(btn, (r.error && r.error.description) || 'Payment failed. Please try again.'); });
          rz.open();
        });
      })
      .catch(function (err) { fail(btn, err.message || 'Could not start payment. Please try again.'); });
  }

  function done(id, cust, demo) {
    var n = totalUnits();
    $('mBody').innerHTML =
      '<div class="ok"><div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h2 id="mTitle">' + (demo ? 'Demo order placed' : 'Order confirmed') + '</h2>' +
      '<p class="lede" style="margin:10px auto 0">Thank you, ' + esc(cust.name.split(' ')[0]) + '. ' + n + ' patkas, ' + inr(n * P.sale) + '.' +
      (demo ? ' This was a demo, so no money was taken.' : ' A confirmation will be sent to ' + esc(cust.email) + '.') + '</p>' +
      '<p class="ref">Order reference <b>' + esc(id) + '</b></p>' +
      '<button class="btn btn-primary" id="okBtn">Continue shopping</button></div>';
    state.bag = {}; persist(); renderBag(); renderGrid();
    $('okBtn').addEventListener('click', function () { openModal(false); });
  }

  /* ---------- hero tilt ---------- */
  var st = document.querySelector('.stage'), po = $('pouch');
  if (window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.matchMedia('(hover:hover)').matches) {
    st.addEventListener('mousemove', function (e) {
      var r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      po.style.transform = 'rotateY(' + (x * 14) + 'deg) rotateX(' + (-y * 10) + 'deg)';
    });
    st.addEventListener('mouseleave', function () { po.style.transform = ''; });
  }

  load(); renderBag(); renderGrid();
})();
