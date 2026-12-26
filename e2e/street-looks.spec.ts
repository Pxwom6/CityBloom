import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  buildTownViaApi,
  clickMain,
  closeContextsAfterEach,
  newContext,
  openGame,
  watchErrors,
} from './helpers';
import { insets, ownersPhone, phoneProblems, touches } from './phone';

/**
 * Your own person (Step Inside, docs/plans/street-looks.md): the wardrobe by thumb on a phone held sideways, out of the
 * street, a shop's mirror and the menu; and two players in one street who see each other in what they chose.
 * (Cleaning, saving, and every thing on both bodies: tests/streetLooks.test.ts.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');
const UPRIGHT = ownersPhone('portrait');

async function player(browser: Browser, name: string, color: number, as: typeof PHONE | null, plain = {}) {
  // (No service worker: in WebKit it hands out the style sheets before the notch is written into them.)
  const ctx = await newContext(
    browser,
    as ? { ...as.use, serviceWorkers: 'block' } : { viewport: { width: 1000, height: 640 } },
  );
  await ctx.addInitScript(
    ([n, c, more]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      const mine = {
        ...{ tips: false, graphicsChecked: true, quality: 'low', shadows: false, reportsNotice: true },
        ...{ roomIntro: true, streetCard: true, drawDistance: 'near' },
      };
      localStorage.setItem(key, JSON.stringify({ ...s, ...mine, ...more }));
    },
    [name, color, plain] as const,
  );
  const page = await ctx.newPage();
  if (as) await insets(page, as.insets);
  return { page, ...watchErrors(page) };
}

const SLOTS =
  'skin hair hairDye face hat hatDye top topDye trim legs legsDye shoes shoeDye back backDye suit suitDye'.split(
    ' ',
  );
const look = (page: Page) => page.evaluate(() => window.__game!.street.look());
/** One thing they have on, by its place on the shelf. */
const has = async (page: Page, slot: string) => (await look(page)).list[SLOTS.indexOf(slot)];
const down = async (page: Page, z: number, x = 200) => {
  await page.evaluate(([x, z]) => window.__game!.street.goDown({ x: x!, z: z! }), [x, z]);
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.street.now()))?.phase, { timeout: 240_000 })
    .toBe('on');
};
const highway = async (page: Page) =>
  (await page.evaluate(() => window.__game!.getState())).highwayZ as number;

/** The wardrobe is there, drawn, and every button in it can be pressed where it is. */
async function wardrobe(page: Page, edge: { left: number; right: number; top: number }): Promise<void> {
  await expect(page.getByTestId('wardrobe')).toHaveAttribute('data-ready', '', { timeout: 60_000 });
  expect(await phoneProblems(page, '[data-testid=wardrobe]')).toEqual([]);
  const { width } = page.viewportSize()!;
  for (const id of ['wardrobe-you', 'wardrobe-suits', 'wardrobe-dice', 'wardrobe-done']) {
    const b = (await page.getByTestId(id).boundingBox())!;
    expect(b.x, id).toBeGreaterThanOrEqual(edge.left - 1);
    expect(b.x + b.width, id).toBeLessThanOrEqual(width - edge.right + 1);
    expect(b.y, id).toBeGreaterThanOrEqual(edge.top - 1);
  }
}
/** The cards' pictures have been drawn: each has something in it. */
const drawn = (page: Page) =>
  expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.querySelectorAll<HTMLCanvasElement>('.wr-cards canvas')].every((c) => {
            if (!c.width) return false;
            const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
            let n = 0;
            for (let i = 3; i < d.length; i += 64) if (d[i]! > 200) n++;
            return n > 20;
          }),
        ),
      { timeout: 60_000 },
    )
    .toBe(true);

