import { expect, test, type Page } from '@playwright/test';
import { loadRecipes } from '../scripts/kit/recipes';
import { makeDesign } from '../src/models/kit/design';
import { targetOf } from '../src/models/spec';
import { openGame, settled, watchErrors } from './helpers';
import { frames } from './ui';

/**
 * What turns on the buildings (src/render/turning.ts): a pinwheel goes round while the city runs and stands still while
 * it is paused, and for a player who asked for less movement; the shader's sum is the game's own; and the device makes
 * the same turns from a recipe as the build does.
 */

/** Wheels of every kind side by side on open ground, and the camera at the pinwheel's rotor. */
async function wheels(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const g = window.__game!;
    // (Late morning, when the light hardly changes from one moment to the next.)
    await g.advance(270);
    const defs = ['wind', 'wheel', 'riverpump', 'clocktower', 'oremine', 'oilwell', 'treatment'];
    const [wind] = g.showCivics(
      defs.map((def) => ({ def })),
      { x: 300, z: 300 },
      420,
    );
    g.setWeatherLook({ season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0, winter: 0 });
    g.setCamera({ x: wind!.x, z: wind!.z, distance: 130, yaw: 0.2, tilt: 0 });
    await g.waitFrames(8);
  });
}

/** How many of the picture's points change between now and a second or so on, near the pinwheel's rotor. */
async function stirred(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const g = window.__game!;
    const canvas = document.querySelector('canvas')!;
    const [w, h] = [canvas.width, canvas.height];
    const a = g.framePixels().slice();
    const from = performance.now();
    while (performance.now() - from < 1200) await g.waitFrames(1);
    const b = g.framePixels();
    let n = 0;
    // (The middle of the upper half: the sky side of the picture, where the rotor is.)
    for (let y = Math.floor(h * 0.5); y < h; y++)
      for (let x = Math.floor(w * 0.3); x < w * 0.7; x++) {
        const i = (y * w + x) * 4;
        if (Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k]! - b[i + k]!))) > 40) n++;
      }
    return n;
  });
}

test('a pinwheel goes round while the city runs, and only then', async ({ page }) => {
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  await page.setViewportSize({ width: 640, height: 480 });
  await openGame(page, '&seed=models&preset=lakes');
  await settled(page);
  await wheels(page);

  const there = await page.evaluate(() => window.__game!.getTurning());
  expect(there.rows).toBeGreaterThan(20);
  expect(there.meshes[0]).toBeGreaterThan(0);

  // Paused: not a point of it moves (once every building in the picture is there).
  await expect(async () => expect(await stirred(page)).toBeLessThan(5)).toPass({ timeout: 60_000 });
  const held = await page.evaluate(() => window.__game!.getTurning());
  expect(held.power).toBe(there.power);

  await page.evaluate(() => window.__game!.setSpeed(1));
  await frames(page, 2);
  const running = await stirred(page);
  console.log(`[turning] ${running} points stirred while running; ${JSON.stringify(there)}`);
  expect(running).toBeGreaterThan(150);

  // The clock tower tells the city's time.
  const time = await page.evaluate(async () => {
    const g = window.__game!;
    const { tick } = await g.getState();
    return [g.getTurning().hour, (((tick + 420) % 1440) / 60) % 24] as const;
  });
  expect(Math.abs(time[0] - time[1])).toBeLessThan(0.6);

  // Less movement asked for: the wheels stand, though the city goes on.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // (The sun is held: the shadows go on creeping, and the slower the machine the further between two pictures.)
  await page.evaluate(() => window.__game!.setHour(11.5));
  await frames(page, 2);
  const still = await page.evaluate(() => window.__game!.getTurning().wind);
  expect(await stirred(page)).toBeLessThan(running * 0.1);
  expect(await page.evaluate(() => window.__game!.getTurning().wind)).toBe(still);
  errs.check();
});

test('the shader turns a point as the game reckons it, and a device makes the turns the build made', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=models&preset=lakes');
  await settled(page);
  await wheels(page);
  for (const [speed, wait] of [
    [0, 0],
    [1, 900],
    [3, 2500],
  ] as const) {
    await page.evaluate((s) => window.__game!.setSpeed(s), speed);
    await page.waitForTimeout(wait);
    const probe = await page.evaluate(() => window.__game!.probeTurns());
    console.log(`[turning] shader against the sum: ${JSON.stringify(probe)}`);
    expect(probe.rows).toBeGreaterThan(20);
    // (Numbers of 32 bits, a few hundred metres from the middle of the map.)
    expect(probe.off).toBeLessThan(0.004 + probe.fair);
    expect(probe.way).toBeLessThan(0.0005);
  }
  for (const id of ['wind', 'wheel', 'clocktower', 'oremine']) {
    const [r] = await loadRecipes([id]);
    const t = targetOf(id)!;
    const m = makeDesign(r!, { kind: t.kind, def: t.def, design: t.design });
    const here = await page.evaluate((id) => window.__game!.designTurns(id), id);
    expect(here?.turns, id).toEqual(m.turns);
    expect(here?.tris).toBe([...m.triTurn!].reduce((h, v) => (h * 31 + v) % 1000003, 7));
  }
  errs.check();
});

