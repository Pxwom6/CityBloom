import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone } from './phone';
import { frames, settings } from './ui';

/**
 * The first time down in Step Inside the street listens at once, with the words for the two thumbs over it. (They were a
 * card once, and for a tenth of a second after it had gone a thumb put down was never heard, however long it was held.)
 */
const town = readFileSync('Saves/Ashton.citybloom');
const phone = ownersPhone('portrait');
test.use({ ...phone.use, serviceWorkers: 'block' });

test('a thumb or a key that is down the moment the first words are there is heard', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await insets(page, phone.insets);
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
  await frames(page, 4);
  // In the page itself, so that nothing comes between the words and the thumb.
  await page.evaluate(() => {
    const w = window as unknown as { heard?: { thumb: boolean; key: boolean } };
    const seen = new MutationObserver(() => {
      if (!document.querySelector('[data-testid="street-card"]')) return;
      seen.disconnect();
      const pad = document.querySelector('[data-testid="street-pad"]')!;
      const at = {
        clientX: innerWidth * 0.2,
        clientY: innerHeight * 0.7,
        pointerType: 'touch',
        pointerId: 901,
      };
      pad.dispatchEvent(new PointerEvent('pointerdown', { ...at, bubbles: true }));
      const thumb = document.querySelector('.street-stick')!.hasAttribute('data-on');
      pad.dispatchEvent(new PointerEvent('pointerup', { ...at, bubbles: true }));
      // (The street takes a key of its own away from the page.)
      const key = new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true, cancelable: true });
      window.dispatchEvent(key);
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      w.heard = { thumb, key: key.defaultPrevented };
    });
    seen.observe(document.body, { childList: true, subtree: true });
  });
  await page.evaluate(() => void window.__game!.street.goDown({ x: 257, z: 1401 }));
  const heard = await page.waitForFunction(() => (window as unknown as { heard?: object }).heard, null, {
    timeout: 60_000,
  });
  expect(await heard.jsonValue()).toEqual({ thumb: true, key: true });
  errs.check();
});
