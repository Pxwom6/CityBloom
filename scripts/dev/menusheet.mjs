// Dev (polish): every menu screen on a laptop, a phone upright and a phone sideways, to look at together.
// Usage: serve a test build (`npm run build:e2e`, `node e2e/serve.mjs dist-e2e 4190`), then
//   node scripts/dev/menusheet.mjs <out dir> [--url http://localhost:4190/CityBloom/] [--only new,load] [--devices laptop,phone,side]
// Drawn headless: on a Mac's graphics chip, elsewhere in software.
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith('--')) ?? 'test-results/menus';
const opt = (name, def) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : def);
const url = opt('url', 'http://localhost:4190/CityBloom/');
const only = opt('only', '');
const which = opt('devices', 'laptop,phone,side').split(',');
mkdirSync(out, { recursive: true });

const { defaultBrowserType: _b, ...iphone } = devices['iPhone 13'];
const DEVICES = {
  laptop: { viewport: { width: 1280, height: 800 } },
  phone: iphone,
  side: { ...iphone, viewport: { width: iphone.viewport.height, height: iphone.viewport.width } },
};
/** Each screen: the menu buttons to press for it, or an address. */
const SCREENS = {
  main: [],
  play: ['main-play'],
  multiplayer: ['main-multiplayer'],
  create: ['main-create'],
  new: ['main-play', 'main-new'],
  load: ['main-play', 'main-load'],
  scenarios: ['main-play', 'main-scenarios'],
  learn: ['main-play', 'main-learn'],
  friends: ['main-multiplayer', 'main-friends'],
  match: ['main-multiplayer', 'main-match'],
  buildings: ['main-create', 'main-buildings'],
  maps: ['main-create', 'main-editor'],
  friendmap: ['main-create', 'main-friendmap'],
  challenge: '?screen=challenge',
  settings: ['main-settings'],
  report: ['main-report'],
  submit: ['main-submit'],
  pause: '?paused=1&seed=menus&city',
};
const browser = await chromium.launch({
  args:
    process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
await Promise.all(
  which.map(async (d) => {
    const ctx = await browser.newContext(DEVICES[d]);
    await ctx.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false }),
      ),
    );
    for (const [name, way] of Object.entries(SCREENS)) {
      if (only && !only.split(',').includes(name)) continue;
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(`${name} ${d}: ${e.message}`));
      try {
        await page.goto(url + (typeof way === 'string' ? way : ''));
        await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
        if (name === 'pause') await page.getByTestId('menu-button').click();
        for (const id of typeof way === 'string' ? [] : way) {
          const b = page.getByTestId(id);
          await b.scrollIntoViewIfNeeded();
          await b.click({ timeout: 8_000 });
        }
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${out}/${name}-${d}.png`, scale: 'css' });
      } catch (e) {
        console.log(`${name} ${d}: ${e.message.split('\n')[0]}`);
      }
      await page.close();
    }
  }),
);
await browser.close();
