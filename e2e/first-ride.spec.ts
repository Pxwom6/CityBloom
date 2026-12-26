import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, closeContextsAfterEach, openGame, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';
import { net, player } from './rides';
import { openTown, parkThings, smallTown } from './smallTown';

/**
 * A first ride within reach of a town of a thousand (docs/plans/first-ride.md): the gate at the fair's price, its old
 * helter-skelter for nothing, and on it a moment later; and two friends who go down come out side by side.
 * (The rule itself: tests/park/fair.test.ts.)
 */
closeContextsAfterEach();

const money = (page: Page) => page.evaluate(async () => (await window.__game!.getState()).treasury);

for (const orient of ['landscape', 'portrait'] as const) {
  const held = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
    test.beforeEach(({ page }) => insets(page, held.insets));

    test(`a town of a thousand with $6,200 has its first ride, and sits in it (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      await openTown(page, smallTown(1_000, 6_200));
      await page.getByTestId('tool-park').tap();
      const say = page.getByTestId('park-say');
      await expect(say).toContainText(
        'Your park here? The gate and a field for $5,000, with a free helter-skelter.',
      );
      await nothingCovered(page, 'the gate’s row');
      await page.getByTestId('park-gate').tap();
      // (No question: with a ride to come there is nothing to save up for.)
      await expect.poll(() => parkThings(page)).toBe(1);
      await expect(page.getByTestId('tool-question')).toHaveCount(0);
      await expect.poll(() => money(page)).toBeCloseTo(1_200, 0);
      const told = page.getByTestId('toast').filter({ hasText: 'It wouldn’t go back in the van' });
      await expect(told).toBeVisible();
      // One line, and not another beside it that asks for a ride.
      await expect(page.getByTestId('toast').filter({ hasText: 'Now it wants a ride' })).toHaveCount(0);

      // Every card says its price, on one line, in a row no higher than its tabs; the present is the first of them.
      const cards = await page.getByTestId('park-options').evaluate((row) => {
        const all = [...row.querySelectorAll<HTMLElement>('.park-card')];
        return all.map((e) => ({
          id: e.dataset.testid!,
          price: e.querySelector('.park-price')?.textContent ?? '',
          high: e.getBoundingClientRect().height,
          cut: e.scrollHeight - e.clientHeight,
        }));
      });
      const rides = cards.filter((c) => c.price);
      expect(rides.map((c) => c.id)[0]).toBe('park-slide');
      expect(rides[0]!.price).toBe('Free');
      expect(rides).toHaveLength(8);
      for (const c of rides.slice(1)) expect(c.price, c.id).toMatch(/^\$\d\d,000$/);
      for (const c of cards) expect(c.cut, c.id).toBeLessThanOrEqual(1);
      expect(new Set(cards.map((c) => Math.round(c.high))).size).toBe(1);

      // (Held upright it lay past the end of the row, and nothing said so.)
      await expect(page.getByTestId('park-slide')).toBeInViewport({ ratio: 1 });
      await page.getByTestId('park-slide').tap();
      await expect(say).toContainText('From the travelling fair.');
      const build = page.getByTestId('park-build');
      await expect(build).toHaveText('Build for free');
      await nothingCovered(page, 'the present in hand');
      await build.tap();
      await expect.poll(() => parkThings(page)).toBe(2);
      await expect.poll(() => money(page)).toBeCloseTo(1_200, 0);
      // The next one is a ride like any other.
      await expect(page.getByTestId('park-slide').locator('.park-price')).toHaveText('$12,000');

      await page.getByTestId('park-ride-now').tap();
      await expect(page.getByTestId('seat-out')).toBeVisible({ timeout: 60_000 });
      errs.check();
    });
  });
}

test('by a mouse the present is put down once, and the next click buys nothing', async ({ page }) => {
  test.setTimeout(400_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=together&preset=river&name=Twinbrook');
  const z = await page.evaluate(async () => {
    const g = window.__game!;
    const { highwayZ, treasury } = await g.getState();
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const points = [
      { x: 24, z: highwayZ },
      { x: 504, z: highwayZ },
    ];
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 60_000 - treasury });
    for (let x = 80; x < 500; x += 20) {
      const cmd = { type: 'buildPark', x, z: highwayZ - 22 } as const;
      const r = await g.preview(cmd);
      if (r.ok && (r.info!.squares as number[]).length === 30 && (await g.dispatch(cmd)).ok) break;
    }
    return highwayZ;
  });
  expect(z).toBeGreaterThan(0);
  await expect.poll(() => parkThings(page)).toBe(1);
  await page.getByTestId('tool-parks').click();
  await page.getByTestId('tool-park').click();
  await page.getByTestId('park-tab-rides').click();
  const before = await money(page);
  await page.getByTestId('park-slide').click();
  const at = await page.evaluate(() => window.__game!.parkToScreen(-14, 26));
  await page.mouse.move(at!.x, at!.y);
  await page.mouse.move(at!.x + 2, at!.y + 1);
  await expect(page.getByText('Helter-skelter · free · R turns it')).toBeVisible();
  await page.mouse.click(at!.x + 2, at!.y + 1);
  await expect.poll(() => parkThings(page)).toBe(2);
  const other = await page.evaluate(() => window.__game!.parkToScreen(18, 44));
  await page.mouse.click(other!.x, other!.y);
  await page.waitForTimeout(600);
  expect(await parkThings(page)).toBe(2);
  expect(Math.abs((await money(page)) - before)).toBeLessThan(1);
  errs.check();
});

test('whoever goes down second comes out beside the first, if they are on foot', async ({ browser }) => {
  test.setTimeout(900_000);
  const down = (p: Page) => p.evaluate(() => window.__game!.street.now());
  const on = (p: Page) => expect.poll(async () => (await down(p))?.phase, { timeout: 240_000 }).toBe('on');
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  await openGame(ada, '&seed=port&preset=river&name=Matesbury');
  await buildTownViaApi(ada);
  await ada.evaluate(() => window.__game!.advance(1440));
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = (await net(ada))!;
  const sam = await player(browser, 'Sam', 3, true);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  await ada.getByTestId('speed-0').click();

  // Ada walks at one end of town; Sam looks at the other, some 170 m away, and taps Walk.
  const z = (await ada.evaluate(() => window.__game!.getState())).highwayZ as number;
  await ada.evaluate((z) => window.__game!.street.goDown({ x: 100, z: z + 9 }), z);
  await on(ada);
  const walk = sam.getByTestId('walk-down');
  const look = (x: number) =>
    sam.evaluate(
      ([x, z]) => window.__game!.setCamera({ x: x!, z: z!, distance: 240, yaw: 0, tilt: 0.7 }),
      [x, z],
    );
  await look(270);
  await expect
    .poll(() => sam.evaluate(() => window.__game!.street.mates()?.friends.length ?? 0), { timeout: 60_000 })
    .toBe(1);
  await walk.tap();
  await on(sam);
  const apart = async () => {
    const [p, q] = [(await down(ada))!, (await down(sam))!];
    return Math.hypot(p.x - q.x, p.z - q.z);
  };
  // (Side by side: not on each other's toes, and not a street away.)
  await expect.poll(apart).toBeLessThan(5);
  expect(await apart()).toBeGreaterThan(1.2);

  // Up again. Ada takes a car: there is nobody to stand beside, and Sam comes out where he looks.
  await sam.getByTestId('street-up').tap();
  await expect.poll(() => down(sam), { timeout: 60_000 }).toBeNull();
  if ((await down(ada))!.act === 'call') await ada.keyboard.press('KeyF');
  await expect.poll(async () => (await down(ada))!.act, { timeout: 30_000 }).toBe('in');
  await ada.keyboard.press('KeyF');
  await expect.poll(async () => (await down(ada))!.car, { timeout: 30_000 }).not.toBeNull();
  await look(270);
  await walk.tap();
  await on(sam);
  expect(Math.abs((await down(sam))!.x - 270)).toBeLessThan(45);
  for (const e of errs) e.check();
});
