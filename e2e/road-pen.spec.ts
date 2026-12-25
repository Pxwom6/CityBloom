import { test, expect } from '@playwright/test';
import { openGame } from './helpers';
import { choose, screen } from './ui';

/**
 * Roads drawn click by click in a shared city: the pen stays at the end of each once the room has answered, for the
 * next one to go on from. (The page heard that the road was built a moment before it had the road, took it for one
 * undone again, and put the pen back at its start.)
 */
test('in a shared city the next street goes on from the end of the last, however long one waits', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await openGame(page, '&seed=together&preset=river&name=Twinbrook');
  const cz = await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const points = [24, 504].map((x) => ({ x, z }));
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points });
    return z;
  });
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-invite').click();
  await expect
    .poll(() => page.evaluate(() => window.__game!.getNet()?.state), { timeout: 30_000 })
    .toBe('playing');
  await page.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await page.evaluate(
    (cz) => window.__game!.setCamera({ x: 270, z: cz + 60, distance: 700, yaw: 0, tilt: 0.55 }),
    cz,
  );
  const segments = () => page.evaluate(async () => (await window.__game!.getState()).segments);
  const road = (x: number, z: number) =>
    page.evaluate(([x, z]) => window.__game!.onShow(x!, z!).road, [x, z] as const);
  const click = async (x: number, z: number) => {
    const p = await screen(page, x, z);
    await page.mouse.move(p.x, p.y, { steps: 4 });
    // (The hint names the price before it is pressed, as a player sees it.)
    await page.waitForTimeout(400);
    await page.mouse.click(p.x, p.y);
  };
  await page.getByTestId('tool-road').click();
  await choose(page, 'road-street');
  await click(168, cz);
  let had = await segments();
  for (const [x, z] of [
    [168, cz - 110],
    [290, cz - 110],
    [290, cz - 220],
  ] as const) {
    await click(x, z);
    // The city itself has it, and says so.
    await expect.poll(segments, { timeout: 20_000 }).toBeGreaterThan(had);
    had = await segments();
    await page.waitForTimeout(600);
  }
  const drawn = await Promise.all([road(168, cz - 55), road(230, cz - 110), road(290, cz - 165)]);
  expect(drawn).toEqual([true, true, true]);
  // Nothing across the block, from the start of one to the end of the next.
  expect(await Promise.all([road(229, cz - 55), road(229, cz - 165)])).toEqual([false, false]);
  // Taken back, the pen goes to where the last one began.
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => road(290, cz - 165)).toBe(false);
  await expect.poll(segments, { timeout: 20_000 }).toBeLessThan(had);
  await page.waitForTimeout(600);
  await click(410, cz - 110);
  await expect.poll(() => road(350, cz - 110)).toBe(true);
});
