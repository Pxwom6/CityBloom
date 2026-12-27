import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach } from './helpers';
import { phone } from './phone';

closeContextsAfterEach();
// (In Safari's engine, what the page asks for by way of its service worker never comes to a test's stand-in.)
test.use({ serviceWorkers: 'block' });

/**
 * The weekly challenge and Send it in after the menu refresh, where a review found them lacking: a poster
 * taller than its room shows its foot beside a long board, Send it in's tabs keep their place, and at the
 * largest interface size on a phone every word stays in its box. The board is stood in for, so it can be
 * as long, and the week as wordy, as they get.
 */
const NAMES = ['Ada', 'Kit', 'BigCityEnergy2000xyz', 'Wolfgang Amadeus Mzt'];
const PIN = {
  name: 'The great flood plain gamble',
  blurb: 'Everyone wants to live by the water.',
  brief: 'Win them over: a town that is happy, clean and in the black within three years.',
  seed: 'cl13',
  preset: 'river',
  months: 36,
  funds: 85_000,
  template: 'happy',
  twist: 'railOnly',
  goals: [
    { measure: 'population', label: '2,500 residents', min: 2500 },
    { measure: 'approval', label: 'Approval 55 % or more', min: 55, hold: 2 },
    { measure: 'treasury', label: '$20,000 in the bank', min: 20_000 },
    { measure: 'riders', label: 'A thousand tram riders a day', min: 1000 },
  ],
  extra: { measure: 'approval', perMille: 30_000, cap: 3000, label: '30 points for each point of approval' },
  hints: [],
  pinned: true,
};

async function openMenu(page: Page, at: string, o: { rows: number; uiScale?: number }): Promise<void> {
  const week = 50;
  await page.addInitScript(
    (more) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, ...more }),
      ),
    o.uiScale ? { uiScale: o.uiScale } : {},
  );
  const answer = (path: string, body: unknown) =>
    page.route(path, (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: body }));
  await answer('**/challenge/current', {
    week,
    start: Date.now() - 2e8,
    end: Date.now() + 4e8,
    now: Date.now(),
    pin: { ...PIN, week },
    top: { name: NAMES[0], score: 11_240 },
    last: { name: NAMES[2], score: 9120 },
  });
  await answer('**/challenge/board*', {
    week,
    total: o.rows,
    rows: Array.from({ length: o.rows }, (_, i) => ({
      id: i + 1,
      rank: i + 1,
      name: NAMES[i % NAMES.length],
      score: 11_240 - i * 87,
      checked: true,
      run: true,
    })),
  });
  await answer('**/submit/mine', { mine: [] });
  await answer('**/submit/accepted', { accepted: [] });
  await page.goto(at);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
}

/** Words past the sides of the box they are in (a button, a tile, the screen), or cut short in a button. */
const wordsOut = (page: Page, scope: string): Promise<string[]> =>
  page.evaluate((scope) => {
    const bad: string[] = [];
    const walk = document.createTreeWalker(document.querySelector(scope)!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      const words = n.textContent!.trim();
      const s = getComputedStyle(el);
      // (A long name is cut with an ellipsis on purpose, and a phone's Back keeps its word for readers.)
      if (!words || s.visibility === 'hidden' || el.closest('.cname, .mscreen-back')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const w = range.getBoundingClientRect();
      const box = el.closest('button, li, .mtabs, .mscreen')!.getBoundingClientRect();
      if (w.width && (w.left < box.left - 1 || w.right > box.right + 1))
        bad.push(`“${words}” leaves its box`);
      if (el.closest('button') && s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
        bad.push(`“${words}” is cut short`);
    }
    return bad;
  }, scope);

test('a long board: the poster shows its foot first, and stays there', async ({ page }) => {
  await openMenu(page, './?screen=challenge', { rows: 40 });
  await page.getByTestId('challenge-score-rules').click();
  await page.getByTestId('board-all').click();
  await expect(page.getByTestId('board-row')).toHaveCount(40);
  const body = page.locator('.mscreen-body');
  const foot = () =>
    page.evaluate(() => {
      const at = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      return at('[data-testid=challenge-last]').bottom - at('.mscreen-body').bottom;
    });
  await body.evaluate((b) => b.scrollTo(0, 0));
  // Taller than its room (or there would be nothing to test), and its foot in sight a few turns of the wheel on.
  expect(await foot()).toBeGreaterThan(40);
  await body.evaluate((b) => b.scrollTo(0, 400));
  await expect.poll(foot).toBeLessThanOrEqual(0);
  await body.evaluate((b) => b.scrollTo(0, 1200));
  await expect.poll(foot).toBeLessThanOrEqual(0);
  await expect(page.getByTestId('challenge-last')).toBeInViewport();
});

test('Send it in: its tabs stay where they are', async ({ page }) => {
  await openMenu(page, './', { rows: 0 });
  await page.getByTestId('main-submit').click();
  const top = async (tab: string) => {
    await page.getByTestId(`submit-tab-${tab}`).click();
    await expect(page.getByTestId(`submit-tab-${tab}`)).toHaveAttribute('aria-selected', 'true');
    if (tab !== 'send') await expect(page.locator('.scall')).toBeVisible();
    return Math.round((await page.getByTestId(`submit-tab-${tab}`).boundingBox())!.y);
  };
  // (The screen has come to rest: it rises a little as it opens.)
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  const send = await top('send');
  expect([await top('mine'), await top('accepted'), await top('send')]).toEqual([send, send, send]);
});

test.describe('the largest interface size on a phone', () => {
  for (const orient of ['portrait', 'landscape'] as const)
    test.describe(orient, () => {
      test.use({ ...phone('iPhone 13', orient) });
      test(`every word stays in its box (${orient})`, async ({ page }) => {
        await openMenu(page, './?screen=challenge', { rows: 12, uiScale: 1.4 });
        await expect(page.getByTestId('board-row').first()).toBeVisible();
        await page.getByTestId('challenge-score-rules').tap();
        for (const tab of ['week', 'friends', 'last']) {
          await page.getByTestId(`board-tab-${tab}`).tap();
          expect(await wordsOut(page, '[data-testid=challenge-screen]'), tab).toEqual([]);
        }
        await openMenu(page, './', { rows: 0, uiScale: 1.4 });
        await page.getByTestId('main-submit').tap();
        for (const tab of ['send', 'mine', 'accepted']) {
          await page.getByTestId(`submit-tab-${tab}`).tap();
          expect(await wordsOut(page, '[data-testid=submit-screen]'), tab).toEqual([]);
        }
      });
    });
});
