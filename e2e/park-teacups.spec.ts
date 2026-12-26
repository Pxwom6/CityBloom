import { expect, test } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The teacups from the inside (docs/plans/theme-park.md, "The teacups"): from their card on an iPhone held sideways, the
 * wheel turned until it all bubbles over, a steady view for whoever wants one, and the photo; and with a friend in the
 * same cup, both hands on the same wheel.
 */
test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('the wheel turned until it bubbles over; a view that stays steady; and a photo with foam on it', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'teacups', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'in a teacup');
    const spin = page.getByTestId('seat-hands');
    await expect(spin).toContainText('Spin!');
    await expect(page.getByTestId('seat-speed')).toHaveText('0% bubbles');

    // Enough of it, before it has begun: that is one tap, and it is remembered.
    const steady = page.getByTestId('seat-steady');
    await expect(steady).toContainText('Dizzy?');
    await steady.tap();
    await expect(steady).toHaveAttribute('aria-pressed', 'true');
    await expect(steady).toContainText('Steady');
    expect(await page.evaluate(() => localStorage.getItem('citybloom.settings'))).toContain('"steadySeat":true'); // prettier-ignore
    await steady.tap();
    await expect(steady).toContainText('Dizzy?');

    await skip(page, 5);
    await spin.tap();
    await expect(spin).toContainText('Let go');
    await expect(page.getByTestId('seat-said')).toContainText('It bubbles over!', { timeout: 60_000 });
    // It has thrown their hands off the wheel; and the teapot has the last word.
    await expect(spin).toContainText('Spin!');
    await expect(page.getByTestId('seat-said')).toContainText('Atchoo!', { timeout: 30_000 });
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);

    await skip(page, (await seat(page))!.seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    const home = page.getByTestId('seat-home');
    await expect(home).toContainText(/Teacups\s*\d+ turns in a teacup\. And foam in your hair\./);
    await expect(page.getByTestId('seat-photo')).toHaveAttribute(
      'alt',
      'You: 100% bubbles · and over the rim',
    );
    await nothingCovered(page, 'it stands again');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate in the same cup: both turn it, and it is the same cup on both pages', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'teacups', false);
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
  await expect(sam.getByTestId('mates-ride')).toContainText('Ada is on the teacups', { timeout: 20_000 });
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam hopped in!')).toBeVisible({ timeout: 20_000 });
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);

  // Both hands on it, and both are told of it; then Sam alone, once more.
  const told = Promise.all(
    [ada, sam].map((p) => expect(p.getByText('It bubbles over!')).toBeVisible({ timeout: 60_000 })),
  );
  await expect.poll(async () => (await seat(ada))!.t).toBeGreaterThan(3.5);
  await Promise.all([ada.getByTestId('seat-hands').click(), sam.getByTestId('seat-hands').tap()]);
  await told;
  await expect(sam.getByTestId('seat-hands')).toContainText('Spin!');
  await sam.getByTestId('seat-hands').tap();
  await Promise.all([ada, sam].map((p) => expect(p.getByText('Whoops! Too many bubbles again!')).toBeVisible({ timeout: 60_000 }))); // prettier-ignore

  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 90_000 }).toBe('home');
  // As many turns for both of them: each page has worked it out for itself.
  const words = await Promise.all([ada, sam].map((p) => p.getByTestId('seat-home').textContent()));
  const turns = words.map((w) => /(\d+) turns in a teacup\. And it bubbled over twice!/.exec(w ?? '')?.[1]);
  expect(turns[0]).toBeDefined();
  expect(turns[1]).toBe(turns[0]);
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  // The photo knows that they did it together.
  for (const p of [ada, sam])
    await expect(p.getByTestId('seat-photo')).toHaveAttribute('alt', 'You: 100% bubbles · and over the rim');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
