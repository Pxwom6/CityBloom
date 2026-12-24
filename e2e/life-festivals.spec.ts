import { expect, test, type Page } from '@playwright/test';
import { lifeReady } from '../src/data/cityLife';
import { FESTIVALS } from '../src/data/festivals';
import { buildTownViaApi, openGame, shot, watchErrors } from './helpers';
import { nothingCovered, phone, phoneProblems, phoneShot, type Orient } from './phone';
import { frames, screen, state } from './ui';

/**
 * Festivals and match days (City Life, feature 3) through the real interface: a year of celebrations chosen
 * in the City panel, a street fair watched as it opens and gone when it is over; then the stadium's team,
 * its match followed from the kick-off to the result, and the table after it. And the panel by touch.
 */

test.skip(!lifeReady('festivals'), 'festivals are off in this build');

/** Three streets of a sandbox town with a plaza, and what it needs to grow, played on to June. */
async function town(page: Page, extra = ''): Promise<{ plaza: number; x: number; z: number }> {
  await openGame(page, `&new=1&name=Ashford&sandbox=1&disasters=0&seed=port&preset=coast${extra}`);
  await buildTownViaApi(page);
  const hz = (await state(page)).highwayZ;
  return page.evaluate(async (hz) => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    for (const def of ['coal', 'pump', 'treatment'])
      if ((await g.placeCivic(def, { x: 264, z: hz + 120 })) === null) throw new Error(`no room for ${def}`);
    const plaza = await g.placeCivic('plaza', { x: 216, z: hz - 90 });
    if (plaza === null) throw new Error('no room for the plaza');
    await g.advance(1440 * 3);
    const c = g.getCivics().find((x) => x.id === plaza)!;
    return { plaza, x: c.x, z: c.z };
  }, hz);
}

const festivals = (page: Page) => page.evaluate(() => window.__game!.getFestivals());

/** On, an hour or so at a time, until `month` (0 = January) and `hour` by the city's own clock. */
async function playTo(page: Page, month: number, hour: number, minute = 0): Promise<void> {
  await page.evaluate(
    async ([month, hour, minute]) => {
      const g = window.__game!;
      const t = (await g.getState()).tick + 420;
      const now = Math.floor(t / 1440) + 2;
      let months = (((month! - now) % 12) + 12) % 12;
      const into = hour! * 60 + minute! - (t % 1440);
      if (months === 0 && into < 0) months = 12;
      await g.advance(months * 1440 + into);
    },
    [month, hour, minute],
  );
}

/** The game paints its answer to a click a moment later: wait for the sim to have the choice. */
async function chosen(page: Page, id: string, size: string): Promise<void> {
  await expect
    .poll(async () => (await festivals(page)).report.calendar.find((c) => c.id === id)!.size)
    .toBe(size);
}

test('a year of celebrations, chosen once, and a street fair watched', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  const { plaza, x, z } = await town(page);
  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-festivals').click();
  for (const f of FESTIVALS) await expect(page.getByTestId(`festival-${f.id}`)).toBeVisible();
  // The next one is the one shown: Midsummer, from June.
  await expect(page.getByTestId('festival-card')).toContainText('Midsummer street fair');
  await page.getByTestId('festival-size-big').click();
  await chosen(page, 'midsummer', 'big');
  await expect(page.getByTestId('festival-size-big')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('festival-facts')).toContainText('closed to cars while it is on');
  await page.getByTestId('festival-place').selectOption(String(plaza));
  await expect
    .poll(async () => (await festivals(page)).report.calendar.find((c) => c.id === 'midsummer')!.at)
    .toBe(plaza);
  // And a small harvest market, so the year has a price.
  await page.getByTestId('festival-harvest').click();
  await page.getByTestId('festival-size-small').click();
  await chosen(page, 'harvest', 'small');
  await expect(page.getByTestId('festivals-year-cost')).toContainText('$11,000');
  await expect(page.getByTestId('season-empty')).toBeVisible();

  // July: it opens at two, the panel says so, and Watch goes there.
  await playTo(page, 6, 15);
  await expect(page.getByTestId('festival-now')).toContainText('Midsummer street fair');
  expect((await festivals(page)).summary!.now).toMatchObject({ id: 'midsummer', size: 'big', civic: plaza });
  await page.getByTestId('festival-watch').click();
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__game!.setSpeed(1));
  await expect.poll(async () => (await festivals(page)).drawn.crowd).toBeGreaterThan(30);
  const { drawn } = await festivals(page);
  expect(drawn.closed).toBe(1);
  expect(drawn.stalls).toBeGreaterThan(5);
  await page.evaluate(() => window.__game!.setSpeed(0));
  await page.evaluate(([x, z]) => window.__game!.setCamera({ x: x!, z: z!, distance: 90, tilt: 0 }), [x, z]);
  await frames(page, 20);
  await shot(page, 'life-festivals-fair');
  // The day's visitors came for it.
  expect((await state(page)).visitors).toBeGreaterThan(500);

  // Over at eleven: the street is open again, the card remembers it, and it stands for next year.
  await playTo(page, 7, 1);
  await expect.poll(async () => (await festivals(page)).drawn.stalls).toBe(0);
  expect((await festivals(page)).drawn.closed).toBe(0);
  await page.keyboard.press('p');
  await page.getByTestId('city-tab-festivals').click();
  await page.getByTestId('festival-midsummer').click();
  await expect(page.getByTestId('festival-last')).toContainText('Last held Jul, Year 1');
  // Not held after all: a choice taken back is taken back.
  await page.getByTestId('festival-size-none').click();
  await chosen(page, 'midsummer', 'none');

  // Kept with the city.
  await page.keyboard.press('Escape');
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
  await page.goto('./?load=quick&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  const back = await festivals(page);
  expect(back.report.calendar.find((c) => c.id === 'harvest')!.size).toBe('small');
  expect(back.report.calendar.find((c) => c.id === 'midsummer')!.last).toMatchObject({
    size: 'big',
    times: 1,
  });
  errs.check();
});

