/* ============================================================
   BLACKSITE Ω — WEBGL FACILITY SCENE (progressive enhancement)
   ------------------------------------------------------------
   A cinematic 3D layer: an infinite tactical corridor you
   descend through as you scroll, a volumetric intel-particle
   field, drifting fog depth, and slow orbital wireframe rings.
   Camera drifts with the cursor and pushes deeper on scroll —
   "descending through a classified facility."

   Constraints honored:
   • CSP script-src 'self' — Three.js is vendored + imported
     same-origin (CDN is blocked). Dynamic import so only
     capable desktops ever download it.
   • Guards: WebGL, fine pointer, wide viewport, motion allowed.
   • On any failure or unsupported device it does nothing and the
     2D canvas background (galaxy.js) stays in charge.
   ============================================================ */
(function () {
  'use strict';

  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function webglOK() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  }
  function shouldRun() {
    return webglOK() && !reduced() &&
      window.matchMedia && matchMedia('(pointer:fine)').matches &&
      innerWidth >= 900 && !('ontouchstart' in window);
  }

  if (!shouldRun()) return; // 2D fallback owns the background

  // theme colors from CSS custom properties (kept in sync with the palette)
  function cssHex(name, fb) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; } catch (e) { return fb; } }
  var PAL = {
    black: cssHex('--space-black', '#050506'),
    violet: cssHex('--violet', '#8A6BFF'),
    cyan: cssHex('--cyan', '#5FD0FF'),
    emerald: cssHex('--emerald', '#37F5A5'),
    gold: cssHex('--gold', '#FFC24B'),
  };

  import('/vendor/three.module.min.js')
    .then(function (THREE) { try { init(THREE); } catch (e) { console.log('scene_init_error', e && e.message); } })
    .catch(function (e) { console.log('three_load_failed', e && e.message); });

  function init(THREE) {
    var canvas = document.getElementById('webgl');
    if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'webgl'; canvas.className = 'webgl'; canvas.setAttribute('aria-hidden', 'true'); document.body.insertBefore(canvas, document.body.firstChild); }

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(dpr);

    var scene = new THREE.Scene();
    var bg = new THREE.Color(PAL.black);
    scene.fog = new THREE.FogExp2(bg.getHex(), 0.028);

    var camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 260);
    camera.position.set(0, 0.4, 14);

    var cV = new THREE.Color(PAL.cyan), cViolet = new THREE.Color(PAL.violet), cEm = new THREE.Color(PAL.emerald), cGold = new THREE.Color(PAL.gold);

    /* ---------- infinite tactical corridor (line grid) ---------- */
    var CORRIDOR = new THREE.Group();
    scene.add(CORRIDOR);
    var W = 9, H = 6;                 // corridor half-extents (x, y)
    var RINGS = 46, SPACING = 4;      // depth rings
    var DEPTH = RINGS * SPACING;
    (function buildCorridor() {
      var pos = [];
      function seg(x1, y1, z1, x2, y2, z2) { pos.push(x1, y1, z1, x2, y2, z2); }
      // cross-section rectangles at each depth
      for (var r = 0; r < RINGS; r++) {
        var z = -r * SPACING;
        seg(-W, -H, z, W, -H, z); // floor
        seg(-W, H, z, W, H, z);   // ceiling
        seg(-W, -H, z, -W, H, z); // left wall
        seg(W, -H, z, W, H, z);   // right wall
      }
      // longitudinal rails (corners + mid edges) across the whole depth
      var xs = [-W, -W / 2, 0, W / 2, W], ys = [-H, H];
      for (var i = 0; i < xs.length; i++) { seg(xs[i], -H, 0, xs[i], -H, -DEPTH); seg(xs[i], H, 0, xs[i], H, -DEPTH); }
      for (var j = 0; j < ys.length; j++) { seg(-W, ys[j], 0, -W, ys[j], -DEPTH); seg(W, ys[j], 0, W, ys[j], -DEPTH); }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      var m = new THREE.LineBasicMaterial({ color: cV, transparent: true, opacity: 0.34, fog: true });
      CORRIDOR.add(new THREE.LineSegments(g, m));
      // violet accent rail set, slightly inset, for depth richness
      var pos2 = [];
      for (var r2 = 0; r2 < RINGS; r2++) { var z2 = -r2 * SPACING; pos2.push(0, -H, z2, 0, H, z2); }
      var g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
      CORRIDOR.add(new THREE.LineSegments(g2, new THREE.LineBasicMaterial({ color: cViolet, transparent: true, opacity: 0.18, fog: true })));
    })();

    /* ---------- volumetric intel particles ---------- */
    var PART;
    (function buildParticles() {
      var N = innerWidth > 1500 ? 1600 : 1100;
      var pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      var swatch = [cV, cViolet, cEm, cGold];
      for (var i = 0; i < N; i++) {
        pos[i * 3] = (Math.random() - 0.5) * (W * 2.2);
        pos[i * 3 + 1] = (Math.random() - 0.5) * (H * 2.2);
        pos[i * 3 + 2] = -Math.random() * DEPTH;
        var c = swatch[Math.random() < 0.12 ? 3 : (Math.random() < 0.3 ? 1 : (Math.random() < 0.42 ? 2 : 0))];
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var m = new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, sizeAttenuation: true });
      PART = new THREE.Points(g, m);
      scene.add(PART);
    })();

    /* ---------- orbital wireframe rings (uplink) ---------- */
    var RINGA = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.02, 8, 80), new THREE.MeshBasicMaterial({ color: cEm, transparent: true, opacity: 0.5, wireframe: true, fog: true }));
    var RINGB = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: cGold, transparent: true, opacity: 0.4, wireframe: true, fog: true }));
    var ICO = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), new THREE.MeshBasicMaterial({ color: cViolet, transparent: true, opacity: 0.35, wireframe: true, fog: true }));
    var UPLINK = new THREE.Group();
    UPLINK.add(RINGA); UPLINK.add(RINGB); UPLINK.add(ICO);
    UPLINK.position.set(W * 0.55, H * 0.5, -20);
    scene.add(UPLINK);

    /* ---------- interaction state ---------- */
    var tmx = 0, tmy = 0, mx = 0, my = 0, scrollN = 0, tScrollN = 0;
    addEventListener('pointermove', function (e) { tmx = (e.clientX / innerWidth - 0.5); tmy = (e.clientY / innerHeight - 0.5); }, { passive: true });
    function onScroll() { var h = document.documentElement, max = h.scrollHeight - h.clientHeight; tScrollN = max > 0 ? (h.scrollTop / max) : 0; }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    function resize() {
      var w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    addEventListener('resize', resize, { passive: true }); resize();

    // take over the background: dim the 2D canvas + let galaxy.js yield its loop
    window.__three_ok = true;
    document.body.classList.add('webgl-on');

    var clock = new THREE.Clock();
    var running = true;
    function tick() {
      if (!running) return;
      if (document.hidden) { requestAnimationFrame(tick); return; }
      var t = clock.getElapsedTime();
      var dt = Math.min(clock.getDelta(), 0.05);

      // smooth the inputs
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      scrollN += (tScrollN - scrollN) * 0.06;

      // descend the corridor (constant flow + scroll depth)
      CORRIDOR.position.z += dt * 6;
      if (CORRIDOR.position.z >= SPACING) CORRIDOR.position.z -= SPACING; // seamless wrap
      // particles flow toward camera + recycle
      var p = PART.geometry.getAttribute('position');
      var flow = dt * 5.5;
      for (var i = 0; i < p.count; i++) {
        var z = p.getZ(i) + flow;
        if (z > 6) { z = -DEPTH; p.setX(i, (Math.random() - 0.5) * (W * 2.2)); p.setY(i, (Math.random() - 0.5) * (H * 2.2)); }
        p.setZ(i, z);
      }
      p.needsUpdate = true;

      // orbital uplink slow rotation
      RINGA.rotation.x = t * 0.3; RINGA.rotation.y = t * 0.18;
      RINGB.rotation.y = -t * 0.34; RINGB.rotation.z = t * 0.2;
      ICO.rotation.x = t * 0.4; ICO.rotation.y = t * 0.5;

      // cinematic camera: cursor parallax + idle bob + scroll pitch/descent
      camera.position.x += ((mx * 3.2) - camera.position.x) * 0.06;
      camera.position.y += ((0.4 - my * 2.2 - scrollN * 1.4) - camera.position.y) * 0.06;
      camera.position.z = 14 - scrollN * 6 + Math.sin(t * 0.4) * 0.3;
      camera.lookAt(mx * 1.5, 0.2 - scrollN * 0.6, -18);

      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // recover gracefully from a lost GL context → hand back to 2D
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault(); running = false; window.__three_ok = false;
      document.body.classList.remove('webgl-on');
    }, false);

    document.addEventListener('visibilitychange', function () { if (!document.hidden && running) { clock.getDelta(); } });
  }
})();
