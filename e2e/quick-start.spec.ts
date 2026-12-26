import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

/**
 * The way from the icon to playing, in counts: what a page has under way before it has to wait, and that nothing is
 * brought twice. Every one of these was a wait on a phone (docs/plans/light-feet.md, "From the icon to playing").
 */

/** A phone's graphics. (A desktop's shadows ask for their own shaders as they are first cast.) */
const asPhone = (page: Page) =>
  page.addInitScript(() => {
    const settings = { tips: false, graphicsChecked: true, quality: 'phone', shadows: false };
    localStorage.setItem('citybloom.settings', JSON.stringify(settings));
  });
const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await page.evaluate(() => window.__game!.waitFrames(2));
};

test('the town behind the menu has its shaders asked for together, not one after another', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errs = watchErrors(page);
  await asPhone(page);
  await page.addInitScript(() => {
    /** Shaders asked for when the page first stood still for one, and in all so far. */
    const asked = ((window as unknown as { __asked: object }).__asked = { before: 0, all: 0 });
    const gl = WebGL2RenderingContext.prototype;
    const { linkProgram, getProgramInfoLog } = gl;
    gl.linkProgram = function (p) {
      asked.all++;
      linkProgram.call(this, p);
    };
    // (The first thing three.js asks of a finished shader, and what holds the page still until there is one.)
    gl.getProgramInfoLog = function (p) {
      asked.before ||= asked.all;
      return getProgramInfoLog.call(this, p);
    };
  });
  await page.goto('./');
  await ready(page);
  const asked = await page.evaluate(
    () => (window as unknown as { __asked: { before: number; all: number } }).__asked,
  );
  // (One, before: it was waited for, then the next was asked for.)
  expect(asked.before).toBeGreaterThan(14);
  expect(asked.all - asked.before, 'what only a later picture has in it').toBeLessThan(asked.before / 2);
  errs.check();
});

test('a city opens with its country worked out while the sim began, and fetches each file once', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  const started: string[] = [];
  page.on('worker', (w) => started.push(w.url().split('/').pop()!));
  await asPhone(page);
  await page.goto('./?paused=1&seed=first');
  await ready(page);
  // (All of it, if the sim gave the page the time; some, always. It was none.)
  expect(await page.evaluate(() => window.__game!.landAhead())).toBeGreaterThan(0.2);

  // Behind the city, everything it may want later: parts that share files (83 of them were asked for 194 times).
  const fetched = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((e) => (e as PerformanceResourceTiming).initiatorType === 'fetch')
        .map((e) => e.name.split('/').pop()!)
        .filter((f) => /\.(js|css)$/.test(f)),
    );
  await expect
    .poll(async () => (await fetched()).some((f) => /^late-words/.test(f)), { timeout: 90_000 })
    .toBe(true);
  const files = await fetched();
  expect(files.length).toBeGreaterThan(20);
  expect(files.filter((f, i) => files.indexOf(f) !== i)).toEqual([]);
  expect(started.filter((f) => /^worker-/.test(f))).toHaveLength(1);
  errs.check();
});
