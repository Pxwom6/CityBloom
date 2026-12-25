import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { blackShare, clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';
import { frames, settings, untilHour } from './ui';

/**
 * Through a door: walking up to a house in the street, going in, a toy of its tapped, and coming out of the same door
 * (src/street/indoors.ts, src/ui/inside). By two thumbs on the owner's phone held sideways, and by keys on a laptop.
 * (The sums of it are tried without a screen in tests/streetIndoors.test.ts and tests/inside/crowd.test.ts.)
 */
const TOWN = readFileSync('Saves/Ashton.citybloom');
/** Laurel Close, a street of houses. */
const STREET = { x: 257, z: 1401 };

type Now = NonNullable<ReturnType<NonNullable<typeof window.__game>['street']['now']>>;
type Door = ReturnType<NonNullable<typeof window.__game>['street']['doors']>[number];
const now = (page: Page): Promise<Now | null> => page.evaluate(() => window.__game!.street.now());
const room = (page: Page) => page.evaluate(() => window.__game?.getInside() ?? null);

async function openTown(page: Page, tap: boolean): Promise<void> {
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
  await frames(page, 4);
}

async function goDown(page: Page): Promise<void> {
  await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
  await page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 60_000 });
}

/** Out on the pavement before a door near by, facing it. */
async function before(page: Page, wanted: (d: Door) => boolean): Promise<Door> {
  const doors = (await page.evaluate(() => window.__game!.street.doors(90, 3.6))).filter(wanted);
  for (const d of doors.slice(0, 12)) {
    const there = await page.evaluate(
      (d) => window.__game!.street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1),
      d,
    );
    await frames(page, 2);
    const at = (await now(page))!;
    if (there && Math.hypot(at.x - d.from.x, at.z - d.from.z) < 0.6) return d;
  }
  throw new Error('no door to be walked to');
}

/** The room is there, drawn, and its colours reached the screen. */
async function inside(page: Page): Promise<NonNullable<Awaited<ReturnType<typeof room>>>> {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect
    .poll(async () => (await room(page))?.view.frames ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(20);
  expect(await blackShare(page, await page.screenshot())).toBeLessThan(0.01);
  return (await room(page))!;
}

/** They stand outside that door again, their back to it, and the street is as it was. */
async function outside(page: Page, d: Door): Promise<void> {
  await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await now(page))!.indoors, { timeout: 30_000 }).toBe('out');
  const at = (await now(page))!;
  expect(Math.hypot(at.x - d.x, at.z - d.z)).toBeLessThan(4.5);
  expect(Math.cos(at.heading - d.out)).toBeGreaterThan(0.7);
  expect((at.x - d.x) * Math.cos(d.out) + (at.z - d.z) * Math.sin(d.out)).toBeGreaterThan(0.4);
  expect(await room(page)).toBeNull();
  await frames(page, 3);
  expect(await blackShare(page, await page.screenshot())).toBeLessThan(0.05);
}

