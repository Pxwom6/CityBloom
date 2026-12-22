import { expect, test, type Page } from '@playwright/test';
import { lifeReady } from '../src/data/cityLife';
import { STICKERS } from '../src/data/stickers';
import { clickMain, keepNotices, openGame, watchErrors } from './helpers';
import { fingers, nothingCovered, phoneInHand, phoneProblems, type Orient } from './phone';
import { frames, settings } from './ui';

/**
 * City Life, the sticker book: a sticker won by doing the thing, stuck in while play goes on and found in
 * its place in the book; a look worn from it and still worn after a reload; a book opened on an old city; a
 * scenario's town and a sandbox, which give nothing away; and the whole of it by touch on a phone.
 */
test.skip(!lifeReady('stickers'), 'the sticker book isn’t in this build');

test.beforeEach(async ({ page }) => {
  // The moment a sticker is won is up for six seconds, which a page drawn in software can take to answer.
  test.setTimeout(420_000);
  await keepNotices(page);
  await settings(page, { quality: 'low', shadows: false, drawDistance: 'near' });
});

const book = (page: Page) => page.evaluate(() => window.__game!.getStickers());
const won = async (page: Page) => Object.keys((await book(page)).record.won).sort();

/** A photo through photo mode's own button, then back in the city. */
async function takePhoto(page: Page): Promise<void> {
  await page.keyboard.press('k');
  await expect(page.getByTestId('photo-panel')).toBeVisible();
  const file = page.waitForEvent('download');
  await page.getByTestId('photo-save').click();
  await file;
  await page.getByTestId('photo-exit').click();
}

async function openOldCity(page: Page, file: string): Promise<void> {
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
}

test('a sticker is won, stuck in, found in the book, and its look worn', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page, '&seed=stick');
  // An empty book is something to fill: outlines, how each is won, and nothing of the secrets.
  await page.getByTestId('open-stickers').click();
  await expect(page.getByTestId('sticker-total')).toHaveText(`0 of ${STICKERS.length}`);
  await expect(page.getByTestId('sticker-firstStreet')).toContainText(
    'Build your first road off the highway.',
  );
  await expect(page.getByTestId('sticker-firstStreet')).toHaveAttribute('data-won', 'false');
  await page.getByTestId('sticker-page-silly').click();
  await expect(page.getByTestId('sticker-nightOwl')).toContainText('Secret');
  await expect(page.getByTestId('sticker-nightOwl')).not.toContainText('Night owl');
  // The page before the first is the last: the arrows go round, and Escape puts a sticker back first.
  await page.getByTestId('sticker-after').click();
  await expect(page.getByTestId('sticker-page')).toHaveAttribute('data-page', 'building');
  await page.getByTestId('sticker-lightsOn').click();
  await expect(page.getByTestId('sticker-close')).toContainText('Lanterns');
  await expect(page.getByTestId('sticker-wear-lamp-lantern')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sticker-close')).toHaveCount(0);
  await expect(page.getByTestId('stickers-panel')).toBeVisible();
  // A look not won yet leads to the sticker it comes with.
  await page.getByTestId('sticker-looks-tab').click();
  await page.getByTestId('look-flag-smile').click();
  await expect(page.getByTestId('sticker-close')).toContainText('Say cheese');
  await page.getByTestId('sticker-back').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('stickers-panel')).toHaveCount(0);

  // Won in photo mode, shown once the player is back in the city; the click that opens the book on it.
  await takePhoto(page);
  const note = page.getByTestId('sticker-note');
  await expect(note).toContainText('Say cheese');
  await note.click();
  await expect(page.getByTestId('sticker-page')).toHaveAttribute('data-page', 'making');
  await expect(page.getByTestId('sticker-sayCheese')).toHaveAttribute('data-won', 'true');
  await expect(page.getByTestId('sticker-total')).toHaveText(`1 of ${STICKERS.length}`);
  await expect.poll(async () => (await book(page)).record.fresh).toBeUndefined();
  await page.getByTestId('sticker-sayCheese').click();
  await expect(page.getByTestId('sticker-close')).toContainText('Stuck in on');
  await page.getByTestId('sticker-wear-flag-smile').click();
  await expect(page.getByTestId('sticker-wear-flag-smile')).toHaveText('Take off');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  // One of the old 14: the city's achievement, and no notice of it beside the sticker's.
  await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: 24, z },
        { x: 200, z },
      ],
    });
    await g.advance(60);
  });
  await expect(note).toContainText('Breaking ground');
  await expect(page.getByTestId('toast').filter({ hasText: 'Achievement' })).toHaveCount(0);
  expect(await won(page)).toEqual(['firstStreet', 'sayCheese']);
  await page.keyboard.press('p');
  await page.getByTestId('city-tab-achievements').click();
  await page.getByTestId('achievements-book').click();
  await expect(page.getByTestId('stickers-panel')).toBeVisible();

  // The book is the browser's: a new city, and it is all still there, and nothing is told twice.
  const kept = (await book(page)).record;
  await openGame(page, '&seed=another');
  await frames(page, 5);
  expect((await book(page)).record.won).toEqual(kept.won);
  expect((await book(page)).record.looks).toEqual({ flag: 'flag-smile' });
  await expect(note).toHaveCount(0);
  await page.getByTestId('open-stickers').click();
  await page.getByTestId('sticker-looks-tab').click();
  await expect(page.getByTestId('look-flag-smile')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('look-flag-own').click();
  await expect.poll(async () => (await book(page)).record.looks).toEqual({});
  errs.check();
});

