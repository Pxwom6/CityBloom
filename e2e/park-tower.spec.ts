import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The drop tower from the inside (docs/plans/theme-park.md, "The other rides, sat in"): from its card on an iPhone held
 * sideways, slowly up, the breath at the top, the fall with both hands up, the bounce and the photo; and with a friend
 * on the same bench, who falls at the same moment.
 */
const gauge = async (page: Page) => (await seat(page))!.gauge;

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('slowly up, a held breath, and down: as high as it says, and as fast', async ({ page }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'tower', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'on the bench');
    expect(await gauge(page)).toMatch(/^\d m up$/);
    const hands = page.getByTestId('seat-hands');
    await expect(hands).toContainText('Hands up!');

    // At the top nothing happens for a while, and the picture is still drawn.
    await skip(page, 19);
    expect(await gauge(page)).toBe('21 m up');
    await hands.tap();
    await expect(hands).toContainText('Hold on');
    const { photoAt, seconds } = (await seat(page))!;
    await page.evaluate((t) => window.__game!.seatAt(t), photoAt - 0.3);
    await expect.poll(() => gauge(page)).toMatch(/km\/h$/);
    await page.evaluate(() => window.__game!.seatAt(null));
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    await skip(page, seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    const home = page.getByTestId('seat-home');
    await expect(home).toContainText('Drop tower');
    await expect(home).toContainText('14 metres straight down');
    await expect(page.getByTestId('seat-photo')).toBeVisible();
    await nothingCovered(page, 'back at the foot of the tower');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate: side by side, up together, and down at the same moment', async ({ browser }) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'tower', false);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1, true);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await expect.poll(async () => (await park(sam)).drawn.waiting, { timeout: 60_000 }).toBe(false);

  await ada.evaluate((id) => window.__game!.pickPark(id), id);
  await ada.getByTestId('park-ride').click();
  const ask = sam.getByTestId('mates-ride');
  await expect(ask).toContainText('Ada is on the drop tower', { timeout: 20_000 });
  await sam.getByTestId('mates-ride-go').tap();
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  await expect.poll(async () => (await seat(ada))?.mates.length, { timeout: 20_000 }).toBe(1);
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);

  // He puts his hands up, and she sees them; and they are where the clock they share says, both of them, all the way.
  await sam.getByTestId('seat-hands').tap();
  await expect.poll(async () => (await seat(ada))?.mates[0]?.hands).toBe(true);
  await expect
    .poll(async () => {
      const both = await Promise.all([seat(ada), seat(sam)]);
      return Math.max(...both.map((o) => Math.abs((o!.now - o!.left) / 1000 - o!.t)));
    })
    .toBeLessThan(0.3);
  // She holds on as it falls and he doesn't: so the hen is hers, on both of their pages.
  await Promise.all([
    expect(ada.getByText('Cluck! You held on, so the hen is yours.')).toBeVisible({ timeout: 60_000 }),
    expect(sam.getByText('Ada held on. Cluck, cluck!')).toBeVisible({ timeout: 60_000 }),
  ]);
  for (const p of [ada, sam])
    await expect.poll(async () => (await seat(p))?.photo, { timeout: 60_000 }).toBe(true);
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 60_000 }).toBe('home');
  await expect(ada.getByTestId('seat-home')).toContainText('And a hen on your head. Cluck!');
  await expect(ada.getByTestId('seat-photo')).toHaveAttribute('alt', /with a hen/);
  await expect(sam.getByTestId('seat-home')).toContainText('And Ada got the hen!');
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});

test('in a city nobody goes down into as a person, no ride asks anybody aboard', async ({ page }) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  const id = await rideIn(page, 'tower', false, '&walk=0');
  await page.evaluate((id) => window.__game!.pickPark(id), id);
  // Its card is there with everything else on it, but for the one button.
  await expect(page.getByTestId('park-move')).toBeVisible();
  await expect(page.getByTestId('park-ride')).toHaveCount(0);
  errs.check();
});
