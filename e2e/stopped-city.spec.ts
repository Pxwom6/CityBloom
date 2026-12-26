import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, openGame, watchErrors } from './helpers';

/**
 * When something goes wrong underneath (December 2026): the player hears of it, and has a way back. A city whose
 * every tick failed stood still with Play lit; one whose worker the browser had stopped couldn't even be left.
 */
const card = (page: Page) => page.getByTestId('stopped');
const saves = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ slot: string; tick: number }[]>((done) => {
        const open = indexedDB.open('citybloom');
        open.onsuccess = () => {
          const all = open.result.transaction('saves').objectStore('saves').getAll();
          all.onsuccess = () => {
            open.result.close();
            done(all.result.map(({ slot, tick }) => ({ slot, tick })));
          };
        };
      }),
  );
const tick = (page: Page) => page.evaluate(async () => (await window.__game!.getState()).tick);
const reopened = (page: Page, slot: string) =>
  Promise.all([page.waitForURL(new RegExp(`load=${slot}`)), page.waitForEvent('load')]).then(() =>
    page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 }),
  );

test('a city that can’t go on says so, and opens again from where it stands', async ({ page }) => {
  await openGame(page, '&seed=stops');
  await buildTownViaApi(page);
  await page.evaluate(async () => {
    await window.__game!.advance(1500);
    await window.__game!.autosaveNow();
    await window.__game!.advance(300);
    window.__game!.breakDown('ticks');
    window.__game!.setSpeed(3);
  });
  await expect(card(page)).toHaveAttribute('data-trouble', 'stopped');
  await expect(card(page)).toContainText('The city has stopped');
  await page.screenshot({ path: 'test-results/stopped.png' });
  // Its autosave from before is left alone, whatever would save over it.
  expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(false);
  expect(await saves(page)).toEqual([{ slot: 'auto', tick: 1500 }]);
  const again = reopened(page, 'stopped');
  await page.getByTestId('stopped-reopen').click();
  await again;
  expect(await tick(page)).toBeGreaterThanOrEqual(1800);
  await page.evaluate(() => window.__game!.advance(100));
  expect(await tick(page)).toBeGreaterThanOrEqual(1900);
  await expect(card(page)).toHaveCount(0);
  expect((await saves(page)).map((s) => s.slot).sort()).toEqual(['auto', 'stopped']);
});

