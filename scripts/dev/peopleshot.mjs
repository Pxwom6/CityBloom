// Dev: residents with names (City Life, feature 1): opens a saved town through the load screen, meets a
// home's people and a walker, follows some, plays on, and photographs each step on a laptop, a phone
// upright and a phone sideways, printing what the page says of them.
// Usage: node scripts/dev/peopleshot.mjs <save.citybloom> <out> --url http://localhost:4273/
//   [--only laptop,phone,sideways] [--months 14]
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const [file, out, ...rest] = process.argv.slice(2);
if (!file || !out) throw new Error('usage: node scripts/dev/peopleshot.mjs <save> <out> --url <url>');
const opt = (name, or) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : or);
const url = opt('url', 'http://localhost:4273/');
const only = opt('only', 'laptop,phone,sideways').split(',');
const months = Number(opt('months', 14));
mkdirSync(out, { recursive: true });

const { defaultBrowserType: _d, ...upright } = devices['iPhone 13'];
const { defaultBrowserType: _e, ...sideways } = devices['iPhone 13 landscape'];
const views = {
  laptop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  phone: upright,
  sideways,
};

const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  for (const name of only) {
    const ctx = await browser.newContext(views[name]);
    const page = await ctx.newPage();
    const touch = !!views[name].hasTouch;
    const press = async (id, n = 0) => {
      const el = page.getByTestId(id).nth(n);
      await (touch ? el.tap() : el.click());
    };
    const shot = async (what) => {
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/${name}-${what}.png`, scale: touch ? 'device' : 'css' });
    };
    page.on('console', (m) => m.type() === 'error' && console.log(`${name} console:`, m.text()));
    page.on('console', (m) => m.text().includes('[vite]') && console.log(m.text()));
    page.on('framenavigated', (f) => console.log('navigated', f.url()));
    page.on('pageerror', (e) => console.log(`${name} page error:`, e.message));
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, installOffered: true }),
      ),
    );
    await page.goto(url);
    await clickMain(page, 'main-load', { tap: touch });
    await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
    await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
      timeout: 180_000,
    });
    // Mid-morning, over the homes.
    await page.evaluate(async () => {
      const g = window.__game;
      const s = await g.getState();
      const now = (s.tick + 7 * 60) % 1440;
      await g.advance((10 * 60 - now + 1440) % 1440 || 1);
    });
    if (touch) {
      const open = page.getByTestId('open-people');
      if (!(await open.isVisible())) await press('open-more');
      await press('open-people');
    } else await press('open-people');
    await shot('1-empty');
    await press('people-introduce');
    await page.waitForTimeout(2500);
    await shot('2-home');
    await press('person-follow');
    await shot('3-followed');
    // The rest of the house, and a few more.
    for (let k = 0; k < 3; k++) {
      const left = page.locator('[data-testid="home-person"][aria-pressed="false"]');
      if (!(await left.count())) break;
      await (touch ? left.first().tap() : left.first().click());
      await page.waitForTimeout(300);
      const f = page.getByTestId('person-follow');
      if (await f.count()) await (touch ? f.tap() : f.click());
    }
    await page.evaluate(() => window.__game.setSpeed(1));
    // Whoever walks by. (Out from under a phone's sheet.)
    if (touch) await page.locator('[data-testid="inspector"] button[aria-label="Close"]').tap();
    const walker = await page.evaluate(async () => {
      for (let i = 0; i < 40; i++) {
        const w = window.__game.getWalkers();
        if (w.length > 3) return w.find((x) => x.purpose === 'work') ?? w[0];
        await new Promise((r) => setTimeout(r, 250));
      }
      return null;
    });
    console.log(name, 'walker', JSON.stringify(walker));
    if (walker) {
      await page.evaluate(() => window.__game.setSpeed(0));
      await page.evaluate(
        (w) => window.__game.setCamera({ x: w.x, z: w.z, distance: 45, tilt: 0.3 }),
        await page.evaluate((id) => window.__game.getWalkers().find((w) => w.id === id) ?? null, walker.id),
      );
      await page.waitForTimeout(800);
      const at = await page.evaluate((id) => {
        const w = window.__game.getWalkers().find((x) => x.id === id);
        return w && window.__game.worldToScreen(w.x, w.z);
      }, walker.id);
      if (at) await (touch ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
      await shot('4-walker');
    }
    if (months) {
      for (let m = 0; m < months; m++) {
        await page.evaluate(() => window.__game.advance(1440));
        await page.waitForTimeout(700);
      }
    }
    if (!(await page.getByTestId('people-panel').count())) {
      const open = page.getByTestId('open-people');
      if (touch && !(await open.isVisible())) await press('open-more');
      await press('open-people');
    }
    await page.waitForTimeout(3000);
    await shot('5-panel');
    await press('people-open');
    await shot('6-diary');
    const r = await page.evaluate(() => window.__game.getPeople());
    for (const f of r.followed)
      console.log(name, `${f.name}, ${f.age}, ${f.role}, ${f.where}\n   ${f.lines.join('\n   ')}`);
    console.log(name, 'asked', r.asked, 'out', JSON.stringify(r.out));
    await ctx.close();
  }
} finally {
  await browser.close();
}
