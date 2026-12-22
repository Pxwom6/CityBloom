// The top bar at every width, in peace and at war (after a build with the sub-path the e2e uses): a picture of each,
// and how it folds, how many of its buttons stay out of the More menu, and how much of the city's name shows.
// Usage: npm run build:e2e && node scripts/dev/topbars.mjs <outDir>     Env: DIST (dist-e2e), PORT (4281)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'shots/topbars';
const port = process.env.PORT ?? '4281';
mkdirSync(out, { recursive: true });
const server = spawn('node', ['e2e/serve.mjs', process.env.DIST ?? 'dist-e2e', port, '/CityBloom/'], {
  stdio: 'ignore',
});
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 1200));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const rows = [];
for (const [town, url] of [
  ['peace', '?lesson=citylife'],
  ['war', '?lesson=war'],
])
  for (const [w, h, touch] of [
    [1600, 900],
    [1440, 900],
    [1366, 768],
    [1280, 800],
    [1160, 800],
    [1100, 760],
    [390, 664, 1],
    [750, 342, 1],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      hasTouch: !!touch,
      isMobile: !!touch,
    });
    const page = await ctx.newPage();
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          tips: false,
          graphicsChecked: true,
          reportsNotice: true,
          quality: 'low',
          shadows: false,
        }),
      ),
    );
    await page.goto(`http://localhost:${port}/CityBloom/${url}`);
    await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
      timeout: 60000,
    });
    await page.evaluate(() => window.__game.waitFrames(6));
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="topbar"]');
      const city = bar.querySelector('.city');
      const seen = (id) => {
        const b = bar.querySelector(`[data-testid="${id}"]`);
        const q = b?.getBoundingClientRect();
        return !!q && q.width > 0;
      };
      return {
        bars: document.getElementById('ui').dataset.bars,
        fold: bar.dataset.fold ?? 0,
        name: city ? `${city.clientWidth}/${city.scrollWidth}` : '-',
        inBar: [
          'open-city',
          'open-history',
          'open-region',
          'open-people',
          'open-paper',
          'open-stickers',
          'open-advisors',
          'open-notifications',
          'open-war',
        ].filter(seen).length,
        width: Math.round(bar.getBoundingClientRect().width),
        more: seen('open-more'),
      };
    });
    rows.push([town, `${w}x${h}`, JSON.stringify(r)].join(' '));
    const box = await page.locator('[data-testid="topbar"]').boundingBox();
    await page.screenshot({
      path: `${out}/${town}-${w}.png`,
      clip: { x: 0, y: 0, width: w, height: Math.min(h, Math.ceil(box.y + box.height + 8)) },
    });
    await ctx.close();
  }
console.log(rows.join('\n'));
await browser.close();
process.exit(0);
