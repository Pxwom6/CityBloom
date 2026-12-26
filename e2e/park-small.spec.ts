import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../src/client/saves';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { clickMain, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';
import { settings } from './ui';

/**
 * A theme park for a town of a thousand, the tutorial's last step: what it is told before it buys the gate, where the
 * price is all the money it has. (The numbers: tests/park/risk.test.ts.)
 */
function town(peak: number, treasury: number): Buffer {
  const sim = Sim.create({ seed: 'zoo', cityName: 'Littleton' });
  const { x, z } = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const road: Command = {
    type: 'buildRoad',
    road: 'avenue',
    points: [
      { x, z },
      { x: x + 420, z },
    ],
  };
  if (!sim.dispatch(road).ok) throw new Error('no road');
  sim.state.progress.peak = peak;
  sim.state.treasury = treasury;
  return Buffer.from(encodeSave(sim.save()));
}

async function open(page: Page, buffer: Buffer): Promise<void> {
  await settings(page, { reportsNotice: true, installOffered: true, streetCard: true });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  await page.getByTestId('tool-build').tap();
}
const things = (page: Page) => page.evaluate(async () => (await window.__game!.getPark()).things.length);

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

  test('the rides the player can get on come first and say so, and a new one is offered at once', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await open(page, town(3_000, 90_000));
    await page.getByTestId('tool-park').tap();
    await page.getByTestId('park-gate').tap();
    await expect.poll(() => things(page)).toBe(1);
    const row = page.getByTestId('park-options');
    // (All but the dodgems can be ridden.)
    const rides = ['carousel', 'slide', 'teacups', 'haunted', 'ship', 'wheel', 'tower', 'dodgems'];
    const at = await Promise.all(
      rides.map(async (k) => (await page.getByTestId(`park-${k}`).boundingBox())!.x),
    );
    expect(Math.max(...at), 'the dodgems come last').toBe(at.at(-1));
    await expect(row.locator('.park-sits')).toHaveCount(7);
    await expect(page.getByTestId('park-dodgems').locator('.park-sits')).toHaveCount(0);
    for (const k of ['carousel', 'slide'])
      await expect(page.getByTestId(`park-${k}`).locator('.park-sits')).toBeInViewport();

    await page.getByTestId('park-dodgems').tap();
    await expect(page.getByTestId('park-say')).not.toContainText('ride it yourself');
    await page.getByTestId('park-build').tap();
    await expect.poll(() => things(page)).toBe(2);
    await expect(page.getByTestId('park-ride-now')).toHaveCount(0);

    await page.getByTestId('park-carousel').tap();
    await expect(page.getByTestId('park-say')).toContainText('Then ride it yourself.');
    await page.getByTestId('park-build').tap();
    await expect.poll(() => things(page)).toBe(3);
    await expect(page.getByTestId('park-ride-now')).toHaveAttribute('aria-label', 'Ride the carousel');
    await page.getByTestId('park-ride-now').tap();
    await expect(page.getByTestId('seat-out')).toBeVisible({ timeout: 60_000 });
    errs.check();
  });
});
