import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { blackShare, clickMain, watchErrors } from './helpers';
import { fingers, insets, phoneInHand, phoneProblems } from './phone';
import { frames, settings, untilHour } from './ui';

/**
 * Inside the buildings (docs/plans/inside.md): in by a door, about the room, a toy tapped, a word with somebody, and
 * out again; by touch on an iPhone held sideways, and by keys on a laptop. In Chromium and in WebKit alike:
 *   npm run build:e2e && npx playwright test inside && npx playwright test -c playwright.webkit.config.ts inside
 */
const TOWN = readFileSync(join(import.meta.dirname, '../Saves/legacy/v34-coast.citybloom'));

async function openTown(page: Page, tap: boolean): Promise<void> {
  await settings(page, { reportsNotice: true, shadows: false, drawDistance: 'near', installOffered: true });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: TOWN }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
}

/** (Null as well while the page is still being opened.) */
const room = (page: Page) => page.evaluate(() => window.__game?.getInside() ?? null);
/** The room is there, drawn, and its colours reached the screen. */
async function inside(page: Page): Promise<NonNullable<Awaited<ReturnType<typeof room>>>> {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect.poll(async () => (await room(page))?.view.frames ?? 0, { timeout: 60_000 }).toBeGreaterThan(4);
  expect(await blackShare(page, await page.screenshot())).toBeLessThan(0.01);
  return (await room(page))!;
}
const door = (page: Page, kind: string) =>
  page.evaluate(
    (kind) =>
      window
        .__game!.getBuildings()
        .filter((b) => b.def.startsWith(kind) && b.state === 1)
        .map((b) => b.id),
    kind,
  );
/** Look straight down on one of these buildings, where nothing of the interface lies over it, and tap it. */
async function tapBuilding(page: Page, ids: number[]): Promise<number> {
  for (const id of ids.slice(0, 12)) {
    const p = await page.evaluate(async (id) => {
      const g = window.__game!;
      const b = g.getBuildings().find((b) => b.id === id)!;
      g.setCamera({ x: b.x, z: b.z, distance: 130, yaw: 0, tilt: 0 });
      await g.waitFrames(3);
      const p = g.worldToScreen(b.x, b.z);
      const hit = g.pickAt(p.x, p.y);
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS' && hit?.id === id ? p : null;
    }, id);
    if (!p) continue;
    await page.touchscreen.tap(p.x, p.y);
    if (
      await page
        .getByTestId('inspector-inside')
        .waitFor({ timeout: 8_000 })
        .then(() => true)
        .catch(() => false)
    )
      return id;
  }
  throw new Error('no building could be tapped');
}
/** The files of the page that belong to rooms. */
const fetched = (page: Page) =>
  page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((n) => /(inside|rooms)-/.test(n)),
  );

