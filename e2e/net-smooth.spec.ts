import { test, expect, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, shot } from './helpers';
import { phone } from './phone';
import { choose, findSpot, screen, settledHint } from './ui';

closeContextsAfterEach();

/**
 * A shared city that feels like one's own (net-smooth), through the real interface with Sam's line held: what
 * he builds, zones, clears and pays stands on his own screen before the room has heard of it, and the pen goes
 * on; let go, it is the city's for everybody. What the room turns down (Ada was there first) is taken back,
 * and he is told. All the way through the two games are the same city, to the bit.
 */
async function player(browser: Browser, name: string, color: number): Promise<Page> {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 720 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low' }));
      // The line can be held: what this page says waits, in order, until it is let go.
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
const show = (p: Page, x: number, z: number) => p.evaluate(([x, z]) => window.__game!.onShow(x!, z!), [x, z]);
const civics = (p: Page, def: string) =>
  p.evaluate((def) => window.__game!.getCivics().filter((c) => c.def === def), def);
const segments = (p: Page) => p.evaluate(async () => (await window.__game!.getState()).segments);

async function same(ada: Page, sam: Page): Promise<void> {
  await expect
    .poll(
      async () => {
        const [a, s] = [(await net(ada))!, (await net(sam))!];
        return a.tick === a.allowed && s.tick === a.allowed && s.state === 'playing';
      },
      { timeout: 60_000 },
    )
    .toBe(true);
  // (In a city standing still a command may be on its way back to one of them yet: then in a moment.)
  const hashes = () => Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
  await expect
    .poll(async () => new Set(await hashes()).size, { message: 'the two are the same city', timeout: 15_000 })
    .toBe(1);
}

test('what I do is on show at once, before the room has heard of it, and taken back if it says no', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0);
  await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
  const cz = await ada.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({
      type: 'buildRoad',
      road: 'avenue',
      points: [
        { x: 24, z },
        { x: 504, z },
      ],
    });
    return z;
  });
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1);
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  // The players' list says how each connection is.
  await expect(ada.getByTestId('room-player-2').getByTestId('line-sign')).toHaveAttribute(
    'data-line',
    'good',
  );
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  for (const p of [ada, sam])
    await p.evaluate(
      (cz) => window.__game!.setCamera({ x: 270, z: cz + 60, distance: 700, yaw: 0, tilt: 0.55 }),
      cz,
    );

  // ---------------------------------------------------------------- roads: two in a chain, the line held
  const roads = await segments(ada);
  const purse = (await show(sam, 0, 0)).purse;
  await sam.getByTestId('tool-road').click();
  await choose(sam, 'road-street');
  const click = async (x: number, z: number) => {
    const p = await screen(sam, x, z);
    await sam.mouse.move(p.x, p.y, { steps: 4 });
    // The sim has looked at it (the hint names its price) before it is pressed, as a player sees it.
    await sam.waitForTimeout(400);
    await sam.mouse.click(p.x, p.y);
  };
  await hold(sam);
  await click(168, cz);
  await click(168, cz - 110);
  await expect.poll(async () => (await show(sam, 168, cz - 60)).road).toBe(true);
  await expect.poll(async () => (await show(sam, 0, 0)).purse).toBeLessThan(purse);
  // The pen goes on from its end: the next click draws the next road.
  await click(290, cz - 110);
  await expect.poll(async () => (await show(sam, 230, cz - 110)).road).toBe(true);
  expect(await segments(ada)).toBe(roads);
  // His own game's city is still hers, to the bit: what he sees of it is drawn, and no more.
  await same(ada, sam);
  // (What is drawn next joins a road that is on its way: nothing warns that it joins none.)
  const beyond = await screen(sam, 360, cz - 60);
  await sam.mouse.move(beyond.x, beyond.y, { steps: 4 });
  expect((await settledHint(sam)).text).not.toContain('join');
  await shot(sam, 'net-smooth-ahead');
  await letGo(sam);
  await expect.poll(() => segments(ada), { timeout: 20_000 }).toBeGreaterThanOrEqual(roads + 2);
  await sam.keyboard.press('Escape');
  await sam.getByTestId('tool-select').click();
  await same(ada, sam);
  expect((await show(sam, 168, cz - 60)).road).toBe(true);

  // ---------------------------------------------------------------- zones and a building
  await hold(sam);
  await sam.getByTestId('tool-zone').click();
  await choose(sam, 'zone-R');
  await click(180, cz - 60);
  await expect.poll(async () => (await show(sam, 180, cz - 60)).zone).toBe(1);
  expect((await show(ada, 180, cz - 60)).zone).toBe(0);
  await sam.getByTestId('tool-select').click();
  await sam.getByTestId('tool-fire').click();
  await sam.getByTestId('place-firestation').click();
  const spots: [number, number][] = [
    [440, cz + 30],
    [220, cz + 30],
    [300, cz + 30],
    [390, cz - 50],
  ];
  const at = await findSpot(sam, spots, 'the fire station');
  const p = await screen(sam, at[0], at[1]);
  await sam.mouse.click(p.x, p.y);
  await expect.poll(async () => (await civics(sam, 'firestation')).length).toBe(1);
  expect(await civics(ada, 'firestation')).toHaveLength(0);
  const [mine] = await civics(sam, 'firestation');
  await letGo(sam);
  await expect.poll(async () => (await civics(ada, 'firestation')).length, { timeout: 20_000 }).toBe(1);
  await expect.poll(async () => (await civics(sam, 'firestation'))[0]?.id).toBeLessThan(9_000_000);
  const [real] = await civics(sam, 'firestation');
  expect([real!.x, real!.z, real!.angle]).toEqual([mine!.x, mine!.z, mine!.angle]);
  expect(await civics(sam, 'firestation')).toHaveLength(1);
  await same(ada, sam);

  // ---------------------------------------------------------------- bulldozed on both sides: the second is told
  await sam.getByTestId('tool-bulldoze').click();
  await hold(sam);
  const q = await screen(sam, real!.x, real!.z);
  await sam.mouse.move(q.x, q.y, { steps: 3 });
  await sam.mouse.click(q.x, q.y);
  await expect.poll(async () => (await civics(sam, 'firestation')).length).toBe(0);
  expect(await civics(ada, 'firestation')).toHaveLength(1);
  await letGo(sam);
  await expect.poll(async () => (await civics(ada, 'firestation')).length, { timeout: 20_000 }).toBe(0);
  await same(ada, sam);

  // ---------------------------------------------------------------- Ada was there first
  await sam.getByTestId('tool-select').click();
  await sam.getByTestId('tool-fire').click();
  await sam.getByTestId('place-firestation').click();
  await findSpot(sam, [at], 'the second fire station');
  await hold(sam);
  await sam.mouse.click(p.x, p.y);
  await expect.poll(async () => (await civics(sam, 'firestation')).length).toBe(1);
  const spent = (await show(sam, 0, 0)).purse;
  // (Which of the building's sides faces the road, the first question tells.)
  const hers = await ada.evaluate(async (c) => {
    const g = window.__game!;
    const { x, z, angle } = c;
    const put = (side: 1 | -1) => ({ type: 'placeBuilding', def: 'firestation', x, z, angle, side }) as const;
    const side = (await g.preview(put(1))).ok ? 1 : -1;
    return g.dispatch(put(side));
  }, real!);
  expect(hers.ok, JSON.stringify(hers)).toBe(true);
  // Hers comes to his city while his still waits: both are on show for the moment, one is real.
  await expect.poll(async () => (await civics(ada, 'firestation')).length, { timeout: 20_000 }).toBe(1);
  await letGo(sam);
  await expect(sam.getByTestId('toast').filter({ hasText: 'Not built after all' })).toBeVisible({
    timeout: 20_000,
  });
  await expect.poll(async () => (await civics(sam, 'firestation')).length).toBe(1);
  await expect.poll(async () => (await show(sam, 0, 0)).purse).toBeGreaterThanOrEqual(spent);
  expect((await civics(sam, 'firestation'))[0]!.id).toBe((await civics(ada, 'firestation'))[0]!.id);
  await same(ada, sam);

  // ---------------------------------------------------------------- pause answers at once
  await sam.getByTestId('speed-1').click();
  await expect.poll(async () => (await net(ada))!.speed).toBe(1);
  await hold(sam);
  await sam.getByTestId('speed-0').click();
  await expect.poll(async () => (await show(sam, 0, 0)).speed).toBe(0);
  expect((await net(ada))!.speed).toBe(1);
  await letGo(sam);
  await expect.poll(async () => (await net(ada))!.speed).toBe(0);
  await same(ada, sam);
});

