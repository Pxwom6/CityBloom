import { expect, test, type Page } from '@playwright/test';
import { decodeSave } from '../src/client/saves';
import { TIPS } from '../src/client/tutorial';
import { HOME } from '../src/data/home';
import { HOME_KIND } from '../src/data/homeThings';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { homeSite } from '../tests/homeTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { mayorTown } from './mayorTown';
import { answerTap, fingers, insets, nothingCovered, ownersPhone, type Orient } from './phone';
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
const other = (o: Orient): Orient => (o === 'landscape' ? 'portrait' : 'landscape');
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
      // (The card is for whoever has tips on; every tip there is has been read, so nothing else comes up.)
      await openTown(page, town, false, { tips: true, seenTips: TIPS.map((t) => t.id) });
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
      // It is looked at with nothing over it; and back on the house's card it is theirs.
      const fresh = page.getByTestId('home-new');
      await expect(fresh).toContainText('slide is up');
      await expect(page.getByTestId('home-works')).toHaveCount(0);
      expect(await money(page)).toBe(before - HOME.costs.slide);
      await nothingCovered(page, 'the card of what is new');
      await page.getByTestId('home-next').tap();
      await expect(fresh).toHaveCount(0);
      await expect(page.getByTestId('home-has-slide')).toBeVisible();

      // Upstairs, a lamp: out of the tray with a tap, across the room with a thumb, turned, and sold.
      await page.getByTestId('inspector-inside').tap();
      await inside(page, 0);
      await page.getByTestId('inside-next').tap();
      await inside(page, 1);
      await page.getByTestId('inside-arrange').tap();
      const tray = page.getByTestId('furnish-tray');
      await expect(tray).toBeVisible();
      await nothingCovered(page, 'the tray');
      // The whole room is in what the tray leaves of the screen, wherever its owner stood.
      await expect
        .poll(async () => {
          const box = (await tray.boundingBox())!;
          const left = (await page.getByTestId('furnish-done').boundingBox())!.x;
          // (Upright the tray lies along the foot: the room has the whole width.)
          const right = box.y > 200 ? page.viewportSize()!.width - left : box.x;
          return Math.abs((await room(page))!.mid.x - (left + right) / 2);
        })
        .toBeLessThan(30);
      // The phone is turned with the tray out, and back again: the room has all of what is left each time. (The margins of
      // the new side come a moment after its shape. Then the room was as big as a stamp, until the tray was put away.)
      for (const side of [other(orient), orient]) {
        const { use, insets: margin } = ownersPhone(side);
        await page.setViewportSize(use.viewport);
        await page.evaluate(async (margin) => {
          const frame = () => new Promise((r) => requestAnimationFrame(r));
          await frame();
          await frame();
          const room = document.querySelector<HTMLElement>('.ins')!;
          for (const [k, v] of Object.entries(margin))
            room.style.setProperty(`--in-${k}`, `${Math.max(8, v)}px`);
          await frame();
          await frame();
        }, margin);
        const [box, d] = [
          (await tray.boundingBox())!,
          (await page.getByTestId('furnish-done').boundingBox())!,
        ];
        const { mid } = (await room(page))!;
        const off = side === 'portrait' ? mid.y - (d.y + d.height + box.y) / 2 : mid.x - (d.x + box.x) / 2;
        expect(Math.abs(off), side).toBeLessThan(40);
      }
      const was = await kept(page);
      // (Two quick taps, as many people do everything: one lamp, once paid for.)
      const purse = await money(page);
      await page.getByTestId('furnish-lamp').evaluate((tile) => {
        const { x, y, width, height } = tile.getBoundingClientRect();
        const at = { clientX: x + width / 2, clientY: y + height / 2, bubbles: true, isPrimary: true };
        for (let k = 0; k < 2; k++) {
          for (const type of ['pointerdown', 'pointerup'])
            tile.dispatchEvent(new PointerEvent(type, { ...at, pointerId: 77, pointerType: 'touch' }));
          (tile as HTMLElement).click();
        }
      });
      await expect.poll(() => kept(page)).toEqual([...was, 'lamp'].sort());
      expect(await money(page)).toBe(purse - HOME_KIND.get('lamp')!.cost);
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
      // (Where it is once the room has its own place on the screen again.)
      const mouth = async () => {
        const { x, y } = (await room(page))!.toys.find((t) => t.name === 'the slide')!;
        return { x, y };
      };
      await expect(async () => {
        const at = await mouth();
        // (Held upright a room is wider than the screen: a few steps towards it, and the picture comes along.)
        // (On bare floor: a tap on the slide's own foot is a tap on the slide, and they would be gone already.)
        if (at.x < 40) {
          const spots = [90, 120, 150, 180, 210, 240, 270].map((d): [number, number] => [40, at.y + d]);
          const found = await page.evaluate((spots) => window.__game!.getInside(spots)!.found, spots);
          const [x, y] = spots[found.indexOf(-1)]!;
          await finger.tap({ x, y });
        }
        await page.waitForTimeout(300);
        expect(at.x).toBeGreaterThanOrEqual(40);
        expect(await mouth()).toEqual(at);
      }).toPass({ timeout: 40_000 });
      await finger.tap(await mouth());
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

