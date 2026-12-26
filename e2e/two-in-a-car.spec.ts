import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { clickMain, closeContextsAfterEach, newContext, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';
import { pauseMenu } from './ui';

/**
 * Two in one car (docs/plans/two-in-a-car.md): Ada drives, Sam sits beside her on a phone held sideways. They do a taxi
 * ride, a round of deliveries and a fire between them, and whatever Ada does next, Sam is back on his own two feet.
 * (Who sits where, lines that drop, a third and a fourth, late comers: tests/streetAlong.test.ts, without a screen.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');
const town = readFileSync('Saves/Ashton.citybloom');
const STREET = { x: 257, z: 1401 };

async function player(browser: Browser, name: string, color: number, phone: boolean, engine: string) {
  const ctx = await newContext(browser, phone ? PHONE.use : { viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      const mine = {
        ...{ tips: false, graphicsChecked: true, quality: 'low', shadows: false, reportsNotice: true },
        ...{ roomIntro: true, streetCard: true, drawDistance: 'near' },
      };
      localStorage.setItem(key, JSON.stringify({ ...s, ...mine }));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  if (phone && engine === 'chromium') await insets(page, PHONE.insets);
  return { page, ...watchErrors(page) };
}

const playing = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
      timeout: 120_000,
    })
    .toBe('playing');
const now = async (page: Page) => (await page.evaluate(() => window.__game!.street.now()))!;
const mates = (page: Page) => page.evaluate(() => window.__game!.street.mates());
const friend = async (page: Page) => (await mates(page))?.friends[0] ?? null;
const jobs = async (page: Page) => (await page.evaluate(() => window.__game!.street.jobs()))!;
const isDown = (page: Page) =>
  expect
    .poll(async () => (await page.evaluate(() => window.__game!.street.now()))?.phase, { timeout: 240_000 })
    .toBe('on');
const isUp = (page: Page) =>
  expect.poll(() => page.evaluate(() => window.__game!.street.now()), { timeout: 60_000 }).toBeNull();
const pilot = (page: Page, on: boolean) => page.evaluate((o) => window.__game!.street.pilot(o), on);
const honks = (page: Page) => page.evaluate(() => window.__game!.street.sounds()!.played['hornSqueeze'] ?? 0);

/** Ada's city, with Sam in it, both down in its street. */
async function both(browser: Browser, engine: string) {
  const a = await player(browser, 'Ada', 0, false, engine);
  const ada = a.page;
  await ada.goto('./');
  await clickMain(ada, 'main-load', { timeout: 120_000 });
  await Promise.all([
    ada.waitForURL(/\?load=/),
    ada
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: town }),
  ]);
  await ada.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  await pauseMenu(ada);
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  const b = await player(browser, 'Sam', 3, true, engine);
  const sam = b.page;
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  for (const [k, p] of [ada, sam].entries()) {
    await p.evaluate((s) => window.__game!.street.goDown(s), { x: STREET.x + k * 3, z: STREET.z });
    await isDown(p);
  }
  await expect.poll(async () => (await friend(sam))?.at ?? null, { timeout: 60_000 }).not.toBeNull();
  const check = () => {
    a.check();
    b.check();
  };
  return { ada, sam, invite, check };
}

/** Sam goes and stands by Ada's car, on the kerb's side, and presses the button. */
async function getIn(ada: Page, sam: Page): Promise<void> {
  await expect.poll(async () => (await now(ada)).doing, { timeout: 30_000 }).toBe('drive');
  await expect.poll(async () => Math.abs((await now(ada)).speed), { timeout: 30_000 }).toBeLessThan(0.5);
  const offer = sam.getByTestId('street-offer').filter({ hasText: 'Ride with Ada' });
  const riding = async () => (await now(sam)).rides;
  await expect(async () => {
    // (Once more, if what was offered was from where he stood before he was set down here.)
    if (!(await riding())) {
      const at = await now(ada);
      const [s, c] = [Math.sin(at.heading), Math.cos(at.heading)];
      await sam.evaluate(([x, z, h]) => window.__game!.street.put(x, z, h), [
        at.x - s * 2.2,
        at.z + c * 2.2,
        at.heading,
      ] as const);
      await expect(offer).toBeVisible({ timeout: 4000 });
      await offer.tap({ timeout: 3000 });
    }
    await expect.poll(riding, { timeout: 4000 }).not.toBeNull();
  }).toPass({ timeout: 90_000 });
  await expect.poll(async () => (await friend(ada))?.rides, { timeout: 30_000 }).toBe(1);
}