/** Ada's town, open to Sam: an avenue, two streets off it, and the money for more. */
async function twoInTown(
  browser: Browser,
  ready: (sam: Page) => Promise<void> = async () => {},
): Promise<{ ada: Page; sam: Page; cz: number }> {
  const ada = await player(browser, 'Ada', 0);
  await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
  const cz = await ada.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    const road = (road: 'avenue' | 'street', x0: number, z0: number, x1: number, z1: number) =>
      g.dispatch({
        type: 'buildRoad',
        road,
        points: [
          { x: x0, z: z0 },
          { x: x1, z: z1 },
        ],
      });
    await road('avenue', 24, z, 504, z);
    await road('street', 168, z, 168, z - 130);
    await road('street', 312, z, 312, z - 130);
    return z;
  });
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1);
  await ready(sam);
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  for (const p of [ada, sam])
    await p.evaluate(
      (cz) => window.__game!.setCamera({ x: 270, z: cz - 20, distance: 520, yaw: 0, tilt: 0.45 }),
      cz,
    );
  return { ada, sam, cz };
}

test('what I change, take away, move, dig and undo is on show at once too, and put back if the room says no', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const { ada, sam, cz } = await twoInTown(browser);
  const over = async (x: number, z: number) => {
    const p = await screen(sam, x, z);
    await sam.mouse.move(p.x, p.y, { steps: 4 });
    // (What the tool says of it is there before it is pressed, as a player sees it.)
    await settledHint(sam);
    return p;
  };
  const press = async (x: number, z: number) => {
    const p = await over(x, z);
    await sam.mouse.click(p.x, p.y);
  };
  /** With Sam's line held: his screen has it, and Ada's hasn't until it is let go; then both cities are one. */
  const ahead = async (
    go: () => Promise<void>,
    x: number,
    z: number,
    want: Record<string, unknown>,
    was: Record<string, unknown>,
  ) => {
    await same(ada, sam);
    await hold(sam);
    await go();
    await expect.poll(() => show(sam, x, z)).toMatchObject(want);
    expect(await show(ada, x, z)).toMatchObject(was);
    await same(ada, sam);
    await letGo(sam);
    await expect.poll(() => show(ada, x, z), { timeout: 20_000 }).toMatchObject(want);
    await same(ada, sam);
    expect(await show(sam, x, z)).toMatchObject(want);
  };
  const undo = () => sam.keyboard.press('Control+z');

  // ---------------------------------------------------------------- a street made an avenue, and back
  await sam.getByTestId('tool-road').click();
  await choose(sam, 'road-avenue');
  await sam.getByTestId('mode-upgrade').click();
  const [street, avenue] = [{ kind: 'street' }, { kind: 'avenue' }];
  await ahead(() => press(168, cz - 70), 168, cz - 70, avenue, street);
  await expect(sam.getByTestId('toast').filter({ hasText: 'avenue' }).first()).toBeVisible();
  await ahead(undo, 168, cz - 70, street, avenue);
  await expect(sam.getByTestId('toast').filter({ hasText: 'Undone: road change' })).toBeVisible();
  await ahead(() => sam.keyboard.press('Control+Shift+z'), 168, cz - 70, avenue, street);

  // ---------------------------------------------------------------- a new road through the trees, with its junction
  const wood = await sam.evaluate((cz) => {
    for (let x = 200; x < 290; x += 8)
      for (let z = cz - 110; z < cz - 60; z += 8)
        if (window.__game!.onShow(x, z).trees > 60) return [x, z] as const;
    return null;
  }, cz);
  expect(wood, 'some trees between the streets').not.toBeNull();
  const [wx, wz] = wood!;
  await choose(sam, 'road-street');
  await sam.getByTestId('mode-straight').click();
  const arms = (p: Page, x: number, z: number) =>
    p.evaluate(([x, z]) => window.__game!.junctionAt(x!, z!)?.arms ?? 0, [x, z]);
  await hold(sam);
  await press(wx, cz);
  await press(wx, wz - 40);
  await expect.poll(async () => (await show(sam, wx, wz)).trees).toBeLessThan(20);
  expect((await show(ada, wx, wz)).trees).toBeGreaterThan(60);
  // The avenue is cut in two for it, on his screen alone.
  await expect.poll(() => arms(sam, wx, cz)).toBe(3);
  expect(await arms(ada, wx, cz)).not.toBe(3);
  await sam.keyboard.press('Escape');
  await sam.keyboard.press('Escape');
  await sam.getByTestId('tool-select').click();
  await shot(sam, 'net-smooth-junction');
  await letGo(sam);
  await expect.poll(() => arms(ada, wx, cz), { timeout: 20_000 }).toBe(3);
  await same(ada, sam);
  await hold(sam);
  await undo();
  await expect.poll(() => arms(sam, wx, cz)).not.toBe(3);
  await expect.poll(async () => (await show(sam, wx, wz)).trees).toBeGreaterThan(60);
  expect(await arms(ada, wx, cz)).toBe(3);
  await letGo(sam);
  await expect.poll(() => arms(ada, wx, cz), { timeout: 20_000 }).not.toBe(3);
  await same(ada, sam);

  // ---------------------------------------------------------------- a bus stop, and away with it
  await sam.getByTestId('tool-transit').click();
  await choose(sam, 'place-busstop');
  await ahead(() => press(400, cz + 6), 400, cz, { stop: true }, { stop: false });
  await ahead(undo, 400, cz, { stop: false }, { stop: true });

  // ---------------------------------------------------------------- the ground raised
  const flat = (await show(sam, 420, cz + 90)).height;
  await sam.getByTestId('tool-terrain').click();
  await choose(sam, 'terrain-raise');
  await hold(sam);
  await press(420, cz + 90);
  await expect.poll(async () => (await show(sam, 420, cz + 90)).height).toBeGreaterThan(flat + 0.3);
  expect((await show(ada, 420, cz + 90)).height).toBe(flat);
  await letGo(sam);
  await expect
    .poll(async () => (await show(ada, 420, cz + 90)).height, { timeout: 20_000 })
    .toBeGreaterThan(flat);
  await same(ada, sam);
  expect((await show(sam, 420, cz + 90)).height).toBe((await show(ada, 420, cz + 90)).height);

  // ---------------------------------------------------------------- a fire station picked up and put down
  await sam.getByTestId('tool-select').click();
  await sam.getByTestId('tool-fire').click();
  await sam.getByTestId('place-firestation').click();
  const at = await findSpot(
    sam,
    [
      [440, cz + 30],
      [390, cz + 30],
      [390, cz - 30],
    ],
    'the fire station',
  );
  const p = await screen(sam, at[0], at[1]);
  await sam.mouse.click(p.x, p.y);
  await expect.poll(async () => (await civics(ada, 'firestation')).length, { timeout: 20_000 }).toBe(1);
  await same(ada, sam);
  const [old] = await civics(sam, 'firestation');
  await sam.getByTestId('tool-select').click();
  const on = await screen(sam, old!.x, old!.z);
  await sam.mouse.click(on.x, on.y);
  await sam.getByTestId('move-civic').click();
  const to = await findSpot(
    sam,
    [
      [90, cz + 30],
      [120, cz + 30],
      [90, cz - 30],
    ],
    'its new place',
  );
  const q = await screen(sam, to[0], to[1]);
  await hold(sam);
  await sam.mouse.click(q.x, q.y);
  await expect.poll(async () => (await civics(sam, 'firestation'))[0]!.x).toBeLessThan(200);
  expect((await civics(sam, 'firestation'))[0]!.id).toBe(old!.id);
  expect((await civics(ada, 'firestation'))[0]!.x).toBe(old!.x);
  await letGo(sam);
  await expect
    .poll(async () => (await civics(ada, 'firestation'))[0]!.x, { timeout: 20_000 })
    .toBeLessThan(200);
  await same(ada, sam);

  // ---------------------------------------------------------------- a road gone; but Ada has built on it meanwhile
  await sam.getByTestId('tool-bulldoze').click();
  await ahead(() => press(312, cz - 70), 312, cz - 70, { road: false }, { road: true });
  // Undone at the press, and Ada's road has crossed it first: it is put back as she has it, and he is told.
  await hold(sam);
  await undo();
  await expect.poll(async () => (await show(sam, 312, cz - 70)).road).toBe(true);
  const hers = await ada.evaluate(
    (cz) =>
      window.__game!.dispatch({
        type: 'buildRoad',
        road: 'street',
        points: [
          { x: 312, z: cz },
          { x: 380, z: cz - 90 },
        ],
      }),
    cz,
  );
  expect(hers.ok, JSON.stringify(hers)).toBe(true);
  await letGo(sam);
  await expect(sam.getByTestId('toast').filter({ hasText: 'Not undone after all' })).toBeVisible({
    timeout: 20_000,
  });
  await expect.poll(async () => (await show(sam, 312, cz - 70)).road).toBe(false);
  await same(ada, sam);
});

