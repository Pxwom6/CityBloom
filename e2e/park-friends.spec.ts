import { expect, test, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone } from './phone';

closeContextsAfterEach();

/**
 * Friends on one coaster (docs/plans/theme-park.md, "Riding together"): Ada sits down on her laptop, Sam's phone asks
 * him along, he is beside her in the same train and both go over the top at the same moment; hands up are seen, both are
 * in the photo, his seat stays his while his phone is in his pocket, once more round goes with both, and when he is gone in the
 * middle of it his seat is empty and she rides on.
 */
const HELD = ownersPhone('landscape');
async function player(browser: Browser, name: string, color: number, phone: boolean): Promise<Page> {
  const ctx = await newContext(browser, phone ? HELD.use : { viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const settings = { tips: false, graphicsChecked: true, quality: 'low', roomIntro: true };
      localStorage.setItem('citybloom.settings', JSON.stringify(settings));
      // Every word this page sends about where its player is.
      const w = window as unknown as { __said: string[] };
      w.__said = [];
      const send = WebSocket.prototype.send;
      WebSocket.prototype.send = function (this: WebSocket, data) {
        if (typeof data === 'string' && data.includes('"t":"st"')) w.__said.push(data);
        send.call(this, data);
      };
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  if (phone) await insets(page, HELD.insets);
  return page;
}
const net = (p: Page) => p.evaluate(() => window.__game?.getNet() ?? null);
const park = (p: Page) => p.evaluate(() => window.__game!.getPark());
const seat = async (p: Page) => (await park(p)).seat;
const phase = async (p: Page) => (await seat(p))?.phase ?? null;
const said = (p: Page) => p.evaluate(() => (window as unknown as { __said: string[] }).__said.length);

/** A park with Grandad's Dipper in it by the avenue; the coaster's number. */
async function dipper(ada: Page): Promise<number> {
  await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
  await ada.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const points = [
      { x: 24, z },
      { x: 504, z },
    ];
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points });
    for (let x = 80; x < 500; x += 20)
      for (const dz of [-22, 22]) {
        const cmd = { type: 'buildPark', x, z: z + dz } as const;
        const r = await g.preview(cmd);
        if (!r.ok || (r.info!.squares as number[]).length !== 30) continue;
        await g.dispatch(cmd);
        return;
      }
  });
  await expect.poll(async () => (await park(ada)).things.length).toBe(1);
  // (From the row, as a player does it: the field asks to be made larger for it.)
  for (const id of ['tool-parks', 'tool-park', 'park-tab-coasters', 'park-dipper'])
    await ada.getByTestId(id).click();
  const more = ada.getByTestId('tool-question-yes');
  await expect.poll(async () => (await more.isVisible()) || !!(await park(ada)).tool?.said?.ok).toBe(true);
  if (await more.isVisible()) await more.click();
  await expect.poll(async () => (await park(ada)).tool?.said?.ok).toBe(true);
  await ada.getByTestId('park-build').click();
  await expect.poll(async () => (await park(ada)).things.length).toBe(2);
  await expect.poll(async () => (await park(ada)).drawn.waiting).toBe(false);
  await ada.getByTestId('tool-select').click();
  return (await park(ada)).things.find((t) => t.kind === 'coaster')!.id;
}

