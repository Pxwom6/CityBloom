import { expect, test, type Page } from '@playwright/test';
import { keepNotices, openGame, watchErrors } from './helpers';
import { answerTap, fingers, insets, nothingCovered, onMap, phone, phoneProblems } from './phone';
import { findSpot, frames, screen, settledHint, untilHour } from './ui';

/**
 * The zoo (docs/plans/zoo.md), through the interface: a gate and three enclosures on an iPhone held sideways, each a
 * tap on its picture and one on Build it, in well under a minute of a player's time; then with a mouse, where the
 * footprint jumps to its place beside the rest; and an enclosure's card, its star's name and a change of animal.
 */

const zoo = (page: Page) => page.evaluate(() => window.__game!.getZoo());
const pieces = (page: Page) =>
  page.evaluate(() =>
    window
      .__game!.getCivics()
      .filter((c) => c.def.startsWith('zoo'))
      .map((c) => c.def),
  );

/** A town's worth of residents without the town: a road from the highway, and everything open. */
async function field(page: Page): Promise<{ x: number; z: number }> {
  return page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    const z = (await g.getState()).highwayZ;
    await g.dispatch({
      type: 'buildRoad',
      road: 'avenue',
      points: [
        { x: 24, z },
        { x: 520, z },
      ],
    });
    return { x: 300, z };
  });
}
const look = (page: Page, at: { x: number; z: number }, distance: number) =>
  page.evaluate(
    ([x, z, distance]) => window.__game!.setCamera({ x: x!, z: z!, distance: distance!, yaw: 0, tilt: 0.6 }),
    [at.x, at.z, distance],
  );

test.describe('on an iPhone held sideways', () => {
  test.use(phone('iPhone 13', 'landscape'));

  test('a gate and three enclosures, two taps each', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await keepNotices(page);
    await insets(page, { left: 47, right: 47, bottom: 21 });
    await openGame(page, '&seed=zoo');
    const at = await field(page);
    await look(page, { x: at.x, z: at.z - 40 }, 330);
    await frames(page, 4);
    const f = await fingers(page);
    let taps = 0;
    const tap = async (id: string) => {
      taps++;
      await page.getByTestId(id).tap();
    };

    // The zoo is among Build's pictures.
    await tap('tool-build');
    await tap('tool-zoo');
    await expect(page.getByTestId('zoo-options')).toBeVisible();
    await expect(page.getByTestId('zoo-note')).toHaveText('Start with the gate');
    expect(await phoneProblems(page, '[data-testid="zoo-options"]')).toEqual([]);
    // An animal first: the gate comes to hand instead, and it is said.
    await tap('place-zoo_penguin');
    await expect(page.getByTestId('toast').filter({ hasText: 'First the gate' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__game!.getTools().place.def)).toBe('zoogate');

    // The gate goes beside the road, where the finger says.
    let gate: { x: number; y: number } | null = null;
    for (const dz of [-24, -30, 24, 30]) {
      const p = await screen(page, at.x, at.z + dz);
      if (await onMap(page, p)) gate ??= p;
    }
    expect(gate, 'a spot beside the road on the open map').not.toBeNull();
    taps++;
    await f.tap(gate!);
    taps++;
    await answerTap(page, 'Zoo gate');
    await expect.poll(() => pieces(page)).toEqual(['zoogate']);

    // Three animals: each is offered its place as soon as it is picked, beside what stands there already.
    const animals = ['zoo_penguin', 'zoo_kangaroo', 'zoo_flamingo'];
    for (const [i, id] of animals.entries()) {
      await tap(`place-${id}`);
      const card = page.getByTestId('tool-question');
      await expect(card).toBeVisible();
      if (i === 0) {
        await nothingCovered(page, 'the question about an enclosure');
        await page.screenshot({ path: 'test-results/zoo/phone-offer.png', scale: 'css' });
      }
      taps++;
      await answerTap(page);
      await expect.poll(() => pieces(page)).toHaveLength(2 + i);
    }
    expect(await pieces(page)).toEqual(['zoogate', ...animals]);
    // Two taps apiece, one to find the zoo and one that was answered with the gate: seconds, not a minute.
    expect(taps).toBeLessThanOrEqual(11);

    // The gate's own keeper looks after two of them; the third waits, and the row says so.
    await untilHour(page, 11);
    await expect(page.getByTestId('zoo-note')).toHaveText('1 waiting for a keeper');
    await tap('place-zookeeper');
    await answerTap(page, 'house');
    await untilHour(page, 12);
    await expect(page.getByTestId('zoo-note')).toHaveText('3 of 12 kinds');
    await expect.poll(async () => (await zoo(page)).summary).toMatchObject({ open: 3, kinds: 3, waiting: 0 });

    // They are to be seen, and people come to see them.
    await expect.poll(async () => (await zoo(page)).drawn.animals, { timeout: 60_000 }).toBeGreaterThan(8);
    await expect.poll(async () => (await zoo(page)).drawn.people).toBeGreaterThan(0);
    await page.screenshot({ path: 'test-results/zoo/phone-zoo.png', scale: 'css' });
    // At night they sleep, and the visitors have gone home.
    await untilHour(page, 23);
    await page.evaluate(() => window.__game!.setSpeed(1));
    await expect
      .poll(async () => (await zoo(page)).drawn, { timeout: 90_000 })
      .toMatchObject({ people: 0, asleep: expect.any(Number) });
    await expect.poll(async () => (await zoo(page)).drawn.asleep, { timeout: 90_000 }).toBeGreaterThan(3);
    errs.check();
  });
});

