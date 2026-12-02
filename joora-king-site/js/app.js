/*
  Joora King storefront behaviour. Orders are sent to WhatsApp.
  Settings live in js/config.js, markup templates in js/render.js.
*/
(function () {
  'use strict';

  var JK = window.JK, R = window.JKR;
  var SZ = JK.sizes, FAM = JK.families, COLOURS = JK.colours, MOQ = JK.moq;
  var ORDER = R.SIZE_ORDER;
  var STORE_KEY = 'jk_bag_v2';
  var MAX_PER_LINE = 999;

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var inr = function (n) { return R.inr(JK, n); };
  var waLink = function (text) { return 'https://wa.me/' + JK.whatsapp + '?text=' + encodeURIComponent(text); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Bag store: { "Colour|S": qty }. Kept in localStorage when allowed.
  ------------------------------------------------------------------ */
  var bag = {};
  function loadBag() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      Object.keys(saved).forEach(function (k) {
        var p = k.split('|'), q = Math.floor(Number(saved[k]));
        if (COLOURS.some(function (c) { return c[0] === p[0]; }) && SZ[p[1]] && q > 0) bag[k] = Math.min(q, MAX_PER_LINE);
      });
    } catch (e) { bag = {}; }
  }
  function saveBag() { try { localStorage.setItem(STORE_KEY, JSON.stringify(bag)); } catch (e) { /* storage blocked */ } }
  function units() { return Object.keys(bag).reduce(function (a, k) { return a + bag[k]; }, 0); }
  function amount() { return Object.keys(bag).reduce(function (a, k) { return a + bag[k] * SZ[k.split('|')[1]].price; }, 0); }
  function unitsBySize() {
    var o = { S: 0, M: 0, L: 0 };
    Object.keys(bag).forEach(function (k) { o[k.split('|')[1]] += bag[k]; });
    return o;
  }
  function change(name, size, delta) {
    var k = name + '|' + size, q = Math.max(0, Math.min(MAX_PER_LINE, (bag[k] || 0) + delta));
    if (q) bag[k] = q; else delete bag[k];
    saveBag(); renderAll();
  }

  /* ------------------------------------------------------------------
     Static text driven by config (the build script also writes these into
     the HTML so crawlers see them without JavaScript).
  ------------------------------------------------------------------ */
  var prices = ORDER.map(function (k) { return SZ[k].price; });
  var minPrice = Math.min.apply(null, prices);
  $$('[data-moq]').forEach(function (e) { e.textContent = MOQ; });
  $$('[data-price]').forEach(function (e) { e.textContent = inr(SZ[e.dataset.price].price); });
  $$('[data-from]').forEach(function (e) { e.textContent = inr(minPrice) + ' per patka'; });
  $$('[data-tab]').forEach(function (e) { var s = SZ[e.dataset.tab]; e.textContent = s.age + ' | ' + inr(s.price); });
  $$('[data-wa]').forEach(function (a) { a.href = waLink(a.dataset.wa); });

  var B = JK.brand, extra = '';
  if (B.email) extra += '<a href="mailto:' + R.esc(B.email) + '">' + R.esc(B.email) + '</a>';
  if (B.instagram) extra += '<a href="' + R.esc(B.instagram) + '" target="_blank" rel="noopener">Instagram</a>';
  if (B.address) extra += '<span class="fsmall">' + R.esc(B.address) + '</span>';
  $('contactExtra').innerHTML = extra;
  $('legal').textContent = '© ' + new Date().getFullYear() + ' ' + (B.legalName || B.name) + (B.gstin ? '  |  GSTIN ' + B.gstin : '');

  var colourDots = COLOURS.map(function (c) { return '<span><i style="--c:' + R.hex(c[1]) + '"></i>' + R.esc(c[0]) + '</span>'; }).join('');
  $('track').innerHTML = colourDots + colourDots;

  /* ------------------------------------------------------------------
     Collection: size, colour family, search
  ------------------------------------------------------------------ */
  var view = { size: 'S', fam: 'all', q: '' };

  var chipsHtml = '<button class="chipf" type="button" aria-pressed="true" data-f="all">All ' + COLOURS.length + '</button>';
  Object.keys(FAM).forEach(function (k) {
    var n = COLOURS.filter(function (c) { return c[2] === k; }).length;
    if (n) chipsHtml += '<button class="chipf" type="button" aria-pressed="false" data-f="' + k + '">' + R.esc(FAM[k]) + ' ' + n + '</button>';
  });
  $('chips').innerHTML = chipsHtml;

  function renderSeg() {
    var u = unitsBySize();
    $$('#seg button').forEach(function (b) {
      var s = SZ[b.dataset.s], n = u[b.dataset.s];
      b.innerHTML = '<span>' + R.esc(s.name) + ' ' + R.esc(s.age.replace('Age ', '')) + '</span><small>' + inr(s.price) + (n ? ' \u00B7 ' + n + ' in bag' : '') + '</small>';
      b.setAttribute('aria-pressed', String(b.dataset.s === view.size));
    });
  }
  function renderGrid() {
    var q = view.q.trim().toLowerCase(), S = SZ[view.size];
    var list = COLOURS.filter(function (c) {
      return (view.fam === 'all' || c[2] === view.fam) && (!q || c[0].toLowerCase().indexOf(q) > -1);
    });
    $('count').textContent = 'Showing ' + list.length + ' of ' + COLOURS.length + ' colours in ' + S.name + ' (' + S.age + ') at ' + inr(S.price) + ' each';
    $('grid').innerHTML = list.length ? R.grid(JK, list, view.size, bag) : '<li class="empty">No colour matches that search. Try another name.</li>';
  }

  $('seg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    view.size = b.dataset.s; renderSeg(); renderGrid();
  });
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    view.fam = b.dataset.f;
    $$('.chipf').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    renderGrid();
  });
  $('find').addEventListener('input', function (e) { view.q = e.target.value; renderGrid(); });
  $('grid').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-n]'); if (!b) return;
    var name = b.dataset.n, delta = b.dataset.d ? Number(b.dataset.d) : 1;
    change(name, view.size, delta);
    /* The grid was re-rendered, so put focus back on the same card's control. */
    var card = $$('#grid .card').filter(function (c) { return c.querySelector('h3').textContent === name; })[0];
    var still = bag[name + '|' + view.size];
    var next = card && (card.querySelector('.qty button[data-d="' + (delta < 0 && still ? '-1' : '1') + '"]') || card.querySelector('.add'));
    if (next) next.focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------
     Size tabs with arrow-key support
  ------------------------------------------------------------------ */
  var tabTitle = { S: 'Slate blue shown', M: 'Mustard shown', L: 'Maroon shown' };
  function selectTab(k, focus) {
    $$('#szTabs .tab').forEach(function (t) {
      var on = t.dataset.k === k;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) { $('szPanel').setAttribute('aria-labelledby', t.id); if (focus) t.focus(); }
    });
    $$('#szPanel picture').forEach(function (p) {
      var on = p.dataset.k === k;
      p.classList.toggle('on', on);
      if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
    });
    $('szLabel').textContent = SZ[k].name + ', ' + SZ[k].age.toLowerCase() + ', ' + inr(SZ[k].price);
    $('szTitle').textContent = tabTitle[k];
  }
  $('szTabs').addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (t) selectTab(t.dataset.k, false); });
  $('szTabs').addEventListener('keydown', function (e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    var cur = ORDER.indexOf(document.activeElement.dataset.k);
    if (cur < 0) return;
    if (e.key === 'Home') { e.preventDefault(); selectTab(ORDER[0], true); }
    else if (e.key === 'End') { e.preventDefault(); selectTab(ORDER[ORDER.length - 1], true); }
    else if (keys[e.key]) { e.preventDefault(); selectTab(ORDER[(cur + keys[e.key] + ORDER.length) % ORDER.length], true); }
  });

  /* ------------------------------------------------------------------
     Bag drawer, sticky bag bar, header count
  ------------------------------------------------------------------ */
  function renderBag() {
    var n = units(), need = Math.max(0, MOQ - n), html = '';
    var keys = Object.keys(bag).sort(function (a, b) { return ORDER.indexOf(a.split('|')[1]) - ORDER.indexOf(b.split('|')[1]); });
    keys.forEach(function (k) {
      var p = k.split('|'), c = COLOURS.filter(function (x) { return x[0] === p[0]; })[0], S = SZ[p[1]], q = bag[k], name = R.esc(p[0]);
      html += '<div class="it" style="--c:' + R.hex(c[1]) + '"><div class="th">' + R.art(c[1]) + '</div>' +
        '<div><h3>' + name + '</h3><p class="fsmall">' + S.name + ' &middot; ' + S.age + ' &middot; ' + inr(S.price) + ' each</p>' +
        '<div class="qty" role="group" aria-label="' + name + ', ' + S.name + ' quantity">' +
        '<button type="button" data-k="' + R.esc(k) + '" data-d="-1" aria-label="Remove one ' + name + ', ' + S.name + '">&minus;</button><span>' + q + '</span>' +
        '<button type="button" data-k="' + R.esc(k) + '" data-d="1" aria-label="Add one more ' + name + ', ' + S.name + '">+</button></div></div>' +
        '<span class="pr">' + inr(q * S.price) + '</span></div>';
    });
    $('items').innerHTML = html || '<p class="none">Your bag is empty.<br>Pick colours from the collection.</p>';
    $('bagCount').textContent = n;

    var u = unitsBySize(), rows = '';
    ORDER.forEach(function (k) { if (u[k]) rows += '<p class="ln"><span>' + SZ[k].name + ' x ' + u[k] + '</span><b>' + inr(u[k] * SZ[k].price) + '</b></p>'; });
    $('bySize').innerHTML = rows;
    $('sub').textContent = inr(amount());
    $('moqTxt').innerHTML = need ? 'Add <b>' + need + ' more</b> to reach the minimum order of ' + MOQ : 'Minimum order reached';
    $('moqFill').style.width = Math.min(100, n / MOQ * 100) + '%';
    var cb = $('checkout');
    cb.disabled = need > 0;
    cb.textContent = need ? 'Add ' + need + ' more to order' : 'Order on WhatsApp';

    var bar = $('bagbar');
    bar.hidden = n === 0;
    document.body.classList.toggle('has-bag', n > 0);
    $('bbUnits').textContent = n + (n === 1 ? ' patka' : ' patkas') + ' · ' + inr(amount());
    $('bbMsg').textContent = need ? 'Add ' + need + ' more to order' : 'Ready to order';
    bar.classList.toggle('ready', need === 0);
  }
  $('items').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]'); if (!b) return;
    var p = b.dataset.k.split('|');
    change(p[0], p[1], Number(b.dataset.d));
    var again = $('items').querySelector('button[data-k="' + b.dataset.k.replace(/"/g, '\\"') + '"][data-d="' + b.dataset.d + '"]');
    if (again) again.focus(); else $('closeBag').focus();
  });
  function renderAll() { renderSeg(); renderGrid(); renderBag(); }

  /* ------------------------------------------------------------------
     Dialogs: focus trap, Escape, inert background, focus restore
  ------------------------------------------------------------------ */
  var active = null, lastFocus = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

  function openDialog(el, focusEl) {
    var opener = active ? lastFocus : document.activeElement; /* keep the original opener when the bag hands over to checkout */
    if (active) closeDialog(true);
    active = el; lastFocus = opener;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    if (el.id === 'drawer') $('ov').classList.add('open');
    $('page').setAttribute('inert', ''); document.body.classList.add('dialog-open');
    (focusEl || el.querySelector(FOCUSABLE) || el).focus();
  }
  function closeDialog(silent) {
    if (!active) return;
    active.classList.remove('open'); active.setAttribute('aria-hidden', 'true');
    $('ov').classList.remove('open');
    $('page').removeAttribute('inert'); document.body.classList.remove('dialog-open');
    var back = lastFocus; active = null; lastFocus = null;
    if (silent) return;
    /* Return focus to where the user was; fall back to the header bag button. */
    var usable = back && document.contains(back) && back.getClientRects().length > 0;
    (usable ? back : $('openBag')).focus();
  }
  document.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if (e.key !== 'Tab') return;
    var f = $$(FOCUSABLE, active).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $('openBag').addEventListener('click', function () { openDialog($('drawer'), $('closeBag')); });
  $('bbOpen').addEventListener('click', function () { openDialog($('drawer'), $('closeBag')); });
  $('closeBag').addEventListener('click', function () { closeDialog(); });
  $('closeModal').addEventListener('click', function () { closeDialog(); });
  $('ov').addEventListener('click', function () { closeDialog(); });
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeDialog(); });

  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ------------------------------------------------------------------
     Checkout: collect a name, then open WhatsApp with the order
  ------------------------------------------------------------------ */
  function clean(s, max) { return String(s || '').replace(/[\u0000-\u001F\u007F]+/g, ' ').trim().slice(0, max); }

  function showCheckout() {
    if (units() < MOQ) return;
    var rows = Object.keys(bag).map(function (k) {
      var p = k.split('|');
      return '<li><span>' + R.esc(p[0]) + ' &middot; ' + SZ[p[1]].name + '</span><b>x ' + bag[k] + '</b></li>';
    }).join('');
    var u = unitsBySize(), lines = '';
    ORDER.forEach(function (k) { if (u[k]) lines += '<p class="ln"><span>' + SZ[k].name + ' x ' + u[k] + ' at ' + inr(SZ[k].price) + '</span><b>' + inr(u[k] * SZ[k].price) + '</b></p>'; });
    $('mBody').innerHTML =
      '<h2 id="mTitle">Almost done</h2>' +
      '<p class="lede">Add your details. The button opens WhatsApp with your full order ready to send to us.</p>' +
      '<div class="cols"><form id="cf" novalidate><div class="fgrid2">' +
      '<div class="fld wide2"><label for="c_name">Your name</label><input id="c_name" name="name" required maxlength="80" autocomplete="name" aria-describedby="cerr"></div>' +
      '<div class="fld"><label for="c_city">City</label><input id="c_city" name="city" maxlength="60" autocomplete="address-level2"></div>' +
      '<div class="fld"><label for="c_note">Note (optional)</label><input id="c_note" name="note" maxlength="140" autocomplete="off"></div>' +
      '<div class="fld wide2"><label for="c_addr">Delivery address (optional)</label><input id="c_addr" name="address" maxlength="200" autocomplete="street-address"></div>' +
      '</div><p class="err" id="cerr" role="alert"></p>' +
      '<button class="btn btn-wa full" type="submit">Send order on WhatsApp</button>' +
      '<p class="fsmall secure">We confirm delivery and payment with you on WhatsApp. Nothing is charged on this site.</p></form>' +
      '<div class="ord"><h3>Your order</h3><ul class="osum">' + rows + '</ul>' + lines +
      '<p class="tot"><span>Total</span><b>' + inr(amount()) + '</b></p></div></div>';
    openDialog($('modal'), null);
    $('c_name').focus();
    $('cf').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = clean($('c_name').value, 80);
      if (name.length < 2) {
        $('cerr').textContent = 'Please enter your name so we know who the order is from.';
        $('c_name').setAttribute('aria-invalid', 'true'); $('c_name').focus(); return;
      }
      var url = waLink(R.orderText(JK, bag, { name: name, city: clean($('c_city').value, 60), addr: clean($('c_addr').value, 200), note: clean($('c_note').value, 140) }));
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* cross-origin */ } } else { window.location.href = url; }
      showSent(url);
    });
  }
  $('checkout').addEventListener('click', showCheckout);

  function showSent(url) {
    $('mBody').innerHTML =
      '<div class="ok"><div class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h2 id="mTitle">Your order is ready in WhatsApp</h2>' +
      '<p class="lede" style="margin:10px auto 0">Press send in WhatsApp to place it. We will reply to confirm.</p>' +
      '<p class="ref">WhatsApp did not open? <a href="' + R.esc(url) + '" target="_blank" rel="noopener">Open it here</a></p>' +
      '<div class="ok-actions"><button class="btn btn-ghost" id="keepBtn" type="button">Keep my bag</button><button class="btn btn-primary" id="clearBtn" type="button">Start a new order</button></div></div>';
    $('keepBtn').addEventListener('click', function () { closeDialog(); });
    $('clearBtn').addEventListener('click', function () { bag = {}; saveBag(); renderAll(); closeDialog(); });
    $('keepBtn').focus();
  }

  /* ------------------------------------------------------------------
     Mobile menu
  ------------------------------------------------------------------ */
  var menuBtn = $('menuBtn'), mnav = $('mnav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open)); mnav.hidden = !open;
    document.documentElement.classList.toggle('menu-open', open);
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden && !active) { setMenu(false); menuBtn.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 980 && !mnav.hidden) setMenu(false); });

  /* ------------------------------------------------------------------
     Motion: hero depth, scroll reveal. Skipped for reduced motion.
  ------------------------------------------------------------------ */
  if (!reduceMotion) {
    var stage = $('stage'), pouch = $('pouch');
    if (window.matchMedia('(hover:hover)').matches) {
      stage.addEventListener('mousemove', function (e) {
        var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        pouch.style.transform = 'rotateY(' + (x * 14).toFixed(2) + 'deg) rotateX(' + (-y * 10).toFixed(2) + 'deg)';
        stage.style.setProperty('--mx', (x * 24).toFixed(1) + 'px'); stage.style.setProperty('--my', (y * 18).toFixed(1) + 'px');
      });
      stage.addEventListener('mouseleave', function () { pouch.style.transform = ''; stage.style.setProperty('--mx', '0px'); stage.style.setProperty('--my', '0px'); });
    }
    var hero = document.querySelector('.hero'), ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, 900);
        hero.style.setProperty('--sy', (y / 900).toFixed(3)); ticking = false;
      });
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      var pending = $$('.rv');
      document.documentElement.classList.add('reveal');
      pending.forEach(function (el) { io.observe(el); });
    }
  }

  loadBag(); renderAll();
})();
