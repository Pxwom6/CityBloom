import { expect, test, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, ownersPhone, touches } from './phone';

/**
 * No tap in a room is lost without a word (docs/plans/lost-tap.md), with real fingers on two phones held sideways: on the
 * see-saw where a chair stands behind it, beside a thumb that rests on the glass, on a lamp both reach for at once, and
 * high on a wall. (Every way there is, without a browser: tests/inside/lostTap.test.ts.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');
type Spot = [x: number, y: number];

async function player(browser: Browser, name: string, color: number) {
  const ctx = await newContext(browser, { ...PHONE.use, serviceWorkers: 'block' });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      localStorage.setItem('citybloom.insideTold', '1');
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
const room = async (page: Page, at: Spot[] = []) =>
  (await page.evaluate((at) => window.__game!.getInside(at), at))!;
const goIn = (page: Page, design: string, at: number) =>
  page.evaluate(([design, at]) => window.__game!.goInside({ design, at }), [design, at] as const);
const isIn = async (page: Page) => {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 90_000 });
  await expect.poll(async () => (await room(page)).view.frames, { timeout: 60_000 }).toBeGreaterThan(8);
};
const goOut = async (page: Page) => {
  await page.evaluate(() => window.__game!.comeOut());
  await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
};
const still = async (page: Page) => {
  let last = '';
  await expect
    .poll(async () => {
      const { you, toys, friends } = await room(page);
      const now = [you.x, you.z, toys[0]!.x, toys[0]!.y, ...friends.flatMap((f) => [f.x, f.z])]
        .map((n) => n.toFixed(2))
        .join();
      const same = now === last;
      last = now;
      return same;
    })
    .toBe(true);
};
const on = async (page: Page, i: number) => (await room(page)).toys[i]!.on;
/** Whether nothing lies over the picture there: no button, no plate. */
const bareAt = (page: Page, at: Spot[]) =>
  page.evaluate((at) => at.map(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.ins-canvas')), at);
/** Spots of a toy that a finger is really on, and that nothing lies over. (Whole ones: a browser's taps are, and at an edge a
 *  part of one is the difference between a toy and its neighbour.) */
const spotsOf = async (page: Page, i: number, step = 4): Promise<Spot[]> => {
  const { toys, free } = await room(page);
  const at: Spot[] = [];
  for (const [l, t, r, b] of toys[i]!.spots)
    for (let y = Math.max(t, free.y + 2); y < Math.min(b, free.y + free.h - 2); y += step)
      for (let x = Math.max(l, free.x + 2); x < Math.min(r, free.x + free.w - 2); x += step)
        at.push([Math.round(x), Math.round(y)]);
  const { under } = await room(page, at);
  const clear = await bareAt(page, at);
  return at.filter((_, k) => under[k] === i && clear[k]);
};

test('a tap in a room counts on both pages, or it is said why not', async ({ browser }) => {
  test.setTimeout(900_000);
  const a = await player(browser, 'Ada', 0);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Adaville');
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

  await test.step('on the see-saw, though a chair stands behind it', async () => {
    // (Whoever is in first stands before it, and what is left of it for the other's finger is by the chair.)
    await goIn(ada, 'R003-3', 1);
    await isIn(ada);
    await goIn(sam, 'R003-3', 1);
    await isIn(sam);
    for (const p of [ada, sam])
      await expect
        .poll(async () => (await room(p)).friends[0]?.state ?? null, { timeout: 60_000 })
        .toBe('in');
    const that = (await room(sam)).toys.findIndex((t) => t.name === 'that end of the see-saw');
    let tried = 0;
    for (let k = 0; k < 4; k++) {
      await still(sam);
      const { seats, toys } = await room(sam);
      const [l, t, r, b] = toys[that]!.spots[0]!;
      const off = ([x, y]: Spot, s: { x: number; y: number }) => Math.hypot(s.x - x, s.y - y);
      // (A seat is said to be where its words hang; a tap counts from the cushion, so much lower on this screen.)
      const chair = (s: Spot) =>
        Math.min(...seats.filter((q) => !q.taken).map((q) => off(s, { x: q.x, y: q.y + 9 })));
      const its = await spotsOf(sam, that);
      const { found } = await room(sam, its);
      const near = its
        .filter(
          (s, k) =>
            found[k] === that && chair(s) > 13 && chair(s) < off(s, { x: (l + r) / 2, y: (t + b) / 2 }),
        )
        .sort((p, q) => chair(p) - chair(q));
      const at = near[k] ?? its.find((_, k) => found[k] === that);
      expect(at, 'a spot of it for a finger').toBeDefined();
      const what = `tap ${k} at ${at!.map(Math.round).join()}, ${chair(at!).toFixed()} px from a chair`;
      if (near[k] && chair(near[k]) < 26) tried++;
      await sam.touchscreen.tap(...at!);
      for (const p of [sam, ada])
        await expect.poll(() => on(p, that), { timeout: 4000, intervals: [40], message: what }).toBe(true);
      expect((await room(sam)).doing, what).not.toBe('sit');
      for (const p of [sam, ada]) await expect.poll(() => on(p, that), { timeout: 20_000 }).toBe(false);
    }
    expect(tried, 'taps by the chair').toBeGreaterThan(0);
  });

  await test.step('on a lamp both reach for at once: it is lit', async () => {
    const lamp = (await room(ada)).toys.findIndex((t) => t.name === 'lamp');
    const at = async (p: Page) => {
      const its = await spotsOf(p, lamp, 2);
      return its[(await room(p, its)).found.indexOf(lamp)]!;
    };
    const [hers, his] = [await at(ada), await at(sam)];
    const was = await on(ada, lamp);
    await Promise.all([ada.touchscreen.tap(...hers), sam.touchscreen.tap(...his)]);
    // (As far apart as two pages on one computer are: either it was at once, or the second had time to see the first.)
    await ada.waitForTimeout(1500);
    const now = await Promise.all([ada, sam].map((p) => on(p, lamp)));
    expect(now[0], 'the same for both').toBe(now[1]);
    test.info().annotations.push({ type: 'lamp', description: `${was} to ${now[0]}` });
  });

  await test.step('beside a thumb that rests on the glass', async () => {
    await goOut(ada);
    const toy = (await room(sam)).toys.findIndex((t) => t.name === 'gnome');
    await still(sam);
    const its = await spotsOf(sam, toy, 2);
    const [x, y] = its[(await room(sam, its)).found.indexOf(toy)]!;
    const send = await touches(sam);
    const { width, height } = sam.viewportSize()!;
    const thumb = { id: 1, x: width * 0.25, y: height * 0.55 };
    const was = await on(sam, toy);
    await send('touchStart', [thumb]);
    await sam.waitForTimeout(400);
    const finger = { id: 2, x, y };
    await send('touchStart', [thumb, finger]);
    await send('touchEnd', [finger]);
    await expect.poll(() => on(sam, toy), { intervals: [40] }).toBe(!was);
    // And the thumb walks on from where it lay.
    const from = (await room(sam)).you;
    await send('touchMove', [{ ...thumb, y: thumb.y - 30 }]);
    await send('touchMove', [{ ...thumb, y: thumb.y - 60 }]);
    await expect
      .poll(async () => {
        const { you } = await room(sam);
        return Math.hypot(you.x - from.x, you.z - from.z);
      })
      .toBeGreaterThan(0.3);
    await send('touchEnd', []);
  });

  await test.step('high on a wall: they walk to the foot of it', async () => {
    await still(sam);
    const { free } = await room(sam);
    /** The highest spot of each column that a tap walks from: on the wall there, if one stands. */
    const at: Spot[] = [];
    for (let x = free.x + 20; x < free.x + free.w - 20; x += 24)
      for (let y = free.y + 2; y < free.y + free.h / 2; y += 8) at.push([Math.round(x), Math.round(y)]);
    const [{ found, to, seats, people }, clear] = [await room(sam, at), await bareAt(sam, at)];
    const high = at.flatMap((s, k) => {
      const near = [...seats, ...people].some((q) => Math.hypot(q.x - s[0], q.y - s[1]) < 48);
      const first = at.findIndex(([x], n) => x === s[0] && to[n]) === k;
      return first && found[k] === -1 && clear[k] && !near ? [{ s, to: to[k]! }] : [];
    });
    expect(high.length, 'bare wall').toBeGreaterThan(1);
    for (const { s, to } of [high[0]!, high.at(-1)!]) {
      const off = async () => {
        const { you } = await room(sam);
        return Math.hypot(you.x - to[0], you.z - to[1]);
      };
      const was = await off();
      await sam.touchscreen.tap(...s);
      await expect
        .poll(off, { message: `from a tap at ${s.join()}`, timeout: 20_000 })
        .toBeLessThan(Math.max(0.6, was - 0.5));
      await still(sam);
    }
  });
  a.check();
  b.check();
});
