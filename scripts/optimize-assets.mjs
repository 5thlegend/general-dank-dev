/* One-shot: optimize salvaged imagery in public/assets to right-sized WebP.
   Reads each file into a buffer first (so we can safely overwrite same-name
   .webp), resizes to a sane cap, encodes WebP, and removes non-webp sources. */
import sharp from 'sharp';
import { readFileSync, writeFileSync, unlinkSync, readdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';

const DIR = join(process.cwd(), 'public', 'assets');

function profile(name) {
  if (/^op-|founder-portrait|founder-card/.test(name)) return { w: 1000, h: 1300, q: 82 };
  if (/archangels|paradise/.test(name)) return { w: 1500, h: 1500, q: 76 };
  return { w: 1500, h: 1500, q: 80 };
}

const files = readdirSync(DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
let before = 0, after = 0;
for (const f of files) {
  const src = join(DIR, f);
  const { name, ext } = parse(f);
  const dest = join(DIR, name + '.webp');
  const p = profile(f);
  const buf = readFileSync(src);
  before += buf.length;
  const out = await sharp(buf)
    .resize({ width: p.w, height: p.h, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: p.q })
    .toBuffer();
  writeFileSync(dest, out);
  after += out.length;
  if (ext.toLowerCase() !== '.webp') { try { unlinkSync(src); } catch (e) {} }
  console.log(`${f.padEnd(26)} ${(buf.length / 1024).toFixed(0).padStart(6)}KB -> ${(out.length / 1024).toFixed(0).padStart(5)}KB  ${name}.webp`);
}
console.log(`\nTOTAL  ${(before / 1024 / 1024).toFixed(2)}MB -> ${(after / 1024 / 1024).toFixed(2)}MB`);
