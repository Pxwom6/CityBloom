import { expect, test, type Browser, type Page } from '@playwright/test';
import { lifeReady } from '../src/data/cityLife';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { ferryTown } from '../tests/ferryTown';
import {
  closeContextsAfterEach,
  keepNotices,
  newContext,
  openGame,
  settled as drawn,
  shot,
  watchErrors,
} from './helpers';
import { answerTap, fingers, holdForSpot, phone, phoneProblems, pickBuilding } from './phone';
import { choose, findSpot, frames, screen, settledHint, state } from './ui';

/**
 * An island only a ferry reaches (City Life, "A ferry joins"), through the interface: a town by the highway,
 * a pier on each shore, streets, homes, shops, power and water over the water by mouse, and people living there;
 * the pier's card, the road's and the advisors say how it stands; the line is broken and mended; saved, and
 * loaded. Then a pier by touch on an iPhone, and the same city in a room with two players.
 *
 * What to build where is worked out here first, by the same sim on the same map (`ferryTown`).
 */
closeContextsAfterEach();
test.skip(!lifeReady('water') || !lifeReady('lands'), 'City Life is off in this build');

const SEED = 'isle8';
const plan = (() => {
  let made: ReturnType<typeof ferryTown> | null = null;
  return () => {
    if (!made) {
      const sim = Sim.create({ seed: SEED, preset: 'islands', disasters: false });
      made = ferryTown(sim);
    }
    return made;
  };
})();

type Pt = { x: number; z: number };
type Road = Extract<Command, { type: 'buildRoad' }>;
type Zone = Extract<Command, { type: 'zone' }>;
type Place = Extract<Command, { type: 'placeBuilding' }>;

const api = (page: Page, cmds: Command[]) =>
  page.evaluate(async (cmds) => {
    for (const c of cmds) {
      const r = await window.__game!.dispatch(c as never);
      if (!r.ok) throw new Error(`${c.type}: ${r.reason}`);
    }
  }, cmds);

const boats = (page: Page) => page.evaluate(() => window.__game!.getRoadIslands());
const water = (page: Page) => page.evaluate(async () => (await window.__game!.getWaterLife()).report);

/** Residents on the island. */
const living = (page: Page): Promise<number> => {
  const [from, to] = plan().sites;
  return page.evaluate(
    ([x, z, hx, hz]) => window.__game!.residentsNearer(x!, z!, { x: hx!, z: hz! }),
    [to.mid.x, to.mid.z, from.mid.x, from.mid.z],
  );
};

/** The camera over some points, all of them clear of the bars. */
async function over(page: Page, pts: Pt[], distance = 380): Promise<void> {
  const x = pts.reduce((n, p) => n + p.x, 0) / pts.length;
  const z = pts.reduce((n, p) => n + p.z, 0) / pts.length;
  await page.evaluate(
    ([x, z, distance]) =>
      window.__game!.setCamera({ x: x!, z: z! + 30, distance: distance!, yaw: 0, tilt: 0.12 }),
    [x, z, distance],
  );
  await frames(page, 2);
}

/** Draw a street of the plan with two clicks; false where a snap to what stands there won't have it. */
async function drawRoad(page: Page, cmd: Road): Promise<boolean> {
  const [a, b] = [cmd.points[0]!, cmd.points[cmd.points.length - 1]!];
  await over(page, [a, b], 420);
  const [p, q] = [await screen(page, a.x, a.z), await screen(page, b.x, b.z)];
  const before = (await state(page)).segments;
  // (Alt: just where it is pointed, not the nearest corner.)
  await page.keyboard.down('Alt');
  await page.mouse.move(p.x, p.y, { steps: 3 });
  await page.mouse.click(p.x, p.y);
  await page.mouse.move(q.x, q.y, { steps: 4 });
  const ok = !/\bbad\b/.test((await settledHint(page)).tone);
  if (ok) {
    await page.mouse.click(q.x, q.y);
    await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(before);
  }
  await page.keyboard.up('Alt');
  await page.keyboard.press('Escape');
  return ok;
}

const count = (page: Page, def: string) =>
  page.evaluate((def) => window.__game!.getCivics().filter((c) => c.def === def).length, def);

const CATEGORY: Record<string, string> = {
  ferrypier: 'transit',
  wind: 'power',
  pump: 'water',
  septic: 'water',
  landfill: 'garbage',
  firestation: 'fire',
  clinic: 'health',
  police: 'police',
  primary: 'education',
};

/** A building's spot in the plan, and a step or two along its street either way. */
const along = (c: Place): [number, number][] =>
  [0, 6, -6, 12, -12, 18, -18, 30, -30, 45, -45, 60, -60, 80, -80].map((d) => [
    c.x + Math.cos(c.angle) * d,
    c.z + Math.sin(c.angle) * d,
  ]);

