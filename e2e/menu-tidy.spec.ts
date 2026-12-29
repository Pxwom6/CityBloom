import { devices, expect, test, type Page } from '@playwright/test';
import { weekStart } from '../relay/week';
import { challengeFor } from '../src/data/challenges';
import {
  auditButtons,
  clickMain,
  keepNotices,
  mainButton,
  openGame,
  skipGraphicsCheck,
  watchErrors,
} from './helpers';

/**
 * The tidied main menu (Menu tidy): Continue, Play, Multiplayer, Create and Settings; each sub-menu in
 * place of the main buttons with Back, Esc and the back gesture; the week's card; the quiet row; joining
 * with a code; the tutorial for a new player; My buildings' small town; phones and the 140 % size. And,
 * since the menu refresh, the loading screen, Continue's picture, and that nothing is cut off or covered.
 */

// (In Safari's engine, what the page asks for by way of its service worker never comes to a test's stand-in.)
test.use({ serviceWorkers: 'block' });

async function booted(page: Page, mode: 'menu' | 'play') {
  await page.waitForFunction(
    (m) => window.__game?.ready === true && window.__game.getShell().mode === m,
    mode,
    { timeout: 120_000 },
  );
  await page.evaluate(() => window.__game!.waitFrames(2));
}

const shell = (page: Page) => page.evaluate(() => window.__game!.getShell());
const menu = (page: Page) => page.getByTestId('main-menu');

async function quietMenu(page: Page, settings: Record<string, unknown> = {}) {
  await skipGraphicsCheck(page);
  await page.addInitScript((s) => {
    const key = 'citybloom.settings';
    const was = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...was, reportsNotice: true, ...s }));
  }, settings);
  await page.goto('./');
  await booted(page, 'menu');
}

/** Buttons, fields and the week's card on show in the menu, with their sizes. */
async function stops(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="main-menu"] :is(button, input)')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.testid ?? el.textContent?.trim() ?? '', w: r.width, h: r.height };
      }),
  );
}

/** The menu's buttons, fields, name and notes that aren't whole in the window as it opens (no scrolling). */
async function cutOff(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="main-menu"] :is(button, input, h1 svg, [data-testid="reports-notice"], [data-testid="shell-foot"])',
      ),
    ]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top < 0 || r.left < 0 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5;
      })
      .map((el) => el.dataset.testid ?? el.tagName),
  );
}

/**
 * What the newest notice (`note`) lies over among `under`, by more than a pixel (of a heading, its words);
 * says so if there's no notice.
 */
async function covered(page: Page, note: string, under: string): Promise<string[]> {
  return page.evaluate(
    ([a, b]) => {
      const el = [...document.querySelectorAll(a!)].at(-1);
      if (!el) return ['(no notice to see)'];
      const n = el.getBoundingClientRect();
      return [...document.querySelectorAll<HTMLElement>(b!)]
        .filter((x) => !el.contains(x))
        .filter((x) => {
          const words = document.createRange();
          words.selectNodeContents(x);
          const r = (x.tagName === 'H2' ? words : x).getBoundingClientRect();
          const w = Math.min(n.right, r.right) - Math.max(n.left, r.left);
          const h = Math.min(n.bottom, r.bottom) - Math.max(n.top, r.top);
          return w > 1 && h > 1;
        })
        .map((x) => x.dataset.testid ?? x.tagName);
    },
    [note, under],
  );
}

/** The coming two years' longest challenge name, and a time in its week: what the poster must have room for. */
function longestWeek(): { name: string; at: number } {
  const from = Math.floor((Date.now() - weekStart(0)) / (7 * 86_400_000));
  const weeks = Array.from({ length: 104 }, (_, i) => from + i);
  const week = weeks.reduce((a, b) => (challengeFor(b).name.length > challengeFor(a).name.length ? b : a));
  return { name: challengeFor(week).name, at: weekStart(week) + 2 * 86_400_000 };
}

