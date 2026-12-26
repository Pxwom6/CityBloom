import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { decodeSave, encodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems, phoneShot } from './phone';
import { frames, settings } from './ui';

/**
 * "Step inside", the new-city switch: with it off nobody goes down into that city as a person, so nothing on the page
 * offers to, on a phone or a laptop. It is on unless it is switched off, and it stays with the city.
 */
/** Two houses' street in Ashton, well inside the town. */
const STREET = { x: 257, z: 1401 };
const towns = { on: Buffer.alloc(0), off: Buffer.alloc(0) };

test.beforeAll(() => {
  towns.on = readFileSync('Saves/Ashton.citybloom');
  const sim = Sim.fromSave(decodeSave(towns.on));
  sim.state.options.walk = false;
  towns.off = Buffer.from(encodeSave(sim.save()));
});

const playing = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );

async function open(page: Page, buffer: Buffer, tap: boolean): Promise<void> {
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer }),
  ]);
  await playing(page);
  await frames(page, 3);
}

/** Over a building (or the street), from straight above, and a tap or a click on it: its card is open. */
async function pick(page: Page, what: 'home' | 'street', tap: boolean): Promise<void> {
  const spots = await page.evaluate(
    ({ what, at }) =>
      what === 'street'
        ? [at]
        : window
            .__game!.getBuildings()
            .filter((b) => b.def.startsWith('R') && b.state === 1)
            .slice(0, 12)
            .map((b) => ({ x: b.x, z: b.z })),
    { what, at: STREET },
  );
  const card = page.getByTestId(what === 'street' ? 'road-traffic' : 'inspector');
  for (const s of spots) {
    const p = await page.evaluate(async (s) => {
      const g = window.__game!;
      g.setCamera({ ...s, distance: 130, yaw: 0, tilt: 0 });
      await g.waitFrames(3);
      const p = g.worldToScreen(s.x, s.z);
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS' ? p : null;
    }, s);
    if (!p) continue;
    if (tap) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    const there = await card
      .waitFor({ timeout: 8_000 })
      .then(() => true)
      .catch(() => false);
    if (there) return;
  }
  throw new Error(`no ${what} could be picked`);
}

test.describe('on the owner’s phone, sideways', () => {
  test.use({ ...ownersPhone('landscape').use, serviceWorkers: 'block' });

  test('the switch is on the new-city screen, on until it is tapped, and goes with the city', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page);
    await insets(page, { left: 47, right: 47, bottom: 21 });
    await page.goto('./');
    await clickMain(page, 'main-new', { timeout: 120_000, tap: true });
    const step = page.getByTestId('new-walk');
    await expect(step).toBeChecked();
    await step.scrollIntoViewIfNeeded();
    expect(await phoneProblems(page, '[data-testid="new-game"]')).toEqual([]);
    await phoneShot(page, 'walk-switch-phone');
    await step.tap();
    await expect(step).not.toBeChecked();
    if (await page.getByTestId('new-tutorial').isChecked()) await page.getByTestId('new-tutorial').tap();
    await page.getByTestId('new-start').tap();
    await page.waitForURL(/walk=0/);
    await playing(page);
    // The rest of the More sheet is there; the way down isn't.
    await page.getByTestId('tool-more').tap();
    await expect(page.getByTestId('tool-photo')).toBeVisible();
    await expect(page.getByTestId('tool-walk')).toHaveCount(0);
    errs.check();
  });

  for (const which of ['on', 'off'] as const)
    test(`a town with it ${which}: ${which === 'on' ? 'every way down is offered' : 'nothing offers to go down'}`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      const n = which === 'on' ? 1 : 0;
      await settings(page, { streetCard: true });
      await open(page, towns[which], true);
      await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 30_000 });
      if (n) await expect(page.getByTestId('walk-down')).toBeVisible({ timeout: 30_000 });
      else await expect(page.getByTestId('walk-down')).toHaveCount(0);
      await phoneShot(page, `walk-switch-town-${which}`);
      await pick(page, 'home', true);
      await expect(page.getByTestId('inspector-inside')).toHaveCount(n);
      await page.evaluate(() => window.__game!.street.goDown({ x: 257, z: 1401 }));
      await frames(page, 4);
      expect(await page.evaluate(() => !!window.__game!.street.now())).toBe(which === 'on');
      errs.check();
    });
});

test('on a laptop: no button, no key and no word about it where it is off', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await settings(page, { streetCard: true });
  await open(page, towns.off, false);
  await expect(page.getByTestId('tool-photo')).toBeVisible();
  await expect(page.getByTestId('tool-walk')).toHaveCount(0);
  await page.keyboard.press('Shift+I');
  await frames(page, 2);
  expect(await page.evaluate(() => window.__game!.getTools().active)).toBe('select');
  await page.keyboard.press('?');
  await expect(page.getByTestId('shortcuts')).toContainText('Data maps');
  await expect(page.getByTestId('shortcuts')).not.toContainText('Down in the street');
  await page.getByTestId('shortcuts-close').click();
  await pick(page, 'street', false);
  await expect(page.getByTestId('walk-here')).toHaveCount(0);
  errs.check();
});
