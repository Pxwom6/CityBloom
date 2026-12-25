import { expect, test, type Page } from '@playwright/test';
import { covered } from '../scripts/dev/covered.mjs';
import {
  auditButtons,
  auditText,
  blackShare,
  clickMain,
  closeContextsAfterEach,
  newContext,
  shot,
  watchErrors,
} from './helpers';
import { phone, phoneProblems, phoneShot, type Orient } from './phone';
import { choose, frames, screen, settings } from './ui';

/**
 * Paints: colours for the whole city and for one district, chosen as a player would, with a mouse and keys on a
 * laptop and by touch on a phone held both ways. A card pressed shows on the town at once and is taken off again;
 * kept, it is the city's, undone and done again like other work, and there after a save and a reload.
 */
closeContextsAfterEach();

type Box = { x: number; y: number; width: number; height: number };

/** The menu's demo town, stopped at one in the afternoon, seen from where most homes are. */
async function town(page: Page, extra: Record<string, unknown> = {}): Promise<{ x: number; z: number }> {
  await settings(page, { reportsNotice: true, ...extra });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('public/demo.citybloom'),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  const at = await page.evaluate(async () => {
    const g = window.__game!;
    g.setSpeed(0);
    g.setHour(13);
    // Where the homes stand closest.
    const homes = (await g.getBuildings()).filter((b) => b.zone === 1 && b.state === 1);
    const near = (h: { x: number; z: number }) =>
      homes.filter((o) => Math.abs(o.x - h.x) < 70 && Math.abs(o.z - h.z) < 70).length;
    const { x, z } = homes.reduce((best, h) => (near(h) > near(best) ? h : best));
    return { x, z };
  });
  await look(page, at, 200);
  // (A month's notices go by themselves, and would be in the pictures.)
  for (const id of ['toast', 'sticker-note'])
    await expect(page.getByTestId(id)).toHaveCount(0, { timeout: 60_000 });
  return at;
}
const look = async (page: Page, at: { x: number; z: number }, distance: number) => {
  await page.evaluate((p) => window.__game!.setCamera({ ...p, yaw: 0.4, tilt: 0.25 }), { ...at, distance });
  await frames(page, 6);
};

const paint = (page: Page) => page.evaluate(() => window.__game!.getPaint());
/**
 * Every building in its new colours, and drawn in them. A town takes some thirty to a hundred and thirty frames, however
 * fast they come: two seconds on a graphics chip, minutes on a busy machine without one. So it may take its time as long
 * as it gets on: standing still for a minute and a half is a fault. (What there is to paint is known from the next frame.)
 */
async function painted(page: Page): Promise<void> {
  await frames(page, 2);
  let was = '';
  let since = Date.now();
  for (;;) {
    const { busy, worn } = await paint(page);
    if (!busy) break;
    const now = JSON.stringify(worn);
    if (now !== was) [was, since] = [now, Date.now()];
    expect(Date.now() - since, `the painting stands still at ${now}`).toBeLessThan(90_000);
    await page.waitForTimeout(250);
  }
  await frames(page, 8);
}

/** The part of the map nothing covers, as a picture without a black building in it. */
async function picture(page: Page, clip: Box): Promise<string> {
  const png = await page.screenshot({ clip });
  expect(await blackShare(page, png)).toBeLessThan(0.02);
  return `data:image/png;base64,${png.toString('base64')}`;
}
/** The share of a picture that has plainly changed colour in another. */
const changed = (page: Page, a: string, b: string): Promise<number> =>
  page.evaluate(
    async ([a, b]) => {
      const [p, q] = await Promise.all(
        [a!, b!].map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const c = document.createElement('canvas');
          [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
          const x = c.getContext('2d')!;
          x.drawImage(img, 0, 0);
          return x.getImageData(0, 0, c.width, c.height).data;
        }),
      );
      let n = 0;
      for (let i = 0; i < p!.length; i += 4)
        if ([0, 1, 2].reduce((s, k) => s + Math.abs(p![i + k]! - q![i + k]!), 0) > 60) n++;
      return n / (p!.length / 4);
    },
    [a, b],
  );

