import { expect, test, type Page } from '@playwright/test';
import { DECK_WORDS } from '../src/data/digs/ship';
import { digTown } from './digTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { fingers, insets, ownersPhone } from './phone';
import { openTown } from './smallTown';

/**
 * The pirate ship under the hill (docs/plans/the-dig.md), on a phone: the last thing that holds her hauled out by its rope,
 * up she comes, a sock is fired from her deck; and her room, whose chest opens for two keys. (How the rope feels, and where
 * a sock goes: tests/digShip.test.ts.)
 */
closeContextsAfterEach();
const held = ownersPhone('landscape');
test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
test.beforeEach(({ page }) => insets(page, held.insets));

const seen = (page: Page) => page.evaluate(() => window.__game!.getDig());

test('the ship is hauled free, comes up, and fires a sock', async ({ page }) => {
  test.setTimeout(500_000);
  const errs = watchErrors(page);
  await openTown(page, digTown(), false);
  await expect.poll(async () => (await seen(page)).spot, { timeout: 90_000 }).not.toBeNull();
  // All of her but the rudder.
  await page.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
    await g.dispatch({ type: 'cheat', cheat: 'dig', find: 'ship', state: 4, free: 31 });
  });
  await expect
    .poll(async () => (await seen(page)).pit?.dig, { timeout: 60_000 })
    .toMatchObject({ find: 'ship', state: 4, free: 31 });
  const id = (await seen(page)).pit!.id;
  await page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
  await page.getByTestId('dig-down').tap();
  await expect
    .poll(() => page.evaluate(() => window.__game!.street.now()?.phase), { timeout: 120_000 })
    .toBe('on');

  const act = page.getByTestId('street-offer');
  await expect(act).toHaveText(/Haul/, { timeout: 60_000 });
  await act.tap();
  await expect(page.getByTestId('brush-count')).toHaveAttribute('data-out', '5');
  const finger = await fingers(page);
  const { width: w, height: h } = page.viewportSize()!;
  const pull = Array.from({ length: 12 }, (_, k) => ({ x: w / 2, y: h * (0.2 + k * 0.05) }));
  await expect
    .poll(
      async () => {
        if ((await seen(page)).pit!.dig.free !== 63) await finger.drag(pull, 2);
        return (await seen(page)).pit!.dig.free;
      },
      { timeout: 120_000 },
    )
    .toBe(63);
  const deck = () =>
    page.evaluate(() => {
      const her = window.__game!.street.game().renderer.dig.effects!.find as unknown as {
        stands: boolean;
        deckAt(x: number, z: number): { x: number; y: number; z: number };
      };
      return her.stands ? her.deckAt(3.4, 0.4) : null;
    });
  await expect.poll(deck, { timeout: 60_000 }).not.toBeNull();
  await page.getByTestId('brush-leave').tap();
  await expect(page.getByTestId('brush')).toHaveCount(0);

  await page.evaluate(
    (o) => {
      const g = window.__game!;
      const p = g.getDig().pit!;
      const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
      g.street.put(p.x + o.x * c + o.z * s, p.z - o.x * s + o.z * c, 0, p.y + o.y + 0.4);
    },
    (await deck())!,
  );
  await expect(act).toHaveText(/Fire!/, { timeout: 30_000 });
  await act.tap();
  // (Nobody else is there: into the washing basket, or very nearly.)
  const words = [...DECK_WORDS.basket, ...DECK_WORDS.beside].map((t) => t.replace(/[.!?]/g, '\\$&'));
  await expect(page.getByText(new RegExp(words.join('|')))).toBeVisible({ timeout: 30_000 });
  errs.check();
});

test('the chest in her room opens for two keys', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openTown(page, digTown(), false);
  await page.evaluate(() => window.__game!.goInside({ design: 'digship' }));
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 90_000 });
  const room = () => page.evaluate(() => window.__game!.getInside()!);
  await expect.poll(async () => (await room()).view.frames, { timeout: 60_000 }).toBeGreaterThan(8);
  /** A finger on a toy, wherever it can be found by one. */
  const press = async (name: string) => {
    const { toys, free } = await room();
    const i = toys.findIndex((t) => t.name === name);
    const steps = [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92];
    const at = toys[i]!.spots.flatMap(([l, u, r, d]) =>
      steps.flatMap((a) => steps.map((b) => [l + (r - l) * a, u + (d - u) * b] as [number, number])),
    ).filter(([x, y]) => x > free.x && x < free.x + free.w && y > free.y && y < free.y + free.h);
    const found = await page.evaluate((at) => window.__game!.getInside(at)!.found, at);
    const k = found.indexOf(i);
    expect(k, `${name}: no spot of it for a finger`).toBeGreaterThanOrEqual(0);
    await page.touchscreen.tap(...at[k]!);
    await expect.poll(async () => (await room()).toys[i]!.on).toBe(true);
    return toys[i]!;
  };
  await press('the left key');
  const { both } = await press('the right key');
  await expect.poll(async () => both.includes((await room()).said ?? ''), { timeout: 20_000 }).toBe(true);
  errs.check();
});
