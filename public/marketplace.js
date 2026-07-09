/* ============================================================
   MARKETPLACE — catalog · cart · checkout (demo + PayPal)
   Works on packages.html (catalog+cart) and checkout.html.
   Prices shown from the content model; the SERVER recomputes
   the authoritative total at /api/checkout.
   ============================================================ */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(id) { return document.getElementById(id); }
  function set(id, h) { var n = $(id); if (n) n.innerHTML = h; }

  var C = window.__NRC__ || {};
  function M() { return C.marketplace || { packages: [], addons: [], symbol: '$', currency: 'USD', categories: ['All'], checkout: {} }; }
  function sym() { return M().symbol || '$'; }
  function fmt(cents) { return sym() + Math.round(cents / 100).toLocaleString('en-US'); }
  function d(n) { return sym() + Number(n || 0).toLocaleString('en-US'); }
  function pkgById(id) { return (M().packages || []).find(function (p) { return p.id === id; }); }
  function addonById(id) { return (M().addons || []).find(function (a) { return a.id === id; }); }
  function unit(u) { return u === 'month' ? '/mo' : u === 'session' ? '/session' : u === 'course' ? 'lifetime' : 'one-time'; }
  function strip(s) { return String(s || '').replace(/[*_]/g, ''); }

  /* ---------- cart (localStorage) ---------- */
  function getCart() { try { return JSON.parse(localStorage.getItem('nr_cart') || '{}'); } catch (e) { return {}; } }
  function saveCart(c) { localStorage.setItem('nr_cart', JSON.stringify(c)); updateCount(); }
  function cartItems(c) { c = c || getCart(); return Object.keys(c.items || {}).map(function (id) { return { id: id, qty: c.items[id], pkg: pkgById(id) }; }).filter(function (x) { return x.pkg; }); }
  function cartAddons(c) { c = c || getCart(); return (c.addons || []).map(addonById).filter(Boolean); }
  function cartCount() { var c = getCart(); return Object.keys(c.items || {}).reduce(function (a, k) { return a + c.items[k]; }, 0); }
  function totalCents() { var t = 0; cartItems().forEach(function (x) { t += Math.round(x.pkg.price * 100) * x.qty; }); cartAddons().forEach(function (a) { t += Math.round(a.price * 100); }); return t; }
  function addToCart(id) { var c = getCart(); c.items = c.items || {}; c.items[id] = (c.items[id] || 0) + 1; saveCart(c); toast('▸ Requisitioned to manifest'); }
  // 1-click buy: ensure the item is in the manifest, then jump straight to checkout
  function buyNow(id) { var c = getCart(); c.items = c.items || {}; if (!c.items[id]) c.items[id] = 1; saveCart(c); location.href = '/checkout'; }
  function setQty(id, q) { var c = getCart(); c.items = c.items || {}; if (q <= 0) delete c.items[id]; else c.items[id] = q; saveCart(c); }
  function toggleAddon(id, on) { var c = getCart(); c.addons = c.addons || []; var i = c.addons.indexOf(id); if (on && i < 0) c.addons.push(id); if (!on && i >= 0) c.addons.splice(i, 1); saveCart(c); }
  function updateCount() { var n = $('cartCount'); if (n) n.textContent = cartCount(); }

  function toast(msg) {
    var t = document.createElement('div'); t.textContent = msg;
    t.style.cssText = 'position:fixed;bottom:1.4rem;left:50%;transform:translateX(-50%);background:var(--glass-2);border:1px solid var(--line-2);color:var(--ink);padding:.7rem 1.2rem;border-radius:10px;z-index:80;font-size:.85rem';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800);
  }

  /* ---------- catalog (packages.html) ---------- */
  var activeCat = 'All';
  function renderShop() {
    var m = M();
    set('mkKicker', '“' + esc(m.kicker || 'The Marketplace') + '”');
    set('mkHead', esc(strip(m.headline || 'Everything is a product.')));
    set('mkSub', esc(m.sub || ''));
    renderCats(); renderGrid();
  }
  function renderCats() {
    var el = $('shopCats'); if (!el) return;
    el.innerHTML = (M().categories || ['All']).map(function (c) {
      return '<button class="shop-cat' + (c === activeCat ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }
  function renderGrid() {
    var el = $('shopGrid'); if (!el) return;
    var pkgs = (M().packages || []).filter(function (p) { return activeCat === 'All' || p.category === activeCat; });
    el.innerHTML = pkgs.map(function (p) {
      var poster = p.poster ? 'style="background-image:url(\'' + esc(p.poster) + '\')"' : 'style="background:radial-gradient(80% 70% at 30% 15%,rgba(124,92,255,.5),transparent 60%),linear-gradient(160deg,#191426,#0a0b10)"';
      return '<article class="pkg" data-detail="' + esc(p.id) + '" tabindex="0" role="button" aria-label="' + esc(p.name) + ' — view details">' +
        '<div class="pk-poster" ' + poster + '><span class="pk-cat">' + esc(p.category || '') + '</span></div>' +
        '<div class="pk-body"><div class="pk-name">' + esc(p.name) + '</div><div class="pk-tag">' + esc(p.tagline || '') + '</div>' +
        '<div class="pk-price">' + d(p.price) + ' <small>' + unit(p.unit) + '</small></div>' +
        '<div class="pk-actions">' +
          '<button class="pk-add" data-add="' + esc(p.id) + '">Add to cart</button>' +
          '<button class="pk-buy" data-buy="' + esc(p.id) + '">Buy now →</button>' +
        '</div></div></article>';
    }).join('') || '<p class="muted">No packages in this category yet.</p>';
  }
  function openDetail(id) {
    var p = pkgById(id); if (!p) return;
    var ov = $('overlay'); if (!ov) return;
    ov.classList.add('open', 'cinema'); ov.setAttribute('aria-hidden', 'false');
    function ul(arr) { return (arr || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); }
    var faq = (p.faq || []).map(function (f) { return '<div class="pk-faq"><b>' + esc(f.q) + '</b><span>' + esc(f.a) + '</span></div>'; }).join('');
    ov.querySelector('.overlay-inner').innerHTML =
      '<button class="ov-close" data-close aria-label="close">×</button>' +
      (p.poster ? '<div class="pk-detail-poster" style="background-image:url(\'' + esc(p.poster) + '\')"></div>' : '') +
      '<div class="ov-sub">' + esc(p.category || '') + '</div><h3>' + esc(p.name) + '</h3>' +
      '<div class="ov-section"><p>' + esc(p.overview || '') + '</p></div>' +
      (p.deliverables ? '<div class="ov-section"><h5>Deliverables</h5><ul class="pk-list">' + ul(p.deliverables) + '</ul></div>' : '') +
      (p.included ? '<div class="ov-section"><h5>Included</h5><ul class="pk-list">' + ul(p.included) + '</ul></div>' : '') +
      (p.timeline ? '<div class="ov-section"><h5>Timeline</h5><p>' + esc(p.timeline) + '</p></div>' : '') +
      (faq ? '<div class="ov-section"><h5>FAQ</h5>' + faq + '</div>' : '') +
      '<div class="ov-section" style="display:flex;gap:.7rem;align-items:center;flex-wrap:wrap">' +
      '<div class="pk-price" style="font-size:1.6rem">' + d(p.price) + ' <small>' + unit(p.unit) + '</small></div>' +
      '<button class="btn ghost" data-add="' + esc(p.id) + '">Add to cart</button>' +
      '<button class="btn cta" data-buy="' + esc(p.id) + '">Buy now →</button></div>';
  }
  function closeOverlay() { var ov = $('overlay'); if (ov) { ov.classList.remove('open', 'cinema'); ov.setAttribute('aria-hidden', 'true'); } }

  /* ---------- cart drawer ---------- */
  function openCart() { if ($('cartScrim')) { $('cartScrim').classList.add('open'); $('cartDrawer').classList.add('open'); renderCart(); } }
  function closeCart() { if ($('cartScrim')) { $('cartScrim').classList.remove('open'); $('cartDrawer').classList.remove('open'); } }
  function renderCart() {
    var body = $('cartBody'), foot = $('cartFoot'); if (!body) return;
    var items = cartItems();
    if (!items.length) { body.innerHTML = '<div class="cd-empty">Your cart is empty.<br><br><a class="btn ghost" href="/packages">Browse packages</a></div>'; foot.innerHTML = ''; return; }
    var c = getCart();
    body.innerHTML = items.map(function (x) {
      return '<div class="cd-line"><div><div class="cl-name">' + esc(x.pkg.name) + '</div>' +
        '<div class="cl-meta">' + d(x.pkg.price) + ' ' + unit(x.pkg.unit) + '</div>' +
        '<div class="cd-qty"><button data-qminus="' + x.id + '">−</button><span>' + x.qty + '</span><button data-qplus="' + x.id + '">+</button><button class="rm" data-rm="' + x.id + '">Remove</button></div></div>' +
        '<div class="cl-price">' + fmt(Math.round(x.pkg.price * 100) * x.qty) + '</div></div>';
    }).join('') +
      '<div style="margin-top:1rem"><div class="cl-meta" style="margin-bottom:.4rem">Add-ons</div>' +
      (M().addons || []).map(function (a) {
        return '<label class="cd-addon"><input type="checkbox" data-addon="' + a.id + '"' + ((c.addons || []).indexOf(a.id) >= 0 ? ' checked' : '') + '> ' + esc(a.name) + ' <span style="margin-left:auto;color:var(--gold)">' + d(a.price) + '</span></label>';
      }).join('') + '</div>';
    foot.innerHTML = '<div class="cd-total"><span>Total</span><span class="t">' + fmt(totalCents()) + '</span></div>' +
      '<a class="btn cta" href="/checkout" style="width:100%;justify-content:center">Checkout →</a>';
  }

  /* ---------- checkout (checkout.html) ---------- */
  function renderCheckout() {
    var panel = $('coPanel'), summary = $('coSummary'); if (!panel) return;
    var items = cartItems();
    set('coSteps', ['Details', 'Project', 'Pay'].map(function (s, i) { return '<span class="co-step' + (i === 0 ? ' active' : '') + '">' + (i + 1) + '. ' + s + '</span>'; }).join(''));
    if (!items.length) { panel.innerHTML = '<div class="co-done"><p class="muted">Your cart is empty.</p><a class="btn cta" href="/packages">Browse packages</a></div>'; summary.innerHTML = ''; return; }

    var q = (M().checkout && M().checkout.questions) || [];
    var timelines = (M().checkout && M().checkout.timelines) || ['Standard'];
    var terms = (M().checkout && M().checkout.terms) || '';
    panel.innerHTML =
      '<h4 class="co-h">Your details</h4>' +
      '<div class="co-field"><label>Name</label><input id="fName" autocomplete="name" placeholder="Your name"></div>' +
      '<div class="co-field"><label>Email *</label><input id="fEmail" type="email" autocomplete="email" required placeholder="you@company.com"></div>' +
      '<details class="co-details">' +
        '<summary>Add mission details <span>(optional — speeds up kickoff)</span></summary>' +
        q.map(function (f) {
          var ctrl = f.type === 'textarea' ? '<textarea id="q_' + esc(f.id) + '"></textarea>' : '<input id="q_' + esc(f.id) + '" type="text">';
          return '<div class="co-field"><label>' + esc(f.label) + (f.required ? '' : '') + '</label>' + ctrl + '</div>';
        }).join('') +
        '<div class="co-field"><label>Timeline</label><select id="fTimeline">' + timelines.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
      '</details>' +
      '<label class="co-terms"><input type="checkbox" id="fTerms"> <span>' + esc(terms) + '</span></label>' +
      '<div id="paypal-buttons"></div>' +
      '<div class="co-actions"><a class="btn ghost" href="/packages">← Keep browsing</a><button class="btn cta" id="placeBtn">Place order &amp; pay →</button></div>' +
      '<div class="co-msg" id="coMsg"></div>';
    renderSummary();
    $('placeBtn').addEventListener('click', placeOrder);
  }
  function renderSummary() {
    var summary = $('coSummary'); if (!summary) return;
    var items = cartItems(), addons = cartAddons();
    summary.innerHTML = '<h4>Order summary</h4>' +
      items.map(function (x) { return '<div class="cd-line" style="border:0;padding:.4rem 0"><div><div class="cl-name">' + esc(x.pkg.name) + ' ×' + x.qty + '</div><div class="cl-meta">' + unit(x.pkg.unit) + '</div></div><div class="cl-price">' + fmt(Math.round(x.pkg.price * 100) * x.qty) + '</div></div>'; }).join('') +
      addons.map(function (a) { return '<div class="cd-line" style="border:0;padding:.3rem 0"><div class="cl-name" style="font-weight:500;color:var(--muted)">+ ' + esc(a.name) + '</div><div class="cl-price">' + d(a.price) + '</div></div>'; }).join('') +
      '<div class="cd-total" style="margin-top:.8rem;border-top:1px solid var(--line);padding-top:.8rem"><span>Total</span><span class="t">' + fmt(totalCents()) + '</span></div>';
  }
  function placeOrder() {
    var email = ($('fEmail') || {}).value || '';
    var msg = $('coMsg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.style.color = 'var(--gold)'; msg.textContent = 'Enter a valid email.'; return; }
    if (!$('fTerms').checked) { msg.style.color = 'var(--gold)'; msg.textContent = 'Please accept the terms.'; return; }
    var q = (M().checkout && M().checkout.questions) || [];
    var brief = {}; q.forEach(function (f) { var n = $('q_' + f.id); if (n) brief[f.id] = n.value; });
    var c = getCart();
    var payload = {
      customer: { name: ($('fName') || {}).value || '', email: email },
      items: cartItems().map(function (x) { return { id: x.id, qty: x.qty }; }),
      addonIds: c.addons || [], brief: brief, timeline: ($('fTimeline') || {}).value || '', terms: true,
    };
    msg.style.color = 'var(--muted)'; msg.textContent = 'Creating your order…';
    $('placeBtn').disabled = true;
    fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { msg.style.color = 'var(--gold)'; msg.textContent = 'Error: ' + (res.error || 'could not create order'); $('placeBtn').disabled = false; return; }
        window.__order = res;
        if (res.mode === 'paypal') startPayPal(res); else completeDemo(res);
      })
      .catch(function () { msg.style.color = 'var(--gold)'; msg.textContent = 'Network error — try again.'; $('placeBtn').disabled = false; });
  }
  function completeDemo(order) {
    var msg = $('coMsg'); msg.textContent = 'Placing order…';
    fetch('/api/checkout/complete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order_no: order.order_no }) })
      .then(function (r) { return r.json(); }).then(function (res) {
        if (res.ok) confirmation(order); else { msg.style.color = 'var(--gold)'; msg.textContent = 'Error: ' + (res.error || '?'); $('placeBtn').disabled = false; }
      }).catch(function () { $('placeBtn').disabled = false; });
  }
  function startPayPal(order) {
    var msg = $('coMsg'); msg.textContent = 'Loading secure PayPal checkout…';
    fetch('/api/pay/config').then(function (r) { return r.json(); }).then(function (cfg) {
      if (!cfg.clientId) { completeDemo(order); return; }
      var s = document.createElement('script');
      s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(cfg.clientId) + '&currency=' + encodeURIComponent(cfg.currency || 'USD');
      s.onload = function () {
        msg.textContent = ''; $('placeBtn').style.display = 'none';
        window.paypal.Buttons({
          createOrder: function () { return fetch('/api/pay/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order_no: order.order_no }) }).then(function (r) { return r.json(); }).then(function (d) { return d.id; }); },
          onApprove: function (data) { return fetch('/api/pay/capture', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order_no: order.order_no, paypalOrderId: data.orderID }) }).then(function (r) { return r.json(); }).then(function (res) { if (res.ok) confirmation(order); }); },
          onError: function () { msg.style.color = 'var(--gold)'; msg.textContent = 'Payment error — try again.'; },
        }).render('#paypal-buttons');
      };
      document.body.appendChild(s);
    });
  }
  function confirmation(order) {
    localStorage.removeItem('nr_cart'); updateCount();
    $('coPanel').innerHTML = '<div class="co-done"><div class="ov-sub" style="color:var(--emerald)">✓ Deployment authorized</div>' +
      '<div class="big">' + fmt(order.total) + '</div>' +
      '<h3 style="font-family:var(--display);text-transform:uppercase;margin:.6rem 0">Operation ' + esc(order.order_no) + ' — active</h3>' +
      '<p class="muted" style="max-width:44ch;margin:0 auto 1.2rem">Deployment logged. Command will make contact within one business day with your contract and kickoff. Check your secure channel.</p>' +
      '<a class="btn cta" href="/">Return to BLACKSITE Ω</a></div>';
    $('coSummary').innerHTML = '';
    set('coSteps', ['Details', 'Project', 'Pay'].map(function (s) { return '<span class="co-step done">✓ ' + s + '</span>'; }).join(''));
  }

  /* ---------- events ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var add = e.target.closest('[data-add]'); if (add) { e.preventDefault(); e.stopPropagation(); addToCart(add.getAttribute('data-add')); return; }
      var buy = e.target.closest('[data-buy]'); if (buy) { e.preventDefault(); e.stopPropagation(); buyNow(buy.getAttribute('data-buy')); return; }
      var det = e.target.closest('[data-detail]'); if (det) { openDetail(det.getAttribute('data-detail')); return; }
      var cat = e.target.closest('[data-cat]'); if (cat) { activeCat = cat.getAttribute('data-cat'); renderCats(); renderGrid(); return; }
      if (e.target.closest('#cartBtn')) { openCart(); return; }
      if (e.target.closest('#cartClose') || e.target.id === 'cartScrim') { closeCart(); return; }
      if (e.target.closest('[data-close]') || e.target.id === 'overlay') { closeOverlay(); return; }
      var qm = e.target.closest('[data-qminus]'); if (qm) { var id = qm.getAttribute('data-qminus'); setQty(id, (getCart().items[id] || 1) - 1); renderCart(); return; }
      var qp = e.target.closest('[data-qplus]'); if (qp) { var id2 = qp.getAttribute('data-qplus'); setQty(id2, (getCart().items[id2] || 0) + 1); renderCart(); return; }
      var rm = e.target.closest('[data-rm]'); if (rm) { setQty(rm.getAttribute('data-rm'), 0); renderCart(); return; }
    });
    document.addEventListener('change', function (e) {
      var ad = e.target.closest('[data-addon]'); if (ad) { toggleAddon(ad.getAttribute('data-addon'), ad.checked); if ($('coSummary')) renderSummary(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeOverlay(); closeCart(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('.pkg')) { e.preventDefault(); e.target.click(); }
    });
  }

  function openFromHash() {
    if (!$('shopGrid')) return;
    var id = (location.hash || '').replace('#', '');
    if (id && pkgById(id)) openDetail(id);
  }
  function start() {
    updateCount(); bind();
    addEventListener('hashchange', openFromHash);
    if ($('shopGrid')) { renderShop(); openFromHash(); }
    if ($('coPanel')) renderCheckout();
    // upgrade from live content
    fetch('/api/config').then(function (r) { return r.ok ? r.json() : null; }).then(function (live) {
      if (live) { C = live; window.__NRC__ = live; if ($('shopGrid')) { renderShop(); openFromHash(); } if ($('coPanel')) renderCheckout(); }
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
