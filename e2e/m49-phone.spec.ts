import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, watchErrors, clickMain } from './helpers';
import {
  answerTap,
  fingers,
  holdForSpot,
  phone,
  phoneProblems,
  phoneShot as shot,
  pickBuilding,
  type Fingers,
  type Orient,
  takeRoad,
} from './phone';
import { choose, frames, pressAgain, screen, settings, state } from './ui';

/**
 * M49: a town built on a phone by touch alone, from the main menu, in an iPhone's and an Android
 * phone's emulation, held upright and sideways: roads drawn with a finger (and confirmed before
 * they cost anything), zones painted, a wind turbine, a water pump and a septic tank, a fire station
 * placed from the Build sheet after holding a finger on the spot to see what it would do, the budget
 * opened as a sheet and closed by dragging it down, a building's inspector by a long press, undo, and
 * saving and loading. Two fingers move the camera (pinch, twist, tilt) in its own test.
 *
 * The camera is framed by the test API so the taps can be aimed; everything that builds, opens or
 * saves is a touch.
 */
const PROFILES: [string, string, Orient][] = [
  ['iphone', 'iPhone 13', 'portrait'],
  ['iphone', 'iPhone 13', 'landscape'],
  ['pixel', 'Pixel 7', 'portrait'],
  ['pixel', 'Pixel 7', 'landscape'],
];

const counts = (page: Page) =>
  page.evaluate(async () => {
    const s = await window.__game!.getState();
    return { segments: s.segments, civics: (await window.__game!.getCivics()).length, treasury: s.treasury };
  });

/** Frame the land east of the highway's connection from above. */
async function frameTown(page: Page, cz: number, orient: Orient): Promise<void> {
  await page.evaluate(
    ([cz, d]) => window.__game!.setCamera({ x: 150, z: cz!, distance: d!, yaw: 0, tilt: 0.55 }),
    [cz, orient === 'portrait' ? 620 : 420],
  );
  await frames(page, 3);
}

