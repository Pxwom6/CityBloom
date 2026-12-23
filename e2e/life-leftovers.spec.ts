import { expect, test, type Page } from '@playwright/test';
import { settled } from './helpers';
import { phone } from './phone';
import { frames, openScenario, settings, state } from './ui';

/**
 * Small faults seen in the last two updates (City Life's last round), through the interface: a war city's name
 * fits its bar, a scenario's clock starts at the months there are, a new version taken in the middle of a lesson
 * isn't a city that couldn't be saved, and all seven lands of the map editor are in sight on a phone held upright.
 */

const box = async (p: Page, testId: string) => (await p.getByTestId(testId).boundingBox())!;

/** A picture to look at, beside the test's results. */
async function keep(p: Page, name: string): Promise<void> {
  await settled(p);
  await frames(p, 2);
  await p.screenshot({ path: test.info().outputPath(`${name}.png`), animations: 'disabled' });
}

async function open(p: Page, url: string): Promise<void> {
  await settings(p);
  await p.goto(url);
  await p.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 120_000,
  });
  await frames(p, 4);
}

test('a war city’s bar folds its buttons away before it cuts the city’s name', async ({ page }) => {
  await open(page, './?lesson=war');
  const name = page.locator('.topbar .city');
  const cut = () => name.evaluate((el) => el.scrollWidth - el.clientWidth);
  for (const width of [1366, 1280, 1160]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(cut, `at ${width} px`).toBeLessThan(2);
    const bar = await box(page, 'topbar');
    expect(bar.x).toBeGreaterThanOrEqual(0);
    expect(bar.x + bar.width).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(cut).toBeLessThan(2);
  await keep(page, 'warbar');
});

test('a scenario’s clock starts at the months it gives', async ({ page }) => {
  await openScenario(page, 'gridlock', '');
  const months = await page.evaluate(async () => (await window.__game!.getState()).scenario?.monthsLeft);
  expect(months).toBeGreaterThan(0);
  expect(months! % 1).toBe(0);
  await expect(page.getByTestId('open-goals')).toContainText(`${months} mo left`);
});

test('a new version taken in the middle of a lesson says what becomes of it', async ({ page }) => {
  await open(page, './?lesson=citylife');
  await page.evaluate(() => window.__game!.updateWaiting());
  const notice = page.getByTestId('update-notice');
  await expect(notice).toContainText('the lesson starts again from Learn');
  const again = page.waitForEvent('load');
  await page.getByTestId('update-reload').click();
  await again;
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'menu');
  await expect(page.getByTestId('toast').filter({ hasText: 'could not be saved' })).toHaveCount(0);
  // In a city of the player's own it is saved first, as ever.
  await open(page, './?seed=update&preset=river');
  await page.evaluate(() => window.__game!.updateWaiting());
  await expect(notice).toContainText('your city is saved first');
  expect((await state(page)).cityName).toBeTruthy();
});

test.describe('on a phone', () => {
  test.use(phone('iPhone 13', 'portrait'));

  test('all seven lands of the map editor are in sight', async ({ page }) => {
    await settings(page);
    await page.goto('./');
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120_000 });
    await page.getByTestId('main-create').tap();
    await page.getByTestId('main-editor').tap();
    const cards = page.locator('[data-testid^="maps-base-"]');
    await expect(cards).toHaveCount(7);
    await cards.last().locator('img').waitFor();
    const at = await cards.evaluateAll((els) =>
      els.map((e) => {
        const b = e.getBoundingClientRect();
        const name = e.querySelector('strong')!;
        return {
          left: b.left,
          right: b.right,
          top: Math.round(b.top),
          height: b.height,
          whole: name.scrollWidth <= name.clientWidth + 1,
        };
      }),
    );
    const { width } = page.viewportSize()!;
    for (const c of at) {
      expect(c.left).toBeGreaterThanOrEqual(0);
      expect(c.right).toBeLessThanOrEqual(width);
      expect(c.height).toBeGreaterThanOrEqual(44);
      expect(c.whole, 'a name cut short').toBe(true);
    }
    expect(new Set(at.map((c) => c.top)).size, 'rows').toBe(2);
    await cards.last().scrollIntoViewIfNeeded();
    await keep(page, 'maps');
  });
});
