import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, watchErrors } from './helpers';
import { insets, ownersPhone, touches } from './phone';
import { findSpot, frames, screen } from './ui';
import { goodModelParts, writeGlb } from '../scripts/lib/makeGlb';

closeContextsAfterEach();

/** The builder in a hurry, on the owner's phone and in two tabs of a laptop: what a hunt through it found. */

const builder = (p: Page) => p.evaluate(() => window.__game!.getBuilder()!);
const settings = { tips: false, graphicsChecked: true, reportsNotice: true, timelapse: false };

async function open(page: Page, more: object = {}): Promise<void> {
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...settings,
    ...more,
  });
  await page.goto('./?screen=builder');
  await expect(page.getByTestId('builder-front')).toBeVisible({ timeout: 90_000 });
}
const drawn = async (page: Page) => {
  await expect.poll(async () => (await builder(page))?.view?.frames ?? 0).toBeGreaterThan(0);
  await frames(page, 4);
};

test.describe('on the owner’s phone, sideways', () => {
  const { use, insets: at } = ownersPhone('landscape');
  test.use(use);

  test('a finger held on a piece takes hold of it, and moves nothing until it goes somewhere', async ({
    page,
  }) => {
    const errs = watchErrors(page);
    await insets(page, at);
    await open(page);
    await page.getByTestId('builder-start-shop').tap();
    await drawn(page);
    const was = await builder(page);
    const i = was.pieces.findIndex((u) => u.p === 'flat_tree');
    const u = was.pieces[i]!;
    const spot = { id: 1, x: u.x + u.w / 2, y: u.y + u.h / 2 };
    const send = await touches(page);
    await send('touchStart', [spot]);
    await expect.poll(async () => (await builder(page)).hand).toBe(i);
    // (No finger is quite still.)
    await send('touchMove', [{ ...spot, x: spot.x + 2, y: spot.y - 2 }]);
    await frames(page, 3);
    await send('touchEnd', []);
    await frames(page, 3);
    const now = await builder(page);
    expect([now.hand, now.recipe]).toEqual([i, was.recipe]);
    await expect(page.getByTestId('builder-undo')).toBeDisabled();
    // Held, and taken somewhere.
    await send('touchStart', [spot]);
    await page.waitForTimeout(500);
    for (const dx of [12, 24, 40]) await send('touchMove', [{ ...spot, x: spot.x - dx }]);
    await send('touchEnd', []);
    await expect
      .poll(async () => (await builder(page)).recipe.pieces[i]!.at)
      .not.toEqual(was.recipe.pieces[i]!.at);
    errs.check();
  });

  test('a plus held down stops at what it says when it is let go', async ({ page }) => {
    await insets(page, at);
    await open(page);
    await page.getByTestId('builder-start-shop').tap();
    await drawn(page);
    await page.getByTestId('builder-tile-block').tap();
    await page.getByTestId('builder-size').tap();
    const more = page.getByTestId('builder-set-h-more');
    const high = async () => {
      const { recipe, hand } = await builder(page);
      return recipe.pieces[hand]!.o!.h as number;
    };
    const first = await high();
    await more.tap();
    await expect.poll(high).toBeGreaterThan(first);
    const tapped = await high();
    // What it is as the finger goes up, before anything is made of that.
    await page.evaluate(() => {
      const w = window as unknown as { up?: unknown };
      const now = () => {
        const { recipe, hand } = window.__game!.getBuilder()!;
        w.up = recipe.pieces[hand]!.o!.h;
      };
      document.addEventListener('pointerup', now, { capture: true, once: true });
    });
    const at1 = (await more.boundingBox())!;
    const send = await touches(page);
    await send('touchStart', [{ id: 1, x: at1.x + at1.width / 2, y: at1.y + at1.height / 2 }]);
    await expect.poll(high).toBeGreaterThan(tapped + 1);
    await send('touchEnd', []);
    await page.waitForTimeout(400);
    expect(await high()).toBe(await page.evaluate(() => (window as unknown as { up: unknown }).up));
  });
});

