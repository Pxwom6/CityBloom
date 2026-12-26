import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The sunflower wheel from the inside (docs/plans/theme-park.md, "The other rides, sat in"): from its card on an iPhone
 * held sideways, up and over, the pot rocked by pressing when the button says so, the photo at the very top; and with a
 * friend, who gets on while it goes, into the same pot.
 */
const up = async (page: Page) => parseInt((await seat(page))!.gauge, 10);

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('up in a flower pot: it swings when they lean in time, and the photo is taken at the top', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'wheel', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await expect(ride).toContainText('Ride it!');
    await ride.tap();
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'in the pot');
    expect(await up(page)).toBeLessThan(5);
    const hands = page.getByTestId('seat-hands');
    await expect(hands).toContainText('Rock it!');

    // Pressed whenever the button hops, the pot swings further and further.
    await expect
      .poll(
        async () => {
          await page.locator('[data-testid=seat-hands][data-now]').tap({ timeout: 5000 });
          return page.evaluate(async () => {
            let far = 0;
            for (let i = 0; i < 12; i++) {
              far = Math.max(far, Math.abs((await window.__game!.getPark()).seat?.swing ?? 0));
              await new Promise((r) => setTimeout(r, 50));
            }
            return far;
          });
        },
        { timeout: 60_000, intervals: [10] },
      )
      .toBeGreaterThan(0.2);

    const { photoAt, seconds } = (await seat(page))!;
    await skip(page, photoAt - 0.5);
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    // At the very top it waits a while: the hub is over eight metres up, and they are six above that.
    expect(await up(page)).toBe(14);
    await skip(page, seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    await expect(page.getByTestId('seat-home')).toContainText('14 metres up');
    await expect(page.getByTestId('seat-home')).toContainText('degrees');
    await expect(page.getByTestId('seat-photo')).toBeVisible();
    await nothingCovered(page, 'back at the foot of the wheel');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate: he gets on while it goes, into the pot she is in, and it goes on when she is off', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'wheel', false);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1, true);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await expect.poll(async () => (await park(sam)).drawn.waiting, { timeout: 60_000 }).toBe(false);

  // She doesn't wait for him.
  await ada.evaluate((id) => window.__game!.pickPark(id), id);
  await ada.getByTestId('park-ride').click();
  await ada.getByTestId('seat-go').click();
  await expect.poll(() => phase(ada), { timeout: 40_000 }).toBe('on');
  const ask = sam.getByTestId('mates-ride');
  await expect(ask).toContainText('Ada is on the sunflower wheel', { timeout: 20_000 });
  await sam.evaluate(async () => {
    const { x, z, yaw } = (await window.__game!.getPark()).mid!;
    window.__game!.setCamera({ x, z, distance: 260, yaw, tilt: 0.3 });
  });
  await expect.poll(async () => (await park(sam)).riding).toEqual([id]);
  await sam.getByTestId('mates-ride-go').tap();
  await expect.poll(() => phase(sam), { timeout: 40_000 }).toBe('on');
  await expect.poll(async () => (await seat(ada))?.mates.length, { timeout: 20_000 }).toBe(1);
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);
  await expect
    .poll(async () => {
      const both = await Promise.all([seat(ada), seat(sam)]);
      return Math.max(...both.map((o) => Math.abs((o!.now - o!.left) / 1000 - o!.t)));
    })
    .toBeLessThan(0.3);
  // In one pot, they are as high as each other.
  await expect
    .poll(async () => {
      const [x, y] = await Promise.all([up(ada), up(sam)]);
      return Math.abs(x - y);
    })
    .toBeLessThanOrEqual(1);

  // She leans, and his pot swings.
  await ada.keyboard.press('Space');
  await expect.poll(async () => (await seat(sam))?.mates[0]?.hands).toBe(true);
  await expect.poll(async () => Math.abs((await seat(sam))!.swing!)).toBeGreaterThan(0.03);

  // She is off: she sees him go round in it, and he goes on.
  await ada.getByTestId('seat-out').click();
  await expect.poll(() => phase(ada)).toBe(null);
  await expect.poll(async () => (await seat(sam))?.mates.length).toBe(0);
  await expect.poll(async () => (await park(ada)).riding).toEqual([id]);
  expect(await phase(sam)).toBe('on');
  await sam.getByTestId('seat-out').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});

test('from the map on a laptop the keys are the ride’s: Escape is off it, and none takes up a tool', async ({
  page,
}) => {
  const errs = watchErrors(page);
  const id = await rideIn(page, 'wheel', false);
  await page.evaluate((id) => window.__game!.pickPark(id), id);
  await page.getByTestId('park-ride').click();
  await expect.poll(() => phase(page)).toBe('on');
  const shell = () => page.evaluate(() => window.__game!.getShell());
  for (const key of ['KeyR', 'KeyB', 'KeyK']) await page.keyboard.press(key);
  expect((await page.evaluate(() => window.__game!.getTools())).active).toBe('select');
  await page.keyboard.press('Escape');
  await expect.poll(() => phase(page)).toBe(null);
  expect((await shell()).screens).toEqual([]);
  await expect(page.getByTestId('tool-select')).toBeVisible();
  errs.check();
});
