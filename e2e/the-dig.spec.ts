import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { digTown } from './digTown';
import { fingers, insets, nothingCovered, ownersPhone } from './phone';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * Something under the hill (docs/plans/the-dig.md), played: a finger on the flag, the first hole paid for, down into it,
 * and what sticks out of it rubbed free; and two of them at it together. (The rules: tests/dig.test.ts; how the brush
 * feels: tests/digStreet.test.ts.)
 */
closeContextsAfterEach();

const seen = (page: Page) => page.evaluate(() => window.__game!.getDig());
const down = (page: Page) => page.evaluate(() => window.__game!.street.now());

/** The town is open, somebody's spade has gone clonk, and the flag is in the middle of the picture. */
async function flag(page: Page): Promise<{ x: number; y: number }> {
  await expect.poll(async () => (await seen(page)).spot, { timeout: 90_000 }).not.toBeNull();
  const at = (await seen(page)).spot!;
  await page.evaluate(
    ({ x, z }) => window.__game!.setCamera({ x, z, distance: 260, yaw: 0.4, tilt: 0.8 }),
    at,
  );
  await page.waitForTimeout(1_200);
  return page.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), at);
}

/** What is down there is the city's own; for a test it is this one, dug so far, with these pieces out. */
const ask = async (page: Page, find: 'gnomes' | 'tram' | 'bones', state: number, free = 0) => {
  await page.evaluate((c) => window.__game!.dispatch(c), {
    type: 'cheat',
    cheat: 'dig',
    find,
    state,
    free,
  } as const);
  await expect.poll(async () => (await seen(page)).pit?.dig).toMatchObject({ find, state, free });
  // (The city knows of the new hole a frame before it is drawn.)
  await page.evaluate(() => window.__game!.waitFrames(2));
};

/** To and fro over the whole picture, until this many are out. */
async function rub(
  page: Page,
  stroke: (y: number, back: boolean) => Promise<void>,
  out: number,
): Promise<void> {
  const h = page.viewportSize()!.height;
  await expect
    .poll(
      async () => {
        for (let k = 0; k < 9; k++) {
          if (((await seen(page)).brush?.out ?? 0) >= out) return true;
          await stroke(h * (0.16 + k * 0.08), k % 2 > 0);
        }
        return ((await seen(page)).brush?.out ?? 0) >= out;
      },
      { timeout: 120_000 },
    )
    .toBe(true);
}

