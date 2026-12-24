import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { CITY_LIFE, LIFE_FEATURES } from '../src/data/cityLife';
import { decodeSave } from '../src/client/saves';
import {
  auditButtons,
  auditText,
  buildTownViaApi,
  clickMain,
  openGame,
  serveTownViaApi,
  skipGraphicsCheck,
  watchErrors,
} from './helpers';
import { phone, phoneProblems, type Orient } from './phone';
import { frames, pauseMenu, settings } from './ui';

/**
 * City Life joined up (docs/plans/city-life-parts.md, "Joining up"): the Learn lesson played through; a festival
 * and a match on the front page; the stickers the page counts (six residents followed, three papers read); an
 * exported city with its people in it; a dot where there is something new; and the first card on each land.
 */

test.skip(!LIFE_FEATURES.every((f) => CITY_LIFE[f]), 'City Life isn’t all ready in this build');

const OUT = 'test-results/life-connect';
mkdirSync(OUT, { recursive: true });

const paper = (page: Page) => page.evaluate(() => window.__game!.getPaper());
const people = (page: Page) => page.evaluate(() => window.__game!.getPeople());
const stickers = (page: Page) => page.evaluate(() => window.__game!.getStickers());
const tick = async (page: Page) => (await page.evaluate(() => window.__game!.getState())).tick;

/** Play on for some hours, a few at a time, as a frame sees them. */
async function hours(page: Page, n: number): Promise<void> {
  for (let left = n; left > 0; left -= 2)
    await page.evaluate((t) => window.__game!.advance(t), Math.min(2, left) * 60);
  await frames(page, 2);
}
/** To the end of the month, and its paper. */
async function month(page: Page): Promise<void> {
  const had = (await paper(page)).issues[0]?.no ?? 0;
  const t = ((await tick(page)) + 420) % 1440;
  await hours(page, Math.ceil((1440 - t) / 60) + 1);
  await expect
    .poll(async () => (await paper(page)).issues[0]?.no ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(had);
}
const step = (page: Page, id: string) =>
  expect(page.getByTestId('tutorial')).toHaveAttribute('data-step', id, { timeout: 60_000 });
const shot = async (page: Page, name: string) => {
  // (The boot screen has faded out.)
  await page.waitForFunction(() => {
    const boot = document.getElementById('boot');
    return !boot || getComputedStyle(boot).opacity === '0' || getComputedStyle(boot).visibility === 'hidden';
  });
  await frames(page, 3);
  await page.screenshot({ path: `${OUT}/${name}.png`, scale: 'css' });
};

test('Learn’s City life: somebody met and followed, a street fair held that day, and the paper that tells of it', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await skipGraphicsCheck(page);
  await page.goto('./?screen=learn');
  const card = page.getByTestId('lesson-citylife');
  await expect(card).toContainText('City life', { timeout: 90_000 });
  await card.scrollIntoViewIfNeeded();
  await shot(page, 'learn');
  await page.getByTestId('lesson-start-citylife').click();
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 90_000,
  });
  await step(page, 'lifeIntro');
  await shot(page, 'lesson-1-intro');
  await page.getByTestId('tutorial-next').click();

  // Somebody to meet, and their diary to follow.
  await step(page, 'lifeMeet');
  await page.getByTestId('open-people').click();
  await expect(page.getByTestId('tutorial')).toBeVisible();
  await page.getByTestId('people-introduce').click();
  await expect(page.getByTestId('person-card')).toBeVisible();
  await shot(page, 'lesson-2-meet');
  await page.getByTestId('person-follow').click();

  await step(page, 'lifeDiary');
  expect((await people(page)).followed).toHaveLength(1);
  await page.getByTestId('tutorial-next').click();

  // A party for them, that very day. (The panel the last card stayed beside is put away with it.)
  await step(page, 'lifeFestival');
  await expect(page.getByTestId('people-panel')).toHaveCount(0);
  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-festivals').click();
  await page.getByTestId('festival-midsummer').click();
  await shot(page, 'lesson-3-festival');
  await page.getByTestId('festival-size-small').click();
  await step(page, 'lifeFair');
  await expect(page.getByTestId('city-panel')).toBeVisible();
  await page.getByTestId('speed-3').click();
  await step(page, 'lifeLook');
  await expect(page.getByTestId('city-panel')).toHaveCount(0);
  await page.evaluate(() => window.__game!.setSpeed(0));
  await hours(page, 3);
  await shot(page, 'lesson-4-fair');
  await page.getByTestId('tutorial-next').click();

  // And the paper that tells of it, at midnight, with its picture taken while it was on.
  await step(page, 'lifePaper');
  await month(page);
  const [issue] = (await paper(page)).issues;
  expect(issue!.lead.kind).toBe('festival');
  expect(issue!.no).toBe(17);
  expect((await paper(page)).pictures[0]).toBeGreaterThan(5_000);
  await page.getByTestId('open-paper').click();
  await expect(page.getByTestId('paper-page')).toBeVisible();
  await step(page, 'lifeMore');
  await shot(page, 'lesson-5-paper');
  await page.getByTestId('tutorial-next').click();
  await step(page, 'lessonDone');
  // Practice: no stickers were won in it, and its paper is nowhere on the device.
  expect(Object.keys((await stickers(page)).record.won)).toEqual([]);
  const kept = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  expect(kept).not.toContain('citybloom-paper');
  errs.check();
});

