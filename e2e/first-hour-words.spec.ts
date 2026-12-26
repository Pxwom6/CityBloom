import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { buildTownViaApi, clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems } from './phone';
import { frames, pauseMenu, settings } from './ui';

/**
 * What the first hour, played on a phone, left to be said (docs/plans/first-hour-2.md): that a town is for walking in,
 * what a power plant costs, who needs the mayor first, how a friend gets the link, whose thumb walks, and what the
 * street's coins are.
 */
const QUICK = {
  ...{ reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near', installOffered: true },
  ...{ autoGraphics: 'phone', roomIntro: true },
};
const menu = async (page: Page) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'menu', null, {
    timeout: 180_000,
  });
};
const playing = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );

for (const orient of ['landscape', 'portrait'] as const) {
  const phone = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...phone.use, serviceWorkers: 'block', actionTimeout: 30_000 });
    test.beforeEach(({ page }) => insets(page, phone.insets));

    test(`the menu says to somebody new that a town is for walking in (${orient})`, async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await settings(page, QUICK);
      await menu(page);
      const play = page.getByTestId('main-play');
      await expect(play).toContainText('Build a town, then walk its streets');
      expect(await phoneProblems(page, '[data-testid="main-top"]')).toEqual([]);
      // (The words keep clear of the houses beside them.)
      const [words, art] = await play.evaluate((el) =>
        ['.mm-place-text small', '.mm-place-art svg'].map((q) => {
          const range = document.createRange();
          range.selectNodeContents(el.querySelector(q)!);
          return range.getBoundingClientRect().toJSON() as DOMRect;
        }),
      );
      expect(words!.right).toBeLessThan(art!.right);
      expect(words!.bottom).toBeLessThan((await play.boundingBox())!.y + (await play.boundingBox())!.height);
      errs.check();
    });

    test(`a town without power: what each plant costs, and who needs the mayor first (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      await settings(page, QUICK);
      await page.goto('./?paused=1&seed=phone');
      await playing(page);
      await page.getByTestId('tool-build').tap();
      await page.getByTestId('tool-power').tap();
      const row = page.getByTestId('place-options');
      await expect(page.getByTestId('place-wind')).toHaveText(/^Wind turbines\s*\$3,500$/);
      await expect(page.getByTestId('place-coal')).toHaveText(/^Coal power plant\s*\$16,000$/);
      // A locked one says what opens it, when it is held; not yet what it would cost.
      await expect(page.getByTestId('place-gas')).toHaveText('Gas power plant');
      expect((await row.boundingBox())!.height).toBeLessThan(64);
      expect(await phoneProblems(page, '[data-testid="place-options"]')).toEqual([]);

      await buildTownViaApi(page);
      await page.evaluate(() => window.__game!.advance(1440));
      await frames(page, 2);
      await page.getByTestId('tool-select').tap();
      await page.keyboard.press('j');
      const list = page.getByTestId('advisors').locator('.advisor');
      await expect(list.first()).toContainText('Urgent');
      const tones = await list.evaluateAll((all) =>
        all.map((el) =>
          ['good', 'notice', 'warning', 'urgent'].findIndex((tone) => el.classList.contains(tone)),
        ),
      );
      expect(tones.length).toBeGreaterThan(3);
      expect(tones).toEqual([...tones].sort((a, b) => b - a));
      errs.check();
    });

    test(`a friend is sent the link by the phone’s own sheet (${orient})`, async ({ page }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      await settings(page, { ...QUICK, tutorialSeen: ['firstMate'] });
      await page.addInitScript(() => {
        const shared: ShareData[] = [];
        Object.assign(window, { shared });
        navigator.share = (d) => {
          shared.push(d ?? {});
          return Promise.resolve();
        };
      });
      await page.goto('./?paused=1&seed=phone&name=Samford');
      await playing(page);
      await pauseMenu(page);
      await page.getByTestId('pause-invite').tap();
      const send = page.getByTestId('room-send');
      await expect(send).toBeVisible({ timeout: 60_000 });
      expect(await phoneProblems(page, '[data-testid="room-panel"]')).toEqual([]);
      await send.tap();
      const link = await page.getByTestId('room-link').inputValue();
      expect(link).toContain('?join=');
      expect(await page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared)).toEqual([
        { text: 'Come and build Samford with me in Citybloom', url: link },
      ]);
      await expect(page.getByTestId('room-copy')).toBeVisible();
      errs.check();
    });

    test(`down in the street: whose thumb walks, and what coins are (${orient})`, async ({ page }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      await settings(page, { ...QUICK, streetCard: false });
      await menu(page);
      await clickMain(page, 'main-load', { tap: true });
      await Promise.all([
        page.waitForURL(/\?load=/),
        page.getByTestId('import-file').setInputFiles({
          ...{ name: 'town.citybloom', mimeType: 'application/octet-stream' },
          buffer: readFileSync('Saves/Ashton.citybloom'),
        }),
      ]);
      await playing(page);
      await page.evaluate(() => window.__game!.street.goDown({ x: 257, z: 1401 }));
      const swap = page.getByTestId('street-swap');
      await expect(swap).toHaveText('Walk with the other thumb', { timeout: 120_000 });
      const words = page.getByTestId('street-card');
      await expect(words).toHaveAttribute('data-hand', 'right');
      await swap.tap();
      await expect(words).toHaveAttribute('data-hand', 'left');
      expect(await phoneProblems(page, '[data-testid="street-card"]')).toEqual([]);
      // To somebody who has walked before, the jobs are there: their coins are a score.
      await page.getByTestId('street-up').tap();
      await expect
        .poll(() => page.evaluate(() => window.__game!.street.now()), { timeout: 60_000 })
        .toBeNull();
      await page.evaluate(() => {
        window.__game!.setSettings({ streetCard: true });
        window.__game!.street.goDown({ x: 257, z: 1401 });
      });
      await page.getByTestId('jobs-open').tap();
      const coins = page.getByTestId('jobs-coins');
      await coins.scrollIntoViewIfNeeded();
      await expect(coins).toHaveText('Coins are your score, not the city’s money.');
      expect(await phoneProblems(page, '[data-testid="jobs-list"]')).toEqual([]);
      errs.check();
    });
  });
}

test('at a desk the link is copied: there is no sheet to send it by', async ({ page }) => {
  test.setTimeout(300_000);
  await settings(page, { ...QUICK, tutorialSeen: ['firstMate'] });
  await page.addInitScript(() => void (navigator.share = () => Promise.resolve()));
  await page.goto('./?paused=1&seed=phone&name=Samford');
  await playing(page);
  await pauseMenu(page);
  await page.getByTestId('pause-invite').click();
  await expect(page.getByTestId('room-copy')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('room-send')).toHaveCount(0);
});
