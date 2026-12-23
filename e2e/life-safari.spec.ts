import { expect, test, type Page } from '@playwright/test';
import { covered } from '../scripts/dev/covered.mjs';
import { encodeSave } from '../src/client/saves';
import { lifeReady } from '../src/data/cityLife';
import { TICKS_PER_MONTH, dateOf } from '../src/sim/time';
import { lifeTown } from '../tests/lifeTown';
import { clickMain, watchErrors } from './helpers';
import { insets, phoneInHand } from './phone';
import { frames, settings } from './ui';

/**
 * City Life on an iPhone in Safari itself (played in the iOS simulator, December 2026). Held sideways with its
 * tabs on show, Safari leaves a page 280 px of height, where the emulated phones have 342, and says how much of
 * each side the notch and the home bar take (`insets`): the panels' × lay under the notch, the tools ran over the
 * top bar, a notice stood on the paper's heading, and a blank strip took the panels' last line.
 */
test.skip(
  !['festivals', 'people', 'paper', 'stickers'].every((f) => lifeReady(f as never)),
  'City Life is off',
);

let town: Buffer;

test.beforeAll(() => {
  const { sim } = lifeTown('public/demo.citybloom');
  while (dateOf(sim.tick).month !== 6) sim.advance(TICKS_PER_MONTH);
  town = Buffer.from(encodeSave(sim.save()));
});

async function open(page: Page): Promise<void> {
  await settings(page, { quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: town }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
}

const SIDEWAYS = [
  // An iPhone 13 with two tabs open, and a phone with a Dynamic Island whose owner likes larger pages.
  // (Turned either way: the notch is at the left or at the right, and both sides are said to be as wide.)
  { what: 'two tabs open', width: 844, height: 280, side: 47, foot: 20, turned: 90 },
  { what: 'a larger page', width: 612, height: 281, side: 43, foot: 15, turned: -90 },
] as const;

for (const { what, width, height, side, foot, turned } of SIDEWAYS)
  test.describe(`iPhone sideways, ${what}`, () => {
    // (A service worker's copy of the styles would be the ones without the insets.)
    test.use({
      ...phoneInHand('iPhone 13', 'landscape'),
      viewport: { width, height },
      serviceWorkers: 'block',
    });

    test('every panel of City Life has its × clear of the notch and its last line clear of the home bar', async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await insets(page, { left: side, right: side, bottom: foot });
      await page.addInitScript((turned) => {
        Object.defineProperty(window, 'orientation', { configurable: true, get: () => turned });
      }, turned);
      // The side without the notch has only the screen's round corners to keep clear of.
      const right = turned === 90 ? 20 : side;
      await open(page);
      // Two issues of the paper, and somebody followed.
      for (let n = 1; n <= 2; n++) {
        for (let k = 0; k < 4; k++) await page.evaluate(() => window.__game!.advance(360));
        await expect
          .poll(() => page.evaluate(() => window.__game!.getPaper().issues.length), { timeout: 30_000 })
          .toBeGreaterThanOrEqual(n);
      }
      const wrong: string[] = [];
      for (const [id, panel] of [
        ['people', 'people-panel'],
        ['paper', 'paper-panel'],
        ['stickers', 'stickers-panel'],
        ['city', 'city-panel'],
      ] as const) {
        if (!(await page.getByTestId(`open-${id}`).isVisible())) await page.getByTestId('open-more').tap();
        await page.getByTestId(`open-${id}`).tap();
        await expect(page.getByTestId(panel)).toBeVisible();
        if (id === 'city') await page.getByTestId('city-tab-festivals').tap();
        // A notice comes while it is open: beside the panel, not on it.
        await page.evaluate(() =>
          window.__game!.dispatch({ type: 'cheat', cheat: 'addMoney', amount: -9e9 }),
        );
        await frames(page, 3);
        await page.waitForTimeout(350);
        wrong.push(...(await page.evaluate(covered)).map((x) => `${id}: ${x}`));
        const at = await page.evaluate((panel) => {
          const box = document.querySelector<HTMLElement>(`[data-testid="${panel}"]`)!;
          const list = box.querySelector<HTMLElement>('.advisors-list')!;
          list.scrollTop = list.scrollHeight;
          const last = [...list.children].filter((c) => (c as HTMLElement).offsetHeight).at(-1)!;
          const left = box.getBoundingClientRect().left;
          return {
            close: box.querySelector('header [aria-label^="Close"]')!.getBoundingClientRect().right,
            list: list.getBoundingClientRect().bottom,
            last: last.getBoundingClientRect().bottom,
            seen: list.clientHeight,
            // (Its words begin near its own edge: only the right side has a notch.)
            words: list.children[0]!.getBoundingClientRect().left - left,
            notices: [...document.querySelectorAll('[data-testid=toast]')].map((t) =>
              Math.round(left - t.getBoundingClientRect().right),
            ),
          };
        }, panel);
        if (at.close > width - right) wrong.push(`${id}: its × ends at ${at.close}, in the notch`);
        if (at.list < height - 1) wrong.push(`${id}: ${height - at.list} px of nothing under its list`);
        if (at.last > height - foot + 1) wrong.push(`${id}: its last line ends at ${at.last}`);
        if (at.words > 30) wrong.push(`${id}: ${at.words} px of nothing at its left`);
        if (at.notices.some((gap) => gap < 0)) wrong.push(`${id}: a notice lies on it (${at.notices})`);
        if (id !== 'city' && at.seen < 160) wrong.push(`${id}: only ${at.seen} px of it to read`);
        await page.getByTestId(panel).getByLabel('Close').first().tap();
        await expect(page.getByTestId(panel)).toHaveCount(0);
      }
      expect(wrong).toEqual([]);
      errs.check();
    });
  });

