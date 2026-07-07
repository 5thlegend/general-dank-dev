/* ============================================================
   GENERAL DANK — COMMAND CENTER · app.js
   Renders the entire experience from the content model.
   Renders instantly from window.__NRC__ (fallback), then
   upgrades from GET /api/config (defaults merged w/ D1 overrides).
   Every section render is isolated — one failure never blanks
   the page (additive + gated doctrine).
   ============================================================ */
(function () {
  'use strict';

  /* ---------- tiny DOM helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(id) { return document.getElementById(id); }
  function set(id, html) { var n = $(id); if (n) n.innerHTML = html; }
  function bg(url) { return url ? 'style="background-image:url(' + "'" + esc(url) + "'" + ')"' : ''; }
  function wrap(inner) { return '<div class="wrap">' + inner + '</div>'; }
  function kicker(t) { return '<span class="kicker reveal"><span class="q">“</span>' + esc(t) + '<span class="q">”</span></span>'; }

  /* Amano gold filigree — delicate flourish (theme-gold via CSS) */
  var FILIGREE = '<svg class="filigree" viewBox="0 0 260 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="M130 10 C110 3,96 3,78 10 C60 17,44 17,26 10"/>' +
    '<path d="M130 10 C150 3,164 3,182 10 C200 17,216 17,234 10"/>' +
    '<path class="fill" d="M130 4 L134.5 10 L130 16 L125.5 10 Z"/>' +
    '<circle cx="16" cy="10" r="1.5"/><circle cx="244" cy="10" r="1.5"/></svg>';
  function tryRender(fn) { try { fn(); } catch (e) { console.log('render_error', e && e.message); } }

  var C = window.__NRC__ || {};

  /* ---------- procedural cinematic art (deterministic, on-brand) ---------- */
  var ART = [['#7C5CFF', '#6EE7FF'], ['#6EE7FF', '#3DF7B4'], ['#7C5CFF', '#F2D79A'], ['#3DF7B4', '#6EE7FF'], ['#8A6BFF', '#7C5CFF'], ['#F2D79A', '#7C5CFF']];
  function hashn(str) { var h = 0, s = String(str || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function art(seed) {
    var p = ART[hashn(seed) % ART.length];
    return 'background:radial-gradient(85% 75% at 28% 12%,' + p[0] + '8C,transparent 60%),' +
      'radial-gradient(75% 70% at 82% 95%,' + p[1] + '59,transparent 60%),linear-gradient(160deg,#15121f,#08090d)';
  }

  function prefersReduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------- kinetic headline builder (trusted fields only) ----------
     *word* -> hollow outline word · _word_ -> gold word. Content is
     esc()'d before insertion, so markers only add CSS classes (no XSS). */
  function kineticHTML(raw) {
    return String(raw || '').split(/\s+/).filter(Boolean).map(function (w, i) {
      var cls = '';
      if (/^\*[\s\S]+\*$/.test(w)) { cls = 'outline'; w = w.slice(1, -1); }
      else if (/^_[\s\S]+_$/.test(w)) { cls = 'em'; w = w.slice(1, -1); }
      return '<span class="kw" style="transition-delay:' + (i * 70) + 'ms"><span class="kw-i ' + cls + '">' + esc(w) + '</span></span>';
    }).join(' ');
  }

  /* ---------- SECTOR / ACT title cards (the film cut) ---------- */
  var SLATE = [
    ['featured', 'The Store', 'Packages · products · courses · content.'],
    ['proof', 'Selected Filmography', "Things we've shipped."],
    ['belong', 'Choose Your Campaign', 'Seven doors. Pick yours.'],
    ['build', 'The Slate', 'What we put into production.'],
    ['who', 'Origin Story', 'How one build became a realm.'],
    ['next-realm', 'The Cinematic Universe', 'One universe. Many worlds.'],
    ['ecosystem', 'The Architecture', 'How it all fits together.'],
    ['products', 'In Theaters / Coming Soon', 'The product slate.'],
    ['services', 'Work With The Studio', 'Four ways in.'],
    ['operators', 'The Cast', 'The operators behind the work.'],
    ['projects', 'The Reel', 'Deployments across every domain.'],
    ['results', 'Box Office', 'The numbers that matter.'],
    ['vision', 'Coming Soon', 'The next decade, already in production.'],
    ['command', 'The Bridge', 'Mission control — live.'],
    ['contact', 'Enlist', 'Start the transmission.'],
  ];
  function decorateTitleCards() {
    SLATE.forEach(function (row, i) {
      var sec = $(row[0]); if (!sec) return;
      var exC = sec.querySelector(':scope > .title-card'); if (exC) exC.remove();
      var exO = sec.querySelector(':scope > .sec-orn'); if (exO) exO.remove();
      var num = ('0' + (i + 1)).slice(-2);
      var override = (C[row[0]] && C[row[0]].titleCard) || {};
      var label = override.label || row[1];
      var log = override.log || row[2];
      var orn = document.createElement('div'); orn.className = 'sec-orn'; orn.innerHTML = FILIGREE;
      var card = document.createElement('div');
      card.className = 'title-card';
      card.innerHTML = '<span class="tc-cross"></span><span class="tc-num">' + num + '</span><div class="tc-meta">' +
        '<span class="tc-label">Sector ' + num + ' // ' + esc(label) + '</span>' +
        '<span class="tc-log">' + esc(log) + '</span></div>';
      sec.insertBefore(card, sec.firstChild);
      sec.insertBefore(orn, card);
    });
  }

  /* ---------- theme injection (palette-driven) ---------- */
  function applyTheme(t) {
    if (!t) return;
    var r = document.documentElement.style;
    if (t.spaceBlack) r.setProperty('--space-black', t.spaceBlack);
    if (t.charcoal) r.setProperty('--charcoal', t.charcoal);
    if (t.platinum) r.setProperty('--platinum', t.platinum);
    if (t.violet) r.setProperty('--violet', t.violet);
    if (t.cyan) r.setProperty('--cyan', t.cyan);
    if (t.emerald) r.setProperty('--emerald', t.emerald);
    if (t.gold) r.setProperty('--gold', t.gold);
  }

  /* ---------- CTA band ---------- */
  function ctaBand(text, intent) {
    return '<div class="cta-band reveal"><p>' + esc(text) + '</p>' +
      '<button class="btn cta" data-cta="' + esc(intent || 'default') + '">' + esc(text) + '</button></div>';
  }
  function ribbon(status) {
    if (!status) return '';
    var s = String(status).toUpperCase();
    var cls = /LIVE|ACTIVE|ONLINE|CORE/.test(s) ? 'live' : 'gold';
    return '<span class="ribbon ' + cls + '">' + esc(status) + '</span>';
  }

  /* ---------- NAV ---------- */
  function renderNav() {
    var n = C.nav || {};
    var links = (n.links || []).map(function (l) { return '<a href="' + esc(l.href) + '">' + esc(l.label) + '</a>'; }).join('');
    links += '<a class="nav-chip" href="#belong">I’m a…</a>';
    links += '<a class="btn cta" href="#contact" data-cta="default">Request Access</a>';
    set('nav',
      '<a class="brand" href="#hero">' + esc(n.brand || 'GENERAL DANK') + '</a>' +
      '<button class="nav-toggle" aria-label="menu" aria-expanded="false" aria-controls="nav">☰</button>' +
      '<nav class="links">' + links + '</nav>');
  }

  /* ---------- HERO ---------- */
  function renderHero() {
    var h = C.hero || {};
    var btns = (h.buttons || []).map(function (b) {
      var cls = b.kind === 'cta' ? 'cta' : (b.kind === 'primary' ? 'primary' : 'ghost');
      return '<a class="btn ' + cls + '" href="' + esc(b.href) + '">' + esc(b.label) + '</a>';
    }).join('');
    var portrait = h.portrait
      ? '<img src="' + esc(h.portrait) + '" alt="General Dank" />'
      : '<div class="silhouette">GD</div>';
    set('hero', wrap(
      '<div class="hero-grid">' +
        '<div class="reveal">' +
          '<h1 class="name kin">' + kineticHTML(h.name || 'GENERAL DANK') + '</h1>' +
          '<div class="rotator"><span class="word" id="rotword"></span></div>' +
          '<p class="tagline">' + esc(h.logline || h.tagline || '') + '</p>' +
          '<p class="founder">Founder of <b>' + esc(h.founderOf || 'NEXT REALM') + '</b></p>' +
          '<div class="hero-orn reveal">' + FILIGREE + '</div>' +
          '<div class="btns">' + btns + '</div>' +
          heroStats() +
        '</div>' +
        '<div class="portrait hud reveal">' + portrait +
          '<div class="viewport-bar">TRANSMISSION // GENERAL DANK</div>' +
          '<div class="glasspanel gp1">◇ 7 Divisions online</div>' +
          '<div class="glasspanel gp2">◇ Ecosystem: Next Realm</div>' +
        '</div>' +
      '</div>') +
      '<div class="scroll-hint">Scroll ▸ Act I</div>');
    initRotator(h.rotating || []);
  }

  /* ---------- AUDIENCE ROUTER — everyone finds where they belong ---------- */
  function renderAudiences() {
    var a = C.audiences || {};
    var doors = (a.items || []).map(function (x) {
      return '<button class="door reveal" data-goto="' + esc(x.to) + '" data-intent="' + esc(x.intent || 'default') + '">' +
        '<span class="door-label">' + esc(x.label) + '</span>' +
        '<span class="door-line">' + esc(x.line || '') + '</span>' +
        '<span class="door-go">Enter →</span></button>';
    }).join('');
    set('belong', wrap(kicker(a.kicker || 'Find where you belong.') +
      '<h2 class="h-1 reveal">Who are you?</h2>' +
      '<p class="lead reveal">' + esc(a.sub || '') + '</p>' +
      '<div class="door-grid">' + doors + '</div>'));
  }

  function initRotator(words) {
    if (window.__rot) { clearInterval(window.__rot); window.__rot = null; } // idempotent — renderAll runs twice
    var node = $('rotword'); if (!node || !words.length) return;
    var i = 0;
    node.textContent = words[0];
    if (words.length < 2) return;
    window.__rot = setInterval(function () {
      node.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1), opacity .32s';
      node.style.transform = 'translateY(-100%)'; node.style.opacity = '0';
      setTimeout(function () {
        i = (i + 1) % words.length;
        node.textContent = words[i];
        node.style.transition = 'none'; node.style.transform = 'translateY(100%)';
        // force reflow then settle
        void node.offsetHeight;
        node.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1), opacity .32s';
        node.style.transform = 'translateY(0)'; node.style.opacity = '1';
      }, 320);
    }, 2600);
  }

  /* ---------- BUILD (scroll 2) ---------- */
  function renderBuild() {
    var b = C.build || {};
    var cards = (b.divisions || []).map(function (d) {
      var chips = (d.items || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
      return '<article class="div-card" role="button" tabindex="0" aria-label="' + esc(d.title) + '" ' + bg(d.media) + ' data-cta="' + esc(d.key) + '">' +
        ribbon(d.status) +
        '<span class="dc-tag">' + esc(d.tag || '') + '</span>' +
        '<h3 class="dc-title">' + esc(d.title) + '</h3>' +
        '<div class="dc-items">' + chips + '</div>' +
        '<span class="dc-stat">' + esc(d.stat || '') + '</span>' +
      '</article>';
    }).join('');
    set('build', wrap(
      '<div class="rail-head reveal"><h2 class="h-1">' + esc(b.kicker || 'What do I build?') + '</h2></div>' +
      '<div class="rail">' + cards + '</div>' +
      ctaBand((C.ctas && C.ctas.default) || 'Start a Project', 'default')));
  }

  /* ---------- FEATURED PACKAGES (primary funnel to the marketplace) ---------- */
  function renderFeatured() {
    var m = C.marketplace || {}; var pkgs = (m.packages || []).slice(0, 3);
    if (!pkgs.length) { set('featured', ''); return; }
    var sym = m.symbol || '$';
    function u(x) { return x === 'month' ? '/mo' : x === 'session' ? '/session' : x === 'course' ? 'lifetime' : 'one-time'; }
    var cards = pkgs.map(function (p) {
      var poster = p.poster ? 'style="background-image:url(' + "'" + esc(p.poster) + "'" + ')"' : '';
      return '<a class="pkg reveal" href="/packages#' + esc(p.id) + '" aria-label="' + esc(p.name) + '">' +
        '<div class="pk-poster" ' + poster + '><span class="pk-cat">' + esc(p.category || '') + '</span></div>' +
        '<div class="pk-body"><div class="pk-name">' + esc(p.name) + '</div><div class="pk-tag">' + esc(p.tagline || '') + '</div>' +
        '<div class="pk-foot"><div class="pk-price">' + sym + Number(p.price).toLocaleString() + ' <small>' + u(p.unit) + '</small></div><span class="pk-add">View →</span></div></div></a>';
    }).join('');
    set('featured', wrap(kicker('Marketplace') +
      '<h2 class="h-1 reveal">What you can buy.</h2>' +
      '<p class="lead reveal editorial">Packages, products, courses &amp; content — browse, bundle, and start instantly.</p>' +
      '<div class="shop-grid" style="margin-top:2rem">' + cards + '</div>' +
      '<div class="btns reveal"><a class="btn cta" href="/packages">Explore the full store →</a></div>'));
  }

  /* inline *word* -> gold (no animation, for non-kinetic headings) */
  function markGold(raw) {
    return String(raw || '').split(/(\*[^*]+\*|_[^_]+_)/).map(function (t) {
      if (/^[*_][^*_]+[*_]$/.test(t)) return '<span class="em" style="color:var(--gold);font-style:italic">' + esc(t.slice(1, -1)) + '</span>';
      return esc(t);
    }).join('');
  }
  function heroStats() {
    var st = (C.results && C.results.stats) || [];
    if (!st.length) return '';
    return '<div class="hero-stats reveal">' + st.slice(0, 4).map(function (s) {
      var v = s.text || (s.value + (s.suffix || ''));
      return '<div class="hs"><span class="hs-v">' + esc(v) + '</span><span class="hs-l">' + esc(s.label) + '</span></div>';
    }).join('') + '</div>';
  }
  function renderMarquee() {
    var items = (C.marquee && C.marquee.items) || [];
    if (!items.length) { set('marquee', ''); return; }
    var row = items.map(function (x) { return '<span class="m-item">' + esc(x) + '</span>'; }).join('');
    set('marquee', '<div class="marquee-track">' + row + row + '</div>');
  }
  function renderConcierge() {
    var c = C.concierge || {};
    set('concierge', wrap('<div class="concierge-wrap reveal">' + kicker(c.kicker || 'Not sure where to start?') +
      '<h2 class="c-head">' + markGold(c.headline || 'Tell me what you need.') + '</h2>' +
      '<p class="lead">' + esc(c.sub || '') + '</p>' +
      '<a class="btn cta" href="' + esc(c.href || '#contact') + '">' + esc(c.cta || 'Find my build') + '</a></div>'));
  }

  /* ---------- PROOF (scroll 3) ---------- */
  function posterCard(item, cat) {
    var pimg = item.poster ? 'style="background-image:url(' + "'" + esc(item.poster) + "'" + ')"' : 'style="' + art(item.title) + '"';
    var stack = (item.stack || []).join('|');
    return '<article class="poster" role="button" tabindex="0" aria-label="' + esc(item.title) + '" data-open="1" data-title="' + esc(item.title) + '" data-blurb="' + esc(item.blurb || '') + '" data-cat="' + esc(cat || '') +
      '" data-status="' + esc(item.status || '') + '" data-role="' + esc(item.role || '') + '" data-outcome="' + esc(item.outcome || '') + '" data-stack="' + esc(stack) + '">' +
      ribbon(item.status) +
      '<div class="pimg" ' + pimg + '></div><div class="pfx"></div>' +
      '<div class="pbody"><div class="ptitle">' + esc(item.title) + '</div>' +
      '<div class="pblurb">' + esc(item.blurb || '') + '</div></div></article>';
  }
  function renderRows(id, kick, rows, titleKey, trailer) {
    var blocks = (rows || []).map(function (r) {
      var cat = r[titleKey] || r.title || r.category;
      var items = (r.items || []).map(function (it) { return posterCard(it, cat); }).join('');
      return '<div class="row-block reveal"><div class="row-title">' + esc(cat) + '</div><div class="rail">' + items + '</div></div>';
    }).join('');
    set(id, wrap('<h2 class="h-1 reveal" style="margin-bottom:2rem">' + esc(kick) + '</h2>' + blocks + (trailer || '')));
  }
  function renderProof() { var p = C.proof || {}; renderRows('proof', p.kicker || "Things we've built.", p.rows, 'title', ctaBand((C.ctas && C.ctas.default) || 'Start a Project', 'default')); }

  /* ---------- WHO (timeline) ---------- */
  function renderWho() {
    var w = C.who || {};
    var items = (w.timeline || []).map(function (t) {
      return '<div class="tl-item reveal"><div class="tl-year">' + esc(t.year) + '</div><div class="tl-label">' + esc(t.label) + '</div></div>';
    }).join('');
    set('who', wrap(kicker(w.kicker || 'Who is General Dank?') +
      '<h2 class="h-mega reveal">The path.</h2><div class="timeline">' + items + '</div>'));
  }

  /* ---------- NEXT REALM ---------- */
  function renderNextRealm() {
    var nr = C.nextRealm || {};
    var nodes = (nr.companies || []).map(function (c) {
      return '<a class="node reveal" href="' + esc(c.href || '#') + '"><div class="n-name"><span class="n-dot"></span>' + esc(c.name) + '</div><div class="n-blurb">' + esc(c.blurb || '') + '</div></a>';
    }).join('');
    set('next-realm', wrap(kicker(nr.kicker || 'NEXT REALM') +
      '<h2 class="h-mega kin">' + kineticHTML(nr.statement || '') + '</h2>' +
      '<div class="node-grid">' + nodes + '</div>' +
      ctaBand((C.ctas && C.ctas.default) || 'Start a Project', 'default')));
  }

  /* ---------- ECOSYSTEM MAP ---------- */
  function renderEcosystem() {
    var e = C.ecosystem || {};
    var pillars = (e.pillars || []).map(function (p) {
      var lis = (p.children || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
      return '<div class="eco-pillar reveal"><h4>' + esc(p.name) + '</h4><ul>' + lis + '</ul></div>';
    }).join('');
    var prods = (e.products || []).map(function (p) { return '<span class="chip">' + esc(p) + '</span>'; }).join('');
    set('ecosystem', wrap(kicker(e.kicker || 'Everything We Build') +
      '<div class="eco"><div class="eco-root reveal">' + esc(e.root || 'NEXT REALM') + '</div>' +
      '<div class="eco-pillars">' + pillars + '</div>' +
      '<div class="reveal" style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;margin-top:.6rem">' + prods + '</div></div>'));
  }

  /* ---------- PRODUCTS ---------- */
  function renderProducts() {
    var p = C.products || {};
    var cards = (p.items || []).map(function (it, i) {
      var pp = it.poster ? bg(it.poster) : 'style="' + art(it.name) + '"';
      return '<article class="prod reveal" role="button" tabindex="0" aria-label="' + esc(it.name) + '" data-prod="' + i + '">' +
        ribbon(it.status) +
        '<div class="p-poster" ' + pp + '>' + (it.poster ? '' : '<div class="pm">' + esc(it.name) + '</div>') + '</div>' +
        '<div class="p-meta"><div class="p-sub">' + esc(it.subtitle || '') + '</div>' +
        '<div class="p-name">' + esc(it.name) + '</div>' +
        '<div class="p-over">' + esc(it.overview || '') + '</div></div></article>';
    }).join('');
    set('products', wrap(kicker(p.kicker || 'Products') +
      '<h2 class="h-1 reveal" style="margin-bottom:.4rem">Everything is a product.</h2>' +
      '<div class="prod-grid">' + cards + '</div>' +
      ctaBand((C.ctas && C.ctas.software) || 'Start My Platform', 'software')));
  }

  /* ---------- SERVICES ---------- */
  function renderServices() {
    var s = C.services || {};
    var cards = (s.universes || []).map(function (u, i) {
      var lis = (u.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      return '<div class="uni reveal"><span class="u-num">' + ('0' + (i + 1)).slice(-2) + '</span><h3>' + esc(u.title) + '</h3>' +
        (u.price ? '<div class="u-price">' + esc(u.price) + '</div>' : '') +
        '<div class="u-blurb">' + esc(u.blurb || '') + '</div><ul>' + lis + '</ul></div>';
    }).join('');
    set('services', wrap(kicker(s.kicker || 'Services') +
      '<h2 class="h-1 reveal" style="margin-bottom:.4rem">Four universes.</h2>' +
      '<div class="uni-grid">' + cards + '</div>'));
  }

  /* ---------- OPERATORS ---------- */
  function renderOperators() {
    var o = C.operators || {};
    var cards = (o.roster || []).map(function (op, i) {
      var portrait = op.portrait ? '<div class="op-portrait" ' + bg(op.portrait) + '></div>' : '<div class="op-silh">' + esc((op.name || '?').slice(0, 2).toUpperCase()) + '</div>';
      var proj = (op.projects || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      var skills = (op.skills || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      return '<div class="op reveal" role="button" tabindex="0" aria-label="' + esc(op.name) + ' — flip card" data-op="' + i + '"><div class="op-inner">' +
        '<div class="op-face op-front' + (op.founder ? ' founder' : '') + '">' +
          '<span class="op-rank">' + esc(op.rank || '') + '</span>' + portrait +
          '<div class="op-name">' + esc(op.name) + '</div><div class="op-role">' + esc(op.role || '') + '</div></div>' +
        '<div class="op-face op-back">' +
          '<h4>' + esc(op.name) + '</h4>' +
          '<div class="op-line"><b>Power.</b> ' + esc(op.power || '') + '</div>' +
          '<div class="op-line"><b>Mission.</b> ' + esc(op.mission || '') + '</div>' +
          (proj ? '<div class="op-line"><b>Projects</b></div><div class="op-tags">' + proj + '</div>' : '') +
          (skills ? '<div class="op-line"><b>Skills</b></div><div class="op-tags">' + skills + '</div>' : '') +
          '<div class="op-mentor">Mentored by ' + esc(op.mentoredBy || 'General Dank') + '</div></div>' +
      '</div></div>';
    }).join('');
    set('operators', wrap(kicker(o.kicker || 'Operators') +
      '<h2 class="h-1 reveal">' + esc(o.intro || 'The collective.') + '</h2>' +
      '<div class="op-grid">' + cards + '</div>' +
      ctaBand((C.ctas && C.ctas.operators) || 'Join the Operator Network', 'operators')));
  }

  /* ---------- PROJECTS ---------- */
  function renderProjects() { var p = C.projects || {}; renderRows('projects', p.kicker || 'Projects', p.rows, 'category'); }

  /* ---------- RESULTS ---------- */
  function renderResults() {
    var r = C.results || {};
    var cards = (r.stats || []).map(function (s) {
      var display = s.text || (s.value + (s.suffix || ''));
      var num = s.text ? '' : ' data-count="' + s.value + '" data-suffix="' + esc(s.suffix || '') + '"';
      return '<div class="res reveal"><div class="r-val"' + num + '>' + esc(display) + '</div><div class="r-label">' + esc(s.label) + '</div></div>';
    }).join('');
    set('results', wrap(kicker(r.kicker || 'Results') +
      '<div class="res-grid">' + cards + '</div>' +
      ctaBand((C.ctas && C.ctas.default) || 'Start a Project', 'default')));
  }

  /* ---------- VISION ---------- */
  function renderVision() {
    var v = C.vision || {};
    var road = (v.roadmap || []).map(function (n) {
      return '<div class="road-node reveal"><div class="rn-year">' + esc(n.year) + '</div><div class="rn-label">' + esc(n.label) + '</div></div>';
    }).join('');
    set('vision', wrap(kicker(v.kicker || 'Vision') +
      '<h2 class="h-mega kin">' + kineticHTML(v.headline || '') + '</h2>' +
      '<div class="road">' + road + '</div>' +
      ctaBand((C.ctas && C.ctas.vision) || 'Build the Future With Us', 'vision')));
  }

  /* ---------- COMMAND CENTER ---------- */
  function renderCommand() {
    var c = C.command || {};
    function panel(title, arr, cls) {
      var lis = (arr || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      return '<div class="cc-panel hud reveal ' + (cls || '') + '"><h4><span class="live"></span>' + esc(title) + '</h4><ul>' + lis + '</ul></div>';
    }
    set('command', '<div class="scanlines"></div><div class="radar"></div>' + wrap(kicker(c.kicker || 'Command Center') +
      '<h2 class="h-1 reveal">' + esc(c.subtitle || 'The bridge.') + '</h2>' +
      '<div class="cc-bar reveal">' +
        '<span class="cc-clock" id="ccClock">--:--:-- UTC</span>' +
        '<span class="cc-signal" id="ccSignal"></span>' +
        '<span class="cc-status"><span class="live"></span> ALL SYSTEMS ONLINE</span>' +
      '</div>' +
      '<div class="cc-grid">' +
        panel('Current Projects', c.currentProjects) +
        panel('AI Builds', c.aiBuilds) +
        panel('Latest Commits', c.commits, 'commits') +
        panel('Operators Online', c.operatorsOnline) +
        panel('Roadmap', c.roadmap) +
      '</div>'));
    initCommandLive(c.signals);
  }

  function initCommandLive(signals) {
    if (window.__ccT) clearInterval(window.__ccT);
    if (window.__ccS) clearInterval(window.__ccS);
    var clock = $('ccClock');
    function tick() { if (clock) clock.textContent = new Date().toISOString().slice(11, 19) + ' UTC'; }
    tick(); window.__ccT = setInterval(tick, 1000);
    var sig = $('ccSignal'), arr = signals || [], i = 0;
    function next() { if (!sig || !arr.length) return; sig.style.opacity = '0'; setTimeout(function () { sig.textContent = '▸ ' + arr[i % arr.length]; i++; sig.style.opacity = '1'; }, 220); }
    if (arr.length) { next(); window.__ccS = setInterval(next, 2600); }
  }

  /* ---------- CONTACT ---------- */
  function renderContact() {
    var ct = C.contact || {};
    var links = '';
    if (ct.bookCall) links += linkRow('Book Strategy Call', ct.bookCall);
    if (ct.email) links += linkRow('Email', 'mailto:' + ct.email, ct.email);
    if (ct.discord) links += linkRow('Discord', ct.discord);
    if (ct.linkedin) links += linkRow('LinkedIn', ct.linkedin);
    set('contact', wrap(kicker('Contact') +
      '<h2 class="h-mega reveal">' + esc(ct.headline || 'Ready to build?') + '</h2>' +
      '<p class="lead reveal">' + esc(ct.sub || '') + '</p>' +
      (ct.note ? '<p class="reveal" style="color:var(--gold);font-family:var(--hud);font-size:.82rem;letter-spacing:.02em;max-width:46ch">' + esc(ct.note) + '</p>' : '') +
      '<div class="contact-grid">' +
        '<div class="reveal"><div class="contact-links">' + links + '</div></div>' +
        '<form class="form reveal" id="contactForm" aria-label="Contact General Dank">' +
          '<input name="name" placeholder="Name" aria-label="Your name" autocomplete="name" />' +
          '<input name="email" type="email" placeholder="Email" aria-label="Your email" autocomplete="email" required />' +
          '<select name="intent" aria-label="What do you need?">' +
            '<option value="">What do you need?</option>' +
            '<option>Marketing / Growth</option><option>Software / Platform</option>' +
            '<option>AI Workforce</option><option>Game / World</option>' +
            '<option>Operator Network</option><option>Investment / Partnership</option>' +
          '</select>' +
          '<textarea name="message" aria-label="Your message" placeholder="Tell me about your company, project, or future."></textarea>' +
          '<button class="btn primary" type="submit">Send Transmission</button>' +
          '<div class="form-msg" id="formMsg"></div>' +
        '</form>' +
      '</div>'));
    var f = $('contactForm');
    if (f) f.addEventListener('submit', submitContact);
  }
  function linkRow(label, href, sub) {
    return '<a href="' + esc(href) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span><span class="muted">' + esc(sub || '→') + '</span></a>';
  }
  function submitContact(e) {
    e.preventDefault();
    var f = e.target, msg = $('formMsg');
    var data = { name: f.name.value, email: f.email.value, intent: f.intent.value, message: f.message.value, source: location.href };
    msg.textContent = 'Transmitting…'; msg.style.color = 'var(--muted)';
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function () { msg.style.color = 'var(--emerald)'; msg.textContent = 'Received. General Dank will be in touch.'; f.reset(); })
      .catch(function () { msg.style.color = 'var(--gold)'; msg.textContent = 'Could not send — email ' + ((C.contact && C.contact.email) || '') + ' directly.'; });
  }

  /* ---------- FOOTER ---------- */
  function renderFooter() {
    var y = '2026';
    set('footer', '<div class="f-brand">GENERAL DANK</div>' +
      '<div class="virgil-tag">“GENERAL&nbsp;DANK” <b>c/o NEXT REALM INTERACTIVE</b> — EST. 2026</div>' +
      '<div>© ' + y + ' · <a href="/admin">Command</a></div>');
  }

  /* ---------- interactions: overlay, flips, CTAs, counters, reveals ---------- */
  function openOverlay(html) {
    var ov = $('overlay'); if (!ov) return;
    window.__ovReturn = document.activeElement;
    ov.querySelector('.overlay-inner').innerHTML = '<button class="ov-close" aria-label="close">×</button>' + html;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var cb = ov.querySelector('.ov-close'); if (cb) setTimeout(function () { try { cb.focus(); } catch (e) {} }, 40);
  }
  function closeOverlay() {
    var ov = $('overlay'); if (!ov) return;
    ov.classList.remove('open', 'cinema'); ov.setAttribute('aria-hidden', 'true');
    if (window.__ovReturn && window.__ovReturn.focus) try { window.__ovReturn.focus(); } catch (e) {}
  }

  /* cinematic full-screen case-study takeover */
  function openCinema(it) {
    var ov = $('overlay'); if (!ov) return;
    ov.classList.add('cinema');
    function spec(k, v) { return v ? '<div class="ov-spec"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>' : ''; }
    var specs = spec('Sector', it.cat) + spec('Status', it.status) + spec('Role', it.role);
    var stackTags = (it.stack && it.stack.length)
      ? '<div class="ov-section"><h5>Stack</h5><div class="ov-tags">' + it.stack.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div></div>'
      : '<div class="ov-section"><h5>Sector</h5><div class="ov-tags"><span>' + esc(it.cat || 'Next Realm') + '</span><span>Cloudflare edge</span><span>Content-driven</span></div></div>';
    var outcome = it.outcome ? '<div class="ov-section"><h5>Outcome</h5><p class="ov-outcome">' + esc(it.outcome) + '</p></div>' : '';
    openOverlay(
      '<div class="cinema-banner" style="' + art(it.title) + '"><span class="cinema-cat">' + esc(it.cat || 'Project') + '</span><h3>' + esc(it.title) + '</h3></div>' +
      '<div class="ov-section"><p>' + esc(it.blurb || 'A build from the Next Realm ecosystem.') + '</p></div>' +
      (specs ? '<div class="ov-specs">' + specs + '</div>' : '') +
      outcome + stackTags +
      '<div class="ov-section"><button class="btn cta" data-cta="default">' + esc((C.ctas && C.ctas.default) || 'Start a Project') + '</button></div>');
  }

  function productOverlay(i) {
    var it = (C.products && C.products.items && C.products.items[i]) || null; if (!it) return;
    function sec(title, arr) { if (!arr || !arr.length) return ''; return '<div class="ov-section"><h5>' + esc(title) + '</h5><div class="ov-tags">' + arr.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>'; }
    openOverlay('<div class="ov-sub">' + esc(it.subtitle || '') + '</div><h3>' + esc(it.name) + '</h3>' +
      '<div class="ov-section"><p>' + esc(it.overview || '') + '</p></div>' +
      sec('Features', it.features) + sec('Roadmap', it.roadmap) + sec('Technology', it.technology) +
      (it.revenue ? '<div class="ov-section"><h5>Model</h5><p>' + esc(it.revenue) + '</p></div>' : '') +
      '<div class="ov-section"><button class="btn cta" data-cta="software">' + esc((C.ctas && C.ctas.software) || 'Start My Platform') + '</button></div>');
  }

  function setIntent(intent) {
    var sel = document.querySelector('#contactForm select');
    var map = { marketing: 'Marketing / Growth', software: 'Software / Platform', ai: 'AI Workforce', games: 'Game / World', operators: 'Operator Network', vision: 'Investment / Partnership' };
    if (sel && map[intent]) sel.value = map[intent];
  }
  function ctaToContact(intent) {
    setIntent(intent);
    closeOverlay();
    var el = $('contact'); if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function bindInteractions() {
    document.addEventListener('click', function (e) {
      var door = e.target.closest('[data-goto]');
      if (door) { var g = door.getAttribute('data-goto') || ''; if (g.charAt(0) === '/') { location.href = g; return; } setIntent(door.getAttribute('data-intent')); var t = $(g.replace('#', '')); if (t) t.scrollIntoView({ behavior: 'smooth' }); return; }
      var cta = e.target.closest('[data-cta]');
      if (cta) { ctaToContact(cta.getAttribute('data-cta')); return; }
      var prod = e.target.closest('[data-prod]');
      if (prod) { productOverlay(+prod.getAttribute('data-prod')); return; }
      var open = e.target.closest('[data-open]');
      if (open) {
        openCinema({
          title: open.getAttribute('data-title'), blurb: open.getAttribute('data-blurb'), cat: open.getAttribute('data-cat'),
          status: open.getAttribute('data-status'), role: open.getAttribute('data-role'), outcome: open.getAttribute('data-outcome'),
          stack: (open.getAttribute('data-stack') || '').split('|').filter(Boolean),
        });
        return;
      }
      var op = e.target.closest('[data-op]');
      if (op) { op.classList.toggle('flipped'); return; }
      if (e.target.closest('.ov-close') || e.target.id === 'overlay') { closeOverlay(); return; }
      var tog = e.target.closest('.nav-toggle');
      if (tog) { var nv = $('nav'); nv.classList.toggle('open'); tog.setAttribute('aria-expanded', nv.classList.contains('open') ? 'true' : 'false'); return; }
      var navlink = e.target.closest('.nav .links a');
      if (navlink) { $('nav').classList.remove('open'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeOverlay(); return; }
      if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && e.target && e.target.matches && e.target.matches('.poster,.div-card,.op,.prod')) { e.preventDefault(); e.target.click(); }
    });
  }

  /* reveal on scroll */
  function initReveals() {
    var els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (n) { io.observe(n); });
  }

  /* animated counters */
  function initCounters() {
    var nodes = document.querySelectorAll('[data-count]');
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var n = en.target, target = +n.getAttribute('data-count'), suf = n.getAttribute('data-suffix') || '';
        var t0 = null;
        function step(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / 1400, 1); var e = 1 - Math.pow(1 - p, 3); n.textContent = Math.round(target * e) + suf; if (p < 1) requestAnimationFrame(step); else n.classList.add('slam'); }
        requestAnimationFrame(step); io.unobserve(n);
      });
    }, { threshold: 0.4 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* nav scrolled state */
  function initChrome() {
    var nav = $('nav');
    function onScroll() { if (window.scrollY > 40) nav.classList.add('scrolled'); else nav.classList.remove('scrolled'); }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- cinematic modules (idempotent · try-wrapped · reduced-motion-safe) ---------- */
  function initKineticHeadlines() {
    var els = document.querySelectorAll('.kin:not([data-kin])');
    els.forEach(function (el) { el.setAttribute('data-kin', '1'); });
    if (prefersReduced() || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.2 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initTitleCards() {
    var els = document.querySelectorAll('.title-card:not([data-tc]), .sec-orn:not([data-tc])');
    els.forEach(function (el) { el.setAttribute('data-tc', '1'); });
    if (prefersReduced() || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.3 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initParallax() {
    if (window.__pfx) return; window.__pfx = true;
    if (prefersReduced()) return;
    addEventListener('scroll', function () {
      var hero = $('hero'); if (!hero) return;
      var r = hero.getBoundingClientRect(); if (r.bottom < 0) return;
      var y = window.scrollY || 0;
      var name = hero.querySelector('.name'); if (name) name.style.transform = 'translate3d(0,' + (y * 0.12) + 'px,0)';
    }, { passive: true });
  }

  function initTilt() {
    if (prefersReduced()) return;
    var cards = document.querySelectorAll('.op:not([data-tilt])');
    cards.forEach(function (card) {
      card.setAttribute('data-tilt', '1');
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'rotateY(' + (px * 8) + 'deg) rotateX(' + (-py * 8) + 'deg)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  function initIdent() {
    if (window.__ident) return; window.__ident = true;
    var boot = $('boot');
    function reveal() { document.body.classList.add('booted'); }
    if (prefersReduced() || sessionStorage.getItem('gd_booted')) { if (boot) boot.classList.add('gone'); reveal(); return; }
    try { sessionStorage.setItem('gd_booted', '1'); } catch (e) {}
    var sub = boot && boot.querySelector('.boot-sub'); if (sub) sub.textContent = 'NEXT REALM INTERACTIVE // PRESENTS';
    setTimeout(function () { if (boot) boot.classList.add('gone'); reveal(); }, 1700);
  }

  function initStickyCTA() {
    if (window.__sticky) return; window.__sticky = true;
    var cta = $('stickyCta'), hero = $('hero'); if (!cta || !hero) return;
    if (!('IntersectionObserver' in window)) { cta.classList.add('show'); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { cta.classList.toggle('show', !e.isIntersecting); }); }, { threshold: 0 });
    io.observe(hero);
  }

  function initScrollProgress() {
    if (window.__sp) return; window.__sp = true;
    var bar = document.querySelector('.scroll-prog'); if (!bar) return;
    addEventListener('scroll', function () {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    }, { passive: true });
  }

  /* ---------- render everything ---------- */
  function renderAll() {
    applyTheme(C.theme);
    tryRender(renderNav); tryRender(renderHero); tryRender(renderMarquee); tryRender(renderFeatured); tryRender(renderProof);
    tryRender(renderAudiences); tryRender(renderBuild);
    tryRender(renderWho); tryRender(renderNextRealm); tryRender(renderEcosystem); tryRender(renderProducts);
    tryRender(renderServices); tryRender(renderOperators); tryRender(renderProjects); tryRender(renderResults);
    tryRender(renderVision); tryRender(renderConcierge); tryRender(renderCommand); tryRender(renderContact); tryRender(renderFooter);
    tryRender(decorateTitleCards);
    initReveals(); initCounters();
    tryRender(initTitleCards); tryRender(initKineticHeadlines); tryRender(initParallax); tryRender(initTilt);
  }

  function boot() {
    renderAll();
    bindInteractions();
    initChrome();
    tryRender(initIdent); tryRender(initStickyCTA); tryRender(initScrollProgress);
    // upgrade from live merged config (defaults + D1 overrides)
    fetch('/api/config', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (live) { if (live && typeof live === 'object') { C = live; window.__NRC__ = live; renderAll(); } })
      .catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
