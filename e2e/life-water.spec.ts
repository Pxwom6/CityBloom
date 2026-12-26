import { expect, test, type Page } from '@playwright/test';
import { keepNotices, openGame, watchErrors } from './helpers';
import {
  answerTap,
  fingers,
  holdForSpot,
  onMap,
  phone,
  phoneProblems,
  pickBuilding,
  type Orient,
} from './phone';
import { lifeReady } from '../src/data/cityLife';
import { choose, findSpot, frames, screen, settledHint, state } from './ui';

/**
 * Life on the water (City Life, feature 4), through the interface: two ferry piers placed from the toolbar
 * start a line, whose boats sail and whose first crossing is news; a beach is painted, undone, put back and
 * clicked on, and empties in the rain; and what won't do says why. Then the pier and the beach again on an
 * iPhone, upright and sideways, where each asks its price first.
 */
test.skip(!lifeReady('water'), 'the feature is off in this build');

const water = (page: Page) => page.evaluate(() => window.__game!.getWaterLife());

/** A street along a shore (the seed's coast), joined to the highway: its points, north to south. */
async function shoreStreet(page: Page): Promise<{ x: number; z: number }[]> {
  return page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    const z0 = (await g.getState()).highwayZ;
    const shore = (z: number) => {
      let x = 200;
      while (x < 2000 && g.heightAt(x, z) >= 0.6) x += 2;
      return x;
    };
    const road = (a: { x: number; z: number }, b: { x: number; z: number }) =>
      g.dispatch({ type: 'buildRoad', road: 'street', points: [a, b] });
    const pts = [-240, -180, -120, -60, 0, 60, 120, 180].map((dz) => ({
      x: shore(z0 + dz) - (dz > 0 && dz < 180 ? 58 : 27),
      z: z0 + dz,
    }));
    await road({ x: 24, z: z0 }, pts[4]!);
    for (let i = 0; i + 1 < pts.length; i++) await road(pts[i]!, pts[i + 1]!);
    return pts;
  });
}

/** The camera over a spot of shore, looking out to sea, with the spot in the upper half of the screen. */
const look = (page: Page, x: number, z: number, distance = 330) =>
  page.evaluate(
    ([x, z, distance]) =>
      window.__game!.setCamera({ x: x!, z: z!, distance: distance!, yaw: -1.57, tilt: 0.9 }),
    [x + 20, z, distance],
  );

