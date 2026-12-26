import { expect, test, type Locator, type Page } from '@playwright/test';
import { blackShare, closeContextsAfterEach, newContext, settled, watchErrors } from './helpers';
import { answerTap, fingers, holdForSpot, insets, phone, phoneProblems, type Orient } from './phone';
import { findSpot, frames, screen } from './ui';

closeContextsAfterEach();

/**
 * The builder, end to end for one player: a shop from an empty plot, changed, undone, named, placed in a city,
 * the city saved and opened again, and the building opened and changed. By touch on an iPhone held both ways up,
 * and with a mouse and keys on a laptop.
 */

const builder = (p: Page) => p.evaluate(() => window.__game!.getBuilder());
const owned = (p: Page) => p.evaluate(() => window.__game!.getMyBuildings());
const landmarks = (p: Page) =>
  p.evaluate(() => window.__game!.getCivics().filter((c) => c.def.startsWith('landmark')));

async function prepare(page: Page, more: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript((more) => {
    const key = 'citybloom.settings';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(
      key,
      JSON.stringify({
        ...s,
        tips: false,
        graphicsChecked: true,
        reportsNotice: true,
        timelapse: false,
        ...more,
      }),
    );
  }, more);
}

/** A paused city with an avenue to build by. */
async function city(page: Page): Promise<{ x: number; z: number }> {
  await page.goto('./?seed=mbphone&preset=river&name=Pocketton');
  await played(page);
  return page.evaluate(async () => {
    const g = window.__game!;
    g.setSpeed(0);
    const s = await g.getState();
    const c = { x: 24, z: s.highwayZ };
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + 400, z: c.z }] });
    g.setCamera({ x: c.x + 160, z: c.z - 20, distance: 300, yaw: 0, tilt: 0.75 });
    return c;
  });
}

const played = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    {
      timeout: 120_000,
    },
  );

/** What is on the plot, by the ids of its pieces. */
const pieces = async (page: Page) => (await builder(page))!.recipe.pieces.map((u) => u.p);

/**
 * The last piece put on, where it is on the screen once the view stands still: it glides back for a building that has
 * grown out of sight, and a finger put where the piece was a moment ago turns the view instead. (A real one sees it move,
 * and the game stops the view under it.)
 */
async function lastPiece(page: Page): Promise<{ x: number; y: number; w: number; h: number }> {
  const at = async () => {
    const { x, y, w, h } = (await builder(page))!.pieces.at(-1)!;
    return { x, y, w, h };
  };
  await expect
    .poll(async () => {
      const was = await at();
      await frames(page, 4);
      return JSON.stringify(await at()) === JSON.stringify(was);
    })
    .toBe(true);
  return at();
}

