import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { clickMain, watchErrors } from './helpers';
import { phone } from './phone';
import { settings } from './ui';

/**
 * Saving, loading and the map editor's start (the menu refresh): cards with their own pictures, the
 * newest first, a question before anything is lost, and files dropped straight onto the page.
 */
const booted = (page: Page, mode: string) =>
  page.waitForFunction(
    (mode) => window.__game?.ready === true && window.__game.getShell().mode === mode,
    mode,
    { timeout: 120_000 },
  );

/** Drag a file over the page, then let go of it there. */
async function dropFile(page: Page, name: string, path: string, overText: string): Promise<void> {
  const bytes = readFileSync(path).toString('base64');
  const drag = (kind: string) =>
    page.evaluate(
      ({ kind, name, bytes }) => {
        const raw = Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([raw], name));
        const e = new DragEvent(kind, { dataTransfer: dt, bubbles: true, cancelable: true });
        document.body.dispatchEvent(e);
        // The browser would open the file itself in the page's place.
        return e.defaultPrevented;
      },
      { kind, name, bytes },
    );
  expect(await drag('dragover')).toBe(true);
  await expect(page.locator('.mscreen')).toContainText(overText);
  expect(await drag('drop')).toBe(true);
}

/** What a card, the empty state or the foot cuts off: a button, tag, fact or name past its edge. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const cut: string[] = [];
    for (const box of document.querySelectorAll('.savecard, .saves .mempty, .mscreen-foot')) {
      const b = box.getBoundingClientRect();
      for (const el of box.querySelectorAll('button, .slot-tag, .savecard-facts > span, strong, p')) {
        const r = el.getBoundingClientRect();
        if (r.width < 3) continue;
        if (r.right > b.right + 0.6 || r.bottom > b.bottom + 0.6)
          cut.push((el as HTMLElement).dataset.testid ?? el.textContent!.slice(0, 20));
      }
    }
    return cut;
  });

/**
 * Saves put straight into the browser's store: a list to look at, not cities to open. (The game makes the
 * store: asked for before it has, it would be made here, and empty.)
 */
