import { expect, test, type Page } from '@playwright/test';
import { auditButtons, auditText, shot, skipGraphicsCheck, watchErrors, clickMain } from './helpers';
import { phone } from './phone';

const shell = (page: Page) => page.evaluate(() => window.__game!.getShell());

async function booted(page: Page, mode: 'menu' | 'play') {
  await page.waitForFunction(
    (m) => window.__game?.ready === true && window.__game.getShell().mode === m,
    mode,
    { timeout: 90_000 },
  );
  await page.evaluate(() => window.__game!.waitFrames(2));
}

type Counters = { __persistAsked: number; __prompts: number };

/**
 * Count the game's requests to keep its storage and say yes, as a browser does for an installed app
 * (Chromium here would answer by its own rules). Runs before the page's own scripts.
 */
async function stubStorage(page: Page, standalone = false): Promise<void> {
  await page.addInitScript((standalone) => {
    const w = window as unknown as Counters;
    w.__persistAsked = 0;
    let kept = false;
    // (On its prototype: WebKit hands out another object each time it is asked for one.)
    const s = StorageManager.prototype;
    s.persisted = () => Promise.resolve(kept);
    s.persist = () => {
      w.__persistAsked++;
      kept = true;
      return Promise.resolve(true);
    };
    // The installed app's own window.
    if (standalone) {
      const match = window.matchMedia.bind(window);
      window.matchMedia = (q: string) =>
        q === '(display-mode: standalone)' ? ({ ...match(q), matches: true } as MediaQueryList) : match(q);
    }
  }, standalone);
}

const asked = (page: Page) => page.evaluate(() => (window as unknown as Counters).__persistAsked);

/** Chrome's offer to install (beforeinstallprompt), answered with `outcome`; true if the page took it. */
function offerInstall(page: Page, outcome: 'accepted' | 'dismissed'): Promise<boolean> {
  return page.evaluate((outcome) => {
    const w = window as unknown as Counters;
    w.__prompts = 0;
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: () => {
        w.__prompts++;
        return Promise.resolve();
      },
      userChoice: Promise.resolve({ outcome }),
    });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  }, outcome);
}

test('Install: Chrome and Edge install from the main menu; opening a city asks the browser to keep the saves', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'Safari makes no offer: it shows the steps (below)');
  test.setTimeout(360_000);
  const errs = watchErrors(page);
  await skipGraphicsCheck(page);
  await stubStorage(page);
  await page.goto('./');
  await booted(page, 'menu');
  // A first visit's main menu doesn't ask yet (Firefox would put the question to the player).
  expect(await asked(page)).toBe(0);
  expect((await shell(page)).app).toMatchObject({ saves: 'unknown', installed: false });

  // The browser offers to install: the menu's button takes it, instead of the browser's own bar.
  const install = page.getByTestId('main-install');
  expect(await offerInstall(page, 'dismissed')).toBe(true);
  await expect(install).toBeVisible();
  // Install sits in the menu's quiet row (Menu tidy): what it does is its tooltip.
  await expect(install).toHaveAttribute('title', 'Its own icon and window, like any other app');
  expect((await shell(page)).app.install).toBe('prompt');
  expect(await auditButtons(page, 'main menu')).toEqual([]);
  // Turned down: an offer can be shown once, so the button goes until the next one.
  await install.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as Counters).__prompts)).toBe(1);
  await expect(install).toHaveCount(0);

  expect(await offerInstall(page, 'accepted')).toBe(true);
  await expect(install).toBeVisible();
  await shot(page, 'install-menu');
  await install.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as Counters).__prompts)).toBe(1);
  // Installed: the button goes, the toast says where the game is now, and the browser is asked to
  // keep the saves (it says yes to installed apps).
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(install).toHaveCount(0);
  await expect(page.getByTestId('toast').filter({ hasText: 'Citybloom is installed' })).toBeVisible();
  await expect.poll(() => asked(page)).toBe(1);
  expect((await shell(page)).app).toMatchObject({ installed: true, install: null, saves: 'kept' });

  // The load screen says where cities are kept and how to move one.
  await clickMain(page, 'main-load');
  await expect(page.getByTestId('saves-note')).toContainText('Cities are saved in this browser');
  await shot(page, 'install-load-note');
  await page.getByTestId('shell-back').click();

  // A new city (a page of its own) asks once it's open.
  await clickMain(page, 'main-new');
  await page.getByTestId('new-name').fill('Keepsake');
  await page.getByTestId('new-tutorial').uncheck();
  await page.getByTestId('new-start').click();
  await booted(page, 'play');
  await expect.poll(() => asked(page)).toBe(1);
  expect((await shell(page)).app.saves).toBe('kept');
  errs.check();
});