test('a city whose worker has gone silent can be left, and gone back to', async ({ page }) => {
  await openGame(page, '&seed=stops');
  await page.evaluate(async () => {
    await window.__game!.advance(200);
    await window.__game!.autosaveNow();
    window.__game!.breakDown('silence');
  });
  await expect(card(page)).toHaveAttribute('data-trouble', 'silent', { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/silent.png' });
  await expect(page.getByTestId('stopped-reopen')).toHaveCount(0);
  const again = reopened(page, 'auto');
  await page.getByTestId('stopped-back').click();
  await again;
  expect(await tick(page)).toBe(200);
});

test('a panel the city can’t answer for isn’t left open on nothing', async ({ page }) => {
  await openGame(page, '&seed=stops');
  const thrown: string[] = [];
  page.on('pageerror', (e) => thrown.push(e.message));
  await page.evaluate(() => window.__game!.breakDown('questions'));
  await page.evaluate(() => window.__game!.openPanel('budget'));
  await expect(page.getByTestId('toast').filter({ hasText: 'can’t be shown just now' })).toBeVisible();
  // Opened again, it is put away again; the map's colours and the rest go without, and nothing is thrown.
  await page.evaluate(async () => {
    window.__game!.openPanel('districts');
    await window.__game!.setOverlay('power').catch(() => undefined);
  });
  await page.waitForTimeout(3_000);
  expect(thrown).toEqual([]);
});

test('the picture comes back with the graphics, and a page that isn’t given them back says so', async ({
  page,
}) => {
  await openGame(page, '&seed=stops');
  await buildTownViaApi(page);
  const look = () =>
    page.evaluate(async () => {
      const g = window.__game!;
      g.setCamera('city');
      await g.waitFrames(10);
      // (Some frames draw the shadows again too, at twice the triangles: the fewest are the picture's own.)
      let triangles = Infinity;
      for (let i = 0; i < 15; i++) {
        await g.waitFrames(1);
        triangles = Math.min(triangles, (await g.getState()).renderStats.triangles);
      }
      return { ...g.frameStats(), triangles };
    });
  await page.evaluate(() => window.__game!.advance(3000));
  // (The weather takes some seconds to ease in, and the light with it: until then no two looks are alike.)
  let before = await look();
  await expect
    .poll(
      async () => {
        const last = before;
        before = await look();
        return Math.abs(before.lum - last.lum);
      },
      { timeout: 60_000 },
    )
    .toBeLessThan(0.0005);
  await page.evaluate(async () => {
    window.__game!.loseGraphics();
    await window.__game!.waitFrames(5);
    window.__game!.returnGraphics();
    await new Promise((r) => setTimeout(r, 500));
  });
  const after = await look();
  expect(Math.abs(after.lum - before.lum)).toBeLessThan(0.005);
  expect(Math.abs(after.triangles / before.triangles - 1)).toBeLessThan(0.02);
  await expect(card(page)).toHaveCount(0);
  await page.evaluate(() => window.__game!.loseGraphics());
  await expect(card(page)).toHaveAttribute('data-trouble', 'blind', { timeout: 30_000 });
  const again = reopened(page, 'auto');
  await page.getByTestId('stopped-reopen').click();
  await again;
  expect(await tick(page)).toBeGreaterThanOrEqual(3000);
});

/**
 * A phone short of memory takes the graphics away as the city opens, while the first picture's shaders are asked for all
 * together: the game threw in Safari, and in the worst moment the city never opened. (Seen in WebKit on a busy machine.)
 */
test('a city whose graphics are taken away as it opens has its picture when they come back', async ({
  page,
}) => {
  const errs = watchErrors(page);
  await page.addInitScript(() => {
    const { linkProgram } = WebGL2RenderingContext.prototype;
    const w = window as unknown as { taken?: number };
    let made = 0;
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      linkProgram.call(this, program);
      if (!(this.canvas as HTMLCanvasElement).isConnected || ++made !== 4) return;
      const back = this.getExtension('WEBGL_lose_context')!;
      back.loseContext();
      w.taken = made;
      setTimeout(() => back.restoreContext(), 1500);
    };
  });
  await openGame(page, '&seed=stops');
  await page.evaluate(() => window.__game!.waitFrames(3));
  expect(await page.evaluate(() => (window as unknown as { taken?: number }).taken)).toBe(4);
  await expect
    .poll(async () => page.evaluate(async () => (await window.__game!.getState()).renderStats.calls), {
      timeout: 60_000,
    })
    .toBeGreaterThan(10);
  await expect.poll(() => page.evaluate(() => window.__game!.frameStats().lum)).toBeGreaterThan(0.1);
  await expect(card(page)).toHaveCount(0);
  // (Browsers say so themselves, and three.js says what it found.)
  expect(errs.errors.filter((e) => !/context (was )?lost|CONTEXT_LOST/i.test(e))).toEqual([]);
});

/**
 * Or sooner: while three.js still asks the chip what it can do. It is answered with nothing and throws, and all there was
 * of the city was "Something went wrong".
 */
test('a city whose graphics are taken away before it has asked for anything opens all the same', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype;
    const w = window as unknown as { taken: string[] };
    w.taken = [];
    // Twice, at two of its questions.
    for (const [ask, after] of [
      ['getShaderPrecisionFormat', 0],
      ['getContextAttributes', 1],
    ] as const) {
      const was = P[ask] as (...a: unknown[]) => unknown;
      (P as unknown as Record<string, unknown>)[ask] = function (
        this: WebGL2RenderingContext,
        ...a: unknown[]
      ) {
        if ((this.canvas as HTMLCanvasElement).id === 'scene' && w.taken.length === after) {
          w.taken.push(ask);
          this.getExtension('WEBGL_lose_context')!.loseContext();
        }
        return was.apply(this, a);
      };
    }
  });
  await openGame(page, '&seed=stops');
  expect(await page.evaluate(() => (window as unknown as { taken: string[] }).taken)).toEqual([
    'getShaderPrecisionFormat',
    'getContextAttributes',
  ]);
  await expect.poll(() => page.evaluate(() => window.__game!.frameStats().lum)).toBeGreaterThan(0.1);
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator('canvas#scene')).toHaveCount(1);
});

test('a frame that can’t be drawn isn’t the last, and a picture that has stopped says so', async ({
  page,
}) => {
  await openGame(page, '&seed=stops');
  await page.evaluate(() => window.__game!.breakDrawing(5));
  await page.evaluate(() => window.__game!.waitFrames(20));
  await expect(card(page)).toHaveCount(0);
  await page.evaluate(() => window.__game!.breakDrawing(1e9));
  await expect(card(page)).toHaveAttribute('data-trouble', 'blind', { timeout: 30_000 });
  await page.screenshot({ path: 'test-results/blind.png' });
  await expect(page.getByTestId('stopped-reopen')).toBeEnabled();
});