test('two mates in one train: beside each other, over the top together, both in the photo', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await player(browser, 'Ada', 0, false);
  const errs = [watchErrors(ada)];
  const id = await dipper(ada);
  expect(id, 'the coaster stands').toBeGreaterThan(0);

  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const sam = await player(browser, 'Sam', 1, true);
  errs.push(watchErrors(sam));
  await sam.goto(`./?join=${(await net(ada))!.code}`);
  await expect.poll(async () => (await net(sam))?.state, { timeout: 120_000 }).toBe('playing');
  await expect.poll(async () => (await park(sam)).drawn.waiting, { timeout: 60_000 }).toBe(false);
  expect([await said(ada), await said(sam)]).toEqual([0, 0]);
  // The park's own trains stand at the same place on both screens.
  const [ca, cs] = await Promise.all([ada, sam].map(async (p) => [(await park(p)).clock!, Date.now()]));
  expect(Math.abs(ca![0]! - ca![1]! / 1000 - (cs![0]! - cs![1]! / 1000))).toBeLessThan(0.5);

  // She sits down, and waits; his phone asks him along.
  await ada.evaluate((id) => window.__game!.pickPark(id), id);
  await ada.getByTestId('park-ride').click();
  const ask = sam.getByTestId('mates-ride');
  await expect(ask).toContainText('Ada is on', { timeout: 20_000 });
  await expect(ada.getByTestId('seat-waits')).toContainText('Room for a friend');
  // Until then he sees her train from the map, in place of the park's own (from near enough to tell who is in it).
  await sam.evaluate(async () => {
    const { x, z, yaw } = (await window.__game!.getPark()).mid!;
    window.__game!.setCamera({ x, z, distance: 260, yaw, tilt: 0.3 });
  });
  await expect.poll(async () => (await park(sam)).riding).toEqual([id]);
  expect((await park(sam)).train).not.toBeNull();
  await expect(ask).toBeInViewport({ ratio: 1 });
  await sam.getByTestId('mates-ride-go').tap();
  await expect.poll(async () => (await seat(sam))?.mates.length, { timeout: 20_000 }).toBe(1);
  await expect.poll(async () => (await seat(ada))?.mates.length, { timeout: 20_000 }).toBe(1);
  const seats = [(await seat(ada))!.seat, (await seat(sam))!.seat];
  expect(seats).toEqual([0, 1]);
  await nothingCovered(sam, 'a train that waits');

  // One train: it left at the same moment for both, and is at the same place now.
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  const [a, s] = [(await seat(ada))!, (await seat(sam))!];
  expect(Math.abs(a.left - s.left)).toBeLessThan(5);
  await expect
    .poll(async () => {
      const both = await Promise.all([seat(ada), seat(sam)]);
      return Math.max(...both.map((o) => Math.abs((o!.now - o!.left) / 1000 - o!.t)));
    })
    .toBeLessThan(0.25);

  // Hands up at a press: hers on his screen; and down again at the next.
  await ada.keyboard.press('Space');
  await expect.poll(async () => (await seat(sam))?.mates[0]?.hands).toBe(true);
  await ada.keyboard.press('Space');
  await expect.poll(async () => (await seat(sam))?.mates[0]?.hands).toBe(false);

  // His phone goes into his pocket for a moment, in the middle of it: she knows, and he stays where he sits.
  const pocket = (hidden: boolean) =>
    sam.evaluate((hidden) => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (hidden ? 'hidden' : 'visible'),
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  const asleep = () => ada.evaluate(() => window.__game!.street.mates()!.others[0]!.asleep);
  await pocket(true);
  await expect.poll(asleep).toBe(true);
  expect((await seat(ada))!.mates.map((o) => o.seat)).toEqual([1]);
  await ada.screenshot({ path: test.info().outputPath('pocket.png') });
  await pocket(false);
  await expect.poll(asleep).toBe(false);
  expect((await seat(ada))!.mates.map((o) => o.seat)).toEqual([1]);
  expect([await phase(ada), await phase(sam)]).toEqual(['on', 'on']);

  // Home, with a photo each.
  for (const p of [ada, sam]) {
    await expect.poll(() => phase(p), { timeout: 120_000 }).toBe('home');
    await expect(p.getByTestId('seat-home')).toBeInViewport({ ratio: 1 });
  }
  await expect(ada.getByTestId('seat-again')).toContainText('Again with Sam');
  // A ride together is a handful of words, not a stream of them.
  for (const p of [ada, sam]) expect(await said(p)).toBeLessThan(25);

  // Once more: she is first, the train waits for him, and off they go.
  await ada.getByTestId('seat-again').click();
  await expect(ada.getByTestId('seat-waits')).toContainText('Waiting for Sam');
  await sam.getByTestId('seat-again').tap();
  for (const p of [ada, sam]) await expect.poll(() => phase(p), { timeout: 40_000 }).toBe('on');
  expect((await seat(ada))!.mates.length).toBe(1);

  // He is gone in the middle of it: an empty seat, and she rides on to the end.
  await sam.context().close();
  await expect.poll(async () => (await seat(ada))?.mates.length, { timeout: 30_000 }).toBe(0);
  expect(await phase(ada)).toBe('on');
  await expect.poll(() => phase(ada), { timeout: 120_000 }).toBe('home');
  await expect(ada.getByTestId('seat-again')).toHaveText('Again!');
  for (const e of errs) e.check();
});
