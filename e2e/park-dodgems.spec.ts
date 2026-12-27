import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, nothingCovered, touches } from './phone';
import { HELD, net, park, phase, player, rideIn, seat, skip } from './rides';

closeContextsAfterEach();

/**
 * The dodgems, driven (docs/plans/theme-park.md, "The dodgems"): a thumb on an iPhone held sideways, the arrow keys on a
 * computer, hats that go over, the hen on the winner; and with a mate, the same hats on the same heads on both pages.
 */

/** Which way they have to push to get to a car (a step of one: to the right, and up); null: they aren't driving. */
async function towards(page: Page, whom: (cars: { hats: number[] }[], me: number) => number) {
  const s = await seat(page);
  if (s?.phase !== 'on' || !s.floor || s.t > 77.5) return null;
  const { cars, yaw } = s.floor;
  const [me, them] = [cars[s.seat]!, cars[whom(cars, s.seat)]!];
  // Round from the way they look, to the right.
  const a = Math.atan2(them.z - me.z, them.x - me.x) - yaw;
  return { x: Math.sin(a), y: Math.cos(a) };
}
type Whom = Parameters<typeof towards>[1];

/** Drives after somebody with a real thumb, or with the arrow keys, until it says so or the bell rings. */
async function drives(page: Page, phone: boolean, whom: Whom, till: () => Promise<boolean>): Promise<void> {
  const send = phone ? await touches(page) : null;
  const { width, height } = page.viewportSize()!;
  const at = { x: width * 0.3, y: height * 0.6 };
  let down = false;
  let keys: string[] = [];
  for (;;) {
    const to = (await till()) ? null : await towards(page, whom);
    if (send) {
      if (to && !down) await send('touchStart', [{ ...at, id: 1 }]);
      if (to) await send('touchMove', [{ x: at.x + to.x * 40, y: at.y - to.y * 40, id: 1 }]);
      else if (down) await send('touchEnd', []);
      down = !!to;
    } else {
      const want = to
        ? [
            ...(Math.abs(to.x) > 0.38 ? [to.x > 0 ? 'ArrowRight' : 'ArrowLeft'] : []),
            ...(Math.abs(to.y) > 0.38 ? [to.y > 0 ? 'ArrowUp' : 'ArrowDown'] : []),
          ]
        : [];
      for (const k of keys) if (!want.includes(k)) await page.keyboard.up(k);
      for (const k of want) if (!keys.includes(k)) await page.keyboard.down(k);
      keys = want;
    }
    if (!to) return;
    await page.waitForTimeout(90);
  }
}
const tallest: Whom = (cars, me) =>
  cars.reduce((best, c, i) => (i !== me && (best < 0 || c.hats.length > cars[best]!.hats.length) ? i : best), -1); // prettier-ignore

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('driven with one thumb: a hat is won, held on to, and the hen sits down on somebody', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await rideIn(page, 'dodgems', true);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    const ride = page.getByTestId('park-ride');
    await expect(ride).toBeInViewport({ ratio: 1 });
    await ride.tap();
    // How it is driven is said before it goes.
    await expect(page.locator('.seat-hint')).toHaveText('Slide your thumb the way you want to go', {
      timeout: 60_000,
    });
    await expect.poll(() => phase(page)).toBe('on');
    await nothingCovered(page, 'in a dodgem');
    await expect(page.getByTestId('seat-speed')).toHaveText('3 hats · 1:15');
    const hands = page.getByTestId('seat-hands');
    await expect(hands).toContainText('Hats on!');

    // The ring comes up under the thumb, and the car goes where that pushes.
    const ring = page.locator('.seat-ring');
    await expect(ring).not.toHaveAttribute('data-on');
    const bumps = async () => (await seat(page))?.floor?.bumps ?? 0;
    const mine = async () => {
      const s = (await seat(page))!;
      return s.floor!.cars[s.seat]!;
    };
    await drives(page, true, tallest, async () => (await mine()).speed > 2.5);
    expect((await mine()).speed).toBeGreaterThan(1);
    await drives(page, true, tallest, async () => (await mine()).hats.length > 3);
    expect(await bumps()).toBeGreaterThan(0);
    await expect(ring).not.toHaveAttribute('data-on');

    // A hand on the hats: for two seconds, and then that arm is tired.
    await hands.tap();
    await expect(hands).toContainText('Let go');
    await expect(hands).toContainText('Hats on!', { timeout: 30_000 });

    // Seen from one side, for whoever feels dizzy.
    const steady = page.getByTestId('seat-steady');
    await steady.tap();
    await expect(steady).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await seat(page))!.floor!.yaw).toBeCloseTo(-Math.PI / 2, 5);
    await steady.tap();

    await skip(page, 82.5);
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    // (Nothing to hold on to any more: that button isn't before the hen.)
    await expect(hands).toHaveCount(0);
    await expect.poll(() => phase(page), { timeout: 60_000 }).toBe('home');
    const home = page.getByTestId('seat-home');
    await expect(home).toContainText(
      /Dodgems\s*(\d+ hats?|No hats at all)\. (The hen took yours for a nest\. You win!|The hen sat down on a guest’s \d+\.)/,
    );
    await expect(page.getByTestId('seat-photo')).toHaveAttribute(
      'alt',
      /^You: (\d+ hats?|No hats at all) · /,
    );
    await nothingCovered(page, 'after the bell');
    await page.getByTestId('seat-off').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    errs.check();
  });
});

