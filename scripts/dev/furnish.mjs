/**
 * Tries the furnishing of the mayor's house with a thumb, without the game: a few drags by touch on a phone held sideways,
 * and a picture of each moment.
 *   node scripts/dev/furnish.mjs <out folder> [--upright] [--full]
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const out = process.argv[2];
const upright = process.argv.includes('--upright');
const full = process.argv.includes('--full');
mkdirSync(out, { recursive: true });
const bundle = await build({
  entryPoints: [join(root, 'scripts/dev/furnishstage.tsx')],
  ...{
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    // (The styles are put into the page below.)
    loader: { '.css': 'empty' },
    // (`?inline`, as the game's own build has it.)
    plugins: [
      {
        name: 'inline',
        setup(b) {
          b.onResolve({ filter: /\?inline$/ }, (a) => ({
            path: join(a.resolveDir, a.path.slice(0, -7)),
            namespace: 'inline',
          }));
          b.onLoad({ filter: /.*/, namespace: 'inline' }, (a) => ({
            contents: readFileSync(a.path),
            loader: 'dataurl',
          }));
        },
      },
    ],
  },
});
const css = ['tokens', 'inside', 'furnish'].map((f) =>
  readFileSync(join(root, `src/ui/styles/${f}.css`), 'utf8'),
);
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
});
const size = upright ? { width: 390, height: 664 } : { width: 844, height: 390 };
const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 900)));
page.on('pageerror', (e) => console.log(e.stack));
await page.setContent(
  `<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css.join('\n')}
   body{margin:0;font-family:var(--font-family)} button{appearance:none;border:0;font:inherit;color:inherit}</style>
   <div class="ins" id="app" style="opacity:1"><div class="ins-canvas" style="opacity:1"><canvas></canvas></div><div id="room"></div></div>`,
);
if (full) await page.evaluate(() => (window.FULL = true));
// (The bedroom only has its picture taken: by day, by night, and what is on the shelf downstairs from near.)
const up = process.argv.includes('--up');
if (up) await page.evaluate(() => (window.UP = true));
await page.addScriptTag({ content: bundle.outputFiles[0].text });
await page.waitForFunction(() => window.trial?.view.stats.frames > 5);
const cdp = await page.context().newCDPSession(page);
let n = 0;
const shot = async (name) =>
  page.screenshot({ path: join(out, `${String(++n).padStart(2, '0')}-${name}.png`) });
const touch = (type, points) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
/** A thumb goes from one place to another in so many steps; `mid`: a picture on the way. */
const drag = async (from, to, mid, steps = 24) => {
  await touch('touchStart', [from]);
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    await touch('touchMove', [[from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]]);
    await page.waitForTimeout(16);
    if (mid && i === Math.round(steps * 0.7)) await shot(mid);
  }
  await page.waitForTimeout(160);
  if (mid) await shot(`${mid}-held`);
  await touch('touchEnd', []);
  await page.waitForTimeout(700);
};
const tap = async (at) => {
  await touch('touchStart', [at]);
  await page.waitForTimeout(60);
  await touch('touchEnd', []);
};
const at = (k) => page.evaluate((k) => window.trial.at(k), k);
const tile = async (id) => {
  await page.getByTestId(`furnish-${id}`).scrollIntoViewIfNeeded();
  const b = await page.getByTestId(`furnish-${id}`).boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
await page.waitForTimeout(300);
await shot('room');
if (up) {
  await page.evaluate(() => window.trial.when({ hour: 21, season: 'summer', weather: 'clear' }));
  await page.waitForTimeout(300);
  await shot('night');
  console.log(JSON.stringify(await page.evaluate(() => window.trial.view.stats)));
  await browser.close();
  process.exit(0);
}
const sofa = await at(2);
await drag(sofa, [sofa[0] - 190, sofa[1] + 40], 'sofa');
await shot('sofa-down');
await tap(await at(1));
await page.waitForTimeout(170);
await shot('chair-turning');
await page.waitForTimeout(700);
// What was touched last goes with a drag on the bare floor.
await drag([size.width * 0.55, size.height * 0.8], [size.width * 0.42, size.height * 0.6], 'chair-from-afar');
await shot('chair-down');
await drag(await tile('table'), [size.width * 0.38, size.height * 0.55], 'table-out');
await shot('table-down');
await tap(await tile('lamp'));
await page.waitForTimeout(250);
await shot('lamp-falls');
await page.waitForTimeout(700);
await shot('lamp-down');
const t = await page.getByTestId('furnish-tray').boundingBox();
await drag(await at(3), [t.x + t.width / 2, t.y + t.height / 2], 'rug-sold');
await shot('end');
await page.evaluate(() => window.trial.when({ hour: 21, season: 'summer', weather: 'clear' }));
await page.waitForTimeout(300);
await shot('night');
console.log(
  JSON.stringify(
    await page.evaluate(() => ({
      log: window.trial.log.join(' '),
      things: window.trial.things(),
      remake: window.trial.spent.remake.map((v) => Math.round(v)),
      stats: window.trial.view.stats,
    })),
    null,
    1,
  ),
);
await browser.close();
