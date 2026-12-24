import { test, expect, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, shot } from './helpers';
import { phone } from './phone';
import { choose, findSpot, holdSim, screen, settledHint } from './ui';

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
  const [a, s] = await Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
  expect(s).toBe(a);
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
  // (Nor does it wait for this page's own sim, which has looked at it already: a slow phone's is a while.)
  const end = await screen(sam, 168, cz - 110);
  await sam.mouse.move(end.x, end.y, { steps: 4 });
  expect((await settledHint(sam)).text).toContain('$');
  await holdSim(sam, true);
  await sam.mouse.click(end.x, end.y);
  await expect.poll(async () => (await show(sam, 168, cz - 60)).road).toBe(true);
  await holdSim(sam, false);
  await expect.poll(async () => (await show(sam, 0, 0)).purse).toBeLessThan(purse);
  // The pen goes on from its end: the next click draws the next road.
  await click(290, cz - 110);
  await expect.poll(async () => (await show(sam, 230, cz - 110)).road).toBe(true);
  expect(await segments(ada)).toBe(roads);
  expect(await segments(sam)).toBe(roads);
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
