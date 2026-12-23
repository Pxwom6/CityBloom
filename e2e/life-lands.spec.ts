import { expect, test, type Page } from '@playwright/test';
import { gzipSync, strToU8 } from 'fflate';
import { Player } from '../src/sim/ai/mayor';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { clickMain, openGame, shot, skipGraphicsCheck, watchErrors } from './helpers';
import { fingers, phoneInHand, phoneProblems, type Orient } from './phone';
import { frames, screen, settings, settledHint, state } from './ui';

/**
 * City Life's two new lands (feature 6): both picked from their cards, on a laptop and on a phone upright
 * and sideways, with every card in sight; a town begun on the islands across the causeway and one in the
 * desert, whose pumps say what little they give; and a flash flood, told of before it comes down the dry
 * riverbed.
 */
const LANDS = ['river', 'coast', 'lakes', 'highlands', 'islands', 'desert'];

async function newCity(page: Page): Promise<void> {
  await skipGraphicsCheck(page);
  await settings(page);
  await page.goto('./');
  await clickMain(page, 'main-new', { timeout: 120_000 });
  await expect(page.getByTestId('preset-desert')).toBeVisible();
}

/** The land cards not wholly in sight, between the screen's head and foot. */
const hidden = (page: Page) =>
  page.evaluate((lands) => {
    const body = document.querySelector('.newcity .mscreen-body')!.getBoundingClientRect();
    return lands.filter((l) => {
      const r = document.querySelector(`[data-testid="preset-${l}"]`)!.getBoundingClientRect();
      return r.top < body.top - 1 || r.bottom > body.bottom + 1 || r.left < 0 || r.right > innerWidth;
    });
  }, LANDS);

async function found(page: Page): Promise<void> {
  await page.getByTestId('new-start').click();
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => window.__game!.setSpeed(0));
  await frames(page, 3);
}

/** An avenue off the highway, drawn with the mouse, as a new player draws it. */
async function firstRoad(page: Page): Promise<void> {
  const { highwayZ: z } = await state(page);
  await page.evaluate(
    (cz) => window.__game!.setCamera({ x: 230, z: cz, distance: 620, yaw: 0, tilt: 0.6 }),
    z,
  );
  await frames(page, 3);
  await page.getByTestId('tool-road').click();
  const before = (await state(page)).segments;
  for (const x of [24, 400]) {
    const at = await screen(page, x, z);
    await page.mouse.move(at.x, at.y);
    await frames(page, 2);
    await page.mouse.click(at.x, at.y);
    await frames(page, 2);
  }
  await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(before);
  await page.getByTestId('tool-select').click();
}