test('a match day: the team backed, the match followed, the table after it', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await town(page);
  const at = await page.evaluate(async () => {
    const g = window.__game!;
    const hz = (await g.getState()).highwayZ;
    const id = await g.placeCivic('stadium', { x: 300, z: hz });
    if (id === null) throw new Error('no room for the stadium');
    const done = await g.dispatch({ type: 'cheat', cheat: 'finishStages', civic: id });
    if (!done.ok) throw new Error(done.reason);
    const c = g.getCivics().find((x) => x.id === id)!;
    return { id, x: c.x, z: c.z };
  });
  // From the stadium itself to its team.
  await page.evaluate(
    ([x, z]) => window.__game!.setCamera({ x: x!, z: z!, distance: 260, tilt: 0 }),
    [at.x, at.z],
  );
  await frames(page, 4);
  const spot = await screen(page, at.x, at.z);
  await page.mouse.click(spot.x, spot.y);
  await expect(page.getByTestId('stadium-season')).toBeVisible();
  await page.getByTestId('stadium-team').click();
  await expect(page.getByTestId('club')).toContainText('Ashford');
  await page.getByTestId('club-back-big').click();
  await expect.poll(async () => (await festivals(page)).report.club).toBe('big');

  // July's match, 20 minutes in: two sides, a score, and the ground filling up behind it.
  await playTo(page, 6, 15, 20);
  // (The stadium is still picked beside the panel, and shows it too.)
  const club = page.getByTestId('club');
  await expect(club.getByTestId('match-today')).toHaveAttribute('data-phase', 'first');
  await expect(club.getByTestId('match-score')).toHaveText(/^\d+–\d+$/);
  await club.getByTestId('match-watch').click();
  await expect.poll(async () => (await festivals(page)).drawn.stands).toBeGreaterThan(200);
  await page.getByTestId('city-panel').getByLabel('Close').click();
  await page.evaluate(
    ([x, z]) => window.__game!.setCamera({ x: x!, z: z!, distance: 150, tilt: 0 }),
    [at.x, at.z],
  );
  await frames(page, 20);
  await shot(page, 'life-festivals-match');

  // Full time: the result in the log, the table with a round more, and the gate money in the budget.
  await playTo(page, 6, 18);
  const { report } = await festivals(page);
  expect(report.season!.round).toBe(4);
  const last = report.season!.results.at(-1)!;
  expect(last.gone).toBeUndefined();
  await page.keyboard.press('p');
  await page.getByTestId('city-tab-festivals').click();
  await expect(page.getByTestId('match-results').locator('li').first()).toContainText(
    `${last.home}–${last.away}`,
  );
  await expect(page.getByTestId('league-table').locator('tbody tr')).toHaveCount(6);
  await expect(page.getByTestId('league-table').locator('tr.ours')).toContainText('Ashford');
  const ledger = await page.evaluate(() => window.__game!.getLedger());
  expect(JSON.stringify(ledger)).toContain('matchTakings');
  errs.check();
});

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`iPhone 13 ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('the festivals tab by touch', async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      const { plaza } = await town(page);
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-city').tap();
      await page.getByTestId('city-tab-festivals').tap();
      await page.getByTestId('festival-newyear').tap();
      await page.getByTestId('festival-size-small').tap();
      await chosen(page, 'newyear', 'small');
      await page.getByTestId('festival-place').selectOption(String(plaza));
      await expect
        .poll(async () => (await festivals(page)).report.calendar.find((c) => c.id === 'newyear')!.at)
        .toBe(plaza);
      expect(await phoneProblems(page, '[data-testid=city-panel]')).toEqual([]);
      await phoneShot(page, `life-festivals-${orient}`);
      // Watch it from the panel: the sheet makes way for it.
      await page.evaluate(() =>
        window.__game!.dispatch({ type: 'cheat', cheat: 'festival', festival: 'newyear', size: 'small' }),
      );
      await page.getByTestId('festival-watch').tap();
      await expect.poll(async () => (await festivals(page)).drawn.stalls).toBeGreaterThan(2);
      await nothingCovered(page, 'a festival on a phone');
      errs.check();
    });
  });
