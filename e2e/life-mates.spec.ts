import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { lifeReady } from '../src/data/cityLife';
import { buildTownViaApi, closeContextsAfterEach, newContext, openGame, shot, watchErrors } from './helpers';
import { phone, phoneShot } from './phone';
import { screen } from './ui';

/**
 * What friends in one city see of each other's City Life, online and peer to peer: the host's looks on the town, the
 * same issue of the paper on every page (and for one who comes in a month later), a brush over the sand with its
 * name, a goal cheered; a player whose line went shown the city as it is on coming back; and the way back into the room
 * from the main menu, where a page thrown away opens again.
 */
closeContextsAfterEach();
test.skip(!lifeReady('paper') || !lifeReady('stickers') || !lifeReady('water'), 'City Life is off');

const LOOKS = { bus: 'bus-bee', lamp: 'lamp-candy' };

async function player(browser: Browser, name: string, color: number, device: BrowserContextOptions = {}) {
  const ctx = await newContext(browser, { viewport: { width: 1180, height: 720 }, ...device });
  await ctx.addInitScript(
    ([n, c, looks]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(
        key,
        JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low', reportsNotice: true }),
      );
      if (n === 'Ada' && !localStorage.getItem('citybloom.stickers'))
        localStorage.setItem(
          'citybloom.stickers',
          JSON.stringify({ won: { dizzy: 1, nightOwl: 1, roomForOneMore: 1 }, counts: {}, looks }),
        );
    },
    [name, color, LOOKS] as const,
  );
  const page = await ctx.newPage();
  // (With the line down the browser says so itself, each time the page tries it.)
  const { errors } = watchErrors(page);
  const check = () => expect(errors.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED'))).toEqual([]);
  return { page, check };
}

const net = (page: Page) => page.evaluate(() => window.__game!.getNet());
const town = async (page: Page) => (await page.evaluate(() => window.__game!.getStickers())).town;
const papers = (page: Page) =>
  page.evaluate(() =>
    window
      .__game!.getPaper()
      // (Whether this player has opened it is their own business.)
      .issues.map(({ opened: _opened, ...i }) => i),
  );
const playing = (page: Page) =>
  expect
    .poll(
      // (A page on its way from the menu into the room answers nothing for a moment.)
      () => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''),
      { timeout: 120_000 },
    )
    .toBe('playing');

async function join(page: Page, invite: string): Promise<void> {
  await page.goto(`./?join=${invite}`);
  await playing(page);
}

