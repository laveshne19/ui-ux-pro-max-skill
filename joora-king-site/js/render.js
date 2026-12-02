/*
  Pure string templates shared by the browser (js/app.js) and the build
  script (scripts/build.js, which pre-renders the colour grid into index.html
  so search engines and AI crawlers can read it without running JavaScript).
  No DOM access in this file.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JKR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SIZE_ORDER = ['S', 'M', 'L'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hex(h) { return /^#[0-9a-fA-F]{6}$/.test(h) ? h : '#888888'; }
  function inr(cfg, n) { return cfg.currency + Number(n).toLocaleString('en-IN'); }
  function art(h) { return '<svg viewBox="0 0 200 210" aria-hidden="true" focusable="false" style="--c:' + hex(h) + '"><use href="#patka"/></svg>'; }

  function controls(c, size, qty, sizeName) {
    var n = esc(c[0]);
    if (!qty) {
      return '<button class="add" type="button" data-n="' + n + '" aria-label="Add ' + n + ', ' + sizeName + ', to bag">Add</button>';
    }
    return '<div class="qty" role="group" aria-label="' + n + ', ' + sizeName + ' quantity">' +
      '<button type="button" data-n="' + n + '" data-d="-1" aria-label="Remove one ' + n + ', ' + sizeName + '">&minus;</button>' +
      '<span aria-live="polite">' + qty + '</span>' +
      '<button type="button" data-n="' + n + '" data-d="1" aria-label="Add one more ' + n + ', ' + sizeName + '">+</button></div>';
  }

  /* One colour card. qty is how many of this colour and size are in the bag. */
  function card(cfg, c, size, qty) {
    var S = cfg.sizes[size];
    return '<li class="card" style="--c:' + hex(c[1]) + '">' +
      '<div class="art"><span class="tag">' + esc(cfg.families[c[2]]) + '</span>' + art(c[1]) + '</div>' +
      '<div class="body"><h3><i aria-hidden="true"></i>' + esc(c[0]) + '</h3>' +
      '<p class="meta">' + esc(S.name) + ' &middot; ' + esc(S.age) + '</p>' +
      '<div class="row"><span class="price">' + inr(cfg, S.price) + '</span>' + controls(c, size, qty, S.name) + '</div></div></li>';
  }

  function grid(cfg, list, size, bag) {
    return list.map(function (c) { return card(cfg, c, size, (bag && bag[c[0] + '|' + size]) || 0); }).join('');
  }

  /* Plain-text order for WhatsApp. One line per size keeps the link short. */
  function orderText(cfg, bag, cust) {
    var L = ['Hello Joora King, I would like to place an order.', ''];
    var units = 0, amount = 0;
    SIZE_ORDER.forEach(function (sz) {
      var parts = [];
      Object.keys(bag).forEach(function (k) {
        var p = k.split('|');
        if (p[1] !== sz || !(bag[k] > 0)) return;
        parts.push(p[0] + ' x ' + bag[k]);
        units += bag[k]; amount += bag[k] * cfg.sizes[sz].price;
      });
      if (!parts.length) return;
      L.push(cfg.sizes[sz].name + ' (' + cfg.sizes[sz].age + ') at ' + inr(cfg, cfg.sizes[sz].price) + ' each:');
      L.push(parts.join(', '));
      L.push('');
    });
    L.push('Total: ' + units + ' patkas, ' + inr(cfg, amount));
    L.push('');
    L.push('Name: ' + cust.name);
    if (cust.city) L.push('City: ' + cust.city);
    if (cust.addr) L.push('Delivery address: ' + cust.addr);
    if (cust.note) L.push('Note: ' + cust.note);
    L.push('');
    L.push('Ordered from ' + (cfg.domain || 'the website'));
    return L.join('\n');
  }

  return { esc: esc, hex: hex, inr: inr, art: art, card: card, grid: grid, orderText: orderText, SIZE_ORDER: SIZE_ORDER };
});
