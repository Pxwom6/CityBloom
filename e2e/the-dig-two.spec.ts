import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { RIB_WORDS } from '../src/data/digs/bones';
import { DECK_WORDS } from '../src/data/digs/ship';
import { POT_WORDS } from '../src/data/digs/teapot';
import { PUSH_WORDS } from '../src/data/digs/tram';
import { pullAt } from '../src/render/dig/teapotPieces';
import { digTown } from './digTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * What is made for two in the dig (docs/plans/the-dig.md), by two real players on two phones held sideways: each does their
 * part, and both pages have the whole of it and say so. (How it feels, and every find without a page: tests/dig*.test.ts;
 * a brush in one hand and the piece free for both: the-dig.spec.ts.)
 */
closeContextsAfterEach();

type Find = 'gnomes' | 'tram' | 'bones' | 'ship' | 'teapot';
const ALL = 4095;

const seen = (page: Page) => page.evaluate(() => window.__game!.getDig());
/** All that has been said on a page since this was last asked. */
const heard = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __heard?: string[] };
    return (w.__heard ?? []).splice(0);
  });

/**
 * Ada's town, and Sam in it with her. What is down there is the city's own; for a test it is this one, dug so far, with these
 * pieces out (asked for before he comes: nobody cheats in a room).
 */
async function together(
  browser: Browser,
  find: Find,
  state: number,
  free = 0,
): Promise<{ both: readonly [Page, Page]; check: () => void }> {
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const [ada, sam] = [await player(browser, 'Ada', 0, true), await player(browser, 'Sam', 3, true)];
  const errs = [watchErrors(ada), watchErrors(sam)];
  for (const p of [ada, sam]) {
    // (They have walked before: a newcomer's thumbs are shown the way first, and the buttons come after.)
    await settings(p, { streetCard: true });
    await p.addInitScript(() => {
      const w = window as unknown as { __heard: string[] };
      w.__heard = [];
      const said = '[data-testid="street-said"], [data-testid="brush-said"], [data-testid="inside-said"]';
      let last = '';
      new MutationObserver(() => {
        const now = document.querySelector(said)?.textContent ?? '';
        if (now && now !== last) w.__heard.push(now);
        last = now;
      }).observe(document, { subtree: true, childList: true, characterData: true });
    });
  }
  await openTown(ada, digTown(), false);
  await expect.poll(async () => (await seen(ada)).spot, { timeout: 90_000 }).not.toBeNull();
  await ada.evaluate(async () => {
    const g = window.__game!;
    const { cost: _, on: __, ...at } = g.getDig().spot!;
    await g.dispatch({ type: 'placeBuilding', def: 'dig', ...at });
  });
  await expect.poll(async () => (await seen(ada)).pit?.dig.state).toBe(1);
  await ada.evaluate((c) => window.__game!.dispatch(c), {
    ...{ type: 'cheat', cheat: 'dig' },
    ...{ find, state, free },
  } as { type: 'cheat'; cheat: 'dig'; find: Find; state: number; free: number });
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  await playing(ada);
  await sam.goto(`./?join=${(await net(ada))!.invite}`);
  await playing(sam);
  for (const p of [ada, sam])
    await expect
      .poll(async () => (await seen(p)).pit?.dig ?? null, { timeout: 60_000 })
      .toMatchObject({ find, state: Math.min(state, 5) });
  return { both: [ada, sam], check: () => errs.forEach((e) => e.check()) };
}

const goDown = async (page: Page) => {
  const { id } = (await seen(page)).pit!;
  await page.evaluate((id) => window.__game!.street.game().select({ kind: 'civic', id }), id);
  await page.getByTestId('dig-down').tap();
  await expect
    .poll(() => page.evaluate(() => window.__game!.street.now()?.phase), { timeout: 240_000 })
    .toBe('on');
};
/** Somewhere on the pit's floor, in its lot's own metres. */
const stand = (page: Page, u: number, v: number) =>
  page.evaluate(
    ([u, v]) => {
      const g = window.__game!;
      const p = g.getDig().pit!;
      const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
      g.street.put(p.x + u! * c + v! * s, p.z - u! * s + v! * c, 0, p.y - 3.4);
    },
    [u, v],
  );
