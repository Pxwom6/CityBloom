import { expect, test, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  buildTownViaApi,
  clickMain,
  closeContextsAfterEach,
  newContext,
  openGame,
  watchErrors,
} from './helpers';
import { insets, ownersPhone, phoneProblems } from './phone';

/**
 * Friends in one room (docs/plans/mates-inside.md), by touch on two phones held sideways: Sam calls from a house, Ada goes in
 * after him with one tap; each sees the other walk, sit, wave and send something; a toy one starts goes for the other;
 * they dance; one phone is put away and taken up again; and Sam goes out by the door. In Chromium and in WebKit alike.
 * (Bad words, who is told what, words lost, two at one toy: relay/tests/streetRooms.test.ts, tests/inside/company.test.ts.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');
const TOWN = readFileSync('Saves/Ashton.citybloom');
/** Laurel Close, a street of houses. */
const STREET = { x: 257, z: 1401 };

async function player(browser: Browser, name: string, color: number) {
  const ctx = await newContext(browser, { ...PHONE.use, serviceWorkers: 'block' });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const mine = {
        ...{ tips: false, graphicsChecked: true, quality: 'phone', shadows: false, reportsNotice: true },
        ...{ roomIntro: true, streetCard: true, drawDistance: 'near', installOffered: true },
      };
      localStorage.setItem('citybloom.settings', JSON.stringify(mine));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  await insets(page, PHONE.insets);
  return { page, ...watchErrors(page) };
}
const playing = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
      timeout: 180_000,
    })
    .toBe('playing');
const now = (page: Page) => page.evaluate(() => window.__game!.street.now());
const room = (page: Page) => page.evaluate(() => window.__game!.getInside());
const mate = async (page: Page) => (await room(page))?.friends[0] ?? null;
const goDown = async (page: Page) => {
  await page.evaluate((s) => window.__game!.street.goDown(s), STREET);
  await expect.poll(async () => (await now(page))?.phase, { timeout: 240_000 }).toBe('on');
};
const inside = async (page: Page) => {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 90_000 });
  await expect.poll(async () => (await room(page))?.view.frames ?? 0, { timeout: 60_000 }).toBeGreaterThan(8);
};
/** How far the friend on `page` is shown from where `them` stands (m). */
const off = async (page: Page, them: Page) => {
  const [f, r] = [await mate(page), await room(them)];
  return f && r ? Math.hypot(f.x - r.you.x, f.z - r.you.z) : Infinity;
};
/** A tap somewhere on the floor that nothing lies over, clear of the chairs, some way from where they are. */
const stroll = async (page: Page) => {
  const { you, free } = (await room(page))!;
  // (The middle first: from the near edge of the floor to halfway in.)
  const spots = [0.62, 0.55, 0.75, 0.7, 0.6, 0.85, 0.8, 0.66].flatMap((v) =>
    [0.5, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.45, 0.55].map((u): [number, number] => [
      free.x + free.w * u,
      free.y + free.h * v,
    ]),
  );
  await expect(async () => {
    const { seats, found } = (await page.evaluate((at) => window.__game!.getInside(at), spots))!;
    for (const [i, [x, y]] of spots.entries()) {
      if (found[i] !== -1 || seats.some((s) => Math.hypot(s.x - x, s.y - y) < 48)) continue;
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(900);
      const at = (await room(page))!.you;
      if (Math.hypot(at.x - you.x, at.z - you.z) > 0.7) return;
    }
    throw new Error('nowhere to go');
  }).toPass({ timeout: 60_000 });
};