const small = { use: { ...ownersPhone('landscape').use, viewport: { width: 568, height: 320 } }, insets: {} };
for (const [way, { use, insets: at }] of [
  ['the owner’s phone sideways', ownersPhone('landscape')],
  ['the owner’s phone upright', ownersPhone('portrait')],
  ['the smallest phone sideways', small],
] as const)
  test.describe(`words as big as they go, ${way}`, () => {
    test.use(use);

    test('the buttons keep clear of each other and on the screen, and the words on their cards', async ({
      page,
    }) => {
      await insets(page, at);
      await open(page, { uiScale: 1.4 });
      await page.getByTestId('builder-start-shop').tap();
      await drawn(page);
      await page.getByTestId('builder-tile-block-round').tap();
      await expect(page.getByTestId('builder-chip')).toBeVisible();
      const wrong = () =>
        page.evaluate(() => {
          const out: string[] = [];
          const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
          const box = (el: Element) => el.getBoundingClientRect();
          const name = (el: HTMLElement) => el.dataset.testid ?? el.textContent!;
          const top = all('.bld-top button, .bld-bar button');
          for (const [i, a] of top.entries()) {
            const p = box(a);
            if (p.left < 0 || p.right > innerWidth) out.push(`${name(a)} runs off the screen`);
            for (const b of top.slice(i + 1)) {
              const q = box(b);
              const over = p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1;
              if (over && q.top < p.bottom - 1) out.push(`${name(a)} lies on ${name(b)}`);
            }
          }
          // Words: inside what they are written on.
          for (const el of all('.bld-bar button, .bld-tile, .bld-plot-row button')) {
            const range = document.createRange();
            range.selectNodeContents(el);
            const [r, b] = [range.getBoundingClientRect(), box(el)];
            if (r.left < b.left - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 1)
              out.push(`${name(el)}: its words hang out`);
          }
          return out;
        });
      expect(await wrong()).toEqual([]);
      await page.getByTestId('builder-chip').tap();
      await page.getByTestId('builder-plot').tap();
      await expect(page.getByTestId('builder-panel-back')).toBeVisible();
      expect(await wrong()).toEqual([]);
    });
  });

test('one building in two tabs: the one only looked at puts nothing back as it was', async ({ browser }) => {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 720 } });
  const a = await ctx.newPage();
  const count = async (p: Page) => (await builder(p)).recipe.pieces.length;
  await open(a);
  await a.getByTestId('builder-start-shop').click();
  await a.getByTestId('builder-floor').click();
  await drawn(a);
  const n = await count(a);
  await a.getByTestId('builder-back').click();
  await expect(a.getByTestId('builder-works')).toBeVisible();

  // The other tab opens it too, and goes on with it.
  const b = await ctx.newPage();
  await open(b);
  await b.locator('[data-testid^="builder-work-"]').click();
  await drawn(b);
  await b.getByTestId('builder-shelf-garden').click();
  for (let k = 0; k < 3; k++) await b.getByTestId('builder-tile-tree').click();
  await expect.poll(() => count(b)).toBe(n + 3);
  await b.getByTestId('builder-back').click();
  await expect(b.getByTestId('builder-works')).toBeVisible();

  // Back in the first: it is as it was left in the second, and stays so.
  await a.bringToFront();
  await a.evaluate(() => window.dispatchEvent(new Event('focus')));
  await a.locator('[data-testid^="builder-work-"]').click();
  await expect.poll(() => count(a)).toBe(n + 3);
  await a.getByTestId('builder-back').click();
  await b.reload();
  await expect(b.getByTestId('builder-works')).toBeVisible({ timeout: 90_000 });
  await b.locator('[data-testid^="builder-work-"]').click();
  await expect.poll(() => count(b)).toBe(n + 3);
});

