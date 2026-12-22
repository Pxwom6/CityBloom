import { devices, expect, test, type Page } from '@playwright/test';
import { auditButtons, clickMain, mainButton, openGame, skipGraphicsCheck, watchErrors } from './helpers';

/**
 * The tidied main menu (Menu tidy): Continue, Play, Multiplayer, Create and Settings; each sub-menu in
 * place of the main buttons with Back, Esc and the back gesture; the week's card; the quiet row; joining
 * with a code; the tutorial for a new player; My buildings' small town; phones and the 140 % size. And,
 * since the menu refresh, the loading screen, Continue's picture, and that nothing is cut off or covered.
 */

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

/** The game's name and everything to press on the main menu. */
const MENU_PRESSES = '[data-testid="main-menu"] :is(button, input, h1 svg)';

/**
 * A first visit with everything it says at once: what crash reports send, then (an invite that can't be
 * one) a notice. All of it is in the window, and neither note is over anything to press or the name.
 */
async function firstVisitFits(page: Page, name: string) {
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

test('a first visit fits a laptop’s window; a notice covers nothing on the menu, nor a screen’s buttons', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await firstVisitFits(page, 'laptop');
  // Over a screen: New city, whose card fills the window, when a file that isn't a map is opened.
  await clickMain(page, 'main-new');
  await expect(page.getByTestId('toast')).toHaveCount(0);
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
  await expect(card).toContainText('Continue');
  await expect(card).toContainText('Picton');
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
    ['create', ['main-buildings', 'main-editor']],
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
  await Promise.all([page.waitForURL(/\?join=7KQ2MX$/), join.click()]);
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

  // Back to the menu (the city is saved on the way), then Create → My buildings: the Workshop's town,
  // never saved.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-quit').click();
  await booted(page, 'menu');
  await expect(page.getByTestId('main-continue')).toBeVisible();
  await expect(page.getByTestId('main-play')).not.toHaveClass(/primary/);
  await expect(page.getByTestId('main-tutorial')).toHaveCount(0);
  await clickMain(page, 'main-buildings');
  await booted(page, 'play');
  await expect(page.getByTestId('buildings-panel')).toBeVisible();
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

    test(`the menu by touch, every press at least 44 px (${name}, ${orient})`, async ({ page }) => {
      test.setTimeout(240_000);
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