test.describe('on an iPhone held sideways', () => {
  test.use({ ...phoneInHand('iPhone 13', 'landscape'), serviceWorkers: 'block' });

  test('in by the inspector’s button, a walk by thumb, a toy, a word, next door, and out', async ({
    page,
  }) => {
    test.setTimeout(600_000);
    const errs = watchErrors(page);
    await insets(page, { left: 47, right: 47, bottom: 21 });
    await openTown(page, true);
    await untilHour(page, 19);
    // Nothing of any room has been fetched so far.
    expect(await fetched(page)).toEqual([]);
    await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 30_000 });
    await tapBuilding(page, await door(page, 'R'));
    await frames(page, 2);
    await page.getByTestId('inspector-inside').tap();
    let r = await inside(page);
    expect(await fetched(page)).not.toEqual([]);
    expect(r.people.length + r.toys.length).toBeGreaterThan(3);
    expect(await phoneProblems(page, '[data-testid="inside"]')).toEqual([]);

    // The left thumb walks, wherever it comes down on its side: away from the door.
    const f = await fingers(page);
    const { width, height } = page.viewportSize()!;
    const thumb = { x: width * 0.2, y: height * 0.7 };
    const from = r.you;
    await expect(async () => {
      await f.drag([thumb, { x: thumb.x + 6, y: thumb.y - 60 }, { x: thumb.x + 6, y: thumb.y - 62 }], 14);
      const { you } = (await room(page))!;
      expect(Math.hypot(you.x - from.x, you.z - from.z)).toBeGreaterThan(0.4);
    }).toPass({ timeout: 60_000 });
    // A finger on the other side turns the room, and doesn't walk.
    // (Once they have come to a stop: they run on a step after the thumb is up.)
    let last = Infinity;
    await expect
      .poll(async () => {
        const { x, z } = (await room(page))!.you;
        const moved = Math.abs(x + z * 7 - last);
        last = x + z * 7;
        return moved;
      })
      .toBeLessThan(1e-6);
    const still = (await room(page))!;
    await f.drag([
      { x: width * 0.6, y: height * 0.35 },
      { x: width * 0.75, y: height * 0.35 },
    ]);
    await expect
      .poll(async () => {
        const now = (await room(page))!;
        return Math.abs(now.toys[0]!.x - still.toys[0]!.x) + Math.abs(now.toys[0]!.y - still.toys[0]!.y);
      })
      .toBeGreaterThan(5);
    expect(
      Math.hypot((await room(page))!.you.x - still.you.x, (await room(page))!.you.z - still.you.z),
    ).toBeLessThan(0.3);

    // A tap on something that answers one, clear of the buttons.
    await expect(async () => {
      const now = (await room(page))!;
      const toy = now.toys.findIndex(
        (t) => !t.tread && t.x > 60 && t.x < width - 60 && t.y > 70 && t.y < height - 90,
      );
      expect(toy).toBeGreaterThanOrEqual(0);
      const before = now.toys.map((t) => t.on);
      await f.tap(now.toys[toy]!);
      const after = (await room(page))!;
      expect(after.toys.some((t, i) => t.on !== before[i]) || after.said !== null).toBe(true);
    }).toPass({ timeout: 60_000 });

    // A word with somebody who is in.
    if (r.people.length)
      await expect(async () => {
        const [p] = (await room(page))!.people;
        await f.tap({ x: p!.x, y: p!.y + 14 });
        await expect(page.getByTestId('inside-said')).toContainText(p!.name.split(' ')[0]!, {
          timeout: 3_000,
        });
      }).toPass({ timeout: 60_000 });

    // Out by the button, and the city is as it was; nothing is left of the room.
    await page.getByTestId('inside-out').tap();
    await expect(page.getByTestId('inside')).toHaveCount(0);
    expect(await room(page)).toBeNull();
    expect(await page.evaluate(() => window.__game!.getShell().mode)).toBe('play');

    // A block of flats has a door for each household.
    const flats = await page.evaluate(
      () =>
        window
          .__game!.getBuildings()
          .filter((b) => /^R[12]/.test(b.def) && b.state === 1)
          .map((b) => b.id)[0],
    );
    if (flats !== undefined) {
      await page.evaluate((id) => window.__game!.goInside({ building: id }), flats);
      r = await inside(page);
      expect(r.doors).toBeGreaterThan(1);
      await page.getByTestId('inside-next').tap();
      await expect.poll(async () => (await room(page))?.door).toBe(1);
      await inside(page);
      // The phone's own Back is a way out as well.
      await page.evaluate(() => window.__game!.comeOut());
      await expect(page.getByTestId('inside')).toHaveCount(0);
    }
    errs.check();
  });

  test('a chair behind a toy: a tap on the chair sits down, a tap on the toy sets it going', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, shadows: false });
    await page.goto('./?room=R012&hour=11');
    await inside(page);
    // (The lamp stands before the armchair: a finger on the seat is on the lamp as well.)
    const lampBefore = (r: NonNullable<Awaited<ReturnType<typeof room>>>) =>
      r.seats.find((s) => !s.taken && s.before && s.before.far > 30 && r.toys[s.before.toy]!.name === 'lamp');
    const r = (await room(page))!;
    const seat = lampBefore(r)!;
    expect(seat).toBeDefined();
    const lamp = async () => (await room(page))!.toys[seat.before!.toy]!;
    const was = (await lamp()).on;
    await page.touchscreen.tap(seat.x, seat.y);
    await expect.poll(async () => (await room(page))!.doing, { timeout: 30_000 }).toBe('sit');
    expect((await lamp()).on).toBe(was);
    const { x, y } = await lamp();
    await page.touchscreen.tap(x, y);
    await expect.poll(async () => (await lamp()).on).toBe(!was);
    errs.check();
  });

  test('every room made by hand opens on a phone, in its colours', async ({ page }) => {
    test.setTimeout(600_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, shadows: false });
    await page.goto('./?room=R001&hour=11');
    const seen: string[] = [];
    for (const design of [
      'R001',
      'R213-2',
      'C011-2',
      'C121',
      'C022',
      'I113-4',
      'firestation',
      'primary',
      'I001',
    ]) {
      if (design !== 'R001') await page.evaluate((design) => window.__game!.goInside({ design }), design);
      await expect.poll(async () => (await room(page))?.design, { timeout: 60_000 }).toBe(design);
      const r = await inside(page);
      seen.push(`${design} ${r.own}`);
      // (Drawn twice, once for its shadows: a room of 26,000 at the most, and some 3,000 for everybody in it. A quiet
      // street is ten times that.)
      expect(r.view.tris, design).toBeLessThan(110_000);
      expect(r.view.calls, design).toBeLessThan(14);
      await page.getByTestId('inside-out').tap();
      await expect(page.getByTestId('inside')).toHaveCount(0);
    }
    // (The last has no room of its own yet: it is dressed for its trade.)
    expect(seen.slice(0, 8).every((s) => s.endsWith('true'))).toBe(true);
    errs.check();
  });
});

