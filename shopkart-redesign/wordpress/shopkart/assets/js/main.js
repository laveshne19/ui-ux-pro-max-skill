/*
  Shop Kart theme behaviour.
  Cart, checkout and accounts are handled by WooCommerce. This file adds the
  interface: dialogs, search, quick view, wishlist, filters and small touches.
*/
(function ($) {
  'use strict';

  var W = window.SKW || {};
  var body = document.body;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var $1 = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var icon = function (path) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>'; };
  var ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    bag: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>', box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/><path d="M3 7l9 4 9-4M12 11v10"/>'
  };

  /* ------------------------------------------------------------ storage */
  var mem = {};
  function load(key, fb) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fb; } catch (e) { return key in mem ? mem[key] : fb; } }
  function save(key, val) { mem[key] = val; try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* blocked */ } }
  var wish = load('sk_wish', []).map(Number);

  /* ------------------------------------------------------------ toast */
  var toastTimer;
  function toast(msg, linkHtml) {
    var t = $1('#toast'); if (!t) return;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (linkHtml || '');
    t.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ------------------------------------------------------------ dialogs */
  var active = null, opener = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  function openDialog(el, from, focusEl) {
    if (!el) return;
    var keep = active ? opener : (from || document.activeElement);
    if (active) closeDialog(true);
    active = el; opener = keep;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    $1('#scrim').classList.add('open');
    $1('#page').setAttribute('inert', ''); body.style.overflow = 'hidden';
    var f = focusEl || $1('input[type="search"]', el) || $1(FOCUSABLE, el) || el;
    setTimeout(function () { f.focus(); }, 30);
  }
  function closeDialog(silent) {
    if (!active) return;
    active.classList.remove('open'); active.setAttribute('aria-hidden', 'true');
    $1('#scrim').classList.remove('open');
    $1('#page').removeAttribute('inert'); body.style.overflow = '';
    var back = opener; active = null; opener = null;
    if (!silent) { var ok = back && document.contains(back) && back.getClientRects().length; (ok ? back : $1('[data-open="cart"]')).focus(); }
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
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); openSearch(null); }
    if (e.key === 'Escape') { var mb = $1('#megaBtn'); if (mb && mb.getAttribute('aria-expanded') === 'true') { setMega(false); mb.focus(); } }
  });
  var scrim = $1('#scrim'); if (scrim) scrim.addEventListener('click', function () { closeDialog(); });
  var qvEl = $1('#qv'); if (qvEl) qvEl.addEventListener('click', function (e) { if (e.target === qvEl) closeDialog(); });

  /* ------------------------------------------------------------ mega menu */
  var megaBtn = $1('#megaBtn'), mega = $1('#mega');
  function setMega(open) { if (!megaBtn) return; megaBtn.setAttribute('aria-expanded', String(open)); mega.hidden = !open; }
  if (megaBtn) {
    megaBtn.addEventListener('click', function () { setMega(megaBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#mega') && !e.target.closest('#megaBtn')) setMega(false); });
  }

  /* ------------------------------------------------------------ cart fragments and count */
  function applyFragments(fragments) {
    if (!fragments) return;
    $.each(fragments, function (sel, html) { $(sel).replaceWith(html); });
  }
  $(document.body).on('added_to_cart', function (e, fragments) {
    applyFragments(fragments);
    var cb = $1('[data-open="cart"]');
    if (cb && !reduceMotion) { cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
    toast('Added to cart', '<a href="' + esc(W.cart || '#') + '">View cart</a>');
  });
  $(document.body).on('removed_from_cart', function (e, fragments) { applyFragments(fragments); });

  /* ------------------------------------------------------------ wishlist */
  function renderWishCount() {
    $$('[data-count="wish"]').forEach(function (e) { e.textContent = wish.length || ''; e.dataset.n = wish.length; var a = e.closest('a'); if (a) a.setAttribute('aria-label', wish.length ? 'Wishlist, ' + wish.length + ' saved' : 'Wishlist'); });
  }
  function syncWish(root) {
    $$('[data-wish]', root).forEach(function (b) {
      var on = wish.indexOf(Number(b.dataset.wish)) > -1;
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function toggleWish(id) {
    var i = wish.indexOf(id);
    if (i > -1) { wish.splice(i, 1); toast('Removed from wishlist'); }
    else { wish.push(id); toast('Saved to wishlist', W.wishlist ? '<a href="' + esc(W.wishlist) + '">View</a>' : ''); }
    save('sk_wish', wish); renderWishCount(); syncWish(); if ($1('[data-wish-page]')) renderWishPage();
  }

  /* ------------------------------------------------------------ product helpers (Store API) */
  function api(path) {
    return fetch(W.storeApi + path, { credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  function money(p) {
    var pr = p.prices || {}, minor = Number(pr.currency_minor_unit || 2), v = Number(pr.price || 0) / Math.pow(10, minor);
    return (pr.currency_prefix || '₹') + v.toLocaleString('en-IN', { maximumFractionDigits: minor });
  }
  function pimg(p, cls) {
    var m = (W.manifest || {})[p.id];
    if (m) return '<img class="' + (cls || 'pimg') + (m[2] ? ' opaque' : '') + '" src="' + esc(W.productImgs + 'p' + p.id + '-0.webp') + '" width="' + m[0] + '" height="' + m[1] + '" alt="' + esc(p.name) + '" loading="lazy">';
    var s = p.images && p.images[0] ? p.images[0].src : '';
    return s ? '<img class="' + (cls || 'pimg') + ' opaque" src="' + esc(s) + '" alt="' + esc(p.name) + '" loading="lazy">' : '';
  }
  function plainName(p) { var d = document.createElement('div'); d.innerHTML = p.name; return d.textContent; }
  function brandOf(p) { return p.brands && p.brands[0] ? p.brands[0].name : ''; }

  /* ------------------------------------------------------------ search */
  var qIn = $1('#q'), qRes = $1('#qres'), qSel = -1, qTimer;
  function openSearch(from) { openDialog($1('#search'), from, qIn); renderSuggest(); }
  function renderSuggest() {
    if (!qRes) return;
    qIn.setAttribute('aria-expanded', 'false');
    qRes.innerHTML = '<p class="srch-hint">Popular searches</p><div class="srch-chips">' + ['earbuds', 'smartwatch', 'power bank', 'headphones', 'neckband', 'charger', 'noise', 'boat'].map(function (s) { return '<button type="button" data-suggest="' + s + '">' + s + '</button>'; }).join('') + '</div>';
  }
  function runSearch(q) {
    q = q.trim(); qSel = -1;
    if (!q) { renderSuggest(); return; }
    qRes.innerHTML = '<p class="srch-hint">Searching...</p>';
    api('products?per_page=7&search=' + encodeURIComponent(q)).then(function (items) {
      if (qIn.value.trim() !== q) return;
      if (!Array.isArray(items) || !items.length) { qRes.innerHTML = '<p class="srch-hint">No products match &ldquo;' + esc(q) + '&rdquo;. Try another word, like &ldquo;buds&rdquo; or &ldquo;watch&rdquo;.</p>'; qIn.setAttribute('aria-expanded', 'false'); return; }
      qIn.setAttribute('aria-expanded', 'true');
      qRes.innerHTML = items.map(function (p, i) {
        var cat = p.categories && p.categories[0] ? p.categories[0].name : '';
        return '<a class="sr-item" role="option" id="sr' + i + '" aria-selected="false" href="' + esc(p.permalink) + '"><span class="thumb">' + pimg(p) + '</span><span><strong>' + esc(plainName(p)) + '</strong><small>' + esc(brandOf(p)) + (brandOf(p) && cat ? ' &middot; ' : '') + esc(cat) + '</small></span><span class="price">' + esc(money(p)) + '</span></a>';
      }).join('') + '<a class="sr-more" href="' + esc((W.home || '/') + '?s=' + encodeURIComponent(q) + '&post_type=product') + '"><span>See all results</span>' + icon(ICONS.arrow) + '</a>';
    }).catch(function () { qRes.innerHTML = '<p class="srch-hint">Search is unavailable right now.</p>'; });
  }
  function moveSel(d) {
    var items = $$('.sr-item', qRes); if (!items.length) return;
    qSel = (qSel + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === qSel)); });
    items[qSel].scrollIntoView({ block: 'nearest' }); qIn.setAttribute('aria-activedescendant', items[qSel].id);
  }
  if (qIn) {
    qIn.addEventListener('input', function () { clearTimeout(qTimer); qTimer = setTimeout(function () { runSearch(qIn.value); }, 160); });
    qIn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
      else if (e.key === 'Enter') { var items = $$('.sr-item', qRes); if (qSel > -1 && items[qSel]) { e.preventDefault(); window.location.href = items[qSel].href; } }
    });
    qRes.addEventListener('click', function (e) { var s = e.target.closest('[data-suggest]'); if (s) { qIn.value = s.dataset.suggest; runSearch(qIn.value); qIn.focus(); } });
  }

  /* ------------------------------------------------------------ quick view */
  function quickView(id, from) {
    $1('#qvBody').innerHTML = '<div class="qv-info"><p class="srch-hint">Loading...</p></div>';
    openDialog($1('#qv'), from, $1('#qv .modal-x'));
    api('products/' + id).then(function (p) {
      if (!p || !p.id) throw new Error('missing');
      var m = (W.manifest || {})[p.id], dark = m && m[3];
      var cat = p.categories && p.categories[0] ? p.categories[0].name : '';
      var simple = p.type === 'simple' && p.is_purchasable && p.is_in_stock;
      $1('#qvBody').innerHTML = '<div class="qv"><div class="panel' + (dark ? ' is-dark' : '') + '">' + pimg(p) + '</div><div class="qv-info"><p class="pc-brand">' + esc(brandOf(p)) + (brandOf(p) && cat ? ' &middot; ' : '') + esc(cat) + '</p><h2>' + esc(plainName(p)) + '</h2><div class="price" style="font-size:1.8rem">' + esc(money(p)) + '</div>' +
        '<span class="stock' + (p.is_in_stock ? '' : ' out') + '">' + (p.is_in_stock ? 'In stock' : 'Out of stock') + '</span>' +
        '<div class="buy">' + (simple ? '<button class="btn btn-ink" type="button" data-qv-add="' + p.id + '">' + icon(ICONS.bag) + 'Add to cart</button>' : '') + '<button class="icon-btn" style="box-shadow:inset 0 0 0 2px var(--ink)" type="button" data-wish="' + p.id + '" aria-pressed="false" aria-label="Save to wishlist">' + icon(ICONS.heart) + '</button></div>' +
        '<a class="link-arrow" style="align-self:flex-start" href="' + esc(p.permalink) + '">Full details ' + icon(ICONS.arrow) + '</a></div></div>';
      syncWish($1('#qvBody'));
      var f = $1('#qvBody .btn, #qvBody .link-arrow'); if (f) f.focus();
    }).catch(function () { $1('#qvBody').innerHTML = '<div class="qv-info"><p>We could not load this product. <a href="' + esc(W.shop || '/') + '"><u>Browse the shop</u></a>.</p></div>'; });
  }
  function qvAdd(id, btn) {
    btn.disabled = true;
    var body2 = new URLSearchParams(); body2.set('product_id', id); body2.set('quantity', '1');
    fetch(String(W.wcAjax || '').replace('%%endpoint%%', 'add_to_cart'), { method: 'POST', body: body2, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        btn.disabled = false;
        if (d && d.error && d.product_url) { window.location.href = d.product_url; return; }
        $(document.body).trigger('added_to_cart', [d.fragments, d.cart_hash, null]);
        closeDialog(true); openDialog($1('#cart'), null);
      }).catch(function () { btn.disabled = false; toast('Could not add to cart. Please try again.'); });
  }

  /* ------------------------------------------------------------ wishlist page */
  function renderWishPage() {
    var root = $1('[data-wish-page]'); if (!root) return;
    if (!wish.length) { root.innerHTML = '<div class="empty">' + icon(ICONS.heart) + '<h2>Nothing saved yet</h2><p>Tap the heart on any product to save it here.</p><a class="btn btn-ink" href="' + esc(W.shop || '/') + '">Browse gadgets</a></div>'; return; }
    root.innerHTML = '<p class="srch-hint">Loading...</p>';
    api('products?per_page=100&include=' + wish.join(',')).then(function (items) {
      if (!Array.isArray(items)) throw new Error('bad');
      root.innerHTML = '<h2 class="sr">Saved products</h2><div class="tools"><p class="count">' + items.length + ' saved</p></div><ul class="pgrid">' + items.map(function (p) {
        var m = (W.manifest || {})[p.id], dark = m && m[3], simple = p.type === 'simple' && p.is_purchasable && p.is_in_stock;
        var add = simple ? '<a href="' + esc((p.add_to_cart && p.add_to_cart.url) || p.permalink) + '" data-quantity="1" class="pc-add button product_type_simple add_to_cart_button ajax_add_to_cart" data-product_id="' + p.id + '" rel="nofollow" aria-label="Add ' + esc(plainName(p)) + ' to cart">' + icon(ICONS.plus) + '<span>Add</span></a>' : '<a class="pc-add" href="' + esc(p.permalink) + '"><span>View</span></a>';
        return '<li class="pc"><div class="pc-media' + (dark ? ' is-dark' : '') + '"><a href="' + esc(p.permalink) + '" tabindex="-1" aria-hidden="true">' + pimg(p) + '</a><button class="pc-wish" type="button" data-wish="' + p.id + '" aria-pressed="true" aria-label="Remove ' + esc(plainName(p)) + ' from wishlist">' + icon(ICONS.heart) + '</button></div><div class="pc-body"><p class="pc-brand">' + esc(brandOf(p)) + '</p><h3 class="pc-title"><a href="' + esc(p.permalink) + '">' + esc(plainName(p)) + '</a></h3><div class="pc-foot"><span class="price">' + esc(money(p)) + '</span>' + add + '</div></div></li>';
      }).join('') + '</ul>';
      syncWish(root);
    }).catch(function () { root.innerHTML = '<p class="lede">We could not load your saved products. Please reload the page.</p>'; });
  }

  /* ------------------------------------------------------------ global clicks */
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-open]'))) {
      var k = t.dataset.open;
      if (k === 'cart') openDialog($1('#cart'), t);
      else if (k === 'search') openSearch(t);
      else if (k === 'menu') openDialog($1('#menu'), t);
      return;
    }
    if (e.target.closest('[data-close]')) { closeDialog(); return; }
    if ((t = e.target.closest('[data-wish]'))) { toggleWish(Number(t.dataset.wish)); return; }
    if ((t = e.target.closest('[data-qv]'))) { quickView(Number(t.dataset.qv), t); return; }
    if ((t = e.target.closest('[data-qv-add]'))) { qvAdd(Number(t.dataset.qvAdd), t); return; }
    if (e.target.closest('[data-open-filters]')) { var f = $1('#filters'); if (f) { f.classList.add('open'); body.style.overflow = 'hidden'; } return; }
    if (e.target.closest('[data-close-filters]')) { var f2 = $1('#filters'); if (f2) { f2.classList.remove('open'); body.style.overflow = ''; } return; }
  });

  /* ------------------------------------------------------------ home tabs */
  var tabList = $1('.tabs[role="tablist"]');
  if (tabList) {
    var tabs = $$('.tab', tabList);
    var select = function (k, focus) {
      tabs.forEach(function (t) { var on = t.dataset.tab === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); var panel = $1('#panel-' + t.dataset.tab); if (panel) panel.hidden = !on; });
      syncWish($1('#trend'));
    };
    tabList.addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (t) select(t.dataset.tab); });
    tabList.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var map = { ArrowRight: 1, ArrowLeft: -1 };
      if (map[e.key]) { e.preventDefault(); select(tabs[(i + map[e.key] + tabs.length) % tabs.length].dataset.tab, true); }
    });
  }

  /* ------------------------------------------------------------ listing sort */
  $$('[data-autosubmit]').forEach(function (s) { s.addEventListener('change', function () { s.form.submit(); }); });

  /* ------------------------------------------------------------ product page */
  var pdp = $1('.pdp');
  if (pdp) {
    $$('.quantity', pdp).forEach(function (q) {
      var input = $1('input.qty', q); if (!input || q.dataset.sk) return; q.dataset.sk = '1';
      var minus = document.createElement('button'), plus = document.createElement('button');
      minus.type = plus.type = 'button'; minus.setAttribute('aria-label', 'Decrease quantity'); plus.setAttribute('aria-label', 'Increase quantity');
      minus.innerHTML = icon('<path d="M5 12h14"/>'); plus.innerHTML = icon(ICONS.plus);
      q.insertBefore(minus, input); q.appendChild(plus);
      var step = function (d) { var v = Number(input.value) || 1, mn = Number(input.min) || 1, mx = Number(input.max) || 99; input.value = Math.max(mn, Math.min(mx, v + d)); $(input).trigger('change'); };
      minus.addEventListener('click', function () { step(-1); }); plus.addEventListener('click', function () { step(1); });
    });
    pdp.addEventListener('click', function (e) {
      var g = e.target.closest('[data-gal]'); if (!g) return;
      var main = $1('#galImg'); main.src = g.dataset.src; main.width = Number(g.dataset.w); main.height = Number(g.dataset.h); main.classList.toggle('opaque', g.dataset.opaque === '1');
      $$('[data-gal]', pdp).forEach(function (b) { b.setAttribute('aria-current', String(b === g)); });
    });
  }

  /* ------------------------------------------------------------ init */
  renderWishCount(); syncWish();
  if ($1('[data-wish-page]')) renderWishPage();
  $(document.body).on('updated_wc_div wc_fragments_refreshed', function () { syncWish(); });

  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    document.documentElement.classList.add('reveal');
    $$('.rv').forEach(function (el) { io.observe(el); });
  }
})(jQuery);