test('a third joins on a phone; its line goes and it sleeps; back again it stands where the others are', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0);
  await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
  const cz = await ada.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({
      type: 'buildRoad',
      road: 'avenue',
      points: [
        { x: 24, z },
        { x: 504, z },
      ],
    });
    return z;
  });
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const link = `./?join=${(await net(ada))!.code}`;
  const sam = await player(browser, 'Sam', 1);
  await sam.goto(link);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await ada.getByTestId('speed-1').click();

  // Kit's phone, held sideways, joins the running city.
  const ctx = await newContext(browser, phone('iPhone 13', 'landscape'));
  await ctx.addInitScript(() => {
    localStorage.setItem('citybloom.player', JSON.stringify({ name: 'Kit', color: 2 }));
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        tips: false,
        graphicsChecked: true,
        quality: 'phone',
        roomIntro: true,
        reportsNotice: true,
      }),
    );
  });
  const kit = await ctx.newPage();
  await kit.goto(link);
  await expect.poll(async () => (await net(kit))?.state, { timeout: 120_000 }).toBe('playing');
  const road = (p: Page, x: number) =>
    p.evaluate(
      ([x, z]) =>
        window.__game!.dispatch({
          type: 'buildRoad',
          road: 'street',
          points: [
            { x: x!, z: z! },
            { x: x!, z: z! + 80 },
          ],
        }),
      [x, cz] as const,
    );
  // Two build in the same street at once, over and over: whatever each gets, all three have the same.
  for (let i = 0; i < 4; i++)
    await Promise.all([road(ada, 120 + i * 48), road(sam, 120 + i * 48), road(kit, 144 + i * 48)]);
  for (let i = 0; i < 4; i++)
    for (const p of [ada, sam, kit])
      await expect.poll(async () => (await show(p, 144 + i * 48, cz + 50)).road).toBe(true);

  // Its line goes for a while. The others play on, and what they build meanwhile is there when it is back.
  await ctx.setOffline(true);
  await kit.evaluate(() => window.__game!.netDrop());
  await expect.poll(async () => (await net(kit))!.state, { timeout: 30_000 }).toBe('reconnecting');
  await road(sam, 400);
  const at = (await net(ada))!.tick;
  await expect.poll(async () => (await net(ada))!.tick, { timeout: 60_000 }).toBeGreaterThan(at + 24);
  await ctx.setOffline(false);
  await expect.poll(async () => (await net(kit))!.state, { timeout: 30_000 }).toBe('playing');
  await expect.poll(async () => (await show(kit, 400, cz + 50)).road, { timeout: 30_000 }).toBe(true);

  // Asleep in a pocket: nothing on its page runs at all. Awake, it is level again, and stays so.
  const cdp = await ctx.newCDPSession(kit);
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  const slept = (await net(ada))!.tick;
  await road(ada, 448);
  await expect.poll(async () => (await net(ada))!.tick, { timeout: 60_000 }).toBeGreaterThan(slept + 40);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  await expect.poll(async () => (await show(kit, 448, cz + 50)).road, { timeout: 30_000 }).toBe(true);
  // (Within a second and a half of play of the frontier: it used to stay seconds behind for good.)
  await expect
    .poll(
      async () => {
        const n = (await net(kit))!;
        return n.state === 'playing' && n.allowed - n.tick <= 12;
      },
      { timeout: 30_000 },
    )
    .toBe(true);

  // The players' list says how everybody's line is, on a laptop and on the phone.
  for (const [p, name] of [
    [ada, 'laptop'],
    [kit, 'phone'],
  ] as const) {
    if (!(await p.getByTestId('room-panel').isVisible())) await p.getByTestId('room-chip').click();
    await expect(p.getByTestId('line-sign')).toHaveCount(3);
    await expect(p.getByTestId('line-sign').first()).toBeVisible();
    await shot(p, `net-smooth-line-${name}`);
  }
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await ada.getByTestId('speed-0').click();
  await expect.poll(async () => (await net(kit))!.speed).toBe(0);
  await same(ada, sam);
  await same(ada, kit);
});

