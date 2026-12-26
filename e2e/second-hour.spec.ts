import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../src/client/saves';
import { TIPS } from '../src/client/tutorial';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, newSim, serveTown } from '../tests/helpers';
import { clickMain, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';
import { settings } from './ui';

/**
 * The second hour, played by touch (docs/plans/first-hour-2.md): a town of 720 that makes $2,000 a month and
 * waits five of them for a police station, on power that is nearly used up. Both are said while there is time, one after
 * the other, and neither over a tool in hand. (The numbers: tests/advisors.test.ts and tests/tips.test.ts.)
 */
function town(): Buffer {
  const sim = newSim({ disasters: false });
  buildTown(sim);
  serveTown(sim, false);
  sim.advance(TICKS_PER_MONTH * 3);
  const { power } = sim.state.utilityStats;
  power.supply = power.demand / 0.92;
  // (By the books, which a test build checks at every step.)
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 4_000 - sim.state.treasury });
  return Buffer.from(encodeSave(sim.save()));
}

const phone = ownersPhone('landscape');
test.use({ ...phone.use, serviceWorkers: 'block', actionTimeout: 30_000 });
test.beforeEach(({ page }) => insets(page, phone.insets));

async function open(page: Page): Promise<void> {
  const seenTips = TIPS.map((t) => t.id).filter((id) => id !== 'nearLimit' && id !== 'loan');
  await settings(page, { tips: true, seenTips, reportsNotice: true, installOffered: true, streetCard: true });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles({
      name: 'town.citybloom',
      mimeType: 'application/octet-stream',
      buffer: town(),
    }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
}

test('what runs out is said before it has, and a loan where one would help, each in its turn', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await open(page);
  const tip = page.getByTestId('tip');

  await expect(tip).toHaveAttribute('data-tip', 'nearLimit', { timeout: 30_000 });
  await expect(tip).toContainText('Nearly used up');
  await nothingCovered(page, 'the first tip');
  await page.getByTestId('tip-go').tap();
  const power = page.getByTestId('advisor-utilities');
  await expect(power).toContainText('Power is near its limit');
  // (Fire cover and police are worse off, and would stand above it, out of sight on a phone: it is asked for by name.)
  await expect(power.getByText('Power is near its limit')).toBeInViewport();
  await expect(power).toContainText(/The city uses \d+ of its \d+ MW\./);
  await expect(page.getByTestId('advisor-finance')).toContainText('A loan would build it now');
  await page.getByTestId('advisors').getByRole('button', { name: 'Close' }).tap();

  // Three quarters of a minute later it would be the next one's turn; not with something in hand, though.
  await page.getByTestId('tool-build').tap();
  await page.getByTestId('tool-park').tap();
  await expect(page.getByTestId('park-say')).toContainText('Not yet.');
  await page.waitForTimeout(50_000);
  await expect(tip).toHaveCount(0);
  await page.getByTestId('tool-select').tap();
  await expect(tip).toHaveAttribute('data-tip', 'loan', { timeout: 15_000 });
  await expect(tip).toContainText('Short of money?');
  await nothingCovered(page, 'the second tip');

  // Its button opens the budget on the loans, not on the ledger.
  await page.getByTestId('tip-go').tap();
  await expect(page.getByTestId('budget-tab-loans')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('loan-25000')).toBeVisible();
  await page.getByTestId('budget').getByRole('button', { name: 'Close' }).tap();
  // Opened by hand it stands on the tab it was left on, whichever that is.
  await page.waitForTimeout(3_000);
  await expect(tip).toHaveCount(0);
  errs.check();
});
