import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, keepNotices, openGame, serveTownViaApi, watchErrors } from './helpers';
import { choose, findSpot, frames, screen, settings, state } from './ui';

/**
 * What every new player met in their first hour (December 2026), where only a page can show it: a tool's
 * tooltip over the options it had just opened, notices over the options of the tool in hand, a red
 * "Overlaps another building" on each new building, a free power plant nobody could build, a pump that
 * promised to show the ground water, a road off on its own ticked off as the first, and an abandoned
 * home that wouldn't say why.
 */

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The buttons and sliders of the options row a notice or a tooltip stands over. */
async function covered(page: Page, by: string): Promise<string[]> {
  return page.evaluate((by) => {
    const over = [...document.querySelectorAll(by)].map((e) => e.getBoundingClientRect());
    return [...document.querySelectorAll<HTMLElement>('.subbar button, .subbar input')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return over.some((o) => o.left < r.right && r.left < o.right && o.top < r.bottom && r.top < o.bottom);
      })
      .map((e) => e.dataset.testid ?? e.tagName);
  }, by);
}

const looking = (page: Page) =>
  page.evaluate(async () => {
    const g = window.__game!;
    const cz = (await g.getState()).highwayZ;
    g.setCamera({ x: 300, z: cz + 40, distance: 760, yaw: 0, tilt: 0.55 });
    await g.waitFrames(2);
    return cz;
  });

test('a tool’s tooltip gets out of the way of the options its click opens', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page);
  // (The mouse has been somewhere first: a button that comes up under one lying still says nothing yet.)
  await page.mouse.move(640, 300);
  const tips = page.locator('.tip');
  for (const [tool, options] of [
    ['tool-power', 'place-options'],
    ['tool-road', 'road-options'],
    ['tool-zone', 'zone-options'],
    ['tool-fire', 'place-options'],
  ] as const) {
    const button = page.getByTestId(tool);
    await button.hover();
    await expect(tips, `${tool}: the tooltip shows before it is pressed`).toHaveCount(1);
    await button.click();
    await expect(page.getByTestId(options)).toBeVisible();
    // The mouse stays where it is, on the button: nothing over what the press opened.
    await expect(tips, `${tool}: gone once pressed`).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await covered(page, '.tip'), tool).toEqual([]);
    // Off it and back, with its options still open: still none. Another button's comes as ever.
    await page.mouse.move(640, 300);
    await button.hover();
    await page.waitForTimeout(200);
    await expect(tips, `${tool}: none over its own open options`).toHaveCount(0);
    await page.getByTestId('tool-select').hover();
    await expect(tips).toHaveCount(1);
    await page.getByTestId('tool-select').click();
  }
  errs.check();
});

test('notices stand clear of the options of the tool in hand, and a new building of red', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await keepNotices(page, 1800);
  await page.setViewportSize({ width: 1440, height: 900 });
  await openGame(page);
  await buildTownViaApi(page);
  const cz = await looking(page);
  const toast = page.getByTestId('toast');

  // Power has no free plant that belongs to a region's great work (this city is on its own).
  await page.getByTestId('tool-power').click();
  await expect(page.getByTestId('place-wind')).toBeVisible();
  await expect(page.getByTestId('place-sunfield')).toHaveCount(0);
  // (Placed by hand: the shared step puts the tool away, and it is what stays with the tool out that counts.)
  await choose(page, 'place-wind');
  const at = await findSpot(
    page,
    [
      [450, cz - 30],
      [170, cz - 30],
      [360, cz + 30],
    ],
    'a turbine',
  );
  const spot = await screen(page, ...at);
  await page.mouse.click(spot.x, spot.y);
  await expect(toast.filter({ hasText: 'Wind turbines built' })).toBeVisible();
  // The mouse hasn't moved: no footprint or hint over what it just built.
  await expect(page.getByTestId('tool-hint')).toHaveCount(0);
  await page.waitForTimeout(600);
  await expect(page.getByTestId('tool-hint')).toHaveCount(0);
  await expect(page.getByTestId('place-options')).toBeVisible();
  expect(await covered(page, '.toast'), 'power row').toEqual([]);

  // The road tool's long row, which took the worst of it.
  await page.getByTestId('tool-road').click();
  await expect(page.getByTestId('road-options')).toBeVisible();
  await page.getByTestId('tool-undo').click();
  await expect(toast.first()).toBeVisible();
  expect(await covered(page, '.toast'), 'road row').toEqual([]);
  // With no tool out they come down to the bar again.
  const up = (await toast.first().boundingBox())!;
  await page.getByTestId('tool-select').click();
  await page.getByTestId('tool-redo').click();
  await expect(page.getByTestId('road-options')).toHaveCount(0);
  await expect.poll(async () => (await toast.last().boundingBox())?.y ?? 0).toBeGreaterThan(up.y);
  const bar = (await page.getByTestId('toolbar').boundingBox())!;
  expect(overlap((await toast.last().boundingBox())!, bar)).toBe(false);
  errs.check();
});