/** The contrast of some words with what is behind them (each see-through layer laid over the next). */
async function contrast(page: Page, testid: string): Promise<number> {
  return page.getByTestId(testid).evaluate((el) => {
    const rgba = (c: string) => {
      const n = (c.match(/[\d.]+/g) ?? []).map(Number);
      return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 1];
    };
    const layers: number[][] = [];
    for (let e: Element | null = el; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c[3]) layers.push(c);
      if (c[3] === 1) break;
    }
    const behind = layers.reduceRight(
      (under, c) => under.map((v, i) => v * (1 - c[3]!) + c[i]! * c[3]!),
      [255, 255, 255],
    );
    const light = (c: number[]) =>
      [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => {
        const v = c[i]! / 255;
        return sum + k * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      }, 0);
    const [a, b] = [light(rgba(getComputedStyle(el).color)), light(behind)].sort((x, y) => y - x);
    return (a! + 0.05) / (b! + 0.05);
  });
}

/** The game's name and everything to press on the main menu. */
const MENU_PRESSES = '[data-testid="main-menu"] :is(button, input, h1 svg)';

/**
 * A first visit with everything it says at once: what crash reports send, then (an invite that can't be
 * one) a notice. All of it is in the window, and neither note is over anything to press or the name.
 */
async function firstVisitFits(page: Page, name: string) {
  await keepNotices(page);
  await quietMenu(page, { reportsNotice: false });
  await expect(page.getByTestId('reports-notice')).toBeVisible();
  await expect(page.getByTestId('main-tutorial')).toBeVisible();
  expect(await cutOff(page), 'cut off on a first visit').toEqual([]);
  expect(await covered(page, '[data-testid="reports-notice"]', MENU_PRESSES)).toEqual([]);
  await expect(page.getByTestId('shell-foot')).toContainText('Version');
  await page.screenshot({ path: `test-results/menu-first-${name}.png` });
  await page.goto('./?join=ABC');
  await booted(page, 'menu');
  await expect(page.getByTestId('toast')).toBeVisible();
  // (On a phone the name makes room for it, over a fifth of a second.)
  await expect.poll(() => covered(page, '[data-testid="toast"]', MENU_PRESSES)).toEqual([]);
  await page.screenshot({ path: `test-results/menu-notice-${name}.png` });
  // Nor over the name of a screen opened under it, or the buttons at its foot.
  await page.getByTestId('main-report').click();
  await expect(page.locator('.shell.menu > .mscreen')).toBeVisible();
  const ends = ':is(.mscreen-head :is(h2, button), .mscreen-foot button)';
  await expect
    .poll(() => covered(page, '[data-testid="toast"]', `.shell.menu > .mscreen ${ends}`))
    .toEqual([]);
}

test('the loading screen: the name, a town going up as the game gets ready, a tip, then nothing left running', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errs = watchErrors(page);
  await skipGraphicsCheck(page);
  // The game's own code comes when this test says, as on a slow phone.
  let send = () => {};
  const held = new Promise<void>((done) => (send = done));
  await page.route('**/assets/main-*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('./', { waitUntil: 'commit' });
  const boot = page.locator('#boot');
  await expect(boot.getByRole('img', { name: 'Citybloom' })).toBeVisible();
  await expect(page.locator('#boot-status')).toHaveText('Growing the landscape…');
  // What the first visit downloads, as a number.
  await expect(page.locator('.boot-size')).toHaveText(/downloads about \d[\d.]* [KM]B the first time/);
  await expect(page.locator('.bt-tips p.on')).toHaveCount(1);
  for (const part of ['.bt-logo', '.bt-road', '#boot-status', '.bt-tips'])
    await expect(page.locator(part)).toBeInViewport({ ratio: 1 });
  // The first houses go up before a line of the game has run.
  await expect(boot).toHaveAttribute('data-step', '0');
  await expect.poll(() => page.locator('.bt-row i.up').count()).toBeGreaterThan(1);

  // From here on it goes by what has really arrived, step by step and never back.
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __steps: string[] }).__steps = seen;
    const el = document.getElementById('boot')!;
    new MutationObserver(() => {
      if (seen.at(-1) !== el.dataset.step) seen.push(el.dataset.step!);
    }).observe(el, { attributes: true, attributeFilter: ['data-step'] });
  });
  send();
  await booted(page, 'menu');
  const steps = (await page.evaluate(() => (window as unknown as { __steps: string[] }).__steps)).map(Number);
  expect(steps.at(-1)).toBe(4);
  expect(steps.length).toBeGreaterThan(2);
  expect(steps).toEqual([...steps].sort());
  await expect(page.locator('#boot-status')).toHaveText('Building the scene…');
  await expect(boot).toBeHidden();
  // Nothing of it goes on moving behind the game.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.getElementById('boot')!;
        return document
          .getAnimations()
          .filter((a) => a.playState === 'running' && el.contains((a.effect as KeyframeEffect).target))
          .length;
      }),
    )
    .toBe(0);
  errs.check();
});

