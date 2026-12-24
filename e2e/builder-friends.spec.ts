import { expect, test, type Browser, type Page } from '@playwright/test';
import { blackShare, closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { findSpot, frames, screen } from './ui';

closeContextsAfterEach();

/**
 * Two friends in one city: Ada builds a castle and stands it by the road, and Sam sees it there straight away, by
 * its shape and in its colours but not by the name she gave it; she changes it, and he sees that too.
 */

const owned = (p: Page) => p.evaluate(() => window.__game!.getMyBuildings());
const net = (p: Page) => p.evaluate(() => window.__game!.getNet());

async function player(browser: Browser, name: string, color: number): Promise<Page> {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 720 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      const mine = { tips: false, graphicsChecked: true, quality: 'low', shadows: false, timelapse: false };
      localStorage.setItem(key, JSON.stringify({ ...s, ...mine }));
    },
    [name, color] as const,
  );
  return ctx.newPage();
}

test('a friend sees what is built in a shared city as soon as it stands, and never what it is called', async ({
  browser,
}) => {
  test.setTimeout(480_000);
  const ada = await player(browser, 'Ada', 0);
  const errs = watchErrors(ada);
  await openGame(ada, '&seed=mybuild2&preset=river&name=Twinbrook');
  const c = await ada.evaluate(async () => {
    const g = window.__game!;
    g.setSpeed(0);
    const c = { x: 24, z: (await g.getState()).highwayZ };
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + 420, z: c.z }] });
    g.setCamera({ x: c.x + 180, z: c.z - 20, distance: 300, yaw: 0, tilt: 0.75 });
    return c;
  });
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  const code = (await net(ada))!.code;
  await ada.getByTestId('speed-0').click();
  await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  const sam = await player(browser, 'Sam', 1);
  await sam.goto(`./?join=${code}`);
  await sam.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 120_000,
  });
  await expect.poll(async () => (await net(sam))?.state, { timeout: 90_000 }).toBe('playing');

  // Ada: the ready-made castle, a name of her own, and into the city.
  const click = (id: string) => ada.getByTestId(id).click();
  await click('tool-landmark');
  await click('place-build');
  await click('builder-start-castle');
  await click('builder-done');
  await ada.getByTestId('builder-name').fill('Ada’s secret den');
  await expect(ada.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
  await click('builder-place');
  await expect(ada.getByTestId('builder')).toHaveCount(0);
  const spots = [120, 180, 240].map((dx) => [c.x + dx, c.z - 26] as [number, number]);
  const p = await screen(ada, ...(await findSpot(ada, spots, 'the castle')));
  await ada.mouse.click(p.x, p.y);
  const look = async (page: Page) =>
    page.evaluate(() => window.__game!.getCivics().find((x) => x.def.startsWith('landmark'))?.look ?? null);
  await expect.poll(() => look(ada), { timeout: 20_000 }).not.toBeNull();
  const hash = (await look(ada))!;

  // Sam's page: it is there, drawn, and called what the game calls it.
  const there = async () => {
    const m = await owned(sam);
    return { models: m.models.map((x) => [x.hash, x.mine, x.name]), drawn: m.drawn };
  };
  await expect.poll(there, { timeout: 60_000 }).toEqual({ models: [[hash, false, 'Castle']], drawn: 1 });
  const at = await sam.evaluate(() => {
    const l = window.__game!.getCivics().find((x) => x.def.startsWith('landmark'))!;
    window.__game!.setCamera({ x: l.x, z: l.z, distance: 130, yaw: 0.4, tilt: 0.65 });
    return { x: l.x, z: l.z };
  });
  await frames(sam, 4);
  const seen = await sam.screenshot({ path: 'test-results/builder-friend.png' });
  expect(await blackShare(sam, seen)).toBeLessThan(0.02);
  const on = await screen(sam, at.x, at.z);
  await sam.mouse.click(on.x, on.y);
  await expect(sam.getByTestId('inspector-name')).toHaveText('Castle');
  expect(await sam.evaluate(() => document.body.innerText)).not.toContain('secret');

  // She puts a duck on it: he sees that one next.
  await ada.evaluate(
    (at) => window.__game!.setCamera({ x: at.x, z: at.z, distance: 160, yaw: 0, tilt: 0.75 }),
    at,
  );
  await ada.keyboard.press('Escape');
  await frames(ada, 3);
  const mine = await screen(ada, at.x, at.z);
  await ada.mouse.click(mine.x, mine.y);
  await click('inspector-mine');
  await click('builder-shelf-fun');
  await click('builder-tile-duck');
  await click('builder-done');
  await expect(ada.getByTestId('builder-wear')).toBeEnabled({ timeout: 30_000 });
  await click('builder-wear');
  await expect.poll(() => look(sam), { timeout: 30_000 }).not.toBe(hash);
  await expect
    .poll(async () => (await there()).models.map((m) => m[2]), { timeout: 60_000 })
    .toContain('Castle with a giant duck');
  await expect.poll(async () => (await there()).drawn).toBe(1);
  errs.check();
});