test('a building cleared away, changed in the builder, and brought back with undo stands there as it was', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), settings);
  await page.goto('./?seed=mbphone&preset=river&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  const click = (id: string) => page.getByTestId(id).click();
  const c = await page.evaluate(async () => {
    const g = window.__game!;
    const c = { x: 24, z: (await g.getState()).highwayZ };
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + 400, z: c.z }] });
    g.setCamera({ x: c.x + 160, z: c.z - 20, distance: 300, yaw: 0, tilt: 0.75 });
    return c;
  });
  const worn = () =>
    page.evaluate(() =>
      window
        .__game!.getCivics()
        .filter((x) => x.def.startsWith('landmark'))
        .map((x) => x.look),
    );
  const drawn = () => page.evaluate(async () => (await window.__game!.getMyBuildings()).drawn);
  await click('tool-landmark');
  await click('place-build');
  await click('builder-start-shop');
  await click('builder-done');
  await expect(page.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
  await click('builder-place');
  await expect(page.getByTestId('builder')).toHaveCount(0);
  const spots = [120, 180, 240].map((dx) => [c.x + dx, c.z - 22] as [number, number]);
  const p = await screen(page, ...(await findSpot(page, spots, 'the shop')));
  await page.mouse.click(p.x, p.y);
  await expect.poll(async () => (await worn()).length).toBe(1);
  const [hash] = await worn();
  await expect.poll(drawn).toBe(1);

  await page.evaluate(async () => {
    const g = window.__game!;
    const it = g.getCivics().find((x) => x.def.startsWith('landmark'))!;
    await g.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: it.id } });
  });
  await expect.poll(worn).toEqual([]);
  await click('place-mybuildings');
  await page.locator('[data-testid^="works-open-"]').first().click();
  await click('builder-shelf-fun');
  await click('builder-tile-duck');
  await click('builder-done');
  await expect
    .poll(() =>
      page.evaluate(
        async (h) => (await window.__game!.getMyBuildings()).models.some((m) => m.hash !== h),
        hash!,
      ),
    )
    .toBe(true);
  await click('builder-another');
  await click('builder-close');
  await expect(page.getByTestId('builder')).toHaveCount(0);

  await page.evaluate(() => window.__game!.dispatch({ type: 'undo' }));
  await expect.poll(worn).toEqual([hash]);
  await expect.poll(drawn).toBe(1);
  errs.check();
});

/** A city on a table of its own, to try the player's buildings in. */
async function city(page: Page): Promise<{ x: number; z: number }> {
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), settings);
  await page.goto('./?seed=mbphone&preset=river&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  return page.evaluate(async () => {
    const g = window.__game!;
    const c = { x: 24, z: (await g.getState()).highwayZ };
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    await g.dispatch({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + 400, z: c.z }] });
    g.setCamera({ x: c.x + 160, z: c.z - 20, distance: 300, yaw: 0, tilt: 0.75 });
    return c;
  });
}
/** A finger that presses again before anything has come of the first press. */
const twice = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((b: HTMLButtonElement) => (b.click(), b.click()));
const owned = (page: Page) => page.evaluate(() => window.__game!.getMyBuildings());

test('Place it, and Put it on the building you picked, pressed twice: done once', async ({ page }) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  const c = await city(page);
  const click = (id: string) => page.getByTestId(id).click();
  const marks = () =>
    page.evaluate(() => window.__game!.getCivics().filter((x) => x.def.startsWith('landmark')));
  await click('tool-landmark');
  await click('place-build');
  await click('builder-start-shop');
  await click('builder-done');
  await expect(page.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
  await twice(page, 'builder-place');
  await expect(page.getByTestId('builder')).toHaveCount(0);
  expect((await owned(page)).models.length).toBe(1);
  const { active, place } = await page.evaluate(() => window.__game!.getTools());
  expect([active, place.armed]).toEqual(['place', true]);
  const spots = [120, 180, 240].map((dx) => [c.x + dx, c.z - 22] as [number, number]);
  const p = await screen(page, ...(await findSpot(page, spots, 'the shop')));
  await page.mouse.click(p.x, p.y);
  await expect.poll(async () => (await marks()).length).toBe(1);

  // From the building itself: changed, and put on it.
  const [it] = await marks();
  await click('tool-select');
  await page.evaluate(
    (it) => window.__game!.setCamera({ x: it.x, z: it.z, distance: 160, yaw: 0, tilt: 0.75 }),
    it!,
  );
  await frames(page, 3);
  const on = await screen(page, it!.x, it!.z);
  await page.mouse.click(on.x, on.y);
  await click('inspector-mine');
  await click('builder-shelf-fun');
  await click('builder-tile-duck');
  await click('builder-done');
  await expect(page.getByTestId('builder-wear')).toBeEnabled({ timeout: 30_000 });
  // (Whatever is said from here on, a notice that comes and goes between two looks as well.)
  await page.evaluate(() => {
    const said: string[] = ((window as unknown as { said: string[] }).said = []);
    new MutationObserver((all) => {
      for (const m of all)
        for (const n of m.addedNodes) if (n.textContent?.trim()) said.push(n.textContent.trim());
    }).observe(document.getElementById('ui')!, { childList: true, subtree: true });
  });
  await twice(page, 'builder-wear');
  await expect.poll(async () => (await marks())[0]!.look).not.toBe(it!.look);
  await expect(page.getByTestId('builder')).toHaveCount(0);
  await expect.poll(async () => (await owned(page)).drawn).toBe(1);
  // The city was asked once: one undo gives back the look it had.
  await page.evaluate(() => window.__game!.dispatch({ type: 'undo' }));
  await expect.poll(async () => (await marks())[0]?.look).toBe(it!.look);
  const said = await page.evaluate(() => (window as unknown as { said: string[] }).said);
  expect(said.filter((t) => /already|look/i.test(t))).toEqual([]);
  errs.check();
});