/** Save the city, and come back to it from its save. */
async function reopen(page: Page): Promise<void> {
  expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  await page.goto('./?load=auto');
  await played(page);
  await settled(page);
}

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`iPhone ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('a shop from nothing, by touch, into the city and back', async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await prepare(page, { quality: 'phone', shadows: false, drawDistance: 'near' });
      const c = await city(page);
      await insets(
        page,
        orient === 'portrait' ? { top: 47, bottom: 34 } : { left: 47, right: 47, bottom: 21 },
      );
      const tap = (id: string) => page.getByTestId(id).tap();
      const fine = async (where: string) => {
        await frames(page, 2);
        expect(await phoneProblems(page, '[data-testid=builder]'), where).toEqual([]);
      };

      // From the landmarks, on the Build sheet.
      await tap('tool-build');
      await tap('tool-landmark');
      await tap('place-build');
      await expect(page.getByTestId('builder-front')).toBeVisible();
      await fine('the first page');
      // Every start has its picture, in its own colours.
      const starts = page.locator('[data-testid^="builder-start-"]');
      await expect(starts.locator('img')).toHaveCount(await starts.count());
      for (const img of await starts.locator('img').all())
        expect(await blackShare(page, (await img.getAttribute('src'))!)).toBeLessThan(0.02);
      await tap('builder-empty-2');
      await expect(page.getByTestId('builder-tray')).toBeVisible();
      await fine('an empty plot');

      // Held upright, the tray's grip gives the pieces more room, and the building keeps a window all the same.
      const f = await fingers(page);
      const rows = () =>
        page.$$eval(
          '.bld-tile',
          (t) => new Set(t.map((x) => Math.round(x.getBoundingClientRect().top))).size,
        );
      // (Its picture inside each card, over its words: WebKit works out heights another way.)
      const out = await page.$$eval('.bld-tile', (all) =>
        all.flatMap((t) => {
          const [card, picture, words] = [t, t.children[0]!, t.children[1]!].map((e) =>
            e.getBoundingClientRect(),
          );
          return picture!.top < card!.top || picture!.bottom > words!.top + 1 ? [t.textContent] : [];
        }),
      );
      expect(out).toEqual([]);
      if (orient === 'portrait') {
        const was = await rows();
        const g = (await page.getByTestId('builder-grip').boundingBox())!;
        const at = { x: g.x + g.width / 2, y: g.y + g.height - 6 };
        await f.drag([at, { x: at.x, y: at.y - 90 }, { x: at.x, y: at.y - 220 }]);
        await expect.poll(rows).toBeGreaterThan(was);
        expect((await builder(page))!.free.h).toBeGreaterThan(145);
        await fine('the tray pulled up');
        await tap('builder-grip');
        await expect.poll(rows).toBe(was);
      } else await expect(page.getByTestId('builder-grip')).toBeHidden();

      // Eight taps: a shop with an awning, a sign and a roof on.
      await tap('builder-tile-block');
      await tap('builder-shelf-shops');
      for (const t of ['shopfront', 'awning', 'sign']) await tap(`builder-tile-${t}`);
      await tap('builder-shelf-roofs');
      await tap('builder-tile-flat');
      expect(await pieces(page)).toEqual(['ground', 'block', 'shopfront', 'awning', 'sign', 'parapet']);
      await fine('a piece in hand');

      // A colour, a size, undo and redo.
      const before = (await builder(page))!.recipe;
      await tap('builder-colour');
      await fine('the colours');
      await page.locator('[data-testid^="builder-colour-"]').nth(3).tap();
      expect((await builder(page))!.recipe).not.toEqual(before);
      await tap('builder-undo');
      expect((await builder(page))!.recipe).toEqual(before);
      await tap('builder-redo');
      expect((await builder(page))!.recipe).not.toEqual(before);
      await tap('builder-panel-back');

      // A window, carried along its wall by a finger.
      await tap('builder-shelf-windows');
      await tap('builder-tile-window');
      const at = async () => (await builder(page))!.recipe.pieces.at(-1)!.at;
      const was = await at();
      const from = await lastPiece(page);
      const mid = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
      await f.drag([mid, { x: mid.x - 50, y: mid.y + 4 }]);
      await frames(page, 3);
      expect(await at()).not.toEqual(was);

      // Named, and into the city.
      await tap('builder-done');
      await page.getByTestId('builder-name').fill('Corner shop');
      await fine('done');
      await expect(page.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
      await tap('builder-place');
      await expect(page.getByTestId('builder')).toHaveCount(0);
      const spots: [number, number][] = [60, 120, 180, 240, 300].flatMap((dx) => [
        [c.x + dx, c.z - 26] as [number, number],
        [c.x + dx, c.z + 26] as [number, number],
      ]);
      await f.tap(await holdForSpot(page, f, spots, 'the shop'));
      await answerTap(page);
      await expect.poll(async () => (await landmarks(page)).length, { timeout: 20_000 }).toBe(1);
      const model = (await owned(page)).models[0]!;
      expect(model.name).toBe('Corner shop');
      expect((await landmarks(page))[0]!.look).toBe(model.hash);
      await expect.poll(async () => (await owned(page)).drawn).toBe(1);

      // Saved, opened again: it is there, and can be opened and changed.
      await reopen(page);
      await expect.poll(async () => (await owned(page)).drawn).toBe(1);
      await insets(
        page,
        orient === 'portrait' ? { top: 47, bottom: 34 } : { left: 47, right: 47, bottom: 21 },
      );
      await tap('tool-build');
      await tap('tool-landmark');
      await tap('place-mybuildings');
      await expect(page.getByTestId('buildings-works')).toContainText('Corner shop');
      await frames(page, 2);
      expect(await phoneProblems(page, '[data-testid=buildings-panel]'), 'the shelf').toEqual([]);
      await page.locator('[data-testid^="works-open-"]').first().tap();
      await expect(page.getByTestId('builder-tray')).toBeVisible();
      expect((await pieces(page)).slice(0, 6)).toEqual([
        'ground',
        'block',
        'shopfront',
        'awning',
        'sign',
        'parapet',
      ]);
      await tap('builder-shelf-fun');
      await tap('builder-tile-cup');
      expect((await pieces(page)).at(-1)).toBe('giant_cup');
      await fine('open again');

      // − or + held steps on, and stops where it is as the finger lifts.
      const middle = async (what: Locator) => {
        await what.scrollIntoViewIfNeeded();
        const r = (await what.boundingBox())!;
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      };
      const recipe = async () => JSON.stringify((await builder(page))!.recipe);
      await tap('builder-size');
      const more = page.locator('[data-testid^="builder-set-"][data-testid$="-more"]:enabled').first();
      const held = await recipe();
      const lifted = page.evaluate(
        () =>
          new Promise<string>((done) =>
            addEventListener('pointerup', () => done(JSON.stringify(window.__game!.getBuilder()!.recipe)), {
              capture: true,
              once: true,
            }),
          ),
      );
      await f.hold(await middle(more), 900);
      expect(await lifted, 'held, it steps').not.toBe(held);
      await page.waitForTimeout(600);
      expect(await recipe(), 'no step more as it is let go').toBe(await lifted);

      // On the first page, a double tap on its bin asks, and no more than that.
      await tap('builder-back');
      await f.tap(await middle(page.locator('[data-testid^="builder-delete-"]').first()), 2);
      await expect(page.getByTestId('builder-delete-yes')).toBeVisible();
      await page.waitForTimeout(500);
      await expect(page.getByTestId('builder-delete-yes')).toBeVisible();
      errs.check();
    });
  });

test('a shop with a mouse and keys on a laptop, into the city and back', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await prepare(page);
  const c = await city(page);
  const click = (id: string) => page.getByTestId(id).click();
  await click('tool-landmark');
  await click('place-build');
  await click('builder-empty-1');
  await click('builder-tile-block');
  await click('builder-shelf-shops');
  await click('builder-tile-shopfront');
  await click('builder-tile-awning');
  await click('builder-shelf-roofs');
  await click('builder-tile-pitched');
  const five = ['ground', 'block', 'shopfront', 'awning', 'house_roof'];
  expect(await pieces(page)).toEqual(five);
  expect(await blackShare(page, await page.getByTestId('builder-canvas').screenshot())).toBeLessThan(0.02);

  // Keys: take away, undo, copy; Escape puts a piece down before it leaves.
  await page.keyboard.press('Delete');
  expect(await pieces(page)).toEqual(five.slice(0, 4));
  await page.keyboard.press('ControlOrMeta+z');
  expect(await pieces(page)).toEqual(five);

  // A window dragged from the tray on to the wall, and the view turned by dragging the grass.
  await click('builder-shelf-windows');
  const tile = (await page.getByTestId('builder-tile-window').boundingBox())!;
  const view = (await page.getByTestId('builder-canvas').boundingBox())!;
  const mid = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  await page.mouse.move(tile.x + tile.width / 2, tile.y + tile.height / 2);
  await page.mouse.down();
  await page.mouse.move(tile.x - 60, tile.y + 20, { steps: 4 });
  await page.mouse.move(mid.x, mid.y, { steps: 8 });
  await page.mouse.up();
  expect((await pieces(page)).at(-1)).toBe('window');
  await page.keyboard.press('Escape');
  expect((await builder(page))!.hand).toBe(-1);
  await expect(page.getByTestId('builder-tray')).toBeVisible();

  await click('builder-done');
  await page.getByTestId('builder-name').fill('Toy shop');
  await expect(page.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
  await click('builder-place');
  await expect(page.getByTestId('builder')).toHaveCount(0);
  const hash = (await owned(page)).models[0]!.hash;
  const spots = [120, 180, 240].map((dx) => [c.x + dx, c.z - 22] as [number, number]);
  const p = await screen(page, ...(await findSpot(page, spots, 'the shop')));
  await page.mouse.click(p.x, p.y);
  await expect.poll(async () => (await landmarks(page)).map((l) => l.look)).toEqual([hash]);

  await reopen(page);
  await expect.poll(async () => (await owned(page)).drawn).toBe(1);
  // From the building in the city itself: opened, changed, and the city's takes the new look.
  const it = (await landmarks(page))[0]!;
  await page.evaluate(
    (it) => window.__game!.setCamera({ x: it.x, z: it.z, distance: 160, yaw: 0, tilt: 0.75 }),
    it,
  );
  await frames(page, 3);
  const on = await screen(page, it.x, it.z);
  await page.mouse.click(on.x, on.y);
  await expect(page.getByTestId('inspector-name')).toHaveText('Toy shop');
  await click('inspector-mine');
  await click('builder-shelf-fun');
  await click('builder-tile-duck');
  await click('builder-done');
  await expect(page.getByTestId('builder-wear')).toBeEnabled({ timeout: 30_000 });
  await click('builder-wear');
  await expect.poll(async () => (await landmarks(page))[0]!.look).not.toBe(hash);
  await expect.poll(async () => (await owned(page)).drawn).toBe(1);
  errs.check();
});

test('a building goes to a friend as a link or a code, looked at first and kept only when they say so', async ({
  browser,
  browserName,
}) => {
  test.setTimeout(300_000);
  const mine = await newContext(browser, { viewport: { width: 1280, height: 800 } });
  // (WebKit lets no test read the clipboard: there, what the page wrote on it, when the page was let.)
  if (browserName === 'chromium') await mine.grantPermissions(['clipboard-read', 'clipboard-write']);
  else
    await mine.addInitScript(() => {
      const c = navigator.clipboard;
      const write = c.writeText.bind(c);
      let on = '';
      c.writeText = (text) => write(text).then(() => void (on = text));
      c.readText = () => Promise.resolve(on);
    });
  const page = await mine.newPage();
  const errs = watchErrors(page);
  await prepare(page);
  await page.goto('./?screen=builder');
  await page.getByTestId('builder-start-cafe').click();
  await page.getByTestId('builder-done').click();
  await page.getByTestId('builder-name').fill('Mum’s café, 12 Acacia Avenue');
  await expect(page.getByTestId('builder-send')).toBeEnabled({ timeout: 30_000 });
  await page.getByTestId('builder-send').click();
  await expect(page.getByTestId('builder-sent')).toContainText('The link is copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const code = await page.getByTestId('builder-code-out').inputValue();
  expect(link).toBe(`${new URL('./', page.url()).href}?build=${code}`);
  expect(code).toMatch(/^CB1[0-9A-Za-z]{60,240}$/);
  const sent = (await builder(page))!.recipe;
  errs.check();
  await mine.close();

  // The friend's phone, by the link: it stands there, and there is nothing of it anywhere until they keep it.
  const theirs = await newContext(browser, phone('iPhone 13', 'portrait'));
  const p = await theirs.newPage();
  const theirErrs = watchErrors(p);
  await prepare(p, { quality: 'phone', shadows: false });
  await insets(p, { top: 47, bottom: 34 });
  await p.goto(link);
  await expect(p.getByTestId('builder-looking')).toContainText('Shop with a giant cup');
  await frames(p, 3);
  expect(await blackShare(p, await p.getByTestId('builder-canvas').screenshot())).toBeLessThan(0.02);
  expect(await p.evaluate(() => [location.search, document.body.innerText.includes('Acacia')])).toEqual([
    '',
    false,
  ]);
  const where = (r: typeof sent) => r.pieces.map((u) => [u.p, u.at]);
  expect(where((await builder(p))!.recipe)).toEqual(where(sent));
  await frames(p, 3);
  expect(await phoneProblems(p, '[data-testid=builder]'), 'a friend’s building').toEqual([]);
  await p.getByTestId('builder-not-now').tap();
  await expect(p.getByTestId('builder-front')).toBeVisible();
  await expect(p.getByTestId('builder-works')).toHaveCount(0);

  // By the code, with a letter lost on the way, then all of it in a message.
  await p.getByTestId('builder-code').tap();
  const box = p.getByTestId('builder-code-in');
  await box.fill(code.slice(0, 40) + code.slice(41));
  await p.getByTestId('builder-code-look').tap();
  await expect(p.getByTestId('builder-code-why')).toContainText(/end of that code is missing|mistake in it/);
  expect(await phoneProblems(p, '[data-testid=builder]'), 'the box for a code').toEqual([]);
  await box.fill(`Look what I made: ${code} do you like it?`);
  await p.getByTestId('builder-keep').tap();
  await p.getByTestId('builder-shelf-fun').tap();
  await p.getByTestId('builder-tile-duck').tap();
  expect((await pieces(p)).slice(0, sent.pieces.length)).toEqual(sent.pieces.map((u) => u.p));
  await p.getByTestId('builder-back').tap();
  await expect(p.getByTestId('builder-works')).toContainText('Shop with a giant cup');
  theirErrs.check();
});