test('the loading screen says so when the game can’t start, with a button to try again', async ({ page }) => {
  test.setTimeout(180_000);
  await skipGraphicsCheck(page);
  // A browser that can't draw 3D, until the page is loaded again.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('drawn')) return;
    sessionStorage.setItem('drawn', '1');
    const get = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      return String(a[0]).startsWith('webgl') ? null : get.apply(this, a);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto('./');
  await expect(page.locator('#boot-status')).toContainText('can’t draw 3D', { timeout: 120_000 });
  await expect(page.locator('.bt-tips')).toBeHidden();
  const again = page.getByRole('button', { name: 'Try again' });
  await expect(again).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: 'test-results/menu-cannot-start.png' });
  await again.click();
  await booted(page, 'menu');
  await expect(page.locator('#boot')).toBeHidden();
});

test('a first visit fits a laptop’s window; a notice covers nothing on the menu, nor a screen’s buttons', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await firstVisitFits(page, 'laptop');
  // Over a screen: New city, whose card fills the window, when a file that isn't a map is opened.
  await page.goto('./');
  await booted(page, 'menu');
  await clickMain(page, 'main-new');
  await page
    .getByTestId('newmap-input')
    .setInputFiles({ name: 'odd.citymap', mimeType: 'application/octet-stream', buffer: Buffer.from('odd') });
  await expect(page.getByTestId('toast')).toHaveText('That file is not a Citybloom map');
  await expect
    .poll(() =>
      covered(page, '[data-testid="toast"]', '[data-testid="new-game"] :is(button, input, h2, canvas)'),
    )
    .toEqual([]);
  await page.screenshot({ path: 'test-results/menu-notice-new-city.png' });
});

