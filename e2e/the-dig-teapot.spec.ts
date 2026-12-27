import { expect, test, type Page } from '@playwright/test';
import { POT_WORDS } from '../src/data/digs/teapot';
import { pullAt } from '../src/render/dig/teapotPieces';
import { digTown } from './digTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, ownersPhone } from './phone';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * The giant's teapot under the hill (docs/plans/the-dig.md), on a phone: a thumb on the last of its steam, up it comes, and
 * whoever has quick legs gets its lid off by themselves, two friends without running; and in its hall the big cup is filled
 * by two. (How the steam feels, and what the lid does: tests/digTeapot.test.ts.)
 */
closeContextsAfterEach();
const held = ownersPhone('landscape');
test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
test.beforeEach(({ page }) => insets(page, held.insets));

const seen = (page: Page) => page.evaluate(() => window.__game!.getDig());
/** Down there, in the lot's own metres. */
const go = (page: Page, at: { x: number; z: number }) =>
  page.evaluate((o) => {
    const g = window.__game!;
    const p = g.getDig().pit!;
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    g.street.put(p.x + o.x * c + o.z * s, p.z - o.x * s + o.z * c, 0, p.y - 3.6);
  }, at);
const anyOf = (words: readonly string[]) =>
  new RegExp(words.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));

test('the teapot is let go of, comes up, and has moles in it', async ({ page }) => {
  test.setTimeout(500_000);
  const errs = watchErrors(page);
  await openTown(page, digTown(), false);
  await expect.poll(async () => (await seen(page)).spot, { timeout: 90_000 }).not.toBeNull();
  // All of it but the last heap.
  await page.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
    await g.dispatch({ type: 'cheat', cheat: 'dig', find: 'teapot', state: 4, free: 15 });
  });
  await expect
    .poll(async () => (await seen(page)).pit?.dig, { timeout: 60_000 })
    .toMatchObject({ find: 'teapot', state: 4, free: 15 });
  const id = (await seen(page)).pit!.id;
  await page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
  await page.getByTestId('dig-down').tap();
  await expect
    .poll(() => page.evaluate(() => window.__game!.street.now()?.phase), { timeout: 120_000 })
    .toBe('on');

  const act = page.getByTestId('street-offer');
  await expect(act).toHaveText(/Hold/, { timeout: 60_000 });
  await act.tap();
  await expect(page.getByTestId('brush-count')).toHaveAttribute('data-out', '4');
  const cdp = await page.context().newCDPSession(page);
  const { width: w, height: h } = page.viewportSize()!;
  const thumb = (type: 'touchStart' | 'touchEnd') =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchStart' ? [{ x: w / 2, y: h / 2, id: 1 }] : [],
    });
  /** How much steam there is behind the thumb. */
  const behind = () =>
    page.evaluate(() => {
      const it = window.__game!.street.game().renderer.dig.effects!.find as unknown as {
        swollen: { p: number } | null;
      };
      return it.swollen?.p ?? 0;
    });
  await expect
    .poll(
      async () => {
        const { free } = (await seen(page)).pit!.dig;
        if (free === 31) return free;
        await thumb('touchStart');
        // (Whoever holds it for too long has it go off by itself: that will do as well.)
        await expect
          .poll(behind, { intervals: [40], timeout: 4000 })
          .toBeGreaterThan(0.5)
          .catch(() => {});
        await thumb('touchEnd');
        return free;
      },
      { timeout: 120_000 },
    )
    .toBe(31);
  const stands = () =>
    page.evaluate(() => {
      const it = window.__game!.street.game().renderer.dig.effects!.find as unknown as { stands: boolean };
      return it.stands;
    });
  await expect.poll(stands, { timeout: 60_000 }).toBe(true);
  await page.getByTestId('brush-leave').tap();
  await expect(page.getByTestId('brush')).toHaveCount(0);

  // One rope, and off to the other one: the lid is off, and one has a look in.
  const peek = page.getByTestId('peek');
  await expect
    .poll(
      async () => {
        for (const side of ['l', 'r'] as const) {
          await go(page, pullAt(side, 5.6));
          await expect(act).toHaveText(/Pull/, { timeout: 30_000 });
          await act.tap();
          // (That one is down: what is offered next is the other one.)
          await expect(act).toHaveCount(0);
        }
        // (A slow page may be too late with the second one.)
        return peek.waitFor({ timeout: 5000 }).then(
          () => true,
          () => false,
        );
      },
      { timeout: 90_000 },
    )
    .toBe(true);
  await expect(peek).toHaveText(anyOf(POT_WORDS.open));
  // They have been seen, and one stands where one stood.
  await expect(peek).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByTestId('street-up')).toBeVisible();
  errs.check();
});

test('the big cup in its hall is filled by two', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openTown(page, digTown(), false);
  await page.evaluate(() => window.__game!.goInside({ design: 'digteapot' }));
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
  await press('the tap');
  const { both } = await press('the big cup');
  await expect.poll(async () => both.includes((await room()).said ?? ''), { timeout: 20_000 }).toBe(true);
  errs.check();
});

test('a lid for two: each has a rope, and both have a look in', async ({ browser }) => {
  test.setTimeout(600_000);
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const both = [await player(browser, 'Ada', 0, true), await player(browser, 'Sam', 3, true)] as const;
  const [ada, sam] = both;
  const errs = both.map((p) => watchErrors(p));
  // (They have walked before: a newcomer's thumbs are shown the way first, and the buttons come after.)
  for (const p of both) await settings(p, { streetCard: true });
  await openTown(ada, digTown(), false);
  await expect.poll(async () => (await seen(ada)).spot, { timeout: 90_000 }).not.toBeNull();
  // It stands there with its lid on. (Asked for before he comes: nobody cheats in a room.)
  await ada.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
    await g.dispatch({ type: 'cheat', cheat: 'dig', find: 'teapot', state: 4, free: 31 });
  });
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  await playing(ada);
  await sam.goto(`./?join=${(await net(ada))!.invite}`);
  await playing(sam);
  for (const p of both) {
    await expect
      .poll(async () => (await seen(p)).pit?.dig ?? null, { timeout: 60_000 })
      .toMatchObject({ find: 'teapot', state: 4, free: 31 });
    const id = (await seen(p)).pit!.id;
    await p.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
    await p.getByTestId('dig-down').tap();
    await expect
      .poll(() => p.evaluate(() => window.__game!.street.now()?.phase), { timeout: 240_000 })
      .toBe('on');
  }
  await go(ada, pullAt('l', 5.6));
  await go(sam, pullAt('r', 5.6));
  // (On a slow machine a rope may be up again before the other one is down: then they try once more.)
  await expect
    .poll(
      async () => {
        for (const p of both) await expect(p.getByTestId('street-offer')).toHaveText(/Pull/, { timeout: 60_000 }); // prettier-ignore
        await Promise.all(both.map((p) => p.getByTestId('street-offer').tap()));
        const looks = both.map((p) =>
          p.getByTestId('peek').waitFor({ timeout: 8000 }).then(
            () => true,
            () => false,
          ),
        ); // prettier-ignore
        return (await Promise.all(looks)).every(Boolean);
      },
      { timeout: 180_000 },
    )
    .toBe(true);
  for (const e of errs) e.check();
});