/** Both stand still (or the car does): is each where the other one's page has them? */
const together = (ada: Page, sam: Page) =>
  expect
    .poll(
      async () => {
        const [p, q] = [await now(ada), await now(sam)];
        return Math.hypot(p.x - q.x, p.z - q.z);
      },
      { timeout: 30_000 },
    )
    .toBeLessThan(0.2);

/** How far Sam's own place is from the car he sits in, over so many of his own frames (m). */
const slips = (sam: Page, frames: number) =>
  sam.evaluate(async (n) => {
    let worst = 0;
    for (let k = 0; k < n; k++) {
      await new Promise((r) => requestAnimationFrame(r));
      const { street } = window.__game!;
      const [me, f] = [street.now(), street.mates()?.friends[0]];
      if (!me?.rides || !f?.at) return Infinity;
      worst = Math.max(worst, Math.hypot(me.x - f.at.x, me.z - f.at.z));
    }
    return worst;
  }, frames);

const tidy = (page: Page, what: string) =>
  expect.poll(() => phoneProblems(page, '[data-testid="street"]'), { message: what }).toEqual([]);

test('a friend rides along: a taxi ride for two, and nobody is left sitting in the air', async ({
  browser,
  browserName,
}) => {
  test.setTimeout(900_000);
  const { ada, sam, invite, check } = await both(browser, browserName);
  await ada.evaluate(() => window.__game!.street.takeJob('taxi'));
  await getIn(ada, sam);
  await together(ada, sam);
  expect(await now(sam)).toMatchObject({ act: 'out', rides: { seat: 0, car: 'taxi' }, doing: 'inside' });
  // What there is for him: a horn where the pedals would be, a wave, a way out. No pedals, and no jobs of his own.
  await expect(sam.getByTestId('street-horn')).toBeVisible();
  await expect(sam.getByTestId('street-act')).toContainText('Hop out');
  await expect(sam.getByTestId('street-wave')).toBeVisible();
  for (const id of ['street-go', 'street-brake', 'street-jump', 'jobs-open', 'jobs-stop'])
    await expect(sam.getByTestId(id), id).toHaveCount(0);
  await tidy(sam, 'in the seat');

  // The same job over both views.
  const line = (p: Page) => p.getByTestId('jobs-line').locator('b');
  await expect(line(sam)).toContainText('Pick up', { timeout: 30_000 });
  expect(await line(sam).innerText()).toBe(await line(ada).innerText());
  expect((await jobs(sam)).shared).toBe(true);

  // His own horn, heard once by both.
  const was = [await honks(ada), await honks(sam)];
  await sam.getByTestId('street-horn').tap();
  await expect.poll(() => honks(ada), { timeout: 30_000 }).toBe(was[0]! + 1);
  expect(await honks(sam)).toBe(was[1]! + 1);

  // Off they go. He is in his seat at every frame, and looks where he likes, with either thumb.
  await pilot(ada, true);
  await expect.poll(async () => (await now(sam)).speed, { timeout: 60_000 }).toBeGreaterThan(5);
  expect(await slips(sam, 90)).toBeLessThan(0.05);
  if (browserName === 'chromium') {
    const send = await touches(sam);
    const { yaw } = (await now(sam)).view;
    for (const [k, x] of [180, 640].entries()) {
      await send('touchStart', [{ x, y: 230, id: 1 }]);
      for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: x + i * 14, y: 230, id: 1 }]);
      await send('touchEnd', []);
      const turned = async () => {
        const by = (await now(sam)).view.yaw - yaw;
        return Math.abs(Math.atan2(Math.sin(by), Math.cos(by)));
      };
      await expect.poll(turned, { timeout: 10_000, message: `thumb ${k}` }).toBeGreaterThan(0.3 * (k + 1));
    }
    expect((await now(sam)).rides).not.toBeNull();
  }

  // Somebody who comes late sees two in the car.
  const c = await player(browser, 'Mia', 5, false, browserName);
  await c.page.goto(`./?join=${invite}`);
  await playing(c.page);
  await expect
    .poll(async () => (await mates(c.page))?.friends.map((f) => f.rides).sort() ?? [], { timeout: 60_000 })
    .toEqual([1, null]);
  await c.page.close();

  // To the end of it: the same coins on both cards, and Sam's go into his own purse.
  await expect(sam.getByTestId('jobs-end')).toBeVisible({ timeout: 300_000 });
  await expect(ada.getByTestId('jobs-end')).toBeVisible({ timeout: 30_000 });
  await pilot(ada, false);
  const [hers, his] = [await jobs(ada), await jobs(sam)];
  expect(his.result!.coins).toBe(hers.result!.coins);
  expect(his.purse.coins).toBe(hers.result!.coins);
  await expect(sam.getByTestId('jobs-again')).toHaveCount(0);
  await tidy(sam, 'the card');
  await sam.getByTestId('jobs-done').tap();
  await expect(sam.getByTestId('jobs-end')).toHaveCount(0);
  await ada.getByTestId('jobs-done').click();

  // Out by himself: on the pavement beside the car, on his own feet, and the car drives off without him.
  await expect.poll(async () => Math.abs((await now(ada)).speed), { timeout: 30_000 }).toBeLessThan(0.5);
  await sam.getByTestId('street-act').tap();
  await expect.poll(async () => (await now(sam)).rides).toBeNull();
  await expect.poll(async () => (await friend(ada))!.rides, { timeout: 30_000 }).toBeNull();
  const [stood, car] = [await now(sam), await now(ada)];
  expect(Math.hypot(stood.x - car.x, stood.z - car.z)).toBeLessThan(6);
  expect(stood.doing).toBe('stand');
  await expect(sam.getByTestId('street-jump')).toBeVisible();

  // In again, and Ada hops out: so does he.
  await getIn(ada, sam);
  await ada.keyboard.press('KeyF');
  await expect.poll(async () => (await now(sam)).rides, { timeout: 30_000 }).toBeNull();
  await expect(sam.getByTestId('street-said')).toContainText('Ada hopped out');

  // In again, and the host switches "Step inside" off: both are up above, with a city that works.
  await ada.evaluate(() => window.__game!.street.drive('taxi'));
  await getIn(ada, sam);
  await ada.evaluate(() => window.__game!.street.game().setStepInside(false));
  await isUp(sam);
  await isUp(ada);
  await expect(sam.getByTestId('tool-walk')).toHaveCount(0);
  await expect.poll(async () => (await mates(sam))?.friends.length ?? 0).toBe(0);
  // And on again: down he goes, on foot, with nothing left over.
  await ada.evaluate(() => window.__game!.street.game().setStepInside(true));
  await expect
    .poll(() => sam.evaluate((s) => window.__game!.street.goDown(s), STREET), { timeout: 60_000 })
    .toBe(true);
  await isDown(sam);
  expect((await now(sam)).rides).toBeNull();
  await expect(sam.getByTestId('street-jump')).toBeVisible();
  check();
});

