// Makes the site's pictures from the saved originals: family/scans/v<number>.jpg, and a small t<number>.webp.
// Run: npm run images
// family/sources.json is the list. Each source with "scan": true names its "original", a file under records/.
// A list of names there makes one record of several pages: v3.jpg, v3-2.jpg, v3-3.jpg.
// It may give "crop" [left, top, right, bottom] as fractions, for every page alike.
// "tone": "light" lifts a dark newspaper photograph. Nothing else is retouched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import tools from './assemble.cjs';

const { originals, pictures } = tools;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'family', 'scans');
const sources = JSON.parse(fs.readFileSync(path.join(root, 'family', 'sources.json'), 'utf8')).filter((s) => s.scan);
fs.mkdirSync(out, { recursive: true });
const clamp = (n, most) => Math.min(Math.max(0, n), most);

async function make({ s, file, name, first }) {
  const original = path.join(root, 'records', file || '?');
  if (!fs.existsSync(original)) throw new Error('Source ' + s.id + ' names records/' + file + ', which is not there');
  // Turned upright first, because a phone photograph is often stored on its side.
  let { data, info } = await sharp(original, { limitInputPixels: false }).rotate().toBuffer({ resolveWithObject: true });
  if (s.crop) {
    const [l, t, r, b] = s.crop, box = { left: Math.round(l * info.width), top: Math.round(t * info.height) };
    data = await sharp(data, { limitInputPixels: false }).extract({ ...box, width: Math.round(r * info.width) - box.left, height: Math.round(b * info.height) - box.top }).toBuffer();
  }
  let page = sharp(data, { limitInputPixels: false }).resize({ width: 3000, height: 3000, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' });
  if (s.tone === 'light') page = page.normalise({ lower: 0, upper: 99 }).gamma(1.8);
  const full = await page.jpeg({ quality: 76, progressive: true, mozjpeg: true }).toBuffer();
  fs.writeFileSync(path.join(out, name), full);
  if (!first) return full.length;

  // The small picture shows the part of the page that matters, not a gray blur of the whole.
  const { width: w, height: h } = await sharp(full).metadata(), [x, y, zoom] = s.detail || s.focus || [0.5, 0.5, 1];
  const tall = Math.min((w / zoom) * 0.65, h), wide = Math.min(w / zoom, tall / 0.65, w);
  const box = { left: Math.floor(clamp(x * w - wide / 2, w - wide)), top: Math.floor(clamp(y * h - tall / 2, h - tall)), width: Math.floor(wide), height: Math.floor(tall) };
  await sharp(full).extract(box).resize({ width: 360 }).webp({ quality: 55 }).toFile(path.join(out, 't' + s.i + '.webp'));
  return full.length;
}
let total = 0;
const queue = sources.flatMap((s) => pictures(s).map((name, n) => ({ s, name, file: originals(s)[n], first: !n })));
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
  while (queue.length) total += await make(queue.shift());
}));
const keep = new Set(sources.flatMap((s) => [...pictures(s), 't' + s.i + '.webp']));
for (const f of fs.readdirSync(out)) if (/^[vt]\d+(-\d+)?\.(jpg|webp)$/.test(f) && !keep.has(f)) fs.unlinkSync(path.join(out, f));
console.log('%d records, %s MB', sources.length, (total / 1e6).toFixed(1));