test('a second file handed in while the first is still being read: the card is the second’s', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await city(page);
  await page.getByTestId('tool-landmark').click();
  await page.getByTestId('place-mybuildings').click();
  // The first is read as slowly as this test likes.
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    const w = window as unknown as { letGo: () => void; read: number };
    const go = new Promise<void>((r) => (w.letGo = r));
    w.read = 0;
    File.prototype.arrayBuffer = async function () {
      if (this.name.startsWith('First')) await go;
      const b = await read.call(this);
      w.read++;
      return b;
    };
  });
  const file = (name: string, size: number) => ({
    name,
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from(writeGlb(goodModelParts(size))),
  });
  const input = page.getByTestId('buildings-file');
  await input.setInputFiles(file('First barn.glb', 16));
  await input.setInputFiles(file('Second barn.glb', 8));
  const name = page.getByTestId('buildings-name');
  await expect(name).toHaveValue('Second barn');
  await expect(page.getByTestId('buildings-size')).toContainText('8 m wide');
  await page.evaluate(() => (window as unknown as { letGo: () => void }).letGo());
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { read: number }).read))
    .toBeGreaterThanOrEqual(2);
  // (The first, once read, would have been looked at next: as long as that takes, and more.)
  await page.evaluate(() =>
    window.__game!.addMyBuilding('AAAA', 'Nothing', { kind: 'landmark', size: 1 }).then(() => null),
  );
  await frames(page, 5);
  await expect(name).toHaveValue('Second barn');
  await expect(page.getByTestId('buildings-size')).toContainText('8 m wide');
  await page.getByTestId('buildings-add').click();
  await expect.poll(async () => (await owned(page)).models.map((m) => m.name)).toEqual(['Second barn']);
  errs.check();
});

test('a send-in half written about a building that is deleted since is about one that is there', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await city(page);
  const add = async (name: string, size: number) =>
    (
      await page.evaluate(
        ([b64, name, size]) => window.__game!.addMyBuilding(b64, name, { kind: 'landmark', size }),
        [Buffer.from(writeGlb(goodModelParts(size * 8))).toString('base64'), name, size as 1 | 2] as const,
      )
    ).hash!;
  const [barn, kiosk] = [await add('Barn', 2), await add('Kiosk', 1)];
  const submit = async () => {
    await page.getByTestId('menu-button').click();
    await page.getByTestId('pause-submit').click();
  };
  await submit();
  await page.getByTestId('submit-kind-building').click();
  await page.getByTestId(`submit-model-${barn}`).click();
  await page.getByTestId('submit-line').fill('Where the hay is kept');
  await page.getByTestId('submit-close').click();
  await page.getByTestId('pause-resume').click();
  await page.getByTestId('tool-landmark').click();
  await page.getByTestId('place-mybuildings').click();
  await page.getByTestId(`buildings-delete-${barn}`).click();
  // (By its key: clicked as fast as a test clicks, the two are a double click, and that only asks.)
  await page.getByTestId(`buildings-delete-yes-${barn}`).press('Enter');
  await expect.poll(async () => (await owned(page)).models.map((m) => m.hash)).toEqual([kiosk]);
  await submit();
  await expect(page.getByTestId('submit-line')).toHaveValue('Where the hay is kept');
  await expect(page.getByTestId(`submit-model-${kiosk}`)).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('submit-review').click();
  await expect(page.getByTestId('submit-send')).toBeVisible();
  errs.check();
});

test('an idea half written is still there after a look elsewhere', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), settings);
  await page.goto('./');
  await page.getByTestId('main-submit').click({ timeout: 90_000 });
  await page.getByTestId('submit-title').fill('A duck pond 🦆');
  await page.getByTestId('submit-text').fill('With real ducks.');
  await page.getByTestId('submit-close').click();
  await expect(page.getByTestId('submit-screen')).toHaveCount(0);
  await page.getByTestId('main-submit').click();
  await expect(page.getByTestId('submit-title')).toHaveValue('A duck pond 🦆');
  await expect(page.getByTestId('submit-text')).toHaveValue('With real ducks.');
});
