/* ============================================================
   FOUNDRY OS™ — Genesis v1.0 · app.js
   ------------------------------------------------------------
   Renders one persistent environment from the content model and
   wires the signature interactions:
     • Materialization boot ("Welcome to Foundry")
     • Identity — persona morph (re-tints the whole OS, no reload)
     • Services — the Build Engine (toggling upgrades your model)
     • AI Architect (GENUBRA, rule-based, contextual)
     • Commerce funnel (cart + 1-click buy → live PayPal checkout)
   Instant paint from window.__NRC__, then upgrades from
   /api/config. Every render is isolated (one failure never
   blanks the workspace).
   ============================================================ */
(function () {
  'use strict';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(id) { return document.getElementById(id); }
  function set(id, html) { var n = $(id); if (n) n.innerHTML = html; }
  function wrap(inner) { return '<div class="wrap">' + inner + '</div>'; }
  function tryRender(fn) { try { fn(); } catch (e) { console.log('render_error', e && e.message); } }
  function prefersReduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function cartCountLS() { try { var c = JSON.parse(localStorage.getItem('nr_cart') || '{}'); return Object.keys(c.items || {}).reduce(function (a, k) { return a + c.items[k]; }, 0); } catch (e) { return 0; } }
  function markAccent(raw) { return String(raw || '').split(/(\*[^*]+\*|_[^_]+_)/).map(function (t) { return /^[*_][^*_]+[*_]$/.test(t) ? '<span class="em">' + esc(t.slice(1, -1)) + '</span>' : esc(t); }).join(''); }
  function unitLabel(u) { return u === 'month' ? '/mo' : u === 'session' ? '/session' : u === 'course' ? 'lifetime' : 'one-time'; }

  var C = window.__NRC__ || {};
  window.__foundry = window.__foundry || { build: 0, accent: '#6E8BFF', accent2: '#22D3EE' };
  var services = {};     // module id -> bool
  var persona = null;

  function pkgById(id) { return ((C.marketplace && C.marketplace.packages) || []).find(function (p) { return p.id === id; }); }
  function money(id) { var p = pkgById(id); if (!p) return ''; return (C.marketplace.symbol || '$') + Number(p.price).toLocaleString(); }

  /* ---------- shared 3D state ---------- */
  function setFoundry(accent, accent2) {
    var r = document.documentElement.style;
    if (accent) { r.setProperty('--accent', accent); window.__foundry.accent = accent; }
    if (accent2) { r.setProperty('--accent2', accent2); window.__foundry.accent2 = accent2; }
  }
  function setBuild(n) { window.__foundry.build = Math.max(0, Math.min(8, n)); }

  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast-foundry'; t.textContent = msg; document.body.appendChild(t);
    requestAnimationFrame(function () { t.style.opacity = '1'; });
    setTimeout(function () { t.remove(); }, 2200);
  }

  /* ---------- OS BAR + DOCK ---------- */
  function renderOsbar() {
    var b = C.brand || {}, os = C.os || {};
    set('osbar',
      '<a class="os-brand" href="#foundation"><span class="dot"></span>' + esc(b.name || 'FOUNDRY OS') + '</a>' +
      '<span class="os-status">' + esc(os.status || '') + '</span>' +
      '<div class="os-actions">' +
        '<button class="cart-pill" id="cartBtn" aria-label="your build cart">Build <span class="count" id="cartCount">' + cartCountLS() + '</span></button>' +
        '<a class="btn primary" href="#launch" data-goto="launch">Launch</a>' +
      '</div>');
  }
  function renderDock() {
    var mods = (C.os && C.os.modules) || [];
    set('osdock', mods.map(function (m) { return '<button data-goto="' + esc(m.id) + '">' + esc(m.label) + '</button>'; }).join(''));
  }

  /* ---------- FOUNDATION (command-center hero + GENUBRA Core) ---------- */
  function renderFoundation() {
    var f = C.foundation || {};
    var core = f.core || {};
    var ctas = (f.ctas || []).map(function (c) { return '<button class="btn ' + (c.kind === 'primary' ? 'primary' : 'ghost') + '" data-goto="' + esc(c.to) + '">' + esc(c.label) + '</button>'; }).join('');
    var stats = (f.stats || []).map(function (s) { return '<div class="f-stat"><div class="v">' + esc(s.v) + '</div><div class="l">' + esc(s.l) + '</div></div>'; }).join('');
    var systems = ['Brand', 'Website', 'AI Employees', 'CRM', 'Automation', 'Growth'].map(function (s) { return '<span class="core-chip">' + esc(s) + '</span>'; }).join('');
    set('foundation', wrap(
      '<div class="hq-grid">' +
        '<div class="hq-copy">' +
          '<span class="kicker reveal">' + esc(f.kicker || 'Next Realm Interactive') + '</span>' +
          '<h1 class="hero-head reveal">' + markAccent(f.headline || 'Build the Future.') + '</h1>' +
          '<p class="hero-sub reveal">' + esc(f.sub || '') + '</p>' +
          '<div class="btns reveal">' + ctas + '</div>' +
          '<div class="f-stats reveal">' + stats + '</div>' +
        '</div>' +
        '<div class="hq-core reveal">' +
          '<div class="core-hud glass">' +
            '<div class="core-top"><span class="core-live"></span>' + esc(core.label || 'GENUBRA CORE') + ' · <b>' + esc(core.status || 'ONLINE') + '</b></div>' +
            '<div class="core-sub">' + esc(core.sub || 'Sovereign intelligence, orchestrating your ecosystem.') + '</div>' +
            '<div class="core-ring">' + systems + '</div>' +
          '</div>' +
        '</div>' +
      '</div>') +
      '<div class="scroll-cue">Scroll to assemble</div>');
  }

  /* ---------- REALMS ---------- */
  function renderRealms() {
    var r = C.realms || {};
    var cards = (r.items || []).map(function (x) {
      return '<button class="realm reveal" data-realm="' + esc(x.id) + '" data-accent="' + esc(x.accent) + '" style="--p:' + esc(x.accent) + '">' +
        '<span class="realm-ic">' + esc(x.icon || '◆') + '</span>' +
        '<span class="realm-name">' + esc(x.name) + '</span>' +
        '<span class="realm-line">' + esc(x.line || '') + '</span>' +
        '<span class="realm-go">Engineer this →</span></button>';
    }).join('');
    set('realms', wrap(
      '<span class="kicker reveal">' + esc(r.kicker || 'Realms') + '</span>' +
      '<h2 class="h-1 reveal">Six realms. Engineered end to end.</h2>' +
      '<p class="lead reveal">' + esc(r.intro || '') + '</p>' +
      '<div class="realm-grid">' + cards + '</div>'));
  }
  function selectRealm(id, accent) {
    if (accent) setFoundry(accent, window.__foundry.accent2);
    document.querySelectorAll('.realm').forEach(function (el) { el.classList.toggle('active', el.getAttribute('data-realm') === id); });
    var r = ((C.realms && C.realms.items) || []).find(function (x) { return x.id === id; });
    toast((r ? r.name : 'Realm') + ' selected');
    archSay('The ' + (r ? r.name : '') + ' — ' + (r ? r.line : '') + ' Want the config that unlocks it? Open Tiers, or tell me your business.');
  }

  /* ---------- IDENTITY (persona morph) ---------- */
  function renderIdentity() {
    var idn = C.identity || {};
    var cards = (idn.personas || []).map(function (p) {
      return '<button class="persona' + (persona && persona.id === p.id ? ' active' : '') + '" data-persona="' + esc(p.id) + '" style="--p:' + esc(p.accent) + '">' +
        '<span class="p-check">●</span><span class="p-ic">' + esc(p.icon || '◆') + '</span>' +
        '<span class="p-name">' + esc(p.label) + '</span><span class="p-line">' + esc(p.line || '') + '</span></button>';
    }).join('');
    set('identity', wrap(
      '<span class="kicker reveal">' + esc(idn.kicker || 'Identity') + '</span>' +
      '<h2 class="h-1 reveal">' + esc(idn.question || 'What are you building?') + '</h2>' +
      '<p class="lead reveal">' + esc(idn.sub || '') + '</p>' +
      '<div class="persona-grid reveal">' + cards + '</div>'));
  }
  function setPersona(id) {
    var p = ((C.identity && C.identity.personas) || []).find(function (x) { return x.id === id; });
    if (!p) return;
    persona = p;
    setFoundry(p.accent, p.accent2);
    document.querySelectorAll('.persona').forEach(function (el) { el.classList.toggle('active', el.getAttribute('data-persona') === id); });
    // filter portfolio to the persona's domain
    document.querySelectorAll('.artifact').forEach(function (el) { var m = el.getAttribute('data-cat') === p.cat; el.style.opacity = m ? '1' : '0.42'; el.style.order = m ? '-1' : '0'; });
    recomputeEngine();
    toast('Workspace tuned for ' + p.label);
    archSay('Configured for ' + p.label + '. ' + (p.line || '') + ' I’d start with the ' + (pkgById(p.recommend) ? pkgById(p.recommend).name : 'Foundation') + ' config.');
  }

  /* ---------- SERVICES + BUILD ENGINE ---------- */
  function renderServices() {
    var s = C.services || {};
    var mods = (s.modules || []).map(function (m) {
      return '<button class="mod' + (services[m.id] ? ' on' : '') + '" data-svc="' + esc(m.id) + '">' +
        '<div class="m-top"><span class="m-name">' + esc(m.name) + '</span><span class="m-toggle"></span></div>' +
        '<div class="m-blurb">' + esc(m.blurb || '') + '</div></button>';
    }).join('');
    var eng = s.engine || {};
    var pipe = '<div class="pipe reveal"><div class="pipe-track"><span class="pipe-fill" id="pipeFill"></span></div><div class="pipe-nodes">' +
      (s.modules || []).map(function (m) { return '<div class="pipe-node" data-stage="' + esc(m.id) + '"><span class="pn-dot"></span><span class="pn-l">' + esc(m.name) + '</span></div>'; }).join('') +
      '</div></div>';
    set('services', wrap(
      '<span class="kicker reveal">' + esc(s.kicker || 'The Build Engine') + '</span>' +
      '<h2 class="h-1 reveal">' + esc(eng.title || 'The Build Engine') + '</h2>' +
      '<p class="lead reveal">' + esc(s.intro || '') + '</p>' +
      pipe +
      '<div class="svc-layout">' +
        '<div class="mod-grid reveal">' + mods + '</div>' +
        '<div class="engine glass reveal" id="engine"></div>' +
      '</div>'));
    recomputeEngine();
  }
  function activeCount() { return Object.keys(services).filter(function (k) { return services[k]; }).length; }
  function recommendedId() { var n = activeCount(); if (persona && n === 0) return persona.recommend; return n >= 6 ? 'enterprise-os' : n >= 3 ? 'growth-os' : 'foundation-os'; }
  function recomputeEngine() {
    var s = C.services || {}, eng = s.engine || {}, mods = s.modules || [];
    var n = activeCount(); setBuild(n);
    var levels = eng.levels || [];
    var caps = mods.filter(function (m) { return services[m.id]; }).map(function (m) { return '<span class="e-cap">' + esc(m.name) + '</span>'; }).join('');
    var recoId = recommendedId(), reco = pkgById(recoId);
    var el = $('engine'); if (!el) return;
    el.innerHTML =
      '<h4>' + esc(eng.title || 'The Build Engine') + '</h4>' +
      '<div class="e-note">' + esc(eng.note || '') + '</div>' +
      '<div class="e-level"><span class="lv">' + n + '/8</span><span class="lb">' + esc(levels[n] || '') + '</span></div>' +
      '<div class="e-bar"><span style="width:' + (n / 8 * 100) + '%"></span></div>' +
      '<div class="e-caps">' + (caps || '<span class="e-cap" style="opacity:.5">Toggle modules to build →</span>') + '</div>' +
      (reco ? '<div class="e-reco">Recommended config: <b>' + esc(reco.name) + '</b> · ' + money(recoId) + ' <small>' + unitLabel(reco.unit) + '</small></div>' +
        '<div class="e-cta"><button class="btn cta" data-buy="' + esc(recoId) + '">Configure &amp; Buy</button></div>' : '');
    // light the assembly pipeline
    var pf = $('pipeFill'); if (pf) pf.style.width = (n / 8 * 100) + '%';
    document.querySelectorAll('.pipe-node').forEach(function (nd) { nd.classList.toggle('lit', !!services[nd.getAttribute('data-stage')]); });
  }
  function toggleService(id) { services[id] = !services[id]; var b = document.querySelector('.mod[data-svc="' + id + '"]'); if (b) b.classList.toggle('on', services[id]); recomputeEngine(); }

  /* ---------- PORTFOLIO ---------- */
  function renderPortfolio() {
    var pf = C.portfolio || {};
    var cards = (pf.artifacts || []).map(function (a, i) {
      return '<article class="artifact reveal" data-art="' + i + '" data-cat="' + esc(a.cat) + '" tabindex="0" role="button" aria-label="' + esc(a.title) + '">' +
        '<div class="a-poster" style="background-image:url(\'' + esc(a.poster) + '\')"></div>' +
        '<div class="a-body"><div class="a-cat">' + esc(a.cat) + '</div><div class="a-title">' + esc(a.title) + '</div>' +
        '<div class="a-res">' + esc(a.result || '') + '</div></div></article>';
    }).join('');
    set('portfolio', wrap(
      '<span class="kicker reveal">' + esc(pf.kicker || 'Portfolio') + '</span>' +
      '<h2 class="h-1 reveal">Real systems, shipped.</h2>' +
      '<p class="lead reveal">' + esc(pf.intro || '') + '</p>' +
      '<div class="art-grid">' + cards + '</div>'));
  }
  function openArtifact(i) {
    var a = (C.portfolio && C.portfolio.artifacts && C.portfolio.artifacts[i]); if (!a) return;
    var tech = (a.tech || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    openOverlay(
      '<div class="ov-poster" style="background-image:url(\'' + esc(a.poster) + '\')"></div>' +
      '<div style="padding:clamp(1.5rem,4vw,2.6rem)">' +
      '<div class="ov-sub">' + esc(a.cat) + '</div><h3>' + esc(a.title) + '</h3>' +
      '<div class="ov-section"><h5>Problem</h5><p>' + esc(a.problem || '') + '</p></div>' +
      '<div class="ov-section"><h5>Process</h5><p>' + esc(a.process || '') + '</p></div>' +
      '<div class="ov-section"><h5>Result</h5><p>' + esc(a.result || '') + '</p></div>' +
      (tech ? '<div class="ov-section"><h5>Technology</h5><div class="ov-tags">' + tech + '</div></div>' : '') +
      '<div class="ov-section"><button class="btn cta" data-goto="launch" data-close-first="1">Build something like this →</button></div>' +
      '</div>', true);
  }

  /* ---------- PACKAGES (OS configs) ---------- */
  var TIER_SVCS = { 'foundation-os': ['website', 'brand', 'seo'], 'growth-os': ['website', 'brand', 'automation', 'crm', 'seo', 'content'], 'enterprise-os': ['website', 'brand', 'automation', 'crm', 'seo', 'ai', 'content', 'commerce'] };
  function renderPackages() {
    var pk = C.packages || {};
    var cards = (pk.configs || []).map(function (c, i) {
      var p = pkgById(c.id) || {}; var featured = !!c.featured;
      var unlocks = (c.unlocks || []).map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('');
      return '<div class="cfg reveal' + (featured ? ' featured' : '') + '">' +
        (featured ? '<span class="c-badge">Most chosen</span>' : '') +
        '<div class="c-tier">TIER ' + ('0' + (i + 1)).slice(-2) + '</div>' +
        '<div class="c-name">' + esc(c.tier || p.name) + '</div>' +
        '<div class="c-for">' + esc(c.for || '') + '</div>' +
        '<div class="c-price">' + money(c.id) + ' <small>' + unitLabel(p.unit) + '</small></div>' +
        '<ul class="c-unlocks">' + unlocks + '</ul>' +
        '<div class="c-actions"><button class="btn ghost" data-config="' + esc(c.id) + '">Select</button>' +
        '<button class="btn cta" data-buy="' + esc(c.id) + '">Configure &amp; Buy</button></div>' +
      '</div>';
    }).join('');
    set('packages', wrap(
      '<span class="kicker reveal">' + esc(pk.kicker || 'Packages') + '</span>' +
      '<h2 class="h-1 reveal">Operating-system configurations.</h2>' +
      '<p class="lead reveal">' + esc(pk.intro || '') + '</p>' +
      '<div class="cfg-grid">' + cards + '</div>'));
  }
  function selectConfig(id) {
    var list = TIER_SVCS[id] || []; var mods = (C.services && C.services.modules) || [];
    services = {}; mods.forEach(function (m) { services[m.id] = list.indexOf(m.id) >= 0; });
    document.querySelectorAll('.mod').forEach(function (b) { b.classList.toggle('on', !!services[b.getAttribute('data-svc')]); });
    recomputeEngine();
    var p = pkgById(id);
    toast((p ? p.name : 'Config') + ' selected — your model upgraded');
    var t = $('services'); if (t) t.scrollIntoView({ behavior: 'smooth' });
    archSay('Loaded the ' + (p ? p.name : '') + ' configuration. Watch the build engine — that’s your business assembling.');
  }

  /* ---------- TESTIMONIALS ---------- */
  function renderTestimonials() {
    var s = C.testimonials || {}, im = C.impact || {};
    var metrics = (im.metrics || []).map(function (m) { return '<div class="impact-m reveal"><div class="im-v">' + esc(m.v) + '</div><div class="im-l">' + esc(m.l) + '</div></div>'; }).join('');
    var cards = (s.items || []).map(function (t) {
      return '<div class="sig reveal"><div class="q">“' + esc(t.quote) + '”</div><div class="who"><b>' + esc(t.name) + '</b> · ' + esc(t.role) + '</div></div>';
    }).join('');
    set('testimonials', wrap(
      '<span class="kicker reveal">' + esc(im.kicker || 'Impact') + '</span>' +
      '<h2 class="h-1 reveal">' + esc(im.headline || 'Engineered outcomes.') + '</h2>' +
      (metrics ? '<div class="impact-grid">' + metrics + '</div>' : '') +
      '<h3 class="h-2 reveal" style="margin:3rem 0 0.4rem">What founders say.</h3>' +
      '<div class="sig-grid">' + cards + '</div>'));
  }

  /* ---------- SYSTEM ARCHITECTURE (exploded diagram) ---------- */
  function renderArchitecture() {
    var a = C.architecture || {};
    var layers = (a.layers || []).map(function (l, i) {
      return '<div class="arch-layer reveal" style="transition-delay:' + (i * 70) + 'ms"><span class="al-idx">' + ('0' + (i + 1)).slice(-2) + '</span>' +
        '<div class="al-body"><div class="al-name">' + esc(l.name) + '</div><div class="al-desc">' + esc(l.desc || '') + '</div></div></div>';
    }).join('');
    set('architecture', wrap(
      '<span class="kicker reveal">' + esc(a.kicker || 'The System') + '</span>' +
      '<h2 class="h-1 reveal">' + esc(a.headline || 'One connected operating system.') + '</h2>' +
      '<p class="lead reveal">' + esc(a.intro || '') + '</p>' +
      '<div class="arch-stack">' + layers + '</div>'));
  }

  /* ---------- BEFORE / AFTER (transformation) ---------- */
  function renderTransform() {
    var t = C.transform || {};
    function col(side, cls) { return '<div class="tf-col ' + cls + ' reveal"><div class="tf-label">' + esc((side || {}).label || '') + '</div><ul>' + (((side || {}).items) || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }
    set('transform', wrap(
      '<span class="kicker reveal">' + esc(t.kicker || 'Before / After') + '</span>' +
      '<h2 class="h-1 reveal">' + esc(t.headline || 'From scattered tools to one system.') + '</h2>' +
      '<div class="tf-grid">' + col(t.before, 'before') + '<div class="tf-arrow reveal">→</div>' + col(t.after, 'after') + '</div>'));
  }

  /* ---------- GENUBRA CONSOLE ---------- */
  function renderArchitect() {
    var a = C.architect || {};
    var chips = (a.prompts || []).map(function (p) { return '<button class="arch-chip" data-ask="' + esc(p) + '">' + esc(p) + '</button>'; }).join('');
    var diag = (a.diagnostics || []).map(function (d) { return '<div class="diag-row"><span>' + esc(d.k) + '</span><b>' + esc(d.v) + '</b></div>'; }).join('');
    var missions = (a.missions || []).map(function (m) { return '<button class="mission" data-ask="' + esc(m) + '">' + esc(m) + ' →</button>'; }).join('');
    set('architect', wrap(
      '<span class="kicker reveal">GENUBRA Console</span>' +
      '<h2 class="h-1 reveal">Command ' + esc(a.name || 'GENUBRA') + '.</h2>' +
      '<div class="arch reveal"><div class="arch-grid">' +
        '<div class="arch-panel glass">' +
          '<div class="arch-head"><span class="arch-orb"></span><div><div class="arch-name">' + esc(a.name || 'GENUBRA') + '</div><div class="arch-role">' + esc(a.role || 'AI Architect') + '</div></div><span class="arch-status">● ONLINE</span></div>' +
          '<div class="arch-log" id="archLog"></div>' +
          '<div class="arch-prompts">' + chips + '</div>' +
          '<form class="arch-form" id="archForm"><input id="archInput" placeholder="Tell me what you’re building…" aria-label="Command GENUBRA" autocomplete="off" /><button class="btn primary" type="submit">Send</button></form>' +
        '</div>' +
        '<aside class="arch-side glass">' +
          '<div class="side-h">System Diagnostics</div><div class="diag">' + diag + '</div>' +
          '<div class="side-h" style="margin-top:1.2rem">Suggested Missions</div><div class="missions">' + missions + '</div>' +
        '</aside>' +
      '</div></div>'));
    var log = $('archLog'); if (log && !log.childElementCount) archSay(a.greeting || 'How can I help you build?');
    var f = $('archForm'); if (f) f.addEventListener('submit', function (e) { e.preventDefault(); var v = $('archInput').value.trim(); if (v) { archYou(v); askArchitect(v); $('archInput').value = ''; } });
  }
  function archMsg(text, who) { var log = $('archLog'); if (!log) return; var d = document.createElement('div'); d.className = 'arch-msg ' + who; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; while (log.childElementCount > 8) log.removeChild(log.firstChild); }
  function archSay(t) { archMsg(t, 'bot'); }
  function archYou(t) { archMsg(t, 'you'); }
  function askArchitect(text) {
    var a = C.architect || {}, low = text.toLowerCase();
    // persona match?
    var pm = ((C.identity && C.identity.personas) || []).find(function (p) { return low.indexOf(p.label.toLowerCase()) >= 0; });
    if (pm) { setTimeout(function () { setPersona(pm.id); var t = $('identity'); if (t) t.scrollIntoView({ behavior: 'smooth' }); }, 200); return; }
    var hit = (a.kb || []).find(function (k) { return (k.on || []).some(function (w) { return low.indexOf(w) >= 0; }); });
    var reply = hit ? hit.say : (a.fallback || 'Tell me what you’re building.');
    setTimeout(function () {
      archSay(reply);
      if (hit && hit.act) { var t = $(hit.act); if (t) t.scrollIntoView({ behavior: 'smooth' }); if (hit.act === 'packages') pulse('#packages .cfg.featured'); }
    }, 260);
  }
  function pulse(sel) { var el = document.querySelector(sel); if (!el) return; el.style.transition = 'box-shadow .4s'; var o = el.style.boxShadow; el.style.boxShadow = '0 0 0 2px var(--accent), 0 30px 80px -30px var(--accent)'; setTimeout(function () { el.style.boxShadow = o; }, 1200); }

  /* ---------- LAUNCH (contact) ---------- */
  function renderLaunch() {
    var l = C.launch || {};
    set('launch', wrap(
      '<span class="kicker reveal">' + esc(l.kicker || 'Launch') + '</span>' +
      '<h2 class="h-mega reveal">' + esc(l.headline || 'Ready to build yours?') + '</h2>' +
      '<p class="lead reveal">' + esc(l.sub || '') + '</p>' +
      '<div class="launch-grid">' +
        '<form class="form reveal" id="contactForm" aria-label="Start your build">' +
          '<input name="name" placeholder="Your name" autocomplete="name" aria-label="name" />' +
          '<input name="email" type="email" required placeholder="Email" autocomplete="email" aria-label="email" />' +
          '<input name="company" placeholder="Business / project" aria-label="business" />' +
          '<textarea name="message" placeholder="What are you building? What outcome are you after?" aria-label="message"></textarea>' +
          '<button class="btn cta" type="submit">Send the brief →</button>' +
          '<div class="form-msg" id="formMsg"></div>' +
        '</form>' +
        '<div class="launch-side reveal">' +
          '<div class="glass" style="padding:1.3rem">' +
            '<div class="h-2" style="font-size:1.2rem;margin-bottom:.4rem">Prefer to browse?</div>' +
            '<p class="muted" style="font-size:.9rem">Every capability is purchasable — configure an OS package or buy any module à la carte.</p>' +
            '<div class="btns" style="margin-top:1rem"><a class="btn primary" href="/packages">Open the Store →</a></div>' +
          '</div>' +
          '<div class="l-links">' +
            (l.email ? '<a class="l-row" href="mailto:' + esc(l.email) + '"><span>Email</span><span class="muted">' + esc(l.email) + '</span></a>' : '') +
          '</div>' +
          (l.note ? '<div class="l-note">' + esc(l.note) + '</div>' : '') +
        '</div>' +
      '</div>'));
    var f = $('contactForm'); if (f) f.addEventListener('submit', submitContact);
  }
  function submitContact(e) {
    e.preventDefault();
    var f = e.target, msg = $('formMsg');
    var data = { name: f.name.value, email: f.email.value, intent: persona ? persona.label : 'Foundry', message: (f.company.value ? '[' + f.company.value + '] ' : '') + f.message.value, source: location.href };
    msg.textContent = 'Sending…'; msg.style.color = 'var(--muted)';
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function () { msg.style.color = 'var(--emerald)'; msg.textContent = '✓ Received. General Dank will reply within one business day.'; f.reset(); })
      .catch(function () { msg.style.color = 'var(--warm)'; msg.textContent = 'Could not send — email ' + ((C.launch && C.launch.email) || '') + ' directly.'; });
  }

  function renderFooter() {
    set('footer', '<div class="f-brand">FOUNDRY OS</div>' +
      '<div class="muted">A digital business operating system — by ' + esc((C.brand && C.brand.by) || 'Next Realm Interactive') + '</div>' +
      '<div>© 2026 · <a href="/admin">Studio</a></div>');
  }

  /* ---------- overlay ---------- */
  function openOverlay(html, cinema) {
    var ov = $('overlay'); if (!ov) return;
    window.__ovReturn = document.activeElement;
    ov.classList.toggle('cinema', !!cinema);
    ov.querySelector('.overlay-inner').innerHTML = '<button class="ov-close" aria-label="close">×</button>' + html;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
    var cb = ov.querySelector('.ov-close'); if (cb) setTimeout(function () { try { cb.focus(); } catch (e) {} }, 40);
  }
  function closeOverlay() { var ov = $('overlay'); if (ov) { ov.classList.remove('open', 'cinema'); ov.setAttribute('aria-hidden', 'true'); } if (window.__ovReturn && window.__ovReturn.focus) try { window.__ovReturn.focus(); } catch (e) {} }

  /* ---------- interactions ---------- */
  function scrollToEl(el) { if (el) el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' }); }
  function gotoSection(id) { scrollToEl($(id)); }
  // keep keyboard focus inside the modal while it's open
  function trapTab(e, root) {
    if (!root) return;
    var f = root.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function bindInteractions() {
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]'); if (g) { if (g.getAttribute('data-close-first')) closeOverlay(); gotoSection(g.getAttribute('data-goto')); return; }
      var per = e.target.closest('[data-persona]'); if (per) { setPersona(per.getAttribute('data-persona')); return; }
      var rlm = e.target.closest('[data-realm]'); if (rlm) { selectRealm(rlm.getAttribute('data-realm'), rlm.getAttribute('data-accent')); return; }
      var svc = e.target.closest('[data-svc]'); if (svc) { toggleService(svc.getAttribute('data-svc')); return; }
      var cfg = e.target.closest('[data-config]'); if (cfg) { selectConfig(cfg.getAttribute('data-config')); return; }
      var art = e.target.closest('[data-art]'); if (art) { openArtifact(+art.getAttribute('data-art')); return; }
      var ask = e.target.closest('[data-ask]'); if (ask) { archYou(ask.getAttribute('data-ask')); askArchitect(ask.getAttribute('data-ask')); gotoSection('architect'); return; }
      if (e.target.closest('.ov-close') || e.target.id === 'overlay') { closeOverlay(); return; }
      // data-buy is handled by marketplace.js (cart + 1-click checkout)
    });
    document.addEventListener('keydown', function (e) {
      var ov = $('overlay');
      if (e.key === 'Escape') { closeOverlay(); return; }
      if (e.key === 'Tab' && ov && ov.classList.contains('open')) { trapTab(e, ov.querySelector('.overlay-inner')); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('.artifact,.persona,.mod,.realm')) { e.preventDefault(); e.target.click(); }
    });
  }

  /* ---------- ambient chrome ---------- */
  function initReveals() {
    var els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (n) { io.observe(n); });
  }
  function initOsbar() {
    var bar = $('osbar');
    function onScroll() { if (bar) bar.classList.toggle('scrolled', window.scrollY > 40); }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  function initDockSpotlight() {
    if (window.__dock) return; window.__dock = true;
    var sections = Array.prototype.slice.call(document.querySelectorAll('#app .ws'));
    var btns = function () { return Array.prototype.slice.call(document.querySelectorAll('#osdock button')); };
    function onScroll() {
      var mid = innerHeight * 0.4, best = 0;
      sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= mid) best = i; });
      var id = sections[best] && sections[best].id;
      btns().forEach(function (b) { var on = b.getAttribute('data-goto') === id; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    addEventListener('scroll', onScroll, { passive: true }); setTimeout(onScroll, 80);
  }
  function initCursor() {
    if (prefersReduced() || !window.matchMedia || !matchMedia('(pointer:fine)').matches || ('ontouchstart' in window)) return;
    var glow = document.createElement('div'); glow.className = 'cursor-glow'; document.body.appendChild(glow);
    var gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; glow.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', function () { glow.classList.remove('on'); });
    (function loop() { if (!document.hidden) { gx += (tx - gx) * 0.16; gy += (ty - gy) * 0.16; glow.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px) translate(-50%,-50%)'; } requestAnimationFrame(loop); })();
    var MAG = '.btn.primary,.btn.cta,.cart-pill,.persona,.mod', cur = null;
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest(MAG); if (cur && b !== cur) cur.style.transform = ''; cur = b;
      if (b && !b.classList.contains('persona') && !b.classList.contains('mod')) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - (r.left + r.width / 2)) * 0.18).toFixed(1) + 'px,' + ((e.clientY - (r.top + r.height / 2)) * 0.28).toFixed(1) + 'px)'; }
    }, { passive: true });
  }

  /* ---------- materialization boot ---------- */
  function initBoot() {
    if (window.__boot) return; window.__boot = true;
    var boot = $('boot'), log = $('bootLog'), skip = $('bootSkip');
    var done = false;
    function finish() { if (done) return; done = true; try { sessionStorage.setItem('fnd_booted', '1'); } catch (e) {} document.body.classList.add('env-on'); if (boot) boot.classList.add('gone'); }
    if (skip) skip.addEventListener('click', finish);
    if (prefersReduced() || sessionStorage.getItem('fnd_booted')) { finish(); return; }
    setTimeout(function () { if (boot) boot.classList.add('reveal'); }, 1300);
    var lines = (C.boot && C.boot.lines) || [], i = 0;
    function feed() { if (done) return; if (i < lines.length && log) { log.textContent = lines[i] + ' …'; i++; setTimeout(feed, 620); } }
    setTimeout(feed, 500);
    setTimeout(finish, 3600);
  }

  /* ---------- render everything ---------- */
  function renderAll() {
    document.documentElement.style.setProperty('--accent', (C.theme && C.theme.accent) || '#6E8BFF');
    document.documentElement.style.setProperty('--accent2', (C.theme && C.theme.accent2) || '#22D3EE');
    tryRender(renderOsbar); tryRender(renderDock); tryRender(renderFoundation); tryRender(renderIdentity);
    tryRender(renderServices); tryRender(renderRealms); tryRender(renderPortfolio);
    tryRender(renderArchitecture); tryRender(renderTransform);
    tryRender(renderPackages); tryRender(renderTestimonials);
    tryRender(renderArchitect); tryRender(renderLaunch); tryRender(renderFooter);
    initReveals();
  }
  function boot() {
    renderAll();
    bindInteractions(); initOsbar(); initDockSpotlight();
    tryRender(initBoot); tryRender(initCursor);
    fetch('/api/config', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (live) { if (live && typeof live === 'object') { C = live; window.__NRC__ = live; renderAll(); } })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
