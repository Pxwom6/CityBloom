import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { CITY_LIFE } from '../src/data/cityLife';
import {
  auditButtons,
  auditText,
  buildTownViaApi,
  keepNotices,
  openGame,
  serveTownViaApi,
  watchErrors,
} from './helpers';
import { nothingCovered, phone, phoneInHand, phoneProblems, type Orient } from './phone';
import { frames, settings } from './ui';

/**
 * The town newspaper (City Life, feature 2; docs/plans/city-life-parts.md): a paper comes out as each month
 * closes, with a picture of the player's own town; the small notice says so; the newsstand has it and the
 * ones before; one can be shared as a picture; and they are there after a reload, on this device alone.
 */

test.skip(!CITY_LIFE.paper, 'the paper isn’t ready for players in this build');

/**
 * Whatever is easing in has arrived (a word half faded in reads as a faint one). The Walk button's little hops
 * are no arriving: they go on for twenty seconds, longer than the notice stays.
 */
const settled = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== 'running' || (a as CSSAnimation).animationName === 'walk-down-hop'),
  );

const paper = (page: Page) => page.evaluate(() => window.__game!.getPaper());

/** Play to the end of the month, a few hours at a time (as a frame sees them), and wait for its paper. */
async function month(page: Page): Promise<void> {
  const had = (await paper(page)).issues[0]?.no ?? 0;
  for (let k = 0; k < 8; k++) await page.evaluate(() => window.__game!.advance(180));
  await expect
    .poll(async () => (await paper(page)).issues[0]?.no ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(had);
  await frames(page, 2);
}

async function town(page: Page, query = ''): Promise<void> {
  await openGame(page, `&seed=e2e&name=Lower%20Marsh${query}`);
  await buildTownViaApi(page);
  await serveTownViaApi(page);
}

test('three months of papers: the notice, the stand, an old issue, one to share, and all there after a reload', async ({
  page,
}) => {
  // (Seven months and six openings of the city.)
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  // (Only what this test saves: a page left for another saves the city by itself.)
  await settings(page, { autosaveMinutes: 0 });
  await town(page);
  // Before the first month is out the stand says when to come back.
  await page.getByTestId('open-paper').click();
  await expect(page.getByTestId('paper-panel')).toContainText('The first issue is at the printer’s');
  await page.getByTestId('open-paper').press('Escape');
  await expect(page.getByTestId('paper-panel')).toHaveCount(0);

  await month(page);
  let r = await paper(page);
  expect(r.error).toBeNull();
  expect(r.issues[0]).toMatchObject({ no: 1, name: 'The Lower Marsh Newsletter', style: 'newsletter' });
  expect(r.issues[0]!.lead.kind).toBe('first');
  // Its picture is of the town, and the whole issue is within its keep.
  expect(r.pictures[0]).toBeGreaterThan(5_000);
  expect(r.pictures[0]! + JSON.stringify(r.issues[0]).length).toBeLessThan(80_000);
  // The page's own work on it, the picture apart: well inside a couple of frames.
  expect(r.ms).toBeLessThan(120);

  // The first paper is announced in the corner, over nothing, and opens from there.
  const notice = page.getByTestId('paper-notice');
  await expect(notice).toContainText('The Lower Marsh Newsletter');
  await expect(notice).toContainText(r.issues[0]!.lead.headline);
  await settled(page);
  expect(await auditText(page, 'the notice', '[data-testid="paper-notice"]')).toEqual([]);
  await page.getByTestId('paper-notice-open').click();
  await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '1');
  await expect(notice).toHaveCount(0);
  await expect(page.locator('.paper-print img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('paper-panel')).toHaveCount(0);

  await month(page);
  await month(page);
  r = await paper(page);
  expect(r.issues.map((i) => i.no)).toEqual([3, 2, 1]);
  expect(new Set(r.issues.map((i) => i.lead.template)).size).toBe(3);
  // What it says is so: the residents it counts are the city's.
  const residents = (await page.evaluate(() => window.__game!.getState())).population;
  expect(r.issues[0]!.population).toBeGreaterThan(0);
  expect(Math.abs(r.issues[0]!.population - residents)).toBeLessThan(residents * 0.2 + 20);

  // The stand: the latest first, then back to the oldest by its cover, and on with the arrows.
  await page.getByTestId('open-paper').click();
  await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '3');
  await expect(page.getByTestId('paper-newer')).toBeDisabled();
  await expect(page.getByTestId('paper-stand').locator('button')).toHaveCount(3);
  await page.getByTestId('paper-cover-1').click();
  await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '1');
  await expect(page.locator('.paper-headline')).toHaveText(r.issues[2]!.lead.headline);
  await expect(page.getByTestId('paper-older')).toBeDisabled();
  await page.getByTestId('paper-newer').click();
  await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '2');
  const panel = '[data-testid="paper-panel"]';
  const problems = [
    ...(await auditText(page, 'the paper', panel)),
    // (The top bar's own badges are not the paper's to judge.)
    ...(await auditButtons(page, 'the paper')).filter((p) => /paper-/.test(p)),
  ];
  expect(problems, problems.join('\n')).toEqual([]);

  // One to share: a picture of the page, the tallest a chat shows whole.
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('paper-share').click()]);
  expect(file.suggestedFilename()).toBe('Lower_Marsh-paper-2.png');
  const png = readFileSync(await file.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350]);
  expect(png.length).toBeGreaterThan(200_000);

  // Kept on this device: all there after a reload, and which of them have been read.
  r = await paper(page);
  expect(r.issues.map((i) => (i as { opened?: boolean }).opened ?? false)).toEqual([true, true, true]);
  const open = async (slot = 'auto') => {
    await page.goto(`./?load=${slot}`);
    await page.waitForFunction(
      () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
      null,
      { timeout: 120_000 },
    );
  };
  await page.evaluate(() => window.__game!.autosaveNow());
  await open();
  await expect.poll(async () => (await paper(page)).issues.length).toBe(3);
  const again = await paper(page);
  expect(again.issues).toEqual(r.issues);
  expect(again.pictures.every((n) => n > 5_000)).toBe(true);
  expect(again.notice).toBeNull();

  // Two months more, and back to the save: what they told hasn't happened, and once the month is played
  // again its own paper stands in its place, for good.
  await month(page);
  await month(page);
  expect((await paper(page)).issues.map((i) => i.no)).toEqual([5, 4, 3, 2, 1]);
  const fifth = (await paper(page)).issues[0];
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Quick save' }).first()).toBeVisible();
  await open();
  await expect.poll(async () => (await paper(page)).issues.map((i) => i.no)).toEqual([3, 2, 1]);
  await month(page);
  expect((await paper(page)).issues.map((i) => i.no)).toEqual([4, 3, 2, 1]);
  // The save from two months on is still there to go back to, and so is its last paper.
  await open('quick');
  await expect.poll(async () => (await paper(page)).issues.map((i) => i.no)).toEqual([5, 4, 3, 2, 1]);
  expect((await paper(page)).issues[0]).toEqual(fifth);
  await open();
  await expect.poll(async () => (await paper(page)).issues.map((i) => i.no)).toEqual([3, 2, 1]);
  await month(page);
  await month(page);
  await page.evaluate(() => window.__game!.autosaveNow());
  await open();
  await expect.poll(async () => (await paper(page)).issues.map((i) => i.no)).toEqual([5, 4, 3, 2, 1]);
  errs.check();
});