/** Place a building where the plan has it, or beside it, by the toolbar and the mouse. */
async function placeAt(page: Page, cmd: Place, says?: RegExp): Promise<void> {
  await page.getByTestId(`tool-${CATEGORY[cmd.def]}`).click();
  await page.getByTestId(`place-${cmd.def}`).click();
  await over(page, [cmd], 300);
  const [x, z] = await findSpot(page, along(cmd), cmd.def);
  if (says) expect((await settledHint(page)).text).toMatch(says);
  const had = await count(page, cmd.def);
  const p = await screen(page, x, z);
  await page.mouse.click(p.x, p.y);
  await expect.poll(() => count(page, cmd.def)).toBe(had + 1);
  await page.getByTestId('tool-select').click();
}

/** The town by the highway, as the plan has it, and the clock stood still. */
async function homeTown(page: Page): Promise<void> {
  await openGame(page, `&seed=${SEED}&preset=islands&name=Port Halcyon`);
  await page.evaluate(() => window.__game!.dispatch({ type: 'setDisasters', on: false }));
  await api(page, plan().laid.home);
}

test('an island by ferry alone, by mouse: homes grow over there, the line is cut and mended, and it keeps in a save', async ({
  page,
}) => {
  test.setTimeout(480_000);
  const errs = watchErrors(page);
  await keepNotices(page);
  await homeTown(page);
  const { laid, isle } = plan();
  const roads = laid.isle.filter((c): c is Road => c.type === 'buildRoad');
  const places = laid.isle.filter((c): c is Place => c.type === 'placeBuilding');
  const zones = laid.isle.filter((c): c is Zone => c.type === 'zone');
  const piers = places.filter((c) => c.def === 'ferrypier');
  expect(piers).toHaveLength(2);

  // The first shore's street and pier, then a street on the island: cut off, and the page says so.
  const far = (c: Road) => {
    const m = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.z - q.z);
    return m(c.points[0]!, plan().sites[1].mid) < m(c.points[0]!, plan().sites[0].mid);
  };
  let drawnBy = 0;
  const draw = async (list: Road[]) => {
    await page.getByTestId('tool-road').click();
    await choose(page, 'road-street');
    for (const r of list) {
      if (await drawRoad(page, r)) drawnBy++;
      else await api(page, [r]);
    }
    await page.getByTestId('tool-select').click();
  };
  const [shore, ...inland] = roads.filter(far);
  await draw(roads.filter((c) => !far(c)));
  await placeAt(page, piers[0]!, /the first on this water/);
  await draw([shore!]);
  expect((await boats(page)).islands).toHaveLength(1);
  await page.getByTestId('open-advisors').click();
  await expect(page.getByTestId('advisors')).toContainText(/join (?:it|them) by ferry: a pier here/);
  await page.keyboard.press('Escape');

  // A pier there too: it would join the road to the highway, and does.
  await placeAt(page, piers[1]!, /boats will join this road to the highway: homes can grow here/);
  await expect.poll(async () => (await boats(page)).islands).toEqual([]);
  expect((await boats(page)).boats).toMatchObject([{ sails: true, people: true, vans: true }]);
  expect((await water(page)).lines).toBe(1);
  await draw(inland);
  expect(drawnBy).toBeGreaterThan(roads.length * 0.6);

  // Homes and shops, and power, water, drains and the rest of its own.
  await page.getByTestId('tool-zone').click();
  for (const z of zones) {
    await choose(page, `zone-${z.zone}`);
    if (z.area.kind !== 'brush') throw new Error('a brush, in this plan');
    const [a, b] = z.area.points as [Pt, Pt];
    const wide = String(Math.floor(z.area.radius / 8) * 8);
    await page.getByTestId('zone-options').locator('input[type=range]').fill(wide);
    await over(page, [a, b], 620);
    const [p, q] = [await screen(page, a.x, a.z), await screen(page, b.x, b.z)];
    await page.mouse.move(p.x, p.y, { steps: 2 });
    await page.mouse.down();
    await page.mouse.move(q.x, q.y, { steps: 24 });
    await page.mouse.up();
  }
  await page.getByTestId('tool-select').click();
  for (const c of places.filter((c) => c.def !== 'ferrypier')) await placeAt(page, c);
  // (And one more turbine beside the second: a thousand people want it.)
  await placeAt(page, places.filter((c) => c.def === 'wind').at(-1)!);
  expect(isle.length).toBeGreaterThan(8);

  // Five months: people live there and go to work by boat.
  await page.evaluate(() =>
    window.__game!.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 200 }),
  );
  for (let m = 0; m < 5; m++) await page.evaluate(() => window.__game!.advance(1440));
  await page.evaluate(() => window.__game!.waitFrames(3));
  const grown = await living(page);
  console.log(`[isles] ${grown} living over the water, ${(await state(page)).population} in all`);
  expect(grown).toBeGreaterThan(1_000);
  const line = await page.evaluate(() => window.__game!.getTransit());
  expect(JSON.stringify(line)).toContain('ferry');

  // The pier's card: the only way over, who goes by it and what room there is.
  const stands = () => page.evaluate(() => window.__game!.getCivics().filter((c) => c.def === 'ferrypier'));
  const [near, there] = await stands();
  await over(page, [there!], 260);
  const at = await screen(page, there!.x, there!.z);
  await page.mouse.click(at.x, at.y);
  await expect(page.getByTestId('ferry-only')).toContainText('the only way over');
  await expect(page.getByTestId('depot-riders')).toContainText(/\d+ trips\/day, room for [\d,]+/);
  await expect(page.getByTestId('ferry-vans')).toContainText(/\d+ a day, room for \d+/);
  await shot(page, 'life-isle-pier');
  await page.keyboard.press('Escape');
  // A street's over there.
  const street = roads.filter(far).at(-1)!;
  const mid = {
    x: (street.points[0]!.x + street.points.at(-1)!.x) / 2,
    z: (street.points[0]!.z + street.points.at(-1)!.z) / 2,
  };
  const seg = await page.evaluate(([x, z]) => window.__game!.segmentAt(x!, z!)?.id ?? 0, [mid.x, mid.z]);
  expect((await boats(page)).over).toContain(seg);
  await page.evaluate(
    ([x, z]) => window.__game!.setCamera({ x: x!, z: z!, distance: 700, yaw: 0.5, tilt: 0.7 }),
    [plan().sites[1].landing.x, plan().sites[1].landing.z],
  );
  await shot(page, 'life-isle-town');

  // Saved and loaded: the same city, joined as it was.
  const hash = await page.evaluate(() => window.__game!.hash());
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
  await page.goto('./?load=quick&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  expect(await page.evaluate(() => window.__game!.hash())).toBe(hash);
  expect((await boats(page)).islands).toEqual([]);
  expect((await boats(page)).boats).toMatchObject([{ sails: true }]);

  // A storm: the boats lie in port, and the advisors say so.
  await page.evaluate(() =>
    window.__game!.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 1, hours: 4 }),
  );
  await page.getByTestId('open-advisors').click();
  await expect(page.getByTestId('advisors')).toContainText('Ferries are staying in port');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__game!.advance(300));
  expect(await living(page)).toBeGreaterThan(grown * 0.85);
  await page.evaluate(() =>
    window.__game!.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 200 }),
  );

  // The line is broken: the bulldozer warns, the advisors shout, and the island empties.
  await over(page, [near!], 260);
  await page.getByTestId('tool-bulldoze').click();
  const gone = await screen(page, near!.x, near!.z);
  await page.mouse.move(gone.x, gone.y, { steps: 3 });
  await expect(page.getByTestId('tool-hint')).toContainText('cuts off the place its boats go to');
  await page.mouse.click(gone.x, gone.y);
  await expect.poll(() => count(page, 'ferrypier')).toBe(1);
  await page.getByTestId('tool-select').click();
  await expect.poll(async () => (await boats(page)).islands.length).toBe(1);
  await page.getByTestId('open-advisors').click();
  await expect(page.getByTestId('advisors')).toContainText(/no boat calls at their pier/);
  await shot(page, 'life-isle-cut-off');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__game!.advance(40 * 60));
  const left = await living(page);
  expect(left).toBeLessThan(grown * 0.3);

  // And mended: they come back.
  await placeAt(page, piers[0]!, /boats will join the roads across the water to the highway/);
  await expect.poll(async () => (await boats(page)).islands).toEqual([]);
  for (let m = 0; m < 3; m++) await page.evaluate(() => window.__game!.advance(1440));
  expect(await living(page)).toBeGreaterThan(left + 100);
  errs.check();
});

