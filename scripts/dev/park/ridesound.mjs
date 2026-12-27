// Dev (theme park): a whole round of every ride, heard from its first seat by somebody who presses the button now and then
// (docs/plans/theme-park.md, "All eight, one after another"): how loud it is all in all, through a phone's speaker too, and
// at its loudest. With friends (`--with 2`) or alone.
// Usage: node scripts/dev/park/ridesound.mjs [--with n] [--only slide,ship] [--wav <folder>]
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or); // prettier-ignore
const wav = arg('wav', null);
const { outputFiles } = await build({
  entryPoints: ['scripts/dev/park/ridesound.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  define: { 'import.meta.url': '"about:blank"' },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto('about:blank');
  await page.addScriptTag({ content: outputFiles[0].text });
  const kinds = arg('only', 'coaster,wheel,tower,ship,carousel,teacups,haunted,slide,dodgems').split(',');
  console.log('              seconds    all  phone   peak  loudest at (s)');
  for (const kind of kinds) {
    const r = await page.evaluate(([k, n]) => window.heard(k, n), [kind, Number(arg('with', '0'))]);
    const f = (v, n = 1, w = 7) => v.toFixed(n).padStart(w);
    console.log(kind.padEnd(14), f(r.seconds, 0, 6), f(r.all), f(r.phone), f(r.peak, 2), '  ', r.loudest.map(([t, db]) => `${t.toFixed(0)}: ${db.toFixed(0)}`).join('  ')); // prettier-ignore
    if (!wav) continue;
    mkdirSync(wav, { recursive: true });
    const pcm = Buffer.from(Int16Array.from(r.pcm).buffer);
    const h = Buffer.alloc(44);
    h.write('RIFF', 0);
    h.writeUInt32LE(36 + pcm.length, 4);
    h.write('WAVEfmt ', 8);
    h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20);
    h.writeUInt16LE(1, 22);
    h.writeUInt32LE(r.rate, 24);
    h.writeUInt32LE(r.rate * 2, 28);
    h.writeUInt16LE(2, 32);
    h.writeUInt16LE(16, 34);
    h.write('data', 36);
    h.writeUInt32LE(pcm.length, 40);
    writeFileSync(`${wav}/${kind}.wav`, Buffer.concat([h, pcm]));
  }
} finally {
  await browser.close();
}
