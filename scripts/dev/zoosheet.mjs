// Dev: photographs the zoo's animals on a page of their own (scripts/dev/zoo/sheet.html), through a dev server.
// Usage: node scripts/dev/zoosheet.mjs out.jpg [query, e.g. "only=lion,panda&cell=600"] (PORT, default 4210)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const [out, query = ''] = process.argv.slice(2);
const PORT = Number(process.env.PORT ?? 4210);
const cfg = 'scripts/dev/zoo/vite.config.ts';
const server = spawn(
  'npx',
  ['vite', '--config', cfg, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  {
    stdio: 'ignore',
    detached: true,
  },
);
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  for (let k = 0; k < 120; k++) {
    const up = await fetch(`http://127.0.0.1:${PORT}/scripts/dev/zoo/sheet.html`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
  page.on('console', (m) => console.log(m.text()));
  page.on('pageerror', (e) => console.log(`page: ${String(e)}`));
  await page.goto(`http://127.0.0.1:${PORT}/scripts/dev/zoo/sheet.html?${query}`);
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 60_000 });
  const box = await page.locator('canvas').boundingBox();
  await page.screenshot({
    path: out,
    type: 'jpeg',
    quality: 86,
    clip: { x: 0, y: 0, width: box.width, height: box.height },
    fullPage: true,
  });
} finally {
  await browser.close();
  process.kill(-server.pid);
}