test.describe('on a phone held sideways', () => {
  const phone = ownersPhone('landscape');
  test.use({ ...phone.use, serviceWorkers: 'block' });

  test('up to a door by thumb, in, a toy, and out by the door; a block of flats has bells', async ({
    page,
  }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await insets(page, phone.insets);
    await settings(page, {
      ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
    });
    await openTown(page, true);
    await untilHour(page, 17);
    await goDown(page);
    const d = await before(page, (d) => d.kind === 'building');

    // The left thumb walks them up to it: a button says whose door it is.
    const send = await touches(page);
    const { width, height } = page.viewportSize()!;
    const thumb = { x: width * 0.2, y: height * 0.72, id: 1 };
    await expect(async () => {
      await send('touchStart', [thumb]);
      await send('touchMove', [{ ...thumb, y: thumb.y - 34 }]);
      await expect
        .poll(async () => (await now(page))!.offer?.label ?? null, { timeout: 6_000 })
        .toBe('Go in')
        .finally(() => send('touchEnd', []));
    }).toPass({ timeout: 60_000 });
    const offer = page.getByTestId('street-offer');
    await expect(offer).toContainText('Go in');
    await expect(offer).toContainText((await now(page))!.offer!.note!);
    expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);

    // In, with the thumb still down: they walk on into the room with it, and the street waits.
    await offer.tap();
    const bell = page.getByTestId('inside-bells').getByRole('button').first();
    await expect(page.getByTestId('inside')).toHaveCount(1, { timeout: 60_000 });
    if ((await page.getByTestId('inside').getAttribute('data-phase')) === 'bells') await bell.tap();
    const r = await inside(page);
    expect((await now(page))!.indoors).toBe('in');
    expect((await now(page))!.doing).toBe('inside');
    expect(await phoneProblems(page, '[data-testid="inside"]')).toEqual([]);
    await send('touchStart', [thumb]);
    await send('touchMove', [{ ...thumb, y: thumb.y - 40 }]);
    await expect
      .poll(
        async () => Math.hypot((await room(page))!.you.x - r.you.x, (await room(page))!.you.z - r.you.z),
        {
          timeout: 30_000,
        },
      )
      .toBeGreaterThan(0.8);
    await send('touchEnd', []);

    // Something that answers a tap, clear of the buttons.
    await expect(async () => {
      const at = (await room(page))!;
      const toy = at.toys.find(
        (t) => !t.tread && t.x > 60 && t.x < width - 170 && t.y > 70 && t.y < height - 60,
      )!;
      await page.touchscreen.tap(toy.x, toy.y);
      const after = (await room(page))!;
      expect(after.toys.some((t, i) => t.on !== at.toys[i]!.on) || after.said !== null).toBe(true);
    }).toPass({ timeout: 60_000 });

    // The browser's Back is a way out, as the button is: they stand outside the door they went in by.
    await page.goBack();
    await outside(page, d);
    // And in again, and out by walking back through the door.
    await page.getByTestId('street-offer').tap();
    if (
      await bell
        .waitFor({ timeout: 4_000 })
        .then(() => true)
        .catch(() => false)
    )
      await bell.tap();
    const again = await inside(page);
    await send('touchStart', [thumb]);
    await send('touchMove', [{ ...thumb, y: thumb.y - 40 }]);
    await expect
      .poll(async () => (await room(page))!.you.z - again.you.z, { timeout: 30_000 })
      .toBeGreaterThan(1.2);
    await send('touchMove', [{ ...thumb, y: thumb.y + 40 }]);
    await outside(page, d);
    await send('touchEnd', []);
    errs.check();
  });
});

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('up to a door by keys, in with G, about, out by the door with the key still held, and the job waits', async ({
    page,
  }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, streetCard: true });
    await openTown(page, false);
    await untilHour(page, 11);
    await goDown(page);
    const d = await before(page, (d) => d.kind === 'building');
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => (await now(page))!.offer?.label ?? null, { timeout: 30_000 })
      .toBe('Go in')
      .finally(() => page.keyboard.up('KeyW'));
    await page.keyboard.press('KeyG');
    await expect(page.getByTestId('inside')).toHaveCount(1, { timeout: 60_000 });
    if (await page.getByTestId('inside-bells').count()) await page.keyboard.press('Enter');
    const r = await inside(page);
    // The way in is away from the door, whichever way the room lies.
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => (await room(page))!.you.z, { timeout: 30_000 })
      .toBeGreaterThan(r.you.z + 1.1);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Space');
    // A click on the doormat takes them back to it, round the furniture; and out of the door by a key that stays held:
    // in the street they walk on, away from it.
    const { mat } = (await room(page))!;
    await page.mouse.click(mat.x, mat.y);
    await expect
      .poll(
        async () => Math.hypot((await room(page))!.you.x - r.you.x, (await room(page))!.you.z - r.you.z),
        {
          timeout: 30_000,
        },
      )
      .toBeLessThan(0.4);
    await page.keyboard.down('KeyS');
    await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
    await expect.poll(async () => (await now(page))!.speed, { timeout: 30_000 }).toBeGreaterThan(1);
    const off = async () => {
      const at = (await now(page))!;
      return (at.x - d.x) * Math.cos(d.out) + (at.z - d.z) * Math.sin(d.out);
    };
    await expect.poll(off, { timeout: 30_000 }).toBeGreaterThan(2.2);
    await page.keyboard.up('KeyS');
    // Escape is a way out as well, and the next one goes up to the city.
    await page.evaluate((d) => window.__game!.street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1), d);
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => (await now(page))!.offer?.label ?? null, { timeout: 30_000 })
      .toBe('Go in')
      .finally(() => page.keyboard.up('KeyW'));
    await page.getByTestId('street-offer').click();
    await inside(page);
    await page.keyboard.press('Escape');
    await outside(page, d);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });
    errs.check();
  });
});
