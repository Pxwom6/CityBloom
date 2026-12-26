import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { insets, ownersPhone } from './phone';
import { settings } from './ui';
import { wordsAreClear } from './words';

/**
 * What is said when a toy is set going stands beside the toy, never over it (src/ui/inside/bubble.ts), on the owner's phone
 * either way up and on a laptop, in rooms old and new. (Every toy of every room, without a page: tests/inside/bubble.test.ts.)
 */
const ROOMS = ['R122', 'R203-6', 'R222-4', 'R001', 'C121', 'airport'];

const room = (page: Page) => page.evaluate(() => window.__game?.getInside() ?? null);
async function open(page: Page, design: string): Promise<void> {
  await page.evaluate((design) => window.__game!.goInside({ design }), design);
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 60_000 });
  await expect.poll(async () => (await room(page))?.view.frames ?? 0, { timeout: 60_000 }).toBeGreaterThan(8);
}
/** A tap or a click where a finger finds a toy; false: there is nowhere to. */
async function use(page: Page, i: number, touch: boolean): Promise<boolean> {
  const at = await page.evaluate((i) => {
    const { toys, free } = window.__game!.getInside()!;
    const spots = toys[i]!.spots.flatMap(([l, t, r, b]) =>
      [0.5, 0.3, 0.7, 0.12, 0.88].flatMap((u) =>
        [0.5, 0.3, 0.7, 0.12, 0.88].map((v): [number, number] => [l + (r - l) * u, t + (b - t) * v]),
      ),
    );
    const { found } = window.__game!.getInside(spots)!;
    return spots.find(
      ([x, y], k) =>
        found[k] === i &&
        x > free.x &&
        x < free.x + free.w &&
        y > free.y &&
        y < free.y + free.h &&
        document.elementFromPoint(x, y)?.tagName === 'CANVAS',
    );
  }, i);
  if (!at) return false;
  if (touch) await page.touchscreen.tap(...at);
  else await page.mouse.click(...at);
  return true;
}

async function tour(page: Page, touch: boolean, shot: (name: string) => string): Promise<void> {
  const errs = watchErrors(page);
  await settings(page, { reportsNotice: true, shadows: false, streetCard: true, installOffered: true });
  await page.goto('./?room=R001&hour=15');
  await expect(page.getByTestId('inside')).toHaveAttribute('data-phase', 'open', { timeout: 120_000 });
  for (const design of ROOMS)
    await test.step(design, async () => {
      await open(page, design);
      const { toys } = (await room(page))!;
      // What two do together, if there is any, and then the first few others that a finger finds.
      const two = toys.flatMap((t, i) => (t.both.length ? [i] : []));
      if (two.length > 1) {
        for (const i of two.slice(0, 2)) expect(await use(page, i, touch), toys[i]!.name).toBe(true);
        await expect
          .poll(async () => toys[two[0]!]!.both.includes((await room(page))!.said ?? ''), { timeout: 6000 })
          .toBe(true);
        await wordsAreClear(page, `${design}, both`);
        await page.screenshot({ path: shot(design), type: 'jpeg', quality: 80 });
      }
      let used = 0;
      for (const [i, t] of toys.entries()) {
        if (two.includes(i) || t.kind !== 'once' || used >= 3) continue;
        const before = (await room(page))!.by?.n ?? 0;
        if (!(await use(page, i, touch))) continue;
        await expect
          .poll(async () => (await room(page))!.by?.n ?? 0, { timeout: 6000 })
          .toBeGreaterThan(before);
        await wordsAreClear(page, `${design}, ${t.name}`);
        used++;
      }
      expect(used, 'toys used').toBeGreaterThan(0);
      await page.evaluate(() => window.__game!.comeOut());
      await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 30_000 });
    });
  errs.check();
}

for (const [orient, what] of [
  ['landscape', 'a phone held sideways'],
  ['portrait', 'a phone held upright'],
] as const) {
  const phone = ownersPhone(orient);
  test.describe(what, () => {
    test.use({ ...phone.use, serviceWorkers: 'block' });
    test('the words stand clear of the toy', async ({ page }, info) => {
      test.setTimeout(600_000);
      await insets(page, phone.insets);
      await tour(page, true, (name) => info.outputPath(`${orient}-${name}.jpg`));
    });
  });
}

test('on a laptop, the words stand clear of the toy', async ({ page }, info) => {
  test.setTimeout(600_000);
  await tour(page, false, (name) => info.outputPath(`laptop-${name}.jpg`));
});
