import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';
import { frames, screen, settings } from './ui';

/**
 * Step Inside: down into the city, on foot and at the wheel, by two thumbs on the owner's phone held either way and
 * by keys on a laptop, then back up to where the camera was. (The sums of it, walls, ground and cars, are tried
 * without a screen in tests/streetWalk.test.ts.)
 */
const town = readFileSync('Saves/Ashton.citybloom');
/** Laurel Close, a street of houses. */
const STREET = { x: 257, z: 1401 };
const POSE = { x: 280, z: 1400, distance: 420, yaw: 0.3, tilt: 0.5 };

type Now = NonNullable<ReturnType<NonNullable<typeof window.__game>['street']['now']>>;
const now = (page: Page): Promise<Now | null> => page.evaluate(() => window.__game!.street.now());
const apart = (a: Now, b: Now) => Math.hypot(a.x - b.x, a.z - b.z);

async function openTown(page: Page, touch: boolean): Promise<void> {
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: touch });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: town }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  await page.evaluate((p) => window.__game!.setCamera(p), POSE);
  await frames(page, 4);
}

/**
 * The street's own late file, or its styles, asked for. (A `street-….js` the menu fetches is `relay/street.ts`: what may be
 * said in a room, which every page knows.)
 */
function watchStreetFile(page: Page): () => number {
  let n = 0;
  page.on('request', (r) => {
    if (/late-street|assets\/street-[^/]+\.css/.test(r.url())) n++;
  });
  return () => n;
}

const down = (page: Page) =>
  page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 60_000 });
const up = (page: Page) =>
  page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });

/** The map's camera, as it was before. */
async function cameraBack(page: Page, was: Record<string, number>): Promise<void> {
  const is = (await page.evaluate(() => window.__game!.getCamera())) as unknown as Record<string, number>;
  for (const k of ['x', 'z', 'distance', 'yaw', 'tilt']) expect(is[k], k).toBeCloseTo(was[k]!, 1);
}