test('nobody pays for the power: the pinwheel winds down, stands, and winds up again', async ({ page }) => {
  test.setTimeout(900_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=models&preset=lakes');
  await settled(page);
  await wheels(page);
  await page.evaluate(() => window.__game!.setSpeed(1));
  const turning = () => page.evaluate(() => window.__game!.getTurning());
  /** How fast a wheel goes over the next two seconds of the machines' clock (turns a minute). */
  const goes = (def: string) =>
    page.evaluate(async (def) => {
      const g = window.__game!;
      let [was, sum] = [g.turnOf(def)!, 0];
      const from = g.getTurning().power;
      while (g.getTurning().power < from + 0.03) {
        await g.waitFrames(1);
        const now = g.turnOf(def)!;
        sum += Math.atan2(Math.sin(now - was), Math.cos(now - was));
        was = now;
      }
      return Math.abs(sum) / (2 * Math.PI) / (g.getTurning().power - from);
    }, def);
  /** Waits until something begins to wind down or up, and holds the city there to look at it. */
  const caught = () =>
    page.evaluate(async () => {
      const g = window.__game!;
      while (g.getTurning().winding !== 1) await g.waitFrames(1);
      g.setSpeed(0);
      await g.waitFrames(1);
      const { off, fair } = g.probeTurns();
      const seen = { winding: g.getTurning().winding, off: off - fair };
      g.setSpeed(1);
      return seen;
    });
  // (Six seconds on the wheels' own clock, which goes on a tenth of a second a frame at the most.)
  const settledDown = () => expect.poll(async () => (await turning()).winding, { timeout: 240_000 }).toBe(0);
  const [wind, wheel] = [await goes('wind'), await goes('wheel')];
  expect(wind).toBeGreaterThan(1);
  expect(wheel).toBeGreaterThan(0.2);

  // As a player does it: the budget, its departments, and Power pulled down to nothing.
  await page.getByTestId('open-budget').click();
  await page.getByTestId('budget-tab-funding').click();
  const slider = page.getByTestId('funding-power');
  await slider.focus();
  await slider.press('Home');
  // While it slows the shader does the same sum as the game.
  const slowing = await caught();
  expect(slowing.winding).toBe(1);
  expect(slowing.off).toBeLessThan(0.004);
  await settledDown();
  expect(await goes('wind')).toBeLessThan(1e-6);
  // (The wheel is in the parks' pay, and turns on.)
  expect(await goes('wheel')).toBeGreaterThan(wheel * 0.8);

  await slider.press('End');
  expect((await caught()).off).toBeLessThan(0.004);
  await settledDown();
  expect(await goes('wind')).toBeGreaterThan(wind * 0.5);
  errs.check();
});

for (const calm of [false, true])
  test(`in the builder a windmill’s sails ${calm ? 'stand still for a player who asked for less movement' : 'go round'}`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await page.emulateMedia({ reducedMotion: calm ? 'reduce' : 'no-preference' });
    await openGame(page, '&seed=mbphone&preset=river');
    await settled(page);
    await page.getByTestId('tool-landmark').click();
    await page.getByTestId('place-build').click();
    await page.getByTestId('builder-start-windmill').click();
    await expect(page.getByTestId('builder-canvas')).toBeVisible();
    const pieces = await page.evaluate(() => window.__game!.getBuilder()!.recipe.pieces.map((u) => u.p));
    expect(pieces).toContain('mill_cap');
    const frames = () => page.evaluate(() => window.__game!.getBuilder()!.view!.frames);
    // (Once the view has glided to the building.)
    await page.waitForTimeout(3000);
    const was = await frames();
    const look = () => page.getByTestId('builder-canvas').screenshot({ animations: 'disabled' });
    const before = await look();
    await page.waitForTimeout(700);
    const after = await look();
    const drawn = (await frames()) - was;
    console.log(`[turning] in the builder, calm ${calm}: ${drawn} pictures`);
    if (calm) {
      expect(drawn).toBeLessThan(4);
      expect(after.equals(before)).toBe(true);
    } else {
      expect(drawn).toBeGreaterThan(5);
      expect(after.equals(before)).toBe(false);
    }
    errs.check();
  });