test('a person of one’s own, by thumb: the street, a mirror, and at the wheel', async ({ browser }) => {
  test.setTimeout(600_000);
  const { page, check } = await player(browser, 'Sam', 3, PHONE);
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await openGame(page, '&seed=port&preset=river&name=Lookford');
  await buildTownViaApi(page);
  await down(page, (await highway(page)) + 9);
  const part = () => asked.filter((u) => /\/wardrobe-/.test(u)).length;
  expect(part(), 'the wardrobe comes when it is opened').toBe(0);
  expect((await look(page)).plain).toBe(true);
  expect((await look(page)).worn!.list).toEqual((await look(page)).list);

  await page.getByTestId('street-look').tap();
  await wardrobe(page, PHONE.insets);
  expect(part()).toBeGreaterThan(0);
  await page.getByTestId('wardrobe-hats').tap();
  await drawn(page);
  await page.getByTestId('look-hat-duck').tap();
  await expect(page.getByTestId('look-hat-duck')).toHaveAttribute('aria-pressed', 'true');
  expect(await has(page, 'hat')).toBe(22);
  // Yellow, as ducks are, until somebody says otherwise.
  expect(await has(page, 'hatDye')).toBe(0);
  await page.getByTestId('dye-hatDye-8').tap();
  expect(await has(page, 'hatDye')).toBe(8);

  // A top with a second colour has two to choose.
  await page.getByTestId('wardrobe-tops').tap();
  await page.getByTestId('look-top-stripes').tap();
  await page.getByTestId('wardrobe-trim').tap();
  await page.getByTestId('dye-trim-1').tap();
  expect([await has(page, 'top'), await has(page, 'trim')]).toEqual([3, 1]);
  await page.getByTestId('wardrobe-you').tap();
  await page.getByTestId('dye-skin-9').tap();
  await page.getByTestId('look-face-freckles').tap();
  expect([await has(page, 'skin'), await has(page, 'face')]).toEqual([9, 1]);

  // Into a costume and out of it again: the duck was only put aside.
  await page.getByTestId('wardrobe-suits').tap();
  await drawn(page);
  await page.getByTestId('look-suit-dino').tap();
  expect([await has(page, 'suit'), await has(page, 'hat')]).toEqual([2, 0]);
  await page.getByTestId('look-suit-none').tap();
  expect([await has(page, 'suit'), await has(page, 'hat')]).toEqual([0, 22]);
  const chosen = (await look(page)).list;
  // The dice, and one step back from them.
  await page.getByTestId('wardrobe-dice').tap();
  await expect.poll(async () => (await look(page)).list).not.toEqual(chosen);
  expect(await has(page, 'skin'), 'whose skin it is isn’t for the dice').toBe(9);
  await page.getByTestId('wardrobe-undo').tap();
  await expect.poll(async () => (await look(page)).list).toEqual(chosen);
  // Kept on the device at once, as numbers and nothing else.
  expect(await page.evaluate(() => localStorage.getItem('citybloom.look'))).toBe(JSON.stringify(chosen));

  // The phone's Back shuts the wardrobe, not the street; and there they stand in it.
  await page.goBack();
  await expect(page.getByTestId('wardrobe')).toHaveCount(0);
  await expect.poll(async () => (await look(page)).worn!.list).toEqual(chosen);
  expect(await page.evaluate(() => window.__game!.street.now()!.phase)).toBe('on');

  // At the wheel, the duck sticks out of the roof.
  await page.getByTestId('street-act').tap();
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.street.now()))!.act, { timeout: 30_000 })
    .not.toBe('call');
  if (!(await page.evaluate(() => window.__game!.street.now()))!.car)
    await page.getByTestId('street-act').tap();
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.street.now()))!.car, { timeout: 30_000 })
    .not.toBeNull();
  expect((await look(page)).worn!.crown).toBeGreaterThan(2.1);
  await page.getByTestId('street-up').tap();
  await expect.poll(() => page.evaluate(() => window.__game!.street.now())).toBeNull();

  // In a hat shop, the mirror.
  await page.evaluate(() => window.__game!.goInside({ design: 'C021-3' }));
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  const hand = async () => (await page.evaluate(() => window.__game!.getInside()))?.hand;
  // By the stick: to the wall on the right, and along it until it hangs before them.
  const send = await touches(page);
  const [x, y] = [150, 300];
  for (const [dx, dy, steps] of [
    [50, -8, 8],
    [34, -40, 30],
  ] as const) {
    if ((await hand()) === 'Change clothes') break;
    await send('touchStart', [{ x, y, id: 1 }]);
    await send('touchMove', [{ x: x + dx, y: y + dy, id: 1 }]);
    for (let k = 0; k < steps && (await hand()) !== 'Change clothes'; k++) await page.waitForTimeout(120);
    await send('touchEnd', []);
  }
  expect(await hand()).toBe('Change clothes');
  await page.getByTestId('inside-act').tap();
  await wardrobe(page, PHONE.insets);
  await page.getByTestId('wardrobe-back').tap();
  await page.getByTestId('look-back-wings').tap();
  await page.getByTestId('wardrobe-done').tap();
  await expect(page.getByTestId('wardrobe')).toHaveCount(0);
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open');
  expect(await has(page, 'back')).toBe(3);
  await page.getByTestId('inside-out').tap();

  await expect(page.getByTestId('inside')).toHaveCount(0);
  check();
});