test('the passenger throws the deliveries, and at a fire each has a hose', async ({
  browser,
  browserName,
}) => {
  test.setTimeout(900_000);
  const { ada, sam, check } = await both(browser, browserName);
  await ada.evaluate(() => window.__game!.street.takeJob('delivery'));
  await getIn(ada, sam);
  await expect(sam.getByTestId('jobs-line')).toBeVisible({ timeout: 30_000 });
  await pilot(ada, true);
  // Whenever there is a door in reach, it is his button and not hers.
  const throwIt = sam.getByTestId('street-offer').filter({ hasText: 'Throw it!' });
  let threw = 0;
  await expect
    .poll(
      async () => {
        const { result } = await jobs(ada);
        if (result) return true;
        await expect(ada.getByTestId('street-offer').filter({ hasText: 'Throw it!' })).toHaveCount(0);
        if (!(await throwIt.isVisible())) return false;
        const { coins } = await jobs(ada);
        if (!threw) await tidy(sam, 'a door in reach');
        await throwIt.tap({ timeout: 3000 }).catch(() => undefined);
        await expect.poll(async () => (await jobs(ada)).coins, { timeout: 10_000 }).toBeGreaterThan(coins);
        threw++;
        return false;
      },
      { timeout: 420_000, intervals: [120] },
    )
    .toBe(true);
  expect(threw).toBeGreaterThan(0);
  await pilot(ada, false);
  await expect(sam.getByTestId('jobs-end')).toBeVisible({ timeout: 30_000 });
  expect((await jobs(sam)).result!.coins).toBe((await jobs(ada)).result!.coins);

  // The fire engine: he goes with her out of the one and into the other.
  await ada.evaluate(() => window.__game!.street.takeJob('fire'));
  await expect.poll(async () => (await now(ada)).car?.model, { timeout: 30_000 }).toBe('fire');
  await expect
    .poll(async () => (await now(sam)).rides?.car ?? 'none', { timeout: 30_000 })
    .toMatch(/fire|none/);
  if (!(await now(sam)).rides) await getIn(ada, sam);
  await expect(sam.getByTestId('jobs-line')).toContainText(/fire|flames/i, { timeout: 30_000 });
  await pilot(ada, true);
  const spraying = async (p: Page) => (await p.locator('.jobs-sight').count()) > 0;
  await expect
    .poll(
      async () =>
        ((await now(ada)).act === 'out' && (await jobs(ada)).goals.length === 0) || (await spraying(ada)),
      {
        timeout: 300_000,
      },
    )
    .toBe(true);
  await pilot(ada, false);
  if ((await now(ada)).car) await ada.keyboard.press('KeyF');
  // Out together, a hose each. Sam's water alone puts out a flame on her page too.
  await expect.poll(async () => (await now(sam)).rides, { timeout: 30_000 }).toBeNull();
  for (const p of [ada, sam]) await expect.poll(() => spraying(p), { timeout: 30_000 }).toBe(true);
  await tidy(sam, 'with a hose');
  const alight = (p: Page) =>
    p.evaluate(() => {
      const part = window.__game!.street.game().street?.parts.find((o) => 'job' in o) as
        { job: { flames?: { heat: number }[] } | null } | undefined;
      return part?.job?.flames?.filter((f) => f.heat > 0).length ?? 0;
    });
  await ada.evaluate(() => window.__game!.street.game().street!.controls.look(Math.PI * 0.8, 0.3));
  const from = await alight(ada);
  await expect
    .poll(
      async () => {
        await sam.evaluate(() => window.__game!.street.aimAtFire());
        return alight(ada);
      },
      { timeout: 60_000, intervals: [150] },
    )
    .toBeLessThan(from);
  // And the rest of them together.
  await expect
    .poll(
      async () => {
        for (const p of [ada, sam]) await p.evaluate(() => window.__game!.street.aimAtFire());
        return !!(await jobs(ada)).result;
      },
      { timeout: 120_000, intervals: [150] },
    )
    .toBe(true);
  await expect(sam.getByTestId('jobs-end')).toBeVisible({ timeout: 30_000 });
  expect((await jobs(sam)).result!.coins).toBe((await jobs(ada)).result!.coins);
  check();
});
