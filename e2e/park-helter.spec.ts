import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The helter-skelter (docs/plans/theme-park.md, "The helter-skelter"): from its card on an iPhone held sideways, up the
 * stairs with a mat, a bop for whoever goes before, the race down, the cushions and the photo; and against a friend.
 */
const said = (page: Page) => page.getByTestId('seat-said');
const button = (page: Page) => page.getByTestId('seat-hands');
const home = (page: Page) => page.getByTestId('seat-home');

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('up the stairs with a bop on the way, down on a mat, into the cushions and home with the photo', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'slide', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'in the queue');
    await expect(button(page)).toContainText('Bop!');
    await expect(page.getByTestId('seat-speed')).toContainText('m up');

    // One press is one bop, and their hand is free again for the next.
    await skip(page, 4);
    await button(page).tap();
    await expect(said(page)).toContainText('Bop!');
    await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
    await nothingCovered(page, 'on the stairs');

    // On the mat the same button leans in, for as long as they like.
    await skip(page, 12.9);
    await expect(button(page)).toContainText('Lean in!');
    await expect(said(page)).toContainText('Go!', { timeout: 60_000 });
    await button(page).tap();
    await expect(button(page)).toContainText('Lean out');
    await expect(page.getByTestId('seat-speed')).toHaveText(/^(1st|2nd|3rd|4th) of 4$/);
    await nothingCovered(page, 'on the slide');
    await button(page).tap();
    await expect(button(page)).toContainText('Lean in!');
    // Whoever gets dizzy says so, and sees the slide instead of the town going round.
    const steady = page.getByTestId('seat-steady');
    await expect(steady).toContainText('Dizzy?');
    await steady.tap();
    await expect(steady).toContainText('Steady');
    await steady.tap();
    await expect(steady).toContainText('Dizzy?');

    await skip(page, 26);
    await expect(said(page)).toContainText(/^(1st|2nd|3rd|4th)! 1\d\.\d seconds!$/, { timeout: 60_000 });
    await expect.poll(async () => (await seat(page))!.photo, { timeout: 60_000 }).toBe(true);
    await expect(button(page)).toContainText('Cheer!');
    await expect(page.getByTestId('seat-speed')).toHaveText(/^1\d\.\d seconds$/);
    await expect(said(page)).toContainText('crown', { timeout: 60_000 });
    await nothingCovered(page, 'in the cushions');

    await skip(page, (await seat(page))!.seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    await expect(home(page)).toContainText(/Helter-skelter\s*(1st|2nd|3rd|4th) of 4, in 1\d\.\d seconds\./);
    await expect(page.getByTestId('seat-photo')).toHaveAttribute('alt', /^You: (1st|2nd|3rd|4th) of 4 · 1\d\.\d s/); // prettier-ignore
    await nothingCovered(page, 'back in the queue');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('against a mate: a bop each on the stairs, and one race with one winner on both pages', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'slide', false);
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
  await expect(sam.getByTestId('mates-ride')).toContainText('Ada is on the helter-skelter', {
    timeout: 20_000,
  });
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam hopped in!')).toBeVisible({ timeout: 20_000 });
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');

  // (Seat by seat they go up one behind the other: Ada behind Sam.)
  await expect.poll(async () => (await seat(ada))!.t, { timeout: 60_000 }).toBeGreaterThan(2.2);
  const first = Promise.all([
    expect(ada.getByText('You bopped Sam!')).toBeVisible({ timeout: 20_000 }),
    expect(sam.getByText('Ada bopped you!')).toBeVisible({ timeout: 20_000 }),
  ]);
  await button(ada).click();
  await first;
  const second = Promise.all([
    expect(sam.getByText('You bopped Ada!')).toBeVisible({ timeout: 20_000 }),
    expect(ada.getByText('Sam bopped you!')).toBeVisible({ timeout: 20_000 }),
  ]);
  await button(sam).tap();
  await second;

  // Ada keeps to the inner line and Sam to the outer one; and both pages say who was where.
  await expect.poll(async () => (await seat(ada))!.t, { timeout: 60_000 }).toBeGreaterThan(13.5);
  if ((await button(ada).getAttribute('aria-pressed')) === 'false') await button(ada).click();
  await expect(button(ada)).toContainText('Lean out');
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 90_000 }).toBe('home');
  const places = await Promise.all(
    [ada, sam].map(async (p) => /(1st|2nd|3rd|4th) of 4, in (\d+\.\d) seconds/.exec((await home(p).textContent()) ?? '')), // prettier-ignore
  );
  const [a, s] = places.map((m) => ({ place: m![1]!, time: Number(m![2]) }));
  expect(a!.place).not.toBe(s!.place);
  expect(a!.time <= s!.time).toBe(a!.place < s!.place);
  await expect(home(ada)).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
