Vendored Three.js r185 (three.module.min.js + three.core.min.js) — MIT.
Served same-origin to satisfy the site CSP (script-src 'self'); CDN is blocked.
three.module.min.js imports ./three.core.min.js — keep both together.
Update: npm i three && cp node_modules/three/build/three.{module,core}.min.js public/vendor/
