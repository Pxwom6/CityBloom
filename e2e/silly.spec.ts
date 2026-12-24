import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, openGame, serveTownViaApi, watchErrors } from './helpers';
import { answerTap, fingers, holdForSpot, onMap, phoneInHand, phoneProblems } from './phone';
import { findSpot, frames, screen, settings, state } from './ui';

/**
 * The flying saucer and the giant duck (docs/plans/silly-disasters.md), set loose from the disasters tool, by mouse
 * and by touch, seen with "Watch it", dealt with from their card, and played to the end with the clock pushed on.
 */
const silly = (page: Page) => page.evaluate(() => window.__game!.getSilly());
const money = async (page: Page) => (await state(page)).treasury;

/** A served town by the river, with a park, and no disaster of its own to come. */
async function town(page: Page): Promise<number> {
  await openGame(page);
  await buildTownViaApi(page);
  await serveTownViaApi(page);
  await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'setDisasters', on: false });
    const s = await g.getState();
    await g.placeCivic('park_small', { x: 250, z: s.highwayZ - 60 });
    await g.advance(1440 * 2);
  });
  // (The first paper would slide in under a finger.)
  await page
    .getByTestId('paper-notice-close')
    .click({ timeout: 8_000 })
    .catch(() => undefined);
  return (await state(page)).highwayZ;
}

/** The camera flown there and at rest. */
async function look(page: Page, x: number, z: number, distance = 420, tilt = 0.25): Promise<void> {
  await page.evaluate(
    ([x, z, distance, tilt]) =>
      window.__game!.setCamera({ x: x!, z: z!, distance: distance!, yaw: 0, tilt: tilt! }),
    [x, z, distance, tilt],
  );
  let p = await screen(page, x, z);
  await expect
    .poll(async () => {
      const was = p;
      await frames(page, 1);
      p = await screen(page, x, z);
      return Math.hypot(p.x - was.x, p.y - was.y);
    })
    .toBeLessThan(0.01);
}

/** Push the clock on, a little at a time, until the visit is doing `act` (or, with null, has been and gone). */
async function until(page: Page, act: string | null): Promise<void> {
  await expect
    .poll(
      async () => {
        const s = await silly(page);
        const now = s.visit?.act ?? (s.silly?.coming ? 'coming' : null);
        if (now === act) return true;
        await page.evaluate((by) => window.__game!.advance(by), now === 'coming' ? 20 : 6);
        return false;
      },
      { timeout: 150_000, intervals: [0] },
    )
    .toBe(true);
}

/** With "Watch it" on: the camera has flown to the one that is here, and it is in the picture. */
async function nearIt(page: Page): Promise<void> {
  let was = NaN;
  await expect
    .poll(async () => {
      await frames(page, 2);
      const v = (await silly(page)).visit;
      if (!v) return 'gone';
      const { distance } = await page.evaluate(() => window.__game!.getCamera());
      const p = await screen(page, v.x, v.z);
      const { width, height } = page.viewportSize()!;
      const still = Math.abs(p.y - was) < 1;
      was = p.y;
      if (distance > 700) return `far off: ${distance} m`;
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) return `out of the picture: ${p.x}, ${p.y}`;
      return still ? 'near' : 'flying';
    })
    .toBe('near');
}

test.describe('with a mouse', () => {
  test('a flying saucer: seen, watched, sent off in the dark, and it leaves a circle in a field', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    const cz = await town(page);
    await look(page, 250, cz - 40);
    await page.getByTestId('tool-disasters').click();
    await page.getByTestId('disaster-ufo').click();
    const p = await screen(page, 250, cz - 40);
    await page.mouse.move(p.x, p.y, { steps: 3 });
    await expect(page.getByTestId('tool-hint')).toContainText('Flying saucer');
    await page.mouse.click(p.x, p.y);
    const card = page.getByTestId('silly-card');
    await expect(card).toHaveAttribute('data-kind', 'ufo');
    await expect(page.getByTestId('silly-lights')).toHaveText('Lights out');
    await expect(page.getByTestId('silly-bread')).toHaveCount(0);

    await until(page, 'look');
    await expect(page.getByTestId('silly-watch')).toHaveText('Watch it');
    await page.getByTestId('silly-watch').click();
    await expect(page.getByTestId('silly-watch')).toHaveText('Stop watching');
    await nearIt(page);
    expect((await silly(page)).drawn.saucer).toBe(1);

    await until(page, 'beam');
    await page.evaluate(() => window.__game!.advance(8));
    await expect.poll(async () => (await silly(page)).drawn.beam).toBeGreaterThan(0.5);
    // The lights go out: whatever it holds it puts back, and it takes nothing more.
    await page.getByTestId('silly-lights').click();
    await expect(page.getByTestId('silly-lights')).toHaveText('Lights on again');
    await until(page, 'press');
    // Moving the map lets go of it.
    const mid = { x: 640, y: 420 };
    await page.mouse.move(mid.x, mid.y);
    await page.mouse.down();
    await page.mouse.move(mid.x + 90, mid.y + 10, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByTestId('silly-watch')).toHaveText('Watch it');
    await until(page, null);
    await expect(card).toHaveCount(0);
    const left = (await silly(page)).silly!;
    expect(left.dark).toBeUndefined();
    expect(left.marks.some((m) => m.k === 'circle')).toBe(true);
    await expect(page.getByTestId('toast').filter({ hasText: 'crop circle' })).toBeVisible();
    errs.check();
  });

  test('a giant duck: bread put out with a click, eaten, and a duck or an egg left', async ({ page }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    const cz = await town(page);
    await look(page, 250, cz - 40);
    await page.getByTestId('tool-disasters').click();
    await page.getByTestId('disaster-duck').click();
    const p = await screen(page, 250, cz - 40);
    await page.mouse.click(p.x, p.y);
    await expect(page.getByTestId('silly-card')).toHaveAttribute('data-kind', 'duck');
    await expect(page.getByTestId('silly-lights')).toHaveCount(0);
    const had = await money(page);
    await page.getByTestId('silly-bread').click();
    await expect(page.getByTestId('silly-bread')).toHaveText('Never mind');
    const spots: [number, number][] = [];
    for (const z of [-140, -170, -110, 60, 120])
      for (const x of [200, 300, 250, 340]) spots.push([x, cz + z]);
    const [x, z] = await findSpot(page, spots, 'the bread');
    await expect(page.getByTestId('tool-hint')).toContainText('Bread for the duck');
    const at = await screen(page, x, z);
    await page.mouse.click(at.x, at.y);
    await expect.poll(async () => (await silly(page)).silly?.bread?.length).toBe(1);
    expect(await money(page)).toBeLessThan(had);
    await expect(page.getByTestId('silly-bread')).toContainText('Put out bread');

    await until(page, 'walk');
    await page.getByTestId('silly-watch').click();
    await nearIt(page);
    expect((await silly(page)).drawn.duck).toBe(1);
    await until(page, 'eat');
    await until(page, null);
    const left = (await silly(page)).silly!;
    expect(left.bread).toBeUndefined();
    expect(left.marks.some((m) => m.k === 'duck' || m.k === 'egg')).toBe(true);
    expect(left.marks.some((m) => m.k === 'foot')).toBe(true);
    await expect(page.getByTestId('toast').filter({ hasText: 'giant duck' })).toBeVisible();
    errs.check();
  });
});