test('on foot, by keys: the bell, in by the door, and out by the window into the pond', async ({ page }) => {
  test.setTimeout(500_000);
  const errs = watchErrors(page);
  await openTown(page, mayorTown(200_000, done), false);
  const { id } = (await home(page)).house!;
  await page.evaluate(() => window.__game!.street.game().home.answer(true));
  await expect.poll(async () => (await down(page))?.phase, { timeout: 120_000 }).toBe('on');
  await expect(page.getByTestId('street-offer')).toHaveText(/Ring the bell/, { timeout: 60_000 });
  await page.keyboard.press('KeyG');
  // (Nobody else is about: nobody comes, and it isn't offered again to whoever stands there.)
  await expect(page.getByText('Nobody is in. You’re out here.')).toBeVisible();
  await expect.poll(async () => (await down(page))?.offer?.label).not.toBe('Ring the bell');
  expect((await home(page)).house!.home.ducks).toEqual([]);
  // Up to its own door, and in.
  const door = await page.evaluate((id) => {
    const d = window.__game!.street.doors(60, 3).find((d) => d.kind === 'civic' && d.id === id)!;
    window.__game!.street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1);
    return d;
  }, id);
  await page.keyboard.down('KeyW');
  await expect
    .poll(
      async () => {
        const at = (await down(page))!;
        return Math.hypot(at.x - door.x, at.z - door.z) < 2.6 ? at.offer?.label : null;
      },
      { timeout: 60_000 },
    )
    .toBe('Go in')
    .finally(() => page.keyboard.up('KeyW'));
  await page.keyboard.press('KeyG');
  await inside(page, 0);
  await page.getByTestId('inside-next').click();
  await inside(page, 1);
  const mouth = (await room(page))!.toys.find((t) => t.name === 'the slide')!;
  await page.mouse.click(mouth.x, mouth.y);
  await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await down(page))?.indoors, { timeout: 30_000 }).toBe('out');
  // In the pond: as far from the door as that is, and able to walk out of it.
  const { x, z, y } = (await down(page))!;
  expect(Math.hypot(x - door.x, z - door.z)).toBeGreaterThan(8);
  expect(Math.abs(y - (await home(page)).house!.y)).toBeLessThan(0.6);
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => Math.hypot((await down(page))!.x - x, (await down(page))!.z - z), { timeout: 30_000 })
    .toBeGreaterThan(4)
    .finally(() => page.keyboard.up('KeyW'));
  errs.check();
});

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
  for (const p of [ada, sam]) p.setDefaultTimeout(60_000);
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
    const { x, z } = (await home(p)).house!;
    await p.evaluate(({ x, z }) => window.__game!.setCamera({ x, z, distance: 120, yaw: 0.4, tilt: 0.3 }), { x, z }); // prettier-ignore
    // Three of the pond's own, and his, which has a hat on.
    await expect.poll(async () => (await home(p)).shown, { timeout: 60_000 }).toMatchObject({ ducks: 4, hats: 1 }); // prettier-ignore
  }
  await ada.getByTestId('home-answer').click();
  await expect.poll(async () => (await down(ada))?.phase, { timeout: 240_000 }).toBe('on');
  await expect(ada.getByTestId('street-offer')).toHaveText(/Ring the bell/, { timeout: 60_000 });
  for (const e of errs) e.check();
});