test('life on the water: two piers and a ferry, a beach, and what won’t do says why', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await keepNotices(page);
  await openGame(page, '&seed=s1&preset=coast');
  const pts = await shoreStreet(page);

  // A pier: refused away from the water in plain words, and told what it needs on the first of its water.
  const dry = { x: pts[4]!.x - 200, z: pts[4]!.z };
  await look(page, dry.x, dry.z);
  await page.getByTestId('tool-transit').click();
  await choose(page, 'place-ferrypier');
  const inland = await screen(page, dry.x, dry.z + 20);
  await page.mouse.move(inland.x, inland.y, { steps: 3 });
  expect((await settledHint(page)).text).toMatch(/Too far from the water/);
  // On a street along the shore it goes to the water's side, whichever side is pointed at, as a pump does.
  await look(page, pts[1]!.x, pts[1]!.z);
  const landward = await screen(page, pts[1]!.x - 24, pts[1]!.z);
  await page.mouse.move(landward.x, landward.y, { steps: 3 });
  expect((await settledHint(page)).text).toMatch(/the first on this water/);
  const piers = () =>
    page.evaluate(() => window.__game!.getCivics().filter((c) => c.def === 'ferrypier').length);
  const place = async (near: { x: number; z: number }, says: RegExp) => {
    const spots = [0, -14, 14, -28, 28].map((d) => [near.x + 20, near.z + d] as [number, number]);
    const at = await findSpot(page, spots, 'a pier');
    expect((await settledHint(page)).text).toMatch(says);
    const p = await screen(page, ...at);
    const had = await piers();
    await page.mouse.click(p.x, p.y);
    await expect.poll(piers).toBe(had + 1);
  };
  await place(pts[1]!, /the first on this water/);
  expect((await water(page)).report).toMatchObject({ piers: 1, lines: 0 });
  await look(page, pts[7]!.x, pts[7]!.z);
  await place(pts[7]!, /on the same water as another pier/);
  await page.keyboard.press('Escape');

  // They make a line, its boats keep to the sea, and the first is news.
  await expect.poll(async () => (await water(page)).report.lines).toBe(1);
  await expect.poll(async () => (await water(page)).ferries.length).toBeGreaterThan(0);
  await page.evaluate(() => window.__game!.advance(70));
  await expect(page.getByTestId('toast').filter({ hasText: 'The first ferry has sailed' })).toBeVisible();
  for (let k = 0; k < 12; k++) {
    await page.evaluate(() => window.__game!.advance(17));
    await frames(page, 1);
    const sunk = await page.evaluate(async () => {
      const g = window.__game!;
      return (await g.getWaterLife()).ferries.map((f) => g.heightAt(f.x, f.z)).filter((h) => h > -1);
    });
    expect(sunk).toEqual([]);
  }
  // The pier's card says so.
  await look(page, pts[7]!.x, pts[7]!.z, 260);
  const pier = await page.evaluate(() =>
    window
      .__game!.getCivics()
      .filter((c) => c.def === 'ferrypier')
      .at(-1)!,
  );
  await frames(page, 2);
  const on = await screen(page, pier.x, pier.z);
  await page.mouse.click(on.x, on.y);
  await expect(page.getByTestId('depot-stops')).toHaveText('2');
  await expect(page.getByTestId('depot-vehicles')).toContainText('every');
  await page.keyboard.press('Escape');

  // A beach: painted in one drag, paid for, undone and put back.
  const sand = { x: pts[5]!.x + 48, z: (pts[5]!.z + pts[6]!.z) / 2 };
  await look(page, sand.x - 90, sand.z, 300);
  await page.getByTestId('tool-parks').click();
  await page.getByTestId('tool-beach').click();
  await expect(page.getByTestId('beach-options')).toBeVisible();
  const away = await screen(page, sand.x - 90, sand.z);
  await page.mouse.move(away.x, away.y, { steps: 3 });
  await expect(page.getByTestId('tool-hint')).toHaveText(/Too far from the water for a beach/);
  await look(page, sand.x, sand.z, 300);
  await frames(page, 2);
  const a = await screen(page, sand.x, sand.z - 60);
  const b = await screen(page, sand.x, sand.z + 60);
  await page.mouse.move(a.x, a.y, { steps: 3 });
  await expect(page.getByTestId('tool-hint')).toHaveText(/Beach here: \$/);
  const before = (await state(page)).treasury;
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => (await water(page)).beach).toBeGreaterThan(3);
  const cells = (await water(page)).beach;
  await expect.poll(async () => (await state(page)).treasury).toBe(before - cells * 60);
  await expect(page.getByTestId('toast').filter({ hasText: 'Beach laid' })).toBeVisible();
  await page.getByTestId('tool-undo').click();
  await expect.poll(async () => (await water(page)).beach).toBe(0);
  await page.getByTestId('tool-redo').click();
  await expect.poll(async () => (await water(page)).beach).toBe(cells);
  await page.getByTestId('beach-done').click();
  await expect(page.getByTestId('beach-options')).toHaveCount(0);
  await page.getByTestId('tool-select').click();

  // July at one o'clock: the sand fills, and its card says how full. Then it rains.
  await page.evaluate(async () => {
    const g = window.__game!;
    const now = (await g.getState()).tick;
    // (Founded in March at 7:00; a month is a day.)
    await g.advance(4 * 1440 + 6 * 60 - now);
    await g.dispatch({ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 30 });
    await g.advance(61);
  });
  await expect.poll(async () => (await water(page)).report.crowd).toBeGreaterThan(0.9);
  await expect.poll(async () => (await water(page)).drawn.bathers).toBeGreaterThan(5);
  const middle = (await water(page)).sand!;
  const s = await screen(page, middle.x, middle.z);
  await page.mouse.click(s.x, s.y);
  await expect(page.getByTestId('beach-crowd')).toContainText(/busy|Packed/i);
  await expect(page.getByTestId('beach-sand')).toContainText(`${cells * 16} m`);
  await page.evaluate(() =>
    window.__game!.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 1, hours: 12 }),
  );
  await expect(page.getByTestId('beach-crowd')).toContainText('Empty');
  // (They leave as frames are drawn, and a software-drawn page may manage two a second.)
  await expect.poll(async () => (await water(page)).drawn.bathers, { timeout: 120_000 }).toBe(0);
  errs.check();
});