async function buildTown(page: Page, f: Fingers, orient: Orient, tag: string): Promise<void> {
  const s0 = await state(page);
  const cz = s0.highwayZ;
  await frameTown(page, cz, orient);

  // A street off the highway, drawn with a finger: it asks before it costs anything.
  await page.getByTestId('tool-road').tap();
  await expect(page.getByTestId('road-options')).toBeVisible();
  const before = await counts(page);
  await f.drag([await screen(page, 24, cz), await screen(page, 140, cz), await screen(page, 250, cz)], 8);
  await expect(page.getByTestId('tool-question')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('tool-question')).toContainText('costs $');
  // Nothing spent yet.
  expect((await counts(page)).treasury).toBe(before.treasury);
  await page.getByTestId('tool-question-yes').tap();
  await expect
    .poll(async () => (await counts(page)).segments, { timeout: 15_000 })
    .toBeGreaterThan(before.segments);
  // Built, the road is put down: nothing in its row is lit, and another is one tap away.
  await expect
    .poll(() => page.evaluate(() => window.__game!.getTools()))
    .toMatchObject({
      active: 'select',
      row: 'road',
    });
  await expect(page.locator('[data-testid="road-options"] .tool-btn.active')).toHaveCount(0);
  await takeRoad(page);
  // A cross street, cancelled the first time (nothing built), then built.
  const cross = [
    await screen(page, 150, cz - 110),
    await screen(page, 150, cz),
    await screen(page, 150, cz + 110),
  ];
  const mid = await counts(page);
  await f.drag(cross, 8);
  await expect(page.getByTestId('tool-question')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('tool-question-no').tap();
  // The card gone first: held sideways it lies over where the next stroke starts.
  await expect(page.getByTestId('tool-question')).toHaveCount(0);
  await frames(page, 2);
  expect((await counts(page)).segments).toBe(mid.segments);
  await f.drag(cross, 8);
  await expect(page.getByTestId('tool-question')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('tool-question-yes').tap();
  await expect
    .poll(async () => (await counts(page)).segments, { timeout: 15_000 })
    .toBeGreaterThan(mid.segments);

  // Homes and shops painted with a finger along the streets.
  await page.getByTestId('tool-zone').tap();
  await choose(page, 'zone-R', 'tap');
  await f.drag([await screen(page, 40, cz - 30), await screen(page, 240, cz - 30)], 10);
  await f.drag([await screen(page, 170, cz - 100), await screen(page, 170, cz + 100)], 10);
  await choose(page, 'zone-C', 'tap');
  await f.drag([await screen(page, 40, cz + 30), await screen(page, 130, cz + 30)], 8);
  await expect.poll(async () => (await state(page)).zoned.R, { timeout: 15_000 }).toBeGreaterThan(0);

  // Power, water and a fire station from the Build sheet: a long press shows the spot is fine
  // (what hovering shows with a mouse), and a tap builds there.
  const place = async (category: string, def: string, spots: [number, number][]) => {
    const n = (await counts(page)).civics;
    await pickBuilding(page, category, def);
    const p = await holdForSpot(page, f, spots, def);
    await f.tap(p);
    // The tap shows the footprint and asks, with the price: nothing is built or paid until yes.
    await expect(page.getByTestId('tool-question')).toBeVisible({ timeout: 15_000 });
    expect((await counts(page)).civics, 'nothing built before the yes').toBe(n);
    await answerTap(page);
    // (A wind farm may stand several turbines on the spot.)
    await expect.poll(async () => (await counts(page)).civics, { timeout: 15_000 }).toBeGreaterThan(n);
  };
  // Spots facing the streets: beside the highway street, and beside the cross street.
  const beside = (side: 1 | -1): [number, number][] => [
    ...[60, 210, 90, 240, 120].map((x): [number, number] => [x, cz + side * 30]),
    ...[60, 90].map((dz): [number, number] => [150 + side * 30, cz + side * dz]),
  ];
  const south = beside(1);
  const north = beside(-1);
  await place('power', 'wind', south);
  await place('water', 'pump', north);
  await place('water', 'septic', [...south, ...north]);
  await place('fire', 'firestation', [...north, ...south]);
  await page.getByTestId('tool-select').tap();
  await shot(page, `m49-phone-${tag}-town`);

  // The budget opens as a sheet; a tax is set by touching its slider; dragging the sheet's header
  // down closes it.
  await page.getByTestId('open-budget').tap();
  const budget = page.getByTestId('budget');
  await expect(budget).toBeVisible();
  await page.getByTestId('budget-tab-taxes').tap();
  const slider = page.getByTestId('tax-R1');
  const was = Number(await slider.inputValue());
  // (Pushed up into sight, as a finger would.)
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  await f.tap({ x: box.x + box.width * 0.95, y: box.y + box.height / 2 });
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(was);
  await shot(page, `m49-phone-${tag}-budget`);
  expect(await phoneProblems(page, '[data-testid="budget"]')).toEqual([]);
  const head = (await budget.locator('header').boundingBox())!;
  const grab = { x: head.x + head.width / 2, y: head.y + 12 };
  if (orient === 'portrait') await f.drag([grab, { x: grab.x, y: grab.y + 220 }], 8);
  else
    await f.drag(
      [
        { x: head.x + 20, y: head.y + head.height / 2 },
        { x: head.x + 260, y: head.y + head.height / 2 },
      ],
      8,
    );
  await expect(budget).toBeHidden();

  // A few days on, the town grows; a long press on a home opens its inspector.
  await page.getByTestId('speed-3').tap();
  await page.evaluate(() => window.__game!.advance(4 * 1440));
  await page.getByTestId('speed-0').tap();
  await expect.poll(async () => (await state(page)).population, { timeout: 60_000 }).toBeGreaterThan(0);
  await frameTown(page, cz, orient);
  const home = await page.evaluate(async () => {
    const g = window.__game!;
    for (const b of g.getBuildings().filter((b) => b.state === 1)) {
      const p = g.worldToScreen(b.x, b.z);
      const el = document.elementFromPoint(p.x, p.y);
      if (el?.tagName === 'CANVAS') return p;
    }
    return null;
  });
  expect(home, 'a building on screen').not.toBeNull();
  await f.hold(home!, 800);
  await expect(page.locator('aside.inspector')).toBeVisible();
  await shot(page, `m49-phone-${tag}-inspector`);
  expect(await phoneProblems(page, 'aside.inspector')).toEqual([]);
  await page.locator('aside.inspector [aria-label="Close"]').first().tap();

  // Undo, one tap away: a park placed, then taken back.
  const n = (await counts(page)).civics;
  await pickBuilding(page, 'parks', 'park_small');
  const p = await holdForSpot(page, f, [...south, ...north], 'a park');
  // A tap asks first; Cancel builds nothing and puts the footprint away, a second tap and Build it builds.
  await f.tap(p);
  await answerTap(page, 'costs $', false);
  await frames(page, 2);
  expect((await counts(page)).civics).toBe(n);
  await f.tap(p);
  await answerTap(page);
  await expect.poll(async () => (await counts(page)).civics, { timeout: 15_000 }).toBe(n + 1);
  // Nothing is left over the new park saying it overlaps a building.
  await frames(page, 3);
  expect(
    await page.evaluate(() => document.querySelector('[data-testid="tool-hint"]')?.textContent ?? ''),
  ).not.toContain('Overlaps');
  await page.getByTestId('tool-undo').tap();
  await expect.poll(async () => (await counts(page)).civics, { timeout: 15_000 }).toBe(n);
  await page.getByTestId('tool-select').tap();
  expect(await phoneProblems(page, '[data-testid="toolbar"]')).toEqual([]);
}

for (const [key, name, orient] of PROFILES) {
  test.describe(`${key} ${orient}`, () => {
    test.use(phone(name, orient));

    test(`M49: a town by touch alone on a phone (${key}, ${orient})`, async ({ page }) => {
      test.setTimeout(900_000);
      const errs = watchErrors(page);
      // The first-launch check runs (it knows a phone without timing anything).
      await settings(page, {
        graphicsChecked: false,
        reportsNotice: true,
        tutorialSeen: ['firstFire', 'firstPowerCut', 'firstJam'],
      });
      await page.goto('./');
      await page.waitForFunction(
        () => window.__game?.ready && window.__game.getShell().mode === 'menu',
        null,
        { timeout: 120_000 },
      );
      // A phone opens on the phone layout, on the Phone preset at 30 frames a second.
      await expect(page.locator('#ui[data-phone]')).toHaveCount(1);
      await expect
        .poll(() => page.evaluate(() => window.__game!.getShell().settings))
        .toMatchObject({ quality: 'phone', fpsCap: 30, shadows: false, autoGraphics: 'phone' });
      await shot(page, `m49-phone-${key}-${orient}-menu`);
      await clickMain(page, 'main-new', { tap: true });
      await page.getByTestId('preset-river').tap();
      // The seed is typed on the phone's keyboard, so the run is the same every time.
      await page.getByTestId('new-seed').fill('phone');
      if (await page.getByTestId('new-tutorial').isChecked()) await page.getByTestId('new-tutorial').tap();
      await page.getByTestId('new-start').tap();
      await page.waitForFunction(
        () => window.__game?.ready && window.__game.getShell().mode === 'play',
        null,
        { timeout: 120_000 },
      );
      await page.evaluate(() => window.__game!.setSpeed(0));
      const f = await fingers(page);
      await buildTown(page, f, orient, `${key}-${orient}`);

      // Saved from the menu and loaded back.
      const before = await state(page);
      await page.getByTestId('menu-button').tap();
      await page.getByTestId('pause-save').tap();
      await page.getByTestId('save-new').tap();
      await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
      await expect(page.getByTestId('pause-load')).toBeVisible();
      await page.getByTestId('pause-load').tap();
      await expect(page.getByTestId('slot-list')).toBeVisible();
      // (The page opens again on it: the game still here is ready and playing too, so it is marked as the old one.)
      await page.evaluate(() => ((window as unknown as { old: boolean }).old = true));
      await page.getByTestId('slot-list').locator('[data-testid^="load-s"]').first().tap();
      await page.waitForFunction(
        () =>
          !(window as unknown as { old?: boolean }).old &&
          window.__game?.ready &&
          window.__game.getShell().mode === 'play',
        null,
        { timeout: 120_000 },
      );
      await expect.poll(async () => (await state(page)).segments, { timeout: 60_000 }).toBe(before.segments);
      expect((await state(page)).population).toBe(before.population);
      errs.check();
    });
  });
}

test.describe('two fingers', () => {
  test.use(phone('Pixel 7', 'portrait'));

  test('M49: one finger pans, a pinch zooms, a twist turns, two fingers sliding up tilt', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
    await page.goto('./?paused=1&seed=phone');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    const f = await fingers(page);
    const cam = () => page.evaluate(() => window.__game!.getCamera());
    await page.evaluate(() =>
      window.__game!.setCamera({ x: 600, z: 1000, distance: 600, yaw: 0.4, tilt: 0 }),
    );
    await frames(page, 3);
    const vw = page.viewportSize()!;
    const c = { x: vw.width / 2, y: vw.height * 0.45 };

    const a = await cam();
    await f.drag([c, { x: c.x + 120, y: c.y + 40 }], 8);
    await frames(page, 2);
    const b = await cam();
    expect(Math.hypot(b.x - a.x, b.z - a.z), 'one finger pans').toBeGreaterThan(20);
    expect(b.distance).toBeCloseTo(a.distance, 0);

    await f.two(
      { x: c.x - 40, y: c.y },
      { x: c.x + 40, y: c.y },
      { x: c.x - 130, y: c.y },
      { x: c.x + 130, y: c.y },
    );
    await frames(page, 2);
    const z = await cam();
    expect(z.distance, 'spreading two fingers zooms in').toBeLessThan(b.distance * 0.6);

    await f.two(
      { x: c.x - 90, y: c.y },
      { x: c.x + 90, y: c.y },
      { x: c.x - 64, y: c.y - 64 },
      { x: c.x + 64, y: c.y + 64 },
    );
    await frames(page, 2);
    const t = await cam();
    expect(Math.abs(t.yaw - z.yaw), 'a twist turns the view').toBeGreaterThan(0.4);

    await f.two(
      { x: c.x - 60, y: c.y + 60 },
      { x: c.x + 60, y: c.y + 60 },
      { x: c.x - 60, y: c.y - 60 },
      { x: c.x + 60, y: c.y - 60 },
    );
    await frames(page, 2);
    const u = await cam();
    expect(u.tilt, 'two fingers sliding up tilt towards the horizon').toBeLessThan(t.tilt - 0.2);
    expect(u.distance, 'and do not zoom').toBeCloseTo(t.distance, -1);
  });
});

test.describe('a scenario sideways', () => {
  test.use(phone('iPhone 13', 'landscape'));

  test('a scenario city: the top bar fits a phone held sideways, its menu button on the screen', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
    await page.goto('./?scenario=holdline');
    await page.waitForFunction(
      () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
      null,
      { timeout: 180_000 },
    );
    await page.getByTestId('scenario-begin').tap();
    await page.evaluate(() => window.__game!.setSpeed(0));
    await frames(page, 3);
    // The goals as a label over the count, not a name and a line cut to "Goal…".
    const goals = page.getByTestId('open-goals');
    await expect(goals.locator('.goals-count')).toBeVisible();
    await expect(goals.locator('.goals-count')).toHaveText(/^\d+\/\d+$/);
    await expect(goals.locator('.goals-text')).toBeHidden();
    await expect
      .poll(() => phoneProblems(page, '[data-testid="topbar"]'), { message: 'the top bar' })
      .toEqual([]);
    const fits = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>('[data-testid="topbar"]')!;
      const menu = document.querySelector<HTMLElement>('[data-testid="menu-button"]')!;
      const g = document.querySelector<HTMLElement>('[data-testid="open-goals"] .goals-count')!;
      return {
        spills: bar.scrollWidth - bar.clientWidth,
        menuRight: menu.getBoundingClientRect().right,
        width: innerWidth,
        cut: g.scrollWidth - g.clientWidth,
      };
    });
    expect(fits.spills, 'nothing spills out of the bar').toBeLessThanOrEqual(1);
    expect(fits.menuRight, 'the menu button').toBeLessThanOrEqual(fits.width);
    expect(fits.cut, 'the count is whole').toBeLessThanOrEqual(1);
    // And the goals still open from it.
    await goals.tap();
    await expect(page.getByTestId('goals-panel')).toBeVisible();
    await page.screenshot({ path: 'test-results/m49-phone-scenario-landscape.png', scale: 'css' });
    errs.check();
  });
});