test.describe('iPhone SE, upright', () => {
  test.use(phoneInHand('iPhone SE (3rd gen)', 'portrait'));

  test('no panel of City Life is wider than the phone', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await open(page);
    for (let k = 0; k < 4; k++) await page.evaluate(() => window.__game!.advance(360));
    await expect
      .poll(() => page.evaluate(() => window.__game!.getPaper().issues.length), { timeout: 30_000 })
      .toBeGreaterThan(0);
    const wide: string[] = [];
    for (const [id, panel] of [
      ['people', 'people-panel'],
      ['paper', 'paper-panel'],
      ['stickers', 'stickers-panel'],
      ['city', 'city-panel'],
    ] as const) {
      if (!(await page.getByTestId(`open-${id}`).isVisible())) await page.getByTestId('open-more').tap();
      await page.getByTestId(`open-${id}`).tap();
      const box = page.getByTestId(panel);
      await expect(box).toBeVisible();
      if (id === 'city') await page.getByTestId('city-tab-festivals').tap();
      await frames(page, 3);
      // (A sheet scrolls up and down, and would quietly scroll sideways too: the last of the City panel's
      // five tabs was cut off by the edge of the screen.)
      const over = await box.evaluate((el) => {
        const px = el.scrollWidth - el.clientWidth;
        if (px <= 0) return null;
        const right = (e: Element) => e.getBoundingClientRect().right;
        const last = [...el.querySelectorAll('*')].sort((a, b) => right(b) - right(a))[0]!;
        return `${px} px too wide: ${last.getAttribute('data-testid') ?? last.className}`;
      });
      if (over) wide.push(`${id}, ${over}`);
      // The newspaper's own buttons say what they say on one line.
      if (id === 'paper')
        for (const button of ['paper-where', 'paper-share']) {
          const lines = await page.getByTestId(button).evaluate((el) => {
            const words = document.createRange();
            words.selectNodeContents(el);
            return new Set([...words.getClientRects()].map((r) => Math.round(r.top))).size;
          });
          if (lines !== 1) wide.push(`${button}: ${lines} lines`);
        }
      await box.getByLabel('Close').first().tap();
      await expect(box).toHaveCount(0);
    }
    expect(wide).toEqual([]);
    errs.check();
  });
});
