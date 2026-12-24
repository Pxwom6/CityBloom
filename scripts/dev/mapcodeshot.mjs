// Dev (maps shared with a code): one page shares a map, another looks it up, on a laptop and the phones.
// Usage: serve a test build and run the local relay it was built for, then
//   node scripts/dev/mapcodeshot.mjs <out dir> [--url http://localhost:4220/CityBloom/] [--devices laptop,phone,side,small]
// Every picture is of a real code: the map is made in the editor's own way (`?editor=new`), saved and shared.
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = (name, def) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : def);
const out = args.find((a) => !a.startsWith('--')) ?? 'test-results/mapcodes';
const url = opt('url', 'http://localhost:4220/CityBloom/');
const which = opt('devices', 'laptop,phone,side,small').split(',');
mkdirSync(out, { recursive: true });
const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
const DEVICES = {
  laptop: { viewport: { width: 1280, height: 800 } },
  phone: { ...iphone, viewport: { width: 390, height: 844 } },
  side: { ...iphone, viewport: { width: 844, height: 390 } },
  // An iPhone SE sideways, with Safari's bars.
  small: { ...iphone, viewport: { width: 667, height: 320 } },
};
const browser = await chromium.launch({
  args:
    process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const context = async (d) => {
  const ctx = await browser.newContext(DEVICES[d]);
  // A phone has a share sheet of its own, which its emulation doesn't.
  if (d !== 'laptop') await ctx.addInitScript(() => (navigator.share = () => Promise.resolve()));
  await ctx.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false }),
    ),
  );
  return ctx;
};
const ready = (page) => page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
const errors = (page, name) => page.on('pageerror', (e) => console.log(`${name}: ${e.message}`));

// The maker, on a laptop: a land from the editor, saved, and shared from the editor's own bar.
const maker = await context('laptop');
const desk = await maker.newPage();
errors(desk, 'maker');
await desk.goto(
  `${url}?editor=new&seed=${opt('seed', 'pelican')}&preset=${opt('land', 'coast')}&name=Pelican%20Point`,
);
await ready(desk);
await desk.getByTestId('editor-share').click();
await desk.getByTestId('mapcode').waitFor({ timeout: 60_000 });
await desk.waitForTimeout(1200);
await desk.screenshot({ path: `${out}/editor-share-laptop.png`, scale: 'css' });
const code = await desk.getByTestId('mapcode').getAttribute('data-code');
console.log('code', code);

for (const d of which) {
  // Another device each time: a fresh browser that has never seen the map.
  const ctx = await context(d);
  const page = await ctx.newPage();
  errors(page, d);
  const snap = async (name) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${name}-${d}.png`, scale: 'css' });
  };
  await page.goto(url);
  await ready(page);
  await page.getByTestId('main-create').click();
  await snap('create');
  await page.getByTestId('main-friendmap').click();
  await page.getByTestId('friendmap-code').waitFor();
  await snap('ask');
  await page.getByTestId('friendmap-code').fill('K7QM-2RXP');
  await page.getByTestId('friendmap-problem').waitFor();
  await snap('wrong');
  await page.getByTestId('friendmap-code').fill(code.toLowerCase().replace('-', ' '));
  await page.getByTestId('friendmap-play').waitFor();
  await snap('found');
  await page.getByTestId('friendmap-name').fill('Seagull Bay');
  await page.getByTestId('friendmap-keep').click();
  await snap('kept');
  await page.getByTestId('shell-back').click();
  await page.getByTestId('main-editor').click();
  await page.getByTestId('maps-list').waitFor();
  await page.waitForTimeout(1500);
  await snap('maps');
  await page.locator('[data-testid^="maps-share-"]').first().click();
  await page.getByTestId('mapcode').waitFor();
  await snap('share');
  await page.getByTestId('shell-back').click();
  await page.getByTestId('shell-back').click();
  await page.getByTestId('main-back').click();
  await page.getByTestId('main-play').click();
  await page.getByTestId('main-new').click();
  await page.getByTestId('newmap-friend').scrollIntoViewIfNeeded();
  await snap('new');
  await ctx.close();
}
await browser.close();