/** A number of the find's own, as this page has it. */
const its = (page: Page, name: 'fallen' | 'strokes') =>
  page.evaluate(
    (name) =>
      (window.__game!.street.game().renderer.dig.effects!.find as unknown as Record<string, number>)[name]!,
    name,
  );
const offer = (page: Page) => page.getByTestId('street-offer');

const pictures = (both: readonly [Page, Page], info: TestInfo, name: string) =>
  Promise.all(
    both.map((p, k) => p.screenshot({ path: info.outputPath(`${name}-${k ? 'sam' : 'ada'}.png`) })),
  );

test('a duet on the ribs: a note each, and the three of them hop to it', async ({ browser }, info) => {
  test.setTimeout(600_000);
  const { both, check } = await together(browser, 'bones', 4, ALL);
  const [ada, sam] = both;
  await Promise.all(both.map(goDown));
  await stand(ada, -6.8, 9);
  await stand(sam, -5.4, 10.4);
  for (const p of both) {
    await expect(offer(p)).toHaveText(new RegExp(RIB_WORDS.label), { timeout: 60_000 });
    await offer(p).tap();
    await expect(p.getByTestId('brush-said')).toHaveText(RIB_WORDS.how);
  }
  await Promise.all(both.map(heard));
  const was = await Promise.all(both.map((p) => its(p, 'strokes')));
  const lines: string[][] = [[], []];
  const { width: w, height: h } = ada.viewportSize()!;
  await expect
    .poll(
      async () => {
        // (Low ones for her and high ones for him.)
        await ada.touchscreen.tap(w * 0.12, h * 0.6);
        await sam.touchscreen.tap(w * 0.38, h * 0.27);
        for (const [k, p] of both.entries()) lines[k]!.push(...(await heard(p)));
        return lines.every((l) => l.includes(RIB_WORDS.two));
      },
      { timeout: 60_000 },
    )
    .toBe(true);
  await pictures(both, info, 'duet');
  // They work to it on both pages, whoever plays.
  for (const [k, p] of both.entries()) expect(await its(p, 'strokes')).toBeGreaterThan(was[k]!);
  // (It is said once, when it is one.)
  for (const l of lines) expect(l.filter((t) => t === RIB_WORDS.two)).toHaveLength(1);
  for (const p of both) await p.getByTestId('brush-leave').tap();
  for (const p of both) await expect(p.getByTestId('brush')).toHaveCount(0);
  check();
});

test('the 8:14, one at each end, in turn: the back door flies open, on both pages', async ({
  browser,
}, info) => {
  test.setTimeout(600_000);
  const { both, check } = await together(browser, 'tram', 4, 15);
  const [ada, sam] = both;
  await Promise.all(both.map(goDown));
  await stand(ada, -11.4, 9.6);
  await stand(sam, 15.2, 10.2);
  for (const p of both) await expect(offer(p)).toHaveText(/Push/, { timeout: 60_000 });
  await Promise.all(both.map(heard));
  const lines: string[][] = [[], []];
  await expect
    .poll(
      async () => {
        await offer(ada).tap();
        await ada.waitForTimeout(500);
        await offer(sam).tap();
        await ada.waitForTimeout(500);
        for (const [k, p] of both.entries()) lines[k]!.push(...(await heard(p)));
        return Math.min(...(await Promise.all(both.map((p) => its(p, 'fallen')))));
      },
      { timeout: 120_000 },
    )
    .toBeGreaterThan(3);
  await pictures(both, info, 'umbrellas');
  for (const [k, l] of lines.entries()) {
    expect(l, `page ${k}`).toContain(PUSH_WORDS.two);
    expect(l, `page ${k}`).toContain(PUSH_WORDS.first);
    // (Nobody who has somebody at the other end is told that they want somebody.)
    expect(l, `page ${k}`).not.toContain(PUSH_WORDS.alone);
  }
  check();
});

