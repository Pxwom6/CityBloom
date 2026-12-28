import { expect, test, type Locator, type Page } from '@playwright/test';
import { toCode } from '../src/builder/code';
import { STARTS } from '../src/builder/starts';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, phone, touches } from './phone';
import { frames } from './ui';

closeContextsAfterEach();

/** The builder in clumsy hands and on a phone that is put away: what a review of it found (December 2026). */

const builder = (p: Page) => p.evaluate(() => window.__game!.getBuilder()!);
const count = async (p: Page) => (await builder(p)).pieces.length;
const middle = async (p: Page, id: string) => {
  const b = (await p.getByTestId(id).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** The buildings in the device's own store, by how many pieces each has and whether there is a picture of it. */
const kept = (p: Page) =>
  p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((done) => {
      const q = indexedDB.open('citybloom-builder');
      q.onsuccess = () => done(q.result);
    });
    const all = await new Promise<{ text: string; picture: string }[]>((done) => {
      const q = db.transaction('works').objectStore('works').getAll();
      q.onsuccess = () => done(q.result as { text: string; picture: string }[]);
    });
    db.close();
    return all.map((w) => ({
      pieces: (JSON.parse(w.text) as { pieces: unknown[] }).pieces.length,
      picture: w.picture,
    }));
  });

/** The builder open on the shop to start from. */
async function shop(page: Page, touch: boolean): Promise<number> {
  await page.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true }),
    ),
  );
  await page.goto('./?screen=builder');
  const start = page.getByTestId('builder-start-shop');
  await (touch ? start.tap() : start.click());
  await expect.poll(async () => (await builder(page))?.view?.frames ?? 0).toBeGreaterThan(0);
  await frames(page, 4);
  return count(page);
}

test.describe('by touch', () => {
  test.use({ ...phone('iPhone 13', 'landscape') });

  test('another shelf opened while a piece is carried out of this one: it goes back, and the building is kept', async ({
    page,
  }) => {
    const errs = watchErrors(page);
    await insets(page, { left: 47, right: 47, bottom: 21 });
    const n = await shop(page, true);
    const send = await touches(page);
    const from = await middle(page, 'builder-tile-block');
    const at = (k: number) => ({ id: 1, x: from.x + (330 - from.x) * k, y: from.y + (190 - from.y) * k });
    await send('touchStart', [at(0)]);
    for (let k = 1; k <= 8; k++) await send('touchMove', [at(k / 8)]);
    await expect.poll(() => count(page)).toBe(n + 1);
    // The tab is pressed meanwhile. (Chrome makes no click of a second finger while the first is down, so the press is
    // made here: what is tested is that the piece is let go of when its card is gone, whoever pressed.)
    await page.getByTestId('builder-shelf-windows').evaluate((tab: HTMLElement) => tab.click());
    await expect(page.getByTestId('builder-tile-window')).toBeVisible();
    await send('touchMove', [at(0.9)]);
    await send('touchEnd', []);
    await expect.poll(() => count(page)).toBe(n);
    // Nothing is left in the air: the next piece is put on, and all of it is kept.
    await page.getByTestId('builder-floor').tap();
    await expect.poll(() => count(page)).toBeGreaterThan(n);
    const now = await count(page);
    await expect.poll(async () => (await kept(page)).map((w) => w.pieces)).toEqual([now]);
    errs.check();
  });

  test('the phone takes the graphics away and gives them back: the building is there again, and its picture was not lost', async ({
    page,
  }) => {
    const errs = watchErrors(page);
    await shop(page, true);
    await page.getByTestId('builder-floor').tap();
    await expect.poll(async () => (await kept(page))[0]?.picture.length ?? 0).toBeGreaterThan(5_000);
    const [before] = await kept(page);
    const lose = (back: boolean) =>
      page.evaluate((back) => {
        const w = window as unknown as { lost?: WEBGL_lose_context };
        const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="builder-canvas"]')!;
        w.lost ??= canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
        const said = new Promise((done) =>
          canvas.addEventListener(back ? 'webglcontextrestored' : 'webglcontextlost', done, { once: true }),
        );
        if (back) w.lost.restoreContext();
        else w.lost.loseContext();
        return said.then(() => undefined);
      }, back);
    await lose(false);
    // A change made meanwhile is kept, with the last picture there is.
    await page.getByTestId('builder-floor').tap();
    await expect.poll(async () => (await kept(page))[0]!.pieces).toBeGreaterThan(before!.pieces);
    expect((await kept(page))[0]!.picture).toBe(before!.picture);
    await frames(page, 4);
    const drawn = (await builder(page)).view!.frames;
    await lose(true);
    await expect.poll(async () => (await builder(page)).view!.frames).toBeGreaterThan(drawn);
    await expect.poll(async () => (await kept(page))[0]!.picture).not.toBe(before!.picture);
    expect((await kept(page))[0]!.picture.length).toBeGreaterThan(5_000);
    errs.check();
  });
});