test.describe('by touch, on a phone held sideways', () => {
  test.use(phoneInHand('iPhone 13', 'landscape'));

  for (const kind of ['duck', 'ufo'] as const)
    test(`a ${kind}: set loose, watched, dealt with and seen off`, async ({ page }) => {
      test.setTimeout(400_000);
      const errs = watchErrors(page);
      // (As a phone draws it, which is quicker in software too.)
      await settings(page, { quality: 'phone', shadows: false });
      const cz = await town(page);
      const f = await fingers(page);
      await look(page, 250, cz - 40, 380, 0.35);
      await page.getByTestId('tool-more').tap();
      await page.getByTestId('tool-disasters').tap();
      await page.getByTestId(`disaster-${kind}`).tap();
      // (Drawn in software the button's own press comes a while after the finger has left it.)
      await expect.poll(() => page.evaluate(() => window.__game!.getTools().active)).toBe('disaster');
      // (On a page this slow a made-up tap can last past half a second, which is a long press: then it is tapped again.)
      const tapFor = (p: { x: number; y: number }, what: string) =>
        expect(async () => {
          await f.tap(p);
          await expect(page.getByTestId(what)).toBeVisible({ timeout: 4_000 });
        }).toPass({ timeout: 60_000 });
      await tapFor(await screen(page, 250, cz - 40), 'silly-card');
      await expect(page.getByTestId('silly-card')).toHaveAttribute('data-kind', kind);
      expect(await phoneProblems(page, '[data-testid="silly-card"]')).toEqual([]);
      if (kind === 'duck') {
        // A tap shows where the bread would stand and what it costs, and asks.
        await page.getByTestId('silly-bread').tap();
        await expect(page.getByTestId('silly-card')).toContainText('Tap where the bread should go');
        const spots: [number, number][] = [];
        for (const z of [-140, -170, -110, 60, 120])
          for (const x of [200, 300, 250, 340]) spots.push([x, cz + z]);
        const at = await holdForSpot(page, f, spots, 'the bread');
        await tapFor(at, 'tool-question');
        await answerTap(page, /cost \$/);
        await expect.poll(async () => (await silly(page)).silly?.bread?.length).toBe(1);
      } else {
        await page.getByTestId('silly-lights').tap();
        await expect(page.getByTestId('silly-lights')).toHaveText('Lights on again');
        await page.getByTestId('silly-lights').tap();
        await expect(page.getByTestId('silly-lights')).toHaveText('Lights out');
      }
      await until(page, kind === 'duck' ? 'walk' : 'look');
      await page.getByTestId('silly-watch').tap();
      await expect(page.getByTestId('silly-watch')).toHaveText('Stop watching');
      await nearIt(page);
      // It stands clear of its own card.
      const v = (await silly(page)).visit!;
      const seen = await screen(page, v.x, v.z);
      const box = (await page.getByTestId('silly-card').boundingBox())!;
      expect(seen.y).toBeGreaterThan(box.y + box.height);
      // One finger along the map takes the camera back. (From where the map is bare: a sticker just won has its note up.)
      const { width, height } = page.viewportSize()!;
      const spots = [0.62, 0.7, 0.78, 0.86, 0.92].flatMap((y) =>
        [0.45, 0.3, 0.6, 0.75].map((x) => ({ x: width * x, y: height * y })),
      );
      let from: { x: number; y: number } | undefined;
      for (const p of spots) if (!from && (await onMap(page, p))) from = p;
      await f.drag([from!, { x: from!.x - 90, y: from!.y + 15 }]);
      await expect(page.getByTestId('silly-watch')).toHaveText('Watch it');
      await until(page, null);
      await expect(page.getByTestId('silly-card')).toHaveCount(0);
      const { marks } = (await silly(page)).silly!;
      expect(marks.some((m) => (kind === 'duck' ? ['duck', 'egg'] : ['circle']).includes(m.k))).toBe(true);
      errs.check();
    });
});