for (const orient of ['landscape', 'portrait'] as const) {
  const held = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
    test.beforeEach(({ page }) => insets(page, held.insets));

    test(`clonk: the flag, the first hole, and its three pieces rubbed free (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(500_000);
      const errs = watchErrors(page);
      // (With no sheet open: held sideways the Build one lies over the middle of the map.)
      await openTown(page, digTown(), false);
      const at = await flag(page);
      const finger = await fingers(page);
      await finger.tap(at);
      const card = page.getByTestId('dig-card');
      await expect(card).toContainText('Something is down there');
      await nothingCovered(page, 'the flag’s card');
      const begin = page.getByTestId('dig-begin');
      await expect(begin).toContainText('$');
      expect((await begin.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await begin.tap();
      await expect(page.getByTestId('dig-count')).toHaveText(/^0 of \d out$/);
      expect((await seen(page)).spot).toBeNull();
      await ask(page, 'gnomes', 1);
      await expect(page.getByTestId('dig-count')).toHaveText('0 of 3 out');

      await page.getByTestId('dig-down').tap();
      await expect.poll(async () => (await down(page))?.phase, { timeout: 120_000 }).toBe('on');
      const act = page.getByTestId('street-offer');
      await expect(act).toHaveText(/Brush/, { timeout: 60_000 });
      await finger.tap(await middle(page, 'street-offer'));
      await expect(page.getByTestId('brush-said')).toHaveText('Rub the earth off');
      const w = page.viewportSize()!.width;
      // (The whole picture is the brush's: nobody walks off by rubbing where the stick was.)
      const under = await page.evaluate(() =>
        [0.2, 0.5, 0.8].map((x) => {
          const e = document.elementFromPoint(innerWidth * x, innerHeight * 0.62);
          return e?.closest('[data-testid]')?.getAttribute('data-testid');
        }),
      );
      expect(under).toEqual(['brush-pad', 'brush-pad', 'brush-pad']);
      const stroke = (y: number, back: boolean) =>
        finger.drag(back ? [{ x: w * 0.8, y }, { x: w * 0.2, y }] : [{ x: w * 0.2, y }, { x: w * 0.8, y }], 8); // prettier-ignore
      for (let k = 1; k <= 3; k++) {
        await rub(page, stroke, k);
        await expect(page.getByTestId('brush-count')).toHaveAttribute('data-out', String(k));
      }
      // The state is done there and then: the diggers have sat down, and the card says so.
      await page.getByTestId('brush-leave').tap();
      await expect(page.getByTestId('brush')).toHaveCount(0);
      await expect(page.getByTestId('street-up')).toBeVisible();
      await page.getByTestId('street-up').tap();
      await expect.poll(() => down(page), { timeout: 60_000 }).toBeNull();
      const pit = (await seen(page)).pit!;
      expect(pit.dig).toEqual({ find: 'gnomes', state: 1, free: 7 });
      errs.check();
    });
  });
}

/** A hole of the town's own, where its flag stood. */
const hole = async (page: Page) => {
  await flag(page);
  await page.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
  });
  await expect.poll(async () => (await seen(page)).pit?.dig.state, { timeout: 60_000 }).toBe(1);
};
/** Down into it from its card. */
const goDown = async (page: Page) => {
  const id = (await seen(page)).pit!.id;
  await page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
  await page.getByTestId('dig-down').tap();
  await expect.poll(async () => (await down(page))?.phase, { timeout: 120_000 }).toBe('on');
};

// Each of the other finds has something else for a thumb to do, and more to do once it is out.
test.describe('the others', () => {
  const held = ownersPhone('portrait');
  test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
  test.beforeEach(({ page }) => insets(page, held.insets));

  test('the 8:14 is wound up round and round with a thumb, and rung for', async ({ page }) => {
    test.setTimeout(500_000);
    const errs = watchErrors(page);
    await openTown(page, digTown(), false);
    await hole(page);
    await ask(page, 'tram', 4, 7);
    await goDown(page);
    const act = page.getByTestId('street-offer');
    await expect(act).toHaveText(/Wind/, { timeout: 60_000 });
    await act.tap();
    await expect(page.getByTestId('brush-said')).toHaveText('Round and round');
    const finger = await fingers(page);
    const { width: w, height: h } = page.viewportSize()!;
    // (The wheel stands in the lower half of the picture.)
    const round = Array.from({ length: 17 }, (_, k) => ({
      x: w / 2 + Math.cos((k / 16) * 2 * Math.PI) * w * 0.24,
      y: h * 0.7 + Math.sin((k / 16) * 2 * Math.PI) * w * 0.24,
    }));
    await expect
      .poll(
        async () => {
          if ((await seen(page)).pit!.dig.free !== 15) await finger.drag(round, 2);
          return (await seen(page)).pit!.dig.free;
        },
        { timeout: 120_000 },
      )
      .toBe(15);
    await page.getByTestId('brush-leave').tap();
    await expect(page.getByTestId('brush')).toHaveCount(0);
    // It is on its rails. There is something to do about it now, whichever end one stands at.
    await page.evaluate(() => {
      const g = window.__game!;
      const p = g.getDig().pit!;
      const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
      const [u, v] = [-11.4, 9.6];
      g.street.put(p.x + u * c + v * s, p.z - u * s + v * c, 0, p.y - 3.4);
    });
    await expect(act).toHaveText(/Push|Ring|Bite/, { timeout: 30_000 });
    await act.tap();
    errs.check();
  });

  test('the digger is knocked out of its crust, and its ribs are played', async ({ page }) => {
    test.setTimeout(500_000);
    const errs = watchErrors(page);
    await openTown(page, digTown(), false);
    await hole(page);
    await ask(page, 'bones', 2, 30);
    await goDown(page);
    const act = page.getByTestId('street-offer');
    await expect(act).toHaveText(/Knock/, { timeout: 60_000 });
    await act.tap();
    await expect(page.getByTestId('brush-said')).toHaveText('Knock the crust off');
    const finger = await fingers(page);
    const { width: w, height: h } = page.viewportSize()!;
    await expect
      .poll(
        async () => {
          for (let k = 0; k < 24 && (await seen(page)).pit!.dig.free !== 31; k++)
            await finger.tap({ x: w * (0.3 + (k % 4) * 0.13), y: h * (0.28 + Math.floor(k / 4) * 0.07) });
          return (await seen(page)).pit!.dig.free;
        },
        { timeout: 120_000 },
      )
      .toBe(31);
    await page.getByTestId('brush-leave').tap();
    await expect(page.getByTestId('brush')).toHaveCount(0);
    await ask(page, 'bones', 3, 31);
    await page.evaluate(() => {
      const g = window.__game!;
      const p = g.getDig().pit!;
      const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
      const [u, v] = [-6.8, 9];
      g.street.put(p.x + u * c + v * s, p.z - u * s + v * c, 0, p.y - 2.6);
    });
    await expect(act).toHaveText(/Play/, { timeout: 30_000 });
    await act.tap();
    const said = page.getByTestId('brush-said');
    await expect(said).toHaveText('Tap the ribs');
    await expect
      .poll(
        async () => {
          await finger.tap({ x: w * 0.29, y: h * 0.39 });
          return said.count();
        },
        { timeout: 30_000 },
      )
      .toBe(0);
    await page.getByTestId('brush-leave').tap();
    await expect(page.getByTestId('brush')).toHaveCount(0);
    errs.check();
  });
});

test.describe('beside the flag', () => {
  const held = ownersPhone('landscape');
  test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
  test.beforeEach(({ page }) => insets(page, held.insets));

  test('a finger on a house is the house’s, and on the flag the flag’s, from near by and from high up', async ({
    page,
  }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    // (The menu's own town: its flag stands between a block of flats and a factory.)
    await openTown(page, readFileSync('public/demo.citybloom'), false);
    await flag(page);
    const finger = await fingers(page);
    const { x, z } = (await seen(page)).spot!;
    const card = page.getByTestId('dig-card');
    for (const distance of [420, 900]) {
      await page.evaluate((p) => window.__game!.setCamera({ ...p, yaw: 0.4, tilt: 0.7 }), { x, z, distance });
      await page.waitForTimeout(1_500);
      // The house nearest to the foot of its pole, in the picture (and not one that its pole or its cloth is before).
      const foot = await page.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), { x, z });
      const near = await page.evaluate((foot) => {
        const g = window.__game!;
        for (let r = 15; r < 120; r += 3)
          for (let k = 0; k < 40; k++) {
            const [dx, dy] = [Math.cos(k * 0.157) * r, Math.sin(k * 0.157) * r];
            if (Math.abs(dx) < 14 || dy < -4) continue;
            // (A whole pixel, and not its very edge: WebKit's finger comes down on whole ones.)
            const [x, y] = [Math.round(foot.x + dx), Math.round(foot.y + dy)];
            if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') continue;
            const [on, ...round] = [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([u, v]) => g.pickAt(x + u!, y + v!)); // prettier-ignore
            if (on?.kind === 'building' && round.every((o) => o?.id === on.id)) return { x, y, r, id: on.id };
          }
        return null;
      }, foot);
      expect(near, `a house beside the flag from ${distance} m`).not.toBeNull();
      await finger.tap(near!);
      await expect
        .poll(() => page.evaluate(() => window.__game!.street.game().selected))
        .toMatchObject({ kind: 'building', id: near!.id });
      await expect(card).toHaveCount(0);
      await page.evaluate(() => window.__game!.street.game().select(null));
      await page.waitForTimeout(700);
      await finger.tap({ x: foot.x, y: foot.y - 12 });
      await expect(card).toContainText('Something is down there');
      await page.evaluate(() => window.__game!.street.game().select(null));
      await page.waitForTimeout(700);
    }
    errs.check();
  });
});

const middle = async (page: Page, id: string) => {
  const b = (await page.getByTestId(id).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('by a mouse and by the space bar, and Escape gets up before it leaves the street', async ({ page }) => {
  test.setTimeout(500_000);
  const errs = watchErrors(page);
  await openTown(page, digTown(), false);
  const at = await flag(page);
  await page.mouse.click(at.x, at.y);
  await page.getByTestId('dig-begin').click();
  await expect(page.getByTestId('dig-count')).toBeVisible();
  await ask(page, 'gnomes', 1);
  await page.getByTestId('dig-down').click();
  await expect.poll(async () => (await down(page))?.phase, { timeout: 120_000 }).toBe('on');
  await expect(page.getByTestId('street-offer')).toHaveText(/Brush/, { timeout: 60_000 });
  await page.keyboard.press('g');
  await expect(page.getByTestId('brush')).toBeVisible();
  await page.keyboard.down('Space');
  await expect.poll(async () => (await seen(page)).brush?.out ?? 0, { timeout: 60_000 }).toBeGreaterThan(0);
  await page.keyboard.up('Space');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('brush')).toHaveCount(0);
  expect((await down(page))?.phase).toBe('on');
  await page.keyboard.press('Escape');
  await expect.poll(() => down(page), { timeout: 60_000 }).toBeNull();
  errs.check();
});

test('two friends: what one of them brushes free is free for both', async ({ browser }) => {
  test.setTimeout(900_000);
  const on = (p: Page) => expect.poll(async () => (await down(p))?.phase, { timeout: 240_000 }).toBe('on');
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  await openTown(ada, digTown(), false);
  await flag(ada);
  await ada.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
  });
  await expect.poll(async () => (await seen(ada)).pit?.dig.state).toBe(1);
  await ask(ada, 'gnomes', 1);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = (await net(ada))!;
  const sam = await player(browser, 'Sam', 3, true);
  errs.push(watchErrors(sam));
  // (He has walked before: a newcomer's thumbs are shown the way first, and the buttons come after.)
  await settings(sam, { streetCard: true });
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  await expect.poll(async () => (await seen(sam)).pit?.dig.state, { timeout: 60_000 }).toBe(1);
  const id = (await seen(ada)).pit!.id;
  await ada.evaluate((id) => window.__game!.dispatch({ type: 'digBrush', civic: id, piece: 0 }), id);
  await expect.poll(async () => (await seen(sam)).pit!.dig.free, { timeout: 60_000 }).toBe(1);
  await sam.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
  await sam.getByTestId('dig-down').tap();
  await on(sam);
  await sam.getByTestId('street-offer').tap();
  // The first is out already: the brush is at the second.
  await expect.poll(async () => (await seen(sam)).brush?.piece, { timeout: 60_000 }).toBe(1);
  for (const e of errs) e.check();
});
