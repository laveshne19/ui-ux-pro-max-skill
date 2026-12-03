/*
  Shop Kart storefront behaviour. Everything is stored in the browser
  (localStorage), so this preview works without a server. When the store goes
  live, cart, checkout and accounts connect to WooCommerce instead.
*/
(function () {
  'use strict';

  var SK = window.SK, R = window.SKR;
  if (!SK || !R) return;
  var body = document.body, BASE = body.dataset.base || '', PAGE = body.dataset.page || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = R.esc, money = R.money, icon = R.icon;
  var byId = {}; SK.catalog.forEach(function (p) { byId[p.id] = p; });
  var catName = {}; SK.cats.forEach(function (c) { catName[c.slug] = c.name; });
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ storage */
  var mem = {};
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return key in mem ? mem[key] : fallback; }
  }
  function save(key, val) { mem[key] = val; try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage blocked */ } }
  var cart = load('sk_cart', []).filter(function (l) { return byId[l.id] && l.q > 0; });
  var wish = load('sk_wish', []).filter(function (id) { return byId[id]; });

  function cartCount() { return cart.reduce(function (a, l) { return a + l.q; }, 0); }
  function cartTotal() { return cart.reduce(function (a, l) { return a + l.q * byId[l.id].price; }, 0); }
  function saveCart() { save('sk_cart', cart); renderCounts(); renderCart(); if (PAGE === 'cart') renderCartPage(); }
  function addToCart(id, q) {
    id = Number(id); q = q || 1;
    var l = cart.filter(function (x) { return x.id === id; })[0];
    if (l) l.q = Math.min(l.q + q, 20); else cart.push({ id: id, q: Math.min(q, 20) });
    saveCart();
    var cb = $('[data-open="cart"]'); if (cb && !reduceMotion) { cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
  }
  function setQty(id, q) {
    id = Number(id); cart = cart.filter(function (l) { return l.id !== id || q > 0; });
    cart.forEach(function (l) { if (l.id === id) l.q = Math.min(q, 20); });
    saveCart();
  }
  function renderCounts() {
    var n = cartCount();
    $$('[data-count="cart"]').forEach(function (e) { e.textContent = n || ''; e.dataset.n = n; var btn = e.closest('button'); if (btn) btn.setAttribute('aria-label', n ? 'Open cart, ' + n + (n === 1 ? ' item' : ' items') : 'Open cart'); });
    $$('[data-count="wish"]').forEach(function (e) { e.textContent = wish.length || ''; e.dataset.n = wish.length; var a = e.closest('a'); if (a) a.setAttribute('aria-label', wish.length ? 'Wishlist, ' + wish.length + ' saved' : 'Wishlist'); });
  }

  /* ------------------------------------------------------------------ toast */
  var toastTimer;
  function toast(msg, linkHtml) {
    var t = $('#toast'); if (!t) return;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (linkHtml || '');
    t.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ------------------------------------------------------------------ dialogs */
  var active = null, opener = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  function openDialog(el, from, focusEl) {
    if (!el) return;
    var keep = active ? opener : (from || document.activeElement);
    if (active) closeDialog(true);
    active = el; opener = keep;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('open');
    $('#page').setAttribute('inert', ''); body.style.overflow = 'hidden';
    var f = focusEl || el.querySelector('input') || el.querySelector(FOCUSABLE) || el;
    setTimeout(function () { f.focus(); }, 30);
  }
  function closeDialog(silent) {
    if (!active) return;
    active.classList.remove('open'); active.setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('open');
    $('#page').removeAttribute('inert'); body.style.overflow = '';
    var back = opener; active = null; opener = null;
    if (!silent) { var ok = back && document.contains(back) && back.getClientRects().length; (ok ? back : $('[data-open="cart"]')).focus(); }
  }
  document.addEventListener('keydown', function (e) {
    if (active) {
      if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
      if (e.key === 'Tab') {
        var f = $$(FOCUSABLE, active).filter(function (x) { return x.getClientRects().length; });
        if (!f.length) { e.preventDefault(); return; }
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
      return;
    }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); openDialog($('#search'), null, $('#q')); }
    if (e.key === 'Escape') { var mb = $('#megaBtn'); if (mb && mb.getAttribute('aria-expanded') === 'true') { setMega(false); mb.focus(); } }
  });
  $('#scrim').addEventListener('click', function () { closeDialog(); });
  $('#qv').addEventListener('click', function (e) { if (e.target === $('#qv')) closeDialog(); });

  /* ------------------------------------------------------------------ mega menu */
  var megaBtn = $('#megaBtn'), mega = $('#mega');
  function setMega(open) { if (!megaBtn) return; megaBtn.setAttribute('aria-expanded', String(open)); mega.hidden = !open; }
  if (megaBtn) {
    megaBtn.addEventListener('click', function () { setMega(megaBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#mega') && !e.target.closest('#megaBtn')) setMega(false); });
  }

  /* ------------------------------------------------------------------ global click handling */
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-open]'))) {
      var k = t.dataset.open;
      if (k === 'cart') { renderCart(); openDialog($('#cart'), t); }
      else if (k === 'search') { openDialog($('#search'), t, $('#q')); renderSearch(''); }
      else if (k === 'menu') openDialog($('#menu'), t);
      return;
    }
    if (e.target.closest('[data-close]')) { closeDialog(); return; }
    if ((t = e.target.closest('[data-add]'))) {
      var id = Number(t.dataset.add), q = 1, qEl = $('#qty');
      if (t.id === 'addBtn' && qEl) q = Number(qEl.textContent) || 1;
      addToCart(id, q);
      t.classList.add('added'); setTimeout(function () { t.classList.remove('added'); }, 900);
      toast(byId[id].name + ' added to cart', '<a href="' + BASE + 'cart.html">View cart</a>');
      return;
    }
    if ((t = e.target.closest('[data-buy]'))) {
      var qe = $('#qty'); addToCart(Number(t.dataset.buy), qe ? Number(qe.textContent) || 1 : 1);
      window.location.href = BASE + 'checkout.html'; return;
    }
    if ((t = e.target.closest('[data-wish]'))) { toggleWish(Number(t.dataset.wish)); return; }
    if ((t = e.target.closest('[data-qv]'))) { quickView(Number(t.dataset.qv), t); return; }
    if ((t = e.target.closest('[data-line-q]'))) {
      var parts = t.dataset.lineQ.split(':'); var line = cart.filter(function (l) { return l.id === Number(parts[0]); })[0];
      if (line) { setQty(line.id, line.q + Number(parts[1])); focusLine(line.id, parts[1]); }
      return;
    }
    if ((t = e.target.closest('[data-remove]'))) { var rid = Number(t.dataset.remove); setQty(rid, 0); toast('Removed from cart'); return; }
  });

  function focusLine(id, dir) {
    var root = $('#cart').classList.contains('open') ? $('#cart') : document;
    var btn = $('[data-line-q="' + id + ':' + (Number(dir) > 0 ? '1' : '-1') + '"]', root) || $('[data-line-q="' + id + ':1"]', root);
    if (btn) btn.focus();
  }

  /* ------------------------------------------------------------------ wishlist */
  function toggleWish(id) {
    var i = wish.indexOf(id);
    if (i > -1) { wish.splice(i, 1); toast('Removed from wishlist'); } else { wish.push(id); toast('Saved to wishlist', '<a href="' + BASE + 'wishlist.html">View</a>'); }
    save('sk_wish', wish); renderCounts(); syncWish(); if (PAGE === 'wishlist') renderWishPage();
  }
  function syncWish(root) {
    $$('[data-wish]', root).forEach(function (b) {
      var on = wish.indexOf(Number(b.dataset.wish)) > -1;
      b.setAttribute('aria-pressed', String(on));
      var p = byId[Number(b.dataset.wish)];
      if (p) b.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + p.name + (on ? ' from wishlist' : ' to wishlist'));
    });
  }

  /* ------------------------------------------------------------------ mini cart */
  function lineThumb(p) { var i = p.img[0]; return '<span class="thumb"><img src="' + BASE + 'images/products/' + i.f + '" alt="" width="' + i.w + '" height="' + i.h + '" loading="lazy"' + (i.opaque ? ' class="opaque"' : '') + '></span>'; }
  function stepper(l) {
    var p = byId[l.id];
    return '<div class="qty" role="group" aria-label="Quantity of ' + esc(p.name) + '"><button type="button" data-line-q="' + l.id + ':-1" aria-label="Decrease quantity of ' + esc(p.name) + '">' + icon('minus') + '</button><span aria-live="polite">' + l.q + '</span><button type="button" data-line-q="' + l.id + ':1" aria-label="Increase quantity of ' + esc(p.name) + '">' + icon('plus') + '</button></div>';
  }
  function renderCart() {
    var b = $('#cartBody'), f = $('#cartFoot'); if (!b) return;
    if (!cart.length) {
      b.innerHTML = '<div class="empty">' + icon('bag') + '<h3>Your cart is empty</h3><p>Find something good and add it here.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Start shopping</a></div>'; f.hidden = true; return;
    }
    f.hidden = false;
    b.innerHTML = cart.map(function (l) {
      var p = byId[l.id];
      return '<div class="mini">' + lineThumb(p) + '<div><h3><a href="' + BASE + 'product/' + p.slug + '.html">' + esc(p.name) + '</a></h3><small>' + esc(p.brand) + ' &middot; ' + money(p.price) + '</small><div style="margin-top:8px">' + stepper(l) + '</div></div>' +
        '<div class="mini-actions"><strong>' + money(p.price * l.q) + '</strong><button class="rm" type="button" data-remove="' + l.id + '" aria-label="Remove ' + esc(p.name) + '">Remove</button></div></div>';
    }).join('');
    f.innerHTML = '<div class="row-between" style="margin-bottom:14px"><span>Subtotal</span><span class="total">' + money(cartTotal()) + '</span></div>' +
      '<a class="btn btn-ink btn-block" href="' + BASE + 'checkout.html">Checkout ' + icon('arrow') + '</a><a class="btn btn-line btn-block" style="margin-top:10px" href="' + BASE + 'cart.html">View cart</a>';
  }

  /* ------------------------------------------------------------------ search */
  function slugHash(s) { return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function searchProducts(q) {
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    var out = [];
    SK.catalog.forEach(function (p) {
      var name = p.name.toLowerCase(), hay = (name + ' ' + p.brand.toLowerCase() + ' ' + (catName[p.cat] || '').toLowerCase() + ' ' + p.kw.toLowerCase() + ' ' + p.tag.toLowerCase());
      var score = 0, ok = true;
      toks.forEach(function (t) {
        if (name.indexOf(t) === 0) score += 6; else if (name.indexOf(t) > -1) score += 4; else if (p.brand.toLowerCase().indexOf(t) > -1) score += 3; else if (hay.indexOf(t) > -1) score += 1; else ok = false;
      });
      if (ok) out.push({ p: p, s: score });
    });
    out.sort(function (a, b) { return b.s - a.s || a.p.price - b.p.price; });
    return out.map(function (x) { return x.p; });
  }
  var qIn = $('#q'), qRes = $('#qres'), qSel = -1, qList = [];
  function renderSearch(q) {
    q = q.trim(); qSel = -1;
    if (!q) {
      qList = []; qIn.setAttribute('aria-expanded', 'false');
      qRes.innerHTML = '<p class="srch-hint">Popular searches</p><div class="srch-chips">' + ['earbuds', 'smartwatch', 'power bank', 'headphones', 'neckband', 'charger', 'noise', 'boat'].map(function (s) { return '<button type="button" data-suggest="' + s + '">' + s + '</button>'; }).join('') + '</div>';
      return;
    }
    var res = searchProducts(q); qList = res.slice(0, 7); qIn.setAttribute('aria-expanded', 'true');
    if (!res.length) { qRes.innerHTML = '<p class="srch-hint">No products match &ldquo;' + esc(q) + '&rdquo;. Try another word, like &ldquo;buds&rdquo; or &ldquo;watch&rdquo;.</p>'; return; }
    qRes.innerHTML = qList.map(function (p, i) {
      return '<a class="sr-item" role="option" id="sr' + i + '" aria-selected="false" href="' + BASE + 'product/' + p.slug + '.html"><span class="thumb"><img src="' + BASE + 'images/products/' + p.img[0].f + '" alt="" width="' + p.img[0].w + '" height="' + p.img[0].h + '"' + (p.img[0].opaque ? ' class="opaque"' : '') + '></span><span><strong>' + esc(p.name) + '</strong><small>' + esc(p.brand) + ' &middot; ' + esc(catName[p.cat] || '') + '</small></span><span class="price">' + money(p.price) + '</span></a>';
    }).join('') + '<a class="sr-more" href="' + BASE + 'shop.html#s-' + slugHash(q) + '"><span>See all ' + res.length + ' result' + (res.length > 1 ? 's' : '') + '</span>' + icon('arrow') + '</a>';
  }
  function moveSel(d) {
    var items = $$('.sr-item', qRes); if (!items.length) return;
    qSel = (qSel + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === qSel)); });
    items[qSel].scrollIntoView({ block: 'nearest' }); qIn.setAttribute('aria-activedescendant', items[qSel].id);
  }
  qIn.addEventListener('input', function () { renderSearch(qIn.value); });
  qIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var items = $$('.sr-item', qRes);
      if (qSel > -1 && items[qSel]) window.location.href = items[qSel].href;
      else if (qIn.value.trim()) window.location.href = BASE + 'shop.html#s-' + slugHash(qIn.value);
    }
  });
  qRes.addEventListener('click', function (e) {
    var s = e.target.closest('[data-suggest]'); if (s) { qIn.value = s.dataset.suggest; renderSearch(qIn.value); qIn.focus(); }
  });

  /* ------------------------------------------------------------------ quick view */
  function quickView(id, from) {
    var p = byId[id]; if (!p) return;
    var i = p.img[0];
    $('#qvBody').innerHTML = '<div class="qv"><div class="panel' + (i.dark ? ' is-dark' : '') + '"><img class="pimg' + (i.opaque ? ' opaque' : '') + '" src="' + BASE + 'images/products/' + i.f + '" width="' + i.w + '" height="' + i.h + '" alt="' + esc(p.name) + '"></div>' +
      '<div class="qv-info"><p class="pc-brand">' + esc(p.brand) + ' &middot; ' + esc(catName[p.cat] || '') + '</p><h2>' + esc(p.name) + '</h2><div class="price" style="font-size:1.8rem">' + money(p.price) + '</div>' +
      (p.chips.length ? '<ul class="pc-chips">' + p.chips.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
      '<span class="stock' + (p.inStock ? '' : ' out') + '">' + (p.inStock ? 'In stock' : 'Out of stock') + '</span>' +
      '<div class="buy"><button class="btn btn-ink" type="button" data-add="' + p.id + '"' + (p.inStock ? '' : ' disabled') + '>' + icon('bag') + 'Add to cart</button><button class="icon-btn" style="box-shadow:inset 0 0 0 2px var(--ink)" type="button" data-wish="' + p.id + '" aria-pressed="false" aria-label="Save to wishlist">' + icon('heart') + '</button></div>' +
      '<a class="link-arrow" style="align-self:flex-start" href="' + BASE + 'product/' + p.slug + '.html">Full details ' + icon('arrow') + '</a></div></div>';
    syncWish($('#qvBody')); openDialog($('#qv'), from, $('#qvBody .btn'));
  }

  /* ------------------------------------------------------------------ forms (newsletter, notify, contact) */
  function validEmail(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var input = $('input[type="email"]', f), note = f.parentNode.querySelector('[data-note]');
    if (!validEmail(input.value.trim())) { if (note) note.textContent = 'Please enter a valid email address.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    input.removeAttribute('aria-invalid');
    var list = load('sk_emails', []); list.push({ type: f.dataset.form, email: input.value.trim(), at: Date.now() }); save('sk_emails', list);
    f.innerHTML = '<p class="form-ok">' + icon('check') + (f.dataset.form === 'notify' ? 'Thanks, we will let you know.' : 'You are subscribed. Welcome aboard.') + '</p>';
    if (note) note.textContent = '';
  });
  var contact = $('#contactForm');
  if (contact) {
    contact.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('.fld', contact).forEach(function (fld) {
        var inp = $('input,textarea', fld), err = $('[data-err]', fld); if (!inp || !inp.required) return;
        var bad = !inp.value.trim() || (inp.type === 'email' && !validEmail(inp.value.trim()));
        inp.setAttribute('aria-invalid', String(bad)); if (err) err.textContent = bad ? (inp.type === 'email' ? 'Enter a valid email address.' : 'This field is required.') : '';
        if (bad && ok) { inp.focus(); ok = false; }
      });
      if (!ok) return;
      var msgs = load('sk_messages', []); msgs.push({ name: $('#c-name').value, email: $('#c-email').value, topic: $('#c-topic').value, msg: $('#c-msg').value, at: Date.now() }); save('sk_messages', msgs);
      contact.parentNode.innerHTML = '<h2>Message sent</h2><p class="lede">Thanks. Your message is saved in this preview. When the store is live it goes straight to the Shop Kart team.</p><a class="btn btn-ink" style="margin-top:18px" href="' + BASE + 'shop.html">Keep shopping</a>';
    });
  }

  /* ------------------------------------------------------------------ home tabs */
  var tabList = $('.tabs[role="tablist"]');
  if (tabList) {
    var tabs = $$('.tab', tabList);
    var select = function (k, focus) {
      tabs.forEach(function (t) { var on = t.dataset.tab === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); var panel = $('#panel-' + t.dataset.tab); if (panel) panel.hidden = !on; });
      syncWish($('#trend'));
    };
    tabList.addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (t) select(t.dataset.tab); });
    tabList.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var map = { ArrowRight: 1, ArrowLeft: -1 };
      if (map[e.key]) { e.preventDefault(); select(tabs[(i + map[e.key] + tabs.length) % tabs.length].dataset.tab, true); }
    });
  }

  /* ------------------------------------------------------------------ listing: shop and category pages */
  var shop = $('.shop');
  if (shop) {
    var scope = shop.dataset.scope || '';
    var view = { cat: scope, brands: [], min: '', max: '', q: '', sort: 'featured', shown: 24 };
    var gridEl = $('#grid'), moreBtn = $('#more'), filtersEl = $('#filters');
    var order = {}; SK.catalog.forEach(function (p, i) { order[p.id] = i; });

    var parseHash = function () {
      var h = decodeURIComponent(location.hash.replace(/^#/, '')); if (!h) return;
      var m;
      if (!scope && (m = h.match(/(?:^|-)c-([a-z0-9-]+?)(?=-b-|-p-|-s-|$)/))) view.cat = m[1];
      if ((m = h.match(/(?:^|-)b-([a-z0-9]+)(?=-p-|-s-|-c-|$)/))) view.brands = [m[1]];
      if ((m = h.match(/(?:^|-)p-(\d+)-(\d+|up)(?=-s-|-b-|-c-|$)/))) { view.min = m[1] === '0' ? '' : m[1]; view.max = m[2] === 'up' ? '' : m[2]; }
      if ((m = h.match(/(?:^|-)s-([a-z0-9-]+)$/))) view.q = m[1].replace(/-/g, ' ');
    };
    var writeHash = function () {
      var parts = [];
      if (!scope && view.cat) parts.push('c-' + view.cat);
      if (view.brands.length === 1) parts.push('b-' + view.brands[0]);
      if (view.min || view.max) parts.push('p-' + (view.min || '0') + '-' + (view.max || 'up'));
      if (view.q) parts.push('s-' + slugHash(view.q));
      try { history.replaceState(null, '', parts.length ? '#' + parts.join('-') : location.pathname + location.search); } catch (e) { /* ignore */ }
    };
    var results = function () {
      var min = Number(view.min) || 0, max = Number(view.max) || Infinity;
      var list = SK.catalog.filter(function (p) {
        if (view.cat && p.cat !== view.cat) return false;
        if (view.brands.length && view.brands.indexOf(p.brand.toLowerCase().replace(/[^a-z0-9]+/g, '')) < 0 && view.brands.indexOf(slugHash(p.brand)) < 0) return false;
        return p.price >= min && p.price <= max;
      });
      if (view.q) { var found = {}; searchProducts(view.q).forEach(function (p, i) { found[p.id] = i; }); list = list.filter(function (p) { return p.id in found; }); if (view.sort === 'featured') list.sort(function (a, b) { return found[a.id] - found[b.id]; }); }
      if (view.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
      else if (view.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
      else if (view.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
      else if (!view.q) list.sort(function (a, b) { return order[a.id] - order[b.id]; });
      return list;
    };
    var chipsFor = function () {
      var out = [];
      if (!scope && view.cat) out.push(['cat', catName[view.cat] || view.cat]);
      view.brands.forEach(function (b) { var br = SK.brands.filter(function (x) { return x.slug === b; })[0]; out.push(['brand:' + b, br ? br.name : b]); });
      if (view.min || view.max) out.push(['price', (view.min ? money(view.min) : 'Any') + ' to ' + (view.max ? money(view.max) : 'any')]);
      if (view.q) out.push(['q', '“' + view.q + '”']);
      return out;
    };
    var render = function () {
      var list = results(), slice = list.slice(0, view.shown);
      gridEl.innerHTML = slice.length ? R.grid(slice, BASE, 4) : '<li class="empty" style="grid-column:1/-1">' + icon('search') + '<h3>No products match</h3><p>Try removing a filter or searching for something else.</p><button class="btn btn-ink" type="button" data-reset>Clear all filters</button></li>';
      $('#count').textContent = list.length + (list.length === 1 ? ' product' : ' products');
      moreBtn.hidden = list.length <= view.shown; moreBtn.textContent = 'Show more (' + (list.length - view.shown) + ' left)';
      $('#active').innerHTML = chipsFor().map(function (c) { return '<button class="af" type="button" data-rm="' + c[0] + '">' + esc(c[1]) + icon('close') + '<span class="sr"> remove filter</span></button>'; }).join('');
      syncWish(gridEl); writeHash();
    };
    var syncControls = function () {
      $$('input[name="cat"]', filtersEl).forEach(function (i) { i.checked = i.value === view.cat; });
      $$('input[name="brand"]', filtersEl).forEach(function (i) { i.checked = view.brands.indexOf(i.value) > -1; });
      $('#pmin').value = view.min; $('#pmax').value = view.max; $('#sort').value = view.sort;
    };
    filtersEl.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'cat') {
        if (scope) { window.location.href = t.value ? BASE + 'category/' + t.value + '.html' : BASE + 'shop.html'; return; }
        view.cat = t.value;
      }
      if (t.name === 'brand') view.brands = $$('input[name="brand"]:checked', filtersEl).map(function (i) { return i.value; });
      if (t.id === 'pmin') view.min = t.value; if (t.id === 'pmax') view.max = t.value;
      view.shown = 24; render();
    });
    $('#sort').addEventListener('change', function (e) { view.sort = e.target.value; view.shown = 24; render(); });
    moreBtn.addEventListener('click', function () { view.shown += 24; render(); });
    document.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-reset]'))) { view.cat = scope; view.brands = []; view.min = view.max = view.q = ''; view.shown = 24; syncControls(); render(); }
      else if ((t = e.target.closest('[data-rm]'))) {
        var k = t.dataset.rm;
        if (k === 'cat') view.cat = ''; else if (k === 'price') view.min = view.max = ''; else if (k === 'q') view.q = ''; else if (k.indexOf('brand:') === 0) view.brands = view.brands.filter(function (b) { return b !== k.slice(6); });
        syncControls(); render();
      }
      else if (e.target.closest('[data-open-filters]')) { filtersEl.classList.add('open'); body.style.overflow = 'hidden'; }
      else if (e.target.closest('[data-close-filters]')) { filtersEl.classList.remove('open'); body.style.overflow = ''; }
    });
    window.addEventListener('hashchange', function () { view.brands = []; view.min = view.max = view.q = ''; if (!scope) view.cat = ''; parseHash(); view.shown = 24; syncControls(); render(); });
    parseHash(); syncControls(); render();
  }

  /* ------------------------------------------------------------------ product page */
  var pdp = $('.pdp');
  if (pdp) {
    var pid = Number(pdp.dataset.id), prod = byId[pid];
    var qtyEl = $('#qty');
    pdp.addEventListener('click', function (e) {
      var q = e.target.closest('[data-q]');
      if (q) { qtyEl.textContent = String(Math.max(1, Math.min(20, (Number(qtyEl.textContent) || 1) + Number(q.dataset.q)))); }
      var g = e.target.closest('[data-gal]');
      if (g && prod) {
        var im = prod.img[Number(g.dataset.gal)], main = $('#galImg');
        main.src = BASE + 'images/products/' + im.f; main.width = im.w; main.height = im.h; main.classList.toggle('opaque', !!im.opaque);
        $$('[data-gal]', pdp).forEach(function (b) { b.setAttribute('aria-current', String(b === g)); });
      }
    });
    var recent = load('sk_recent', []).filter(function (id) { return byId[id]; });
    var others = recent.filter(function (id) { return id !== pid; }).slice(0, 4);
    if (others.length) { $('#recent').hidden = false; $('#recentGrid').innerHTML = R.grid(others.map(function (id) { return byId[id]; }), BASE); }
    save('sk_recent', [pid].concat(recent.filter(function (id) { return id !== pid; })).slice(0, 8));
  }

  /* ------------------------------------------------------------------ cart page */
  function renderCartPage() {
    var root = $('#cartPage'); if (!root) return;
    if (!cart.length) {
      var sug = SK.catalog.slice(0, 4);
      root.innerHTML = '<div style="grid-column:1/-1"><div class="empty">' + icon('bag') + '<h3>Your cart is empty</h3><p>Find something good and add it here.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Start shopping</a></div><div class="suggest"><div class="sh"><div><p class="eyebrow">Popular</p><h2>Start with these</h2></div></div><ul class="pgrid">' + R.grid(sug, BASE) + '</ul></div></div>';
      syncWish(root); return;
    }
    root.innerHTML = '<div>' + cart.map(function (l) {
      var p = byId[l.id];
      return '<div class="cline">' + lineThumb(p) + '<div><p class="pc-brand">' + esc(p.brand) + '</p><h2><a href="' + BASE + 'product/' + p.slug + '.html">' + esc(p.name) + '</a></h2><small>' + money(p.price) + ' each</small></div>' +
        '<div class="cline-r"><strong class="price">' + money(p.price * l.q) + '</strong>' + stepper(l) + '<button class="rm" type="button" data-remove="' + l.id + '" aria-label="Remove ' + esc(p.name) + '">Remove</button></div></div>';
    }).join('') + '</div>' +
      '<aside class="sum" aria-label="Order summary"><h2>Order summary</h2><div class="row-between"><span>Items (' + cartCount() + ')</span><span>' + money(cartTotal()) + '</span></div><div class="row-between"><span>Delivery</span><span>Shown at checkout</span></div><div class="row-between t"><strong>Total</strong><span class="total">' + money(cartTotal()) + '</span></div>' +
      '<a class="btn btn-ink btn-block" href="' + BASE + 'checkout.html">Proceed to checkout ' + icon('arrow') + '</a><p class="note">Pay by card, PayPal or bank transfer, or choose cash on delivery at checkout.</p></aside>';
  }
  if (PAGE === 'cart') renderCartPage();

  /* ------------------------------------------------------------------ checkout */
  var STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
  function fld(id, label, attrs, full) { return '<div class="fld' + (full ? ' full' : '') + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" name="' + id + '" ' + attrs + '><span class="err" data-err></span></div>'; }
  function renderCheckout() {
    var root = $('#checkoutPage'); if (!root) return;
    if (!cart.length) { root.innerHTML = '<div class="empty">' + icon('bag') + '<h3>Your cart is empty</h3><p>Add something before you check out.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Start shopping</a></div>'; return; }
    var u = load('sk_user', null) || {};
    var pays = [['cod', 'Cash on delivery', 'Pay when your order arrives.', 'cash'], ['card', 'Visa or Mastercard', 'Pay securely by card.', 'card'], ['paypal', 'PayPal', 'Pay with your PayPal account.', 'card'], ['bank', 'Bank transfer', 'We confirm your order once the payment reaches us.', 'box']];
    root.innerHTML = '<p class="demo-note">' + icon('shield') + '<span>Design preview. No real payment is taken and nothing is shipped.</span></p><div class="co"><form id="coForm" novalidate>' +
      '<fieldset><legend>Contact</legend><div class="fgrid2">' + fld('email', 'Email', 'type="email" autocomplete="email" required value="' + esc(u.email || '') + '"') + fld('phone', 'Mobile number', 'type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" required value="' + esc(u.phone || '') + '"') + '</div></fieldset>' +
      '<fieldset><legend>Delivery address</legend><div class="fgrid2">' + fld('name', 'Full name', 'autocomplete="name" required value="' + esc(u.name || '') + '"', true) + fld('address', 'Address', 'autocomplete="street-address" required value="' + esc(u.address || '') + '"', true) + fld('city', 'City', 'autocomplete="address-level2" required value="' + esc(u.city || '') + '"') +
      '<div class="fld"><label for="state">State</label><select id="state" name="state" autocomplete="address-level1" required><option value="">Select state</option>' + STATES.map(function (s) { return '<option' + (u.state === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><span class="err" data-err></span></div>' +
      fld('pin', 'Pincode', 'inputmode="numeric" maxlength="6" autocomplete="postal-code" required value="' + esc(u.pin || '') + '"') + '</div></fieldset>' +
      '<fieldset><legend>Payment</legend><div class="payopts" role="radiogroup" aria-label="Payment method">' + pays.map(function (p, i) { return '<label class="payopt"><input type="radio" name="pay" value="' + p[0] + '"' + (i === 0 ? ' checked' : '') + '><span><strong>' + p[1] + '</strong><small>' + p[2] + '</small></span>' + icon(p[3]) + '</label>'; }).join('') + '</div></fieldset>' +
      '<button class="btn btn-ink btn-block" type="submit" style="min-height:56px">Place order &middot; ' + money(cartTotal()) + '</button></form>' +
      '<aside class="sum" aria-label="Order summary"><h2>Your order</h2>' + cart.map(function (l) { var p = byId[l.id]; return '<div class="mini" style="grid-template-columns:60px 1fr auto">' + lineThumb(p).replace('class="thumb"', 'class="thumb" style="width:60px;height:60px"') + '<div><h3>' + esc(p.name) + '</h3><small>Qty ' + l.q + '</small></div><strong>' + money(p.price * l.q) + '</strong></div>'; }).join('') +
      '<div class="row-between t"><strong>Total</strong><span class="total">' + money(cartTotal()) + '</span></div><p class="note">Delivery charges, if any, are confirmed before you pay.</p></aside></div>';
    $('#coForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, ok = true, data = {};
      var rules = { email: function (v) { return validEmail(v) ? '' : 'Enter a valid email address.'; }, phone: function (v) { return /^[6-9]\d{9}$/.test(v) ? '' : 'Enter a 10 digit mobile number.'; }, name: function (v) { return v.length > 1 ? '' : 'Enter your full name.'; }, address: function (v) { return v.length > 7 ? '' : 'Enter your full address.'; }, city: function (v) { return v.length > 1 ? '' : 'Enter your city.'; }, state: function (v) { return v ? '' : 'Choose your state.'; }, pin: function (v) { return /^\d{6}$/.test(v) ? '' : 'Enter a 6 digit pincode.'; } };
      Object.keys(rules).forEach(function (k) {
        var el = f.elements[k], v = el.value.trim(), msg = rules[k](v); data[k] = v;
        el.setAttribute('aria-invalid', String(!!msg)); $('[data-err]', el.parentNode).textContent = msg;
        if (msg && ok) { el.focus(); ok = false; }
      });
      if (!ok) return;
      var order = { id: 'SK' + Date.now().toString(36).toUpperCase(), date: Date.now(), status: 'Processing', pay: f.elements.pay.value, customer: data, items: cart.map(function (l) { return { id: l.id, q: l.q, price: byId[l.id].price }; }), total: cartTotal() };
      var orders = load('sk_orders', []); orders.unshift(order); save('sk_orders', orders); save('sk_last_order', order);
      cart = []; save('sk_cart', cart);
      window.location.href = BASE + 'order-confirmation.html';
    });
  }
  var PAYNAME = { cod: 'Cash on delivery', card: 'Visa or Mastercard', paypal: 'PayPal', bank: 'Bank transfer' };
  function renderConfirm() {
    var root = $('#confirmPage'); if (!root) return;
    var o = load('sk_last_order', null);
    if (!o) { root.innerHTML = '<div class="empty">' + icon('box') + '<h3>No recent order</h3><p>Place an order and it appears here.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Start shopping</a></div>'; return; }
    var next = { cod: 'Keep the amount ready. You pay when the order arrives.', bank: 'We will email the transfer details and confirm once the payment reaches us.', card: 'In this preview no card was charged.', paypal: 'In this preview no PayPal payment was made.' }[o.pay];
    root.innerHTML = '<div class="ok-hero"><div class="ok-tick">' + icon('check') + '</div><p class="eyebrow">Thank you, ' + esc(o.customer.name.split(' ')[0]) + '</p><h1 id="h1">Order confirmed</h1><p class="lede">Your order number is <strong>' + o.id + '</strong>. ' + next + '</p><div class="cta-row"><a class="btn btn-ink" href="' + BASE + 'track-order.html">Track your order</a><a class="btn btn-line" href="' + BASE + 'shop.html">Keep shopping</a></div></div>' +
      '<div class="contact-grid" style="padding-bottom:20px"><div class="ocard"><h2>Items</h2>' + o.items.map(function (it) { var p = byId[it.id]; return '<div class="mini">' + lineThumb(p) + '<div><h3>' + esc(p.name) + '</h3><small>Qty ' + it.q + '</small></div><strong>' + money(it.price * it.q) + '</strong></div>'; }).join('') + '<div class="row-between t" style="padding-top:14px"><strong>Total</strong><span class="total">' + money(o.total) + '</span></div></div>' +
      '<div><div class="ocard"><h2>Delivery to</h2><p>' + esc(o.customer.name) + '<br>' + esc(o.customer.address) + '<br>' + esc(o.customer.city) + ', ' + esc(o.customer.state) + ' ' + esc(o.customer.pin) + '</p></div><div class="ocard"><h2>Payment</h2><p>' + PAYNAME[o.pay] + '</p></div></div></div>';
  }

  /* ------------------------------------------------------------------ wishlist page */
  function renderWishPage() {
    var root = $('#wishPage'); if (!root) return;
    if (!wish.length) { root.innerHTML = '<div class="empty">' + icon('heart') + '<h3>Nothing saved yet</h3><p>Tap the heart on any product to save it here.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Browse gadgets</a></div>'; return; }
    root.innerHTML = '<h2 class="sr">Saved products</h2><div class="tools"><p class="count">' + wish.length + ' saved</p><button class="btn btn-ink btn-sm" type="button" id="addAll">' + icon('bag') + 'Add all to cart</button></div><ul class="pgrid">' + R.grid(wish.map(function (id) { return byId[id]; }), BASE) + '</ul>';
    syncWish(root);
    $('#addAll').addEventListener('click', function () { wish.forEach(function (id) { addToCart(id, 1); }); toast('Added ' + wish.length + ' items to cart', '<a href="' + BASE + 'cart.html">View cart</a>'); });
  }

  /* ------------------------------------------------------------------ account */
  function renderAccount() {
    var root = $('#accountPage'); if (!root) return;
    var user = load('sk_user', null), tab = (location.hash || '').replace('#', '') || (user ? 'orders' : 'login');
    if (!user) {
      root.innerHTML = '<div class="auth"><div class="panel-card"><h2>Sign in</h2><form id="loginForm" novalidate><div class="fgrid2">' + fld('l-email', 'Email', 'type="email" autocomplete="email" required', true) + fld('l-pass', 'Password', 'type="password" autocomplete="current-password" required', true) + '</div><p class="form-note" style="color:var(--muted);margin:10px 0">Design preview: any email and password signs you in on this device.</p><button class="btn btn-ink btn-block" type="submit">Sign in</button></form></div>' +
        '<div class="panel-card"><h2>Create an account</h2><form id="regForm" novalidate><div class="fgrid2">' + fld('r-name', 'Full name', 'autocomplete="name" required', true) + fld('r-email', 'Email', 'type="email" autocomplete="email" required', true) + fld('r-pass', 'Password', 'type="password" autocomplete="new-password" minlength="6" required', true) + '</div><button class="btn btn-volt btn-block" type="submit" style="margin-top:14px">Create account</button></form></div></div>';
      var finish = function (u) { save('sk_user', u); location.hash = 'orders'; renderAccount(); };
      var check = function (form, ids) {
        var ok = true;
        ids.forEach(function (id) { var el = $('#' + id), bad = !el.value.trim() || (el.type === 'email' && !validEmail(el.value.trim())) || (el.type === 'password' && el.value.length < (id === 'r-pass' ? 6 : 1)); el.setAttribute('aria-invalid', String(bad)); $('[data-err]', el.parentNode).textContent = bad ? (el.type === 'email' ? 'Enter a valid email.' : el.type === 'password' ? 'Enter a password (6+ characters).' : 'Required.') : ''; if (bad && ok) { el.focus(); ok = false; } });
        return ok;
      };
      $('#loginForm').addEventListener('submit', function (e) { e.preventDefault(); if (check(e.target, ['l-email', 'l-pass'])) finish({ name: $('#l-email').value.split('@')[0], email: $('#l-email').value.trim() }); });
      $('#regForm').addEventListener('submit', function (e) { e.preventDefault(); if (check(e.target, ['r-name', 'r-email', 'r-pass'])) finish({ name: $('#r-name').value.trim(), email: $('#r-email').value.trim() }); });
      return;
    }
    var tabs = [['orders', 'My orders', 'box'], ['returns', 'My returns', 'undo'], ['information', 'My information', 'user'], ['email-preferences', 'Email preferences', 'mail']];
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'orders';
    var orders = load('sk_orders', []), returns = load('sk_returns', []), prefs = load('sk_prefs', { offers: true, updates: true, news: false });
    var panel = '';
    if (tab === 'orders') {
      panel = '<div class="panel-card"><h2>My orders</h2>' + (orders.length ? orders.map(function (o) { return '<div class="ocard"><div class="row-between"><strong>' + o.id + '</strong><span class="status">' + o.status + '</span></div><p style="color:var(--muted);margin:6px 0">' + new Date(o.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ' &middot; ' + o.items.length + ' item' + (o.items.length > 1 ? 's' : '') + ' &middot; ' + PAYNAME[o.pay] + '</p><div class="row-between"><strong>' + money(o.total) + '</strong><a class="link-arrow" href="' + BASE + 'track-order.html">Track ' + icon('arrow') + '</a></div></div>'; }).join('') : '<div class="empty">' + icon('box') + '<h3>No orders yet</h3><p>Your orders show up here.</p><a class="btn btn-ink" href="' + BASE + 'shop.html">Start shopping</a></div>') + '</div>';
    } else if (tab === 'returns') {
      var opts = orders.reduce(function (a, o) { return a.concat(o.items.map(function (it) { return '<option value="' + o.id + '|' + it.id + '">' + o.id + ' - ' + esc(byId[it.id].name) + '</option>'; })); }, []).join('');
      panel = '<div class="panel-card"><h2>My returns</h2>' + (orders.length ? '<form id="retForm" novalidate><div class="fgrid2"><div class="fld full"><label for="ret-item">Item to return</label><select id="ret-item">' + opts + '</select></div><div class="fld full"><label for="ret-why">Reason</label><select id="ret-why"><option>Changed my mind</option><option>Faulty product</option><option>Wrong item received</option><option>Damaged in transit</option></select></div></div><button class="btn btn-ink" type="submit" style="margin-top:14px">Request return</button></form>' : '<p class="lede">You need an order before you can request a return.</p>') +
        (returns.length ? '<h3 style="margin:28px 0 10px;font-size:1.2rem">Return requests</h3>' + returns.map(function (r) { return '<div class="toggle"><span>' + esc(r.name) + '<br><small style="color:var(--muted)">' + esc(r.why) + ' &middot; ' + r.order + '</small></span><span class="status">Requested</span></div>'; }).join('') : '') + '</div>';
    } else if (tab === 'information') {
      panel = '<div class="panel-card"><h2>My information</h2><form id="infoForm" novalidate><div class="fgrid2">' + fld('i-name', 'Full name', 'autocomplete="name" value="' + esc(user.name || '') + '"', true) + fld('i-email', 'Email', 'type="email" autocomplete="email" value="' + esc(user.email || '') + '"') + fld('i-phone', 'Mobile number', 'inputmode="numeric" maxlength="10" autocomplete="tel-national" value="' + esc(user.phone || '') + '"') + fld('i-address', 'Address', 'autocomplete="street-address" value="' + esc(user.address || '') + '"', true) + fld('i-city', 'City', 'autocomplete="address-level2" value="' + esc(user.city || '') + '"') + fld('i-pin', 'Pincode', 'inputmode="numeric" maxlength="6" autocomplete="postal-code" value="' + esc(user.pin || '') + '"') + '</div><p class="form-note" data-note style="color:var(--ok);margin:10px 0" role="status"></p><button class="btn btn-ink" type="submit">Save changes</button></form></div>';
    } else {
      var tg = function (k, l, d) { return '<label class="toggle"><span><strong>' + l + '</strong><br><small style="color:var(--muted)">' + d + '</small></span><input type="checkbox" data-pref="' + k + '"' + (prefs[k] ? ' checked' : '') + '></label>'; };
      panel = '<div class="panel-card"><h2>Email preferences</h2>' + tg('updates', 'Order updates', 'Confirmations and delivery news.') + tg('offers', 'Offers and deals', 'New drops and kickass deals.') + tg('news', 'Newsletter', 'Our occasional round-up.') + '<p class="form-note" data-note style="color:var(--ok);margin-top:10px" role="status"></p></div>';
    }
    root.innerHTML = '<div class="acct"><nav class="acct-nav" aria-label="Account">' + tabs.map(function (t) { return '<a href="#' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + icon(t[2]) + t[1] + '</a>'; }).join('') + '<button type="button" id="signOut">' + icon('close') + 'Sign out</button></nav><div>' + panel + '</div></div>';
    $('#signOut').addEventListener('click', function () { save('sk_user', null); mem.sk_user = null; try { localStorage.removeItem('sk_user'); } catch (e) { /* ignore */ } location.hash = 'login'; renderAccount(); toast('Signed out'); });
    var rf = $('#retForm'); if (rf) rf.addEventListener('submit', function (e) { e.preventDefault(); var v = $('#ret-item').value.split('|'); returns.unshift({ order: v[0], name: byId[Number(v[1])].name, why: $('#ret-why').value, at: Date.now() }); save('sk_returns', returns); renderAccount(); toast('Return requested'); });
    var inf = $('#infoForm'); if (inf) inf.addEventListener('submit', function (e) { e.preventDefault(); var u = { name: $('#i-name').value.trim(), email: $('#i-email').value.trim(), phone: $('#i-phone').value.trim(), address: $('#i-address').value.trim(), city: $('#i-city').value.trim(), pin: $('#i-pin').value.trim(), state: user.state }; save('sk_user', u); $('[data-note]', inf).textContent = 'Saved.'; });
    $$('[data-pref]').forEach(function (c) { c.addEventListener('change', function () { prefs[c.dataset.pref] = c.checked; save('sk_prefs', prefs); $('[data-note]').textContent = 'Preferences saved.'; }); });
  }
  if (PAGE === 'account') { renderAccount(); window.addEventListener('hashchange', renderAccount); }

  /* ------------------------------------------------------------------ track order */
  function renderTrack() {
    var root = $('#trackPage'); if (!root) return;
    root.innerHTML = '<div class="panel-card" style="max-width:640px"><form id="trackForm" novalidate><div class="fld"><label for="t-id">Order number</label><input id="t-id" name="id" placeholder="For example SK1A2B3C" autocomplete="off" required><span class="err" data-err></span></div><button class="btn btn-ink" style="margin-top:14px" type="submit">Track order</button></form><div id="trackOut" role="status" style="margin-top:22px"></div></div>';
    var last = load('sk_last_order', null); if (last) $('#t-id').value = last.id;
    $('#trackForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = $('#t-id').value.trim().toUpperCase(), out = $('#trackOut');
      var o = load('sk_orders', []).filter(function (x) { return x.id === id; })[0];
      if (!id) { $('[data-err]', e.target).textContent = 'Enter your order number.'; return; }
      $('[data-err]', e.target).textContent = '';
      if (!o) { out.innerHTML = '<p class="lede">We could not find order ' + esc(id) + ' on this device. Check the number, or <a href="' + BASE + 'contact.html"><u>contact us</u></a>.</p>'; return; }
      var steps = ['Order placed', 'Being packed', 'Shipped', 'Delivered'];
      out.innerHTML = '<h3 style="font-size:1.3rem;margin-bottom:10px">Order ' + o.id + '</h3><ol>' + steps.map(function (s, i) { return '<li class="toggle"><span>' + s + '</span>' + (i === 0 ? '<span class="status">Done</span>' : i === 1 ? '<span class="status">Next</span>' : '<span style="color:var(--faint)">Pending</span>') + '</li>'; }).join('') + '</ol><p class="form-note" style="color:var(--muted);margin-top:12px">Preview tracking. Live tracking connects to your courier when the store goes live.</p>';
    });
  }
  if (PAGE === 'track') renderTrack();

  /* ------------------------------------------------------------------ init */
  if (PAGE === 'checkout') renderCheckout();
  if (PAGE === 'confirmation') renderConfirm();
  if (PAGE === 'wishlist') renderWishPage();
  renderCounts(); renderCart(); syncWish();

  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    document.documentElement.classList.add('reveal');
    $$('.rv').forEach(function (el) { io.observe(el); });
  }
})();