test.describe('iPhone 13', () => {
  test.use({ ...phone('iPhone 13', 'portrait') });
  test('a pier by touch joins the island, and its card says what the boats carry', async ({ page }) => {
    test.setTimeout(300_000);
    await page.addInitScript(() => {
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(
        key,
        JSON.stringify({
          ...s,
          tips: false,
          graphicsChecked: true,
          reportsNotice: true,
          timelapse: false,
          quality: 'phone',
          shadows: false,
          drawDistance: 'near',
        }),
      );
    });
    await homeTown(page);
    const { laid } = plan();
    const piers = laid.isle.filter(
      (c): c is Place => c.type === 'placeBuilding' && (c as Place).def === 'ferrypier',
    );
    // (Everything as far as the street on the island's shore; then its pier by finger.)
    const at = laid.isle.indexOf(piers[1]!);
    await api(page, laid.isle.slice(0, at));
    expect((await boats(page)).islands).toHaveLength(1);
    const f = await fingers(page);
    const pier = piers[1]!;
    await page.evaluate(
      ([x, z]) => window.__game!.setCamera({ x: x!, z: z! + 20, distance: 300, yaw: 0, tilt: 0.3 }),
      [pier.x, pier.z],
    );
    await pickBuilding(page, 'transit', 'ferrypier');
    const p = await holdForSpot(page, f, along(pier), 'the pier');
    expect((await settledHint(page)).text).toMatch(/boats will join this road to the highway/);
    await f.tap(p);
    await answerTap(page);
    await expect.poll(async () => (await boats(page)).boats.length).toBe(1);
    await page.getByTestId('tool-select').tap();
    await api(page, laid.isle.slice(at + 1));
    await page.evaluate(() =>
      window.__game!.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 100 }),
    );
    for (let m = 0; m < 3; m++) await page.evaluate(() => window.__game!.advance(1440));
    expect(await living(page)).toBeGreaterThan(150);
    await frames(page, 2);
    const built = await page.evaluate(
      () => window.__game!.getCivics().filter((c) => c.def === 'ferrypier')[1]!,
    );
    // (A notice may be over it, and a tap on one about a fire flies there: looked at again before each tap.)
    await expect(async () => {
      await page.evaluate(
        ([x, z]) => window.__game!.setCamera({ x: x!, z: z! + 20, distance: 300, yaw: 0, tilt: 0.3 }),
        [pier.x, pier.z],
      );
      await frames(page, 2);
      await f.tap(await screen(page, built.x, built.z));
      await expect(page.getByTestId('ferry-only')).toBeVisible({ timeout: 2_500 });
    }).toPass({ timeout: 40_000 });
    await expect(page.getByTestId('ferry-vans')).toBeVisible();
    expect(await phoneProblems(page, '[data-testid=inspector]')).toEqual([]);
    await drawn(page);
    await page.screenshot({ path: 'docs/screenshots/life-isle-phone.png' });
  });
});