for (const kind of ['online', 'p2p'] as const)
  test(`${kind}: one paper, one town’s paint, a brush and a cheer, and the way back`, async ({ browser }) => {
    test.setTimeout(480_000);
    const a = await player(browser, 'Ada', 0);
    const ada = a.page;
    await openGame(ada, '&seed=port&preset=coast&name=Bayford');
    await ada.evaluate(() => window.__game!.dispatch({ type: 'setDisasters', on: false }));
    await buildTownViaApi(ada);
    await ada.evaluate(async () => {
      const g = window.__game!;
      const hz = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
      for (const def of ['coal', 'pump', 'treatment']) await g.placeCivic(def, { x: 264, z: hz + 120 });
      // Two papers of its own, then the last evening of a month.
      for (let m = 0; m < 2; m++) {
        await g.advance(1440);
        await g.waitFrames(3);
      }
      const t = (await g.getState()).tick + 420;
      await g.advance(1440 - (t % 1440) - 5 * 60);
    });
    await expect.poll(async () => (await papers(ada)).length, { timeout: 60_000 }).toBe(2);
    const alone = await papers(ada);
    await ada.keyboard.press('Escape');
    await ada.getByTestId(kind === 'online' ? 'pause-invite' : 'pause-invite-p2p').click();
    await playing(ada);
    await ada.getByTestId('speed-0').click();
    const { invite } = (await net(ada))!;

    // Sam comes in: Ada's paint, and Ada's papers so far, word for word.
    const s = await player(browser, 'Sam', 1);
    const sam = s.page;
    await join(sam, invite);
    await expect.poll(() => town(sam)).toEqual({ looks: LOOKS, whose: 'Ada' });
    const words = (list: Awaited<ReturnType<typeof papers>>) => list.map(({ shared: _s, ...i }) => i);
    await expect.poll(async () => words(await papers(sam)), { timeout: 30_000 }).toEqual(words(alone));
    // She puts the plain lamps back: they are back on his page too.
    await ada.keyboard.press('Escape');
    await openPanel(ada, 'stickers');
    await ada.getByTestId('sticker-looks-tab').click();
    await ada.getByTestId('look-lamp-own').click();
    await expect.poll(() => town(sam)).toEqual({ looks: { bus: 'bus-bee' }, whose: 'Ada' });
    await ada.keyboard.press('Escape');

    // Sam's brush over the sand: Ada sees the ring of it, and what he is at.
    const sand = await sam.evaluate(async () => {
      const g = window.__game!;
      for (let z = 300; z < 1900; z += 40)
        for (let x = 1300; x < 1900; x += 8)
          if (
            (
              await g.preview({
                type: 'paintBeach',
                on: true,
                area: { kind: 'brush', points: [{ x, z }], radius: 32 },
              })
            ).ok
          )
            return { x, z };
      return null;
    });
    expect(sand).not.toBeNull();
    for (const p of [ada, sam])
      await p.evaluate(async ({ x, z }) => {
        window.__game!.setCamera({ x, z, distance: 320, yaw: 0, tilt: 0.3 });
        await window.__game!.waitFrames(4);
      }, sand!);
    await sam.getByTestId('tool-parks').click();
    await sam.getByTestId('tool-beach').click();
    const at = await screen(sam, sand!.x, sand!.z);
    await sam.mouse.move(at.x, at.y, { steps: 4 });
    const tag = ada.locator('.presence-name', { hasText: 'Sam: beach' });
    await expect(tag).toBeVisible();
    if (kind === 'online') await shot(ada, 'life-mates-brush');
    await sam.getByTestId('tool-select').click();
    await expect(tag).toHaveCount(0);

    // A quick reaction: over Sam on Ada's map, and said.
    await sam.getByTestId('room-chip').click();
    await sam.getByTestId('cheer-4').click();
    await expect(ada.getByTestId('toast').filter({ hasText: 'Sam: 🎉' })).toBeVisible();

    // The month closes: one issue, the same on both pages, each with a picture of its own.
    await ada.getByTestId('speed-3').click();
    const n = alone.length + 1;
    for (const p of [ada, sam])
      await expect.poll(async () => (await papers(p)).length, { timeout: 120_000 }).toBe(n);
    await ada.getByTestId('speed-0').click();
    const [mine, his] = [await papers(ada), await papers(sam)];
    expect(his[0]).toEqual(mine[0]);
    expect(mine[0]).toMatchObject({ no: alone[0]!.no + 1, shared: true });
    expect((await sam.evaluate(() => window.__game!.getPaper())).pictures[0]).toBeGreaterThan(1_000);
    await sam.getByTestId('speed-0').click();
    await sam.keyboard.press('Escape');
    await openPanel(sam, 'paper');
    await expect(sam.getByTestId('paper-shared')).toHaveText(
      'Ada’s town paper. Everybody here has this issue.',
    );
    if (kind === 'online') await shot(sam, 'life-mates-paper');

    // Sam's line goes, and the city goes on without him: a street, and then Kit coming in, for whom the room takes a
    // new copy of the city.
    if (kind === 'online') {
      await sam.context().setOffline(true);
      await sam.evaluate(() => window.__game!.netDrop());
      const built = await ada.evaluate(async () => {
        const g = window.__game!;
        const z = (await g.getState()).highwayZ;
        const r = await g.dispatch({
          type: 'buildRoad',
          road: 'street',
          points: [
            { x: 60, z: z - 160 },
            { x: 60, z: z + 60 },
          ],
        });
        return r.ok ? '' : r.reason;
      });
      expect(built).toBe('');
    }

    // Kit comes in on a phone, after the paper: it is on Kit's stand all the same.
    const k = await player(browser, 'Kit', 2, phone('iPhone 13', 'portrait'));
    const kit = k.page;
    await join(kit, invite);
    await expect.poll(async () => words(await papers(kit)), { timeout: 60_000 }).toEqual(words(mine));

    // Sam is back, and his page shows the city as it is now, not as it was when he left it.
    if (kind === 'online') {
      await sam.context().setOffline(false);
      const map = (p: Page) =>
        p.evaluate(async () => {
          const g = window.__game!;
          const { segments, nodes } = await g.getState();
          return { segments, nodes, street: g.segmentAt(60, (await g.getState()).highwayZ - 100)?.id ?? 0 };
        });
      await expect.poll(async () => (await net(sam))!.state, { timeout: 60_000 }).toBe('playing');
      await expect.poll(() => map(sam), { timeout: 30_000 }).toEqual(await map(ada));
      expect((await map(sam)).street).toBeGreaterThan(0);
    }

    // Kit's phone threw the page away: it opens at the main menu, which leads back into the room.
    const { you } = (await net(kit))!;
    await kit.goto('./');
    await expect(kit.getByTestId('main-room')).toHaveText(/Ada’s room: Back to Bayford/);
    if (kind === 'online') await phoneShot(kit, 'life-mates-way-back');
    await kit.getByTestId('main-room').tap();
    await playing(kit);
    expect((await net(kit))!.you).toBe(you);
    const same = async () =>
      await Promise.all([ada, sam, kit].map((p) => p.evaluate(() => window.__game!.hash())));
    await expect.poll(async () => new Set(await same()).size, { timeout: 60_000 }).toBe(1);

    // Left by its own button, there is no way back to offer, and the copy wears the player's own paint.
    await sam.keyboard.press('Escape');
    if (!(await sam.getByTestId('room-leave').count())) await sam.getByTestId('room-chip').click();
    await sam.getByTestId('room-leave').click();
    await expect.poll(() => town(sam)).toEqual({ looks: {}, whose: null });
    await sam.goto('./');
    await expect(sam.getByTestId('main-play')).toBeVisible({ timeout: 90_000 });
    await expect(sam.getByTestId('main-room')).toHaveCount(0);
    for (const x of [a, s, k]) x.check();
  });

/** A City Life panel, by its button, which a narrow window folds away. */
async function openPanel(page: Page, id: string): Promise<void> {
  if (!(await page.getByTestId(`open-${id}`).isVisible())) await page.getByTestId('open-more').click();
  await page.getByTestId(`open-${id}`).click();
  await expect(page.getByTestId(`${id}-panel`)).toBeVisible();
}
