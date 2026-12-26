import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The carousel from the inside (docs/plans/theme-park.md, "The carousel"): from its card on an iPhone held sideways, a
 * carrot held out until the horse has it, faster for it, and the photo; and with a friend on the horse opposite, both
 * carrots out at once, for a kiss.
 */
const fast = async (page: Page) => Number.parseInt((await seat(page))!.gauge, 10);

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('a carrot held out makes it run, and one held out too long is gone; and a photo of it', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'carousel', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'on the carousel');
    const carrot = page.getByTestId('seat-hands');
    await expect(carrot).toContainText('Carrot!');
    // (Going as it goes by itself: past the start of it.)
    await skip(page, 9);
    await expect.poll(() => fast(page)).toBe(8);

    // Held out, and left there: until the horse has it, or the one opposite was in the way.
    await carrot.tap();
    await expect(carrot).toContainText('Take it back');
    await expect(page.getByTestId('seat-said')).toContainText(/Crunch!|Mwah!/, { timeout: 60_000 });
    // The stick comes back by itself.
    await expect(carrot).toContainText('Carrot!');
    expect(await fast(page)).toBeGreaterThan(8);

    const { photoAt, seconds, t } = (await seat(page))!;
    if (t < photoAt) await skip(page, photoAt - 0.3);
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    await skip(page, seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    const home = page.getByTestId('seat-home');
    await expect(home).toContainText('Carousel');
    await expect(home).toContainText(/Biscuit ran \d+ metres/);
    await expect(home).toContainText(/carrot|kissed Noodle/);
    await expect(page.getByTestId('seat-photo')).toBeVisible();
    await nothingCovered(page, 'it stands again');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate on the horse opposite: both carrots out, and the horses kiss', async ({ browser }) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'carousel', false);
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
  await expect(ask).toContainText('Ada is on the carousel', { timeout: 20_000 });
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam hopped in!')).toBeVisible({ timeout: 20_000 });
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);
  await expect.poll(() => fast(ada), { timeout: 30_000 }).toBeGreaterThanOrEqual(8);

  // Each page works it out for itself, from who holds their carrot out: it comes to the same on both.
  const words = [ada.getByText('Mwah! Biscuit likes Noodle.'), sam.getByText('Mwah! Noodle likes Biscuit.')];
  const told = Promise.all(words.map((w) => expect(w).toBeVisible({ timeout: 40_000 })));
  await Promise.all([ada.getByTestId('seat-hands').click(), sam.getByTestId('seat-hands').tap()]);
  await told;
  await expect.poll(async () => (await seat(ada))?.mates[0]?.hands).toBe(false);
  for (const p of [ada, sam])
    await expect.poll(async () => (await seat(p))?.photo, { timeout: 90_000 }).toBe(true);
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 90_000 }).toBe('home');
  await expect(ada.getByTestId('seat-home')).toContainText('kissed Noodle');
  await expect(sam.getByTestId('seat-home')).toContainText('kissed Biscuit');
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
