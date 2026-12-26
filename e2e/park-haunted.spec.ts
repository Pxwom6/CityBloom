import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The haunted house from the inside (docs/plans/theme-park.md, "The haunted house"): from its card on an iPhone held
 * sideways, in at the mouth, the cord pulled, the monster and its photo, and out again; and with a friend in the same bed,
 * a ghost each in the other one's face.
 */
const said = (page: Page) => page.getByTestId('seat-said');
const boo = (page: Page) => page.getByTestId('seat-hands');
const inside = async (page: Page) => (await seat(page))!.inside;

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('in at the mouth, a ghost let loose, the monster that is afraid of people, and out with its photo', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'haunted', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    expect(await inside(page)).toBe(false);
    await nothingCovered(page, 'in the bed');
    await expect(boo(page)).toContainText('Boo!');
    await expect(page.getByTestId('seat-speed')).toHaveText('0 boos');

    // In it goes by itself.
    await expect.poll(() => inside(page), { timeout: 60_000 }).toBe(true);
    await nothingCovered(page, 'in the house');
    // Enough of it is one tap in there too.
    const steady = page.getByTestId('seat-steady');
    await steady.tap();
    await expect(steady).toContainText('Steady');
    await steady.tap();
    await expect(steady).toContainText('Dizzy?');

    await skip(page, 8);
    await boo(page).tap();
    await expect(boo(page)).toContainText('Let go');
    await expect(said(page)).toContainText('Boo! Right in the face!', { timeout: 60_000 });
    await expect(page.getByTestId('seat-speed')).toHaveText('1 boo');
    // The ghost has let go of the cord for them; and the next one is for themselves.
    await expect(boo(page)).toContainText('Boo!');
    await skip(page, 13);
    await expect(said(page)).toContainText('Boo! Who pulled that?', { timeout: 60_000 });

    await skip(page, 41.5);
    await expect(said(page)).toContainText('AAAH! PEOPLE!', { timeout: 60_000 });
    await expect.poll(async () => (await seat(page))!.photo, { timeout: 60_000 }).toBe(true);
    await skip(page, 47);
    await expect.poll(() => inside(page), { timeout: 60_000 }).toBe(false);

    await skip(page, (await seat(page))!.seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    await expect(page.getByTestId('seat-home')).toContainText(/Wonky ghost house\s*1 boo given, 3 got\./);
    await expect(page.getByTestId('seat-photo')).toHaveAttribute('alt', 'You: 1 boo · photo by the monster');
    await nothingCovered(page, 'it stands again');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });

  test('whoever gets off in there is back over the city, and nothing of the house is left', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'haunted', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    await page.getByTestId('park-ride').tap();
    await expect.poll(() => phase(page)).toBe('on');
    await skip(page, 25);
    await expect.poll(() => inside(page)).toBe(true);
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page), { timeout: 30_000 }).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    // (The city is what is drawn again: its roads and its houses are on the picture.)
    await expect.poll(() => page.evaluate(() => window.__game!.drawnPixels('terrain'))).toBeGreaterThan(1000);
    errs.check();
  });
});

test('with a mate in the same bed: the ghost comes to each of them from the other', async ({ browser }) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'haunted', false);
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
  await expect(sam.getByTestId('mates-ride')).toContainText('Ada is on the wonky ghost house', { timeout: 20_000 }); // prettier-ignore
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam hopped in!')).toBeVisible({ timeout: 20_000 });
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);

  // Ada's ghost comes to Sam, and Sam's to Ada; and each is told whose it was.
  await expect.poll(async () => (await seat(ada))!.t, { timeout: 60_000 }).toBeGreaterThan(7);
  const first = Promise.all([
    expect(ada.getByText('Boo! You got Sam!')).toBeVisible({ timeout: 60_000 }),
    expect(sam.getByText('Boo! That was Ada!')).toBeVisible({ timeout: 60_000 }),
  ]);
  await boo(ada).click();
  await first;
  await expect(boo(ada)).toContainText('Boo!');
  const second = Promise.all([
    expect(sam.getByText('Boo! You got Ada!')).toBeVisible({ timeout: 60_000 }),
    expect(ada.getByText('Boo! That was Sam!')).toBeVisible({ timeout: 60_000 }),
  ]);
  await boo(sam).tap();
  await second;

  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 90_000 }).toBe('home');
  for (const p of [ada, sam]) {
    await expect(p.getByTestId('seat-home')).toContainText('1 boo given, 1 got. The monster says sorry. You scared it!'); // prettier-ignore
    await expect(p.getByTestId('seat-photo')).toHaveAttribute('alt', 'You: 1 boo · photo by the monster');
  }
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
