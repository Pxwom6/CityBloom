/**
 * Takes the pictures of the tray the mayor's house is furnished from, all on one sheet, whenever a thing in it looks
 * otherwise than it did (tests/homeTray.test.ts says so).
 *   node scripts/dev/homepictures.mjs [out folder]   (without one: into src/home and scripts/lib, where they belong)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const bundle = await build({
  entryPoints: [join(root, 'scripts/dev/homepicturesstage.ts')],
  ...{ bundle: true, write: false, format: 'iife', target: 'es2022' },
});
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log(e.stack));
await page.setContent('<canvas></canvas>');
await page.addScriptTag({ content: bundle.outputFiles[0].text });
await page.waitForFunction(() => window.taken);
const { sheet, sum } = await page.evaluate(() => window.taken);
const bytes = Buffer.from(sheet.split(',')[1], 'base64');
writeFileSync(join(out ?? join(root, 'src/home'), 'tray.webp'), bytes);
writeFileSync(join(out ?? join(root, 'scripts/lib'), 'homeTray.json'), `${JSON.stringify({ sum })}\n`);
console.log(`${Math.round(bytes.length / 1024)} KB, ${sum}`);
await browser.close();