test('from the menu, upright, beside one’s name', async ({ browser }) => {
  test.setTimeout(300_000);
  const { page, check } = await player(browser, 'Sam', 3, UPRIGHT);
  await page.goto('./');
  await clickMain(page, 'main-friends', { timeout: 120_000, tap: true });
  await page.getByTestId('friends-you').tap();
  await page.getByTestId('friends-look').tap();
  await wardrobe(page, UPRIGHT.insets);
  await page.getByTestId('wardrobe-hair').tap();
  await drawn(page);
  await page.getByTestId('look-hair-afro').tap();
  await page.getByTestId('dye-hairDye-10').tap();
  await page.getByTestId('wardrobe-done').tap();
  await expect(page.getByTestId('wardrobe')).toHaveCount(0);
  // Still where they were, and still themselves after a reload.
  await expect(page.getByTestId('friends-look')).toBeVisible();
  const kept = await page.evaluate(() => localStorage.getItem('citybloom.look'));
  expect(JSON.parse(kept!).slice(0, 3)).toEqual([3, 7, 10]);
  check();
});

test('two players see each other in what they chose', async ({ browser }) => {
  test.setTimeout(900_000);
  const a = await player(browser, 'Ada', 0, null);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Matesbury');
  await buildTownViaApi(ada);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  const playing = (page: Page) =>
    expect
      .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
        timeout: 120_000,
      })
      .toBe('playing');
  await playing(ada);
  await ada.getByTestId('speed-0').click();
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  const b = await player(browser, 'Sam', 3, PHONE);
  const sam = b.page;
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  const seen = async (page: Page) =>
    (await page.evaluate(() => window.__game!.street.mates()))?.friends[0]?.look ?? null;

  // Sam is a penguin in a top hat before he goes down; Ada is as everybody was.
  const z = (await highway(ada)) + 9;
  const penguin = [4, 5, 7, 2, 7, 0, 0, 0, 17, 0, 9, 0, 0, 1, 0, 4, 0];
  await sam.evaluate((l) => window.__game!.street.look(l), penguin);
  await down(sam, z);
  await down(ada, z, 212);
  await expect.poll(() => seen(ada), { timeout: 60_000 }).toEqual(penguin);
  await expect.poll(() => seen(sam), { timeout: 60_000 }).toEqual((await look(ada)).list);
  expect((await look(ada)).plain).toBe(true);

  // Ada changes there and then, by keys: Sam sees it within a moment. Nobody walks off meanwhile.
  const at = await ada.evaluate(() => window.__game!.street.now()!.x);
  await ada.keyboard.press('KeyC');
  await expect(ada.getByTestId('wardrobe')).toHaveAttribute('data-ready', '', { timeout: 60_000 });
  await ada.keyboard.down('KeyD');
  await ada.getByTestId('wardrobe-hats').click();
  await ada.getByTestId('look-hat-pumpkin').click();
  await ada.keyboard.up('KeyD');
  await ada.keyboard.press('Escape');
  await expect(ada.getByTestId('wardrobe')).toHaveCount(0);
  // (The space bar jumps again: it doesn't press the button they came by.)
  await ada.keyboard.press('Space');
  await expect.poll(async () => (await seen(sam))?.[4], { timeout: 60_000 }).toBe(23);
  await expect(ada.getByTestId('wardrobe')).toHaveCount(0);
  expect(await ada.evaluate(() => window.__game!.street.now()!.x)).toBeCloseTo(at, 1);
  // Two in the same things are still told apart: each name in its own colour.
  await ada.evaluate((l) => window.__game!.street.look(l), penguin);
  await expect.poll(() => seen(sam), { timeout: 60_000 }).toEqual(penguin);
  const tag = (page: Page) => page.evaluate(() => window.__game!.street.mates()!.tags);
  await expect.poll(async () => JSON.stringify(await tag(sam)), { timeout: 60_000 }).toContain('Ada');
  await expect.poll(async () => JSON.stringify(await tag(ada)), { timeout: 60_000 }).toContain('Sam');
  // The two cities are still the same one.
  const hashes = () => Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
  await expect.poll(async () => new Set(await hashes()).size, { timeout: 60_000 }).toBe(1);
  a.check();
  b.check();
});