test('a book opened on an old city, and cities that give nothing away', async ({ page }) => {
  const errs = watchErrors(page);
  // A harbour town from before the book: its achievements, and what its figures come to, all in one note.
  await openOldCity(page, 'Saves/legacy/v34-coast.citybloom');
  await expect(page.getByTestId('sticker-note')).toContainText('for your book');
  const list = ['firstStreet', 'landAhoy', 'lightsOn', 'nestEgg', 'roomForOneMore', 'village'];
  expect(await won(page)).toEqual(list);
  await expect(page.getByTestId('sticker-note')).toContainText(`${list.length} for your book`);
  await expect(page.locator('.sticker-words')).toHaveCSS('opacity', '1');
  await page.screenshot({
    path: 'docs/screenshots/life-sticker-won.png',
    clip: { x: 640, y: 0, width: 640, height: 400 },
  });
  // It opens the book, and has gone. Progress towards the rest is the city's own.
  await page.getByTestId('sticker-note').click();
  await expect(page.getByTestId('sticker-note')).toHaveCount(0);
  await page.getByTestId('sticker-page-trade').click();
  await expect(page.getByTestId('sticker-touristTrap')).toContainText(/\d+ of 1,000/);

  // A scenario's town has achievements, towers and a recycling centre: none of it the player's.
  await page.evaluate(() => localStorage.removeItem('citybloom.stickers'));
  await page.goto('./?scenario=brink');
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 120_000 },
  );
  await page.getByTestId('scenario-begin').click();
  await page.evaluate(async () => {
    window.__game!.setSpeed(0);
    await window.__game!.advance(120);
  });
  await expect.poll(async () => (await book(page)).given).toContain('village');
  expect(await won(page)).toEqual([]);

  // Nor does a sandbox win any.
  await page.goto('./?new=1&sandbox=1&name=Sandy');
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 120_000 },
  );
  await takePhoto(page);
  await page.getByTestId('open-stickers').click();
  await expect(page.getByTestId('sticker-sandbox')).toBeVisible();
  expect(await won(page)).toEqual([]);
  errs.check();
});

for (const orient of ['portrait', 'landscape'] as Orient[]) {
  test.describe(`on an iPhone, ${orient}`, () => {
    test.use(phoneInHand('iPhone 13', orient));

    test('the book is opened, turned, read and worn from by touch', async ({ page }) => {
      const errs = watchErrors(page);
      await page.addInitScript(() => {
        if (!localStorage.getItem('citybloom.stickers'))
          localStorage.setItem(
            'citybloom.stickers',
            JSON.stringify({
              won: { greenThumb: 1, lightsOn: 2 },
              untold: ['greenThumb'],
              fresh: ['greenThumb'],
            }),
          );
      });
      await openGame(page, '&seed=stick');
      // Its moment has the one free spot, above the bar, and lies on nothing.
      await expect(page.getByTestId('sticker-note')).toContainText('Green thumb');
      await nothingCovered(page, 'a sticker won');
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-stickers').tap();
      await expect(page.getByTestId('sticker-page')).toHaveAttribute('data-page', 'green');
      await expect(page.getByTestId('sticker-note')).toHaveCount(0);
      expect(await phoneProblems(page, '[data-testid=stickers-panel]')).toEqual([]);
      await nothingCovered(page, 'the book');
      await page.screenshot({ path: `docs/screenshots/life-stickers-${orient}.png`, scale: 'css' });

      await page.getByTestId('sticker-before').tap();
      await expect(page.getByTestId('sticker-page')).toHaveAttribute('data-page', 'money');
      // A finger along the page turns it.
      const f = await fingers(page);
      const box = (await page.getByTestId('sticker-page').boundingBox())!;
      const y = Math.min(box.y + 90, page.viewportSize()!.height - 80);
      await f.drag([
        { x: box.x + box.width - 60, y },
        { x: box.x + 60, y: y + 4 },
      ]);
      await expect(page.getByTestId('sticker-page')).toHaveAttribute('data-page', 'green');
      await page.getByTestId('sticker-page-building').tap();
      await page.getByTestId('sticker-lightsOn').tap();
      expect(await phoneProblems(page, '[data-testid=stickers-panel]')).toEqual([]);
      await page.getByTestId('sticker-wear-lamp-lantern').tap();
      await expect(page.getByTestId('sticker-wear-lamp-lantern')).toHaveText('Take off');
      await page.getByTestId('sticker-back').tap();
      await page.getByTestId('sticker-looks-tab').tap();
      await expect(page.getByTestId('look-lamp-lantern')).toHaveAttribute('aria-pressed', 'true');
      expect(await phoneProblems(page, '[data-testid=stickers-panel]')).toEqual([]);
      await page.getByTestId('look-bench-green').tap();
      expect((await book(page)).record.looks).toEqual({ lamp: 'lamp-lantern', bench: 'bench-green' });
      errs.check();
    });
  });
}