test('with a mouse: pieces jump to their place, and an enclosure is somebody’s', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=zoo');
  const at = await field(page);
  await look(page, { x: at.x, z: at.z - 70 }, 330);
  await page.getByTestId('tool-parks').click();
  await page.getByTestId('tool-zoo').click();
  await page.getByTestId('place-zoogate').click();
  const spot = await findSpot(
    page,
    [-22, -28, -34].map((dz) => [at.x, at.z + dz] as [number, number]),
    'the gate',
  );
  const p = await screen(page, ...spot);
  await page.mouse.click(p.x, p.y);
  await expect.poll(() => pieces(page)).toEqual(['zoogate']);

  // Pointed at roughly, a lion's enclosure stands square behind the gate.
  await page.getByTestId('place-zoo_lion').click();
  const gate = await page.evaluate(() => window.__game!.getCivics().find((c) => c.def === 'zoogate')!);
  const near = await screen(page, gate.x + 5, gate.z - 34);
  await page.mouse.move(near.x, near.y, { steps: 3 });
  expect((await settledHint(page)).tone).toMatch(/\bok\b/);
  await page.mouse.click(near.x, near.y);
  await expect.poll(() => pieces(page)).toEqual(['zoogate', 'zoo_lion']);
  const lion = await page.evaluate(() => window.__game!.getCivics().find((c) => c.def === 'zoo_lion')!);
  expect(Math.abs(lion.x - gate.x) % 16).toBeCloseTo(0, 0);
  expect(gate.z - lion.z).toBeCloseTo(24, 0);
  await page.getByTestId('tool-select').click();

  // Its card: who everybody asks for, by a name from the list, and somebody else moving in.
  await frames(page, 2);
  const l = await screen(page, lion.x, lion.z);
  await page.mouse.click(l.x, l.y);
  await expect(page.getByTestId('zoo-star')).not.toBeEmpty();
  await page.getByTestId('zoo-rename').click();
  await page.getByTestId('zoo-name-Pavlova').click();
  await expect(page.getByTestId('zoo-star')).toHaveText('Pavlova');
  await page.getByTestId('zoo-swap').click();
  await page.getByTestId('zoo-swap-capybara').click();
  await expect.poll(() => pieces(page)).toEqual(['zoogate', 'zoo_capybara']);
  await expect(page.getByTestId('inspector-name')).toHaveText('Capybaras');
  // Taken back with one press of undo, name and all.
  await page.getByTestId('tool-undo').click();
  await expect.poll(() => pieces(page)).toEqual(['zoogate', 'zoo_lion']);
  await expect(page.getByTestId('zoo-star')).toHaveText('Pavlova');
  errs.check();
});
