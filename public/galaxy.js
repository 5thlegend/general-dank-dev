/* ============================================================
   GALAXY — dark-cosmic starfield + drifting GOLD particle motes
   + rare gold streaks. Amano gold-leaf suspended in deep space.
   Luxury, slow, never busy. Degrades gracefully; if the canvas
   fails the site is unaffected (CSS nebula still renders).
   ============================================================ */
(function () {
  var canvas = document.getElementById('galaxy');
  if (!canvas || !canvas.getContext) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, stars = [], motes = [], streaks = [], mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, sy = 0, tick = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    w = canvas.width = Math.floor(innerWidth * dpr);
    h = canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';

    var count = Math.min(220, Math.floor((innerWidth * innerHeight) / 9000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w, y: Math.random() * h,
        z: Math.random() * 0.8 + 0.2, r: Math.random() * 1.3 + 0.2,
        tw: Math.random() * Math.PI * 2, tws: Math.random() * 0.015 + 0.004,
        vx: (Math.random() - 0.5) * 0.06, vy: (Math.random() - 0.5) * 0.06,
        hue: Math.random() < 0.14 ? 265 : (Math.random() < 0.5 ? 190 : 210),
      });
    }

    // Gold motes — few, large, slow, glowing. The signature accent.
    var mcount = Math.min(34, Math.floor((innerWidth * innerHeight) / 46000));
    motes = [];
    for (var m = 0; m < mcount; m++) {
      motes.push({
        x: Math.random() * w, y: Math.random() * h,
        z: rand(0.35, 1), r: rand(1.1, 3.2) * dpr,
        vy: -rand(0.05, 0.22), swp: Math.random() * Math.PI * 2, sws: rand(0.004, 0.012),
        swa: rand(6, 20) * dpr, tw: Math.random() * Math.PI * 2, tws: rand(0.006, 0.02),
      });
    }
  }

  function spawnStreak() {
    var fromLeft = Math.random() < 0.5;
    streaks.push({
      x: fromLeft ? rand(0, w * 0.4) : rand(w * 0.6, w),
      y: rand(0, h * 0.5),
      vx: (fromLeft ? 1 : -1) * rand(3, 6) * dpr, vy: rand(1.4, 3) * dpr,
      life: 1, len: rand(60, 140) * dpr,
    });
  }

  function frame() {
    tick++;
    ctx.clearRect(0, 0, w, h);
    mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
    var px = (mx - 0.5) * 40 * dpr, py = (my - 0.5) * 40 * dpr;

    // constellation lines
    ctx.lineWidth = dpr;
    for (var i = 0; i < stars.length; i++) {
      var a = stars[i];
      for (var j = i + 1; j < i + 6 && j < stars.length; j++) {
        var b = stars[j];
        var dx = (a.x - b.x), dy = (a.y - b.y);
        var d2 = dx * dx + dy * dy;
        var max = (150 * dpr) * (150 * dpr);
        if (d2 < max) {
          var o = (1 - d2 / max) * 0.12;
          ctx.strokeStyle = 'rgba(124,92,255,' + o.toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x + px * a.z, a.y + py * a.z);
          ctx.lineTo(b.x + px * b.z, b.y + py * b.z);
          ctx.stroke();
        }
      }
    }

    // stars
    for (var k = 0; k < stars.length; k++) {
      var s = stars[k];
      if (!reduce) { s.x += s.vx * s.z; s.y += s.vy * s.z; s.tw += s.tws; }
      if (s.x < 0) s.x = w; if (s.x > w) s.x = 0;
      if (s.y < 0) s.y = h; if (s.y > h) s.y = 0;
      var tw = 0.55 + Math.sin(s.tw) * 0.45;
      var sx = s.x + px * s.z;
      var syy = s.y + py * s.z + (reduce ? 0 : sy * 0.025 * s.z);
      syy = ((syy % h) + h) % h;
      ctx.beginPath();
      ctx.fillStyle = 'hsla(' + s.hue + ',90%,80%,' + (tw * s.z).toFixed(3) + ')';
      ctx.arc(sx, syy, s.r * s.z * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // gold motes (radial-gradient glow — cheap, luxurious)
    for (var n = 0; n < motes.length; n++) {
      var g = motes[n];
      if (!reduce) { g.y += g.vy * g.z; g.swp += g.sws; g.tw += g.tws; }
      if (g.y < -20) { g.y = h + 20; g.x = Math.random() * w; }
      var gx = g.x + Math.sin(g.swp) * g.swa + px * g.z * 1.4;
      var gy = g.y + py * g.z + (reduce ? 0 : sy * 0.04 * g.z);
      gy = ((gy % (h + 40)) + (h + 40)) % (h + 40);
      var alpha = (0.35 + Math.sin(g.tw) * 0.35) * (0.5 + g.z * 0.5);
      var rad = g.r * (2.6 + Math.sin(g.tw) * 0.4);
      var grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad * 3.2);
      grad.addColorStop(0, 'rgba(242,215,154,' + (alpha).toFixed(3) + ')');
      grad.addColorStop(0.4, 'rgba(242,215,154,' + (alpha * 0.35).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(242,215,154,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(gx, gy, rad * 3.2, 0, Math.PI * 2); ctx.fill();
      // bright core
      ctx.fillStyle = 'rgba(255,243,214,' + Math.min(1, alpha + 0.15).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(gx, gy, Math.max(0.6, g.r * 0.5), 0, Math.PI * 2); ctx.fill();
    }

    // rare gold streaks
    if (!reduce && streaks.length < 2 && Math.random() < 0.004) spawnStreak();
    for (var t = streaks.length - 1; t >= 0; t--) {
      var st = streaks[t];
      st.x += st.vx; st.y += st.vy; st.life -= 0.012;
      if (st.life <= 0) { streaks.splice(t, 1); continue; }
      var lg = ctx.createLinearGradient(st.x, st.y, st.x - st.vx / Math.hypot(st.vx, st.vy) * st.len, st.y - st.vy / Math.hypot(st.vx, st.vy) * st.len);
      lg.addColorStop(0, 'rgba(255,243,214,' + (st.life * 0.9).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(242,215,154,0)');
      ctx.strokeStyle = lg; ctx.lineWidth = 1.6 * dpr; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx / Math.hypot(st.vx, st.vy) * st.len, st.y - st.vy / Math.hypot(st.vx, st.vy) * st.len);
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

    var MAG = '.btn.cta,.btn.primary,.pk-add,.cart-pill', cur = null;
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest(MAG);
      if (cur && b !== cur) cur.style.transform = '';
      cur = b;
      if (b) { var r = b.getBoundingClientRect(); var mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2); b.style.transform = 'translate(' + (mx * 0.22).toFixed(1) + 'px,' + (my * 0.3).toFixed(1) + 'px)'; }
    }, { passive: true });
  }
})();
