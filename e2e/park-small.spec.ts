import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';
import { openTown as open, parkThings as things, smallTown } from './smallTown';

/**
 * A theme park for a town of a thousand, the tutorial's last step: what it is told before it buys the gate, where the
 * price is all the money it has. (The numbers: tests/park/risk.test.ts.) These are towns the travelling fair has been to
 * already, so all of it costs what it costs; a city's first park is in first-ride.spec.ts.
 */
const town = (peak: number, treasury: number) => smallTown(peak, treasury, 'gone');

for (const orient of ['landscape', 'portrait'] as const) {
  const held = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
    test.beforeEach(({ page }) => insets(page, held.insets));

    test(`opens at a thousand residents, and asks before it takes the last of the money (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await open(page, town(1_000, 19_637));
      await page.getByTestId('tool-park').tap();
      await expect(page.getByTestId('park-say')).toContainText('Your park here?');
      await page.getByTestId('park-gate').tap();
      const card = page.getByTestId('tool-question');
      await expect(card).toContainText(
        'The gate and a field cost $12,000. That leaves $7,637. Nobody comes to a park without a ride',
      );
      await nothingCovered(page, 'the question');
      await page.getByTestId('tool-question-no').tap();
      await expect(card).toHaveCount(0);
      expect(await things(page)).toBe(0);
      // Asked again, and meant.
      await page.getByTestId('park-gate').tap();
      await page.getByTestId('tool-question-yes').tap();
      await expect.poll(() => things(page)).toBe(1);
      errs.check();
    });

    test(`says what it costs where the money isn’t there yet (${orient})`, async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await open(page, town(1_000, 8_478));
      await page.getByTestId('tool-park').tap();
      await expect(page.getByTestId('park-say')).toHaveText(
        'Not yet. The gate and a field cost $12,000, and the city has $8,478.',
      );
      await expect(page.getByTestId('park-gate')).toBeDisabled();
      errs.check();
    });
  });
}

/**
 * The second hour, played: with $20,857 in hand an $18,040 carousel stayed "Not enough money", its button dead until it
 * was dragged; what it costs was never said; and the first ride a town can pay for was one the player can't get on.
 */
test.describe('while the money comes in', () => {
  const held = ownersPhone('landscape');
  test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
  test.beforeEach(({ page }) => insets(page, held.insets));
  const more = (page: Page, amount: number) =>
    page.evaluate((amount) => window.__game!.dispatch({ type: 'cheat', cheat: 'addMoney', amount }), amount);

  test('a card says what it waits for, and its button wakes by itself', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await open(page, town(3_000, 6_000));
    const say = page.getByTestId('park-say');
    await page.getByTestId('tool-park').tap();
    await expect(say).toHaveText('Not yet. The gate and a field cost $12,000, and the city has $6,000.');
    await expect(page.getByTestId('park-gate')).toBeDisabled();
    await more(page, 12_271);
    await expect(say).toContainText('Your park here?');
    await expect(page.getByTestId('park-gate')).toBeEnabled();
    await page.getByTestId('park-gate').tap();
    // (It leaves too little for a ride: asked, and meant.)
    await page.getByTestId('tool-question-yes').tap();
    await expect.poll(() => things(page)).toBe(1);

    await page.getByTestId('park-carousel').tap();
    await expect(say).toHaveText(/^Carousel costs \$18,\d{3}, and the city has \$6,271\.$/);
    await expect(page.getByTestId('park-build')).toBeDisabled();
    await more(page, 5_000);
    await expect(say).toHaveText(/, and the city has \$11,271\.$/);
    await expect(page.getByTestId('park-build')).toBeDisabled();
    await more(page, 9_000);
    await expect(page.getByTestId('park-build')).toHaveText(/^Build \$18,\d{3}$/);
    await page.getByTestId('park-build').tap();
    await expect.poll(() => things(page)).toBe(2);
    errs.check();
  });

  test('a new ride is offered at once, whichever of the eight it is, and a stall isn’t', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await open(page, town(3_000, 90_000));
    await page.getByTestId('tool-park').tap();
    await page.getByTestId('park-gate').tap();
    await expect.poll(() => things(page)).toBe(1);
    const say = page.getByTestId('park-say');
    // (Straight after the last one, on the same spot, it is taken for the second half of a double tap: then again.)
    const build = (count: number) =>
      expect(async () => {
        await page.getByTestId('park-build').tap();
        await expect.poll(() => things(page), { timeout: 2000 }).toBe(count);
      }).toPass();
    await expect(page.getByTestId('park-options').locator('.park-card:has(.park-price)')).toHaveCount(8);
    // (The last of them that one could only watch, till they were driven with a thumb.)
    await page.getByTestId('park-dodgems').scrollIntoViewIfNeeded();
    await page.getByTestId('park-dodgems').tap();
    await expect(say).toContainText('Then ride it yourself.');
    await build(2);
    const ride = page.getByTestId('park-ride-now');
    await expect(ride).toHaveAttribute('aria-label', 'Ride the dodgems');

    await page.getByTestId('park-tab-stalls').tap();
    await page.getByTestId('park-popcorn').tap();
    await expect(page.getByTestId('park-build')).toBeEnabled();
    await expect(say).toContainText('Popcorn');
    await expect(say).not.toContainText('ride it yourself');
    await build(3);
    await page.getByTestId('park-tab-rides').tap();
    await expect(ride).toHaveAttribute('aria-label', 'Ride the dodgems');
    await ride.tap();
    await expect(page.getByTestId('seat-out')).toBeVisible({ timeout: 60_000 });
    errs.check();
  });
});
