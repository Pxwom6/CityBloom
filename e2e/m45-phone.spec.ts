import { expect, test, type Page } from '@playwright/test';
import { PLAYS_H264, closeContextsAfterEach, videoLoaded } from './helpers';
import { phone, phoneProblems, type Orient } from './phone';
import { frames } from './ui';

closeContextsAfterEach();
test.use(PLAYS_H264);

/**
 * M45 on phones, by touch: an iPhone and an Android phone (Playwright's emulation), each upright and
 * sideways. A town records a few frames; City history (from the top bar's More) shows the Timelapse
 * line, and Make timelapse's card is checked for what a finger needs (nothing off the screen, presses
 * of 44 px). Upright on the iPhone and sideways on the Pixel, a 15 second video is made by touch and the
 * card is checked again with the video in it.
 */
const cases: [string, Orient, boolean][] = [
  ['iPhone 13', 'portrait', true],
  ['iPhone 13', 'landscape', false],
  ['Pixel 7', 'portrait', false],
  ['Pixel 7', 'landscape', true],
];

async function check(p: Page, scope: string, where: string): Promise<void> {
  await frames(p, 2);
  expect(await phoneProblems(p, scope), where).toEqual([]);
}

for (const [device, orient, make] of cases) {
  test.describe(`${device} ${orient}`, () => {
    test.use({ ...phone(device, orient) });
    test(`the timelapse by touch${make ? ', a video made' : ''}`, async ({ page }) => {
      test.setTimeout(make ? 420_000 : 200_000);
      const tag = `${device.replace(/ /g, '')}-${orient}`;
      await page.addInitScript(() => {
        const key = 'citybloom.settings';
        const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
        localStorage.setItem(
          key,
          JSON.stringify({ ...s, tips: false, graphicsChecked: true, reportsNotice: true }),
        );
      });
      await page.goto('./?seed=tlphone&preset=river&name=Pocketton');
      await page.waitForFunction(
        () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
        null,
        { timeout: 120_000 },
      );
      // A small town, and a few frames of each view (drawn on the phone's own canvas shape).
      await page.evaluate(async () => {
        const g = window.__game!;
        g.setSpeed(0);
        const s = await g.getState();
        const c = { x: 24, z: s.highwayZ };
        await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
        await g.dispatch({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + 400, z: c.z }] });
        await g.dispatch({
          type: 'zone',
          zone: 'R',
          area: {
            kind: 'brush',
            points: [
              { x: c.x + 20, z: c.z - 40 },
              { x: c.x + 390, z: c.z - 40 },
            ],
            radius: 30,
          },
        });
      });
      for (let k = 0; k < 6; k++) {
        await page.evaluate(() => window.__game!.advance(720));
        const before = (await page.evaluate(() => window.__game!.getTimelapse())).captures;
        await page.evaluate(() => window.__game!.captureTimelapse());
        await page.waitForFunction(
          (n) => window.__game!.getTimelapse().then((t) => t.captures > n && !t.busy),
          before,
        );
      }
      const t = await page.evaluate(() => window.__game!.getTimelapse());
      expect(Math.min(t.frames.wide, t.frames.orbit)).toBeGreaterThanOrEqual(3);
      // Every frame kept is counted. (One the game takes as this is read is in the store a moment before its count.)
      await expect
        .poll(async () => {
          const { frames: n, stored } = await page.evaluate(() => window.__game!.getTimelapse());
          return [stored.wide.length - n.wide, stored.orbit.length - n.orbit];
        })
        .toEqual([0, 0]);
      // City history: in the top bar's More on a phone.
      if (await page.getByTestId('open-more').isVisible()) await page.getByTestId('open-more').tap();
      await page.getByTestId('open-history').tap();
      await expect(page.getByTestId('timelapse-section')).toBeVisible();
      await check(page, '[data-testid=timelapse-section]', `${tag} timelapse line`);
      await page.getByTestId('timelapse-open').tap();
      await expect(page.getByTestId('timelapse-card')).toBeVisible();
      await check(page, '[data-testid=timelapse-card]', `${tag} card`);
      // The preview plays the frames kept, with only what will be written on the video.
      const preview = page.getByTestId('timelapse-preview');
      await expect(preview.locator('img')).not.toHaveCount(0);
      await expect(preview).toContainText('Pocketton');
      await page.getByTestId('timelapse-overlay-name').tap();
      await expect(preview).not.toContainText('Pocketton');
      await expect(preview).toContainText('residents');
      await page.getByTestId('timelapse-overlay-name').tap();
      await expect(preview).toContainText('Pocketton');
      await page.screenshot({ path: `docs/screenshots/m45-${tag}-card.png`, scale: 'css' });
      if (!make) {
        // With a keyboard: Tab goes round the card alone, and Space picks what it is on (it paused the city).
        const card = page.getByTestId('timelapse-card');
        const speed = () => page.evaluate(() => window.__game!.getTutorial().speed);
        const before = await speed();
        for (let i = 0; i < 16; i++) {
          await page.keyboard.press('Tab');
          expect(await card.evaluate((el) => el.contains(document.activeElement)), `Tab ${i + 1}`).toBe(true);
        }
        await page.getByTestId('timelapse-length-60').focus();
        await page.keyboard.press('Space');
        await expect(page.getByTestId('timelapse-length-60')).toHaveAttribute('aria-checked', 'true');
        expect(await speed()).toBe(before);
        // Escape closes the card alone, not the panel it came from; so does the phone's Back.
        await page.keyboard.press('Escape');
        await expect(card).toHaveCount(0);
        await expect(page.getByTestId('timelapse-section')).toBeVisible();
        await page.getByTestId('timelapse-open').tap();
        await expect(card).toBeVisible();
        await page.goBack();
        await expect(card).toHaveCount(0);
        await expect(page.getByTestId('timelapse-section')).toBeVisible();
        return;
      }
      await page.getByTestId('timelapse-length-15').tap();
      await page.getByTestId('timelapse-make').tap();
      // Back waits for the video, and says so.
      await expect(page.getByTestId('timelapse-progress')).toBeVisible();
      await page.goBack();
      await expect(page.getByTestId('timelapse-wait')).toBeVisible();
      await page.getByTestId('timelapse-close').tap();
      await expect(page.getByTestId('timelapse-card')).toBeVisible();
      await expect(page.getByTestId('timelapse-result')).toBeVisible({ timeout: 300_000 });
      await check(page, '[data-testid=timelapse-card]', `${tag} card with the video`);
      await videoLoaded(page, 'timelapse-video');
      const d = await page.getByTestId('timelapse-video').evaluate((el) => (el as HTMLVideoElement).duration);
      expect(d).toBeGreaterThan(14.7);
      await page.getByTestId('timelapse-result').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `docs/screenshots/m45-${tag}-video.png`, scale: 'css' });
    });
  });
}