test('two friends meet in a room, play with its toys, dance, and one leaves', async ({ browser }) => {
  test.setTimeout(900_000);
  const a = await player(browser, 'Ada', 0);
  const ada = a.page;
  await ada.goto('./');
  await clickMain(ada, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    ada.waitForURL(/\?load=/),
    ada
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: TOWN }),
  ]);
  await ada.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').tap();
  await playing(ada);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  const b = await player(browser, 'Sam', 3);
  const sam = b.page;
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  for (const p of [ada, sam])
    for (let k = 0; k < 3 && (await p.evaluate(() => window.__game!.getShell().screens.length)); k++)
      await p.keyboard.press('Escape');
  const before = await ada.evaluate(() => window.__game!.hash());

  // Sam goes into a house. Ada, out in the street, sees which: over its door, in the list, and by its bell.
  await goDown(ada);
  await goDown(sam);
  const door = (await sam.evaluate(() => window.__game!.street.doors(90, 3.6))).find(
    (d) => d.kind === 'building',
  )!;
  await sam.evaluate((id) => window.__game!.goInside({ building: id }, 0), door.id);
  await inside(sam);
  const { name } = (await room(sam))!;
  await expect
    .poll(async () => (await ada.evaluate(() => window.__game!.street.mates()))?.friends[0]?.room ?? null, {
      timeout: 30_000,
    })
    .toBe(`0/${door.id}/0`);
  await ada.getByTestId('mates-chip').tap();
  await expect(ada.getByTestId('mates-panel')).toContainText(/Sam\s*in (the|a) /);
  await ada.getByTestId('mates-panel').getByRole('button', { name: 'Go in' }).waitFor();
  await ada.getByTestId('mates-chip').tap();

  // "Come here!": a card on Ada's screen, and one tap takes her to the door and in.
  await sam.getByTestId('inside-mates').tap();
  expect(await phoneProblems(sam, '[data-testid="inside"]')).toEqual([]);
  await sam.getByTestId('inside-call').tap();
  const card = ada.getByTestId('mates-called');
  await expect(card).toContainText('Sam: Come here!');
  expect(await phoneProblems(ada, '[data-testid="mates-called"]')).toEqual([]);
  await ada.getByTestId('mates-call-go').tap();
  await inside(ada);
  await expect(card).toHaveCount(0);
  expect((await room(ada))!.name).toBe(name);

  // There they are, each where the other is, by name; and nothing lies over anything.
  for (const [me, them, called] of [
    [ada, sam, 'Sam'],
    [sam, ada, 'Ada'],
  ] as const) {
    await expect.poll(async () => (await mate(me))?.state ?? null, { timeout: 30_000 }).toBe('in');
    await expect.poll(async () => (await mate(me))!.seen).toBe(1);
    await expect.poll(() => off(me, them), { timeout: 30_000 }).toBeLessThan(0.2);
    await expect(me.locator('.ins-mate')).toHaveText(called);
    expect(await phoneProblems(me, '[data-testid="inside"]')).toEqual([]);
  }

  // A walk is followed; somebody sits down, waves, and sends something.
  await stroll(sam);
  await expect.poll(() => off(ada, sam), { timeout: 30_000 }).toBeLessThan(0.2);
  await stroll(ada);
  await expect.poll(() => off(sam, ada), { timeout: 30_000 }).toBeLessThan(0.2);
  const { width, height } = PHONE.use.viewport;
  const clear = (t: { x: number; y: number }) =>
    t.x > 90 && t.x < width - 230 && t.y > 80 && t.y < height - 60;
  await expect(async () => {
    for (const s of (await room(sam))!.seats.filter((s) => !s.taken && clear(s))) {
      await sam.touchscreen.tap(s.x, s.y);
      const sat = await expect
        .poll(async () => (await room(sam))!.doing, { timeout: 7_000 })
        .toMatch(/sit|lie/)
        .then(() => true)
        .catch(() => false);
      if (sat) return;
    }
    throw new Error('nowhere to sit');
  }).toPass({ timeout: 90_000 });
  const { doing } = (await room(sam))!;
  await expect.poll(async () => (await mate(ada))!.doing).toBe(doing);
  await sam.getByTestId('inside-wave').tap();
  await expect.poll(async () => (await mate(ada))!.waving, { intervals: [60] }).toBe(true);
  await sam.getByTestId('inside-mates').tap();
  await sam.getByTestId('inside-emote-4').tap();
  await expect(ada.locator('.ins-mate .ins-emote')).toHaveText('🎉');
  await sam.getByTestId('inside-act').tap();
  await expect.poll(async () => (await mate(ada))!.doing).toBe('stand');

  // A toy Ada taps goes on Sam's page too; both at it at once, and it is the same on both.
  const isOn = async (p: Page, k: number) => (await room(p))!.toys[k]!.on;
  const toys = (await room(ada))!.toys;
  const k = toys.findIndex((t) => t.kind !== 'once' && !t.tread && clear(t));
  expect(k).toBeGreaterThanOrEqual(0);
  const was = await isOn(sam, k);
  await expect(async () => {
    const t = (await room(ada))!.toys[k]!;
    await ada.touchscreen.tap(t.x, t.y);
    await expect.poll(() => isOn(ada, k), { timeout: 2_000 }).toBe(!was);
  }).toPass({ timeout: 30_000 });
  await expect.poll(() => isOn(sam, k)).toBe(!was);
  await Promise.all(
    [ada, sam].map(async (p) => {
      const t = (await room(p))!.toys[k]!;
      await p.touchscreen.tap(t.x, t.y);
    }),
  );
  // (Whatever came of it, they agree, and go on agreeing.)
  await expect.poll(async () => (await isOn(ada, k)) === (await isOn(sam, k))).toBe(true);
  await ada.waitForTimeout(1500);
  expect(await isOn(ada, k)).toBe(await isOn(sam, k));

  // Sam dances; Ada's button asks her to; with the two of them it is a party on both phones.
  await sam.getByTestId('inside-dance').tap();
  await expect(ada.getByTestId('inside-dance')).toHaveClass(/ins-asked/);
  expect((await room(sam))!.party).toBe(0);
  await ada.getByTestId('inside-dance').tap();
  for (const p of [ada, sam])
    await expect.poll(async () => (await room(p))!.party, { timeout: 20_000 }).toBeGreaterThan(0.5);
  await sam.getByTestId('inside-dance').tap();
  await expect.poll(async () => (await room(ada))!.party, { timeout: 20_000 }).toBe(0);
  await ada.getByTestId('inside-dance').tap();

  // Sam's phone goes into his pocket: he fades out, and is back when it comes out again.
  const pocket = (hidden: boolean) =>
    sam.evaluate((hidden) => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (hidden ? 'hidden' : 'visible'),
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await pocket(true);
  await expect.poll(async () => (await mate(ada))!.state).toBe('away');
  await expect.poll(async () => (await mate(ada))!.seen).toBe(0);
  await expect(ada.locator('.ins-mate')).toHaveCSS('opacity', '0');
  await pocket(false);
  await expect.poll(async () => (await mate(ada))!.state).toBe('in');
  await expect.poll(async () => (await mate(ada))!.seen).toBe(1);

  // Ada goes on to another house; Sam, from the room he is in, goes after her.
  await ada.getByTestId('inside-out').tap();
  await expect(ada.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => await mate(sam), { timeout: 30_000 }).toBeNull();
  const next = (await ada.evaluate(() => window.__game!.street.doors(120, 3.6))).find(
    (d) => d.kind === 'building' && d.id !== door.id,
  )!;
  await ada.evaluate((id) => window.__game!.goInside({ building: id }, 0), next.id);
  await inside(ada);
  await sam.getByTestId('inside-mates').tap();
  await sam.getByTestId('inside-go-1').tap();
  await expect.poll(async () => (await mate(ada))?.state ?? null, { timeout: 90_000 }).toBe('in');
  await inside(sam);
  await expect.poll(async () => (await mate(sam))?.state ?? null, { timeout: 30_000 }).toBe('in');

  // The house catches fire while they are at one of its toys: both are out on the pavement, laughing, and neither gets in
  // again before it is out; then the room is as anybody finds it, on both phones.
  const its = (await room(ada))!.toys;
  const j = its.findIndex((t) => t.kind !== 'once' && !t.tread && clear(t));
  const first = j < 0 ? false : await isOn(sam, j);
  if (j >= 0) {
    await expect(async () => {
      const t = (await room(ada))!.toys[j]!;
      await ada.touchscreen.tap(t.x, t.y);
      await expect.poll(() => isOn(ada, j), { timeout: 2_000 }).toBe(!first);
    }).toPass({ timeout: 30_000 });
    await expect.poll(() => isOn(sam, j)).toBe(!first);
  }
  const burn = (fire: number) =>
    Promise.all(
      [ada, sam].map((p) => p.evaluate(([id, f]) => window.__game!.showFire(id!, f!), [next.id, fire])),
    );
  await burn(0.3);
  await Promise.all(
    [ada, sam].map(async (p) => {
      await expect(p.getByTestId('street-said')).toContainText('Phew, warm in there!', { timeout: 30_000 });
      await expect(p.getByTestId('inside')).toHaveCount(0);
      await expect.poll(async () => (await now(p))?.phase).toBe('on');
    }),
  );
  await expect
    .poll(async () => (await ada.evaluate(() => window.__game!.street.mates()))?.friends[0]?.room ?? null)
    .toBeNull();
  await sam.evaluate((id) => window.__game!.goInside({ building: id }, 0), next.id);
  await expect(sam.getByTestId('inside')).toContainText('Far too warm in there!');
  await sam.evaluate(() => window.__game!.comeOut());
  await expect(sam.getByTestId('inside')).toHaveCount(0);
  await burn(0);
  for (const p of [ada, sam]) {
    await p.evaluate((id) => window.__game!.goInside({ building: id }, 0), next.id);
    await inside(p);
  }
  for (const p of [ada, sam])
    await expect.poll(async () => (await mate(p))?.state ?? null, { timeout: 30_000 }).toBe('in');
  if (j >= 0) for (const p of [ada, sam]) expect(await isOn(p, j)).toBe(first);

  // Out by the button: on Ada's page he walks out of the door and is gone; his name is over no door any more.
  await sam.getByTestId('inside-out').tap();
  await expect(sam.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => await mate(ada), { timeout: 30_000 }).toBeNull();
  await expect(ada.locator('.ins-mate')).toHaveCount(0);
  await expect(ada.getByTestId('inside-dance')).toHaveCount(0);

  // The city, whose clock stands still, has heard nothing of all this.
  const speed = (await ada.evaluate(() => window.__game!.getNet()))!.speed;
  if (speed === 0) expect(await ada.evaluate(() => window.__game!.hash())).toBe(before);
  a.check();
  b.check();
});