for (const [orient, distance] of [
  ['portrait', 330],
  ['landscape', 260],
] as [Orient, number][]) {
  test.describe(`iPhone 13 ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('a pier and a beach by touch, each asking its price first', async ({ page }) => {
      test.setTimeout(240_000);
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
      await openGame(page, '&seed=s1&preset=coast');
      const pts = await shoreStreet(page);
      const f = await fingers(page);

      await look(page, pts[1]!.x + 20, pts[1]!.z, distance);
      await pickBuilding(page, 'transit', 'ferrypier');
      const spots = [0, -14, 14, -28, 28, 42].map((d) => [pts[1]!.x + 20, pts[1]!.z + d] as [number, number]);
      const p = await holdForSpot(page, f, spots, 'a pier');
      // The one picked stands clear of the row's faded end, and a yes that only builds isn't red.
      const box = (await page.getByTestId('place-ferrypier').boundingBox())!;
      const row = (await page.getByTestId('place-options').boundingBox())!;
      expect(box.x + box.width).toBeLessThan(row.x + row.width - 30);
      // (On a page slow enough a tap lasts as long as a press, which shows the pier and asks nothing: tap again.)
      await expect(async () => {
        await f.tap(p);
        await expect(page.getByTestId('tool-question-yes')).toHaveClass(/active/, { timeout: 5_000 });
      }).toPass({ timeout: 60_000 });
      await answerTap(page, 'Ferry pier');
      await expect.poll(async () => (await water(page)).report.piers).toBe(1);
      await page.getByTestId('tool-select').tap();

      // The beach: a stroke is drawn, priced and asked about; no spends nothing.
      const sand = { x: pts[5]!.x + 48, z: (pts[5]!.z + pts[6]!.z) / 2 };
      await look(page, sand.x + 20, sand.z, distance);
      await page.getByTestId('tool-build').tap();
      await page.getByTestId('tool-parks').tap();
      await page.getByTestId('tool-beach').tap();
      await expect(page.getByTestId('beach-options')).toBeVisible();
      expect(await phoneProblems(page, '[data-testid=beach-options]')).toEqual([]);
      await frames(page, 2);
      const stroke = [await screen(page, sand.x, sand.z - 40), await screen(page, sand.x, sand.z + 40)];
      for (const q of stroke) expect(await onMap(page, q)).toBe(true);
      const before = (await state(page)).treasury;
      await f.drag(stroke, 10);
      await answerTap(page, 'Lay ', false);
      expect((await water(page)).beach).toBe(0);
      expect((await state(page)).treasury).toBe(before);
      await f.drag(stroke, 10);
      await answerTap(page, 'Lay ');
      await expect.poll(async () => (await water(page)).beach).toBeGreaterThan(2);
      const cells = (await water(page)).beach;
      expect((await state(page)).treasury).toBe(before - cells * 60);

      // And its card, for a finger.
      // Taking it up again is a loss: that yes is red.
      await page.getByTestId('beach-take').tap();
      await f.drag(stroke, 10);
      await expect(page.getByTestId('tool-question-yes')).toHaveClass(/danger/);
      await answerTap(page, 'Take up ', false);
      await page.getByTestId('tool-select').tap();
      await frames(page, 2);
      const mid = (await water(page)).sand!;
      await f.tap(await screen(page, mid.x, mid.z));
      await expect(page.getByTestId('beach-sand')).toBeVisible();
      expect(await phoneProblems(page, '[data-testid=inspector]')).toEqual([]);
    });
  });
}
