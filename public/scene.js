/* ============================================================
   FOUNDRY OS™ — WebGL environment (progressive enhancement)
   ------------------------------------------------------------
   One persistent workspace that materializes on load and reacts
   to the visitor: a point of light → drifting particles → a
   wireframe cube that unfolds into a glass workspace, plus a
   central "build engine" hologram whose towers rise as services
   are toggled. Persona choice re-tints the whole environment.

   Reads a shared state set by app.js:
     window.__foundry = { build: 0..8, accent:'#hex', accent2:'#hex' }

   Constraints: Three.js is vendored + imported same-origin (CSP
   blocks CDNs) and dynamically imported so only capable desktops
   download it. Guards on WebGL / pointer / width / motion; on
   anything unsupported it no-ops and the CSS environment carries.
   ============================================================ */
(function () {
  'use strict';
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function webglOK() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function shouldRun() { return webglOK() && !reduced() && window.matchMedia && matchMedia('(pointer:fine)').matches && innerWidth >= 900 && !('ontouchstart' in window); }

  window.__foundry = window.__foundry || { build: 0, accent: '#6E8BFF', accent2: '#22D3EE' };
  window.__foundryReady = false;

  if (!shouldRun()) { document.body.classList.add('env-on'); return; } // CSS env carries it

  import('/vendor/three.module.min.js')
    .then(function (THREE) { try { init(THREE); } catch (e) { console.log('foundry_scene_error', e && e.message); document.body.classList.add('env-on'); } })
    .catch(function (e) { console.log('three_load_failed', e && e.message); document.body.classList.add('env-on'); });

  function hexRgb(hex) { var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || ''); return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0.43, 0.55, 1]; }

  function init(THREE) {
    function col(hex) { var r = hexRgb(hex); return new THREE.Color(r[0], r[1], r[2]); }
    var canvas = document.getElementById('webgl');
    if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'webgl'; canvas.className = 'webgl'; canvas.setAttribute('aria-hidden', 'true'); document.body.insertBefore(canvas, document.body.firstChild); }

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07080b, 0.05);
    var camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 120);
    camera.position.set(0, 0.6, 12);

    var accent = col(window.__foundry.accent);
    var accent2 = col(window.__foundry.accent2);

    var WORLD = new THREE.Group(); scene.add(WORLD);

    /* ---------- point of light (materialization seed) ---------- */
    var seedMat = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    var seed = new THREE.Sprite(seedMat); seed.scale.set(2.4, 2.4, 1); scene.add(seed);

    /* ---------- drifting particle field ---------- */
    var PN = innerWidth > 1500 ? 1400 : 1000;
    var pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pHome = new Float32Array(PN * 3);
    for (var i = 0; i < PN; i++) {
      var r = 6 + Math.random() * 22, a = Math.random() * Math.PI * 2, y = (Math.random() - 0.5) * 16;
      pHome[i * 3] = Math.cos(a) * r; pHome[i * 3 + 1] = y; pHome[i * 3 + 2] = Math.sin(a) * r - 6;
      // start scattered far; converge during intro
      pPos[i * 3] = pHome[i * 3] * 2.4; pPos[i * 3 + 1] = pHome[i * 3 + 1] * 2.4; pPos[i * 3 + 2] = pHome[i * 3 + 2] * 2.4;
      var c = Math.random() < 0.5 ? accent : accent2; pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    var particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
    WORLD.add(particles);

    /* ---------- wireframe cube that unfolds ---------- */
    var cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3, 3, 3)), new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0 }));
    WORLD.add(cube);

    /* ---------- floating glass panels (the workspace) ---------- */
    var PANELS = new THREE.Group(); WORLD.add(PANELS);
    var panelDefs = [[-6, 1.6, -3, 3.2, 2, -0.3], [5.4, 2, -4, 2.6, 1.7, 0.4], [-5, -2.2, -2, 2.8, 1.6, 0.2], [6, -1.6, -3, 2.4, 1.5, -0.35], [0, 3.2, -6, 3.6, 1.2, 0]];
    panelDefs.forEach(function (d) {
      var g = new THREE.PlaneGeometry(d[3], d[4]);
      var m = new THREE.MeshBasicMaterial({ color: 0x121620, transparent: true, opacity: 0, side: THREE.DoubleSide });
      var panel = new THREE.Mesh(g, m);
      panel.position.set(d[0], d[1], d[2]); panel.rotation.y = d[5];
      var edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: accent2, transparent: true, opacity: 0 }));
      panel.add(edge); panel.userData.edge = edge; panel.userData.home = new THREE.Vector3(d[0], d[1], d[2]);
      PANELS.add(panel);
    });

    /* ---------- BUILD ENGINE hologram (rises with services) ---------- */
    var ENGINE = new THREE.Group(); ENGINE.position.set(0, -0.2, -1); WORLD.add(ENGINE);
    var core = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.15, 0)), new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }));
    ENGINE.add(core);
    var ringA = new THREE.Mesh(new THREE.TorusGeometry(2, 0.015, 8, 90), new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.5, wireframe: true }));
    var ringB = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.012, 8, 90), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3, wireframe: true }));
    ringA.rotation.x = 1.1; ringB.rotation.x = 0.5; ENGINE.add(ringA); ENGINE.add(ringB);
    // 8 towers in a ring — one rises per active service
    var towers = [];
    for (var t = 0; t < 8; t++) {
      var an = t / 8 * Math.PI * 2, rad = 1.5;
      var geo = new THREE.BoxGeometry(0.22, 1, 0.22);
      var mat = new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.55 });
      var tower = new THREE.Mesh(geo, mat);
      tower.position.set(Math.cos(an) * rad, 0, Math.sin(an) * rad);
      tower.scale.y = 0.06; tower.userData.on = false;
      ENGINE.add(tower); towers.push(tower);
    }

    /* ---------- GENUBRA CORE — glow + neural constellation ---------- */
    var coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ color: accent2.clone(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    coreGlow.scale.set(4, 4, 1); ENGINE.add(coreGlow);
    var coreDot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    ENGINE.add(coreDot);
    var NEURAL = new THREE.Group(); ENGINE.add(NEURAL);
    var npts = [];
    for (var k = 0; k < 22; k++) { var ph = Math.acos(1 - 2 * (k + 0.5) / 22), th = Math.PI * (1 + Math.sqrt(5)) * k; npts.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(1.7)); }
    var nlPos = [];
    for (var a2 = 0; a2 < npts.length; a2++) for (var b2 = a2 + 1; b2 < npts.length; b2++) { if (npts[a2].distanceTo(npts[b2]) < 1.65) nlPos.push(npts[a2].x, npts[a2].y, npts[a2].z, npts[b2].x, npts[b2].y, npts[b2].z); }
    var nGeo = new THREE.BufferGeometry(); nGeo.setAttribute('position', new THREE.Float32BufferAttribute(nlPos, 3));
    var neuralLines = new THREE.LineSegments(nGeo, new THREE.LineBasicMaterial({ color: accent2.clone(), transparent: true, opacity: 0.26 })); NEURAL.add(neuralLines);
    var npf = new Float32Array(npts.length * 3); npts.forEach(function (p, i) { npf[i * 3] = p.x; npf[i * 3 + 1] = p.y; npf[i * 3 + 2] = p.z; });
    var npGeo = new THREE.BufferGeometry(); npGeo.setAttribute('position', new THREE.BufferAttribute(npf, 3));
    var neuralPts = new THREE.Points(npGeo, new THREE.PointsMaterial({ color: accent.clone(), size: 0.085, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); NEURAL.add(neuralPts);

    /* ---------- interaction + intro state ---------- */
    var tmx = 0, tmy = 0, mx = 0, my = 0, scrollN = 0, tScrollN = 0, intro = 0, t0 = performance.now();
    addEventListener('pointermove', function (e) { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
    function onScroll() { var h = document.documentElement, max = h.scrollHeight - h.clientHeight; tScrollN = max > 0 ? h.scrollTop / max : 0; }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    addEventListener('resize', resize, { passive: true }); resize();

    document.body.classList.add('env-on');
    window.__foundryReady = true;

    function retint() {
      var a = hexRgb(window.__foundry.accent), b = hexRgb(window.__foundry.accent2);
      accent.setRGB(a[0], a[1], a[2]); accent2.setRGB(b[0], b[1], b[2]);
      core.material.color.copy(accent); ringB.material.color.copy(accent); cube.material.color.copy(accent);
      ringA.material.color.copy(accent2);
      coreGlow.material.color.copy(accent2); neuralLines.material.color.copy(accent2); neuralPts.material.color.copy(accent);
      towers.forEach(function (tw) { tw.material.color.copy(accent2); });
      PANELS.children.forEach(function (p) { p.userData.edge.material.color.copy(accent2); });
      // recolor half the particles toward the new accents
      var col = pGeo.getAttribute('color');
      for (var k = 0; k < col.count; k += 2) { col.setXYZ(k, accent.r, accent.g, accent.b); col.setXYZ(k + 1, accent2.r, accent2.g, accent2.b); }
      col.needsUpdate = true;
    }
    var lastAccent = window.__foundry.accent + window.__foundry.accent2;

    var clock = new THREE.Clock();
    function tick() {
      if (document.hidden) { requestAnimationFrame(tick); return; }
      var el = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), 0.05);
      // intro progress 0->1 over ~3.4s (easeOut)
      var raw = Math.min(1, (performance.now() - t0) / 3400);
      intro = 1 - Math.pow(1 - raw, 3);

      // persona re-tint on change
      var key = window.__foundry.accent + window.__foundry.accent2;
      if (key !== lastAccent) { lastAccent = key; retint(); }

      // seed light fades as workspace appears
      seedMat.opacity = Math.max(0, 1 - intro * 1.6);
      seed.scale.setScalar(2.4 + Math.sin(el * 3) * 0.3 * (1 - intro));

      // particles converge to home
      var pp = pGeo.getAttribute('position');
      for (var i = 0; i < PN; i++) {
        var hx = pHome[i * 3], hy = pHome[i * 3 + 1], hz = pHome[i * 3 + 2];
        var sx = hx * (2.4 - 1.4 * intro), sy = hy * (2.4 - 1.4 * intro), sz = hz * (2.4 - 1.4 * intro);
        pp.setXYZ(i, sx + Math.sin(el * 0.3 + i) * 0.05, sy + Math.cos(el * 0.2 + i) * 0.05, sz);
      }
      pp.needsUpdate = true;
      particles.material.opacity = 0.3 + 0.55 * intro;

      // cube: appears then unfolds/dissolves as panels arrive
      var cubeLife = Math.min(1, raw * 2) * Math.max(0, 1 - Math.max(0, raw - 0.55) * 2.2);
      cube.material.opacity = cubeLife * 0.9;
      cube.rotation.y = el * 0.3; cube.rotation.x = el * 0.16;
      cube.scale.setScalar(0.6 + intro * 1.1);

      // panels slide/fade into position (staggered)
      PANELS.children.forEach(function (p, idx) {
        var pr = Math.max(0, Math.min(1, (raw - 0.35 - idx * 0.07) / 0.4));
        pr = 1 - Math.pow(1 - pr, 3);
        p.material.opacity = pr * 0.5;
        p.userData.edge.material.opacity = pr * 0.7;
        var h = p.userData.home;
        p.position.set(h.x, h.y + (1 - pr) * 3 * (idx % 2 ? 1 : -1), h.z);
        p.rotation.z = Math.sin(el * 0.3 + idx) * 0.02;
      });

      // build engine · GENUBRA core (right + prominent during hero, centers on scroll)
      var engIn = Math.max(0, Math.min(1, (raw - 0.5) / 0.5));
      var heroT = Math.max(0, 1 - scrollN / 0.14);
      ENGINE.position.x += ((heroT * 3.0) - ENGINE.position.x) * 0.06;
      ENGINE.position.y += ((-0.2 + heroT * 0.5) - ENGINE.position.y) * 0.06;
      ENGINE.scale.setScalar((0.4 + engIn * 0.6) * (1 + heroT * 0.35) + Math.sin(el * 0.6) * 0.01);
      NEURAL.rotation.y = el * 0.15; NEURAL.rotation.x = el * 0.08;
      coreGlow.material.opacity = (0.4 + Math.sin(el * 1.5) * 0.14) * engIn;
      coreGlow.scale.setScalar(3.6 + Math.sin(el * 1.2) * 0.4);
      coreDot.material.opacity = 0.8 * engIn;
      var build = Math.max(0, Math.min(8, window.__foundry.build | 0));
      var energy = 0.4 + build / 8 * 0.9;
      core.rotation.y = el * (0.2 + build * 0.05); core.rotation.x = el * 0.14;
      core.material.opacity = (0.5 + build / 8 * 0.5) * engIn;
      ringA.rotation.z = el * (0.3 + build * 0.04); ringB.rotation.z = -el * 0.25;
      ringA.material.opacity = 0.5 * engIn; ringB.material.opacity = 0.3 * engIn;
      for (var tw = 0; tw < towers.length; tw++) {
        var on = tw < build;
        var target = on ? (0.9 + Math.sin(el * 2 + tw) * 0.12) : 0.06;
        var s = towers[tw].scale.y; towers[tw].scale.y += (target - s) * 0.12;
        towers[tw].position.y = (towers[tw].scale.y * 1) / 2 - 0.5;
        var to = on ? 0.85 : 0.35; var mo = towers[tw].material.opacity; towers[tw].material.opacity = mo + (to * engIn - mo) * 0.1;
      }

      // cinematic camera: parallax + gentle dolly on scroll + intro pull-in
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05; scrollN += (tScrollN - scrollN) * 0.06;
      var camZ = (16 - intro * 4) - scrollN * 3.5;
      camera.position.x += ((mx * 2.4) - camera.position.x) * 0.05;
      camera.position.y += ((0.6 - my * 1.6 - scrollN * 0.8) - camera.position.y) * 0.05;
      camera.position.z += (camZ - camera.position.z) * 0.06;
      WORLD.rotation.y = mx * 0.12;
      camera.lookAt(0, 0.1 - scrollN * 0.5, -2);

      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }, false);
  }
})();