test.describe('the tutorial card sideways', () => {
  test.use(phone('Pixel 7', 'landscape'));

  test('tapped open to read again, the card folds at the next tool or sheet and leaves the map', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
    await page.goto('./?new=1&name=Foldton&tutorial=1&seed=m49fold');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    const card = page.getByTestId('tutorial');
    const folded = () => expect(card).toHaveAttribute('data-folded', '');
    const open = () => expect(page.getByTestId('tutorial-skip-step')).toBeVisible();
    // The next card comes by itself: for a moment a finger on its way to the map goes through it.
    await page.getByTestId('tutorial-next').tap();
    const arrival = await page.evaluate(async () => {
      const el = () => document.querySelector<HTMLElement>('[data-testid=tutorial]');
      const until = async (ok: () => boolean) => {
        const end = performance.now() + 10_000;
        while (!ok() && performance.now() < end) await new Promise((r) => requestAnimationFrame(r));
        return ok();
      };
      const lets = () => getComputedStyle(el()!).pointerEvents;
      const came = await until(() => el()?.dataset.step === 'road');
      const first = lets();
      const t0 = performance.now();
      return { came, first, takes: await until(() => lets() === 'auto'), after: performance.now() - t0 };
    });
    expect(arrival).toMatchObject({ came: true, first: 'none', takes: true });
    expect(arrival.after, 'ms until the card takes a press').toBeLessThan(5_000);
    await open();
    // A long press begun on the map as a card comes, let go once it is there: the click is not the card's.
    await page.getByTestId('tutorial-skip-step').tap();
    const skip = await page.evaluate(async () => {
      const at = () => document.querySelector('[data-testid=tutorial-skip-step]')?.getBoundingClientRect();
      while (document.querySelector<HTMLElement>('[data-testid=tutorial]')?.dataset.step !== 'homes')
        await new Promise((r) => requestAnimationFrame(r));
      const w = window as unknown as { __down?: string };
      window.addEventListener('pointerdown', (e) => (w.__down = (e.target as Element).tagName), true);
      const r = at()!;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    const hand = await fingers(page);
    await hand.hold(skip, 1_200);
    // (A skipped step shows a moment later.)
    await page.waitForTimeout(800);
    // (A page too slow to be pressed in that moment gives the press to the card, which is then its own.)
    const onMap = await page.evaluate(() => (window as unknown as { __down?: string }).__down === 'CANVAS');
    if (onMap) await expect(card).toHaveAttribute('data-step', 'homes');
    test.info().annotations.push({ type: 'press as the card came', description: onMap ? 'map' : 'card' });
    // Folded by a tool before there was time to read it, it comes back when the tool is put away.
    await page.getByTestId('tool-road').tap();
    await folded();
    await page.getByTestId('tool-select').tap();
    await open();
    // Read, then folded by the tool; tapped open with it in hand it stays, to be read again.
    await page.waitForTimeout(3_200);
    await page.getByTestId('tool-road').tap();
    await folded();
    await page.getByTestId('tool-select').tap();
    await frames(page, 20);
    await folded();
    await page.getByTestId('tool-road').tap();
    await card.tap();
    await open();
    await frames(page, 20);
    await open();
    // Another tool folds it again, and so does the same one picked up afresh, and a sheet.
    await page.getByTestId('tool-zone').tap();
    await folded();
    await page.getByTestId('tool-select').tap();
    await card.tap();
    await open();
    await page.getByTestId('tool-zone').tap();
    await folded();
    // What it leaves is map: most of the screen between the bars takes a finger.
    const free = await page.evaluate(() => {
      let map = 0;
      let all = 0;
      for (let x = 140; x < innerWidth - 10; x += 20)
        for (let y = 80; y < innerHeight - 80; y += 20) {
          all++;
          if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') map++;
        }
      return map / all;
    });
    expect(free, 'the share of the screen left to draw on').toBeGreaterThan(0.75);
    // Opened with the zone tool in hand: an option of the tool's folds it, and so does a press on the
    // map, but not straight away (there is time to read it).
    await card.tap();
    await open();
    await choose(page, 'zone-C', 'tap');
    await folded();
    await card.tap();
    await open();
    const f = await fingers(page);
    await f.tap({ x: 700, y: 200 });
    await frames(page, 20);
    await open();
    await page.waitForTimeout(3_000);
    await f.tap({ x: 700, y: 200 });
    await folded();
    await card.tap();
    await open();
    await page.getByTestId('tool-build').tap();
    await expect(page.getByTestId('build-sheet')).toBeVisible();
    await folded();
    // The card stands clear of the sheets: every button in sight takes a finger (folded to a line it lay
    // over Power, Water, Garbage and Fire), and the card is still on the screen.
    const covered = (scope: string) =>
      page.evaluate((scope) => {
        const sheet = document.querySelector(scope)!.getBoundingClientRect();
        return [...document.querySelectorAll<HTMLElement>(`${scope} button`)]
          .filter((b) => {
            const r = b.getBoundingClientRect();
            const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
            if (y < sheet.top || y > Math.min(sheet.bottom, innerHeight)) return false; // scrolled away
            const hit = document.elementFromPoint(x, y);
            return !hit || !b.contains(hit);
          })
          .map((b) => b.dataset.testid);
      }, scope);
    for (const [button, sheet] of [
      ['tool-build', '[data-testid=build-sheet]'],
      ['tool-more', '[data-testid=more-sheet]'],
      ['tool-maps', '[data-testid=maps-menu]'],
    ] as const) {
      if (!(await page.locator(sheet).isVisible())) await page.getByTestId(button).tap();
      await expect(page.locator(sheet)).toBeVisible();
      await frames(page, 10);
      expect(await covered(sheet), `under something in ${button}`).toEqual([]);
      const r = (await card.boundingBox())!;
      expect(r.x + r.width, 'the card on the screen').toBeLessThanOrEqual(page.viewportSize()!.width);
      await pressAgain(page, button, 'tap');
      await expect(page.locator(sheet)).toHaveCount(0);
    }
    errs.check();
  });
});

test.describe('an alert and the top bar', () => {
  test.use(phone('iPhone 13', 'portrait'));

  test('an alert goes behind the More menu and the weather: every button of them takes a tap', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
    await page.goto('./?paused=1&seed=phone');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    await buildTownViaApi(page);
    await page.evaluate(() => window.__game!.advance(3 * 1440));
    // What takes a tap on each button while a fire's alert is on the screen: read as soon as the alert is
    // up, as it only stays a few seconds. Older notices go first, or it would stand below them; and the
    // same kind of alert shows once in 20 s, so fires are lit until one does.
    const under = async (scope: string) => {
      await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 60_000 });
      return page.evaluate(async (scope) => {
        const g = window.__game!;
        const toast = () => document.querySelector('[data-testid="toast"].clickable');
        for (const b of g.getBuildings().filter((b) => b.state === 1)) {
          if (toast()) break;
          await g.dispatch({ type: 'cheat', cheat: 'ignite', id: b.id });
          await g.advance(1);
          await new Promise((r) => setTimeout(r, 500));
        }
        const alert = toast()?.getBoundingClientRect();
        const box = document.querySelector(scope)?.getBoundingClientRect();
        const meets =
          !!alert &&
          !!box &&
          alert.left < box.right &&
          alert.right > box.left &&
          alert.top < box.bottom &&
          alert.bottom > box.top;
        const covered: string[] = [];
        for (const b of document.querySelectorAll<HTMLElement>(`${scope} button`)) {
          const r = b.getBoundingClientRect();
          if (!r.width) continue;
          // Its middle and towards each corner: a short alert covers only part of a button.
          const hits = [
            [0.5, 0.5],
            [0.2, 0.2],
            [0.8, 0.2],
            [0.2, 0.8],
            [0.8, 0.8],
          ].map(([u, v]) => document.elementFromPoint(r.left + r.width * u!, r.top + r.height * v!));
          const over = hits.find((h) => !h || !b.contains(h));
          if (over !== undefined)
            covered.push(`${b.dataset.testid ?? b.getAttribute('aria-label')} by ${over?.className}`);
        }
        return { meets, covered };
      }, scope);
    };
    const clear = { meets: true, covered: [] };
    await page.getByTestId('open-more').tap();
    expect(await under('.topbar-panels.open'), 'the More menu, an alert behind it').toEqual(clear);
    await pressAgain(page, 'open-more', 'tap');
    await page.getByTestId('weather').tap();
    await expect(page.getByTestId('weather-panel')).toBeVisible();
    expect(await under('.weather-pop'), 'the weather, an alert behind it').toEqual(clear);
    errs.check();
  });
});
