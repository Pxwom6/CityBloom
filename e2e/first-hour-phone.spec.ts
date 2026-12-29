import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  buildTownViaApi,
  clickMain,
  closeContextsAfterEach,
  newContext,
  serveTownViaApi,
  watchErrors,
} from './helpers';
import { answerTap, fingers, insets, onMap, ownersPhone, takeRoad, type Orient } from './phone';
import { frames, screen, settings, state } from './ui';

/**
 * A new player's first hour with Step Inside in it, by touch, both ways up (docs/plans/first-hour-2.md): each moment
 * where somebody who had never seen the game was left standing.
 */
type Pt = { x: number; y: number };
const QUICK = {
  ...{ reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near', installOffered: true },
  autoGraphics: 'phone',
};
/** The tutorial's step "Grow to 150", with the lessons about fires, power and queues behind the player. */
const GROWING = { tutorialStep: 8, tutorialSeen: ['firstFire', 'firstPowerCut', 'firstJam'] };

const playing = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
const menu = async (page: Page) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'menu', null, {
    timeout: 180_000,
  });
};
async function open(page: Page, extra: Record<string, unknown> = {}): Promise<number> {
  await settings(page, { ...QUICK, ...extra });
  await page.goto('./?paused=1&seed=phone');
  await playing(page);
  await frames(page);
  return (await state(page)).highwayZ;
}
const middle = async (page: Page, testId: string): Promise<Pt> => {
  const b = (await page.getByTestId(testId).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** Wholly on the glass, and nothing over its middle. */
const inReach = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`);
    const r = el?.getBoundingClientRect();
    if (!el || !r || r.left < 0 || r.top < 0) return false;
    if (r.right > innerWidth || r.bottom > innerHeight) return false;
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    return !!hit && (el === hit || el.contains(hit));
  }, testId);
const grown = async (page: Page, people: number) => {
  for (let k = 0; k < 40 && (await state(page)).population < people; k++)
    await page.evaluate(() => window.__game!.advance(240));
  expect((await state(page)).population).toBeGreaterThanOrEqual(people);
};

closeContextsAfterEach();

for (const orient of ['landscape', 'portrait'] as const) {
  const phone = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...phone.use, serviceWorkers: 'block' });
    test.beforeEach(({ page }) => insets(page, phone.insets));

    test(`the tutorial's first road starts at a mark on the map (${orient})`, async ({ page }) => {
      test.setTimeout(600_000);
      const errs = watchErrors(page);
      await settings(page, QUICK);
      await menu(page);
      await clickMain(page, 'main-tutorial', { timeout: 120_000, tap: true });
      await playing(page);
      const card = page.getByTestId('tutorial');
      await expect(card).toHaveAttribute('data-step', 'welcome', { timeout: 60_000 });
      await page.waitForFunction(() => !document.querySelector('.arriving'));
      await page.getByTestId('tutorial-next').tap();
      await expect(card).toHaveAttribute('data-step', 'road');
      await page.getByTestId('tool-road').tap();
      // The end of the highway, on the screen and free of card and tools, with a mark on it.
      await expect(page.getByTestId('guide-spot')).toBeVisible();
      const z = (await state(page)).highwayZ;
      let from: Pt = { x: 0, y: 0 };
      await expect(async () => {
        const was = from;
        from = await screen(page, 24, z);
        expect(Math.hypot(from.x - was.x, from.y - was.y), 'the camera has come to rest').toBeLessThan(1);
      }).toPass({ timeout: 30_000 });
      expect(await onMap(page, from), 'a finger can start there').toBe(true);
      const to = await screen(page, 130, z);
      const f = await fingers(page);
      await f.drag([from, to], 10);
      const ask = page.getByTestId('tool-question');
      await expect(ask).toBeVisible();
      await expect(ask).not.toContainText(/doesn/);
      await answerTap(page);
      await expect(card).toHaveAttribute('data-step', 'homes', { timeout: 30_000 });
      await expect(page.getByTestId('guide-spot')).toHaveCount(0);

      // Another city, founded without the tutorial, has none of this one's cards.
      await page.getByTestId('menu-button').tap();
      await page.getByTestId('pause-quit').tap();
      await page.waitForFunction(
        () => window.__game?.ready && window.__game.getShell().mode === 'menu',
        null,
        {
          timeout: 180_000,
        },
      );
      await clickMain(page, 'main-new', { timeout: 60_000, tap: true });
      if (await page.getByTestId('new-tutorial').isChecked()) await page.getByTestId('new-tutorial').tap();
      await page.getByTestId('new-start').tap();
      await playing(page);
      await page.waitForTimeout(4_000);
      await expect(card).toHaveCount(0);
      errs.check();
    });

    test(`"Tap Walk" comes with its button on the map, a row of choices open or not (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(600_000);
      const errs = watchErrors(page);
      const z = await open(page, GROWING);
      await buildTownViaApi(page);
      await serveTownViaApi(page);
      const aim = (o: Orient) =>
        o === 'landscape'
          ? { x: 170, z: z - 10, distance: 430, yaw: 0, tilt: 0.35 }
          : { x: 150, z: z + 30, distance: 900, yaw: 0, tilt: 0.35 };
      await page.evaluate((pose) => window.__game!.setCamera(pose), aim(orient));
      await frames(page, 3);
      // One more street, by finger: once built it is put down, and the row of roads stays.
      await takeRoad(page);
      const f = await fingers(page);
      const [a, b] = [await screen(page, 72, z), await screen(page, 72, z - 70)];
      expect(await onMap(page, a)).toBe(true);
      expect(await onMap(page, b)).toBe(true);
      await f.drag([a, b], 8);
      await answerTap(page);
      await expect(page.getByTestId('road-options')).toBeVisible();
      await grown(page, 40);
      const card = page.getByTestId('tutorial');
      await expect(card).toHaveAttribute('data-step', 'firstWalk', { timeout: 30_000 });
      await expect(page.getByTestId('road-options')).toBeVisible();
      const walk = page.getByTestId('walk-down');
      await expect(walk).toBeVisible();
      expect(await inReach(page, 'walk-down')).toBe(true);
      // Clear of the row it stands above.
      const [w, row] = [(await walk.boundingBox())!, (await page.getByTestId('road-options').boundingBox())!];
      expect(w.y + w.height <= row.y || w.x >= row.x + row.width, JSON.stringify({ w, row })).toBe(true);
      await page.waitForTimeout(700);
      await f.tap(await middle(page, 'walk-down'));
      await page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, {
        timeout: 120_000,
      });
      errs.check();
    });

    test(`a tap on something locked says what unlocks it (${orient})`, async ({ page }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      await open(page);
      const f = await fingers(page);
      await page.getByTestId('tool-road').tap();
      const locked = page.getByTestId('road-options').locator('button:disabled').first();
      await locked.scrollIntoViewIfNeeded();
      const b = (await locked.boundingBox())!;
      await f.tap({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      const said = page.getByTestId('held-tip');
      await expect(said).toBeVisible();
      await expect(said).toContainText(/Unlocks at [\d,]+ residents/);
      // It has time to be read, and goes by itself; or at the next touch.
      await expect(said).toHaveCount(0, { timeout: 15_000 });
      await f.tap({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      await expect(said).toBeVisible();
      await page.getByTestId('road-street').tap();
      await expect(said).toHaveCount(0, { timeout: 2_000 });
      errs.check();
    });
  });
}

test.describe('upright', () => {
  const phone = ownersPhone('portrait');
  test.use({ ...phone.use, serviceWorkers: 'block' });
  test.beforeEach(({ page }) => insets(page, phone.insets));

  test('the choice the arrow means is brought into the row’s sight', async ({ page }) => {
    test.setTimeout(400_000);
    const z = await open(page);
    await buildTownViaApi(page);
    await page.evaluate((z) => window.__game!.placeCivic('pump', { x: 300, z: z - 60 }), z);
    await page.evaluate(() => window.__game!.showTutorialStep('water'));
    await page.getByTestId('tool-build').tap();
    await page.getByTestId('tool-water').tap();
    await expect(page.getByTestId('place-options')).toBeVisible();
    await expect.poll(() => inReach(page, 'place-septic'), { timeout: 15_000 }).toBe(true);
  });

  test('a short first road fills up: the card, read and folded by then, opens again to say so', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const seen = [...GROWING.tutorialSeen, 'firstBadWater'];
    const z = await open(page, { tutorialStep: 6, tutorialSeen: seen });
    await page.evaluate(async (z) => {
      const g = window.__game!;
      const run = async (cmd: Parameters<typeof g.dispatch>[0]) => {
        const r = await g.dispatch(cmd);
        if (!r.ok) throw new Error(r.reason);
      };
      const from = { x: 24, z };
      await run({ type: 'buildRoad', road: 'street', points: [from, { x: 230, z }] });
      // (The works first: they take the first ground there is, by the highway.)
      for (const def of ['wind', 'pump', 'septic']) await g.placeCivic(def, { x: 50, z: z + 20 });
      const area = { kind: 'brush' as const, points: [{ x: 120, z: z - 20 }], radius: 20 };
      await run({ type: 'zone', zone: 'R', area });
      const works = { kind: 'brush' as const, points: [{ x: 200, z: z + 20 }], radius: 24 };
      await run({ type: 'zone', zone: 'I', area: works });
    }, z);
    const card = page.getByTestId('tutorial');
    await expect(card).toHaveAttribute('data-step', 'time', { timeout: 30_000 });
    await expect(card).toHaveAttribute('data-folded', '', { timeout: 30_000 });
    await expect(async () => {
      await page.evaluate(() => window.__game!.advance(240));
      await expect(card).toContainText('Your homes are full', { timeout: 1_000 });
    }).toPass({ timeout: 120_000 });
    await expect(card).not.toHaveAttribute('data-folded', '');
    expect((await state(page)).population).toBeLessThan(40);
  });

  test('a tap on a street low on the screen opens its sheet, and presses nothing in it', async ({ page }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    const z = await open(page);
    await buildTownViaApi(page);
    const f = await fingers(page);
    const at = { x: 120, z: z + 100 };
    const pose = { x: at.x, z: z + 40, distance: 420, yaw: 0, tilt: 0.25 };
    const look = async (p: object) => {
      await page.evaluate((p) => window.__game!.setCamera(p), p);
      await frames(page, 3);
    };
    await look(pose);
    // Where its sheet puts the one-way buttons.
    await f.tap(await screen(page, at.x, at.z));
    await expect(page.getByTestId('oneway-1')).toBeVisible();
    const button = await middle(page, 'oneway-1');
    await page.getByTestId('inspector').getByRole('button', { name: 'Close' }).tap();
    await expect(page.getByTestId('inspector')).toHaveCount(0);
    // The street under that very spot. (Back to where the search begins: the view glides aside to show what lies under a
    // sheet, and glides still.)
    await look(pose);
    for (let k = 0; k < 6; k++) {
      const p = await screen(page, at.x, at.z);
      const q = await screen(page, at.x + 10, at.z);
      const r = await screen(page, at.x, at.z + 10);
      pose.x -= ((button.x - p.x) / (q.x - p.x)) * 10;
      pose.z -= ((button.y - p.y) / (r.y - p.y)) * 10;
      await look(pose);
    }
    const p = await screen(page, at.x, at.z);
    expect(Math.hypot(p.x - button.x, p.y - button.y), 'the street lies where the button will').toBeLessThan(
      8,
    );
    expect(await onMap(page, p)).toBe(true);
    await f.tap(p);
    await expect(page.getByTestId('oneway-1')).toBeVisible();
    await page.waitForTimeout(800);
    const seg = await page.evaluate((at) => window.__game!.segmentAt(at.x, at.z), at);
    expect(seg?.oneway).toBe(0);
    // (A tap meant for it does press it.)
    await page.getByTestId('oneway-1').tap();
    await expect
      .poll(() => page.evaluate((at) => window.__game!.segmentAt(at.x, at.z)?.oneway, at))
      .not.toBe(0);
    errs.check();
  });
});

test('the card on how rooms work: a friend’s, short, its button on the screen; the host hears that a friend is here', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const phone = ownersPhone('landscape', 'bars');
  const player = async (browser: Browser, name: string, color: number, extra: object) => {
    const page = await (await newContext(browser, { ...phone.use, serviceWorkers: 'block' })).newPage();
    await insets(page, phone.insets);
    await page.addInitScript((me) => localStorage.setItem('citybloom.player', JSON.stringify(me)), {
      name,
      color,
    });
    await settings(page, { ...QUICK, ...extra });
    return page;
  };
  const inRoom = (page: Page) =>
    expect
      .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
        timeout: 180_000,
      })
      .toBe('playing');
  // The host is in the middle of the tutorial, and has been down in the street already.
  const seen = [...GROWING.tutorialSeen, 'firstWalk', 'firstBadWater'];
  const ada = await player(browser, 'Ada', 0, {
    ...{ tips: true, tutorialStep: 16, tutorialSeen: seen, streetCard: true },
  });
  await ada.goto('./?paused=1&seed=phone');
  await playing(ada);
  await buildTownViaApi(ada);
  await serveTownViaApi(ada);
  await grown(ada, 40);
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  await inRoom(ada);
  await ada.waitForTimeout(1_000);
  await expect(ada.getByTestId('room-intro')).toHaveCount(0);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).tap();

  const sam = await player(browser, 'Sam', 3, { tips: true });
  await sam.goto(`./?join=${invite}`);
  await inRoom(sam);
  const card = sam.getByTestId('room-intro');
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(card).toContainText('Welcome to Ada’s city');
  await expect(sam.getByTestId('room-intro-meet')).toContainText('tap Walk');
  await expect(card).not.toContainText(/wage war/i);
  await expect.poll(() => inReach(sam, 'room-intro-ok')).toBe(true);
  // (Still, once the tips have had their turn to come: one landed on top of it, and pushed the button away.)
  await sam.waitForTimeout(4_500);
  expect(await inReach(sam, 'room-intro-ok')).toBe(true);
  // Ada, whose tips wait for the tutorial's end, is told as one of its lessons.
  await expect(ada.getByTestId('tutorial')).toHaveAttribute('data-step', 'firstMate', { timeout: 60_000 });
  await expect(ada.getByTestId('walk-down')).toBeVisible();
  await sam.getByTestId('room-intro-ok').tap();
  await expect(card).toHaveCount(0);
  await expect(sam.getByTestId('tip')).toHaveAttribute('data-tip', 'mateWalk', { timeout: 30_000 });
});