test('a visitor in a friend’s city meets whose it is in a room of it', async ({ browser }) => {
  test.setTimeout(600_000);
  const a = await player(browser, 'Ada', 0);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Adaville');
  await buildTownViaApi(ada);
  await ada.evaluate(() => window.__game!.advance(4320));
  await ada.keyboard.press('Shift+N');
  await ada.getByTestId('region-start').click();
  const region = () => ada.evaluate(() => window.__game!.getRegion());
  await expect.poll(async () => (await region())?.state, { timeout: 120_000 }).toBe('in');
  await ada.evaluate(() => window.__game!.regionReportNow());
  await ada.keyboard.press('Shift+N');
  const { invite, slot } = (await region())!;

  const b = await player(browser, 'Sam', 3);
  const sam = b.page;
  await sam.goto(`./?visit=${invite}&city=${slot}`);
  await sam.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  const hashes = [ada, sam].map((p) => p.evaluate(() => window.__game!.hash()));
  const [hers, his] = await Promise.all(hashes);
  await sam.getByTestId('visit-walk').tap();
  await expect.poll(async () => (await now(sam))?.phase, { timeout: 240_000 }).toBe('on');
  const id = await sam.evaluate(() => window.__game!.getBuildings().find((b) => b.state === 1)!.id);
  await sam.evaluate((id) => window.__game!.goInside({ building: id }, 0), id);
  await inside(sam);

  // Ada is told he is about, and goes after him: from the street, by the list.
  await expect(ada.getByTestId('mates-guest')).toContainText('Sam', { timeout: 60_000 });
  await sam.getByTestId('inside-mates').tap();
  await sam.getByTestId('inside-call').tap();
  await ada.getByTestId('mates-call-go').tap();
  await inside(ada);
  for (const [me, them] of [
    [ada, sam],
    [sam, ada],
  ] as const) {
    await expect.poll(async () => (await mate(me))?.state ?? null, { timeout: 60_000 }).toBe('in');
    await expect.poll(() => off(me, them), { timeout: 30_000 }).toBeLessThan(0.2);
  }
  await ada.getByTestId('inside-wave').tap();
  await expect.poll(async () => (await mate(sam))!.waving, { intervals: [60] }).toBe(true);

  // He goes home: she sees him out, and neither city is any different.
  expect(await sam.evaluate(() => window.__game!.hash())).toBe(his);
  b.check();
  await sam.close();
  await expect.poll(async () => await mate(ada), { timeout: 60_000 }).toBeNull();
  expect(await ada.evaluate(() => window.__game!.hash())).toBe(hers);
  a.check();
});
