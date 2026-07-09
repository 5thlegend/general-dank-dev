/* ============================================================
   BLACKSITE Ω — TACTICAL FACILITY BACKGROUND (canvas)
   ------------------------------------------------------------
   A classified command-console field: perspective blueprint
   grid, drifting intel particles + linking data-lines, a slow
   radar sweep, and rare telemetry streaks. Cool, precise, never
   busy. Degrades gracefully — if the canvas fails, the CSS
   layers still carry the look. Same filename/binding as before.
   ============================================================ */
(function () {
  var canvas = document.getElementById('galaxy');
  if (!canvas || !canvas.getContext) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, nodes = [], streaks = [], mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, sy = 0, tick = 0;

  // palette pulled live from CSS custom properties (theme-driven)
  function cssVar(name, fallback) {
    try { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; } catch (e) { return fallback; }
  }
  var COL = { violet: cssVar('--violet', '#8A6BFF'), cyan: cssVar('--cyan', '#5FD0FF'), emerald: cssVar('--emerald', '#37F5A5'), gold: cssVar('--gold', '#FFC24B') };
  function hexToRgb(hex) { var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || ''); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [95, 208, 255]; }
  var RGB = { violet: hexToRgb(COL.violet), cyan: hexToRgb(COL.cyan), emerald: hexToRgb(COL.emerald), gold: hexToRgb(COL.gold) };
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    w = canvas.width = Math.floor(innerWidth * dpr);
    h = canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';

    // intel nodes — sparse points that link into a data mesh
    var count = Math.min(120, Math.floor((innerWidth * innerHeight) / 15000));
    nodes = [];
    for (var i = 0; i < count; i++) {
      var roll = Math.random();
      nodes.push({
        x: Math.random() * w, y: Math.random() * h,
        z: Math.random() * 0.7 + 0.3, r: rand(0.6, 1.8) * dpr,
        vx: (Math.random() - 0.5) * 0.10, vy: (Math.random() - 0.5) * 0.10,
        tw: Math.random() * Math.PI * 2, tws: rand(0.006, 0.02),
        col: roll < 0.12 ? RGB.gold : (roll < 0.30 ? RGB.violet : (roll < 0.42 ? RGB.emerald : RGB.cyan)),
      });
    }
  }

  function spawnStreak() {
    var fromLeft = Math.random() < 0.5;
    streaks.push({
      x: fromLeft ? rand(0, w * 0.4) : rand(w * 0.6, w),
      y: rand(0, h * 0.6),
      vx: (fromLeft ? 1 : -1) * rand(4, 7) * dpr, vy: rand(-1, 2) * dpr,
      life: 1, len: rand(70, 170) * dpr,
    });
  }

  // perspective blueprint grid receding to a horizon vanishing point
  function drawGrid(px, py) {
    var cx = w * 0.5 + px * 0.5, hz = h * 0.46 + py * 0.4; // horizon
    ctx.lineWidth = dpr;
    // vertical rails converging to vanishing point
    var cols = 22;
    for (var i = 0; i <= cols; i++) {
      var t = i / cols;
      var xB = t * w * 2 - w * 0.5; // spread wide across the bottom
      var a = 0.05 * (1 - Math.abs(t - 0.5) * 1.2);
      if (a <= 0) continue;
      ctx.strokeStyle = rgba(RGB.cyan, a);
      ctx.beginPath(); ctx.moveTo(xB, h); ctx.lineTo(cx, hz); ctx.stroke();
    }
    // horizontal scanlines compressing toward horizon
    var rows = 16;
    for (var j = 1; j <= rows; j++) {
      var tt = j / rows;
      var y = hz + Math.pow(tt, 2.2) * (h - hz);
      var a2 = 0.06 * (1 - tt * 0.5);
      ctx.strokeStyle = rgba(RGB.cyan, a2);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // horizon glow line
    ctx.strokeStyle = rgba(RGB.violet, 0.14);
    ctx.lineWidth = 1.4 * dpr;
    ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(w, hz); ctx.stroke();
  }

  // slow radar sweep anchored top-right
  function drawRadar() {
    var rx = w * 0.82, ry = h * 0.2, R = Math.min(w, h) * 0.34;
    var ang = (tick * 0.006) % (Math.PI * 2);
    // faint rings
    ctx.strokeStyle = rgba(RGB.emerald, 0.06);
    ctx.lineWidth = dpr;
    for (var k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(rx, ry, R * k / 3, 0, Math.PI * 2); ctx.stroke(); }
    // sweep wedge
    var grad = ctx.createRadialGradient(rx, ry, 0, rx, ry, R);
    grad.addColorStop(0, rgba(RGB.emerald, 0.16));
    grad.addColorStop(1, rgba(RGB.emerald, 0));
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(rx, ry);
    ctx.arc(rx, ry, R, ang - 0.42, ang);
    ctx.closePath(); ctx.fill();
    // leading edge
    ctx.strokeStyle = rgba(RGB.emerald, 0.28);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(ang) * R, ry + Math.sin(ang) * R); ctx.stroke();
  }

  function frame() {
    // yield the background to the WebGL facility scene when it takes over
    // (the cursor-glow + magnetic attention layer below keeps running).
    if (window.__three_ok) { ctx.clearRect(0, 0, w, h); ticking = false; return; }
    tick++;
    ctx.clearRect(0, 0, w, h);
    mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
    var px = (mx - 0.5) * 40 * dpr, py = (my - 0.5) * 40 * dpr;

    drawGrid(px, py);
    if (!reduce) drawRadar();

    // data-mesh links between nearby nodes
    ctx.lineWidth = dpr;
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < i + 7 && j < nodes.length; j++) {
        var b = nodes[j];
        var dx = (a.x - b.x), dy = (a.y - b.y);
        var d2 = dx * dx + dy * dy;
        var max = (160 * dpr) * (160 * dpr);
        if (d2 < max) {
          var o = (1 - d2 / max) * 0.10;
          ctx.strokeStyle = rgba(RGB.cyan, o);
          ctx.beginPath();
          ctx.moveTo(a.x + px * a.z, a.y + py * a.z);
          ctx.lineTo(b.x + px * b.z, b.y + py * b.z);
          ctx.stroke();
        }
      }
    }

    // nodes
    for (var n = 0; n < nodes.length; n++) {
      var s = nodes[n];
      if (!reduce) { s.x += s.vx * s.z; s.y += s.vy * s.z; s.tw += s.tws; }
      if (s.x < 0) s.x = w; if (s.x > w) s.x = 0;
      if (s.y < 0) s.y = h; if (s.y > h) s.y = 0;
      var twk = 0.5 + Math.sin(s.tw) * 0.5;
      var nx = s.x + px * s.z, ny = s.y + py * s.z + (reduce ? 0 : sy * 0.02 * s.z);
      ny = ((ny % h) + h) % h;
      // glow
      var rad = s.r * 3.2;
      var g = ctx.createRadialGradient(nx, ny, 0, nx, ny, rad);
      g.addColorStop(0, rgba(s.col, (0.5 + twk * 0.4) * 0.6));
      g.addColorStop(1, rgba(s.col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nx, ny, rad, 0, Math.PI * 2); ctx.fill();
      // core
      ctx.fillStyle = rgba(s.col, Math.min(1, 0.4 + twk * 0.6));
      ctx.beginPath(); ctx.arc(nx, ny, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // telemetry streaks
    if (!reduce && streaks.length < 2 && Math.random() < 0.005) spawnStreak();
    for (var t = streaks.length - 1; t >= 0; t--) {
      var st = streaks[t];
      st.x += st.vx; st.y += st.vy; st.life -= 0.012;
      if (st.life <= 0) { streaks.splice(t, 1); continue; }
      var hyp = Math.hypot(st.vx, st.vy) || 1;
      var lg = ctx.createLinearGradient(st.x, st.y, st.x - st.vx / hyp * st.len, st.y - st.vy / hyp * st.len);
      lg.addColorStop(0, rgba(RGB.gold, st.life * 0.8));
      lg.addColorStop(1, rgba(RGB.gold, 0));
      ctx.strokeStyle = lg; ctx.lineWidth = 1.5 * dpr; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx / hyp * st.len, st.y - st.vy / hyp * st.len);
      ctx.stroke();
    }

    if (!reduce && !document.hidden) requestAnimationFrame(frame); else ticking = false;
  }

  addEventListener('resize', resize, { passive: true });
  addEventListener('pointermove', function (e) { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; }, { passive: true });
  addEventListener('scroll', function () { sy = window.scrollY || window.pageYOffset || 0; }, { passive: true });

  var ticking = false;
  function start() { if (ticking) return; ticking = true; requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !reduce) start(); }, { passive: true });

  resize();
  if (reduce) { frame(); } else { start(); }

  /* ---------- attention layer: cursor glow + magnetic buttons ---------- */
  if (!reduce && window.matchMedia && matchMedia('(pointer:fine)').matches && !('ontouchstart' in window)) {
    var glow = document.createElement('div'); glow.className = 'cursor-glow'; document.body.appendChild(glow);
    var gx = innerWidth / 2, gy = innerHeight / 2, tgx = gx, tgy = gy;
    addEventListener('pointermove', function (e) { tgx = e.clientX; tgy = e.clientY; glow.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', function () { glow.classList.remove('on'); });
    (function gloop() { if (!document.hidden) { gx += (tgx - gx) * 0.16; gy += (tgy - gy) * 0.16; glow.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px) translate(-50%,-50%)'; } requestAnimationFrame(gloop); })();

    var MAG = '.btn.cta,.btn.primary,.pk-add,.cart-pill,.vector-orb', cur = null;
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest(MAG);
      if (cur && b !== cur) cur.style.transform = '';
      cur = b;
      if (b) { var r = b.getBoundingClientRect(); var mmx = e.clientX - (r.left + r.width / 2), mmy = e.clientY - (r.top + r.height / 2); b.style.transform = 'translate(' + (mmx * 0.22).toFixed(1) + 'px,' + (mmy * 0.3).toFixed(1) + 'px)'; }
    }, { passive: true });
  }
})();