test('Continue shows the city it opens: its own picture, name, residents and date', async ({ page }) => {
  test.setTimeout(240_000);
  await openGame(page, '&seed=menupic&preset=river&name=Picton');
  await page.evaluate(async () => {
    const g = window.__game!;
    const pause = () => new Promise((done) => setTimeout(done, 100));
    while ((await g.getTimelapse()).captures < 1) {
      g.captureTimelapse();
      await pause();
    }
    while ((await g.getTimelapse()).busy) await pause();
    await g.autosaveNow();
  });
  await quietMenu(page);
  const card = page.getByTestId('main-continue');
  // (A screen reader hears its words apart.)
  await expect(card).toHaveAccessibleName(/^Continue Autosave, .+ Picton \d/);
  await expect(card).toContainText(/\d+ residents · Mar, Year 1/);
  await expect.poll(() => card.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(960);
  expect(await cutOff(page)).toEqual([]);
  expect(await auditButtons(page, 'main menu with a city')).toEqual([]);
  await page.screenshot({ path: 'test-results/menu-continue.png' });
  await card.click();
  await booted(page, 'play');
  expect(await page.evaluate(async () => (await window.__game!.getState()).cityName)).toBe('Picton');
});

test('the main menu: a short top level, sub-menus in place, keys and the back gesture', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await quietMenu(page);

  // A new player: Play first and primary with the tutorial under it, then Multiplayer, Create, Settings.
  await expect(page.getByTestId('main-continue')).toHaveCount(0);
  await expect(page.getByTestId('main-play')).toHaveClass(/primary/);
  await expect(page.getByTestId('main-tutorial')).toContainText('Start with the tutorial');
  for (const id of ['main-multiplayer', 'main-create', 'main-settings', 'main-challenge'])
    await expect(page.getByTestId(id)).toBeVisible();
  // The rest have moved into the sub-menus, or to the quiet row by the version.
  for (const id of ['main-new', 'main-load', 'main-friends', 'main-match', 'main-editor', 'main-learn'])
    await expect(page.getByTestId(id)).toHaveCount(0);
  await expect(page.getByTestId('main-challenge-line')).toContainText(/This week|Weekly challenge/);
  const foot = page.getByTestId('shell-foot');
  await expect(foot.getByTestId('main-submit')).toBeVisible();
  await expect(foot.getByTestId('main-report')).toBeVisible();
  await expect(foot).toContainText('Version');
  expect(await auditButtons(page, 'main menu')).toEqual([]);

  // Each sub-menu opens in place (no new screen) with Back, and Back returns to the main buttons.
  for (const [sub, ids] of [
    ['play', ['main-new', 'main-load', 'main-scenarios', 'main-learn']],
    ['multiplayer', ['main-join-code', 'main-friends', 'main-match']],
    ['create', ['main-builder', 'main-buildings', 'main-editor']],
  ] as const) {
    await page.getByTestId(`main-${sub}`).click();
    await expect(menu(page)).toHaveAttribute('data-sub', sub);
    expect(await shell(page)).toMatchObject({ screens: ['main'], menu: sub });
    for (const id of ids) await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.getByTestId('main-challenge')).toHaveCount(0);
    expect(await auditButtons(page, `${sub} menu`)).toEqual([]);
    await page.screenshot({ path: `test-results/menu-tidy-${sub}.png` });
    await page.getByTestId('main-back').click();
    await expect(menu(page)).toHaveAttribute('data-sub', '');
    // The button that opened it has the focus back.
    await expect(page.getByTestId(`main-${sub}`)).toBeFocused();
  }

  // Esc backs out of a sub-menu; so does the browser's Back (a phone's back gesture).
  await page.getByTestId('main-create').click();
  await expect(menu(page)).toHaveAttribute('data-sub', 'create');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveAttribute('data-sub', '');
  expect((await shell(page)).screens).toEqual(['main']);
  await page.getByTestId('main-play').click();
  await expect(menu(page)).toHaveAttribute('data-sub', 'play');
  await page.goBack();
  await expect(menu(page)).toHaveAttribute('data-sub', '');
  expect((await shell(page)).mode).toBe('menu');

  // By keyboard: the arrows step through the buttons, Enter opens; into a sub-menu its first button
  // has the focus.
  await page.locator('body').click({ position: { x: 1200, y: 40 } });
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('main-play')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('main-tutorial')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('main-multiplayer')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toHaveAttribute('data-sub', 'multiplayer');
  await expect(page.getByTestId('main-friends')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('main-match')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('main-join-kind-match')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveAttribute('data-sub', '');
  await expect(page.getByTestId('main-multiplayer')).toBeFocused();

  // A screen opened from a sub-menu comes back to it, by its own Back and by the back gesture.
  await clickMain(page, 'main-load');
  expect(await shell(page)).toMatchObject({ screens: ['main', 'load'], menu: 'play' });
  await page.getByTestId('shell-back').click();
  await expect(menu(page)).toHaveAttribute('data-sub', 'play');
  await page.getByTestId('main-scenarios').click();
  await expect(page.getByTestId('scenario-screen')).toBeVisible();
  await page.goBack();
  await expect(menu(page)).toHaveAttribute('data-sub', 'play');
  expect((await shell(page)).screens).toEqual(['main']);
  // The back gesture again: out of the sub-menu.
  await page.goBack();
  await expect(menu(page)).toHaveAttribute('data-sub', '');

  // The map editor keeps its note; the helpers find buttons on either level.
  await expect(await mainButton(page, 'main-editor')).toContainText('Make and share your own maps');
  await expect(await mainButton(page, 'main-settings')).toBeVisible();
  errs.check();
});

