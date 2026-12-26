import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

/**
 * A new player's first city: the kit's buildings are made behind it by one worker, from the first to the last. In
 * Safari it died with every shelf of the kit that came later, and nine of them were started one after the other
 * (`besideWorker` in scripts/vite-late.ts). Run it in WebKit too, where that was: playwright.webkit.config.ts.
 */
test('behind a first city one worker makes every building there is, and is let go', async ({ page }) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  const started: string[] = [];
  page.on('worker', (w) => started.push(w.url()));
  const designs = () => started.filter((url) => /designWorker/.test(url)).length;
  await page.goto('./?paused=1&seed=first');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await expect
    .poll(() => page.evaluate(() => window.__game!.getDesigns().whole), { timeout: 180_000 })
    .toBe(true);
  // (A shelf that came late is what it is about: the city's airports, tanks and stations are among them.)
  const { made, all } = await page.evaluate(() => window.__game!.getDesigns());
  expect(made).toBeGreaterThan(all * 0.7);
  expect(designs(), 'one worker from the first building to the last').toBe(1);
  await expect.poll(() => page.workers().filter((w) => /designWorker/.test(w.url())).length).toBe(0);
  errs.check();
});
