import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';
import { frames, settings } from './ui';

/**
 * The garage (Step Inside), by thumbs on the owner's phone held sideways: a boat where there is water, a bus that got
 * itself wedged lifted back on to the road, a tram on its rails, and what all of them took given back. (Their shapes
 * and how each goes are tried without a screen in tests/streetGarage, streetFeel and streetGaragePart.)
 */
type Now = NonNullable<ReturnType<NonNullable<typeof window.__game>['street']['now']>>;
const now = (page: Page): Promise<Now> => page.evaluate(() => window.__game!.street.now()!);
const apart = (a: Now, b: Now) => Math.hypot(a.x - b.x, a.z - b.z);

async function open(page: Page, file: string): Promise<void> {
  await insets(page, phone.insets);
  await settings(page, {
    ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
  });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles({
      ...{ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: readFileSync(file) },
    }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  await frames(page, 4);
}

async function down(page: Page, at: { x: number; z: number }): Promise<void> {
  await page.evaluate((s) => window.__game!.street.goDown(s), at);
  await page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 60_000 });
}

async function up(page: Page): Promise<void> {
  await page.getByTestId('street-up').tap();
  await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });
}

/** A thumb on one of the big buttons, until the function it returns is awaited. */
async function hold(page: Page, id: 'go' | 'brake'): Promise<() => Promise<unknown>> {
  const b = (await page.getByTestId(`street-${id}`).boundingBox())!;
  const send = await touches(page);
  await send('touchStart', [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }]);
  return () => send('touchEnd', []);
}

const offer = (page: Page) => page.getByTestId('street-offer');
const phone = ownersPhone('landscape');
test.use({ ...phone.use, serviceWorkers: 'block' });

test('a boat by the water: in, away over the lake, and no hopping out in the middle of it', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await open(page, 'Saves/Town20k.citybloom');
  await down(page, { x: 1030, z: 1390 });
  // Down to the water's edge, the lake to the east.
  await page.evaluate(() => window.__game!.street.put(1030, 1390, 0));
  await expect(offer(page)).toHaveAttribute('aria-label', 'Boat');
  expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);
  await offer(page).tap();
  await expect.poll(async () => (await now(page)).doing, { timeout: 15_000 }).toBe('drive');
  const seat = await now(page);
  expect(['motorboat', 'rowboat']).toContain(seat.car!.model);
  const lift = await hold(page, 'go');
  await expect.poll(async () => apart(await now(page), seat), { timeout: 60_000 }).toBeGreaterThan(8);
  await lift();
  expect((await now(page)).y).toBeLessThan(1.2);
  // Out in the lake there is nothing to step on to; by the shore there was.
  await page.evaluate(() => window.__game!.street.drive('rowboat', { x: 1100, z: 1390, heading: 0 }));
  await expect(page.getByTestId('street-act')).toHaveCount(0);
  await up(page);
  errs.check();
});

test('a bus wedged against a house says so, and is lifted back on to its lane', async ({ page }) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await open(page, 'Saves/Ashton.citybloom');
  await down(page, { x: 257, z: 1401 });
  // Nose to a front garden, square across the street.
  await page.evaluate(() => window.__game!.street.drive('bus', { x: 257, z: 1401, heading: 3.1 }));
  await expect.poll(async () => (await now(page)).car?.model, { timeout: 15_000 }).toBe('bus');
  const send = await touches(page);
  const go = (await page.getByTestId('street-go').boundingBox())!;
  const thumb = { x: go.x + go.width / 2, y: go.y + go.height / 2, id: 2 };
  const { width, height } = page.viewportSize()!;
  const stick = { x: width * 0.2, y: height * 0.7, id: 1 };
  // (Round into the houses it goes, until it goes nowhere: it is good at finding a way out, so that can take a while.)
  await send('touchStart', [stick, thumb]);
  for (let k = 0; k < 240 && !(await offer(page).count()); k++) {
    await send('touchMove', [{ ...stick, x: stick.x + (k % 8 < 5 ? 50 : -50) }, thumb]);
    await page.waitForTimeout(700);
  }
  await send('touchEnd', []);
  await expect(offer(page)).toHaveAttribute('aria-label', 'Lift me out');
  expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);
  await offer(page).tap();
  await expect(page.getByTestId('street-said')).toHaveText('Back on the road');
  await expect(offer(page)).toHaveCount(0);
  const from = await now(page);
  const lift = await hold(page, 'go');
  await expect.poll(async () => apart(await now(page), from), { timeout: 60_000 }).toBeGreaterThan(15);
  await lift();
  await up(page);
  errs.check();
});

test('a tram goes along its rails, and what the garage took is given back', async ({ page }) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await open(page, 'tests/fixtures/streets/rail.citybloom');
  const spot = { x: 302, z: 995 };
  const held = async () => {
    await frames(page, 6);
    const { geometries, textures } = (await page.evaluate(() => window.__game!.getState())).renderStats;
    return { geometries, textures };
  };
  await down(page, spot);
  expect(await page.evaluate(() => window.__game!.street.drive('tram'))).toBe(true);
  await expect.poll(async () => (await now(page)).car?.model, { timeout: 15_000 }).toBe('tram');
  const seat = await now(page);
  const lift = await hold(page, 'go');
  await expect.poll(async () => apart(await now(page), seat), { timeout: 60_000 }).toBeGreaterThan(20);
  await lift();
  await up(page);
  const first = await held();
  // All of them out at once, the player in one after another: up again there is no more than after the tram alone.
  for (let k = 0; k < 2; k++) {
    await down(page, spot);
    await page.evaluate(() => window.__game!.street.fleet(20));
    for (const kind of ['fire', 'scooter', 'icecream'] as const) {
      // (Not in the middle of a hop.)
      await expect
        .poll(
          async () => {
            const is = (await now(page)).car?.model;
            if (is !== kind) await page.evaluate((m) => window.__game!.street.drive(m), kind);
            return is;
          },
          { timeout: 15_000 },
        )
        .toBe(kind);
      await frames(page, 3);
    }
    await up(page);
  }
  const last = await held();
  expect(last.textures).toBeLessThanOrEqual(first.textures + 1);
  expect(last.geometries).toBeLessThanOrEqual(first.geometries + 6);
  errs.check();
});
