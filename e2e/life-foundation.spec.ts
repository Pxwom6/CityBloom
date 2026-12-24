import { expect, test } from '@playwright/test';
import { ALL_PRESETS } from '../src/data/world';
import { clickMain, openGame, skipGraphicsCheck, watchErrors } from './helpers';

/**
 * City Life's foundation (docs/plans/city-life-parts.md): a feature that isn't ready has no way in and says
 * nothing, and one that is has its own; the page answers for all six either way; and what the sim already
 * keeps (a choice of festival, a beach) reaches the page and goes back with an undo and a save.
 */
test('City Life: only what is ready has a way in, and the page knows of the rest', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page, '&seed=port&preset=coast');
  const ready = await page.evaluate(async () => {
    const g = window.__game!;
    return {
      people: g.getPeople().ready,
      paper: g.getPaper().ready,
      stickers: g.getStickers().ready,
      festivals: (await g.getFestivals()).ready,
      water: (await g.getWaterLife()).ready,
    };
  });
  for (const id of ['people', 'paper', 'stickers'] as const)
    await expect(page.getByTestId(`open-${id}`)).toHaveCount(ready[id] ? 1 : 0);
  await page.keyboard.press('p');
  await expect(page.getByTestId('city-tab-policies')).toBeVisible();
  await expect(page.getByTestId('city-tab-festivals')).toHaveCount(ready.festivals ? 1 : 0);
  await page.keyboard.press('Escape');
  await page.getByTestId('tool-transit').click();
  await expect(page.getByTestId('place-busdepot')).toBeVisible();
  await expect(page.getByTestId('place-ferrypier')).toHaveCount(ready.water ? 1 : 0);
  await page.keyboard.press('Escape');

  // What the sim keeps reaches the page.
  const answer = await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const chosen = await g.dispatch({ type: 'setFestival', festival: 'harvest', size: 'small' });
    const painted = await g.dispatch({
      type: 'paintBeach',
      on: true,
      area: {
        kind: 'brush',
        points: [
          { x: 1500, z: 600 },
          { x: 1500, z: 1400 },
        ],
        radius: 80,
      },
    });
    return { chosen: chosen.ok, painted };
  });
  expect(answer).toMatchObject({ chosen: true, painted: { ok: true } });
  const water = () => page.evaluate(() => window.__game!.getWaterLife());
  await expect.poll(async () => (await water()).beach).toBeGreaterThan(5);
  expect((await water()).report.beach).toBe((await water()).beach);
  const festivals = await page.evaluate(() => window.__game!.getFestivals());
  expect(festivals.summary?.next).toMatchObject({ id: 'harvest', size: 'small' });
  expect(festivals.report.calendar).toHaveLength(6);
  await page.evaluate(() => window.__game!.dispatch({ type: 'undo' }));
  await expect.poll(async () => (await water()).beach).toBe(0);
  errs.check();
});

test('City Life: the map picker offers the lands that are ready', async ({ page }) => {
  await skipGraphicsCheck(page);
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await clickMain(page, 'main-new');
  await expect(page.getByTestId('preset-river')).toBeVisible();
  const offered = await page
    .locator('[data-testid^="preset-"]')
    .evaluateAll((list) => list.map((el) => (el as HTMLElement).dataset.testid!.slice('preset-'.length)));
  const { MAP_PRESETS } = await import('../src/data/world');
  expect(offered).toEqual(MAP_PRESETS.map((p) => p.id));
  expect(offered.every((id) => ALL_PRESETS.some((p) => p.id === id))).toBe(true);
});