test('with a mate: they chase each other for a whole round, and it ends the same on both pages', async ({
  browser,
}) => {
  test.setTimeout(480_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await rideIn(ada, 'dodgems', false);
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
  await expect(sam.getByTestId('mates-ride')).toContainText('Ada is on the dodgems', { timeout: 20_000 });
  await sam.getByTestId('mates-ride-go').tap();
  await expect(ada.getByText('Sam hopped in!')).toBeVisible({ timeout: 20_000 });
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect([a.seat, s.seat]).toEqual([0, 1]);
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);

  // (Each has the other's name over their car: here one looks for them.)
  await expect(ada.getByTestId('mate-tags')).toContainText('Sam', { timeout: 20_000 });
  await expect(sam.getByTestId('mate-tags')).toContainText('Ada', { timeout: 20_000 });

  // Each after the other, all the way to the bell.
  const never = () => Promise.resolve(false);
  await Promise.all([drives(ada, false, () => 1, never), drives(sam, true, () => 0, never)]);
  const ends = async (p: Page) => {
    const { t, floor } = (await seat(p))!;
    return t > 81 ? { hats: floor!.cars.map((c) => c.hats), sum: floor!.sum.split('/')[1], bumps: floor!.bumps, tallest: floor!.tallest } : null; // prettier-ignore
  };
  // The same bumps, the same hats in the same order, and the hen on the same head: each page has it worked out for itself.
  const both: (Awaited<ReturnType<typeof ends>> | null)[] = [null, null];
  await Promise.all(
    [ada, sam].map((p, i) =>
      expect.poll(async () => (both[i] ??= await ends(p)) !== null, { intervals: [100] }).toBe(true),
    ),
  );
  // (No name lies before the hen as she sits down.)
  await expect(ada.getByTestId('mate-tags')).not.toContainText('Sam');
  console.log('[dodgems]', JSON.stringify(both[0]));
  expect(both[0]!.bumps).toBeGreaterThan(20);
  expect({ ...both[1], sum: '' }).toEqual({ ...both[0], sum: '' });

  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 60_000 }).toBe('home');
  for (const [i, p] of [ada, sam].entries()) {
    const n = both[0]!.hats[i]!.length;
    const has = n === 1 ? '1 hat.' : n ? `${n} hats.` : 'No hats at all.';
    await expect(p.getByTestId('seat-home')).toContainText(has);
    const wins = both[0]!.tallest === i;
    await expect(p.getByTestId('seat-home')).toContainText(wins ? 'You win!' : 'The hen sat down on');
  }
  await expect(ada.getByTestId('seat-home')).toContainText('Again with Sam!');
  await ada.getByTestId('seat-off').click();
  await sam.getByTestId('seat-off').tap();
  await expect.poll(async () => (await park(ada)).riding).toEqual([]);
  for (const e of errs) e.check();
});