/** The city's worker of this page as on a machine that manages a couple of ticks a second, until `quick()`. */
async function slowMachine(page: Page): Promise<() => Promise<void>> {
  await page.context().route(/\/assets\/worker-[^/]*\.js$/, async (route) => {
    const res = await route.fetch();
    const slow = `
      let slow = true, turns = 0, spent = 0;
      new BroadcastChannel('quick').onmessage = () => { slow = false; };
      const every = self.setInterval.bind(self), now = performance.now.bind(performance);
      self.setInterval = (f, ms) => every(() => { if (!slow || ++turns % 10 === 0) f(); }, ms);
      performance.now = () => now() + (slow ? (spent += 30) : spent);
    `;
    await route.fulfill({ response: res, body: `${slow}\n${await res.text()}` });
  });
  return () => page.evaluate(() => new BroadcastChannel('quick').postMessage(''));
}

test('a machine that can’t keep up is late on its own: the city goes on, and what a mate builds shows there at once', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  let quick = async () => {};
  const { ada, sam, cz } = await twoInTown(browser, async (p) => void (quick = await slowMachine(p)));
  await ada.getByTestId('speed-3').click();
  // Sam's is ten seconds late, and Ada's city hasn't waited a moment for it.
  const from = (await net(ada))!.tick;
  await expect
    .poll(async () => (await net(sam))!.allowed - (await net(sam))!.tick, { timeout: 120_000 })
    .toBeGreaterThan(240);
  expect((await net(ada))!.tick - from).toBeGreaterThan(240);
  expect((await net(ada))!.waitingFor).toBeNull();
  // Everybody can see how it is.
  for (const p of [ada, sam]) {
    if (!(await p.getByTestId('room-panel').isVisible())) await p.getByTestId('room-chip').click();
    await expect(p.locator('[data-testid="line-sign"][data-line="behind"]')).toHaveCount(1);
  }
  await expect(sam.getByTestId('room-panel')).toContainText(/Catching up \(\d+ s behind\)/);
  await shot(sam, 'net-smooth-behind');
  for (const p of [ada, sam])
    await p.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();

  // What Ada builds stands on Sam's screen long before his city has come to it.
  await ada.getByTestId('tool-road').click();
  await choose(ada, 'road-street');
  for (const [x, z] of [
    [400, cz],
    [400, cz - 90],
  ] as const) {
    const p = await screen(ada, x, z);
    await ada.mouse.move(p.x, p.y, { steps: 4 });
    await settledHint(ada);
    await ada.mouse.click(p.x, p.y);
  }
  await expect.poll(async () => (await show(ada, 400, cz - 50)).road).toBe(true);
  const built = (await net(ada))!.tick;
  await expect.poll(async () => (await show(sam, 400, cz - 50)).road, { timeout: 30_000 }).toBe(true);
  expect((await net(sam))!.tick).toBeLessThan(built);

  // Down in the street the two are together all the same, where each of them is and not where the city was.
  await ada.keyboard.press('Escape');
  await ada.getByTestId('tool-select').click();
  const street = (p: Page) =>
    p.evaluate(() => ({
      me: window.__game!.street.now(),
      mate: window.__game!.street.mates()?.friends[0]?.at ?? null,
    }));
  for (const [p, x] of [
    [ada, 200],
    [sam, 206],
  ] as const) {
    await p.evaluate(([x, z]) => window.__game!.street.goDown({ x: x!, z: z! }), [x, cz + 9]);
    const go = p.getByTestId('street-card-go');
    await expect
      .poll(
        async () => {
          if (await go.isVisible()) await go.click();
          return (await street(p)).me?.phase;
        },
        { timeout: 60_000 },
      )
      .toBe('on');
  }
  const off = async (p: Page, them: Page) => {
    const [{ mate }, { me }] = [await street(p), await street(them)];
    return mate && me ? Math.hypot(mate.x - me.x, mate.z - me.z) : Infinity;
  };
  const set = (await street(ada)).me!;
  await ada.keyboard.down('KeyW');
  await expect
    .poll(async () => Math.hypot((await street(ada)).me!.x - set.x, (await street(ada)).me!.z - set.z))
    .toBeGreaterThan(4);
  await ada.keyboard.up('KeyW');
  await expect.poll(() => off(sam, ada)).toBeLessThan(0.3);
  await expect.poll(() => off(ada, sam)).toBeLessThan(0.3);
  expect((await net(sam))!.allowed - (await net(sam))!.tick).toBeGreaterThan(48);
  for (const p of [ada, sam]) {
    await p.getByTestId('street-up').click();
    await expect.poll(async () => (await street(p)).me).toBeNull();
  }

  // Able again, and the city paused: level, and the same city to the bit.
  await quick();
  await ada.getByTestId('speed-0').click();
  await same(ada, sam);
  expect((await show(sam, 400, cz - 50)).road).toBe(true);
});
