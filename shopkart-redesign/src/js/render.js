/*
  Pure string templates shared by the build script (pre-rendered HTML for
  search engines) and the browser (filtering, search, cart). No DOM access.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SKR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ICON = {
    bag: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    truck: '<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    undo: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5L4 9l4 4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function money(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

  /* Title shown on cards: drop a repeated brand prefix ("Noise Master Buds" under the NOISE label). */
  function cardTitle(p) {
    var re = new RegExp('^' + p.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i');
    var t = p.name.replace(re, '');
    return t.length >= 3 ? t : p.name;
  }

  /* Product image inside a soft panel. Opaque photos on white blend into the panel. */
  function img(p, base, n, lazy, cls) {
    var i = p.img[n || 0] || p.img[0];
    return '<img class="' + (cls || 'pimg') + (i.opaque ? ' opaque' : '') + '" src="' + base + 'images/products/' + i.f + '" width="' + i.w + '" height="' + i.h +
      '" alt="' + esc(p.name) + '"' + (lazy === false ? '' : ' loading="lazy"') + ' decoding="async">';
  }

  function card(p, base, eager) {
    var title = cardTitle(p);
    var chips = (p.chips || []).slice(0, 2).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    var dark = p.img[0].dark ? ' is-dark' : '';
    return '<li class="pc" data-id="' + p.id + '">' +
      '<div class="pc-media' + dark + '"><a href="' + base + 'product/' + p.slug + '.html" tabindex="-1" aria-hidden="true">' + img(p, base, 0, !eager) + '</a>' +
      '<button class="pc-wish" type="button" data-wish="' + p.id + '" aria-pressed="false" aria-label="Save ' + esc(p.name) + ' to wishlist">' + icon('heart') + '</button>' +
      '<button class="pc-qv" type="button" data-qv="' + p.id + '" aria-label="Quick view ' + esc(p.name) + '">' + icon('eye') + '<span>Quick view</span></button></div>' +
      '<div class="pc-body"><p class="pc-brand">' + esc(p.brand) + (p.tag ? ' <span>' + esc(p.tag) + '</span>' : '') + '</p>' +
      '<h3 class="pc-title"><a href="' + base + 'product/' + p.slug + '.html">' + esc(title) + '</a></h3>' +
      (chips ? '<ul class="pc-chips">' + chips + '</ul>' : '') +
      '<div class="pc-foot"><span class="price">' + money(p.price) + '</span>' +
      '<button class="pc-add" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart">' + icon('plus') + '<span>Add</span></button></div></div></li>';
  }

  function grid(list, base, eager) { return list.map(function (p, i) { return card(p, base, i < (eager || 0)); }).join(''); }

  return { ICON: ICON, icon: icon, esc: esc, money: money, cardTitle: cardTitle, img: img, card: card, grid: grid };
});