const listOf = async (page: Page, saves: [slot: string, label: string, week?: number][]) => {
  await expect
    .poll(() => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)))
    .toContain('citybloom');
  await page.evaluate(async (saves) => {
    const db = await new Promise<IDBDatabase>((ok, no) => {
      const r = indexedDB.open('citybloom');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    await new Promise<void>((ok, no) => {
      const t = db.transaction('saves', 'readwrite');
      t.objectStore('saves').clear();
      saves.forEach(([slot, label, week], i) =>
        t.objectStore('saves').put({
          slot,
          label,
          cityName: 'Pinewick',
          population: 104_233,
          tick: 41 * 1440,
          savedAt: new Date(Date.now() - i * 3_600_000).toISOString(),
          bytes: 4,
          data: new Uint8Array(4),
          ...(week === undefined ? {} : { challenge: { week, done: true } }),
        }),
      );
      t.oncomplete = () => ok();
      t.onerror = () => no(t.error);
    });
    db.close();
  }, saves);
};
const SAVES: [string, string, number?][] = [
  ['auto', 'Autosave'],
  ['s1', 'Pinewick before the big flood of year four'],
  ['challenge', 'Challenge, week 51', 50],
  ['s2', 'Llanfairpwllgwyngyllgogerychwyrndrobwlll'],
];

test('Load and save: an invitation, then cities as cards; overwriting and deleting ask first; a dropped file opens', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await settings(page, { autosaveMinutes: 0 });
  await page.goto('./');
  await booted(page, 'menu');

  // Nothing saved: the way to a first city.
  await clickMain(page, 'main-load');
  await expect(page.getByTestId('load-screen')).toContainText('Your first city starts here');
  await expect(page.getByTestId('slot-list')).toHaveCount(0);
  await page.getByTestId('load-first').click();
  await expect(page.getByTestId('new-game')).toBeVisible();

  await page.goto('./?new=1&name=Cardington&seed=cards&paused=1');
  await booted(page, 'play');
  // From a city being played, the empty list offers to save that one.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-load').click();
  await expect(page.getByTestId('load-screen')).toContainText('Nothing saved yet');
  await page.getByTestId('load-save').click();
  await expect(page.getByTestId('save-screen')).toBeVisible();
  await page.getByTestId('shell-back').click();
  await page.getByTestId('shell-back').click();
  await page.getByTestId('pause-resume').click();
  const save = async (name: string) => {
    await page.getByTestId('menu-button').click();
    await page.getByTestId('pause-save').click();
    await page.getByTestId('save-name').fill(name);
    await page.getByTestId('save-new').click();
    await expect(
      page
        .getByTestId('toast')
        .filter({ hasText: `Saved “${name}”` })
        .last(),
    ).toBeVisible();
    await page.getByTestId('pause-resume').click();
  };
  await save('First go');
  await save('Second go');

  // Overwriting asks; the way back has the keyboard, and gives the button back.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-save').click();
  const first = page.locator('.slot', { hasText: 'First go' });
  await first.getByRole('button', { name: 'Overwrite' }).click();
  await expect(first).toContainText('Replace it?');
  await expect(first.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(first).not.toContainText('Replace it?');
  await expect(first.getByRole('button', { name: 'Overwrite First go' })).toBeFocused();
  // Escape takes the question back too, and only the next one leaves the screen.
  await page.keyboard.press('Enter');
  await expect(first).toContainText('Replace it?');
  await page.keyboard.press('Escape');
  await expect(first).not.toContainText('Replace it?');
  await expect(page.getByTestId('save-screen')).toBeVisible();
  await expect(first.getByRole('button', { name: 'Overwrite First go' })).toBeFocused();
  await first.getByRole('button', { name: 'Overwrite' }).click();
  await first.getByRole('button', { name: 'Overwrite' }).click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved “First go”' }).last()).toBeVisible();

  // Newest first, each with its town's picture, its residents and when it was saved.
  await page.getByTestId('pause-load').click();
  await expect(page.getByTestId('load-screen')).toContainText('save it first to keep it');
  const cards = page.getByTestId('slot-list').locator('.slot');
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText('First go');
  await expect(cards.first()).toContainText('Cardington');
  await expect(cards.first()).toContainText('0 residents');
  await expect(cards.first()).toContainText('Saved just now');
  for (const card of await cards.all())
    expect(
      await card.locator('.savecard-pic img').evaluate((el: HTMLImageElement) => el.naturalWidth),
    ).toBeGreaterThan(0);

  // Its picture doesn't open another city over the one being played.
  await expect(cards.first().locator('.savecard-pic')).not.toHaveClass(/press/);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    cards.first().getByRole('button', { name: 'Export' }).click(),
  ]);
  const file = test.info().outputPath('Cardington.citybloom');
  await download.saveAs(file);

  // Deleting asks too: "Cancel" keeps it, "Delete" doesn't.
  await cards.nth(1).getByRole('button', { name: 'Delete' }).click();
  await expect(cards.nth(1)).toContainText('Delete it for good?');
  await cards.nth(1).getByRole('button', { name: 'Cancel' }).click();
  await expect(cards).toHaveCount(2);
  await cards.nth(1).getByRole('button', { name: 'Delete' }).click();
  await cards.nth(1).getByRole('button', { name: 'Delete' }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('First go');
  // The keyboard goes to the card beside the one that went.
  await expect(cards.first().getByRole('button', { name: 'Delete First go' })).toBeFocused();

  // A file that isn't a city says so, in plain words.
  await page
    .getByTestId('import-file')
    .setInputFiles({ name: 'notes.citybloom', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  const bad = page.getByTestId('toast').filter({ hasText: 'isn’t a Citybloom city' });
  await expect(bad).toBeVisible();
  await expect(bad).not.toContainText('JSON');

  // A city's file dropped on the page opens as a save of its own.
  await Promise.all([
    page.waitForURL(/\?load=/),
    dropFile(page, 'Cardington.citybloom', file, 'Let go to open it'),
  ]);
  await booted(page, 'play');
  expect((await page.evaluate(() => window.__game!.getState())).cityName).toBe('Cardington');
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-load').click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByTestId('slot-list')).toContainText('Cardington (imported)');
  errs.check();
});

test('The map editor’s start: the land as a model, and your own maps as cards with their pictures', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await settings(page);
  await page.goto('./');
  await booted(page, 'menu');
  await clickMain(page, 'main-editor');
  await expect(page.getByTestId('maps-empty')).toContainText('No maps of your own yet');
  // A code makes the land; a flat meadow has none, and is all easy to build on.
  await expect(page.getByTestId('maps-seed')).toBeVisible();
  await expect(page.getByTestId('map-facts')).toContainText('woods');
  await page.getByTestId('maps-base-flat').click();
  await expect(page.getByTestId('maps-base-flat')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('maps-base-river')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('maps-seed')).toHaveCount(0);
  await expect(page.getByTestId('map-facts')).toContainText('100% easy to build on');
  await page.getByTestId('maps-name').fill('Tabletop');
  await page.getByTestId('maps-new').click();
  await booted(page, 'editor');
  await expect(page.getByTestId('editor-name')).toHaveValue('Tabletop');

  // Back at the start, the map has a card with a picture of its land.
  await page.goto('./');
  await booted(page, 'menu');
  await clickMain(page, 'main-editor');
  const cards = page.getByTestId('maps-list').locator('.slot');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Tabletop');
  await expect(cards.first().locator('.savecard-pic img')).toBeVisible({ timeout: 60_000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    cards.first().getByRole('button', { name: 'Export' }).click(),
  ]);
  const file = test.info().outputPath('Tabletop.citymap');
  await download.saveAs(file);

  // Dropped back in, there are two; deleting one asks first.
  await dropFile(page, 'Tabletop.citymap', file, 'Let go to open it');
  await expect(cards).toHaveCount(2);
  await cards.first().getByRole('button', { name: 'Delete' }).click();
  await expect(cards.first()).toContainText('Cities on it keep their own copy');
  await expect(cards.first().getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cards).toHaveCount(2);
  await cards.first().getByRole('button', { name: 'Delete' }).click();
  // Its picture opens nothing from under the question.
  await cards.first().locator('.savecard-pic').click();
  await expect(cards.first()).toContainText('Cities on it keep their own copy');
  await cards.first().getByRole('button', { name: 'Delete' }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first().getByRole('button', { name: 'Delete Tabletop' })).toBeFocused();

  // In a narrow window your own maps come before the land for a new one.
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect
    .poll(async () => {
      const mine = await cards.first().boundingBox();
      const land = await page.getByTestId('maps-preview').boundingBox();
      return mine!.y + mine!.height < land!.y;
    })
    .toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });

  // And the one left opens in the editor.
  await cards.first().getByRole('button', { name: 'Edit' }).click();
  await booted(page, 'editor');
  await expect(page.getByTestId('editor-name')).toHaveValue('Tabletop');
  errs.check();
});