test.describe('Safari', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  });

  test('Install: Safari on a Mac shows the steps to add the game to the Dock', async ({ page }) => {
    test.setTimeout(360_000);
    const errs = watchErrors(page);
    await skipGraphicsCheck(page);
    await stubStorage(page);
    await page.goto('./');
    await booted(page, 'menu');
    const install = page.getByTestId('main-install');
    const note = page.getByTestId('install-note');
    // Safari can't open an install dialog from a page: the button shows how instead.
    await expect(install).toBeVisible();
    await expect(install).toHaveAttribute('aria-expanded', 'false');
    await install.click();
    await expect(install).toHaveAttribute('aria-expanded', 'true');
    await expect(note).toContainText('File → Add to Dock');
    // Safari's app keeps its own storage: say how to bring a city across.
    await expect(note).toContainText('Export one, then Import it in the app');
    expect(await auditButtons(page, 'main menu (Safari)')).toEqual([]);
    await shot(page, 'install-safari');
    await install.click();
    await expect(install).toHaveAttribute('aria-expanded', 'false');
    await expect(note).toHaveCount(0);
    expect(await asked(page)).toBe(0);
    errs.check();
  });

  test('Install: the game opened from the Dock shows no button and asks to keep the saves at once', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    await skipGraphicsCheck(page);
    await stubStorage(page, true);
    await page.goto('./');
    await booted(page, 'menu');
    await expect(page.getByTestId('main-menu')).toBeVisible();
    await expect(page.getByTestId('main-install')).toHaveCount(0);
    await expect.poll(() => asked(page)).toBe(1);
    expect((await shell(page)).app).toMatchObject({ installed: true, install: null, saves: 'kept' });
    // Safari keeps its own cities apart from its app's: with none here yet, the menu says so (once the word
    // about crash reports is read), and so does the screen they would be on.
    const apart = page.getByTestId('apart-notice');
    await expect(apart).toHaveCount(0);
    await page.getByTestId('reports-notice-ok').click();
    await expect(apart).toContainText('Made a city in Safari?');
    expect(await auditText(page, 'the word about Safari', '[data-testid="apart-notice"]')).toEqual([]);
    await clickMain(page, 'main-load');
    await expect(page.getByTestId('load-screen')).toContainText('Export one there, then Import it here');
    await page.getByTestId('shell-back').click();
    await page.getByTestId('main-back').click();
    await expect(apart).toBeVisible();
    await page.getByTestId('apart-notice-ok').click();
    await expect(apart).toHaveCount(0);
    errs.check();
  });
});

test.describe('on an iPhone', () => {
  // (Its whole screen, which the launch picture is for: the runner passes on only the browser's window.)
  test.use({ ...phone('iPhone 13', 'portrait'), contextOptions: { screen: { width: 390, height: 844 } } });

  test('Install: the page carries its Home Screen picture, and the launch picture of this very phone', async ({
    page,
  }) => {
    await page.goto('./');
    const found = await page.evaluate(async () => {
      const size = (src: string) =>
        new Promise<string>((ok) => {
          const img = new Image();
          img.onload = () => ok(`${img.naturalWidth}x${img.naturalHeight}`);
          img.onerror = () => ok('broken');
          img.src = src;
        });
      const icon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!;
      const launch = [...document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-startup-image"]')];
      return {
        // (In the page, so Safari's sheet needn't fetch it: until it had, the sheet offered a letter C.)
        inPage: icon.href.startsWith('data:image/png;base64,'),
        icon: await size(icon.href),
        launch: await Promise.all(launch.filter((l) => matchMedia(l.media).matches).map((l) => size(l.href))),
      };
    });
    expect(found).toEqual({ inPage: true, icon: '180x180', launch: ['1170x2532'] });
  });
});