test('a sock from her cannon for a friend, and another: it is a hat now, and he is told', async ({
  browser,
}, info) => {
  test.setTimeout(600_000);
  const { both, check } = await together(browser, 'ship', 4, 63);
  const [ada, sam] = both;
  await Promise.all(both.map(goDown));
  // (She up on the deck by the cannon, he down in the pit, where one comes out before the plank.)
  const deck = await ada.evaluate(() => {
    const g = window.__game!;
    const her = g.street.game().renderer.dig.effects!.find as unknown as {
      stands: boolean;
      deckAt(x: number, z: number): { x: number; y: number; z: number };
    };
    return her.stands ? { ...her.deckAt(3.4, 0.4) } : null;
  });
  expect(deck).not.toBeNull();
  await ada.evaluate((o) => {
    const g = window.__game!;
    const p = g.getDig().pit!;
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    g.street.put(p.x + o.x * c + o.z * s, p.z - o.x * s + o.z * c, 0, p.y + o.y + 0.4);
  }, deck!);
  await expect(offer(ada)).toHaveText(new RegExp(DECK_WORDS.fire.label), { timeout: 60_000 });
  await Promise.all(both.map(heard));
  const lines: string[][] = [[], []];
  const told = async (k: 0 | 1, any: readonly string[]) => {
    lines[k].push(...(await heard(both[k])));
    return any.some((t) => lines[k].includes(t));
  };
  for (const [n, words] of DECK_WORDS.me.slice(0, 2).entries()) {
    await offer(ada).tap();
    await expect.poll(() => told(1, [words]), { timeout: 15_000, message: words }).toBe(true);
    await expect.poll(() => told(0, [DECK_WORDS.friend[n]!]), { timeout: 15_000 }).toBe(true);
  }
  await pictures(both, info, 'sock');
  // (His page has them on his head, and none of them in the basket; and nobody has fired at her.)
  expect(lines[0].filter((t) => ([...DECK_WORDS.basket, ...DECK_WORDS.beside] as string[]).includes(t))).toEqual([]); // prettier-ignore
  expect(lines[0].filter((t) => (DECK_WORDS.me as readonly string[]).includes(t))).toEqual([]);
  await expect(sam.getByTestId('street-up')).toBeVisible();
  check();
});

test('a lid for two: each has a rope, and both have a look in', async ({ browser }, info) => {
  test.setTimeout(600_000);
  const { both, check } = await together(browser, 'teapot', 4, 31);
  await Promise.all(both.map(goDown));
  for (const [k, side] of (['l', 'r'] as const).entries()) {
    const at = pullAt(side, 5.6);
    await stand(both[k]!, at.x, at.z);
  }
  // (On a slow machine a rope may be up again before the other one is down: then they try once more.)
  const peeks = both.map((p) => p.getByTestId('peek'));
  await expect
    .poll(
      async () => {
        for (const p of both) await expect(offer(p)).toHaveText(new RegExp(POT_WORDS.pull.label), { timeout: 60_000 }); // prettier-ignore
        await Promise.all(both.map((p) => offer(p).tap()));
        const looks = peeks.map((o) =>
          o.waitFor({ timeout: 8000 }).then(
            () => true,
            () => false,
          ),
        );
        return (await Promise.all(looks)).every(Boolean);
      },
      { timeout: 180_000 },
    )
    .toBe(true);
  await pictures(both, info, 'moles');
  // They have been seen, and each stands where they stood.
  for (const o of peeks) await expect(o).toHaveCount(0, { timeout: 30_000 });
  for (const p of both) await expect(p.getByTestId('street-up')).toBeVisible();
  check();
});

