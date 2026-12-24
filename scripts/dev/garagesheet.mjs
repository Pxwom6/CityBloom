// A sheet of the garage's vehicles (Step Inside, src/street/garage.ts): each from the front, the side, behind and the
// driver's place. No city is loaded: a small page of its own on Vite's dev server, drawn on this Mac's graphics.
// Usage: node scripts/dev/garagesheet.mjs <out.png|jpg> [--kinds taxi,bus] [--views front,side,left,back,chase,seat,top]
//   [--night] [--as own|near|far] [--call] [--cell 422x195] [--scale 1] [--port 4280]
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'garage.png';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const on = (name) => process.argv.includes(`--${name}`);
const port = Number(flag('port', '4280'));
const cacheDir = mkdtempSync(join(tmpdir(), 'garage-'));
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: 'error',
  server: { port, strictPort: true, host: '127.0.0.1', hmr: false, watch: null, fs: { strict: false } },
  cacheDir,
  optimizeDeps: { include: ['three'], entries: [] },
});
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('page error:', e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 600)));
  await page.goto(`http://127.0.0.1:${port}/scripts/dev/garagesheet.html`);
  await page.waitForFunction(() => window.garage, null, { timeout: 60_000 });
  const ask = {
    views: flag('views', 'front,side,back,seat').split(','),
    night: on('night'),
    call: on('call'),
    as: flag('as', 'own'),
    cell: flag('cell', '422x195').split('x').map(Number),
    scale: Number(flag('scale', '1')),
  };
  const kinds = flag('kinds', '');
  const size = await page.evaluate(
    ([ask, kinds]) => window.garage.sheet({ ...ask, kinds: kinds ? kinds.split(',') : window.garage.kinds }),
    [ask, kinds],
  );
  await page.setViewportSize({ width: size.width, height: size.height });
  await page
    .locator('#c')
    .screenshot({ path: out, ...(out.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
  console.log(`${out}: ${size.width} x ${size.height}`);
} finally {
  await browser.close();
  await server.close();
  rmSync(cacheDir, { recursive: true, force: true });
}