const cases: [string, Orient][] = [
  ['iPhone 13', 'portrait'],
  ['iPhone 13', 'landscape'],
];
for (const [device, orient] of cases) {
  test.describe(`${device} ${orient}`, () => {
    test.use({ ...phone(device, orient) });
    test('the paper by touch: the notice clear of the bars, the page, an old issue, one to share', async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await keepNotices(page, 3500, 14_000);
      await town(page);
      await month(page);
      const notice = page.getByTestId('paper-notice');
      // (For its first moment a finger goes through it to the map: `ARRIVE_MS`.)
      await expect(notice).toBeVisible();
      await expect(notice).not.toHaveClass(/arriving/);
      await settled(page);
      await nothingCovered(page, `the notice, ${orient}`);
      expect(await phoneProblems(page, '[data-testid="paper-notice"]')).toEqual([]);
      // The headline is there to be read, all of it.
      const headline = notice.locator('strong');
      expect(await headline.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
      // Put away, it leaves a dot on the way in and doesn't come back this month.
      await page.getByTestId('paper-notice-close').tap();
      await expect(notice).toHaveCount(0);
      expect((await paper(page)).unread).toBe(true);
      await month(page);
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-paper').tap();
      await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '2');
      await expect.poll(async () => (await paper(page)).unread).toBe(false);
      await nothingCovered(page, `the newsstand, ${orient}`);
      expect(await phoneProblems(page, '[data-testid="paper-panel"]')).toEqual([]);
      const small = await page.locator('[data-testid="paper-panel"]').evaluate((el) =>
        [...el.querySelectorAll<HTMLElement>('*')]
          .filter((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
          .filter((x) => parseFloat(getComputedStyle(x).fontSize) < 12.9)
          .map((x) => x.textContent),
      );
      expect(small).toEqual([]);
      await page.getByTestId('paper-older').tap();
      await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '1');
      // (Where a phone has a share sheet the picture goes to it; Chromium here has none.)
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('paper-share').tap(),
      ]);
      expect(file.suggestedFilename()).toBe('Lower_Marsh-paper-1.png');
      // "Show me" puts the sheet away and goes there.
      await page.getByTestId('paper-where').tap();
      await expect(page.getByTestId('paper-panel')).toHaveCount(0);
      errs.check();
    });
  });
}

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`the smallest iPhone, ${orient}`, () => {
    test.use(phoneInHand('iPhone SE', orient));
    test(`the paper’s row of buttons fits, and the line over its name is one line (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      await town(page);
      await month(page);
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-paper').tap();
      const share = page.getByTestId('paper-share');
      await expect(share).toBeVisible();
      await settled(page);
      const box = (await share.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      expect(await phoneProblems(page, '[data-testid="paper-panel"]')).toEqual([]);
      const ears = (await page.locator('[data-testid="paper-page"] .paper-ears').boundingBox())!;
      expect(ears.height).toBeLessThan(26);
    });
  });
