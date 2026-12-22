import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { clickMain, watchErrors } from './helpers';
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
  await expect(page.getByTestId('map-facts')).toContainText('100 % easy to build on');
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
  await cards.first().getByRole('button', { name: 'Delete' }).click();
  await expect(cards).toHaveCount(1);

  // And the one left opens in the editor.
  await cards.first().getByRole('button', { name: 'Edit' }).click();
  await booted(page, 'editor');
  await expect(page.getByTestId('editor-name')).toHaveValue('Tabletop');
  errs.check();
});