test('City Life: islands and desert among six lands in sight, and a town begun on each', async ({ page }) => {
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  for (const [land, climate, fact] of [
    ['islands', 'Tropical', /4\d% water|5\d% water/],
    ['desert', 'Arid', /[23]% water/],
  ] as const) {
    await newCity(page);
    expect(await hidden(page), 'all six at 1280 by 800').toEqual([]);
    await page.getByTestId('new-seed').fill('l1');
    await page.getByTestId(`preset-${land}`).click();
    await expect(page.getByTestId(`preset-${land}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('map-facts')).toContainText(climate);
    await expect(page.getByTestId('map-facts')).toContainText(fact);
    await expect(page.getByTestId('new-climate')).toContainText(`${climate} climate`);
    // The cards' pictures are drawn one at a time.
    await expect(page.locator('.newcity .mpick-pic img')).toHaveCount(LANDS.length, { timeout: 60_000 });
    await page.waitForTimeout(900);
    await shot(page, `life-lands-${land}-card`);
    await found(page);
    await firstRoad(page);
    await page.getByTestId('weather').click();
    await expect(page.getByTestId('weather-panel')).toContainText(`${climate} climate`);
    await page.getByTestId('weather').click();
    await shot(page, `life-lands-${land}-start`);
    if (land === 'desert') {
      // The old well by the highway waters a first town; out on the open desert a pump says how little it gives.
      const gives = (x: number) =>
        page.evaluate(async (x) => {
          const g = window.__game!;
          const { highwayZ: z } = await g.getState();
          for (const side of [1, -1] as const)
            for (let dz = 14; dz < 44; dz += 2) {
              const at = { x, z: z + side * dz, angle: 0 };
              for (const facing of [1, -1] as const) {
                const r = await g.preview({ type: 'placeBuilding', def: 'pump', ...at, side: facing });
                if (r.info?.gives) {
                  const { water, of } = r.info.gives as { water: number; of: number };
                  return water / of;
                }
              }
            }
          return NaN;
        }, x);
      expect(await gives(120), 'at the well').toBeGreaterThan(0.85);
      expect(await gives(330), 'past it').toBeLessThan(0.45);
    }
  }
  errs.check();
});

/**
 * What a player does first with a ferry, and what refused it twenty-five times running (the lands' first real
 * playthrough): drag a street down to the beach, take up the pier, and point out to sea past the street's end.
 */
test('City Life: a ferry pier goes on where a street ends at the shore, for its price on the islands', async ({
  page,
}) => {
  test.setTimeout(400_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=isle2&preset=islands&disasters=0');
  const { highwayZ: cz } = await state(page);
  // The first island's shore straight ahead of the highway, as the page's own ground has it.
  const shore = await page.evaluate(async (cz) => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 40_000 });
    let x = 200;
    while (x < 1_800 && g.heightAt(x, cz) > 0.7) x += 2;
    return x;
  }, cz);
  await page.evaluate(
    ([x, z]) => window.__game!.setCamera({ x: x! - 60, z: z!, distance: 420, yaw: 0, tilt: 1.1 }),
    [shore, cz],
  );
  await frames(page, 3);
  const at = async (x: number, z = cz) => screen(page, x, z);
  await page.getByTestId('tool-road').click();
  await page.getByTestId('road-street').click();
  const [from, to] = [await at(shore - 130), await at(shore - 8)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await frames(page, 2);
  const before = (await state(page)).segments;
  await page.mouse.up();
  await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(before);
  await page.getByTestId('tool-select').click();

  // Too few people yet; the button and the City panel say when, and it is the islands' own time.
  await page.getByTestId('tool-transit').click();
  await expect(page.getByTestId('place-ferrypier')).toBeDisabled();
  await page.getByTestId('tool-select').click();
  await page.getByTestId('open-city').click();
  await expect(page.getByTestId('next-unlocks').locator('li').first()).toHaveText('Ferry pier');
  await page.getByTestId('open-city').click();
  await page.evaluate(() => window.__game!.dispatch({ type: 'cheat', cheat: 'unlockAll' }));
  await page.getByTestId('tool-transit').click();
  await page.getByTestId('place-ferrypier').click();
  const out = await at(shore + 14);
  await page.mouse.move(out.x, out.y, { steps: 3 });
  const hint = await settledHint(page);
  expect(hint.text).toContain('Ferry pier · $10,000');
  expect(hint.tone).toMatch(/\bok\b/);
  await page.mouse.click(out.x, out.y);
  const pier = () =>
    page.evaluate(() => window.__game!.getCivics().find((c) => c.def === 'ferrypier') ?? null);
  await expect.poll(async () => !!(await pier()), { timeout: 20_000 }).toBe(true);
  const c = (await pier())!;
  // Straight on out from the street, in the water.
  expect(Math.abs(c.z - cz)).toBeLessThan(3);
  expect(c.x).toBeGreaterThan(shore);
  await page.getByTestId('tool-select').click();
  await page.evaluate(() => window.__game!.waitFrames(30));
  await shot(page, 'life-land-pier');
  errs.check();
});

test('City Life: a flash flood is told of, then runs down the desert’s dry riverbed', async ({ page }) => {
  test.setTimeout(600_000);
  // A town of a few thousand, grown here by the balance mayor (disasters on, as a player has them).
  const mayor = new Player('careful', { seed: 'one', preset: 'desert' });
  for (let k = 0; k < 160 && mayor.sim.state.totals.population < 2_000; k++) {
    mayor.play();
    mayor.sim.advance(TICKS_PER_HOUR * 6);
  }
  const file = gzipSync(strToU8(JSON.stringify(mayor.sim.save())));
  const errs = watchErrors(page);
  await skipGraphicsCheck(page);
  await settings(page);
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles({
      name: 'Dustwater.citybloom',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(file),
    }),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  // Storms until one sends water (three in four do): the notice says when and goes to the riverbed.
  const notice = page.getByTestId('toast').filter({ hasText: 'flash flood' });
  await expect
    .poll(
      async () => {
        const told = await page.evaluate(async () => {
          const g = window.__game!;
          const { sim } = g.getWeather();
          if (sim.flash) return true;
          await g.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 1, hours: 3 });
          await g.advance(60);
          return false;
        });
        return told;
      },
      { timeout: 120_000 },
    )
    .toBe(true);
  await expect(notice.first()).toContainText(/about \d hours/);
  const flash = await page.evaluate(() => window.__game!.getWeather().sim.flash!);
  await page.getByTestId('weather').click();
  await expect(page.getByTestId('weather-panel')).toContainText('Flash flood warning');
  await page.getByTestId('weather').click();
  await page.evaluate(
    (f) => window.__game!.setCamera({ x: f.x, z: f.z, distance: 620, yaw: 0.6, tilt: 0.5 }),
    flash,
  );
  await frames(page, 4);
  await shot(page, 'life-lands-flood-before');
  await page.evaluate(async (at) => {
    const g = window.__game!;
    const { tick } = await g.getState();
    await g.advance(at - tick + 60 * 3);
  }, flash.at);
  await frames(page, 6);
  const now = await page.evaluate(() => window.__game!.getDisasters());
  expect(now.active.some((d) => d.kind === 'flood')).toBe(true);
  await shot(page, 'life-lands-flood');
  // Gone within the day.
  await page.evaluate(() => window.__game!.advance(60 * 8));
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.getDisasters())).active.length)
    .toBe(0);
  errs.check();
});

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`on an iPhone, ${orient}`, () => {
    test.use(phoneInHand('iPhone 13', orient));

    test(`City Life: six lands to pick from by touch, ${orient}`, async ({ page }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      await newCity(page);
      // Upright all six are in sight at once, under the model; sideways after a short push up.
      if (orient === 'landscape')
        await page.getByTestId('preset-desert').evaluate((el) => el.scrollIntoView({ block: 'end' }));
      expect(await hidden(page)).toEqual([]);
      expect(await phoneProblems(page, '.newcity')).toEqual([]);
      await page.getByTestId('new-seed').fill('l2');
      await page.getByTestId('preset-islands').tap();
      await expect(page.getByTestId('map-facts')).toContainText('Tropical');
      await expect(page.locator('.newcity .mpick-pic img')).toHaveCount(LANDS.length, { timeout: 60_000 });
      await page.waitForTimeout(900);
      await shot(page, `life-lands-phone-${orient}`);
      await found(page);
      // A street drawn across the causeway with a finger, asked about before it costs anything.
      const { highwayZ: z } = await state(page);
      await page.evaluate(
        ([cz, d]) => window.__game!.setCamera({ x: 150, z: cz!, distance: d!, yaw: 0, tilt: 0.55 }),
        [z, orient === 'portrait' ? 620 : 420],
      );
      await frames(page, 3);
      await page.getByTestId('tool-road').tap();
      const f = await fingers(page);
      await f.drag([await screen(page, 24, z), await screen(page, 140, z), await screen(page, 250, z)], 8);
      await expect(page.getByTestId('tool-question')).toContainText('costs $', { timeout: 15_000 });
      await page.getByTestId('tool-question-yes').tap();
      await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(2);
      await shot(page, `life-lands-phone-${orient}-town`);
      errs.check();
    });
  });

/** Words in sight that are cut off with dots, by what holds them. */
const cutOff = (page: Page, scope: string) =>
  page.evaluate(
    (scope) =>
      [...document.querySelectorAll<HTMLElement>(`${scope} *`)]
        .filter((el) => !el.children.length && el.clientWidth > 0)
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 3)
        .map((el) => el.textContent),
    scope,
  );

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`on the smallest iPhone, ${orient}`, () => {
    test.use(phoneInHand('iPhone SE', orient));

    test(`City Life: the lands’ whole names, and the highway in the first view, ${orient}`, async ({
      page,
    }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      await newCity(page);
      // ("River V…" and "Lakelan…" they read.)
      expect(await cutOff(page, '.newcity .mpick-text')).toEqual([]);
      await page.getByTestId('new-seed').fill('l2');
      await page.getByTestId('preset-islands').tap();
      await found(page);
      const { highwayZ: z } = await state(page);
      const end = await screen(page, 24, z);
      const { width, height } = page.viewportSize()!;
      expect(end.x).toBeGreaterThan(0);
      expect(end.x).toBeLessThan(width);
      expect(end.y).toBeGreaterThan(0);
      expect(end.y).toBeLessThan(height);
      errs.check();
    });
  });
