import { expect, test, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';

closeContextsAfterEach();

/**
 * The sunflower wheel from the inside (docs/plans/theme-park.md, "The other rides, sat in"): from its card on an iPhone
 * held sideways, up and over, the pot rocked by pressing when the button says so, the photo at the very top; and with a
 * friend, who gets on while it goes, into the same pot.
 */
const HELD = ownersPhone('landscape');
const park = (page: Page) => page.evaluate(() => window.__game!.getPark());
const seat = async (page: Page) => (await park(page)).seat;
const phase = async (page: Page) => (await seat(page))?.phase ?? null;

/** A small park by the avenue with the wheel in it; the wheel's number. */
async function wheel(page: Page, touch: boolean): Promise<number> {
  await openGame(page, '&seed=together&preset=river&name=Twinbrook');
  await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const points = [
      { x: 24, z },
      { x: 504, z },
    ];
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points });
    for (let x = 80; x < 500; x += 20)
      for (const dz of [-22, 22]) {
        const cmd = { type: 'buildPark', x, z: z + dz } as const;
        const r = await g.preview(cmd);
        if (!r.ok || (r.info!.squares as number[]).length !== 30) continue;
        await g.dispatch(cmd);
        return;
      }
  });
  await expect.poll(async () => (await park(page)).things.length).toBe(1);
  const press = (id: string) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  for (const id of [touch ? 'tool-build' : 'tool-parks', 'tool-park', 'park-tab-rides', 'park-wheel'])
    await press(id);
  const more = page.getByTestId('tool-question-yes');
  await expect.poll(async () => (await more.isVisible()) || !!(await park(page)).tool?.said?.ok).toBe(true);
  if (await more.isVisible()) await press('tool-question-yes');
  await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
  await press('park-build');
  await expect.poll(async () => (await park(page)).things.length).toBe(2);
  await expect.poll(async () => (await park(page)).drawn.waiting).toBe(false);
  await press('tool-select');
  return (await park(page)).things.find((t) => t.kind === 'wheel')!.id;
}

/** On to so many seconds into the round, and on from there. */
async function skip(page: Page, t: number): Promise<void> {
  await page.evaluate((t) => window.__game!.seatAt(t), t);
  await expect.poll(async () => (await seat(page))?.t).toBeCloseTo(t, 3);
  await page.evaluate(() => window.__game!.seatAt(null));
}
const up = async (page: Page) => parseInt((await seat(page))!.gauge, 10);

test.describe('on an iPhone held sideways', () => {
  test.use(HELD.use);

  test('up in a flower pot: it swings when they lean in time, and the photo is taken at the top', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, HELD.insets);
    const id = await wheel(page, true);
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

async function player(browser: Browser, name: string, color: number, phone: boolean): Promise<Page> {
  const ctx = await newContext(browser, phone ? HELD.use : { viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const settings = { tips: false, graphicsChecked: true, quality: 'low', roomIntro: true };
      localStorage.setItem('citybloom.settings', JSON.stringify(settings));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  if (phone) await insets(page, HELD.insets);
  return page;
}
const net = (p: Page) => p.evaluate(() => window.__game?.getNet() ?? null);

test('with a mate: he gets on while it goes, into the pot she is in, and it goes on when she is off', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await wheel(ada, false);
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