test('a pump in hand shows the ground water, and what it would give at the spot', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page);
  await buildTownViaApi(page);
  const cz = await looking(page);
  await page.getByTestId('tool-water').click();
  await expect(page.getByTestId('map-legend')).toHaveCount(0);
  await choose(page, 'place-pump');
  await expect(page.getByTestId('map-legend')).toContainText('Groundwater');
  await expect(page.getByTestId('map-legend')).toContainText('Plenty of water');
  await findSpot(
    page,
    [
      [450, cz - 30],
      [170, cz - 30],
      [360, cz + 30],
    ],
    'a pump',
  );
  await expect(page.getByTestId('tool-hint')).toContainText(/about \d+ of 260 water here/);
  await page.screenshot({ path: 'test-results/first-hour-pump.png' });
  // Put away with the tool.
  await page.getByTestId('tool-select').click();
  await expect(page.getByTestId('map-legend')).toHaveCount(0);
  errs.check();
});

test('the tutorial waits for a road that reaches the highway, with the clock still', async ({ page }) => {
  const errs = watchErrors(page);
  await settings(page, { reportsNotice: true });
  await page.goto('./?new=1&name=Firstville&tutorial=1&seed=maplewood');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  const card = page.getByTestId('tutorial');
  await expect(card).toHaveAttribute('data-step', 'welcome');
  await expect(page.getByTestId('speed-0')).toHaveClass(/active/);
  await page.getByTestId('tutorial-next').click();
  await expect(card).toHaveAttribute('data-step', 'road');
  const cz = await looking(page);
  // Beside the highway's end, not on it.
  const draw = async (pts: [number, number][]) => {
    await page.getByTestId('tool-road').click();
    await choose(page, 'road-street');
    const from = await screen(page, ...pts[0]!);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const to = await screen(page, ...pts[1]!);
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    await page.getByTestId('tool-select').click();
    await frames(page);
  };
  const before = (await state(page)).segments;
  await draw([
    [150, cz + 90],
    [330, cz + 90],
  ]);
  await expect.poll(async () => (await state(page)).segments).toBe(before + 1);
  await expect(card).toContainText('doesn’t reach the highway yet');
  // (The tutorial looks every two seconds.)
  await page.waitForTimeout(2_600);
  await expect(card).toHaveAttribute('data-step', 'road');
  await page.screenshot({ path: 'test-results/first-hour-road.png' });
  await draw([
    [24, cz],
    [150, cz + 90],
  ]);
  await expect(card).toHaveAttribute('data-step', 'homes', { timeout: 15_000 });
  errs.check();
});

test('an abandoned home says why it stands empty', async ({ page }) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  await openGame(page);
  await buildTownViaApi(page);
  await serveTownViaApi(page);
  await page.evaluate(() => window.__game!.advance(1440 * 4));
  // The power goes, and with it, two months on, the people.
  const plants = await page.evaluate(async () => {
    const g = window.__game!;
    const ids = g.getCivics().filter((c) => ['coal', 'wind', 'gas'].includes(c.def));
    for (const c of ids) await g.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    return ids.length;
  });
  expect(plants).toBeGreaterThan(0);
  await page.evaluate(() => window.__game!.advance(60 * 56));
  const home = await page.evaluate(
    () => window.__game!.getBuildings().find((b) => b.zone === 1 && b.state === 2) ?? null,
  );
  expect(home).not.toBeNull();
  await page.evaluate(
    (h) => window.__game!.setCamera({ x: h.x, z: h.z, distance: 220, yaw: 0, tilt: 0.7 }),
    home!,
  );
  await frames(page, 3);
  const p = await screen(page, home!.x, home!.z);
  await page.mouse.click(p.x, p.y);
  const why = page.getByTestId('inspector-why-empty');
  await expect(why).toContainText('Why it stands empty');
  await expect(why).toContainText('No power');
  await expect(page.getByTestId('inspector-needs')).toContainText('build or expand a power plant');
  await expect(why).toContainText(/falls into ruin in about/);
  await page.screenshot({ path: 'test-results/first-hour-abandoned.png' });
  errs.check();
});