test('a paused city is painted at full pace, though it rests again once it is done', async ({ page }) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await page.addInitScript(() => localStorage.setItem('citybloom.idle', 'on'));
  await town(page);
  const limit = () => page.evaluate(() => window.__game!.frameLimit());
  await expect.poll(limit, { timeout: 60_000 }).toBe(10);
  const painting = await page.evaluate(async () => {
    const g = window.__game!;
    g.tryPaint('seaside');
    const until = performance.now() + 60_000;
    while (!g.getPaint().busy && performance.now() < until) await new Promise(requestAnimationFrame);
    return { busy: g.getPaint().busy, limit: g.frameLimit() };
  });
  expect(painting.busy).toBe(true);
  expect(painting.limit).not.toBe(10);
  await painted(page);
  await expect.poll(limit, { timeout: 60_000 }).toBe(10);
  errs.check();
});

test('a paint for the city and another for a district, by mouse and keys', async ({ page }) => {
  test.setTimeout(1_800_000);
  const errs = watchErrors(page);
  const at = await town(page);
  const clip = { x: 460, y: 120, width: 640, height: 520 };

  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-paint').click();
  await expect(page.locator('.paint-card')).toHaveCount(9);
  await expect(page.locator('.paint-picture img')).toHaveCount(9, { timeout: 240_000 });
  await expect(page.getByTestId('paint-built')).toHaveAttribute('aria-checked', 'true');
  expect(await auditButtons(page, 'the paints')).toEqual([]);
  expect(await auditText(page, 'the paints', '[data-testid=city-panel]')).toEqual([]);
  expect(
    await page.locator('.city > .tabs').evaluate((t) => t.scrollWidth - t.clientWidth),
    'six tabs in one line',
  ).toBe(0);
  const built = await picture(page, clip);

  // Tried on: the town behind wears it, and the city doesn't have it yet.
  await page.getByTestId('paint-seaside').click();
  await painted(page);
  expect(await paint(page)).toMatchObject({ city: null, trial: { paint: 'seaside' } });
  const seaside = await picture(page, clip);
  expect(await changed(page, built, seaside)).toBeGreaterThan(0.08);
  await shot(page, 'paints-trying');
  // By keys: along to the next, and off again.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('paint-sweets')).toBeFocused();
  await expect(page.getByTestId('paint-sweets')).toHaveAttribute('aria-checked', 'true');
  await painted(page);
  expect(await changed(page, seaside, await picture(page, clip))).toBeGreaterThan(0.08);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('paint-foot')).toHaveCount(0);
  await painted(page);
  expect(await changed(page, built, await picture(page, clip))).toBeLessThan(0.03);
  // A trial left behind is no choice.
  await page.getByTestId('paint-autumn').click();
  await page.getByTestId('city-tab-policies').click();
  await painted(page);
  expect(await paint(page)).toMatchObject({ city: null, trial: null });

  // Kept, undone and done again.
  await page.getByTestId('city-tab-paint').click();
  await page.getByTestId('paint-seaside').click();
  await page.getByTestId('paint-keep').click();
  await expect.poll(async () => (await paint(page)).city).toBe('seaside');
  await expect(page.getByTestId('paint-seaside')).toContainText('On now');
  await painted(page);
  expect(await changed(page, seaside, await picture(page, clip))).toBeLessThan(0.03);
  await page.getByTestId('tool-undo').click();
  await expect.poll(async () => (await paint(page)).city).toBeNull();
  await painted(page);
  expect(await changed(page, built, await picture(page, clip))).toBeLessThan(0.03);
  await page.getByTestId('tool-redo').click();
  await expect.poll(async () => (await paint(page)).city).toBe('seaside');
  // Touching neighbours still never look the same.
  await painted(page);
  expect(await page.evaluate(() => window.__game!.getNeighbours().identical)).toBe(0);

  // A district, drawn on the map, and its own colours from its panel.
  await page.keyboard.press('i');
  await expect(page.getByTestId('districts-panel')).toBeVisible();
  await choose(page, 'district-new');
  const from = await screen(page, at.x + 20, at.z + 10);
  const to = await screen(page, at.x + 70, at.z + 10);
  await page.mouse.move(from.x, from.y, { steps: 2 });
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  const list = () => page.evaluate(() => window.__game!.getDistricts().list);
  await expect.poll(async () => (await list()).length).toBe(1);
  const { id } = (await list())[0]!;
  await page.getByTestId(`district-${id}`).click();
  await expect(page.getByTestId('district-paint-now')).toHaveText('As the city (Seaside)');
  await page.getByTestId('district-paint-open').click();
  await expect(page.locator('.paint-card')).toHaveCount(10);
  await expect(page.getByTestId('paint-city')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('paint-neon').click();
  await painted(page);
  expect((await paint(page)).trial).toEqual({ paint: 'neon', district: id });
  expect((await paint(page)).worn).toMatchObject({ seaside: expect.any(Number), neon: expect.any(Number) });
  // (A second press on the card keeps it, as the button does.)
  await page.getByTestId('paint-neon').click();
  await expect.poll(async () => (await list())[0]!.paint).toBe('neon');
  await page.getByTestId('district-paint-done').click();
  await expect(page.getByTestId('district-paint-now')).toHaveText('Neon Night');
  await shot(page, 'paints-district');

  // Saved, loaded, and there.
  await page.keyboard.press('Escape');
  await page.getByTestId('tool-select').click();
  const both = (await paint(page)).worn;
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
  await page.goto('./?load=quick&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await frames(page, 4);
  expect(await paint(page)).toEqual({ city: 'seaside', trial: null, busy: false, worn: both });
  expect((await list())[0]!.paint).toBe('neon');
  errs.check();
});

test('a city with no district yet is shown how to make one from the colours', async ({ page }) => {
  test.setTimeout(600_000);
  await settings(page, { reportsNotice: true });
  await page.goto('./?paused=1&seed=paints');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-paint').click();
  const way = page.getByTestId('paint-districts');
  await expect(way).toHaveText('Make a district');
  await way.click();
  // The tool that marks one out is in hand, and the panel that comes with it says what a district is for.
  await expect(page.getByTestId('districts-empty')).toContainText('its own colours');
  expect(await page.evaluate(() => window.__game!.getTools().active)).toBe('district');
});

for (const orient of ['landscape', 'portrait'] as Orient[])
  test.describe(`iPhone 13 ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('a paint for the city and another for a district, by touch', async ({ page }) => {
      test.setTimeout(1_800_000);
      const errs = watchErrors(page);
      const at = await town(page, { quality: 'phone', shadows: false, drawDistance: 'near' });
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-city').tap();
      await page.getByTestId('city-tab-paint').tap();
      await expect(page.locator('.paint-picture img')).toHaveCount(9, { timeout: 240_000 });
      // The map between the bars and the sheet.
      const sheet = (await page.getByTestId('city-panel').boundingBox())!;
      const top = (await page.locator('.topbar').boundingBox())!;
      const rail = (await page.locator('.phone-bar').boundingBox())!;
      const y = Math.ceil(top.y + top.height) + 4;
      const clip =
        orient === 'landscape'
          ? { x: rail.x + rail.width + 4, y, width: sheet.x - rail.x - rail.width - 8, height: 250 }
          : { x: 4, y, width: 380, height: sheet.y - y - 60 };
      const built = await picture(page, clip);
      expect(await phoneProblems(page, '[data-testid=city-panel]')).toEqual([]);

      await page.getByTestId('paint-seaside').tap();
      await painted(page);
      expect((await paint(page)).city).toBeNull();
      expect(await changed(page, built, await picture(page, clip))).toBeGreaterThan(0.06);
      // The card tried on is whole, and so are the two buttons.
      const clear = async (card: string) => {
        const foot = (await page.getByTestId('paint-foot').boundingBox())!;
        const b = (await page.getByTestId(card).boundingBox())!;
        expect(b.y + b.height, card).toBeLessThanOrEqual(foot.y + 1);
      };
      await clear('paint-seaside');
      await phoneShot(page, `paints-${orient}-trying`);
      await page.getByTestId('paint-back').tap();
      await painted(page);
      expect(await changed(page, built, await picture(page, clip))).toBeLessThan(0.03);
      await page.getByTestId('paint-seaside').tap();
      await page.getByTestId('paint-keep').tap();
      await expect.poll(async () => (await paint(page)).city).toBe('seaside');
      expect(await page.evaluate(covered)).toEqual([]);

      const id = await page.evaluate(async (p) => {
        const g = window.__game!;
        const r = await g.dispatch({ type: 'createDistrict', name: 'Harbour' });
        const district = r.ok ? r.created![0]! : 0;
        await g.dispatch({
          type: 'paintDistrict',
          district,
          area: { kind: 'brush', points: [{ x: p.x + 60, z: p.z }], radius: 60 },
        });
        return district;
      }, at);
      await page.getByTestId('paint-districts').tap();
      await page.getByTestId(`district-${id}`).tap();
      await page.getByTestId('district-paint-open').tap();
      await page.getByTestId('paint-sweets').tap();
      await painted(page);
      await clear('paint-sweets');
      await phoneShot(page, `paints-${orient}-district`);
      await page.getByTestId('paint-keep').tap();
      const own = () => page.evaluate(() => window.__game!.getDistricts().list[0]!.paint ?? null);
      await expect.poll(own).toBe('sweets');
      // Undone by touch: the district's first, then (the district itself between them) the city's.
      await page.getByTestId('tool-undo').tap();
      await expect.poll(own).toBeNull();
      expect((await paint(page)).city).toBe('seaside');
      errs.check();
    });
  });

test('in a shared city everybody sees the paint that was kept, and nobody the one being tried', async ({
  browser,
}) => {
  test.setTimeout(1_800_000);
  const [ada, sam] = await Promise.all(
    ['Ada', 'Sam'].map(async (name, color) => {
      const context = await newContext(browser, { viewport: { width: 1100, height: 720 } });
      await context.addInitScript(
        ([name, color]) => localStorage.setItem('citybloom.player', JSON.stringify({ name, color })),
        [name, color] as const,
      );
      return context.newPage();
    }),
  );
  const paintTab = async (page: Page) => {
    // (With a room's button in it the top bar may be too full for this one.)
    if (!(await page.getByTestId('open-city').isVisible())) await page.getByTestId('open-more').click();
    await page.getByTestId('open-city').click({ timeout: 20_000 });
    await page.getByTestId('city-tab-paint').click();
  };
  const worn = async (page: Page) => Object.keys((await paint(page)).worn);
  const net = (page: Page) => page.evaluate(() => window.__game!.getNet());
  await town(ada!, { quality: 'low' });
  await ada!.keyboard.press('Escape');
  await ada!.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada!))?.state, { timeout: 60_000 }).toBe('playing');
  await ada!.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await settings(sam!, { quality: 'low', reportsNotice: true });
  await sam!.goto(`./?join=${(await net(ada!))!.code}`);
  await sam!.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 120_000,
  });
  await expect.poll(async () => (await net(sam!))?.state, { timeout: 90_000 }).toBe('playing');

  await paintTab(ada!);
  await ada!.getByTestId('paint-autumn').click();
  await painted(ada!);
  expect(await worn(ada!)).toEqual(['autumn']);
  expect(await paint(sam!)).toMatchObject({ city: null, trial: null });
  expect(await worn(sam!)).toEqual(['built']);
  await ada!.getByTestId('paint-keep').click();
  await expect.poll(async () => (await paint(sam!)).city, { timeout: 30_000 }).toBe('autumn');
  await painted(sam!);
  expect(await worn(sam!)).toEqual(['autumn']);
  // And the other way round: the friend changes it, and the host's page follows.
  await paintTab(sam!);
  await expect(sam!.getByTestId('paint-autumn')).toContainText('On now');
  await sam!.getByTestId('paint-paper').click();
  await sam!.getByTestId('paint-keep').click();
  await expect.poll(async () => (await paint(ada!)).city, { timeout: 30_000 }).toBe('paper');
  await expect(ada!.getByTestId('paint-paper')).toContainText('On now');

  // Ada keeps the city's rules to herself: Sam may still try one on, but not keep it, and is told why.
  const id = (await net(sam!))!.you;
  await ada!.getByTestId('room-chip').click();
  await ada!.getByTestId(`room-perms-${id}`).click();
  await ada!.getByTestId(`perm-${id}-policies`).click();
  await expect(ada!.getByTestId(`perm-${id}-policies`)).not.toBeChecked();
  // (The room tells both everything in one order: once Sam has the forest, he has the new rule.)
  await paintTab(ada!);
  await ada!.getByTestId('paint-forest').click();
  await ada!.getByTestId('paint-keep').click();
  await expect.poll(async () => (await paint(sam!)).city, { timeout: 30_000 }).toBe('forest');
  await sam!.getByTestId('paint-neon').click();
  await sam!.getByTestId('paint-keep').click();
  await expect(sam!.getByTestId('toast').filter({ hasText: /hasn.t let you paint the city/ })).toHaveCount(1);
  await painted(sam!);
  expect(await paint(sam!)).toMatchObject({ city: 'forest', trial: null });
  expect(await worn(sam!)).toEqual(['forest']);
});
