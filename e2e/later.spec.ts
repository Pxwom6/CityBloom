import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, clickMain, openGame, serveTownViaApi } from './helpers';

/**
 * The parts of the game that come after the menu (`src/client/later.ts`): the menu is shown without them, they
 * come once a city is on show, and a first visit whose connection drops says so and picks up by itself.
 * (No service worker here: it would have them all already, as on every visit but the first.)
 */
test.use({ serviceWorkers: 'block' });

/** Files of these parts fetched so far, by the part's name. */
function fetched(page: Page): Set<string> {
  const got = new Set<string>();
  page.on('requestfinished', (r) => {
    const m = /\/assets\/late-(town|panels|screens|words|festivals|war|hub)-[\w-]+\.js$/.exec(
      new URL(r.url()).pathname,
    );
    if (m) got.add(m[1]!);
  });
  return got;
}
const cut = (page: Page, part: string) => page.route(`**/assets/late-${part}-*.js`, (r) => r.abort());
const mend = async (page: Page, part: string) => {
  await page.unroute(`**/assets/late-${part}-*.js`);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
};

test('the menu comes first, and each part when it is wanted', async ({ page }) => {
  const got = fetched(page);
  await page.goto('./');
  await page.getByTestId('main-menu').waitFor();
  await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'));
  expect([...got]).toEqual([]);
  // One of the further screens: fetched as it is opened.
  await clickMain(page, 'main-learn');
  await expect(page.getByTestId('learn-screen')).toBeVisible();
  expect([...got]).toEqual(['screens']);
  // A new city: its page with it, the rest behind it, and nothing of a war in peace.
  await openGame(page, '&name=Later');
  await expect(page.getByTestId('toolbar')).toBeVisible();
  await expect.poll(() => ['panels', 'screens', 'festivals', 'words'].filter((p) => !got.has(p))).toEqual([]);
  expect(got.has('war')).toBe(false);
  expect(got.has('hub')).toBe(false);
});

test('a panel that didn’t download says so, and comes once the connection is back', async ({ page }) => {
  await cut(page, 'panels');
  await openGame(page, '&name=Later');
  await page.getByTestId('open-history').click();
  const waiting = page.getByTestId('panel-waiting');
  await expect(waiting).toContainText('City history');
  await expect(waiting).toContainText('Check your connection');
  await mend(page, 'panels');
  await expect(page.getByTestId('history-panel')).toBeVisible();
  await expect(waiting).toHaveCount(0);
});

test('a screen of the menu’s that didn’t download can be left, and comes by itself', async ({ page }) => {
  await cut(page, 'screens');
  await page.goto('./');
  await clickMain(page, 'main-learn');
  await expect(page.getByTestId('learn-waiting')).toContainText('Check your connection');
  await page.getByTestId('shell-back').click();
  await expect(page.getByTestId('main-menu')).toBeVisible();
  await clickMain(page, 'main-learn');
  await mend(page, 'screens');
  await expect(page.getByTestId('learn-screen')).toBeVisible();
});

test('a month that closes before the paper’s words are here is printed when they come', async ({ page }) => {
  await cut(page, 'words');
  await openGame(page, '&seed=e2e&name=Lower%20Marsh');
  await buildTownViaApi(page);
  await serveTownViaApi(page);
  // To the next month, where an issue comes out.
  for (let k = 0; k < 8; k++) await page.evaluate(() => window.__game!.advance(180));
  await page.getByTestId('open-paper').click();
  await expect(page.getByTestId('paper-panel')).toContainText('once you’re back online');
  expect((await page.evaluate(() => window.__game!.getPaper())).issues).toHaveLength(0);
  await mend(page, 'words');
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.getPaper())).issues.length)
    .toBeGreaterThan(0);
  await expect(page.getByTestId('paper-panel')).not.toContainText('once you’re back online');
});
