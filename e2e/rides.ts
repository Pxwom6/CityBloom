import { expect, type Browser, type Page } from '@playwright/test';
import { newContext, openGame } from './helpers';
import { insets, ownersPhone } from './phone';

/** What the browser tests of the park's rides share: a park with one in it, and players to sit in it. */

export const HELD = ownersPhone('landscape');
export const park = (page: Page) => page.evaluate(() => window.__game!.getPark());
export const seat = async (page: Page) => (await park(page)).seat;
export const phase = async (page: Page) => (await seat(page))?.phase ?? null;

/** A small park by the avenue with this ride in it; the ride's number. `also`: more of the address it is founded by. */
export async function rideIn(
  page: Page,
  kind: 'wheel' | 'tower' | 'ship' | 'carousel' | 'teacups' | 'haunted' | 'slide' | 'dodgems',
  touch: boolean,
  also = '',
): Promise<number> {
  await openGame(page, `&seed=together&preset=river&name=Twinbrook${also}`);
  await page.evaluate(async () => {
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
  await expect.poll(async () => (await park(page)).things.length).toBe(1);
  const press = (id: string) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  for (const id of [touch ? 'tool-build' : 'tool-parks', 'tool-park', 'park-tab-rides', `park-${kind}`])
    await press(id);
  const more = page.getByTestId('tool-question-yes');
  await expect.poll(async () => (await more.isVisible()) || !!(await park(page)).tool?.said?.ok).toBe(true);
  if (await more.isVisible()) await press('tool-question-yes');
  await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
  // (Straight after the answer, on the same spot, the game takes it for the second half of a double tap: then again.)
  await expect(async () => {
    await press('park-build');
    await expect.poll(async () => (await park(page)).things.length, { timeout: 2000 }).toBe(2);
  }).toPass();
  await expect.poll(async () => (await park(page)).drawn.waiting).toBe(false);
  await press('tool-select');
  return (await park(page)).things.find((t) => t.kind === kind)!.id;
}

/** On to so many seconds into the round, and on from there. */
export async function skip(page: Page, t: number): Promise<void> {
  await page.evaluate((t) => window.__game!.seatAt(t), t);
  await expect.poll(async () => (await seat(page))?.t).toBeCloseTo(t, 3);
  await page.evaluate(() => window.__game!.seatAt(null));
}

/** Somebody on a phone held sideways, or at a computer. */
export async function player(browser: Browser, name: string, color: number, phone: boolean): Promise<Page> {
  const ctx = await newContext(browser, phone ? HELD.use : { viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const settings = { tips: false, graphicsChecked: true, quality: 'low', roomIntro: true };
      localStorage.setItem('citybloom.settings', JSON.stringify(settings));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  if (phone) await insets(page, HELD.insets);
  return page;
}
export const net = (p: Page) => p.evaluate(() => window.__game?.getNet() ?? null);