async function player(browser: Browser, name: string, color: number): Promise<{ page: Page; check(): void }> {
  const ctx = await newContext(browser, { viewport: { width: 1180, height: 720 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low' }));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  return { page, check: watchErrors(page).check };
}

const net = (page: Page) => page.evaluate(() => window.__game!.getNet());

test('in a room: a friend cuts the ferry and mends it, and the island is the same on both pages', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const a = await player(browser, 'Ada', 0);
  const ada = a.page;
  await homeTown(ada);
  const { laid } = plan();
  await api(ada, laid.isle);
  await ada.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 200 });
    await g.advance(2 * 1440);
  });
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const { invite } = (await net(ada))!;
  await ada.getByTestId('speed-0').click();

  const s = await player(browser, 'Sam', 1);
  const sam = s.page;
  await sam.goto(`./?join=${invite}`);
  await sam.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 120_000,
  });
  await expect.poll(async () => (await net(sam))?.state, { timeout: 90_000 }).toBe('playing');
  expect((await boats(sam)).boats).toMatchObject([{ sails: true }]);
  const people = await living(ada);
  expect(people).toBeGreaterThan(100);
  await expect.poll(() => living(sam)).toBe(people);

  const inStep = async (when: string) => {
    await ada.getByTestId('speed-0').click();
    await expect.poll(async () => (await net(ada))!.speed).toBe(0);
    await expect
      .poll(
        async () => {
          const [x, y] = [(await net(ada))!, (await net(sam))!];
          return x.tick === y.tick && x.tick === x.allowed && y.allowed === x.allowed;
        },
        { timeout: 60_000 },
      )
      .toBe(true);
    const [h, k] = await Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
    expect(k, when).toBe(h);
  };
  // Fast, for a while, with Sam cutting the line and mending it as it runs.
  const pier = laid.isle.find(
    (c): c is Place => c.type === 'placeBuilding' && (c as Place).def === 'ferrypier',
  )!;
  await ada.getByTestId('speed-3').click();
  await sam.waitForTimeout(6_000);
  const id = await sam.evaluate(
    ([x, z]) =>
      window.__game!.getCivics().find((c) => c.def === 'ferrypier' && Math.hypot(c.x - x!, c.z - z!) < 6)!.id,
    [pier.x, pier.z],
  );
  await api(sam, [{ type: 'bulldoze', target: { kind: 'civic', id } }]);
  for (const p of [ada, sam]) await expect.poll(async () => (await boats(p)).islands.length).toBe(1);
  await sam.waitForTimeout(6_000);
  await inStep('cut off');
  await api(sam, [pier]);
  for (const p of [ada, sam]) await expect.poll(async () => (await boats(p)).boats.length).toBe(1);
  await ada.getByTestId('speed-3').click();
  await sam.waitForTimeout(8_000);
  await inStep('mended');
  expect(await living(ada)).toBe(await living(sam));
  a.check();
  s.check();
});
