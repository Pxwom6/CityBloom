import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The swing ship from the inside (docs/plans/theme-park.md, "The other rides, sat in"): from its card on an iPhone held
 * sideways, a bit higher every time, up there with both hands in the air, and the photo; and with a friend at the other
 * end, who is down as the player is up. Whoever comes while she swings is let down into her by a bunch of balloons.
 */
const up = async (page: Page) => Number.parseInt((await seat(page))!.gauge, 10);

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('a bit higher every time, up there with both hands in the air, and a photo of it', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'ship', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'in the ship');
    expect((await seat(page))!.gauge).toBe('2 m up');
    const hands = page.getByTestId('seat-hands');
    await hands.tap();
    await expect(hands).toContainText('Hold on');

    // (Its high points for this end of her, by its own clock: the picture is taken at the first of the highest.)
    const { photoAt, seconds } = (await seat(page))!;
    const beat = 5.4;
    await page.evaluate((t) => window.__game!.seatAt(t), photoAt - 2 * beat);
    await expect.poll(() => up(page)).toBeGreaterThan(4);
    const early = await up(page);
    await page.evaluate((t) => window.__game!.seatAt(t), photoAt + 2 * beat);
    await expect.poll(() => up(page)).toBeGreaterThan(early);
    await page.evaluate((t) => window.__game!.seatAt(t), photoAt + 2.5 * beat);
    await expect.poll(() => up(page)).toBeLessThan(3);
    // Back, for the photo.
    await skip(page, photoAt - 0.3);
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    await skip(page, seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    const home = page.getByTestId('seat-home');
    await expect(home).toContainText('Swing ship');
    await expect(home).toContainText('8 metres up');
    await expect(page.getByTestId('seat-photo')).toBeVisible();
    await nothingCovered(page, 'she hangs still again');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate who comes late: at the other end, up as the one is down', async ({ browser }) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'ship', false);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1, true);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await expect.poll(async () => (await park(sam)).drawn.waiting, { timeout: 60_000 }).toBe(false);

  // She doesn't wait for him: he comes when the ship is on its way.
  await ada.evaluate((id) => window.__game!.pickPark(id), id);
  await ada.getByTestId('park-ride').click();
  const ask = sam.getByTestId('mates-ride');
  await expect(ask).toContainText('Ada is on the swing ship', { timeout: 20_000 });
  await ada.getByTestId('seat-go').click();
  await expect.poll(async () => (await seat(ada))?.t, { timeout: 20_000 }).toBeGreaterThan(2);
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam floated in!')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => phase(sam), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);

  // As the one is up there the other is down here: both of it from the one clock they share.
  await expect
    .poll(async () => Math.abs((await up(ada)) - (await up(sam))), { timeout: 40_000, intervals: [100] })
    .toBeGreaterThan(4);
  await sam.getByTestId('seat-hands').tap();
  await expect.poll(async () => (await seat(ada))?.mates[0]?.hands).toBe(true);
  for (const p of [ada, sam])
    await expect.poll(async () => (await seat(p))?.photo, { timeout: 90_000 }).toBe(true);
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 90_000 }).toBe('home');
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