/** The middle of one of the street's buttons. */
async function mid(page: Page, id: string): Promise<{ x: number; y: number }> {
  const b = (await page.getByTestId(`street-${id}`).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

for (const orient of ['landscape', 'portrait'] as const) {
  const phone = ownersPhone(orient);
  test.describe(`on a phone, ${orient}`, () => {
    test.use({ ...phone.use, serviceWorkers: 'block' });

    test('two thumbs: go in, walk and look at once, hop into a car, drive, hop out, and Back', async ({
      page,
    }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      const fetched = watchStreetFile(page);
      await insets(page, phone.insets);
      await settings(page, { quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true });
      await openTown(page, true);
      expect(fetched(), 'the street is fetched when it is wanted').toBe(0);
      const was = (await page.evaluate(() => window.__game!.getCamera())) as unknown as Record<
        string,
        number
      >;

      // In by the tool bar: More, Walk, and a tap on the street.
      await page.getByTestId('tool-more').tap();
      await page.getByTestId('tool-walk').tap();
      await frames(page, 3);
      const at = await screen(page, STREET.x, STREET.z);
      await page.touchscreen.tap(at.x, at.y);
      await down(page);
      expect(fetched()).toBeGreaterThan(0);

      // A word where each thumb goes, the first time only. Nothing to press away: the street is there under it.
      const card = page.getByTestId('street-card');
      await expect(card).toBeVisible();
      await expect(card).toContainText('Push to walk');
      expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);

      // The left thumb walks on while the right one looks round; the page itself never zooms.
      const send = await touches(page);
      const { width, height } = page.viewportSize()!;
      const left = { x: width * 0.22, y: height * 0.7, id: 1 };
      const right = { x: width * 0.72, y: height * 0.4, id: 2 };
      const from = (await now(page))!;
      await send('touchStart', [left]);
      await send('touchMove', [{ ...left, y: left.y - 50 }]);
      await expect.poll(async () => apart((await now(page))!, from), { timeout: 30_000 }).toBeGreaterThan(2);
      const walking = (await now(page))!;
      expect(['walk', 'run']).toContain(walking.doing);
      await send('touchStart', [{ ...left, y: left.y - 50 }, right]);
      for (let k = 1; k <= 6; k++)
        await send('touchMove', [
          { ...left, y: left.y - 50 },
          { ...right, x: right.x + k * 9 },
        ]);
      await expect
        .poll(async () => Math.abs((await now(page))!.view.yaw - walking.view.yaw), { timeout: 15_000 })
        .toBeGreaterThan(0.15);
      await expect
        .poll(async () => apart((await now(page))!, walking), { timeout: 30_000 })
        .toBeGreaterThan(1.5);
      await send('touchEnd', [{ ...right, x: right.x + 54 }]);
      await send('touchEnd', []);
      await expect.poll(async () => (await now(page))!.speed, { timeout: 15_000 }).toBeLessThan(0.1);
      expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);

      // They have walked, and looked: nothing more is said of it, and the rest of the buttons are here.
      await expect(card).toHaveCount(0, { timeout: 30_000 });
      await expect(page.getByTestId('jobs-open')).toBeVisible();
      expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);

      // A car: whichever is nearest, or one called for.
      for (let tries = 0; tries < 4 && (await now(page))!.doing !== 'drive'; tries++) {
        await page.getByTestId('street-act').tap();
        await page.waitForTimeout(900);
      }
      const seat = (await now(page))!;
      expect(seat.doing).toBe('drive');
      expect(seat.car).not.toBeNull();
      expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);

      // The right thumb on Go, the left one steering.
      const go = { ...(await mid(page, 'go')), id: 2 };
      await send('touchStart', [go]);
      await expect.poll(async () => apart((await now(page))!, seat), { timeout: 40_000 }).toBeGreaterThan(12);
      const straight = (await now(page))!;
      await send('touchStart', [left, go]);
      await send('touchMove', [{ ...left, x: left.x + 45 }, go]);
      await expect
        .poll(async () => Math.abs((await now(page))!.heading - straight.heading), { timeout: 20_000 })
        .toBeGreaterThan(0.3);
      await send('touchEnd', [{ ...left, x: left.x + 45 }]);
      await send('touchEnd', []);
      const brake = { ...(await mid(page, 'brake')), id: 2 };
      await send('touchStart', [brake]);
      await expect.poll(async () => (await now(page))!.speed, { timeout: 20_000 }).toBeLessThan(0.5);
      await send('touchEnd', []);

      // Out again, on their feet beside it.
      await expect(page.getByTestId('street-act')).toHaveAttribute('aria-label', 'Hop out');
      await page.getByTestId('street-act').tap();
      await expect.poll(async () => (await now(page))!.car, { timeout: 15_000 }).toBeNull();
      expect((await now(page))!.left).toBeGreaterThan(0);

      // The browser's Back (a swipe from the edge on an iPhone) goes up to the city, not out of it.
      await page.goBack();
      await up(page);
      await cameraBack(page, was);
      await expect(page.getByTestId('tool-more')).toBeVisible();
      expect(await page.evaluate(() => window.__game!.getShell().mode)).toBe('play');

      // The card isn't shown again, and the button goes up too.
      await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
      await down(page);
      await expect(card).toHaveCount(0);
      await page.getByTestId('street-up').tap();
      await up(page);
      await cameraBack(page, was);
      errs.check();
    });

    test('a thumb set down while the street is still coming, and held still, walks them off once they are there', async ({
      page,
    }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      await insets(page, phone.insets);
      await settings(page, {
        ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
      });
      await openTown(page, true);
      const send = await touches(page);
      const { width, height } = page.viewportSize()!;
      const left = { x: width * 0.22, y: height * 0.7, id: 1 };
      await page.evaluate((s) => void window.__game!.street.goDown(s), STREET);
      await page.waitForFunction(() => window.__game!.street.now()?.phase === 'down', null, {
        timeout: 60_000,
      });
      await send('touchStart', [left]);
      await send('touchMove', [{ ...left, y: left.y - 50 }]);
      expect((await now(page))!.phase, 'the thumb was there first').toBe('down');
      await down(page);
      const from = (await now(page))!;
      await expect.poll(async () => apart((await now(page))!, from), { timeout: 30_000 }).toBeGreaterThan(3);
      await send('touchEnd', []);
      await expect.poll(async () => (await now(page))!.speed, { timeout: 15_000 }).toBeLessThan(0.1);
      errs.check();
    });
  });
}

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('keys and mouse: go in, walk, drive, and Escape; the city underneath never hears of it', async ({
    page,
  }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await settings(page, { quality: 'low', shadows: false, drawDistance: 'near', streetCard: true });
    await openTown(page, false);
    const was = (await page.evaluate(() => window.__game!.getCamera())) as unknown as Record<string, number>;
    // (Held still while they walk: what the city comes to is then the same with a walk and without one.)
    await page.evaluate(() => window.__game!.setSpeed(0));
    const hash = await page.evaluate(() => window.__game!.hash());

    await page.getByTestId('tool-walk').click();
    const at = await screen(page, STREET.x, STREET.z);
    await page.mouse.click(at.x, at.y);
    await down(page);
    const from = (await now(page))!;
    await page.keyboard.down('KeyW');
    await expect.poll(async () => apart((await now(page))!, from), { timeout: 30_000 }).toBeGreaterThan(4);
    await page.keyboard.up('KeyW');
    // The mouse looks round.
    await page.mouse.move(800, 400);
    await page.mouse.down();
    await page.mouse.move(900, 400, { steps: 6 });
    await page.mouse.up();
    await expect
      .poll(async () => Math.abs((await now(page))!.view.yaw - from.view.yaw), { timeout: 15_000 })
      .toBeGreaterThan(0.2);
    for (let tries = 0; tries < 4 && (await now(page))!.doing !== 'drive'; tries++) {
      await page.keyboard.press('KeyF');
      await page.waitForTimeout(900);
    }
    const seat = (await now(page))!;
    expect(seat.doing).toBe('drive');
    await page.keyboard.down('ArrowUp');
    await expect.poll(async () => apart((await now(page))!, seat), { timeout: 40_000 }).toBeGreaterThan(12);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('KeyS');
    await expect.poll(async () => (await now(page))!.speed, { timeout: 20_000 }).toBeLessThan(0.5);
    await page.keyboard.up('KeyS');
    await page.keyboard.press('Escape');
    await up(page);
    await cameraBack(page, was);
    // (Escape went up to the city and no further: no pause menu.)
    expect(await page.evaluate(() => window.__game!.getShell().mode)).toBe('play');
    expect(await page.evaluate(() => window.__game!.hash())).toBe(hash);

    // What it takes is given back: down and up again and again leaves no more behind than the first time did.
    const held = async () => {
      await frames(page, 6);
      const { geometries, textures } = (await page.evaluate(() => window.__game!.getState())).renderStats;
      return { geometries, textures };
    };
    const first = await held();
    for (let k = 0; k < 3; k++) {
      await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
      await down(page);
      await page.keyboard.press('KeyF');
      await page.waitForTimeout(600);
      await page.keyboard.press('Escape');
      await up(page);
    }
    const last = await held();
    expect(last.textures).toBeLessThanOrEqual(first.textures + 1);
    expect(last.geometries).toBeLessThanOrEqual(first.geometries + 6);
    errs.check();
  });
});
