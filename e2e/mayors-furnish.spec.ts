import { expect, test, type Page } from '@playwright/test';
import { HOME_KIND, HOME_ROOMS, rectOf } from '../src/data/homeThings';
import type { Command } from '../src/sim/commands';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { mayorTown } from './mayorTown';
import { fingers, insets, nothingCovered, ownersPhone, touches } from './phone';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * Furnishing the mayor's house (docs/plans/mayors-house.md), tried hard: into every corner, by a drag and by a tap, a call
 * in the middle, too little money, and two friends at it in one room. (Thousands of clumsier tries without a screen:
 * tests/homeThumb.test.ts.)
 */
closeContextsAfterEach();

const home = (page: Page) => page.evaluate(() => window.__game!.getHome());
const room = (page: Page) => page.evaluate(() => window.__game!.getInside());
const select = (page: Page, id: number) =>
  page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
const thing = async (page: Page, kind: string) => (await room(page))!.things.find((t) => t.kind === kind);
/** What the city has in the front room. */
const kept = async (page: Page) =>
  (await home(page)).house!.home.things.filter((t) => t.room === 0).sort((a, b) => a.n - b.n);
const shown = async (page: Page) =>
  (await room(page))!.things
    .map(({ n, kind, room, x, z, turn }) => ({ n, kind, room, x, z, turn }))
    .filter((t) => t.room === 0)
    .sort((a, b) => a.n - b.n);
/**
 * The room stands still: with the tray out it is somewhere else on the screen, from the next frame drawn, and glides on a
 * little. (A thumb goes to where it sees the chair; a test asks once where it is.)
 */
const still = (page: Page) =>
  page.evaluate(async () => {
    const where = () => JSON.stringify(window.__game!.getInside()!.things.map((t) => t.at.map(Math.round)));
    let [was, frames] = [where(), 0];
    while (frames < 10) {
      await new Promise(requestAnimationFrame);
      const now = where();
      frames = now === was ? frames + 1 : 0;
      was = now;
    }
  });
/** The switch on something, as the room has it. */
const lit = async (page: Page, kind: string) => {
  const r = (await room(page))!;
  const [x, y] = r.things.find((t) => t.kind === kind)!.at;
  const far = (t: { x: number; y: number }) => Math.hypot(t.x - x, t.y - y);
  return r.toys.filter((t) => t.kind === 'switch').sort((a, b) => far(a) - far(b))[0]!;
};
async function inside(page: Page, door: number): Promise<void> {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect.poll(async () => (await room(page))?.door).toBe(door);
}
const furniture = (c: number): Command[] => [
  { type: 'homeDo', civic: c, work: 'slide' },
  { type: 'homeDo', civic: c, work: 'pond' },
  { type: 'homePut', civic: c, kind: 'lamp', room: 0, x: 8, z: 12, turn: 0 },
  { type: 'homePut', civic: c, kind: 'armchair', room: 0, x: 40, z: 22, turn: 0 },
];

