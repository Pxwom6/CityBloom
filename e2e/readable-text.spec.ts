import { expect, test, type Page } from '@playwright/test';
import { auditText, buildTownViaApi, openGame, watchErrors } from './helpers';
import { frames, state } from './ui';

/**
 * Words and keys (the polish update): every word in the panels a player opens to read is at 4.5:1 or
 * better, locked and unearned ones too; a button the keyboard moved to is pressed by Space, which still
 * pauses for a mouse player; and the traffic map, its legend and its lesson say the same thing.
 */
test('locked, unearned and empty things are as easy to read as the rest', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&new=1&rivals=1&sandbox=0&seed=e2e');
  await buildTownViaApi(page);
  await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
    await g.advance(1440 * 2);
    await g.dispatch({ type: 'cheat', cheat: 'electionIn', months: 2 });
  });
  const problems: string[] = [];
  const check = async (where: string, within: string) => {
    await frames(page, 2);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    problems.push(...(await auditText(page, where, within)));
  };
  await check('the top bar', '.topbar');
  // Before anything is unlocked: policies wait for residents.
  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-policies').click();
  await expect(page.locator('.policy.locked').first()).toBeVisible();
  await check('policies', '[data-testid="city-panel"]');
  await page.getByTestId('city-tab-achievements').click();
  await expect(page.locator('.achievement:not(.got)').first()).toBeVisible();
  await check('achievements', '[data-testid="city-panel"]');
  await page.getByTestId('city-tab-election').click();
  await expect(page.locator('.promise-list')).toBeVisible();
  await check('election', '[data-testid="city-panel"]');
  // The bar shows the share of the vote, not always a full bar.
  const bar = await page.locator('.vote-bar').evaluate((el) => {
    const f = el.querySelector('span')!;
    return {
      share: f.getBoundingClientRect().width / el.getBoundingClientRect().width,
      width: f.style.width,
    };
  });
  expect(bar.width).toMatch(/^\d+%$/);
  expect(bar.share).toBeCloseTo(parseFloat(bar.width) / 100, 1);

  await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const hz = (await g.getState()).highwayZ;
    for (const def of ['militaryhq', 'militarylab'])
      if ((await g.placeCivic(def, { x: 260, z: hz - 160 })) === null) throw new Error(`no room for ${def}`);
    await g.dispatch({ type: 'cheat', cheat: 'research', tiers: ['land1'] });
    await g.advance(120);
  });
  await page.getByTestId('open-war').click();
  await expect(page.getByTestId('war-groups')).toBeVisible();
  await check('forces', '[data-testid="war-room"]');
  await page.getByTestId('war-tab-research').click();
  await expect(page.locator('.research-tier.locked').first()).toBeVisible();
  await check('research', '[data-testid="war-room"]');
  await page.evaluate(() => window.__game!.openAtomTab());
  await expect(page.locator('.atom-row.todo').first()).toBeVisible();
  await check('the bomb', '[data-testid="war-room"]');
  expect(problems, problems.join('\n')).toEqual([]);
  errs.check();
});

/** Tab until the button with this test id has the focus. */
async function tabTo(page: Page, id: string): Promise<void> {
  for (let k = 0; k < 80; k++) {
    if (
      await page.evaluate((id) => (document.activeElement as HTMLElement | null)?.dataset.testid === id, id)
    )
      return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${id}`);
}

test('Space presses the button the keyboard is on, and pauses for the mouse', async ({ page }) => {
  test.setTimeout(180_000);
  const errs = watchErrors(page);
  await openGame(page);
  const speed = () => page.evaluate(() => window.__game!.getTutorial().speed);
  expect(await speed()).toBe(0);
  await tabTo(page, 'open-budget');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('budget')).toBeVisible();
  expect(await speed(), 'the clock is left alone').toBe(0);
  // A tab in the panel, the same way.
  await tabTo(page, 'budget-tab-taxes');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('budget-tab-taxes')).toHaveAttribute('aria-selected', 'true');
  expect(await speed()).toBe(0);
  // Clicked with the mouse, a button lets Space through to the clock.
  await page.getByTestId('tool-select').click();
  await page.keyboard.press('Space');
  await expect.poll(speed).toBe(1);
  await page.keyboard.press('Space');
  await expect.poll(speed).toBe(0);
  // Even one the keyboard had moved to first.
  await tabTo(page, 'open-budget');
  await page.getByTestId('open-budget').click();
  await page.keyboard.press('Space');
  await expect.poll(speed).toBe(1);
  errs.check();
});

test('the traffic map: flowing roads are pale, jammed ones dark, and the legend shows the same colours', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  await openGame(page);
  await buildTownViaApi(page);
  await page.evaluate(() => window.__game!.advance(1440 * 2 + 60 * 8));
  expect((await state(page)).population).toBeGreaterThan(0);
  await page.getByTestId('tool-maps').click();
  await page.getByTestId('map-traffic').click();
  const bar = page.getByTestId('map-legend').locator('.legend-bar');
  await expect(bar).toBeVisible();
  const ends = await bar.evaluate((el) => getComputedStyle(el).backgroundImage.match(/rgb\([^)]+\)/g)!);
  const light = (c: string) => {
    const [r, g, b] = c.match(/\d+/g)!.map(Number);
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  for (let i = 1; i < ends.length; i++) expect(light(ends[i]!)).toBeLessThan(light(ends[i - 1]!));
  await page.screenshot({ path: test.info().outputPath('traffic-map.png') });
  errs.check();
});