test('six followed and three papers read are stickers; and the export has the people in it', async ({
  page,
}) => {
  test.setTimeout(480_000);
  const errs = watchErrors(page);
  await settings(page, { autosaveMinutes: 0 });
  await openGame(page, '&seed=e2e&name=Lower%20Marsh');
  await buildTownViaApi(page);
  await serveTownViaApi(page);
  await hours(page, 30);
  await page.getByTestId('open-people').click();
  for (let k = 1; k <= 6; k++) {
    await page.getByTestId('people-introduce').click();
    await expect(page.getByTestId('person-follow')).toBeVisible();
    expect((await stickers(page)).record.won.noseyNeighbour).toBeUndefined();
    await page.getByTestId('person-follow').click();
    await expect.poll(async () => (await people(page)).followed.length).toBe(k);
  }
  await expect.poll(async () => (await stickers(page)).record.won.noseyNeighbour ?? 0).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('people-panel')).toHaveCount(0);

  const seen: number[] = [];
  for (let k = 0; k < 3; k++) {
    await month(page);
    await expect(page.getByTestId('new-paper')).toBeVisible();
    await expect(page.getByTestId('open-paper')).toHaveAccessibleName('Newspaper, something new');
    // Somebody has written, too.
    if (k) await expect(page.getByTestId('new-people')).toBeVisible();
    await page.getByTestId('open-paper').click();
    await expect(page.getByTestId('paper-page')).toBeVisible();
    await expect(page.getByTestId('new-paper')).toHaveCount(0);
    // Turned back to one read already, and shut and opened again: that is not another paper.
    if (k) {
      await page.getByTestId('paper-older').click();
      await page.getByTestId('paper-newer').click();
    }
    await expect.poll(async () => (await stickers(page)).record.counts.papers).toBe(k + 1);
    seen.push((await stickers(page)).record.won.hotOffThePress ? 1 : 0);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('paper-panel')).toHaveCount(0);
  }
  await expect.poll(async () => (await stickers(page)).record.won.hotOffThePress ?? 0).toBeGreaterThan(0);
  expect(seen.slice(0, 2)).toEqual([0, 0]);

  // The file the pause menu makes has all a save has: the people and their diaries among it.
  const before = await people(page);
  await pauseMenu(page);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('pause-export').click()]);
  const save = decodeSave(readFileSync(await file.path()));
  const kept = (save.meta.life?.people ?? []) as { diary: unknown[] }[];
  expect(kept).toHaveLength(6);
  // (One of them may have been writing as it was made.)
  const after = await people(page);
  for (const [k, f] of kept.entries()) {
    expect(f.diary.length).toBeGreaterThanOrEqual(before.followed[k]!.diary.length);
    expect(f.diary.length).toBeLessThanOrEqual(after.followed[k]!.diary.length);
  }
  expect(save.meta.city).toBeTruthy();
  expect(save.meta.region).toBeUndefined();
  errs.check();
});

for (const [preset, words] of [
  ['islands', 'These islands are yours to build.'],
  ['desert', 'This desert is yours to build.'],
  ['river', 'This valley is yours to build.'],
] as const)
  test(`the first card says what land it is (${preset})`, async ({ page }) => {
    await skipGraphicsCheck(page);
    await page.goto(`./?new=1&name=Firsty&preset=${preset}&seed=one&tutorial=1`);
    await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
      timeout: 90_000,
    });
    await step(page, 'welcome');
    await expect(page.getByTestId('tutorial')).toContainText(words);
    await shot(page, `welcome-${preset}`);
  });

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`on a phone, ${orient}`, () => {
    test.use(phone('iPhone 13', orient));

    test(`the More button says there is a paper, and the lesson’s card has room (${orient})`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await skipGraphicsCheck(page);
      await page.goto('./?lesson=citylife');
      await page.waitForFunction(
        () => window.__game?.ready && window.__game.getShell().mode === 'play',
        null,
        {
          timeout: 90_000,
        },
      );
      await step(page, 'lifeIntro');
      await shot(page, `lesson-${orient}`);
      const dot = () =>
        page.evaluate(() => {
          const more = document.querySelector('[data-testid="open-more"]')!;
          return getComputedStyle(more, '::after').content !== 'none';
        });
      expect(await dot()).toBe(false);
      await month(page);
      await expect.poll(dot).toBe(true);
      await shot(page, `more-${orient}`);
      await page.getByTestId('open-more').tap();
      await expect(page.getByTestId('new-paper')).toBeVisible();
      expect(await phoneProblems(page, '[data-testid="topbar-panels"]')).toEqual([]);
      await shot(page, `more-open-${orient}`);
      await page.getByTestId('open-paper').tap();
      await expect(page.getByTestId('paper-page')).toBeVisible();
      errs.check();
    });
  });