const held = ownersPhone('landscape');
test.describe('one thumb', () => {
  test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
  test.beforeEach(({ page }) => insets(page, held.insets));

  test('into every corner, by a drag and by a tap; a call comes; the money runs out; and the lamp is on all the while', async ({
    page,
  }) => {
    test.setTimeout(500_000);
    const errs = watchErrors(page);
    await openTown(page, mayorTown(1_200, furniture), false);
    await select(page, (await home(page)).house!.id);
    await page.getByTestId('inspector-inside').tap();
    await inside(page, 0);
    const finger = await fingers(page);
    const was = await lit(page, 'lamp');
    await finger.tap(was);
    await expect.poll(async () => (await lit(page, 'lamp')).on).toBe(!was.on);

    await page.getByTestId('inside-arrange').tap();
    await expect(page.getByTestId('furnish-tray')).toBeVisible();
    await still(page);
    const pad = (await page.getByTestId('furnish-pad').boundingBox())!;
    const at = async (kind: string) => {
      const [x, y] = (await thing(page, kind))!.at;
      return { x: pad.x + x, y: pad.y + y };
    };
    /** Down again, and the city knows. */
    const settled = async () => {
      await expect.poll(async () => JSON.stringify(await shown(page)) === JSON.stringify(await kept(page))).toBe(true); // prettier-ignore
      expect((await lit(page, 'lamp')).on).toBe(!was.on);
    };
    await settled();

    // To where a thumb pulls it: past every wall, into every corner.
    const { w, d } = HOME_ROOMS[0]!;
    const spots = [
      [30, 40],
      [560, 30],
      [600, 370],
      [40, 360],
    ] as const;
    const stood = new Set<string>();
    for (const [x, y] of spots) {
      await finger.drag([await at('armchair'), { x, y }], 14);
      await settled();
      const t = (await kept(page)).find((t) => t.kind === 'armchair')!;
      const [x0, z0, x1, z1] = rectOf(HOME_KIND.get('armchair')!, t.x, t.z, t.turn);
      expect([x0 >= 0, z0 >= 0, x1 <= w, z1 <= d]).toEqual([true, true, true, true]);
      stood.add(`${t.x},${t.z}`);
    }
    expect(stood.size).toBeGreaterThan(2);

    // By taps alone: out of the tray, to where it goes, and round.
    await page.getByTestId('furnish-beanbag').tap();
    await expect.poll(async () => (await kept(page)).some((t) => t.kind === 'beanbag')).toBe(true);
    await expect(page.getByTestId('furnish-hand')).toContainText('tap where it goes');
    await nothingCovered(page, 'something in hand');
    await settled();
    const bag = async () => (await kept(page)).find((t) => t.kind === 'beanbag')!;
    const before = await bag();
    // (Close by the lamp, which stays where it is.)
    const lamp = await at('lamp');
    await finger.tap({ x: lamp.x - 42, y: lamp.y + 30 });
    await expect.poll(async () => (await bag()).x !== before.x || (await bag()).z !== before.z).toBe(true);
    await settled();
    await finger.tap(await at('beanbag'));
    await expect.poll(async () => (await bag()).turn).toBe((before.turn + 1) % 4);
    await settled();

    // A call: the page goes away with the bag in the air, and the finger is never heard of again.
    const send = await touches(page);
    const [from, stands] = [await at('beanbag'), await bag()];
    await send('touchStart', [{ ...from, id: 1 }]);
    for (let k = 1; k <= 6; k++) await send('touchMove', [{ x: from.x + k * 12, y: from.y - k * 6, id: 1 }]);
    await expect(page.getByTestId('furnish-sell')).toBeVisible();
    const hide = (hidden: boolean) =>
      page.evaluate((hidden) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await hide(true);
    await hide(false);
    await expect(page.getByTestId('furnish-sell')).toHaveCount(0);
    await send('touchEnd', []);
    await settled();
    expect(await bag()).toEqual(stands);
    await finger.drag([await at('beanbag'), { x: from.x + 60, y: from.y - 40 }], 12);
    await expect.poll(async () => JSON.stringify(await bag())).not.toBe(JSON.stringify(stands));
    await settled();

    // Dropped on the tray by mistake: one press, and it is where it was, for what it fetched.
    const mine = await bag();
    const shelf = (await page.getByTestId('furnish-tray').boundingBox())!;
    await finger.drag([await at('beanbag'), { x: shelf.x + 60, y: shelf.y + 120 }], 12);
    await expect.poll(async () => (await kept(page)).some((t) => t.kind === 'beanbag')).toBe(false);
    const back = page.getByTestId('furnish-back');
    await expect(back).toHaveText(/Put it back\s*Bean bag, \$125/);
    await nothingCovered(page, 'something sold');
    const size = (await back.boundingBox())!;
    expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
    await back.tap();
    await expect(back).toHaveCount(0);
    await expect.poll(async () => (await kept(page)).find((t) => t.kind === 'beanbag') ?? null).toEqual(mine);
    await settled();

    // What costs more than there is: it is said, and nothing is bought.
    const n = (await kept(page)).length;
    const dear = page.getByTestId('furnish-bones');
    await expect(dear).toHaveAttribute('data-dear', 'true');
    await dear.scrollIntoViewIfNeeded();
    await dear.tap();
    await expect(page.getByTestId('furnish-note')).toContainText('Not enough money');
    await expect(page.getByTestId('furnish-note')).toHaveCount(0, { timeout: 20_000 });
    expect(await kept(page)).toHaveLength(n);
    // What the city refuses is said beside the tray, not on it.
    await page.evaluate(() => {
      void window.__game!.street.game().order({ type: 'homeDo', civic: 999_999, work: 'slide' });
    });
    const no = page.getByTestId('toast').filter({ hasText: 'There is no such house' });
    await expect(no).toBeVisible();
    const [said, tray] = [await no.boundingBox(), await page.getByTestId('furnish-tray').boundingBox()];
    expect(said!.x + said!.width).toBeLessThan(tray!.x);
    await page.getByTestId('furnish-done').tap();
    await expect(page.getByTestId('furnish-tray')).toHaveCount(0);
    await settled();
    errs.check();
  });
});

test('two friends furnish one room at once; whoever sits is moved with the chair; and who comes down the slide is seen from the map', async ({
  browser,
}) => {
  test.setTimeout(900_000);
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  await openTown(ada, mayorTown(200_000, furniture), false);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = (await net(ada))!;
  const sam = await player(browser, 'Sam', 3, true);
  errs.push(watchErrors(sam));
  for (const p of [ada, sam]) p.setDefaultTimeout(60_000);
  await settings(sam, { streetCard: true });
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  await expect.poll(async () => (await home(sam)).house?.home.did.length, { timeout: 60_000 }).toBe(2);
  const same = () =>
    expect
      .poll(async () => {
        const all = [await kept(ada), await shown(ada), await kept(sam), await shown(sam)];
        return new Set(all.map((l) => JSON.stringify(l))).size;
      })
      .toBe(1);
  const { id } = (await home(ada)).house!;
  for (const p of [ada, sam]) await select(p, id);
  await ada.getByTestId('inspector-inside').click();
  await sam.getByTestId('inspector-inside').tap();
  for (const p of [ada, sam]) await inside(p, 0);

  // Sam puts the lamp on and sits down in the armchair.
  const finger = await fingers(sam);
  const was = (await lit(sam, 'lamp')).on;
  await finger.tap(await lit(sam, 'lamp'));
  for (const p of [ada, sam]) await expect.poll(async () => (await lit(p, 'lamp')).on).toBe(!was);
  const [cx, cy] = (await thing(sam, 'armchair'))!.at;
  const [seat] = (await room(sam))!.seats.sort(
    (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy),
  );
  await finger.tap(seat!);
  await expect(sam.getByTestId('inside-act')).toHaveText('Get up');

  // Ada pulls it across the room with him in it, and buys a plant.
  await ada.getByTestId('inside-arrange').click();
  await expect(ada.getByTestId('furnish-tray')).toBeVisible();
  await still(ada);
  const pad = (await ada.getByTestId('furnish-pad').boundingBox())!;
  const at = async (kind: string) => {
    const [x, y] = (await thing(ada, kind))!.at;
    return { x: pad.x + x, y: pad.y + y };
  };
  const pull = async (kind: string, dx: number, dy: number) => {
    const p = await at(kind);
    await ada.mouse.move(p.x, p.y);
    await ada.mouse.down();
    await ada.mouse.move(p.x + dx, p.y + dy, { steps: 12 });
    await ada.mouse.up();
  };
  const chair = async (p: Page) => (await kept(p)).find((t) => t.kind === 'armchair')!;
  const stood = await chair(ada);
  await pull('armchair', 150, 60);
  await expect.poll(async () => JSON.stringify(await chair(sam))).not.toBe(JSON.stringify(stood));
  await ada.getByTestId('furnish-plant').click();
  await expect.poll(async () => (await kept(sam)).some((t) => t.kind === 'plant')).toBe(true);
  await same();
  expect((await room(sam))!.hand).toBe('Get up');
  for (const p of [ada, sam]) expect((await lit(p, 'lamp')).on).toBe(!was);

  // Now both of them, with a hand each.
  await sam.getByTestId('inside-arrange').tap();
  await expect(sam.getByTestId('furnish-tray')).toBeVisible();
  await still(sam);
  for (let k = 0; k < 3; k++) {
    const [px, py] = (await thing(sam, k % 2 ? 'armchair' : 'plant'))!.at;
    await Promise.all([
      pull(k % 2 ? 'plant' : 'armchair', k % 2 ? 120 : -130, k % 2 ? -50 : 40),
      finger.drag([{ x: px, y: py }, { x: px + (k % 2 ? 90 : -80), y: py + 40 }], 14), // prettier-ignore
    ]);
    // (And once both the same thing.)
    if (k === 2) {
      const [x, y] = (await thing(sam, 'lamp'))!.at;
      await Promise.all([
        pull('lamp', 90, 30),
        finger.drag(
          [
            { x, y },
            { x: x + 40, y: y + 70 },
          ],
          14,
        ),
      ]);
    }
    await same();
  }
  for (const p of [ada, sam]) expect((await lit(p, 'lamp')).on).toBe(!was);

  // Sam goes up and out by the window; Ada is back on the map, over the garden.
  await ada.getByTestId('furnish-done').click();
  await ada.getByTestId('inside-out').click();
  await expect(ada.getByTestId('inside')).toHaveCount(0);
  const { x, z } = (await home(ada)).house!;
  await ada.evaluate(({ x, z }) => window.__game!.setCamera({ x, z, distance: 90, yaw: 0.4, tilt: 0.3 }), { x, z }); // prettier-ignore
  await expect.poll(async () => (await home(ada)).shown?.ducks, { timeout: 60_000 }).toBe(3);
  await sam.getByTestId('furnish-done').tap();
  await sam.getByTestId('inside-next').tap();
  await inside(sam, 1);
  const mouth = (await room(sam))!.toys.find((t) => t.name === 'the slide')!;
  const seen = expect.poll(async () => (await home(ada)).shown?.rider, { timeout: 60_000, intervals: [100] }).toBe(true); // prettier-ignore
  await finger.tap(mouth);
  await seen;
  await expect.poll(async () => (await home(ada)).shown?.rider, { timeout: 30_000 }).toBe(false);
  for (const e of errs) e.check();
});
