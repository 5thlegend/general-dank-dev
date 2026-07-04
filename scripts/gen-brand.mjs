/* Generates public/brand.config.js from the server content spine so the
   frontend fallback can NEVER drift from what /api/config serves.
   Run: node scripts/gen-brand.mjs  (also runs on npm run dev/deploy). */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { DEFAULTS } from '../src/content.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const out = join(__dirname, '..', 'public', 'brand.config.js');

const banner = '/* AUTO-GENERATED from src/content.js by scripts/gen-brand.mjs — DO NOT EDIT.\n' +
  '   Frontend fallback used for instant first paint / offline. The live site\n' +
  '   always upgrades from GET /api/config (defaults merged with D1 overrides). */\n';

writeFileSync(out, banner + 'window.__NRC__ = ' + JSON.stringify(DEFAULTS, null, 2) + ';\n');
console.log('wrote', out);
