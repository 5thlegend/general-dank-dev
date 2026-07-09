/* ============================================================
   GENERAL DANK // BLACKSITE Ω · app.js
   ------------------------------------------------------------
   Renders the classified facility from the content model.
   Instant first paint from window.__NRC__ (fallback), then
   upgrades from GET /api/config (defaults merged w/ D1 overrides).
   Every section render is isolated — one failure never blanks
   the facility (additive + gated doctrine).

   Systems: boot sequence · clearance HUD ladder · VECTOR AI ·
   command console (~) · Konami easter egg. Commerce + contact
   wiring is untouched (contact → /api/contact; the Armory funnels
   to /packages where the live PayPal flow lives).
   ============================================================ */
(function () {
  'use strict';

  /* ---------- tiny DOM helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(id) { return document.getElementById(id); }
  function set(id, html) { var n = $(id); if (n) n.innerHTML = html; }
  function bg(url) { return url ? 'style="background-image:url(' + "'" + esc(url) + "'" + ')"' : ''; }
  function wrap(inner) { return '<div class="wrap">' + inner + '</div>'; }
  function tryRender(fn) { try { fn(); } catch (e) { console.log('render_error', e && e.message); } }
  function prefersReduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var C = window.__NRC__ || {};

  /* classification → semantic color class */
  function classColor(c) {
    var s = String(c || '').toUpperCase();
    if (/OMEGA/.test(s)) return 'violet';
    if (/TOP SECRET|CRITICAL/.test(s)) return 'red';
    if (/RESTRICTED/.test(s)) return 'cyan';
    return 'amber';
  }

  /* ---------- procedural art fallback (deterministic, on-brand) ---------- */
  function hashn(str) { var h = 0, s = String(str || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  var ART = [['#8A6BFF', '#5FD0FF'], ['#5FD0FF', '#37F5A5'], ['#8A6BFF', '#FFC24B'], ['#37F5A5', '#5FD0FF'], ['#FF3B47', '#8A6BFF'], ['#FFC24B', '#8A6BFF']];
  function art(seed) {
    var p = ART[hashn(seed) % ART.length];
    return 'background:radial-gradient(85% 75% at 28% 12%,' + p[0] + '55,transparent 60%),' +
      'radial-gradient(75% 70% at 82% 95%,' + p[1] + '33,transparent 60%),linear-gradient(160deg,#0d1016,#050506)';
  }

  /* ---------- kinetic headline builder (trusted fields only) ----------
     *word* -> hollow outline word · _word_ -> accent word. Content is
     esc()'d before insertion, so markers only add CSS classes (no XSS). */
  function kineticHTML(raw) {
    return String(raw || '').split(/\s+/).filter(Boolean).map(function (w, i) {
      var cls = '';
      if (/^\*[\s\S]+\*$/.test(w)) { cls = 'outline'; w = w.slice(1, -1); }
      else if (/^_[\s\S]+_$/.test(w)) { cls = 'em'; w = w.slice(1, -1); }
      return '<span class="kw" style="transition-delay:' + (i * 60) + 'ms"><span class="kw-i ' + cls + '">' + esc(w) + '</span></span>';
    }).join(' ');
  }
  function markAccent(raw) {
    return String(raw || '').split(/(\*[^*]+\*|_[^_]+_)/).map(function (t) {
      if (/^[*_][^*_]+[*_]$/.test(t)) return '<span class="em">' + esc(t.slice(1, -1)) + '</span>';
      return esc(t);
    }).join('');
  }

  function kicker(t) { return '<span class="kicker reveal">' + esc(t) + '</span>'; }

  /* cart count from localStorage (kept in sync with marketplace.js 'nr_cart') */
  function cartCountLS() { try { var c = JSON.parse(localStorage.getItem('nr_cart') || '{}'); return Object.keys(c.items || {}).reduce(function (a, k) { return a + c.items[k]; }, 0); } catch (e) { return 0; } }

  /* ---------- theme injection (palette-driven) ---------- */
  function applyTheme(t) {
    if (!t) return;
    var r = document.documentElement.style;
    var map = { spaceBlack: '--space-black', charcoal: '--charcoal', platinum: '--platinum', violet: '--violet', cyan: '--cyan', emerald: '--emerald', gold: '--gold', red: '--red', void: '--void' };
    Object.keys(map).forEach(function (k) { if (t[k]) r.setProperty(map[k], t[k]); });
  }

  /* ---------- CTA band ---------- */
  function ctaBand(text, intent) {
    return '<div class="cta-band reveal"><p>' + esc(text) + '</p>' +
      '<button class="btn cta" data-cta="' + esc(intent || 'default') + '">' + esc(text) + '</button></div>';
  }
  function ribbon(status) {
    if (!status) return '';
    var s = String(status).toUpperCase();
    var cls = /LIVE|ACTIVE|ONLINE|CORE|DEPLOYABLE|POPULAR/.test(s) ? 'live' : 'gold';
    return '<span class="ribbon ' + cls + '">' + esc(status) + '</span>';
  }

  /* ---------- section slate cards (classified sector headers) ---------- */
  var SLATE = {
    capabilities: ['01', 'CAPABILITIES', 'Deployable classified technologies.'],
    operations: ['02', 'OPERATIONS ARCHIVE', 'Declassified mission files.'],
    armory: ['03', 'THE ARMORY', 'Requisition & deploy assets.'],
    personnel: ['04', 'PERSONNEL', 'Cleared operators on file.'],
    control: ['05', 'MISSION CONTROL', 'Live facility telemetry.'],
    vision: ['06', 'OMEGA DIRECTIVE', 'The twenty-year trajectory.'],
    contact: ['07', 'AUTHORIZATION', 'Transmit your mission dossier.'],
  };
  function slate(id) {
    var s = SLATE[id]; if (!s) return '';
    return '<div class="sector-slate reveal"><span class="ss-cross"></span><span class="ss-num">' + s[0] + '</span>' +
      '<div class="ss-meta"><span class="ss-label">LEVEL ' + s[0].replace(/^0/, '') + ' // ' + esc(s[1]) + '</span>' +
      '<span class="ss-log">' + esc(s[2]) + '</span></div><span class="ss-lock">◈ CLEARED</span></div>';
  }

  /* ---------- NAV ---------- */
  function renderNav() {
    var n = C.nav || {};
    var links = (n.links || []).map(function (l) { return '<a href="' + esc(l.href) + '">' + esc(l.label) + '</a>'; }).join('');
    links += '<button class="cart-pill nav-cart" id="cartBtn" aria-label="view cart">Cart <span class="count" id="cartCount">' + cartCountLS() + '</span></button>';
    links += '<a class="btn cta" href="#contact" data-cta="default">Request Clearance</a>';
    set('nav',
      '<a class="brand" href="#hero"><span class="brand-dot"></span>' + esc(n.brand || 'BLACKSITE Ω') + '</a>' +
      '<button class="nav-toggle" aria-label="menu" aria-expanded="false" aria-controls="nav">☰</button>' +
      '<nav class="links">' + links + '</nav>');
  }

  /* ---------- LEVEL 0 — SECURITY CHECKPOINT ---------- */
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
      '<div class="checkpoint">' +
        '<div class="cp-topbar reveal">' +
          '<span class="cp-tag">' + esc(h.facility || 'BLACKSITE Ω') + '</span>' +
          '<span class="cp-status"><span class="live"></span> STATUS: STANDBY</span>' +
          '<span class="cp-level">SECURITY LEVEL <b>0</b></span>' +
        '</div>' +
        '<div class="hero-grid">' +
          '<div class="reveal">' +
            (h.badge ? '<span class="hero-badge">' + esc(h.badge) + '</span>' : '') +
            '<h1 class="name kin">' + kineticHTML(h.name || 'GENERAL DANK') + '</h1>' +
            '<div class="rotator"><span class="word" id="rotword"></span></div>' +
            '<p class="tagline">' + esc(h.logline || h.tagline || '') + '</p>' +
            (h.warning ? '<div class="cp-warn reveal"><span class="cp-warn-i">⚠</span><span>' + esc(h.warning) + '</span></div>' : '') +
            '<p class="founder">Founder of <b>' + esc(h.founderOf || 'NEXT REALM') + '</b></p>' +
            '<div class="btns">' + btns + '</div>' +
            heroStats() +
          '</div>' +
          '<div class="portrait hud reveal">' + portrait +
            '<div class="scan-sweep"></div>' +
            '<div class="viewport-bar">SURVEILLANCE // SUBJECT: GENERAL DANK</div>' +
            '<div class="glasspanel gp1">◇ BIOMETRIC LOCK</div>' +
            '<div class="glasspanel gp2">◇ THREAT: UNKNOWN</div>' +
          '</div>' +
        '</div>' +
      '</div>') +
      '<div class="scroll-hint">Scroll ▾ Increase clearance</div>');
    initRotator(h.rotating || []);
  }

  function heroStats() {
    var st = (C.results && C.results.stats) || [];
    if (!st.length) return '';
    return '<div class="hero-stats reveal">' + st.slice(0, 4).map(function (s) {
      var v = s.text || (s.value + (s.suffix || ''));
      return '<div class="hs"><span class="hs-v">' + esc(v) + '</span><span class="hs-l">' + esc(s.label) + '</span></div>';
    }).join('') + '</div>';
  }

  function initRotator(words) {
    if (window.__rot) { clearInterval(window.__rot); window.__rot = null; }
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
        void node.offsetHeight;
        node.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1), opacity .32s';
        node.style.transform = 'translateY(0)'; node.style.opacity = '1';
      }, 320);
    }, 2600);
  }

  function renderMarquee() {
    var items = (C.marquee && C.marquee.items) || [];
    if (!items.length) { set('marquee', ''); return; }
    var row = items.map(function (x) { return '<span class="m-item">' + esc(x) + '</span>'; }).join('');
    set('marquee', '<div class="marquee-track">' + row + row + '</div>');
  }

  /* ---------- LEVEL 1 — CAPABILITIES (classified projects) ---------- */
  function renderCapabilities() {
    var cap = C.capabilities || {};
    var cards = (cap.projects || []).map(function (p) {
      var col = classColor(p.classification);
      var chips = (p.capabilities || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
      return '<article class="cap-card reveal ' + col + '" role="button" tabindex="0" aria-label="' + esc(p.code) + '" data-cta="' + esc(p.intent || 'default') + '" ' + bg(p.media) + '>' +
        '<div class="cap-scrim"></div>' +
        '<div class="cap-top"><span class="cap-class ' + col + '">' + esc(p.classification || 'CLASSIFIED') + '</span>' +
          '<span class="cap-readi">' + esc(p.readiness || 'DEPLOYABLE') + '</span></div>' +
        '<div class="cap-body">' +
          '<span class="cap-code">' + esc(p.code || '') + '</span>' +
          '<h3 class="cap-name">' + esc(p.name || '') + '</h3>' +
          '<p class="cap-blurb">' + esc(p.blurb || '') + '</p>' +
          '<div class="cap-chips">' + chips + '</div>' +
          '<div class="cap-metrics">' +
            '<span><i>THREAT</i><b class="' + col + '">' + esc(p.threat || '—') + '</b></span>' +
            '<span><i>SUCCESS</i><b>' + esc(p.success || '—') + '</b></span>' +
            '<span class="cap-req">REQUISITION →</span>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    set('capabilities', slate('capabilities') + wrap(
      kicker(cap.kicker || 'Clearance Level 1 // Capabilities') +
      '<h2 class="h-1 reveal scan">' + esc(cap.intro || 'Four classified technologies.') + '</h2>' +
      '<div class="cap-grid">' + cards + '</div>'));
  }

  /* ---------- LEVEL 2 — CLASSIFIED OPERATIONS ARCHIVE ---------- */
  function posterCard(item, cat) {
    var pimg = item.poster ? 'style="background-image:url(' + "'" + esc(item.poster) + "'" + ')"' : 'style="' + art(item.title) + '"';
    var stack = (item.stack || []).join('|');
    return '<article class="poster" role="button" tabindex="0" aria-label="' + esc(item.title) + '" data-open="1" data-title="' + esc(item.title) + '" data-blurb="' + esc(item.blurb || '') + '" data-cat="' + esc(cat || '') +
      '" data-status="' + esc(item.status || '') + '" data-role="' + esc(item.role || '') + '" data-outcome="' + esc(item.outcome || '') + '" data-stack="' + esc(stack) + '">' +
      ribbon(item.status) +
      '<div class="pimg" ' + pimg + '></div><div class="pfx"></div>' +
      '<div class="p-file">CLASSIFIED</div>' +
      '<div class="pbody"><div class="ptitle">' + esc(item.title) + '</div>' +
      '<div class="pblurb">' + esc(item.blurb || '') + '</div></div></article>';
  }
  function renderOperations() {
    var p = C.proof || {};
    var idx = 40;
    var blocks = (p.rows || []).map(function (r) {
      var cat = r.title || r.category;
      var items = (r.items || []).map(function (it) { idx++; return posterCard(it, 'MISSION ' + idx + ' · ' + cat); }).join('');
      return '<div class="row-block reveal"><div class="row-title">' + esc(cat) + '</div><div class="rail">' + items + '</div></div>';
    }).join('');
    set('operations', slate('operations') + wrap(
      kicker(p.kicker || 'Clearance Level 2 // Operations Archive') +
      '<h2 class="h-1 reveal scan" style="margin-bottom:2rem">Declassified.</h2>' + blocks +
      ctaBand((C.ctas && C.ctas.default) || 'Transmit Mission', 'default')));
  }

  /* ---------- LEVEL 3 — THE ARMORY (deployment funnel) ---------- */
  function renderArmory() {
    var m = C.marketplace || {}; var pkgs = (m.packages || []).slice(0, 3);
    if (!pkgs.length) { set('armory', ''); return; }
    var sym = m.symbol || '$';
    function u(x) { return x === 'month' ? '/mo' : x === 'session' ? '/session' : x === 'course' ? 'lifetime' : 'one-time'; }
    var cards = pkgs.map(function (p) {
      var poster = p.poster ? 'style="background-image:url(' + "'" + esc(p.poster) + "'" + ')"' : '';
      return '<article class="pkg reveal">' +
        ribbon(p.status) +
        '<a class="pk-posterlink" href="/packages#' + esc(p.id) + '" aria-label="' + esc(p.name) + ' — view details">' +
          '<div class="pk-poster" ' + poster + '><span class="pk-cat">' + esc(p.category || '') + '</span></div></a>' +
        '<div class="pk-body"><div class="pk-name">' + esc(p.name) + '</div><div class="pk-tag">' + esc(p.tagline || '') + '</div>' +
        '<div class="pk-price">' + sym + Number(p.price).toLocaleString() + ' <small>' + u(p.unit) + '</small></div>' +
        '<div class="pk-actions">' +
          '<button class="pk-add" data-add="' + esc(p.id) + '">Add to cart</button>' +
          '<button class="pk-buy" data-buy="' + esc(p.id) + '">Buy now →</button>' +
        '</div></div></article>';
    }).join('');
    set('armory', slate('armory') + wrap(
      kicker(m.kicker || 'The Armory') +
      '<h2 class="h-1 reveal scan">' + markAccent(m.headline || 'Every asset is deployable.') + '</h2>' +
      '<p class="lead reveal">' + esc(m.sub || '') + ' Products &amp; services — add to cart or buy in one click.</p>' +
      '<div class="shop-grid" style="margin-top:2rem">' + cards + '</div>' +
      '<div class="btns reveal"><a class="btn ghost" href="/packages">Browse the full Armory →</a></div>'));
  }

  /* ---------- LEVEL 4 — PERSONNEL ---------- */
  function renderPersonnel() {
    var o = C.operators || {}, w = C.who || {};
    var caps = (w.capabilities || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
    var tl = (w.timeline || []).map(function (t) {
      return '<div class="tl-item reveal"><div class="tl-year">' + esc(t.year) + '</div><div class="tl-label">' + esc(t.label) + '</div></div>';
    }).join('');
    var filePanel = '<div class="pfile reveal hud">' +
      '<div class="pfile-head"><span>PERSONNEL FILE</span><span class="pfile-red">■ SEALED</span></div>' +
      '<div class="pfile-grid">' +
        '<div class="pf-row"><i>NAME</i><b>General Dank</b></div>' +
        '<div class="pf-row"><i>DESIGNATION</i><b>' + esc(w.designation || 'Digital Architect') + '</b></div>' +
        '<div class="pf-row"><i>ASSIGNMENT</i><b>' + esc(w.assignment || 'Founder') + '</b></div>' +
        '<div class="pf-row"><i>THREAT ASSESSMENT</i><b class="red">' + esc(w.threat || 'UNKNOWN') + '</b></div>' +
      '</div>' +
      '<div class="pf-caps"><i>CAPABILITIES</i><div class="cap-chips">' + caps + '</div></div>' +
      '<div class="pf-hist"><i>MISSION HISTORY</i><div class="timeline">' + tl + '</div></div>' +
    '</div>';

    var cards = (o.roster || []).map(function (op, i) {
      var portrait = op.portrait ? '<div class="op-portrait" ' + bg(op.portrait) + '></div>' : '<div class="op-silh">' + esc((op.name || '?').slice(0, 2).toUpperCase()) + '</div>';
      var proj = (op.projects || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      var skills = (op.skills || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      return '<div class="op reveal" role="button" tabindex="0" aria-label="' + esc(op.name) + ' — personnel card" data-op="' + i + '"><div class="op-inner">' +
        '<div class="op-face op-front' + (op.founder ? ' founder' : '') + '">' +
          '<span class="op-rank">' + esc(op.rank || '') + '</span>' + portrait +
          '<div class="op-name">' + esc(op.name) + '</div><div class="op-role">' + esc(op.role || '') + '</div></div>' +
        '<div class="op-face op-back">' +
          '<h4>' + esc(op.name) + '</h4>' +
          '<div class="op-line"><b>Power.</b> ' + esc(op.power || '') + '</div>' +
          '<div class="op-line"><b>Mission.</b> ' + esc(op.mission || '') + '</div>' +
          (proj ? '<div class="op-line"><b>Operations</b></div><div class="op-tags">' + proj + '</div>' : '') +
          (skills ? '<div class="op-line"><b>Skills</b></div><div class="op-tags">' + skills + '</div>' : '') +
          '<div class="op-mentor">Cleared by ' + esc(op.mentoredBy || 'General Dank') + '</div></div>' +
      '</div></div>';
    }).join('');

    set('personnel', slate('personnel') + wrap(
      kicker(o.kicker || 'Clearance Level 4 // Personnel') +
      '<h2 class="h-1 reveal scan">' + esc(o.intro || 'The operator network.') + '</h2>' +
      filePanel +
      '<div class="op-grid">' + cards + '</div>' +
      ctaBand((C.ctas && C.ctas.operators) || 'Request Operator Clearance', 'operators')));
  }

  /* ---------- LEVEL 5 — MISSION CONTROL ---------- */
  function renderControl() {
    var c = C.command || {};
    function panel(title, arr, cls) {
      var lis = (arr || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      return '<div class="cc-panel hud reveal ' + (cls || '') + '"><h4><span class="live"></span>' + esc(title) + '</h4><ul>' + lis + '</ul></div>';
    }
    set('control', '<div class="scanlines"></div><div class="radar"></div>' + slate('control') + wrap(
      kicker(c.kicker || 'Clearance Level 5 // Mission Control') +
      '<h2 class="h-1 reveal">' + esc(c.subtitle || 'The bridge.') + '</h2>' +
      '<div class="cc-bar reveal">' +
        '<span class="cc-clock" id="ccClock">--:--:-- UTC</span>' +
        '<span class="cc-signal" id="ccSignal"></span>' +
        '<span class="cc-status"><span class="live"></span> ALL SYSTEMS NOMINAL</span>' +
      '</div>' +
      '<div class="cc-grid">' +
        panel('Active Operations', c.currentProjects) +
        panel('AI Builds', c.aiBuilds) +
        panel('Latest Commits', c.commits, 'commits') +
        panel('Operators Online', c.operatorsOnline) +
        panel('Roadmap', c.roadmap) +
      '</div>'));
    initControlLive(c.signals);
  }
  function initControlLive(signals) {
    if (window.__ccT) clearInterval(window.__ccT);
    if (window.__ccS) clearInterval(window.__ccS);
    var clock = $('ccClock');
    function tick() { if (clock) clock.textContent = new Date().toISOString().slice(11, 19) + ' UTC'; }
    tick(); window.__ccT = setInterval(tick, 1000);
    var sig = $('ccSignal'), arr = signals || [], i = 0;
    function next() { if (!sig || !arr.length) return; sig.style.opacity = '0'; setTimeout(function () { sig.textContent = '▸ ' + arr[i % arr.length]; i++; sig.style.opacity = '1'; }, 220); }
    if (arr.length) { next(); window.__ccS = setInterval(next, 2600); }
  }

  /* ---------- LEVEL 6 — OMEGA DIRECTIVE ---------- */
  function renderVision() {
    var v = C.vision || {};
    var road = (v.roadmap || []).map(function (n) {
      return '<div class="road-node reveal"><div class="rn-year">' + esc(n.year) + '</div><div class="rn-label">' + esc(n.label) + '</div></div>';
    }).join('');
    set('vision', slate('vision') + wrap(
      kicker(v.kicker || 'Clearance Level 6 // Omega Directive') +
      '<h2 class="h-mega kin">' + kineticHTML(v.headline || '') + '</h2>' +
      '<div class="road">' + road + '</div>' +
      ctaBand((C.ctas && C.ctas.vision) || 'Join the Directive', 'vision')));
  }

  /* ---------- concierge ---------- */
  function renderConcierge() {
    var c = C.concierge || {};
    set('concierge', wrap('<div class="concierge-wrap reveal">' + kicker(c.kicker || 'Uncleared?') +
      '<h2 class="c-head">' + markAccent(c.headline || 'Tell VECTOR what you need.') + '</h2>' +
      '<p class="lead">' + esc(c.sub || '') + '</p>' +
      '<a class="btn cta" href="' + esc(c.href || '#contact') + '">' + esc(c.cta || 'Request a briefing') + '</a></div>'));
  }

  /* ---------- LEVEL 7 — MISSION AUTHORIZATION ---------- */
  function renderContact() {
    var ct = C.contact || {};
    var links = '';
    if (ct.bookCall) links += linkRow('Book Briefing', ct.bookCall);
    if (ct.email) links += linkRow('Secure Email', 'mailto:' + ct.email, ct.email);
    if (ct.discord) links += linkRow('Discord Uplink', ct.discord);
    if (ct.linkedin) links += linkRow('LinkedIn', ct.linkedin);
    set('contact', slate('contact') + '<div class="blastdoor" aria-hidden="true"><span class="bd-l"></span><span class="bd-r"></span></div>' + wrap(
      kicker(ct.kicker || 'Clearance Level 7 // Omega') +
      '<h2 class="h-mega reveal scan auth-head">' + esc(ct.headline || 'MISSION AUTHORIZATION') + '</h2>' +
      '<p class="lead reveal">' + esc(ct.sub || '') + '</p>' +
      (ct.note ? '<p class="reveal cp-note">' + esc(ct.note) + '</p>' : '') +
      '<div class="contact-grid">' +
        '<div class="reveal"><div class="contact-links">' + links + '</div></div>' +
        '<form class="form reveal mission-form" id="contactForm" aria-label="Mission Authorization">' +
          '<div class="mf-head">MISSION DOSSIER // ENCRYPTED</div>' +
          '<input name="name" placeholder="Callsign / Name" aria-label="Your name" autocomplete="name" />' +
          '<input name="email" type="email" placeholder="Secure channel (email)" aria-label="Your email" autocomplete="email" required />' +
          '<select name="intent" aria-label="Operation type">' +
            '<option value="">Operation type…</option>' +
            '<option>Marketing / Growth</option><option>Software / Platform</option>' +
            '<option>AI Workforce</option><option>Game / World</option>' +
            '<option>Operator Network</option><option>Investment / Partnership</option>' +
          '</select>' +
          '<textarea name="message" aria-label="Mission objective" placeholder="Mission objective — your organization, target, and desired outcome."></textarea>' +
          '<div class="mf-cta"><button class="btn cta" type="submit">Transmit Mission ▸</button>' +
          '<button class="btn ghost" type="button" data-cta="vision">Request Omega Clearance</button></div>' +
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
    msg.textContent = 'ENCRYPTING & TRANSMITTING…'; msg.style.color = 'var(--muted)';
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function () { msg.style.color = 'var(--emerald)'; msg.textContent = '✓ TRANSMISSION RECEIVED. Command will respond within one business day.'; f.reset(); vectorSay('Mission received. Stand by for command response.'); })
      .catch(function () { msg.style.color = 'var(--gold)'; msg.textContent = 'Uplink failed — transmit directly to ' + ((C.contact && C.contact.email) || '') + '.'; });
  }

  /* ---------- FOOTER ---------- */
  function renderFooter() {
    set('footer', '<div class="f-brand"><span class="brand-dot"></span>BLACKSITE Ω</div>' +
      '<div class="virgil-tag">“GENERAL&nbsp;DANK” <b>c/o NEXT REALM INTERACTIVE</b> — CLEARANCE EST. 2026</div>' +
      '<div>© 2026 · <a href="/admin">Command</a> · <span class="foot-hint">press ~ for console</span></div>');
  }

  /* ---------- overlay: classified file takeover ---------- */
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
  function openCinema(it) {
    var ov = $('overlay'); if (!ov) return;
    ov.classList.add('cinema');
    function spec(k, v) { return v ? '<div class="ov-spec"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>' : ''; }
    var specs = spec('Sector', it.cat) + spec('Status', it.status) + spec('Role', it.role);
    var stackTags = (it.stack && it.stack.length)
      ? '<div class="ov-section"><h5>Stack</h5><div class="ov-tags">' + it.stack.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div></div>'
      : '<div class="ov-section"><h5>Sector</h5><div class="ov-tags"><span>' + esc(it.cat || 'Blacksite') + '</span><span>Cloudflare edge</span><span>Classified</span></div></div>';
    var outcome = it.outcome ? '<div class="ov-section"><h5>Recovered Assets</h5><p class="ov-outcome">' + esc(it.outcome) + '</p></div>' : '';
    openOverlay(
      '<div class="cinema-banner" style="' + art(it.title) + '"><span class="cinema-cat">' + esc(it.cat || 'Mission File') + '</span><h3>' + esc(it.title) + '</h3></div>' +
      '<div class="ov-section"><p>' + esc(it.blurb || 'A classified operation from the Next Realm ecosystem.') + '</p></div>' +
      (specs ? '<div class="ov-specs">' + specs + '</div>' : '') +
      outcome + stackTags +
      '<div class="ov-section"><button class="btn cta" data-cta="default">' + esc((C.ctas && C.ctas.default) || 'Transmit Mission') + '</button></div>');
  }

  /* ---------- CTA routing ---------- */
  function setIntent(intent) {
    var sel = document.querySelector('#contactForm select');
    var map = { marketing: 'Marketing / Growth', software: 'Software / Platform', ai: 'AI Workforce', games: 'Game / World', operators: 'Operator Network', vision: 'Investment / Partnership' };
    if (sel && map[intent]) sel.value = map[intent];
  }
  function ctaToContact(intent) { setIntent(intent); closeOverlay(); var el = $('contact'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }

  function bindInteractions() {
    document.addEventListener('click', function (e) {
      var cta = e.target.closest('[data-cta]');
      if (cta) { ctaToContact(cta.getAttribute('data-cta')); return; }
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
      if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && e.target && e.target.matches && e.target.matches('.poster,.cap-card,.op')) { e.preventDefault(); e.target.click(); }
    });
  }

  /* ---------- reveals (security-scan) ---------- */
  function initReveals() {
    var els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (n) { io.observe(n); });
  }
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
  function initChrome() {
    var nav = $('nav');
    function onScroll() { if (window.scrollY > 40) nav.classList.add('scrolled'); else nav.classList.remove('scrolled'); }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  function initKinetic() {
    var els = document.querySelectorAll('.kin:not([data-kin])');
    els.forEach(function (el) { el.setAttribute('data-kin', '1'); });
    if (prefersReduced() || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.2 });
    els.forEach(function (el) { io.observe(el); });
  }
  function initParallax() {
    if (window.__pfx) return; window.__pfx = true;
    if (prefersReduced()) return;
    addEventListener('scroll', function () {
      var hero = $('hero'); if (!hero) return;
      var r = hero.getBoundingClientRect(); if (r.bottom < 0) return;
      var y = window.scrollY || 0;
      var name = hero.querySelector('.name'); if (name) name.style.transform = 'translate3d(0,' + (y * 0.1) + 'px,0)';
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
  /* blast door opens when Level 7 enters view */
  function initBlastdoor() {
    var c = $('contact'); if (!c) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) { c.classList.add('in-view'); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { c.classList.add('in-view'); io.unobserve(c); } }); }, { threshold: 0.25 });
    io.observe(c);
  }

  /* ============================================================
     BOOT SEQUENCE — NO SIGNAL → power → BLACKSITE Ω → archive
     ============================================================ */
  function initBoot() {
    if (window.__boot) return; window.__boot = true;
    var boot = $('boot'), log = $('bootLog'), mark = $('bootMark'), signal = $('bootSignal'), skip = $('bootSkip');
    function reveal() {
      document.body.classList.add('booted');
      if (boot) boot.classList.add('gone');
      tryRender(function () { vectorBoot(); });
    }
    if (skip) skip.addEventListener('click', function () { done(); });
    var finished = false;
    function done() { if (finished) return; finished = true; try { sessionStorage.setItem('gd_booted', '1'); } catch (e) {} reveal(); }

    if (prefersReduced() || (sessionStorage.getItem('gd_booted'))) { reveal(); return; }

    var lines = (C.boot && C.boot.lines) || ['NO SIGNAL', 'BLACKSITE Ω', 'ACCESSING ARCHIVE ...'];
    if (boot) boot.classList.add('live');
    // Phase 1: NO SIGNAL flicker → power surge
    setTimeout(function () { if (signal) signal.classList.add('surge'); }, 500);
    setTimeout(function () { if (boot) boot.classList.add('powered'); if (signal) signal.style.display = 'none'; if (mark) mark.classList.add('on'); }, 1100);
    // Phase 2: type the boot log
    var i = 0;
    function feed() {
      if (finished) return;
      if (i >= lines.length) { setTimeout(done, 650); return; }
      if (log) {
        var el = document.createElement('div');
        el.className = 'bl-line';
        el.textContent = '> ' + lines[i];
        log.appendChild(el);
        log.scrollTop = log.scrollHeight;
      }
      i++;
      setTimeout(feed, i < 5 ? 150 : 190);
    }
    setTimeout(feed, 1300);
    // Hard safety: never trap the user
    setTimeout(done, 5200);
  }

  /* ============================================================
     CLEARANCE LADDER — fixed HUD rail, active on scroll
     ============================================================ */
  function initClearance() {
    var rail = $('clearance'); if (!rail) return;
    var levels = (C.clearance && C.clearance.levels) || [];
    if (!levels.length) return;
    rail.innerHTML = levels.map(function (l) {
      return '<button class="cl-node" data-target="' + esc(l.section) + '" aria-label="Level ' + l.n + ' ' + esc(l.code) + '">' +
        '<span class="cl-n">' + l.n + '</span><span class="cl-code">' + esc(l.code) + '</span></button>';
    }).join('');
    rail.setAttribute('aria-hidden', 'false');
    rail.addEventListener('click', function (e) {
      var b = e.target.closest('[data-target]'); if (!b) return;
      var t = $(b.getAttribute('data-target')); if (t) t.scrollIntoView({ behavior: 'smooth' });
    });
    var nodes = Array.prototype.slice.call(rail.querySelectorAll('.cl-node'));
    var sections = levels.map(function (l) { return $(l.section); });
    var current = -1;
    function onScroll() {
      var mid = window.innerHeight * 0.42, best = 0;
      for (var k = 0; k < sections.length; k++) {
        var s = sections[k]; if (!s) continue;
        var r = s.getBoundingClientRect();
        if (r.top <= mid) best = k;
      }
      if (best === current) return;
      current = best;
      nodes.forEach(function (n, idx) { n.classList.toggle('active', idx <= best); n.classList.toggle('now', idx === best); });
      var lvl = levels[best];
      if (lvl) { vectorContext(lvl.section); document.body.setAttribute('data-clearance', String(lvl.n)); }
    }
    addEventListener('scroll', onScroll, { passive: true });
    setTimeout(onScroll, 60);
  }

  /* ============================================================
     VECTOR — facility AI (holographic sphere, contextual)
     ============================================================ */
  var vectorTimer = null, vectorTipTimer = null, lastCtx = '';
  function vectorSay(text, hold) {
    var b = $('vectorBubble'); if (!b) return;
    b.textContent = text;
    b.classList.add('show');
    if (vectorTimer) clearTimeout(vectorTimer);
    vectorTimer = setTimeout(function () { b.classList.remove('show'); }, hold || 5200);
  }
  function vectorBoot() {
    var v = $('vector'); if (v) v.setAttribute('aria-hidden', 'false');
    var line = (C.vector && C.vector.boot) || 'VECTOR online.';
    setTimeout(function () { vectorSay(line, 6000); }, 700);
    startVectorTips();
  }
  function vectorContext(section) {
    if (section === lastCtx) return; lastCtx = section;
    var lines = (C.vector && C.vector.lines) || {};
    var msg = lines[section];
    if (msg) vectorSay(msg, 5200);
  }
  function startVectorTips() {
    if (vectorTipTimer) clearInterval(vectorTipTimer);
    var tips = (C.vector && C.vector.tips) || [];
    if (!tips.length) return;
    var i = 0;
    vectorTipTimer = setInterval(function () {
      var b = $('vectorBubble');
      if (b && b.classList.contains('show')) return; // don't interrupt
      if (document.hidden) return;
      vectorSay(tips[i % tips.length], 4200); i++;
    }, 16000);
  }
  function initVectorOrb() {
    var orb = $('vectorOrb'); if (!orb) return;
    orb.addEventListener('click', function () {
      var tips = (C.vector && C.vector.tips) || ['Press ~ for the console.'];
      vectorSay(tips[Math.floor(Math.random() * tips.length)], 5000);
    });
    if (prefersReduced() || !window.matchMedia || !matchMedia('(pointer:fine)').matches) return;
    var v = $('vector');
    addEventListener('pointermove', function (e) {
      if (!v) return;
      var dx = (e.clientX / innerWidth - 0.5) * 8, dy = (e.clientY / innerHeight - 0.5) * 8;
      v.style.setProperty('--vx', dx.toFixed(1) + 'px');
      v.style.setProperty('--vy', dy.toFixed(1) + 'px');
    }, { passive: true });
  }

  /* ============================================================
     COMMAND CONSOLE — press ~ (or backtick)
     ============================================================ */
  function termPrint(html, cls) {
    var body = $('termBody'); if (!body) return;
    var el = document.createElement('div'); el.className = 'tl' + (cls ? ' ' + cls : ''); el.innerHTML = html;
    body.appendChild(el); body.scrollTop = body.scrollHeight;
  }
  function openTerm() {
    var t = $('terminal'); if (!t) return;
    if (!t.classList.contains('open')) {
      t.classList.add('open'); t.setAttribute('aria-hidden', 'false');
      if (!t.__init) { t.__init = true; termPrint((C.terminal && C.terminal.banner) || 'BLACKSITE Ω // SECURE SHELL', 'sys'); }
    }
    var inp = $('termInput'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
  }
  function closeTerm() { var t = $('terminal'); if (t) { t.classList.remove('open'); t.setAttribute('aria-hidden', 'true'); } }
  function runCommand(raw) {
    var cmd = String(raw || '').trim().toLowerCase();
    if (!cmd) return;
    termPrint('<span class="tp">Ω &gt;</span> ' + esc(raw), 'echo');
    var T = (C.terminal && C.terminal.commands) || {};
    var goto = function (id, note) { termPrint(note); closeTermSoon(); var el = $(id); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
    switch (cmd) {
      case 'help': termPrint(esc(T.help || 'help · status · capabilities · operations · armory · personnel · mission · hire · clear · omega')); break;
      case 'status': termPrint(esc(T.status || 'SYSTEMS NOMINAL')); break;
      case 'capabilities': goto('capabilities', 'Routing to Level 1 // Capabilities…'); break;
      case 'operations': case 'projects': goto('operations', 'Routing to Level 2 // Operations Archive…'); break;
      case 'armory': case 'packages': termPrint('Opening the Armory…'); closeTermSoon(); setTimeout(function () { location.href = '/packages'; }, 500); break;
      case 'personnel': case 'about': goto('personnel', 'Routing to Level 4 // Personnel…'); break;
      case 'control': goto('control', 'Routing to Level 5 // Mission Control…'); break;
      case 'mission': case 'hire': case 'contact': goto('contact', esc(T.mission || 'Opening MISSION AUTHORIZATION uplink…')); break;
      case 'omega': termPrint(esc(T.omega || 'OMEGA CLEARANCE requires authorization.'), 'warn'); break;
      case 'clear': set('termBody', ''); $('terminal').__init = false; break;
      case 'whoami': termPrint('UNVERIFIED VISITOR · clearance ' + (document.body.getAttribute('data-clearance') || '0')); break;
      default: termPrint('command not found: ' + esc(cmd) + ' — type <b>help</b>', 'warn');
    }
  }
  function closeTermSoon() { setTimeout(closeTerm, 600); }
  function initTerminal() {
    var inp = $('termInput'), close = $('termClose');
    if (close) close.addEventListener('click', closeTerm);
    if (inp) inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { runCommand(inp.value); inp.value = ''; }
      if (e.key === 'Escape') { closeTerm(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = /INPUT|TEXTAREA|SELECT/.test(tag);
      if ((e.key === '`' || e.key === '~') && !typing) { e.preventDefault(); var t = $('terminal'); if (t && t.classList.contains('open')) closeTerm(); else openTerm(); }
    });
  }

  /* ---------- Konami easter egg → OMEGA clearance ---------- */
  function initKonami() {
    var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    var pos = 0;
    document.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === seq[pos] || (k && k.toLowerCase() === seq[pos])) {
        pos++;
        if (pos === seq.length) {
          pos = 0;
          document.body.classList.add('omega-unlocked');
          vectorSay('OMEGA CLEARANCE GRANTED. Welcome, operator.', 6000);
          openTerm(); termPrint('◈ OMEGA CLEARANCE GRANTED — full facility access', 'sys');
        }
      } else { pos = (k === seq[0]) ? 1 : 0; }
    });
  }

  /* ---------- render everything ---------- */
  function renderAll() {
    applyTheme(C.theme);
    tryRender(renderNav); tryRender(renderHero); tryRender(renderMarquee);
    tryRender(renderCapabilities); tryRender(renderOperations); tryRender(renderArmory);
    tryRender(renderPersonnel); tryRender(renderControl); tryRender(renderVision);
    tryRender(renderConcierge); tryRender(renderContact); tryRender(renderFooter);
    initReveals(); initCounters();
    tryRender(initKinetic); tryRender(initParallax); tryRender(initTilt);
    tryRender(initClearance);
  }

  function boot() {
    renderAll();
    bindInteractions();
    initChrome();
    tryRender(initBoot); tryRender(initStickyCTA); tryRender(initScrollProgress); tryRender(initBlastdoor);
    tryRender(initVectorOrb); tryRender(initTerminal); tryRender(initKonami);
    fetch('/api/config', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (live) { if (live && typeof live === 'object') { C = live; window.__NRC__ = live; renderAll(); } })
      .catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
