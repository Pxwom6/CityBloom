import { expect, test, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, ownersPhone } from './phone';
import { wordsAreClear } from './words';

/**
 * What two friends do together in a room (docs/plans/inside-rooms.md, "for two"), on two phones held sideways: each has a
 * part of it, by finger and by foot, and both see the whole of it at the same moment; whoever comes in on the middle
 * of it sees the rest; and it goes on to its end when one of them goes. (Every room, without a page: tests/inside/together.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');
/** So far apart may two pages have begun the same thing (ms): a word's way there, and a slow frame or two. */
const APART = 450;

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
const room = async (page: Page) => (await page.evaluate(() => window.__game!.getInside()))!;
const goIn = async (page: Page, design: string, at: number) => {
  await page.evaluate(([design, at]) => window.__game!.goInside({ design, at }), [design, at] as const);
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 90_000 });
  await expect.poll(async () => (await room(page)).view.frames, { timeout: 60_000 }).toBeGreaterThan(8);
};
const goOut = async (page: Page) => {
  await page.evaluate(() => window.__game!.comeOut());
  await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
};
const meet = async (...pages: Page[]) => {
  for (const p of pages)
    await expect.poll(async () => (await room(p)).friends[0]?.state ?? null, { timeout: 60_000 }).toBe('in');
};
/** Nobody goes anywhere any more: a finger's spot is looked for on one picture, and tapped on a later one. */
const settled = async (...pages: Page[]) => {
  let last = '';
  await expect
    .poll(
      async () => {
        const all = await Promise.all(pages.map(room));
        const now = all
          .flatMap(({ you, toys, friends }) => [
            you.x,
            you.z,
            toys[0]!.x,
            ...friends.flatMap((f) => [f.x, f.z]),
          ])
          .map((n) => n.toFixed(2))
          .join();
        const same = now === last;
        last = now;
        return same;
      },
      { intervals: [200], message: 'they stand where they came in' },
    )
    .toBe(true);
};
/** The pedals of a room, or what stands for them: the toys that go by foot and stop by themselves. */
const pedals = async (page: Page) =>
  (await room(page)).toys.flatMap((t, i) => (t.tread && t.kind === 'once' ? [i] : []));
/** A finger on it, as near its middle as it can be found by one. */
const press = async (page: Page, i: number) => {
  const { toys, free } = await room(page);
  const t = toys[i]!;
  const steps = [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92];
  // (Whole ones, as a browser's taps are: at an edge a part of one is the difference between a toy and its neighbour.)
  const at = t.spots
    .flatMap(([l, u, r, d]) =>
      steps.flatMap((a) => steps.map((b) => [l + (r - l) * a, u + (d - u) * b].map(Math.round))),
    )
    .filter(([x, y]) => x! > free.x && x! < free.x + free.w && y! > free.y && y! < free.y + free.h);
  const found = await page.evaluate((at) => window.__game!.getInside(at)!.found, at as [number, number][]);
  const k = found.indexOf(i);
  expect(k, `${t.name}: no spot of it for a finger`).toBeGreaterThanOrEqual(0);
  await page.touchscreen.tap(at[k]![0]!, at[k]![1]!);
};
/** On their own feet, by the keys, to a spot on the floor. */
const walkTo = async (page: Page, to: { x: number; z: number }, near = 0.18) => {
  const held = new Set<string>();
  const keys = async (want: string[]) => {
    for (const k of [...held].filter((k) => !want.includes(k))) {
      await page.keyboard.up(k);
      held.delete(k);
    }
    for (const k of want.filter((k) => !held.has(k))) {
      await page.keyboard.down(k);
      held.add(k);
    }
  };
  try {
    await expect(async () => {
      const { you } = await room(page);
      const [dx, dz] = [to.x - you.x, to.z - you.z];
      // (Up the picture is into the room; its left is +x.)
      await keys([
        ...(Math.abs(dz) > 0.12 ? [dz > 0 ? 'KeyW' : 'KeyS'] : []),
        ...(Math.abs(dx) > 0.12 ? [dx > 0 ? 'KeyA' : 'KeyD'] : []),
      ]);
      expect(Math.hypot(dx, dz)).toBeLessThan(near);
    }).toPass({ timeout: 40_000, intervals: [60] });
  } finally {
    await keys([]);
  }
};
/** Both pages have it going, and began it at the same moment. */
const same = async (pages: readonly Page[], i: number, what: string) => {
  let began: number[] = [];
  await expect
    .poll(async () => (began = await Promise.all(pages.map(async (p) => (await room(p)).toys[i]!.since))), {
      timeout: 6000,
      intervals: [40],
      message: what,
    })
    .not.toContain(0);
  expect(Math.max(...began) - Math.min(...began), `${what}: ${began.join()}`).toBeLessThan(APART);
};

const FOR_TWO = {
  'C103-4': 'the fish, thrown and caught',
  'R211-2': 'a smash at each end',
  'R222-2': 'both ends of the barbell',
  'R222-4': 'the ducks’ race',
  'C203-3': 'two in the boxes',
  'C202-2': 'both straws',
  C212: 'two bars',
  R113: 'two rods',
  'R112-2': 'both halves of the cat',
  'R102-2': 'two singers',
  R001: 'a huff and a puff',
  'R003-2': 'the band on two floors',
  R013: 'the red light and the green',
  'R022-3': 'yellow and blue',
  R123: 'two flamingos',
  R202: 'two buckets of sand',
  'R202-3': 'two hoops',
  'R202-4': 'the castle page and the dragon page',
  'R221-2': 'both ropes',
  R223: 'this way round and that',
  R122: 'two cans of water and a bean',
  'R203-6': 'six pigeons and a boat',
  // The shelf that any home may have one of (`insideTwo.ts`), whichever this house has.
  'R001-2': 'a crocodile and a bird',
  'R001-3': 'two slices',
  'R002-2': 'two tins and a string',
  'R003-3': 'a see-saw',
  R101: 'two hoops and a tub',
  'R012-3': 'both ends of the rope',
} as const;