/** So far apart may two pages have begun the same thing (ms): a word's way there, and a slow frame or two. */
const APART = 450;
const room = async (page: Page) => (await page.evaluate(() => window.__game!.getInside()))!;
/** Where a finger finds a toy, as near its middle as can be. */
const spotOf = async (page: Page, name: string): Promise<[number, number]> => {
  const { toys, free } = await room(page);
  const i = toys.findIndex((t) => t.name === name);
  expect(i, name).toBeGreaterThanOrEqual(0);
  const steps = [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92];
  // (Whole ones, as a browser's taps are.)
  const at = toys[i]!.spots.flatMap(([l, u, r, d]) =>
    steps.flatMap((a) =>
      steps.map((b): [number, number] => [Math.round(l + (r - l) * a), Math.round(u + (d - u) * b)]),
    ),
  ).filter(([x, y]) => x > free.x && x < free.x + free.w && y > free.y && y < free.y + free.h);
  const found = await page.evaluate((at) => window.__game!.getInside(at)!.found, at);
  const k = found.indexOf(i);
  expect(k, `${name}: no spot of it for a finger`).toBeGreaterThanOrEqual(0);
  return at[k]!;
};
/**
 * A finger on each of them, at once. (The spots first, on every page: a page that looks for one stands still for as long, up
 * to a second and a half in WebKit, and hears of a friend's tap only after it: `mates-toys.spec.ts`.)
 */
const press = async (...taps: [page: Page, name: string][]) => {
  const at = await Promise.all(taps.map(([page, name]) => spotOf(page, name)));
  await Promise.all(taps.map(([page], n) => page.touchscreen.tap(...at[n]!)));
};

/** The halls, each with something in it that wants two: a thing for her, and one for him. The first by its own door. */
const HALLS = [
  ['tram', 'the bell cord', 'the driver’s handle'],
  ['bones', 'the handle', 'the spot'],
  ['ship', 'the left key', 'the right key'],
  ['teapot', 'the tap', 'the big cup'],
] as const;

test('the halls: what each of them starts goes for both, and comes to something', async ({
  browser,
}, info) => {
  test.setTimeout(1_200_000);
  const { both, check } = await together(browser, HALLS[0][0], 6);
  for (const [k, [find, hers, his]] of HALLS.entries())
    await test.step(`the hall of the ${find}`, async () => {
      const { id } = (await seen(both[0])).pit!;
      for (const p of both) {
        await p.evaluate(
          (on) => window.__game!.goInside(on),
          k ? { design: `dig${find}`, at: 7 } : { civic: id },
        );
        await expect(p.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 90_000 });
      }
      for (const p of both) {
        await expect.poll(async () => (await room(p)).view.frames, { timeout: 60_000 }).toBeGreaterThan(8);
        await expect
          .poll(async () => (await room(p)).friends[0]?.state ?? null, { timeout: 60_000 })
          .toBe('in');
      }
      const { toys } = await room(both[0]);
      const pair = [hers, his].map((n) => toys.findIndex((t) => t.name === n));
      await Promise.all(both.map(heard));
      await press([both[0], hers], [both[1], his]);
      for (const i of pair) {
        let began: number[] = [];
        await expect
          .poll(
            async () => (began = await Promise.all(both.map(async (p) => (await room(p)).toys[i]!.since))),
            {
              ...{ timeout: 8000, intervals: [40] },
            },
          )
          .not.toContain(0);
        expect(Math.max(...began) - Math.min(...began), began.join()).toBeLessThan(APART);
      }
      // What they have done together is said on both pages.
      const lines = pair.flatMap((i) => toys[i]!.both);
      expect(lines.length).toBeGreaterThan(0);
      for (const p of both) {
        const all: string[] = [];
        await expect
          .poll(
            async () => {
              all.push(...(await heard(p)));
              return lines.some((t) => all.some((o) => o.includes(t)));
            },
            { timeout: 8000, message: `one of: ${lines.join(' | ')}` },
          )
          .toBe(true);
      }
      await pictures(both, info, find);
      for (const p of both) await p.evaluate(() => window.__game!.comeOut());
      for (const p of both) await expect(p.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
    });
  check();
});
