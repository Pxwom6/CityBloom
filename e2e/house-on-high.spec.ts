import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../src/client/saves';
import { HIGH_STEPS } from '../src/data/highStreet';
import { HOME } from '../src/data/home';
import type { Command } from '../src/sim/commands';
import { homeIn } from '../src/sim/systems/home';
import { roadsidePose } from '../src/sim/world/civic';
import { avenue, highTown } from '../tests/highTown';
import { watchErrors } from './helpers';
import { openTown } from './smallTown';

/**
 * The mayor lives on the High Street, with a flag down the road (docs/plans/mayors-house.md, high-street.md, the-dig.md):
 * down to the bell between benches and stalls, in by the door, out by the slide into the pond, and back on to the street.
 */
let town: Buffer;
test.beforeAll(() => {
  test.setTimeout(300_000);
  const sim = highTown('citybloom', 9);
  const go = (cmd: Command) => {
    const r = sim.dispatch(cmd);
    if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  };
  go({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  const seg = avenue(sim)[1]!;
  // (Where a bench would stand before the gate, if nobody lived there: tests/houseOnHigh.test.ts.)
  const long = sim.net.curve(seg).length;
  let stands = false;
  for (let at = 20; at < long - 10 && !stands; at += 1) {
    const { x, z, angle, side } = roadsidePose(sim.net, seg, at, 1, HOME.d);
    stands = sim.dispatch({ type: 'placeBuilding', def: 'mayorhouse', x, z, angle, side }).ok;
  }
  const { id } = homeIn(sim.state)!;
  go({ type: 'homeDo', civic: id, work: 'slide' });
  go({ type: 'homeDo', civic: id, work: 'pond' });
  for (let step = 1; step <= HIGH_STEPS; step++)
    go({ type: 'highStreet', step, ...(step === 1 ? { seg } : {}) });
  town = Buffer.from(encodeSave(sim.save()));
});

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/${name}.png` });
const down = (page: Page) => page.evaluate(() => window.__game!.street.now());
const inside = async (page: Page, door: number) => {
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect.poll(() => page.evaluate(() => window.__game!.getInside()?.door)).toBe(door);
};

test('the mayor on the High Street: the bell, in by the door, out by the slide, and on to the market', async ({
  page,
}) => {
  test.setTimeout(500_000);
  const errs = watchErrors(page);
  await openTown(page, town, false);
  await page.evaluate(async () => {
    const g = window.__game!;
    g.setSpeed(0);
    const { tick } = await g.getState();
    // (Eleven o'clock: tick 0 is seven.)
    await g.advance((((240 - (tick % 1440)) % 1440) + 1440) % 1440);
  });
  await expect
    .poll(() => page.evaluate(() => window.__game!.getHighStreet().drawn?.stalls ?? 0), { timeout: 60_000 })
    .toBeGreaterThan(0);
  const { id, x, z } = (await page.evaluate(() => window.__game!.getHome())).house!;
  await page.evaluate(
    ({ x, z }) => window.__game!.setCamera({ x, z, distance: 95, yaw: 0.5, tilt: 0.75 }),
    { x, z },
  );
  await page.evaluate(() => window.__game!.waitFrames(6));
  await shot(page, 'house-on-high-map');

  await page.evaluate(() => window.__game!.street.game().home.answer(true));
  await expect.poll(async () => (await down(page))?.phase, { timeout: 120_000 }).toBe('on');
  await expect(page.getByTestId('street-offer')).toHaveText(/Ring the bell/, { timeout: 60_000 });
  await shot(page, 'house-on-high-gate');
  await page.keyboard.press('KeyG');
  await expect(page.getByText('Nobody is in. You’re out here.')).toBeVisible();

  const door = await page.evaluate((id) => {
    const d = window.__game!.street.doors(60, 3).find((d) => d.kind === 'civic' && d.id === id)!;
    window.__game!.street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1);
    return d;
  }, id);
  await page.keyboard.down('KeyW');
  await expect
    .poll(
      async () => {
        const at = (await down(page))!;
        return Math.hypot(at.x - door.x, at.z - door.z) < 2.6 ? at.offer?.label : null;
      },
      { timeout: 60_000 },
    )
    .toBe('Go in')
    .finally(() => page.keyboard.up('KeyW'));
  await page.keyboard.press('KeyG');
  await inside(page, 0);
  await page.getByTestId('inside-next').click();
  await inside(page, 1);
  const mouth = (await page.evaluate(() => window.__game!.getInside()))!.toys.find(
    (t) => t.name === 'the slide',
  )!;
  await page.mouse.click(mouth.x, mouth.y);
  await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await down(page))?.indoors, { timeout: 30_000 }).toBe('out');
  const landed = (await down(page))!;
  expect(Math.hypot(landed.x - door.x, landed.z - door.z)).toBeGreaterThan(8);

  // And there is the market, before their own gate.
  await page.evaluate(() => {
    const g = window.__game!;
    const o = g.street.game().renderer.high.effects!.plan!.stalls[0]!;
    const [c, s] = [Math.cos(o.yaw), Math.sin(o.yaw)];
    g.street.put(o.x + 1.6 * s, o.z + 1.6 * c, Math.atan2(-c, -s));
  });
  await expect(page.getByTestId('street-offer')).toBeVisible({ timeout: 30_000 });
  errs.check();
});
