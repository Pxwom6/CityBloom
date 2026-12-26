import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';
import { frames, settings } from './ui';

/**
 * Something to do down in the street (`src/street/jobs`): a taxi ride from the Jobs button to the coins in the purse,
 * by touch on the owner's phone held sideways, and the same buttons by keys. A plain driver holds the wheel
 * (`street.pilot`), through the thumb and the pedals the player has. (The rules themselves, and rides in five more
 * towns, are tried without a screen in tests/streetJobs*.test.ts.)
 */
const town = readFileSync('Saves/Ashton.citybloom');
const STREET = { x: 257, z: 1401 };
/** “Hector to the bakery” (a plain ' to ' is looked for without its spaces, and is in Hector himself). */
const ABOARD = /\S to \S/;

type Report = NonNullable<ReturnType<NonNullable<typeof window.__game>['street']['jobs']>>;
const jobs = async (page: Page): Promise<Report> =>
  (await page.evaluate(() => window.__game!.street.jobs())) as Report;
const now = (page: Page) => page.evaluate(() => window.__game!.street.now()!);

async function downInTown(page: Page, touch: boolean): Promise<void> {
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
  await frames(page, 4);
  await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
  await page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 60_000 });
}

test.describe('on the owner’s phone, sideways', () => {
  const phone = ownersPhone('landscape');
  test.use({ ...phone.use, serviceWorkers: 'block' });

  test('a taxi ride, from the Jobs button to the coins in the purse', async ({ page }) => {
    test.setTimeout(600_000);
    const errs = watchErrors(page);
    await insets(page, phone.insets);
    await settings(page, {
      ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
    });
    await downInTown(page, true);
    // (Once it has come to rest: a card springs in, and is smaller on its way.)
    const tidy = (what: string) =>
      expect.poll(() => phoneProblems(page, '[data-testid="street"]'), { message: what }).toEqual([]);

    // The list: four jobs, and in a town of this size there is some of each.
    await expect(page.getByTestId('jobs-open')).toContainText('Jobs');
    await page.getByTestId('jobs-open').tap();
    const list = page.getByTestId('jobs-list');
    await expect(list.getByRole('button')).toHaveCount(4);
    for (const b of await list.getByRole('button').all()) await expect(b).toBeEnabled();
    await tidy('the list');

    // On foot, the taxi comes to them, and they are at the wheel of it.
    expect((await now(page)).car).toBeNull();
    await page.getByTestId('jobs-taxi').tap();
    await expect(list).toHaveCount(0);
    await expect.poll(async () => (await now(page)).doing, { timeout: 30_000 }).toBe('drive');
    const line = page.getByTestId('jobs-line');
    await expect(line).toContainText('Pick up');
    await tidy('on the way to the fare');

    // Their own thumb has the pedals; then the driver takes over from it.
    const from = await now(page);
    const go = (await page.getByTestId('street-go').boundingBox())!;
    const send = await touches(page);
    await send('touchStart', [{ x: go.x + go.width / 2, y: go.y + go.height / 2, id: 1 }]);
    await expect
      .poll(async () => Math.hypot((await now(page)).x - from.x, (await now(page)).z - from.z), {
        timeout: 40_000,
      })
      .toBeGreaterThan(3);
    await send('touchEnd', []);
    await page.evaluate(() => window.__game!.street.pilot(true));

    // Somebody gets in and says where to, and the way there is on the road.
    await expect(line).toContainText(ABOARD, { timeout: 240_000 });
    const riding = await jobs(page);
    expect(riding.goals).toHaveLength(1);
    expect(riding.way!.left).toBeGreaterThan(30);
    expect(riding.left, JSON.stringify(riding)).toBeGreaterThan(5);
    await tidy('with somebody aboard');

    // Up to the city in the middle of it, and down again: they have waited, and still want to go there.
    await page.getByTestId('street-up').tap();
    await expect(page.getByTestId('toast').filter({ hasText: 'waits for you in the street' })).toBeVisible();
    await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });
    await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
    await expect(line).toContainText(ABOARD, { timeout: 60_000 });
    expect((await jobs(page)).goals[0]!.id).toBe(riding.goals[0]!.id);
    await expect.poll(async () => (await now(page)).doing, { timeout: 30_000 }).toBe('drive');
    expect((await jobs(page)).left).toBeGreaterThan(5);
    await page.evaluate(() => window.__game!.street.pilot(true));

    // And out again, there, with a card that adds up.
    const card = page.getByTestId('jobs-end');
    await expect(card).toBeVisible({ timeout: 300_000 });
    await page.evaluate(() => window.__game!.street.pilot(false));
    await tidy('the card');
    // The other way round for somebody left-handed: beside their pedals, not under them.
    const end = async () => (await card.boundingBox())!;
    const { x } = await end();
    await page.evaluate(() => window.__game!.setSettings({ leftHanded: true }));
    await expect.poll(async () => (await end()).x).toBeGreaterThan(x + 100);
    await tidy('the card, left-handed');
    await page.evaluate(() => window.__game!.setSettings({ leftHanded: false }));
    await expect.poll(async () => Math.abs((await end()).x - x)).toBeLessThan(1);
    const { result, purse } = await jobs(page);
    expect(result!.won).toBe(true);
    expect(result!.coins).toBe(result!.lines.reduce((n, l) => n + l.coins, 0));
    expect(result!.coins).toBeGreaterThanOrEqual(40);
    await expect(page.getByTestId('jobs-earned')).toContainText(`${result!.coins}`);
    const goal = riding.goals[0]!;
    const there = await now(page);
    expect(Math.hypot(there.x - goal.x, there.z - goal.z)).toBeLessThan(goal.r + 6);

    // The purse is this device's, and is there again after another visit.
    expect(purse).toEqual({
      ...{ coins: result!.coins, best: { taxi: { coins: result!.coins, stars: result!.stars } } },
      goes: { taxi: 1 },
    });
    await page.getByTestId('jobs-done').tap();
    await expect(card).toHaveCount(0);
    await expect(page.getByTestId('jobs-open')).toContainText(`${result!.coins}`);
    await page.getByTestId('street-up').tap();
    await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });
    await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
    await expect(page.getByTestId('jobs-open')).toContainText(`${result!.coins}`, { timeout: 60_000 });
    errs.check();
  });
});

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the keys: J and a number, X to stop; Escape shuts the list before it goes up', async ({ page }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await settings(page, { quality: 'low', shadows: false, drawDistance: 'near', streetCard: true });
    await downInTown(page, false);
    const list = page.getByTestId('jobs-list');
    await expect(page.getByTestId('jobs-open')).toBeVisible();
    await page.keyboard.press('KeyJ');
    await expect(list).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(list).toHaveCount(0);
    expect((await now(page)).phase).toBe('on');
    // (Held still, the city's own clock stands: the jobs keep going, and it never hears of them.)
    await page.evaluate(() => window.__game!.setSpeed(0));
    const hash = await page.evaluate(() => window.__game!.hash());
    const driven: string[] = [];
    for (const [key, kind, says] of [
      ['Digit1', 'taxi', 'Pick up'],
      ['Digit2', 'delivery', 'Fetch'],
      ['Digit3', 'fire', 'Fire at'],
      ['Digit4', 'chase', 'robber'],
    ] as const) {
      await page.keyboard.press('KeyJ');
      await page.keyboard.press(key);
      await expect(page.getByTestId('jobs-line')).toContainText(says);
      expect((await jobs(page)).kind).toBe(kind);
      // (The first drops out of the sky; the rest are what they drive already, turned into the job's own.)
      const wheels = async () => {
        const { doing, car } = await now(page);
        return doing === 'drive' && car ? `${car.model} ${car.colour}` : 'on foot';
      };
      await expect
        .poll(async () => ['on foot', ...driven].includes(await wheels()), { timeout: 30_000 })
        .toBe(false);
      driven.push(await wheels());
      await page.keyboard.press('KeyX');
      await expect(page.getByTestId('jobs-line')).toHaveCount(0);
      expect((await jobs(page)).kind).toBeNull();
    }
    expect(new Set(driven).size, driven.join()).toBe(4);
    expect(await page.evaluate(() => window.__game!.hash())).toBe(hash);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });
    errs.check();
  });
});