test('the week’s card asks the board again when it didn’t answer', async ({ page }) => {
  test.setTimeout(180_000);
  let asked = 0;
  await page.route('**/challenge/current', async (route) => {
    asked++;
    if (asked === 1) return route.abort('timedout');
    const real = (await (await route.fetch()).json()) as Record<string, unknown>;
    return route.fulfill({ json: { ...real, top: { name: 'Ada', score: 12_345 } } });
  });
  await quietMenu(page);
  // Meanwhile the week's own challenge is on the card, without a top score.
  const line = page.getByTestId('main-challenge-line');
  await expect(line).toContainText('This week');
  await expect(line).toContainText('top score 12,345', { timeout: 60_000 });
  expect(asked).toBe(2);
});

test('join with a code: a city or a match at once, a region by way of Play with friends', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await quietMenu(page);
  await clickMain(page, 'main-join-code');
  const code = page.getByTestId('main-join-code');
  const join = page.getByTestId('main-join');
  await expect(join).toBeDisabled();
  // A code that can't be one says so, in the room's words.
  await code.fill('ABC');
  await join.click();
  await expect(page.getByTestId('main-join-problem')).toContainText('six letters and numbers');
  expect(await contrast(page, 'main-join-problem')).toBeGreaterThanOrEqual(4.5);
  // A peer-to-peer code without its key.
  await code.fill('A7KQ2M');
  await page.getByTestId('main-join-kind-match').click();
  await expect(page.getByTestId('main-join-problem')).toHaveCount(0);
  await code.press('Enter');
  await expect(page.getByTestId('main-join-problem')).toContainText('a match on someone’s computer');
  // A region: Play with friends opens with the code filled in, to choose the city to bring.
  await code.fill('4rt9kw');
  await page.getByTestId('main-join-kind-region').click();
  await expect(page.getByTestId('main-join-hint')).toContainText('region');
  await join.click();
  await expect(page.getByTestId('friends-screen')).toBeVisible();
  await expect(page.getByTestId('friends-region-code')).toHaveValue('4RT9KW');
  await page.getByTestId('shell-back').click();
  await expect(menu(page)).toHaveAttribute('data-sub', 'multiplayer');
  // A shared city: straight into the room (the name is asked on the way in, as an invite link does).
  await page.getByTestId('main-join-kind-city').click();
  await code.fill('7KQ2MX');
  await Promise.all([page.waitForURL(/\?join=7KQ2MX(&v=|$)/), join.click()]);
  await expect(page.getByTestId('join-name')).toBeVisible({ timeout: 60_000 });
});

test('a new player starts the tutorial from under Play; Create opens My buildings in a small town', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await quietMenu(page);
  await page.getByTestId('main-tutorial').click();
  await booted(page, 'play');
  await expect
    .poll(async () => (await page.evaluate(() => window.__game!.getTutorial())).step)
    .not.toBeNull();
  await expect(page.getByTestId('tutorial').first()).toBeVisible();

  // Back to the menu (the city is saved on the way), then Create → My buildings: a small town to try
  // them in, never saved. It opens on the builder and the shelf; a 3D file is one tap further.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-quit').click();
  await booted(page, 'menu');
  await expect(page.getByTestId('main-continue')).toBeVisible();
  await expect(page.getByTestId('main-play')).not.toHaveClass(/primary/);
  await expect(page.getByTestId('main-tutorial')).toHaveCount(0);
  await clickMain(page, 'main-buildings');
  await booted(page, 'play');
  await expect(page.getByTestId('buildings-panel')).toBeVisible();
  await expect(page.getByTestId('buildings-build')).toBeVisible();
  await page.getByTestId('buildings-tab-workshop').click();
  await expect(page.getByTestId('workshop')).toBeVisible();
  expect((await shell(page)).slot).toBeNull();
  expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(false);
  expect(page.url()).not.toContain('workshop');
  await page.screenshot({ path: 'test-results/menu-tidy-workshop-town.png' });
  errs.check();
});

