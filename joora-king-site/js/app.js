/* Joora King storefront. Orders are sent to WhatsApp. All settings are in js/config.js */
(function () {
  'use strict';
  var JK = window.JK, SZ = JK.sizes, FAM = JK.families, C = JK.colours, MOQ = JK.moq;
  var KEY = 'jk_bag_v2';
  var state = { size: 'S', fam: 'all', q: '', bag: {} };
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var inr = function (n) { return JK.currency + Number(n).toLocaleString('en-IN'); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var art = function (hex) { return '<svg viewBox="0 0 200 210" aria-hidden="true" style="--c:' + hex + '"><use href="#patka"/></svg>'; };
  var waLink = function (text) { return 'https://wa.me/' + JK.whatsapp + '?text=' + encodeURIComponent(text); };
  var prices = Object.keys(SZ).map(function (k) { return SZ[k].price; });
  var minPrice = Math.min.apply(null, prices);

  /* ---------- static text driven by config ---------- */
  $$('[data-moq]').forEach(function (e) { e.textContent = MOQ; });
  $$('[data-moq-line]').forEach(function (e) { e.textContent = MOQ + ' units, mix allowed'; });
  $$('[data-price]').forEach(function (e) { e.textContent = inr(SZ[e.dataset.price].price); });
  $$('[data-from]').forEach(function (e) { e.textContent = inr(minPrice) + ' per patka'; });
  $$('[data-tab]').forEach(function (e) { var s = SZ[e.dataset.tab]; e.textContent = s.age + '  |  ' + inr(s.price); });
  $$('.seg button').forEach(function (b) { var s = SZ[b.dataset.s]; b.textContent = s.name + ' ' + s.age.replace('Age ', '') + '  ' + inr(s.price); });
  $$('[data-wa]').forEach(function (a) { a.href = waLink(a.dataset.wa); });
  $('ann').innerHTML = '<span>Small ' + inr(SZ.S.price) + ' &middot; Medium ' + inr(SZ.M.price) + ' &middot; Large ' + inr(SZ.L.price) + ' per patka. Minimum order ' + MOQ + ' units, mix any colours and sizes. Order on WhatsApp.</span>';

  var B = JK.brand, ct = '';
  ct += '<a href="' + waLink('Hello Joora King') + '" target="_blank" rel="noopener">WhatsApp ' + esc(B.phone) + '</a>';
  if (B.phone) ct += '<a href="tel:' + esc(B.phone.replace(/[^\d+]/g, '')) + '">Call ' + esc(B.phone) + '</a>';
  if (B.email) ct += '<a href="mailto:' + esc(B.email) + '">' + esc(B.email) + '</a>';
  if (B.instagram) ct += '<a href="' + esc(B.instagram) + '" target="_blank" rel="noopener">Instagram</a>';
  if (B.address) ct += '<span class="fsmall">' + esc(B.address) + '</span>';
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
  function renderGrid() {
    var q = state.q.trim().toLowerCase(), S = SZ[state.size];
    var list = C.filter(function (c) { return (state.fam === 'all' || c[2] === state.fam) && (!q || c[0].toLowerCase().indexOf(q) > -1); });
    $('count').textContent = 'Showing ' + list.length + ' of ' + C.length + ' colours in ' + S.name + ' (' + S.age + ') at ' + inr(S.price) + ' each';
    if (!list.length) { $('grid').innerHTML = '<p class="empty">No colour matches that search. Try another name.</p>'; return; }
    $('grid').innerHTML = list.map(function (c) {
      var inBag = state.bag[c[0] + '|' + state.size] || 0;
      return '<article class="card" style="--c:' + c[1] + '">' +
        '<div class="art"><span class="tag">' + FAM[c[2]] + '</span>' + (inBag ? '<span class="inbag">' + inBag + ' in bag</span>' : '') + art(c[1]) + '</div>' +
        '<div class="body"><h3><i></i>' + esc(c[0]) + '</h3>' +
        '<span class="meta">' + S.name + ' &middot; ' + S.age + ' &middot; Pack of 1</span>' +
        '<div class="row"><span class="price">' + inr(S.price) + '</span>' +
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
      $('szLabel').textContent = SZ[k].name + ', ' + SZ[k].age.toLowerCase() + ', ' + inr(SZ[k].price);
      $('szTitle').textContent = tabTitle[k];
    });
  });

  /* ---------- bag ---------- */
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}');
      Object.keys(s).forEach(function (k) {
        var p = k.split('|');
        if (C.some(function (c) { return c[0] === p[0]; }) && SZ[p[1]] && s[k] > 0) state.bag[k] = Math.floor(s[k]);
      });
    } catch (e) {}
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state.bag)); } catch (e) {} }
  function totalUnits() { return Object.keys(state.bag).reduce(function (a, k) { return a + state.bag[k]; }, 0); }
  function totalAmount() { return Object.keys(state.bag).reduce(function (a, k) { return a + state.bag[k] * SZ[k.split('|')[1]].price; }, 0); }
  function bump(k, d) {
    state.bag[k] = (state.bag[k] || 0) + d;
    if (state.bag[k] <= 0) delete state.bag[k];
    persist(); renderBag(); renderGrid();
  }
  function unitsBySize() {
    var o = { S: 0, M: 0, L: 0 };
    Object.keys(state.bag).forEach(function (k) { o[k.split('|')[1]] += state.bag[k]; });
    return o;
  }
  function renderBag() {
    var keys = Object.keys(state.bag), n = totalUnits(), html = '';
    keys.sort(function (a, b) { return ['S', 'M', 'L'].indexOf(a.split('|')[1]) - ['S', 'M', 'L'].indexOf(b.split('|')[1]); });
    keys.forEach(function (k) {
      var p = k.split('|'), c = C.filter(function (x) { return x[0] === p[0]; })[0], q = state.bag[k], S = SZ[p[1]];
      html += '<div class="it" style="--c:' + c[1] + '"><div class="th">' + art(c[1]) + '</div>' +
        '<div><h4>' + esc(p[0]) + '</h4><small>' + S.name + ' &middot; ' + S.age + ' &middot; ' + inr(S.price) + ' each</small><br>' +
        '<span class="qty"><button data-k="' + esc(k) + '" data-d="-1" aria-label="Fewer">&minus;</button><span>' + q + '</span><button data-k="' + esc(k) + '" data-d="1" aria-label="More">+</button></span></div>' +
        '<span class="pr">' + inr(q * S.price) + '</span></div>';
    });
    $('items').innerHTML = html || '<p class="none">Your bag is empty.<br>Pick colours from the collection.</p>';
    $('bagCount').textContent = n;
    var u = unitsBySize(), rows = '';
    Object.keys(SZ).forEach(function (k) { if (u[k]) rows += '<div class="ln"><span>' + SZ[k].name + ' x ' + u[k] + '</span><b>' + inr(u[k] * SZ[k].price) + '</b></div>'; });
    $('bySize').innerHTML = rows;
    $('sub').textContent = inr(totalAmount());
    var need = Math.max(0, MOQ - n);
    $('moqTxt').innerHTML = need ? 'Add <b>' + need + ' more</b> to reach the minimum order of ' + MOQ : 'Minimum order reached';
    $('moqFill').style.width = Math.min(100, n / MOQ * 100) + '%';
    var cb = $('checkout');
    cb.disabled = need > 0;
    cb.textContent = need ? 'Add ' + need + ' more to order' : 'Order on WhatsApp';
  }
  $('items').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    bump(b.dataset.k, +b.dataset.d);
  });

  /* ---------- drawer and modal ---------- */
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

  /* ---------- order on WhatsApp ---------- */
  function orderText(cust) {
    var L = ['Hello Joora King, I would like to place an order.', ''];
    ['S', 'M', 'L'].forEach(function (sz) {
      var rows = Object.keys(state.bag).filter(function (k) { return k.split('|')[1] === sz; });
      if (!rows.length) return;
      L.push(SZ[sz].name + ' (' + SZ[sz].age + ') at ' + inr(SZ[sz].price) + ' each');
      rows.forEach(function (k) { L.push('- ' + k.split('|')[0] + ' x ' + state.bag[k]); });
      L.push('');
    });
    L.push('Total: ' + totalUnits() + ' patkas, ' + inr(totalAmount()));
    L.push('');
    L.push('Name: ' + cust.name);
    if (cust.city) L.push('City: ' + cust.city);
    if (cust.addr) L.push('Delivery address: ' + cust.addr);
    if (cust.note) L.push('Note: ' + cust.note);
    L.push('');
    L.push('Ordered from jooraking.in');
    return L.join('\n');
  }
  function showCheckout() {
    if (totalUnits() < MOQ) return;
    var rows = Object.keys(state.bag).map(function (k) {
      var p = k.split('|');
      return '<li><span>' + esc(p[0]) + ' &middot; ' + SZ[p[1]].name + '</span><b>x ' + state.bag[k] + '</b></li>';
    }).join('');
    var u = unitsBySize(), lines = '';
    Object.keys(SZ).forEach(function (k) { if (u[k]) lines += '<div class="ln"><span>' + SZ[k].name + ' x ' + u[k] + ' at ' + inr(SZ[k].price) + '</span><b>' + inr(u[k] * SZ[k].price) + '</b></div>'; });
    $('mBody').innerHTML =
      '<h2 id="mTitle">Almost done</h2>' +
      '<p class="lede" style="margin-bottom:22px">Add your details. Tapping the button opens WhatsApp with your full order ready to send to us.</p>' +
      '<div class="cols"><form id="cf" novalidate><div class="fgrid2">' +
      '<div class="fld wide2"><label for="c_name">Your name</label><input id="c_name" required autocomplete="name"></div>' +
      '<div class="fld"><label for="c_city">City</label><input id="c_city" autocomplete="address-level2"></div>' +
      '<div class="fld"><label for="c_note">Note (optional)</label><input id="c_note" autocomplete="off"></div>' +
      '<div class="fld wide2"><label for="c_addr">Delivery address (optional)</label><input id="c_addr" autocomplete="street-address"></div>' +
      '</div><p class="err" id="cerr" role="alert"></p>' +
      '<button class="btn btn-wa full" type="submit">Send order on WhatsApp</button>' +
      '<p class="fsmall secure">We confirm delivery and payment with you on WhatsApp. Nothing is charged on this site.</p></form>' +
      '<div class="ord"><h3>Your order</h3><ul class="osum">' + rows + '</ul>' + lines +
      '<div class="tot"><span>Total</span><b>' + inr(totalAmount()) + '</b></div></div></div>';
    openBag(false); openModal(true);
    $('c_name').focus();
    $('cf').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { return $(id).value.trim(); };
      if (v('c_name').length < 2) { $('cerr').textContent = 'Please enter your name.'; return; }
      var text = orderText({ name: v('c_name'), city: v('c_city'), addr: v('c_addr'), note: v('c_note') });
      var url = waLink(text);
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) {} } else { window.location.href = url; }
      sent(url);
    });
  }
  $('checkout').addEventListener('click', showCheckout);

  function sent(url) {
    $('mBody').innerHTML =
      '<div class="ok"><div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h2 id="mTitle">Your order is ready in WhatsApp</h2>' +
      '<p class="lede" style="margin:10px auto 0">Press send in WhatsApp to place it. We will reply to confirm.</p>' +
      '<p class="ref">WhatsApp did not open? <a href="' + esc(url) + '" target="_blank" rel="noopener" style="color:var(--gold)">Open it here</a></p>' +
      '<button class="btn btn-ghost" id="keepBtn">Keep my bag</button> <button class="btn btn-primary" id="clearBtn">Start a new order</button></div>';
    $('keepBtn').addEventListener('click', function () { openModal(false); });
    $('clearBtn').addEventListener('click', function () { state.bag = {}; persist(); renderBag(); renderGrid(); openModal(false); });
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