test('The load screen on tablets, in narrow windows and with larger text: nothing is cut off', async ({
  page,
}) => {
  test.setTimeout(420_000);
  for (const uiScale of [1, 1.4]) {
    await settings(page, { uiScale });
    await page.goto('./');
    await booted(page, 'menu');
    await listOf(page, SAVES);
    await clickMain(page, 'main-load');
    await expect(page.getByTestId('slot-list').locator('.slot')).toHaveCount(SAVES.length);
    for (const width of [620, 768, 834, 1024, 1180, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => cutOff(page), { message: `${width} px at ${uiScale * 100} %` }).toEqual([]);
    }
  }
});

test.describe('on a phone', () => {
  test.use(phone('iPhone 13', 'portrait'));

  test('The load screen on a phone with larger text: every button in its card, a first city in reach', async ({
    page,
  }) => {
    test.setTimeout(420_000);
    for (const uiScale of [1, 1.4]) {
      await settings(page, { uiScale });
      await page.goto('./');
      await booted(page, 'menu');
      await listOf(page, []);
      await clickMain(page, 'main-load', { tap: true });
      const start = page.getByTestId('load-first');
      for (const [width, height] of [
        [390, 664],
        [664, 390],
      ] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => cutOff(page), { message: `empty, ${width} px at ${uiScale}` }).toEqual([]);
        await start.scrollIntoViewIfNeeded();
        await expect(start).toBeInViewport({ ratio: 1 });
      }
      await page.goto('./');
      await booted(page, 'menu');
      await listOf(page, SAVES);
      await clickMain(page, 'main-load', { tap: true });
      await expect(page.getByTestId('slot-list').locator('.slot')).toHaveCount(SAVES.length);
      for (const [width, height] of [
        [390, 664],
        [320, 568],
        [664, 390],
      ] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => cutOff(page), { message: `${width} px at ${uiScale * 100} %` }).toEqual([]);
      }
    }
  });
});