test('on a laptop: in, about by keys, a toy by G, and out by Escape or by the door', async ({ page }) => {
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  await settings(page, { reportsNotice: true, shadows: false });
  await page.goto('./?room=R001&hour=11');
  const r = await inside(page);
  expect(r.name).toBeTruthy();
  // How to walk is said until they have, and again whenever they ask.
  await expect(page.getByTestId('inside-how')).toContainText('walk');

  // W walks up the picture, until something is in reach; G uses it, as in the street, or talks to them.
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => (await room(page))!.you.z, { timeout: 60_000 })
    .toBeGreaterThan(r.you.z + 0.8);
  await page.keyboard.up('KeyW');
  // (Whoever lives here walks about as well, and may be out of reach again by the time it is pressed.)
  await expect(async () => {
    for (const key of ['KeyD', 'KeyW', 'KeyA']) {
      if ((await room(page))!.hand) break;
      await page.keyboard.down(key);
      await expect
        .poll(async () => (await room(page))!.hand, { timeout: 4_000 })
        .not.toBeNull()
        .catch(() => undefined);
      await page.keyboard.up(key);
    }
    await expect(page.getByTestId('inside-act')).toBeVisible({ timeout: 1000 });
    const before = (await room(page))!;
    await page.keyboard.press('KeyG');
    await expect
      .poll(
        async () => {
          const now = (await room(page))!;
          // (What was in reach may be a chair: then they sit on it.)
          const sat = now.doing !== before.doing;
          return sat || now.said !== null || now.toys.some((t, i) => t.on !== before.toys[i]!.on);
        },
        { timeout: 4000 },
      )
      .toBe(true);
  }).toPass({ timeout: 120_000 });

  // (The words go once they have walked a few steps; something may have been in reach after two: then a few to the side.)
  await expect(async () => {
    for (const key of ['KeyA', 'KeyD']) await page.keyboard.press(key, { delay: 300 });
    await expect(page.getByTestId('inside-how')).toHaveCount(0, { timeout: 500 });
  }).toPass({ timeout: 60_000 });
  await page.getByTestId('inside-help').click();
  await expect(page.getByTestId('inside-how')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('inside')).toHaveCount(0);

  // And by the door itself: up the room, and back down through it.
  await page.evaluate(() => window.__game!.goInside({ design: 'primary' }));
  const p = await inside(page);
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => (await room(page))!.you.z, { timeout: 60_000 })
    .toBeGreaterThan(p.you.z + 1.1);
  await page.keyboard.up('KeyW');
  await expect(async () => {
    if (!(await page.getByTestId('inside').count())) return;
    // (Straight at the doormat.)
    const { you } = (await room(page))!;
    const aside = you.x - p.you.x;
    // (A jog is 3.7 m a second: held as long as it takes to be before the door, and then out by it.)
    if (Math.abs(aside) > 0.3)
      await page.keyboard.press(aside > 0 ? 'KeyD' : 'KeyA', { delay: Math.abs(aside) * 200 });
    else await page.keyboard.press('KeyS', { delay: 220 });
    await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 100 });
  }).toPass({ timeout: 120_000 });
  errs.check();
});

test('twenty doors one after another: every room gives its memory back', async ({ page }) => {
  test.setTimeout(600_000);
  const said: string[] = [];
  page.on('console', (m) => said.push(m.text()));
  await settings(page, { reportsNotice: true, shadows: false });
  await page.goto('./?room=R001&hour=11');
  const first = (await inside(page)).view.held;
  let most = 0;
  for (let k = 0; k < 20; k++) {
    await page.evaluate(() => window.__game!.comeOut());
    await expect(page.getByTestId('inside')).toHaveCount(0);
    await page.evaluate((k) => window.__game!.goInside({ design: k % 2 ? 'primary' : 'C011-2' }), k);
    await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
    await expect
      .poll(async () => (await room(page))?.view.frames ?? 0, { timeout: 60_000 })
      .toBeGreaterThan(1);
    most = Math.max(most, (await room(page))!.view.bytes);
  }
  // Back at the first door: as much is held as the first time, and nothing of the twenty in between.
  await page.evaluate(() => window.__game!.comeOut());
  await expect(page.getByTestId('inside')).toHaveCount(0);
  await page.evaluate(() => window.__game!.goInside({ design: 'R001', when: { hour: 11 } }));
  expect((await inside(page)).view.held).toEqual(first);
  // (A browser keeps sixteen pictures at the most, and drops the oldest, which is the city's, for a seventeenth.)
  expect(said.filter((t) => /context/i.test(t) && /too many|lost/i.test(t))).toEqual([]);
  // (Its shapes: a few megabytes, where a street has a hundred.)
  expect(most).toBeLessThan(8_000_000);
});

test('a building nobody can go into says why', async ({ page }) => {
  await settings(page, { reportsNotice: true });
  await page.goto('./?seed=rooms&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await page.evaluate(() => window.__game!.goInside({ building: 987_654 }));
  await expect(page.getByTestId('inside-shut')).toContainText('nothing there', { timeout: 60_000 });
  await page.getByTestId('inside-shut').getByRole('button').click();
  await expect(page.getByTestId('inside')).toHaveCount(0);
});