/**
 * Two quick taps of a finger on a button. (Sent as they come: a page that is waited for after each sees them far apart.) In
 * WebKit `touches` makes its fingers up, and of a made-up one no browser makes a click: there the engine's own tap does it.
 */
async function doubleTap(page: Page): Promise<(at: Locator) => Promise<void>> {
  const chromium = page.context().browser()?.browserType().name() === 'chromium';
  const send = chromium ? await touches(page) : null;
  return async (at) => {
    const b = (await at.boundingBox())!;
    const finger = { id: 1, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const sent: Promise<unknown>[] = [];
    for (let k = 0; k < 2; k++) {
      if (send) sent.push(send('touchStart', [finger]), send('touchEnd', []));
      else sent.push(page.touchscreen.tap(finger.x, finger.y));
      await new Promise((next) => setTimeout(next, 150));
    }
    await Promise.all(sent);
    await frames(page, 4);
  };
}

test.describe('upright, by a quick finger', () => {
  test.use({ ...phone('iPhone 13', 'portrait') });

  test('a double tap does what one tap does: no piece nobody chose, no other building, and none deleted', async ({
    page,
  }) => {
    const errs = watchErrors(page);
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true }),
      ),
    );
    await page.goto('./?screen=builder');
    const twice = await doubleTap(page);
    // The card of a start, where the tray comes up.
    const card = page.getByTestId('builder-start-castle');
    await card.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await twice(card);
    await expect(page.getByTestId('builder-undo')).toBeDisabled();
    const { recipe } = await builder(page);
    expect(recipe.name).toBe('Castle');
    // Delete, where Surprise comes up: one piece less, and the castle still a castle.
    await page.getByTestId('builder-shelf-fun').tap();
    await page.getByTestId('builder-tile-duck').tap();
    await expect.poll(() => count(page)).toBe(recipe.pieces.length + 1);
    await twice(page.getByTestId('builder-delete'));
    expect((await builder(page)).recipe.pieces.map((u) => u.p)).toEqual(recipe.pieces.map((u) => u.p));
    // On the shelf the bin asks, and is answered by a tap of its own.
    await page.getByTestId('builder-back').tap();
    const bin = page.locator('.bld-work [aria-label^="Delete"]');
    await twice(bin);
    await expect(page.getByTestId('builder-delete-yes')).toBeVisible();
    await expect(page.locator('.bld-work')).toHaveCount(1);
    await page.waitForTimeout(500);
    await page.getByTestId('builder-delete-yes').tap();
    await expect(page.locator('.bld-work')).toHaveCount(0);
    errs.check();
  });

  test('a double tap on Keep it keeps a friend’s building as it was sent, and one on Size leaves the sizes open', async ({
    page,
  }) => {
    const errs = watchErrors(page);
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true }),
      ),
    );
    const { recipe } = STARTS.find((s) => s.id === 'castle')!;
    await page.goto(`./?build=${toCode(recipe)}`);
    const twice = await doubleTap(page);
    await expect(page.getByTestId('builder-keep')).toBeVisible();
    await expect.poll(async () => (await builder(page)).view?.frames ?? 0).toBeGreaterThan(0);
    const sent = (await builder(page)).recipe.pieces.map((u) => u.p);
    // Keep it, where the pieces come up.
    await twice(page.getByTestId('builder-keep'));
    await expect(page.getByTestId('builder-tray')).toBeVisible();
    expect((await builder(page)).recipe.pieces.map((u) => u.p)).toEqual(sent);
    // Size brings out its panel, which stays.
    await page.getByTestId('builder-tile-block').tap();
    await expect.poll(() => count(page)).toBe(sent.length + 1);
    await twice(page.getByTestId('builder-size'));
    await expect(page.getByTestId('builder-panel-size')).toBeVisible();
    // And straight after the way back from it, the shelf that stands there opens at the first tap.
    await page.getByTestId('builder-panel-back').tap();
    await page.getByTestId('builder-shelf-windows').tap();
    await expect(page.getByTestId('builder-shelf-windows')).toHaveAttribute('aria-selected', 'true');
    errs.check();
  });
});