test('what two do together in a room is the same for both: at once, late, and when one goes', async ({
  browser,
}, info) => {
  test.setTimeout(1_500_000);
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
  const both = [ada, sam] as const;

  let door = 1;
  for (const [design, what] of Object.entries(FOR_TWO))
    await test.step(`${design}: ${what}`, async () => {
      const at = door++;
      await Promise.all(both.map((p) => goIn(p, design, at)));
      await meet(...both);
      await settled(...both);
      const its = await pedals(ada);
      const [left, right] = [its[0]!, its[1]!];
      expect(right, 'something for each of them').toBeDefined();

      // At once, one part each.
      await Promise.all([press(ada, left), press(sam, right)]);
      await same(both, left, `${what}, Ada’s`);
      await same(both, right, `${what}, Sam’s`);
      // What they have done together is said on both pages.
      const lines = (await room(ada)).toys[left]!.both;
      if (lines.length)
        for (const p of both)
          await expect
            .poll(async () => lines.includes((await room(p)).said ?? ''), { timeout: 6000, intervals: [100] })
            .toBe(true);
      // And stands clear of it, on both.
      if (lines.length) await Promise.all(both.map((p) => wordsAreClear(p, what)));
      for (const [p, who] of [
        [ada, 'ada'],
        [sam, 'sam'],
      ] as const)
        await p.screenshot({ path: info.outputPath(`${design}-${who}.jpg`), type: 'jpeg', quality: 80 });
      // It stops by itself, for both of them.
      for (const p of both)
        await expect
          .poll(async () => (await room(p)).toys.filter((t) => t.tread && t.kind === 'once' && t.on).length, {
            timeout: 20_000,
          })
          .toBe(0);
      await Promise.all(both.map(goOut));
    });

  await test.step('by foot: each walks onto an end, and it goes up for both of them', async () => {
    const at = door++;
    await Promise.all(both.map((p) => goIn(p, 'R222-2', at)));
    await meet(...both);
    const [left, right] = (await pedals(ada)) as [number, number];
    const pad = async (i: number) => (await room(ada)).toys[i]!.pads[0]!;
    await Promise.all([walkTo(ada, await pad(left)), walkTo(sam, await pad(right))]);
    // (Whoever was there first may have to step off and on again: it is a lift for two.)
    await expect(async () => {
      for (const [p, i] of [
        [ada, left],
        [sam, right],
      ] as const) {
        const to = await pad(i);
        await walkTo(p, { x: to.x, z: to.z - 0.95 }, 0.3);
      }
      await Promise.all([walkTo(ada, await pad(left)), walkTo(sam, await pad(right))]);
      const on = await Promise.all(both.map(async (p) => (await room(p)).toys));
      expect(on.map((t) => [t[left]!.on, t[right]!.on])).toEqual([
        [true, true],
        [true, true],
      ]);
    }).toPass({ timeout: 120_000 });
    await same(both, left, 'the left end');
    await same(both, right, 'the right end');
    await Promise.all(both.map(goOut));
  });

  await test.step('late: Sam comes in on the middle of it, and stands where Ada is with it', async () => {
    const at = door++;
    await goIn(sam, 'C203-3', at);
    await goOut(sam);
    await goIn(ada, 'C203-3', at);
    const [box] = await pedals(ada);
    await press(ada, box!);
    await expect.poll(async () => (await room(ada)).toys[box!]!.on).toBe(true);
    await goIn(sam, 'C203-3', at);
    await meet(...both);
    await same(both, box!, 'the box, for whoever came late');
    // Over: Ada stays, somebody else comes in, and nothing starts for that.
    await expect.poll(async () => (await room(ada)).toys[box!]!.on, { timeout: 20_000 }).toBe(false);
    await goOut(sam);
    await goIn(sam, 'C203-3', at);
    await meet(...both);
    await sam.waitForTimeout(1500);
    expect((await room(sam)).toys[box!]!.on).toBe(false);
    await Promise.all(both.map(goOut));
  });

  await test.step('one goes in the middle: it goes on to its end for the other', async () => {
    const at = door++;
    await Promise.all(both.map((p) => goIn(p, 'R112-2', at)));
    await meet(...both);
    await settled(...both);
    const [left, right] = (await pedals(ada)) as [number, number];
    await Promise.all([press(ada, left), press(sam, right)]);
    await same(both, right, 'Sam’s half');
    const { since } = (await room(ada)).toys[right]!;
    await goOut(sam);
    await expect.poll(async () => (await room(ada)).friends.length, { timeout: 30_000 }).toBe(0);
    const still = (await room(ada)).toys[right]!;
    // (As it was going, and not from the start again.)
    if (still.on) expect(Math.abs(still.since - since)).toBeLessThan(APART);
    await expect.poll(async () => (await room(ada)).toys[right]!.on, { timeout: 20_000 }).toBe(false);
    await goOut(ada);
  });
  a.check();
  b.check();
});
