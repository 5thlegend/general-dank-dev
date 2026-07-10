/* ============================================================
   GENERAL DANK — COMMAND · admin.js
   Token-gated CMS. Recursive editor drives the whole content
   model, so any field you add to src/content.js shows up here
   automatically. Save & Publish writes to D1 → live instantly.
   ============================================================ */
(function () {
  'use strict';
  var state = { data: {}, dirty: false, media: [], orders: [], leads: [] };
  var openPaths = new Set(['hero', 'contact', 'theme']);
  var dragCtx = null; // { arr, i } while dragging an array item to reorder
  var TRANSPARENT = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';
  function isImgField(key, val) {
    if (/portrait|poster|media|image|logo|icon|photo|art|og|favicon|thumb|banner|^bg$|background/i.test(key)) return true;
    if (typeof val === 'string' && (/^\/(media|assets)\//.test(val) || /\.(png|jpe?g|webp|gif|avif|svg)(\?|$)/i.test(val))) return true;
    return false;
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(msg, kind) { var t = $('toast'); t.textContent = msg; t.className = 'toast show ' + (kind || ''); setTimeout(function () { t.className = 'toast ' + (kind || ''); }, 2600); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- API (HttpOnly session cookie; sent same-origin) ---------- */
  function api(path, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    return fetch(path, opts).then(function (r) {
      if (r.status === 401 || r.status === 503) { showLogin(); throw new Error('unauthorized'); }
      return r.json();
    });
  }

  /* ---------- auth ---------- */
  function showShell() { $('login').classList.add('hidden'); $('shell').classList.remove('hidden'); }
  function showLogin() { $('shell').classList.add('hidden'); $('login').classList.remove('hidden'); }
  function enter() { showShell(); renderEditor(); syncRaw(); loadDash(); loadLeads(); }
  function logout() {
    fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(function () {});
    // behind Cloudflare Access (custom domain)? end that SSO session too.
    if (/(^|\.)nextrealm\.link$/.test(location.hostname)) { location.href = '/cdn-cgi/access/logout'; return; }
    showLogin();
  }
  function login() {
    var t = $('token').value.trim(); if (!t) return;
    $('loginErr').textContent = 'Entering…';
    fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ token: t }) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.status === 200 && res.j.ok) { $('token').value = ''; $('loginErr').textContent = ''; return api('/api/admin/content').then(function (c) { state.data = c.merged || {}; enter(); }); }
        if (res.status === 429) { $('loginErr').textContent = 'Too many attempts — wait ~15 minutes.'; return; }
        $('loginErr').textContent = 'Invalid token.';
      })
      .catch(function () { $('loginErr').textContent = 'Login failed.'; });
  }

  /* ---------- dashboard ---------- */
  function loadDash() {
    api('/api/admin/metrics').then(function (res) {
      var m = res.metrics || {};
      var upd = m.contentUpdated ? new Date(m.contentUpdated).toLocaleString() : '— (code defaults)';
      $('metricCards').innerHTML =
        card('Total Leads', m.leads != null ? m.leads : 0) +
        card('Content Source', m.overridesSet ? 'D1 (edited)' : 'Code defaults') +
        card('Last Published', upd);
      $('recentLeads').innerHTML = (m.recent || []).map(function (l) {
        return '<tr><td>' + esc(new Date(l.ts).toLocaleString()) + '</td><td>' + esc(l.name || '—') + '</td><td>' + esc(l.email || '—') + '</td><td>' + esc(l.intent || '—') + '</td></tr>';
      }).join('') || '<tr><td colspan="4" style="color:var(--muted)">No leads yet.</td></tr>';
    }).catch(function () {});
  }
  function card(k, v) { return '<div class="card"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div></div>'; }

  function loadLeads() {
    api('/api/admin/leads').then(function (res) {
      state.leads = res.leads || [];
      $('leadsBody').innerHTML = (res.leads || []).map(function (l) {
        return '<tr><td>' + esc(new Date(l.ts).toLocaleString()) + '</td><td>' + esc(l.name || '—') + '</td><td>' + esc(l.email || '—') +
          '</td><td>' + esc(l.intent || '—') + '</td><td>' + esc((l.message || '').slice(0, 160)) + '</td></tr>';
      }).join('') || '<tr><td colspan="5" style="color:var(--muted)">No leads yet.</td></tr>';
    }).catch(function () {});
  }

  var ORDER_STATUSES = ['pending', 'paid', 'demo', 'fulfilled', 'refunded', 'cancelled'];
  function statusSelect(no, status) {
    return '<span class="st ' + esc(status) + '">' + esc(status) + '</span>' +
      '<br><select class="ost" data-ostat="' + esc(no) + '" aria-label="order status">' +
      ORDER_STATUSES.map(function (o) { return '<option' + (o === status ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
  }
  function loadOrders() {
    api('/api/admin/orders').then(function (res) {
      var orders = res.orders || []; state.orders = orders;
      var done = orders.filter(function (o) { return o.status === 'paid' || o.status === 'demo' || o.status === 'fulfilled'; });
      var rev = orders.filter(function (o) { return o.status === 'paid' || o.status === 'fulfilled'; }).reduce(function (a, o) { return a + (o.total || 0); }, 0);
      var sym = (state.data.marketplace && state.data.marketplace.symbol) || '$';
      $('ordersCards').innerHTML = card('Orders', orders.length) + card('Completed', done.length) + card('Revenue (paid)', sym + Math.round(rev / 100).toLocaleString());
      $('ordersBody').innerHTML = orders.map(function (o) {
        var items = (o.items || []).map(function (i) { return esc(i.name) + ' ×' + i.qty; }).join(', ');
        var extra = (o.addons && o.addons.length) ? ' <span style="color:var(--muted)">+' + o.addons.length + ' add-on' + (o.addons.length > 1 ? 's' : '') + '</span>' : '';
        return '<tr><td>' + esc(new Date(o.ts).toLocaleString()) + '</td><td>' + esc(o.order_no) + '</td><td>' + statusSelect(o.order_no, o.status) +
          '</td><td>' + esc(o.name || '—') + '<br><span style="color:var(--muted);font-size:.7rem">' + esc(o.email || '') + '</span></td>' +
          '<td style="max-width:240px">' + items + extra + '</td><td>' + sym + Math.round((o.total || 0) / 100).toLocaleString() + '</td></tr>';
      }).join('') || '<tr><td colspan="6" style="color:var(--muted)">No orders yet.</td></tr>';
    }).catch(function () {});
  }
  function updateOrderStatus(no, status) {
    api('/api/admin/order/update', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order_no: no, status: status }) })
      .then(function (res) { if (res && res.ok) { toast('Order ' + no + ' → ' + status, 'ok'); loadOrders(); } else toast('Update failed: ' + ((res && res.error) || '?'), 'bad'); })
      .catch(function () { toast('Update error', 'bad'); });
  }

  /* ---------- CSV export ---------- */
  function csvCell(c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }
  function toCsv(rows) { return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n'); }
  function downloadCsv(name, text) { var b = new Blob([text], { type: 'text/csv' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); }
  function exportOrdersCsv() {
    var rows = [['order_no', 'ts', 'status', 'name', 'email', 'items', 'total', 'currency', 'timeline']].concat((state.orders || []).map(function (o) {
      return [o.order_no, new Date(o.ts).toISOString(), o.status, o.name, o.email, (o.items || []).map(function (i) { return i.name + ' x' + i.qty; }).join('; '), (o.total || 0) / 100, o.currency, o.timeline];
    }));
    downloadCsv('blacksite-orders.csv', toCsv(rows));
  }
  function exportLeadsCsv() {
    var rows = [['ts', 'name', 'email', 'intent', 'message', 'source']].concat((state.leads || []).map(function (l) {
      return [new Date(l.ts).toISOString(), l.name, l.email, l.intent, l.message, l.source];
    }));
    downloadCsv('blacksite-leads.csv', toCsv(rows));
  }

  /* ---------- storefront / pricing manager ---------- */
  function slugId(s) { return String(s || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28) || 'item'; }
  function mkt() { state.data.marketplace = state.data.marketplace || {}; var m = state.data.marketplace; m.packages = m.packages || []; m.addons = m.addons || []; m.categories = m.categories || ['All']; return m; }
  function opt(val, sel) { return '<option' + (String(val) === String(sel) ? ' selected' : '') + '>' + esc(val) + '</option>'; }
  function selCtrl(f, val, opts) { return '<select data-f="' + f + '">' + opts.map(function (o) { return opt(o, val); }).join('') + '</select>'; }
  function renderStorefront() {
    var m = mkt();
    var cats = (m.categories || ['All']).filter(function (c) { return c !== 'All'; }); if (!cats.length) cats = ['Software'];
    var units = ['project', 'month', 'session', 'course'];
    var statuses = ['', 'LIVE', 'POPULAR', 'CLASSIFIED', 'TOP SECRET', 'RESTRICTED', 'OMEGA', 'SOON'];
    $('sfPkgCount').textContent = '· ' + m.packages.length + ' items';
    $('sfPkgTbl').innerHTML = '<thead><tr><th>Name / ID</th><th>Category</th><th>Price</th><th>Unit</th><th>Status</th><th>Tagline</th><th></th></tr></thead><tbody>' +
      (m.packages.map(function (p, i) {
        return '<tr data-pi="' + i + '">' +
          '<td><input data-f="name" value="' + esc(p.name || '') + '"><div class="sf-id">' + esc(p.id || '') + '</div></td>' +
          '<td>' + selCtrl('category', p.category, cats) + '</td>' +
          '<td><input class="price" type="number" min="0" step="1" data-f="price" value="' + esc(p.price != null ? p.price : 0) + '"></td>' +
          '<td>' + selCtrl('unit', p.unit || 'project', units) + '</td>' +
          '<td>' + selCtrl('status', p.status || '', statuses) + '</td>' +
          '<td><input data-f="tagline" value="' + esc(p.tagline || '') + '"></td>' +
          '<td><button class="minibtn rm" data-delpkg="' + i + '">✕</button></td></tr>';
      }).join('') || '<tr><td colspan="7" style="color:var(--muted)">No packages — add one below.</td></tr>') + '</tbody>';
    $('sfAddonTbl').innerHTML = '<thead><tr><th>Name / ID</th><th>Price</th><th>Note</th><th></th></tr></thead><tbody>' +
      (m.addons.map(function (a, i) {
        return '<tr data-ai="' + i + '">' +
          '<td><input data-af="name" value="' + esc(a.name || '') + '"><div class="sf-id">' + esc(a.id || '') + '</div></td>' +
          '<td><input class="price" type="number" min="0" step="1" data-af="price" value="' + esc(a.price != null ? a.price : 0) + '"></td>' +
          '<td><input data-af="note" value="' + esc(a.note || '') + '"></td>' +
          '<td><button class="minibtn rm" data-delad="' + i + '">✕</button></td></tr>';
      }).join('') || '<tr><td colspan="4" style="color:var(--muted)">No add-ons.</td></tr>') + '</tbody>';
  }
  function bindStorefront() {
    var pt = $('sfPkgTbl'), at = $('sfAddonTbl');
    function editPkg(e) { var tr = e.target.closest('[data-pi]'); if (!tr) return; var f = e.target.getAttribute('data-f'); if (!f) return; var p = mkt().packages[+tr.getAttribute('data-pi')]; if (!p) return; p[f] = f === 'price' ? (Number(e.target.value) || 0) : e.target.value; markDirty(); }
    pt.addEventListener('input', editPkg); pt.addEventListener('change', editPkg);
    pt.addEventListener('click', function (e) { var d = e.target.closest('[data-delpkg]'); if (d && confirm('Delete this package?')) { mkt().packages.splice(+d.getAttribute('data-delpkg'), 1); markDirty(); renderStorefront(); } });
    function editAd(e) { var tr = e.target.closest('[data-ai]'); if (!tr) return; var f = e.target.getAttribute('data-af'); if (!f) return; var a = mkt().addons[+tr.getAttribute('data-ai')]; if (!a) return; a[f] = f === 'price' ? (Number(e.target.value) || 0) : e.target.value; markDirty(); }
    at.addEventListener('input', editAd); at.addEventListener('change', editAd);
    at.addEventListener('click', function (e) { var d = e.target.closest('[data-delad]'); if (d && confirm('Delete this add-on?')) { mkt().addons.splice(+d.getAttribute('data-delad'), 1); markDirty(); renderStorefront(); } });
    $('sfAddPkg').addEventListener('click', function () { var m = mkt(); m.packages.push({ id: slugId('package') + '-' + Date.now().toString(36).slice(-4), name: 'New Package', category: (m.categories || []).filter(function (c) { return c !== 'All'; })[0] || 'Software', price: 1000, unit: 'project', status: 'LIVE', tagline: '' }); markDirty(); renderStorefront(); toast('Package added — edit + Save & Publish', 'ok'); });
    $('sfAddAddon').addEventListener('click', function () { mkt().addons.push({ id: 'addon-' + Date.now().toString(36).slice(-4), name: 'New add-on', price: 100, note: '' }); markDirty(); renderStorefront(); });
  }

  /* ---------- media manager (R2) ---------- */
  function loadMedia() {
    return api('/api/admin/media').then(function (res) { state.media = res.media || []; renderMediaGrid(); return state.media; }).catch(function () { return []; });
  }
  function tileHTML(m) {
    return '<div class="media-tile"><img class="thumb" data-url="' + esc(m.url) + '" src="' + esc(m.url) + '" alt="" loading="lazy">' +
      '<div class="meta"><span class="k">' + esc(m.key.replace('uploads/', '')) + '</span><span>' + Math.round((m.size || 0) / 1024) + 'KB</span></div>' +
      '<div class="acts"><button class="minibtn" data-copy="' + esc(m.url) + '">Copy URL</button><button class="minibtn rm" data-del="' + esc(m.key) + '">Delete</button></div></div>';
  }
  function renderMediaGrid() {
    var g = $('mediaGrid'); if (!g) return;
    g.innerHTML = state.media.length ? state.media.map(tileHTML).join('') : '<div class="media-empty">No uploads yet — drop an image above.</div>';
  }
  // Client-side optimize: cap longest side, re-encode to WebP (keeps GIF as-is).
  function optimizeImage(file) {
    return new Promise(function (resolve) {
      if (file.type === 'image/gif' || typeof document.createElement('canvas').toBlob !== 'function') return resolve(file);
      var MAX = 1600, Q = 0.82, url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, scale = Math.min(1, MAX / Math.max(w, h));
        if (scale === 1 && file.type === 'image/webp' && file.size < 400 * 1024) { URL.revokeObjectURL(url); return resolve(file); }
        var cw = Math.round(w * scale), ch = Math.round(h * scale);
        var c = document.createElement('canvas'); c.width = cw; c.height = ch;
        c.getContext('2d').drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) {
          if (!blob) return resolve(file);
          if (blob.size >= file.size && scale === 1) return resolve(file); // no gain, keep original
          resolve(new File([blob], file.name.replace(/\.[a-z0-9]+$/i, '') + '.webp', { type: 'image/webp' }));
        }, 'image/webp', Q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  function uploadFiles(files, done) {
    var arr = Array.prototype.slice.call(files).filter(function (f) { return /^image\//.test(f.type); });
    if (!arr.length) { toast('Only image files', 'bad'); return; }
    var i = 0, ok = 0, saved = 0;
    function post(f, orig) {
      var fd = new FormData(); fd.append('file', f);
      return fetch('/api/admin/upload', { method: 'POST', credentials: 'same-origin', body: fd })
        .then(function (r) { return r.json(); })
        .then(function (res) { if (res && res.ok) { ok++; saved += Math.max(0, (orig.size || 0) - (res.size || 0)); } else toast('Upload failed: ' + ((res && res.error) || '?'), 'bad'); })
        .catch(function () { toast('Upload error', 'bad'); });
    }
    function next() {
      if (i >= arr.length) { $('uploadState').textContent = ok + ' uploaded' + (saved > 0 ? ' · saved ' + Math.round(saved / 1024) + 'KB' : '') + '.'; loadMedia().then(function () { if (done) done(); }); return; }
      var orig = arr[i];
      $('uploadState').textContent = 'Optimizing ' + (i + 1) + '/' + arr.length + '…';
      optimizeImage(orig).then(function (f) { $('uploadState').textContent = 'Uploading ' + (i + 1) + '/' + arr.length + '…'; return post(f, orig); }).finally(function () { i++; next(); });
    }
    next();
  }
  function deleteMedia(key) {
    if (!confirm('Delete this image? Anything using it will break.')) return;
    api('/api/admin/media/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: key }) })
      .then(function () { toast('Deleted', 'ok'); loadMedia().then(function () { if (!$('picker').classList.contains('hidden')) renderPicker(); }); });
  }
  function copyUrl(url) {
    var abs = location.origin + url;
    if (navigator.clipboard) navigator.clipboard.writeText(abs).then(function () { toast('Copied ' + url, 'ok'); }, function () { toast(url, 'ok'); });
    else toast(url, 'ok');
  }

  /* ---------- media picker (used by image fields) ---------- */
  var pickerCb = null;
  function openPicker(cb) {
    pickerCb = cb; $('picker').classList.remove('hidden');
    if (!state.media.length) loadMedia().then(renderPicker); else renderPicker();
  }
  function closePicker() { $('picker').classList.add('hidden'); pickerCb = null; }
  function renderPicker() {
    var g = $('pickerGrid'); if (!g) return;
    g.innerHTML = state.media.length ? state.media.map(tileHTML).join('') : '<div class="media-empty">No uploads yet — click “Upload new”.</div>';
  }

  /* ---------- recursive editor ---------- */
  var LONG_KEYS = { overview: 1, message: 1, statement: 1, headline: 1, tagline: 1, blurb: 1, mission: 1, power: 1, sub: 1, intro: 1, subtitle: 1, description: 1 };
  function isColor(v) { return typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v); }
  function markDirty() { state.dirty = true; var ss = $('saveState'); if (ss) ss.textContent = '● unsaved changes'; try { renderPreview(state.selected); } catch (e) {} }

  /* ============================================================
     VISUAL IDE — Scene Graph · Inspector · Live Preview
     ============================================================ */
  // which top-level nodes expose an array of items as graph children
  var COLLECTIONS = { identity: 'personas', services: 'modules', portfolio: 'artifacts', packages: 'configs', testimonials: 'items', marketplace: 'packages' };
  var ICONS = { meta: 'ⓘ', theme: '🎨', brand: '◆', boot: '⚡', os: '▤', foundation: '⌂', identity: '👤', services: '⚙', portfolio: '▣', packages: '◫', testimonials: '“', architect: '✦', launch: '🚀', marketplace: '🛒', ctas: '⇢' };
  var state_selectedDefault = 'foundation';

  function getRef(path) {
    if (!path) return { parent: null, key: null, value: state.data };
    var parts = String(path).split('.'), o = state.data, parent = null, key = null;
    for (var i = 0; i < parts.length; i++) { key = parts[i]; parent = o; o = o ? o[key] : undefined; }
    return { parent: parent, key: key, value: o };
  }
  function itemLabel(it, i) { return (it && (it.name || it.label || it.title || it.tier || it.id || it.year)) || ('item ' + (i + 1)); }
  function titleCase(s) { return String(s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^\w/, function (c) { return c.toUpperCase(); }); }

  // repurposed: any structural change re-renders the whole IDE (graph + inspector + preview)
  function renderEditor() {
    if (!$('sceneGraph')) return;
    if (!state.selected || getRef(state.selected).value === undefined) state.selected = state_selectedDefault;
    buildGraph(); renderInspector(state.selected); renderPreview(state.selected);
  }

  function buildGraph() {
    var g = $('sceneGraph'); if (!g) return;
    var q = ((state.graphQ || '')).toLowerCase();
    var html = '';
    Object.keys(state.data).forEach(function (key) {
      var val = state.data[key];
      var coll = COLLECTIONS[key];
      var items = (coll && val && Array.isArray(val[coll])) ? val[coll] : null;
      var ic = ICONS[key] || '◻';
      var matchTop = !q || key.toLowerCase().indexOf(q) >= 0;
      var kids = '';
      if (items) {
        items.forEach(function (it, i) {
          var lbl = itemLabel(it, i);
          if (q && lbl.toLowerCase().indexOf(q) < 0 && !matchTop) return;
          var cpath = key + '.' + coll + '.' + i;
          kids += '<div class="gnode child' + (state.selected === cpath ? ' sel' : '') + '" data-path="' + esc(cpath) + '" data-arr="' + esc(key + '.' + coll) + '" data-i="' + i + '" draggable="true">' +
            '<span class="gdrag">⠿</span><span class="glabel">' + esc(lbl) + '</span></div>';
        });
      }
      if (q && !matchTop && !kids) return;
      var open = state.graphOpen && state.graphOpen[key];
      html += '<div class="gsection">' +
        '<div class="gnode' + (state.selected === key ? ' sel' : '') + '" data-path="' + esc(key) + '">' +
          (items ? '<span class="gtoggle' + (open ? ' open' : '') + '" data-toggle="' + esc(key) + '">▸</span>' : '<span class="gic">' + ic + '</span>') +
          '<span class="glabel">' + esc(titleCase(key)) + '</span>' +
          (items ? '<span class="gcount">' + items.length + '</span>' : '') +
        '</div>' +
        (items ? '<div class="gkids' + (open ? '' : ' collapsed') + '" data-kids="' + esc(key) + '">' + kids + '</div>' : '') +
      '</div>';
    });
    g.innerHTML = html || '<div class="ide-empty">No matches.</div>';
  }

  function selectNode(path) {
    state.selected = path;
    document.querySelectorAll('#sceneGraph .gnode').forEach(function (n) { n.classList.toggle('sel', n.getAttribute('data-path') === path); });
    renderInspector(path); renderPreview(path);
  }

  function renderInspector(path) {
    var box = $('inspector'); if (!box) return;
    var ref = getRef(path); var val = ref.value;
    if (val === undefined) { box.innerHTML = '<div class="ide-empty">Node not found.</div>'; return; }
    var parts = String(path).split('.');
    $('inspBread').textContent = parts.map(titleCase).join('  ›  ');
    box.innerHTML = '';
    var head = document.createElement('div');
    var isItem = ref.parent && Array.isArray(ref.parent);
    head.innerHTML = '<div class="insp-title">' + esc(isItem ? itemLabel(val, +ref.key) : titleCase(ref.key || 'Workspace')) + '</div><div class="insp-path">' + esc(path) + '</div>';
    box.appendChild(head);
    // item actions: duplicate / delete
    if (isItem) {
      var acts = document.createElement('div'); acts.className = 'insp-acts';
      acts.appendChild(mini('⧉ Duplicate', function () { var arr = ref.parent, i = +ref.key; arr.splice(i + 1, 0, clone(arr[i])); markDirty(); state.selected = parts.slice(0, -1).join('.') + '.' + (i + 1); renderEditor(); }));
      acts.appendChild(mini('✕ Delete', function () { if (!confirm('Delete this item?')) return; ref.parent.splice(+ref.key, 1); markDirty(); state.selected = parts.slice(0, -2).join('.') || state_selectedDefault; renderEditor(); }, 'rm'));
      box.appendChild(acts);
    }
    // fields: reuse recursive builders. Arrays -> arrayGroup; objects -> each child node
    if (Array.isArray(val)) {
      box.appendChild(node(ref.key, ref.parent, path));
    } else if (val && typeof val === 'object') {
      Object.keys(val).forEach(function (k) { box.appendChild(node(k, val, path + '.' + k)); });
      if (!Object.keys(val).length) box.appendChild(document.createTextNode('Empty node.'));
    } else {
      box.appendChild(node(ref.key, ref.parent, path));
    }
    // auto-open the top group(s) so fields are visible immediately
    box.querySelectorAll(':scope > .grp').forEach(function (grp) { grp.classList.add('open'); });
  }

  function renderPreview(path) {
    var box = $('nodePreview'); if (!box) return;
    if (!path) { box.innerHTML = '<div class="pv-hint">Select a node to preview.</div>'; return; }
    var ref = getRef(path), v = ref.value;
    var parent = ref.parent, parentPath = String(path).split('.').slice(0, -1).join('.');
    function money(p) { var sym = (state.data.marketplace && state.data.marketplace.symbol) || '$'; return sym + Number(p || 0).toLocaleString(); }
    function unit(u) { return u === 'month' ? '/mo' : u === 'session' ? '/session' : u === 'course' ? 'lifetime' : 'one-time'; }
    // persona
    if (/identity\.personas\.\d+$/.test(path) && v) {
      box.innerHTML = '<div class="pv-persona" style="border-color:' + esc(v.accent || '#6E8BFF') + '"><span class="pv-ic" style="color:' + esc(v.accent || '#6E8BFF') + '">' + esc(v.icon || '◆') + '</span>' +
        '<div class="pv-name">' + esc(v.label || '') + '</div><div class="pv-line">' + esc(v.line || '') + '</div>' +
        '<div class="pv-swatch"><i style="background:' + esc(v.accent || '#000') + '"></i><i style="background:' + esc(v.accent2 || '#000') + '"></i></div>' +
        '<div class="pv-line" style="margin-top:.4rem">Recommends: <b>' + esc(v.recommend || '') + '</b></div></div>'; return;
    }
    // marketplace package OR packages config
    var pkg = null;
    if (/marketplace\.packages\.\d+$/.test(path)) pkg = v;
    else if (/packages\.configs\.\d+$/.test(path) && v) pkg = (state.data.marketplace.packages || []).find(function (p) { return p.id === v.id; });
    if (pkg) {
      box.innerHTML = '<div class="pv-card">' + (pkg.poster ? '<div class="pv-poster" style="background-image:url(\'' + esc(pkg.poster) + '\')"></div>' : '') +
        '<div class="pv-pad"><div class="pv-cat">' + esc(pkg.category || (v && v.tier) || '') + '</div>' +
        '<div class="pv-name">' + esc(pkg.name || '') + '</div><div class="pv-line">' + esc(pkg.tagline || (v && v.for) || '') + '</div>' +
        '<div class="pv-price">' + money(pkg.price) + ' <small>' + unit(pkg.unit) + '</small></div></div></div>'; return;
    }
    // service module
    if (/services\.modules\.\d+$/.test(path) && v) {
      box.innerHTML = '<div class="pv-card"><div class="pv-pad"><div class="pv-name">' + esc(v.name || '') + '</div><div class="pv-line">' + esc(v.blurb || '') + '</div>' +
        '<div style="margin-top:.5rem">' + (v.tech || []).map(function (t) { return '<span class="pv-chip">' + esc(t) + '</span>'; }).join('') + '</div></div></div>'; return;
    }
    // portfolio artifact
    if (/portfolio\.artifacts\.\d+$/.test(path) && v) {
      box.innerHTML = '<div class="pv-card">' + (v.poster ? '<div class="pv-poster" style="background-image:url(\'' + esc(v.poster) + '\')"></div>' : '') +
        '<div class="pv-pad"><div class="pv-cat">' + esc(v.cat || '') + '</div><div class="pv-name">' + esc(v.title || '') + '</div><div class="pv-line">' + esc(v.result || '') + '</div></div></div>'; return;
    }
    // testimonial
    if (/testimonials\.items\.\d+$/.test(path) && v) {
      box.innerHTML = '<div class="pv-card"><div class="pv-pad"><div class="pv-quote">“' + esc(v.quote || '') + '”</div><div class="pv-line" style="margin-top:.6rem"><b>' + esc(v.name || '') + '</b> · ' + esc(v.role || '') + '</div></div></div>'; return;
    }
    // theme swatches
    if (path === 'theme' && v) {
      box.innerHTML = '<div class="pv-card"><div class="pv-pad"><div class="pv-name">Palette</div><div class="pv-swatch" style="flex-wrap:wrap">' +
        Object.keys(v).filter(function (k) { return /^#/.test(String(v[k])); }).map(function (k) { return '<i title="' + esc(k) + '" style="background:' + esc(v[k]) + '"></i>'; }).join('') + '</div></div></div>'; return;
    }
    box.innerHTML = '<div class="pv-hint">No visual preview for this node — edit its fields in the Inspector. Changes publish on <b>Save</b>.</div>';
  }

  // build a control for parent[key]; path = stable string id
  function node(key, parent, path) {
    var val = parent[key];
    if (Array.isArray(val)) return arrayGroup(key, parent, path);
    if (val && typeof val === 'object') return objectGroup(key, parent, path);
    return field(key, parent, path);
  }

  function group(key, path, meta, bodyEl, nested) {
    var g = document.createElement('div'); g.className = 'grp' + (nested ? ' nested' : '') + (openPaths.has(path) ? ' open' : '');
    var head = document.createElement('div'); head.className = 'grp-head';
    head.innerHTML = '<span class="gk">' + esc(key) + '</span><span class="meta">' + esc(meta || '') + '</span>';
    head.addEventListener('click', function (e) {
      if (e.target.closest('.minibtn')) return;
      g.classList.toggle('open');
      if (g.classList.contains('open')) openPaths.add(path); else openPaths.delete(path);
    });
    var body = document.createElement('div'); body.className = 'grp-body'; body.appendChild(bodyEl);
    g.appendChild(head); g.appendChild(body); return g;
  }

  function objectGroup(key, parent, path) {
    var obj = parent[key];
    var frag = document.createDocumentFragment();
    Object.keys(obj).forEach(function (k) { frag.appendChild(node(k, obj, path + '.' + k)); });
    return group(key, path, Object.keys(obj).length + ' fields', frag, path.indexOf('.') > -1);
  }

  function arrayGroup(key, parent, path) {
    var arr = parent[key];
    var body = document.createElement('div');
    var primitive = arr.length === 0 || (typeof arr[0] !== 'object');

    if (primitive) {
      var list = document.createElement('div'); list.className = 'prim-list';
      arr.forEach(function (v, i) { list.appendChild(primRow(arr, i)); });
      body.appendChild(list);
      var add = mini('+ add', function () { arr.push(''); markDirty(); renderEditor(); });
      var wrapAdd = document.createElement('div'); wrapAdd.className = 'addrow'; wrapAdd.appendChild(add);
      body.appendChild(wrapAdd);
    } else {
      arr.forEach(function (item, i) {
        var it = document.createElement('div'); it.className = 'item'; it.draggable = true;
        var head = document.createElement('div'); head.className = 'item-head';
        var label = (item && (item.name || item.title || item.year || item.label || item.category)) || ('item ' + (i + 1));
        var lead = document.createElement('span'); lead.className = 'lead';
        lead.innerHTML = '<span class="drag-handle" title="Drag to reorder">⠿</span><span class="idx">' + esc(label) + '</span>';
        head.appendChild(lead);
        var ctrls = document.createElement('span');
        ctrls.appendChild(mini('↑', function () { if (i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); markDirty(); renderEditor(); } }));
        ctrls.appendChild(mini('↓', function () { if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); markDirty(); renderEditor(); } }));
        ctrls.appendChild(mini('✕', function () { arr.splice(i, 1); markDirty(); renderEditor(); }, 'rm'));
        head.appendChild(ctrls); it.appendChild(head);
        // drag to reorder within THIS array (ignore drags started inside form controls)
        it.addEventListener('dragstart', function (e) {
          if (e.target.closest('input,textarea,select,button')) { e.preventDefault(); return; }
          dragCtx = { arr: arr, i: i }; e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', String(i)); } catch (err) {}
          it.classList.add('dragging');
        });
        it.addEventListener('dragend', function () { it.classList.remove('dragging'); it.classList.remove('drop-target'); });
        it.addEventListener('dragover', function (e) { if (dragCtx && dragCtx.arr === arr) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; it.classList.add('drop-target'); } });
        it.addEventListener('dragleave', function () { it.classList.remove('drop-target'); });
        it.addEventListener('drop', function (e) {
          it.classList.remove('drop-target');
          if (dragCtx && dragCtx.arr === arr && dragCtx.i !== i) { e.preventDefault(); var from = dragCtx.i, to = from < i ? i - 1 : i; var moved = arr.splice(from, 1)[0]; arr.splice(to, 0, moved); markDirty(); dragCtx = null; renderEditor(); }
          else dragCtx = null;
        });
        Object.keys(item).forEach(function (k) { it.appendChild(node(k, item, path + '.' + i + '.' + k)); });
        body.appendChild(it);
      });
      var addObj = mini('+ add item', function () {
        var tmpl = arr.length ? clone(arr[0]) : {};
        blankOut(tmpl); arr.push(tmpl); markDirty(); openPaths.add(path); renderEditor();
      });
      var wrapAdd2 = document.createElement('div'); wrapAdd2.className = 'addrow'; wrapAdd2.appendChild(addObj);
      body.appendChild(wrapAdd2);
    }
    return group(key, path, arr.length + ' items', body, path.indexOf('.') > -1);
  }

  function blankOut(o) {
    if (Array.isArray(o)) { o.length = 0; return; }
    if (o && typeof o === 'object') { Object.keys(o).forEach(function (k) {
      if (k === 'founder') { o[k] = false; return; }
      if (Array.isArray(o[k])) o[k] = [];
      else if (o[k] && typeof o[k] === 'object') blankOut(o[k]);
      else if (typeof o[k] === 'number') o[k] = 0;
      else if (typeof o[k] === 'boolean') o[k] = false;
      else o[k] = '';
    }); }
  }

  function primRow(arr, i) {
    var row = document.createElement('div'); row.className = 'prim';
    var inp = document.createElement('input'); inp.type = 'text'; inp.value = arr[i];
    inp.addEventListener('input', function () { arr[i] = inp.value; markDirty(); });
    row.appendChild(inp);
    row.appendChild(mini('✕', function () { arr.splice(i, 1); markDirty(); renderEditor(); }, 'rm'));
    return row;
  }

  function field(key, parent, path) {
    var val = parent[key];
    var f = document.createElement('div'); f.className = 'field';
    var lab = document.createElement('label'); lab.textContent = key; f.appendChild(lab);

    if (typeof val === 'boolean') {
      var cb = document.createElement('label'); cb.className = 'cbx';
      var box = document.createElement('input'); box.type = 'checkbox'; box.checked = val;
      box.addEventListener('change', function () { parent[key] = box.checked; markDirty(); });
      cb.appendChild(box); var sp = document.createElement('span'); sp.textContent = val ? 'on' : 'off';
      box.addEventListener('change', function () { sp.textContent = box.checked ? 'on' : 'off'; });
      cb.appendChild(sp); f.appendChild(cb); return f;
    }
    if (typeof val === 'number') {
      var ni = document.createElement('input'); ni.type = 'number'; ni.value = val;
      ni.addEventListener('input', function () { parent[key] = ni.value === '' ? 0 : Number(ni.value); markDirty(); });
      f.appendChild(ni); return f;
    }
    if (isColor(val)) {
      f.className = 'field color';
      var rowc = document.createElement('div'); rowc.className = 'rowline';
      var col = document.createElement('input'); col.type = 'color'; col.value = val;
      var txt = document.createElement('input'); txt.type = 'text'; txt.value = val;
      col.addEventListener('input', function () { txt.value = col.value; parent[key] = col.value; markDirty(); });
      txt.addEventListener('input', function () { parent[key] = txt.value; if (isColor(txt.value)) col.value = txt.value; markDirty(); });
      rowc.appendChild(col); rowc.appendChild(txt); f.appendChild(rowc); return f;
    }
    // image field — preview + text + Pick from media library
    if (isImgField(key, val)) {
      f.className = 'field img';
      var row = document.createElement('div'); row.className = 'img-row';
      var prev = document.createElement('img'); prev.className = 'img-prev'; prev.alt = ''; prev.src = val || TRANSPARENT;
      var imi = document.createElement('input'); imi.type = 'text'; imi.placeholder = '/media/… · /assets/… · https://'; imi.value = val == null ? '' : val;
      imi.addEventListener('input', function () { parent[key] = imi.value; prev.src = imi.value || TRANSPARENT; markDirty(); });
      var pick = mini('🖼 Pick', function () { openPicker(function (url) { parent[key] = url; imi.value = url; prev.src = url || TRANSPARENT; markDirty(); }); });
      row.appendChild(prev); row.appendChild(imi); row.appendChild(pick);
      f.appendChild(row); return f;
    }

    // string
    var long = LONG_KEYS[key] || (typeof val === 'string' && val.length > 60);
    var inp = document.createElement(long ? 'textarea' : 'input');
    if (!long) inp.type = 'text';
    inp.value = val == null ? '' : val;
    inp.addEventListener('input', function () { parent[key] = inp.value; markDirty(); });
    f.appendChild(inp); return f;
  }

  function mini(label, fn, cls) { var b = document.createElement('button'); b.className = 'minibtn' + (cls ? ' ' + cls : ''); b.type = 'button'; b.textContent = label; b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); return b; }

  /* ---------- raw JSON sync ---------- */
  function syncRaw() { $('raw').value = JSON.stringify(state.data, null, 2); }
  function rawToEditor() {
    try { var d = JSON.parse($('raw').value); state.data = d; renderEditor(); markDirty(); toast('Pushed to editor', 'ok'); }
    catch (e) { toast('Invalid JSON: ' + e.message, 'bad'); }
  }

  /* ---------- save ---------- */
  function save() {
    // if raw tab is active, prefer raw content (validate first)
    if ($('view-raw').classList.contains('active')) {
      try { state.data = JSON.parse($('raw').value); } catch (e) { toast('Fix JSON before saving: ' + e.message, 'bad'); return; }
    }
    $('saveBtn').disabled = true; $('saveState').textContent = 'saving…';
    api('/api/admin/content', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(state.data) })
      .then(function (res) {
        if (res && res.ok) { state.dirty = false; $('saveState').textContent = 'saved ✓ published'; toast('Published live', 'ok'); if (res.merged) { state.data = res.merged; syncRaw(); } loadDash(); }
        else { toast('Save failed: ' + (res && res.error || '?'), 'bad'); $('saveState').textContent = 'save failed'; }
      })
      .catch(function (e) { toast('Save error', 'bad'); $('saveState').textContent = 'error'; })
      .finally(function () { $('saveBtn').disabled = false; });
  }

  function resetDefaults() {
    if (!confirm('Reset ALL content to code defaults? This clears every admin edit.')) return;
    api('/api/admin/content', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
      .then(function () { return api('/api/admin/content'); })
      .then(function (res) { state.data = res.merged || {}; renderEditor(); syncRaw(); state.dirty = false; $('saveState').textContent = 'reset to defaults'; toast('Reset to code defaults', 'ok'); loadDash(); });
  }

  /* ---------- export / import ---------- */
  function exportJson() {
    var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'general-dank-content.json'; a.click();
  }
  function importJson(file) {
    var fr = new FileReader();
    fr.onload = function () { try { state.data = JSON.parse(fr.result); renderEditor(); syncRaw(); markDirty(); toast('Imported — remember to Save', 'ok'); } catch (e) { toast('Bad file: ' + e.message, 'bad'); } };
    fr.readAsText(file);
  }

  /* ---------- tabs ---------- */
  function switchView(v) {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-view') === v); });
    document.querySelectorAll('.view').forEach(function (s) { s.classList.remove('active'); });
    $('view-' + v).classList.add('active');
    if (v === 'raw') syncRaw();
    if (v === 'leads') loadLeads();
    if (v === 'dash') loadDash();
    if (v === 'media') loadMedia();
    if (v === 'orders') loadOrders();
    if (v === 'storefront') renderStorefront();
    if (v === 'content') renderEditor();
  }

  /* ---------- wire ---------- */
  function wire() {
    $('loginBtn').addEventListener('click', login);
    $('token').addEventListener('keydown', function (e) { if (e.key === 'Enter') login(); });
    $('logoutBtn').addEventListener('click', logout);
    $('saveBtn').addEventListener('click', save);
    document.querySelectorAll('.tab').forEach(function (t) { t.addEventListener('click', function () { switchView(t.getAttribute('data-view')); }); });
    $('resetDefaults').addEventListener('click', resetDefaults);
    // ---- Scene Graph interactions ----
    state.graphOpen = state.graphOpen || {};
    var sg = $('sceneGraph'), gdrag = null;
    if (sg) {
      sg.addEventListener('click', function (e) {
        var tog = e.target.closest('[data-toggle]');
        if (tog) { var k = tog.getAttribute('data-toggle'); state.graphOpen[k] = !state.graphOpen[k]; buildGraph(); return; }
        var n = e.target.closest('[data-path]'); if (n) selectNode(n.getAttribute('data-path'));
      });
      sg.addEventListener('dragstart', function (e) { var n = e.target.closest('.gnode.child'); if (!n) return; gdrag = { arr: n.getAttribute('data-arr'), i: +n.getAttribute('data-i') }; n.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); } catch (x) {} });
      sg.addEventListener('dragend', function () { document.querySelectorAll('#sceneGraph .dragging,#sceneGraph .drop-target').forEach(function (x) { x.classList.remove('dragging', 'drop-target'); }); });
      sg.addEventListener('dragover', function (e) { var n = e.target.closest('.gnode.child'); if (n && gdrag && n.getAttribute('data-arr') === gdrag.arr) { e.preventDefault(); n.classList.add('drop-target'); } });
      sg.addEventListener('dragleave', function (e) { var n = e.target.closest('.gnode.child'); if (n) n.classList.remove('drop-target'); });
      sg.addEventListener('drop', function (e) {
        var n = e.target.closest('.gnode.child'); if (!n || !gdrag || n.getAttribute('data-arr') !== gdrag.arr) { gdrag = null; return; }
        e.preventDefault(); var to = +n.getAttribute('data-i'), from = gdrag.i; var apath = gdrag.arr; gdrag = null;
        if (to === from) return;
        var arr = getRef(apath).value; if (!Array.isArray(arr)) return;
        var moved = arr.splice(from, 1)[0]; arr.splice(to, 0, moved);
        markDirty(); state.selected = apath + '.' + to; renderEditor();
      });
    }
    var gs = $('graphSearch'); if (gs) gs.addEventListener('input', function (e) { state.graphQ = e.target.value; buildGraph(); });
    $('rawFromEditor').addEventListener('click', syncRaw);
    $('rawToEditor').addEventListener('click', rawToEditor);
    $('exportBtn').addEventListener('click', exportJson);
    $('importFile').addEventListener('change', function (e) { if (e.target.files[0]) importJson(e.target.files[0]); });

    // storefront / pricing manager
    bindStorefront();
    // orders: status change + refresh + CSV
    $('ordersBody').addEventListener('change', function (e) { var s = e.target.closest('[data-ostat]'); if (s) updateOrderStatus(s.getAttribute('data-ostat'), s.value); });
    $('ordersRefresh').addEventListener('click', loadOrders);
    $('ordersCsv').addEventListener('click', exportOrdersCsv);
    $('leadsRefresh').addEventListener('click', loadLeads);
    $('leadsCsv').addEventListener('click', exportLeadsCsv);

    // media: upload input + drag/drop
    $('uploadInput').addEventListener('change', function (e) { if (e.target.files.length) uploadFiles(e.target.files); e.target.value = ''; });
    var dz = $('dropzone');
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); }); });
    dz.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); });

    // media grid (library tab): copy / delete / click-to-copy
    $('mediaGrid').addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]'); if (c) { copyUrl(c.getAttribute('data-copy')); return; }
      var d = e.target.closest('[data-del]'); if (d) { deleteMedia(d.getAttribute('data-del')); return; }
      var t = e.target.closest('.thumb'); if (t) copyUrl(t.getAttribute('data-url'));
    });

    // picker modal
    $('pickerClose').addEventListener('click', closePicker);
    $('pickerClear').addEventListener('click', function () { if (pickerCb) pickerCb(''); closePicker(); });
    $('picker').addEventListener('click', function (e) { if (e.target.id === 'picker') closePicker(); });
    $('pickerUpload').addEventListener('change', function (e) { if (e.target.files.length) uploadFiles(e.target.files, renderPicker); e.target.value = ''; });
    $('pickerGrid').addEventListener('click', function (e) {
      var d = e.target.closest('[data-del]'); if (d) { deleteMedia(d.getAttribute('data-del')); return; }
      var t = e.target.closest('.thumb'); if (t && pickerCb) { pickerCb(t.getAttribute('data-url')); closePicker(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('picker').classList.contains('hidden')) closePicker(); });

    window.addEventListener('beforeunload', function (e) { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });
  }

  function boot() {
    wire();
    // valid session cookie? enter straight in; otherwise the login screen stays.
    api('/api/admin/content').then(function (res) { state.data = res.merged || {}; enter(); }).catch(function () {});
  }
  boot();
})();
