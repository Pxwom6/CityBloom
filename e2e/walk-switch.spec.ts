import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { decodeSave, encodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import {
  buildTownViaApi,
  clickMain,
  closeContextsAfterEach,
  newContext,
  openGame,
  watchErrors,
} from './helpers';
import { insets, ownersPhone, phoneProblems, phoneShot } from './phone';
import { phase as riding, rideIn, seat, skip } from './rides';
import { frames, pauseMenu, settings } from './ui';

closeContextsAfterEach();

/**
 * "Step inside", the new-city switch: with it off nobody goes down into that city as a person, so nothing on the page
 * offers to, on a phone or a laptop. It is on unless it is switched off, it stays with the city, and the city’s own
 * Settings have it too.
 */

/** Out of Settings and the menu under it, back to the city. */
async function toCity(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-screen')).toHaveCount(0);
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
}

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

test.describe('switched in a running city', () => {
  test.use({ ...ownersPhone('landscape').use, serviceWorkers: 'block' });

  test('in its own Settings: every way down goes, and comes back', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page, { streetCard: true });
    await insets(page, { left: 47, right: 47, bottom: 21 });
    await open(page, towns.on, true);
    await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 30_000 });
    const down = page.getByTestId('walk-down');
    await expect(down).toBeVisible({ timeout: 30_000 });
    const flip = async () => {
      await pauseMenu(page);
      await page.getByTestId('pause-settings').tap();
      await page.getByTestId('settings-tab-game').tap();
      const it = page.getByTestId('set-walk');
      await it.scrollIntoViewIfNeeded();
      const was = await it.isChecked();
      await it.tap();
      await expect(it).toBeChecked({ checked: !was });
      expect(await phoneProblems(page, '[data-testid="settings-screen"]')).toEqual([]);
      await phoneShot(page, `walk-switch-settings-${was ? 'off' : 'on'}`);
      await toCity(page);
    };
    await flip();
    await expect(down).toHaveCount(0);
    await page.evaluate(() => window.__game!.street.goDown({ x: 257, z: 1401 }));
    await frames(page, 4);
    expect(await page.evaluate(() => window.__game!.street.now())).toBeNull();
    await flip();
    await expect(down).toBeVisible();
    errs.check();
  });
});

test('switched off under somebody in the haunted house: out of it, off the ride, and the city is there again', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  const id = await rideIn(page, 'haunted', false);
  await page.evaluate((id) => window.__game!.pickPark(id), id);
  await page.getByTestId('park-ride').click();
  await expect.poll(() => riding(page)).toBe('on');
  await skip(page, 25);
  // (In there the house is drawn in place of the city.)
  await expect.poll(async () => (await seat(page))!.inside).toBe(true);
  await page.evaluate(() => window.__game!.dispatch({ type: 'setWalk', on: false }));
  await expect(
    page.getByTestId('toast').filter({ hasText: '“Step inside” is off for this city' }),
  ).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => riding(page), { timeout: 30_000 }).toBeNull();
  await expect(page.getByTestId('tool-select')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game!.drawnPixels('terrain'))).toBeGreaterThan(1000);
  // Its card is there as before, and offers no seat in it now.
  await page.evaluate((id) => window.__game!.pickPark(id), id);
  await expect(page.getByTestId('park-queue')).toBeVisible();
  await expect(page.getByTestId('park-ride')).toHaveCount(0);
  errs.check();
});

test('in a shared city the host’s alone: whoever is down there comes up, out of a room too, and is told', async ({
  browser,
}) => {
  test.setTimeout(900_000);
  const player = async (name: string, color: number) => {
    const ctx = await newContext(browser, { viewport: { width: 1000, height: 640 } });
    await ctx.addInitScript(
      ([n, c]) => {
        localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
        const mine = {
          tips: false,
          graphicsChecked: true,
          quality: 'low',
          shadows: false,
          reportsNotice: true,
        };
        const more = { roomIntro: true, streetCard: true, drawDistance: 'near' };
        localStorage.setItem('citybloom.settings', JSON.stringify({ ...mine, ...more }));
      },
      [name, color] as const,
    );
    const page = await ctx.newPage();
    return { page, ...watchErrors(page) };
  };
  const inRoom = (page: Page) =>
    expect
      .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
        timeout: 120_000,
      })
      .toBe('playing');
  const phase = (page: Page) => page.evaluate(() => window.__game!.street.now()?.phase ?? null);

  const a = await player('Ada', 0);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Matesbury');
  await buildTownViaApi(ada);
  await ada.evaluate(() => window.__game!.advance(1440));
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await inRoom(ada);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  const b = await player('Sam', 3);
  const sam = b.page;
  await sam.goto(`./?join=${invite}`);
  await inRoom(sam);

  /** The switch, as the player finds it in Settings. */
  const settingsOf = async (page: Page) => {
    await pauseMenu(page);
    await page.getByTestId('pause-settings').click();
    await page.getByTestId('settings-tab-game').click();
    return page.getByTestId('set-walk');
  };
  const samsSwitch = await settingsOf(sam);
  await expect(samsSwitch).toBeDisabled();
  await expect(sam.locator('.mtoggle', { has: samsSwitch })).toContainText('The host chooses');
  await toCity(sam);
  // (A guest's room panel has no box for it.)
  await sam.getByTestId('room-chip').click();
  await expect(sam.getByTestId('room-leave')).toBeVisible();
  await expect(sam.getByTestId('room-walk-toggle')).toHaveCount(0);
  await sam.keyboard.press('Escape');

  // Sam is indoors, off the street he walked down.
  const hz = (await ada.evaluate(() => window.__game!.getState())).highwayZ as number;
  await sam.evaluate((z) => window.__game!.street.goDown({ x: 200, z: z + 9 }), hz);
  await expect.poll(() => phase(sam), { timeout: 240_000 }).toBe('on');
  const home = await sam.evaluate(
    () => window.__game!.getBuildings().find((x) => x.def.startsWith('R') && x.state === 1)!.id,
  );
  await sam.evaluate((id) => window.__game!.goInside({ building: id }), home);
  await expect
    .poll(() => sam.evaluate(() => window.__game!.getInside()?.phase ?? null), { timeout: 120_000 })
    .toBe('open');

  const adas = await settingsOf(ada);
  await adas.click();
  await expect(adas).not.toBeChecked();
  await expect(sam.getByTestId('toast').filter({ hasText: 'Ada switched “Step inside” off' })).toBeVisible({
    timeout: 60_000,
  });
  await expect.poll(() => sam.evaluate(() => window.__game!.getInside())).toBeNull();
  await expect.poll(() => phase(sam), { timeout: 60_000 }).toBeNull();
  await expect(sam.getByTestId('tool-walk')).toHaveCount(0);
  // And on again, for both of them: from the room's own settings, where a host would look for it too.
  await toCity(ada);
  await ada.getByTestId('room-chip').click();
  await expect(ada.getByTestId('room-walk-toggle')).not.toBeChecked();
  await ada.getByTestId('room-walk-toggle').click();
  await expect(ada.getByTestId('room-walk-toggle')).toBeChecked();
  await expect(sam.getByTestId('tool-walk')).toBeVisible({ timeout: 60_000 });
  const hashes = () => Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
  await ada.getByTestId('speed-0').click();
  await expect.poll(async () => new Set(await hashes()).size, { timeout: 60_000 }).toBe(1);
  a.check();
  b.check();
});
