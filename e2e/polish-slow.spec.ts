import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext } from './helpers';
import { matchPlayer } from './match';
import { phone } from './phone';
import { settings } from './ui';

/**
 * Slow computers, phones and bad connections (December 2026): what the player sees when part of the game
 * doesn't arrive, when the page goes out of sight, and when a friend's link is the first thing opened.
 */
closeContextsAfterEach();

const PHONE = phone('iPhone 13', 'portrait');
const shell = (p: Page) => p.evaluate(() => window.__game!.getShell());
const ready = (p: Page) =>
  p.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });

test.describe('part of the game doesn’t arrive', () => {
  // (The service worker would answer for the network.)
  test.use({ ...PHONE, serviceWorkers: 'block' });

  test('a scenario that doesn’t download leaves the saved city alone, and is one press from another go', async ({
    page,
  }) => {
    await settings(page, { quality: 'phone' });
    await page.goto('./?new=1&name=Ashford&seed=abc&preset=river');
    await ready(page);
    expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(true);

    await page.route('**/scenarios/*.citybloom', (r) => r.abort());
    await page.goto('./?scenario=brink');
    await ready(page);
    const s = await shell(page);
    expect(s.mode).toBe('menu');
    expect(s.screens).toEqual(['main', 'scenarios']);
    await expect(page.getByTestId('toast')).toContainText('That scenario didn’t download');
    await page.screenshot({ path: 'test-results/polish-slow/scenario.png' });
    // Nothing to lose the saved city to: no city is running, here or when the page is put away.
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(1000);
    expect((await page.evaluate(() => window.__game!.saveList())).map((x) => x.cityName)).toEqual([
      'Ashford',
    ]);

    // The line is back: the same scenario, picked already.
    await page.unroute('**/scenarios/*.citybloom');
    await page.getByTestId('scenario-play').tap();
    await expect(page.getByTestId('scenario-brief')).toBeVisible({ timeout: 120_000 });
  });

  test('without the simulation’s code the loading screen says so, with a way to try again', async ({
    page,
  }) => {
    await settings(page, { quality: 'phone' });
    await page.route('**/worker-*.js', (r) => r.abort());
    await page.goto('./?new=1&name=Ashford&seed=abc&preset=river');
    const boot = page.locator('#boot');
    await expect(boot).toContainText('Part of the game didn’t arrive. Check your connection', {
      timeout: 60_000,
    });
    await page.screenshot({ path: 'test-results/polish-slow/no-worker.png' });
    await page.unroute('**/worker-*.js');
    await boot.getByRole('button', { name: 'Try again' }).tap();
    await ready(page);
    expect((await shell(page)).mode).toBe('play');
  });

  test('a browser that can’t draw 3D is told so', async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: []) {
        return kind.startsWith('webgl') ? null : get.call(this, kind as '2d', ...rest);
      } as typeof get;
    });
    await page.goto('./');
    await expect(page.locator('#boot')).toContainText('This browser can’t draw 3D', { timeout: 60_000 });
    await expect(page.locator('#boot').getByRole('button', { name: 'Try again' })).toBeVisible();
    await page.screenshot({ path: 'test-results/polish-slow/no-3d.png' });
  });
});

test('a city played alone waits while its page is out of sight, and takes up its speed again', async ({
  page,
}) => {
  await settings(page, { quality: 'low' });
  await page.goto('./?new=1&name=Ashford&seed=abc&preset=river');
  await ready(page);
  const sees = (what: 'hidden' | 'visible') =>
    page.evaluate((what) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => what });
      document.dispatchEvent(new Event('visibilitychange'));
    }, what);
  const tick = async () => (await page.evaluate(() => window.__game!.getState())).tick;
  await page.getByTestId('speed-3').click();
  const start = await tick();
  await expect.poll(tick).toBeGreaterThan(start);

  await sees('hidden');
  // (A tick on its way when the page went is let in.)
  await page.waitForTimeout(500);
  const left = await tick();
  await page.waitForTimeout(5000);
  expect(await tick()).toBe(left);

  await sees('visible');
  await expect(page.getByTestId('toast')).toHaveText(/Your city waited while you were away\./);
  await expect.poll(tick).toBeGreaterThan(left);
  await expect(page.getByTestId('speed-3')).toHaveClass(/active/);
});

test('a friend’s match link on a new phone: graphics for a phone, and no tips about a region', async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const host = await matchPlayer(browser, 0);
  await host.goto('./?match=new&mkind=online&mode=race&minutes=20&target=5000&preset=river&chat=0');
  await ready(host);
  await expect(host.getByTestId('match-invite')).not.toBeEmpty({ timeout: 60_000 });
  const invite = (await host.getByTestId('match-invite').textContent())!.trim();

  // Nothing kept on it: never been to the main menu, tips on.
  const ctx = await newContext(browser, PHONE);
  const sam = await ctx.newPage();
  await sam.goto(`./?match=${encodeURIComponent(invite)}`);
  await sam.getByTestId('join-name-input').fill('Sam');
  await sam.getByTestId('join-name-go').tap();
  await ready(sam);
  await expect(sam.getByTestId('match-lobby')).toBeVisible({ timeout: 60_000 });
  const s = await shell(sam);
  expect(s.settings).toMatchObject({ quality: 'phone', shadows: false, fpsCap: 30, graphicsChecked: true });
  // The tip came about three seconds in.
  await sam.waitForTimeout(6000);
  expect((await shell(sam)).tip).not.toBe('sharedRegion');
  await sam.screenshot({ path: 'test-results/polish-slow/match-lobby.png' });
});
