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
