import { expect, test, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';

closeContextsAfterEach();

/**
 * A theme park two mates build together, with Sam's line held: his gate, a ride he picked from the row and a path stand
 * on his own screen before the room has heard of them; let go, they are the city's for both, and the two games are the
 * same to the bit. A ride Ada takes away while he moves it is gone, and he is told.
 */
async function player(browser: Browser, name: string, color: number): Promise<Page> {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 720 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const settings = { tips: false, graphicsChecked: true, quality: 'low' };
      localStorage.setItem('citybloom.settings', JSON.stringify(settings));
      // What this page says waits, in order, until it is let go.
      const w = window as unknown as { __line?: boolean; __letGo?: () => void };
      const send = WebSocket.prototype.send;
      const held: [WebSocket, Parameters<WebSocket['send']>[0]][] = [];
      WebSocket.prototype.send = function (this: WebSocket, data) {
        if (w.__line) held.push([this, data]);
        else send.call(this, data);
      };
      w.__letGo = () => {
        w.__line = false;
        for (const [ws, data] of held.splice(0)) send.call(ws, data);
      };
    },
    [name, color] as const,
  );
  return ctx.newPage();
}
const hold = (p: Page) => p.evaluate(() => void ((window as unknown as { __line: boolean }).__line = true));
const letGo = (p: Page) => p.evaluate(() => (window as unknown as { __letGo: () => void }).__letGo());
const net = (p: Page) => p.evaluate(() => window.__game?.getNet() ?? null);
const park = (p: Page) => p.evaluate(() => window.__game!.getPark());
const kinds = async (p: Page) => (await park(p)).things.map((t) => t.kind).sort();

/** The two games are one city, to the bit. */
async function same(ada: Page, sam: Page): Promise<void> {
  await expect
    .poll(
      async () =>
        new Set(await Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())))).size,
      {
        message: 'the two are the same city',
        timeout: 60_000,
      },
    )
    .toBe(1);
}

test('two mates build a park: at the press for him, a moment later for both', async ({ browser }) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0);
  const errs = [watchErrors(ada)];
  await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
  const gate = await ada.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    await g.dispatch({
      type: 'buildRoad',
      road: 'avenue',
      points: [
        { x: 24, z },
        { x: 504, z },
      ],
    });
    for (let x = 80; x < 500; x += 20)
      for (const dz of [-22, 22]) {
        const r = await g.preview({ type: 'buildPark', x, z: z + dz });
        if (r.ok && (r.info!.squares as number[]).length === 30) return { x, z: z + dz };
      }
    return null;
  });
  expect(gate, 'somewhere for the gate').not.toBeNull();
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  for (const p of [ada, sam])
    await p.evaluate((at) => window.__game!.setCamera({ ...at, distance: 380, yaw: 0, tilt: 0.3 }), gate!);

  // His line is held: the gate he clicks stands there all the same, with its field, and nothing at hers.
  await hold(sam);
  await sam.getByTestId('tool-parks').click();
  await sam.getByTestId('tool-park').click();
  await expect(sam.getByTestId('park-say')).toContainText('starts with its gate');
  const at = await sam.evaluate((g) => window.__game!.worldToScreen(g.x, g.z), gate!);
  await sam.mouse.move(at.x, at.y, { steps: 3 });
  await expect(sam.getByTestId('park-gate')).toBeEnabled();
  await sam.mouse.click(at.x, at.y);
  await expect.poll(() => kinds(sam)).toEqual(['gate']);
  expect((await park(sam)).land).toBe(30);

  // A ride on top of that, from the row: in the same breath, before anybody has heard of the park.
  await sam.getByTestId('park-tab-rides').click();
  await sam.getByTestId('park-teacups').click();
  await expect.poll(async () => (await park(sam)).tool?.said?.ok).toBe(true);
  await sam.getByTestId('park-build').click();
  await expect.poll(() => kinds(sam)).toEqual(['gate', 'teacups']);
  expect(await kinds(ada)).toEqual([]);
  await letGo(sam);
  await expect.poll(() => kinds(ada), { timeout: 20_000 }).toEqual(['gate', 'teacups']);
  await same(ada, sam);
  const [a, s] = [await park(ada), await park(sam)];
  expect(s.things).toEqual(a.things);
  expect(s.things.every((t) => t.id < 9_000_000)).toBe(true);

  // She takes the ride away while his line is held and he moves it: gone for both, and he is told.
  const ride = s.things.find((t) => t.kind === 'teacups')!;
  await hold(sam);
  const moved = sam.evaluate(
    (r) =>
      window.__game!.dispatch({
        type: 'moveRide',
        id: r.id,
        u: r.u + (r.u > 0 ? -16 : 16),
        v: r.v + 16,
        turn: 0,
      }),
    ride,
  );
  await expect
    .poll(async () => (await park(sam)).things.find((t) => t.kind === 'teacups')?.v)
    .toBe(ride.v + 16);
  await ada.evaluate((id) => window.__game!.dispatch({ type: 'removeRide', id }), ride.id);
  await expect.poll(() => kinds(ada)).toEqual(['gate']);
  await letGo(sam);
  expect((await moved).ok).toBe(false);
  await expect.poll(() => kinds(sam)).toEqual(['gate']);
  await same(ada, sam);
  for (const e of errs) e.check();
});