test('the menu at the 140 % interface size: every button can be reached', async ({ page }) => {
  test.setTimeout(240_000);
  await quietMenu(page, { uiScale: 1.4 });
  for (const sub of ['', 'play', 'multiplayer', 'create']) {
    if (sub) await page.getByTestId(`main-${sub}`).click();
    await expect(menu(page)).toHaveAttribute('data-sub', sub);
    for (const s of await stops(page)) {
      const el = page.getByTestId(s.id).first();
      if (!(await el.count())) continue;
      await el.scrollIntoViewIfNeeded();
      await expect(el, `${s.id} in ${sub || 'the main level'}`).toBeInViewport();
    }
    if (sub) await page.getByTestId('main-back').click();
  }
});

test('a notice covers nothing at the 140 % interface size either, on a laptop or a tablet', async ({
  page,
}) => {
  test.setTimeout(300_000);
  await keepNotices(page);
  await quietMenu(page, { uiScale: 1.4 });
  for (const [width, height] of [
    [1280, 800],
    [768, 1024],
  ] as const) {
    await page.setViewportSize({ width, height });
    // What crash reports send as well, as on the first visit after an update.
    await page.addInitScript(() => {
      const key = 'citybloom.settings';
      const was = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...was, reportsNotice: false }));
    });
    await page.goto('./?join=ABC');
    await booted(page, 'menu');
    await expect(page.getByTestId('toast')).toBeVisible();
    await expect(page.getByTestId('reports-notice')).toBeVisible();
    await expect
      .poll(() => covered(page, '[data-testid="toast"]', `${MENU_PRESSES}, [data-testid="reports-notice"]`))
      .toEqual([]);
    expect(await covered(page, '[data-testid="reports-notice"]', MENU_PRESSES)).toEqual([]);
    await page.screenshot({ path: `test-results/menu-notice-140-${width}.png` });
  }
  // Over New city on the tablet: clear of its name, its Back and the button that builds.
  await page.goto('./');
  await booted(page, 'menu');
  await clickMain(page, 'main-new');
  await page
    .getByTestId('newmap-input')
    .setInputFiles({ name: 'odd.citymap', mimeType: 'application/octet-stream', buffer: Buffer.from('odd') });
  await expect(page.getByTestId('toast')).toBeVisible();
  const head = ':is(h2, .mscreen-title p, .mscreen-back, .mscreen-foot button)';
  expect(await covered(page, '[data-testid="toast"]', `[data-testid="new-game"] ${head}`)).toEqual([]);
});

