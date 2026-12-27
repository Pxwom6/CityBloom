import { expect, test, type Page } from '@playwright/test';
import { decodeSave } from '../src/client/saves';
import { HOME } from '../src/data/home';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { homeSite } from '../tests/homeTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { mayorTown } from './mayorTown';
import { answerTap, fingers, insets, nothingCovered, ownersPhone } from './phone';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * The mayor's house (docs/plans/mayors-house.md), played: the town's present put down by a finger, the slide bought, a
 * lamp out of the tray, moved, turned and sold with one thumb, and out by the window; and a friend at the bell. (The
 * rules: tests/home.test.ts; what fits where, and the way down: tests/homeRooms.test.ts.)
 */
closeContextsAfterEach();

const home = (page: Page) => page.evaluate(() => window.__game!.getHome());
const room = (page: Page) => page.evaluate(() => window.__game!.getInside());
const money = (page: Page) => page.evaluate(async () => (await window.__game!.getState()).treasury);
const down = (page: Page) => page.evaluate(() => window.__game!.street.now());
const select = (page: Page, id: number) =>
  page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
const middle = async (page: Page, id: string) => {
  const b = (await page.getByTestId(id).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** The room is open, and its picture is drawn. */
async function inside(page: Page, door: number): Promise<void> {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect.poll(async () => (await room(page))?.door).toBe(door);
}
const lamp = async (page: Page) => (await room(page))!.things.find((t) => t.kind === 'lamp');
/** What the city itself has in the house. */
const kept = async (page: Page) => (await home(page)).house!.home.things.map((t) => t.kind).sort();

for (const orient of ['landscape', 'portrait'] as const) {
  const held = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
    test.beforeEach(({ page }) => insets(page, held.insets));

    test(`a present from the town, a slide, and a lamp by the thumb (${orient})`, async ({ page }) => {
      test.setTimeout(500_000);
      const errs = watchErrors(page);
      const town = mayorTown(60_000);
      const site = homeSite(Sim.fromSave(decodeSave(new Uint8Array(town))));
      await openTown(page, town, false);
      await expect(page.getByTestId('home-gift')).toContainText('leans a bit', { timeout: 90_000 });
      await nothingCovered(page, 'the present’s card');
      await page.getByTestId('home-choose').tap();
      await expect(page.getByTestId('home-gift')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => window.__game!.getTools().place.def)).toBe('mayorhouse');
      const finger = await fingers(page);
      await page.evaluate(({ x, z }) => window.__game!.setCamera({ x, z, distance: 260, yaw: 0.4, tilt: 0.8 }), site); // prettier-ignore
      await expect
        .poll(async () => {
          const at = await page.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), site);
          return Math.hypot(at.x - held.use.viewport.width / 2, at.y - held.use.viewport.height / 2);
        })
        .toBeLessThan(120);
      const before = await money(page);
      await finger.tap(await page.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), site));
      await answerTap(page, /./);
      await expect.poll(async () => !!(await home(page)).house).toBe(true);
      expect(await money(page)).toBe(before);

      // Its card comes up by itself: the slide, for what it says.
      const slide = page.getByTestId('home-slide');
      await expect(slide).toHaveText(`$${HOME.costs.slide.toLocaleString('en-US')}`);
      expect((await slide.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await slide.tap();
      await expect(page.getByTestId('home-has-slide')).toBeVisible();
      expect(await money(page)).toBe(before - HOME.costs.slide);

      // Upstairs, a lamp: out of the tray with a tap, across the room with a thumb, turned, and sold.
      await page.getByTestId('inspector-inside').tap();
      await inside(page, 0);
      await page.getByTestId('inside-next').tap();
      await inside(page, 1);
      await page.getByTestId('inside-arrange').tap();
      const tray = page.getByTestId('furnish-tray');
      await expect(tray).toBeVisible();
      await nothingCovered(page, 'the tray');
      const was = await kept(page);
      await page.getByTestId('furnish-lamp').tap();
      await expect.poll(() => kept(page)).toEqual([...was, 'lamp'].sort());
      await expect.poll(async () => (await lamp(page))?.n ?? -1).toBeGreaterThan(0);
      const [x, y] = (await lamp(page))!.at;
      const from = (await lamp(page))!;
      const pad = (await page.getByTestId('furnish-pad').boundingBox())!;
      const there = { x: pad.x + x, y: pad.y + y };
      await finger.drag([there, { x: there.x + 60, y: there.y + 45 }], 20);
      const at = async () => {
        const t = (await home(page)).house!.home.things.find((t) => t.kind === 'lamp')!;
        return [t.x, t.z];
      };
      await expect.poll(at).not.toEqual([from.x, from.z]);
      const { turn } = (await home(page)).house!.home.things.find((t) => t.kind === 'lamp')!;
      const again = (await lamp(page))!.at;
      await finger.tap({ x: pad.x + again[0], y: pad.y + again[1] });
      const turned = async () => (await home(page)).house!.home.things.find((t) => t.kind === 'lamp')!.turn;
      await expect.poll(turned).toBe((turn + 1) % 4);
      const last = (await lamp(page))!.at;
      await finger.drag([{ x: pad.x + last[0], y: pad.y + last[1] }, await middle(page, 'furnish-tray')], 24);
      await expect.poll(() => kept(page)).toEqual(was);
      await page.getByTestId('furnish-done').tap();
      await expect(tray).toHaveCount(0);

      // And out by the window: somebody goes down it, and the city is back.
      const mouth = (await room(page))!.toys.find((t) => t.name === 'the slide')!;
      await page.touchscreen.tap(mouth.x, mouth.y);
      await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 20_000 });
      await expect.poll(async () => (await home(page)).shown?.rider, { timeout: 20_000 }).toBe(true);
      await expect.poll(async () => (await home(page)).shown?.rider, { timeout: 30_000 }).toBe(false);
      errs.check();
    });
  });
}

const done = (c: number): Command[] => [
  { type: 'homeDo', civic: c, work: 'slide' },
  { type: 'homeDo', civic: c, work: 'pond' },
];

test('two friends: the bell, a duck for whoever rings it, and the way to the door', async ({ browser }) => {
  test.setTimeout(900_000);
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  await openTown(ada, mayorTown(200_000, done), false);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = (await net(ada))!;
  const sam = await player(browser, 'Sam', 3, true);
  errs.push(watchErrors(sam));
  await settings(sam, { streetCard: true });
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  await expect.poll(async () => (await home(sam)).house?.home.ducks.length, { timeout: 60_000 }).toBe(0);
  await select(sam, (await home(sam)).house!.id);
  await sam.getByTestId('home-ring').tap();
  const card = ada.getByTestId('home-bell');
  await expect(card).toContainText('Sam is at the mayor’s door, with a duck', { timeout: 30_000 });
  expect((await home(sam)).caller).toBeNull();
  for (const p of [ada, sam]) {
    await expect.poll(async () => (await home(p)).house!.home.ducks.length).toBe(1);
    // Three of the pond's own, and his, which has a hat on.
    await expect.poll(async () => (await home(p)).shown, { timeout: 60_000 }).toMatchObject({ ducks: 4, hats: 1 }); // prettier-ignore
  }
  await ada.getByTestId('home-answer').click();
  await expect.poll(async () => (await down(ada))?.phase, { timeout: 240_000 }).toBe('on');
  await expect(ada.getByTestId('street-offer')).toHaveText(/Ring the bell/, { timeout: 60_000 });
  for (const e of errs) e.check();
});
