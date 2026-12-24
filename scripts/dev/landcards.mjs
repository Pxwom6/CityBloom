// Dev (City Life, feature 6): the land cards on the new-city, match and map-editor screens, on a laptop, a
// phone upright and sideways, with each new land picked; and whether every card is on screen.
// Usage (after `npm run build:test`, or DIST=dir): node scripts/dev/landcards.mjs <out> [--only new,match,maps] [--lands islands,desert]
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
mkdirSync(out, { recursive: true });
const only = opt('only', 'new,match,maps').split(',');
const lands = opt('lands', 'islands,desert').split(',');
const PORT = Number(process.env.PORT ?? 4283);
const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', String(PORT), '--strictPort'],
  { stdio: 'ignore', detached: true },
);
// (Up when it answers: on a busy machine that takes a while.)
for (let k = 0; k < 120; k++) {
  if (
    await fetch(`http://localhost:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 500));
}
const { defaultBrowserType: _b, ...iphone } = devices['iPhone 13'];
const DEVICES = {
  laptop: { viewport: { width: 1280, height: 800 } },
  phone: iphone,
  side: { ...iphone, viewport: { width: 750, height: 342 } },
};
const WAYS = {
  new: [['main-play', 'main-new'], (l) => `preset-${l}`],
  match: [['main-multiplayer', 'main-match'], (l) => `match-preset-${l}`],
  maps: [['main-create', 'main-editor'], (l) => `maps-base-${l}`],
};
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  for (const [d, dev] of Object.entries(DEVICES)) {
    const ctx = await browser.newContext(dev);
    await ctx.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false }),
      ),
    );
    for (const what of only) {
      const [way, card] = WAYS[what];
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(`${what} ${d}: ${e.message}`));
      await page.goto(`http://localhost:${PORT}/`);
      await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
      for (const id of way) await page.getByTestId(id).click();
      await page.waitForTimeout(3500);
      for (const l of lands) {
        const c = page.getByTestId(card(l));
        if (d === 'laptop') {
          const box = await c.boundingBox();
          console.log(`${what} ${d} ${l}: card at ${JSON.stringify(box)}`);
        }
        await c.scrollIntoViewIfNeeded();
        await c.click();
        await page.waitForTimeout(1300);
        await page.screenshot({ path: `${out}/${what}-${d}-${l}.png` });
        if (d !== 'laptop') {
          await page.evaluate(() => document.querySelector('.mapstage, .mapsnew-land')?.scrollIntoView());
          await page.waitForTimeout(200);
          await page.screenshot({ path: `${out}/${what}-${d}-${l}-top.png` });
        }
      }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}