test('a notice in a city covers nothing on the pause menu or on Settings opened from it', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await keepNotices(page);
  for (const [width, height] of [
    [1280, 800],
    [1100, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('./?paused=1&seed=notices');
    await booted(page, 'play');
    await page.getByTestId('menu-button').click();
    await page.getByTestId('menu-save').click();
    await expect(page.getByTestId('toast').first()).toBeVisible();
    await expect.poll(() => covered(page, '[data-testid="toast"]', '.mpause button')).toEqual([]);
    await page.getByTestId('pause-settings').click();
    await expect
      .poll(() =>
        covered(page, '[data-testid="toast"]', '.mscreen :is(h2, .mscreen-back, .mscreen-foot button)'),
      )
      .toEqual([]);
    await page.screenshot({ path: `test-results/menu-notice-city-${width}.png` });
  }
});

for (const [name, orient] of [
  ['iPhone 13', 'portrait'],
  ['iPhone 13', 'landscape'],
  ['Pixel 7', 'portrait'],
  ['Pixel 7', 'landscape'],
] as const) {
  test.describe(`${name} ${orient}`, () => {
    const { defaultBrowserType: _browser, viewport, ...rest } = devices[name]!;
    test.use({
      ...rest,
      viewport: orient === 'landscape' ? { width: viewport.height, height: viewport.width } : viewport,
    });

    test(`a first visit fits the screen, and a notice covers nothing (${name}, ${orient})`, async ({
      page,
    }) => {
      test.setTimeout(240_000);
      await firstVisitFits(page, `${name.split(' ')[0]!.toLowerCase()}-${orient}`);
    });

    test(`never wider than the screen: the longest challenge name, and the 140 % size (${name}, ${orient})`, async ({
      page,
    }) => {
      test.setTimeout(240_000);
      const { name: challenge, at } = longestWeek();
      expect(challenge.length).toBeGreaterThan(30);
      // The board's clock is today's, so the week is the page's own.
      await page.route('**/challenge/**', (route) => route.abort());
      await page.clock.setFixedTime(at);
      for (const uiScale of [1, 1.4]) {
        await quietMenu(page, { uiScale });
        const line = page.getByTestId('main-challenge-line');
        await expect(line).toContainText(challenge);
        const look = await page.evaluate(() => {
          const shell = document.querySelector('.shell.menu')!;
          // Words of a button that run past its sides or are cut short.
          const out = [
            ...document.querySelectorAll<HTMLElement>(
              '[data-testid="main-menu"] :is(.mm-place, .mm-week, .mm-dock button) :is(strong, small, span)',
            ),
          ].filter((el) => {
            const box = el.closest('button')!.getBoundingClientRect();
            const words = document.createRange();
            words.selectNodeContents(el);
            const r = words.getBoundingClientRect();
            return (
              r.left < box.left - 0.5 || r.right > box.right + 0.5 || el.scrollWidth > el.clientWidth + 1
            );
          });
          return { wider: shell.scrollWidth - shell.clientWidth, cut: out.map((el) => el.textContent) };
        });
        expect(look, `at ${uiScale * 100} %`).toEqual({ wider: 0, cut: [] });
        await page.screenshot({
          path: `test-results/menu-long-${name.split(' ')[0]!.toLowerCase()}-${orient}-${uiScale * 100}.png`,
        });
      }
    });

    test(`the menu by touch, every press at least 44 px (${name}, ${orient})`, async ({ page }) => {
      // (Some thirty taps and pictures at a phone's three pixels to one: long, drawn in software.)
      test.setTimeout(480_000);
      const errs = watchErrors(page);
      await quietMenu(page);
      for (const sub of ['', 'play', 'multiplayer', 'create']) {
        if (sub) await page.getByTestId(`main-${sub}`).tap();
        await expect(menu(page)).toHaveAttribute('data-sub', sub);
        const small = (await stops(page)).filter((s) => s.h < 44 || s.w < 44);
        expect(small, `presses under 44 px in ${sub || 'the main level'}`).toEqual([]);
        for (const s of await stops(page)) {
          const el = page.getByTestId(s.id).first();
          if (!(await el.count())) continue;
          await el.scrollIntoViewIfNeeded();
          await expect(el).toBeInViewport();
        }
        const tag = `${name.split(' ')[0]!.toLowerCase()}-${orient}`;
        await page.screenshot({ path: `test-results/menu-tidy-${tag}-${sub || 'top'}.png` });
        if (sub) {
          await page.getByTestId('main-back').tap();
          await expect(menu(page)).toHaveAttribute('data-sub', '');
        }
      }
      // A phone keeps the map editor's note.
      await expect(await mainButton(page, 'main-editor', { tap: true })).toContainText(
        'Needs a tablet or a computer',
      );
      errs.check();
    });
  });
}