/** The top bar's buttons a player could not press: past the window's edge, or under something. */
const lost = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="topbar"] button')].flatMap((b) => {
      const r = b.getBoundingClientRect();
      if (!r.width) return [];
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const out = r.left < 0 || r.right > innerWidth;
      return out || !(hit === b || b.contains(hit)) ? [`${b.dataset.testid} at ${Math.round(r.left)}`] : [];
    }),
  );

test('a war city’s top bar at 1280, 1160 and 1100 px, a raid on its way: all of it in reach, what matters most kept out', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await skipGraphicsCheck(page);
  // (The war lesson's town as a city of the player's own: in the lesson itself City Life has no buttons.)
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('public/lessons/war.citybloom'),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 90_000,
  });
  await page.evaluate(() => window.__game!.setSpeed(0));
  const bar = page.getByTestId('topbar');
  const inMenu = page.getByTestId('topbar-panels');
  for (const raid of [false, true]) {
    if (raid) {
      await page.evaluate(() => window.__game!.dispatch({ type: 'cheat', cheat: 'raidIn', hours: 3 }));
      for (let k = 0; k < 12 && !(await page.getByTestId('raid-chip').count()); k++)
        await page.evaluate(() => window.__game!.advance(15));
      await expect(page.getByTestId('raid-chip')).toBeVisible();
    }
    for (const width of [1440, 1280, 1160, 1100]) {
      await page.setViewportSize({ width, height: 800 });
      await frames(page, 3);
      const where = `${width} px${raid ? ' in a raid' : ''}`;
      await expect.poll(() => lost(page), { message: where }).toEqual([]);
      const [box, fold] = [await bar.boundingBox(), await bar.getAttribute('data-fold')];
      expect(box!.x, where).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, where).toBeLessThanOrEqual(width);
      await shot(page, `war-bar-${width}${raid ? '-raid' : ''}`);
      const more = page.getByTestId('open-more');
      // In peace a laptop's bar has every button on it.
      if (!raid && width >= 1280) await expect(more, where).toBeHidden();
      if (!(await more.isVisible())) continue;
      // Folded where the window isn't narrow, the advisors, the notices and the war room are still at hand.
      if (width >= 1280 && fold === '1')
        for (const id of ['open-advisors', 'open-notifications', 'open-war']) {
          await expect(page.getByTestId(id), where).toBeVisible();
          await expect(inMenu.getByTestId(id), where).toHaveCount(0);
        }
      await more.click();
      await expect(inMenu).toBeVisible();
      for (const id of ['open-city', 'open-people', 'open-paper', 'open-stickers', 'open-war'])
        await expect(page.getByTestId(id), `${id} at ${where}`).toBeVisible();
      await expect.poll(() => lost(page), { message: `${where}, More open` }).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(inMenu).toBeHidden();
    }
  }
  errs.check();
});

test('the new words on the top bar are read, and nothing is under anything', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page, '&seed=e2e');
  const bar = '[data-testid="topbar"]';
  expect(await auditText(page, 'the top bar', bar)).toEqual([]);
  expect(await auditButtons(page, 'the top bar')).toEqual([]);
  errs.check();
});

test('a city can be given a new name, and everything that says it follows', async ({ page }) => {
  test.setTimeout(180_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=named');
  await page.getByTestId('open-city').click();
  const box = page.getByTestId('city-rename');
  await box.fill('Port Biscuit');
  await box.press('Enter');
  await expect(page.locator('.topbar .city')).toHaveText('Port Biscuit');
  // An empty name is no name: the old one comes back.
  await box.fill('   ');
  await box.press('Enter');
  await expect(box).toHaveValue('Port Biscuit');
  expect((await page.evaluate(() => window.__game!.getState())).cityName).toBe('Port Biscuit');
  await page.screenshot({ path: `${OUT}/named.png` });
  errs.check();
});