test('a step held goes on until it is let go, and no further', async ({ page }) => {
  const errs = watchErrors(page);
  await shop(page, false);
  await page.getByTestId('builder-tile-block').click();
  await page.getByTestId('builder-size').click();
  const more = await middle(page, 'builder-set-h-more');
  await page.evaluate(() => {
    const w = window as unknown as { letGo?: string };
    document
      .querySelector('[data-testid="builder-set-h-more"]')!
      .addEventListener('pointerup', () => (w.letGo = JSON.stringify(window.__game!.getBuilder()!.recipe)));
  });
  const before = JSON.stringify((await builder(page)).recipe);
  await page.mouse.move(more.x, more.y);
  await page.mouse.down();
  await expect.poll(async () => JSON.stringify((await builder(page)).recipe)).not.toBe(before);
  await page.mouse.up();
  await frames(page, 2);
  const held = JSON.stringify((await builder(page)).recipe);
  expect(held).toBe(await page.evaluate(() => (window as unknown as { letGo?: string }).letGo));
  // Pressed, it is one step again.
  await page.mouse.down();
  await page.mouse.up();
  await expect.poll(async () => JSON.stringify((await builder(page)).recipe)).not.toBe(held);
  errs.check();
});

test('floors put on one after another, quicker than the view draws back: the top is still in sight', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await shop(page, false);
  await page.getByTestId('builder-back').click();
  await page.getByTestId('builder-start-tower').click();
  await expect.poll(async () => (await builder(page)).recipe.name).toBe('Tower');
  await frames(page, 4);
  // (All before the next frame is drawn: a slow page's view comes to rest between one tap and the next.)
  await page.evaluate(() => {
    const add = document.querySelector<HTMLElement>('[data-testid="builder-floor"]')!;
    for (let i = 0; i < 8; i++) add.click();
  });
  const floors = (await builder(page)).recipe.pieces.find((u) => u.p === 'tow_floors')!.o!.floors;
  expect(floors).toBe(15);
  // How far under the top of the free part of the screen the building ends, once the view has drawn back.
  await expect
    .poll(async () => {
      const b = await builder(page);
      return Math.min(...b.pieces.filter((q) => q.h > 0).map((q) => q.y)) - b.free.y;
    })
    .toBeGreaterThan(0);
  errs.check();
});

test('Escape in the box for a building’s name steps out of its card, as it does anywhere else', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await shop(page, false);
  await page.getByTestId('builder-done').click();
  await page.getByTestId('builder-name').fill('Ivy House');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('builder-finish')).toHaveCount(0);
  await expect(page.getByTestId('builder-canvas')).toBeVisible();
  errs.check();
});

test('Escape while a piece is dragged puts it back, and leaves the rest as it is', async ({ page }) => {
  const errs = watchErrors(page);
  const n = await shop(page, false);
  const from = await middle(page, 'builder-tile-block');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(420, 320, { steps: 8 });
  await expect.poll(() => count(page)).toBe(n + 1);
  // (Keys for the piece in hand are for one that stands: they do nothing to one in the air.)
  await page.keyboard.press('r');
  await page.keyboard.press('Escape');
  await expect.poll(() => count(page)).toBe(n);
  await page.mouse.move(440, 330, { steps: 3 });
  await page.mouse.up();
  await frames(page, 2);
  expect(await count(page)).toBe(n);
  await expect(page.getByTestId('builder')).toBeVisible();
  errs.check();
});

test.describe('Back', () => {
  test.use({ ...phone('iPhone 13', 'landscape') });

  test('steps out of a panel, then the building, then the builder, and nothing is lost', async ({ page }) => {
    const errs = watchErrors(page);
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true }),
      ),
    );
    await page.goto('./');
    await page.getByTestId('main-create').tap();
    await page.getByTestId('main-builder').tap();
    await page.getByTestId('builder-start-shop').tap();
    await expect.poll(async () => (await builder(page))?.view?.frames ?? 0).toBeGreaterThan(0);
    await page.getByTestId('builder-paint').tap();
    await expect(page.getByTestId('builder-panel-back')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('builder-panel-back')).toHaveCount(0);
    await expect(page.getByTestId('builder-canvas')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('builder-front')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('builder')).toHaveCount(0);
    await expect(page.getByTestId('main-builder')).toBeVisible();
    errs.check();
  });
});
