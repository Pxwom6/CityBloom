import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  buildTownViaApi,
  clickMain,
  closeContextsAfterEach,
  newContext,
  openGame,
  watchErrors,
} from './helpers';
import { insets, nothingCovered, ownersPhone, phoneProblems } from './phone';
import { frames, settings } from './ui';

/**
 * The panels hunted through on a phone held sideways, the owner's first (docs/screenshots/hunt-panels): an
 * inspector's × stays while its card scrolls, every tab and every building opens at its top, the More menu has
 * names, a small phone's City history can be closed; and in a shared city a press the host doesn't allow says so.
 */
const SETTINGS = { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' };

const ready = (page: Page) =>
  page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });

/** A grown town (20,000 residents), loaded from its save file as a player would, and held still. */
async function grownTown(page: Page): Promise<void> {
  await settings(page, SETTINGS);
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 180_000 });
  await clickMain(page, 'main-load', { tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('Saves/Town20k.citybloom'),
  ]);
  await ready(page);
  await frames(page, 3);
}

const openPanel = (page: Page, name: string) => page.evaluate((n) => window.__game!.openPanel(n), name);

/** Tap a building of the city (the first of its kind) with the view brought over it. */
async function tapOne(page: Page, kind: 'home' | 'police' | 'landfill'): Promise<void> {
  const at = await page.evaluate((kind) => {
    const g = window.__game!;
    const b =
      kind === 'home'
        ? g.getBuildings().find((b) => b.zone === 1 && b.state === 1)!
        : g.getCivics().find((c) => c.def === kind)!;
    g.setCamera({ x: b.x, z: b.z, distance: 170, tilt: 0.9 });
    return { x: b.x, z: b.z };
  }, kind);
  await frames(page, 6);
  let last = '';
  await expect
    .poll(async () => {
      const now = JSON.stringify(await page.evaluate(() => window.__game!.getCamera()));
      const same = now === last;
      last = now;
      return same;
    })
    .toBe(true);
  const p = await page.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), at);
  await page.touchscreen.tap(p.x, p.y);
}

/** How far down what scrolls in there has been scrolled, and to scroll it to its end. */
const scrolled = (page: Page, selector: string) =>
  page.evaluate((s) => document.querySelector(s)!.scrollTop, selector);
const toEnd = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)!;
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  }, selector);

/** Which of these have words that don't fit their box, or that run into the next one's. */
const cutWords = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const all = [...document.querySelectorAll<HTMLElement>(s)];
    return all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent!.trim());
  }, selector);

test.describe('the owner’s phone, sideways', () => {
  const held = ownersPhone('landscape');
  test.use(held.use);

  test('an inspector keeps its name and its ×, and the next one opens at its top', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    await grownTown(page);
    const card = page.getByTestId('inspector');
    await tapOne(page, 'home');
    await expect(card).toBeVisible();
    await nothingCovered(page, 'a home’s card');
    expect(await toEnd(page, 'aside.inspector'), 'there is more of it than the screen shows').toBeGreaterThan(
      100,
    );
    await frames(page, 2);
    await expect(card.locator('h2')).toBeInViewport({ ratio: 1 });
    await expect(card.getByLabel('Close')).toBeInViewport({ ratio: 1 });
    await nothingCovered(page, 'a home’s card, scrolled to its end');
    expect(await phoneProblems(page, '[data-testid="inspector"]')).toEqual([]);
    await page.screenshot({ path: 'test-results/hunt-panels/inspector-scrolled.png', scale: 'css' });

    // Another building, tapped with this one's card scrolled down.
    const name = await card.locator('h2').textContent();
    await tapOne(page, 'police');
    await expect(card.locator('h2')).not.toHaveText(name!);
    expect(await scrolled(page, 'aside.inspector'), 'it opens at its top').toBe(0);
    await toEnd(page, 'aside.inspector');
    await card.getByLabel('Close').tap();
    await expect(card).toHaveCount(0);
    errs.check();
  });

  test('each tab of the City panel opens at its top, and the news has room for its words', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    await grownTown(page);
    await openPanel(page, 'city');
    for (const tab of ['policies', 'festivals', 'achievements', 'progress']) {
      await page.getByTestId(`city-tab-${tab}`).tap();
      await frames(page, 2);
      expect(await scrolled(page, '.city .advisors-list'), tab).toBe(0);
      await toEnd(page, '.city .advisors-list');
    }
    expect(await phoneProblems(page, '[data-testid="city-panel"]')).toEqual([]);
    // (Six tabs in a line, each wide enough for a thumb.)
    for (const t of await page.locator('.city [role=tab]').all())
      expect((await t.boundingBox())!.width).toBeGreaterThanOrEqual(43.5);
    // A policy that is a district's own: the way there without a key's name.
    await page.getByTestId('city-tab-policies').tap();
    await expect(page.getByTestId('policy-heritage')).toContainText('in the Districts panel.');

    await openPanel(page, 'notifications');
    const news = page.getByTestId('notice').first();
    await expect(news).toBeVisible();
    const [row, words] = [(await news.boundingBox())!, (await news.locator('.notice-text').boundingBox())!];
    expect(words.width / row.width, 'the words have the row, not a column beside the date').toBeGreaterThan(
      0.85,
    );

    // Every picture in the More menu has its name.
    await page.getByTestId('open-more').tap();
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('.topbar-panels.open .btn')].map((b) => {
        const shown = getComputedStyle(b, '::after').content.replace(/^"|"$/g, '');
        return b.scrollWidth <= b.clientWidth + 1 ? shown : `${shown} (cut off)`;
      }),
    );
    expect(names).toEqual([
      'City',
      'History',
      'Region',
      'People',
      'Newspaper',
      'Sticker book',
      'Advisors',
      'Notifications',
    ]);
    expect(await phoneProblems(page, '[data-testid="topbar-panels"]')).toEqual([]);
    await nothingCovered(page, 'the More menu');
    await page.screenshot({ path: 'test-results/hunt-panels/more.png', scale: 'css' });
    errs.check();
  });
});

test.describe('the war room on the owner’s phone, sideways', () => {
  const held = ownersPhone('landscape');
  test.use(held.use);

  test('a force is counted out with − and +, without the keyboard', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    await settings(page, SETTINGS);
    await page.goto('./?scenario=holdline');
    await ready(page);
    const begin = page.getByTestId('scenario-begin');
    if (await begin.isVisible().catch(() => false)) await begin.tap();
    await page.evaluate(() => window.__game!.setSpeed(0));
    await openPanel(page, 'war');
    // (The way to a base, a full press.)
    expect((await page.locator('.war-base .link').first().boundingBox())!.height).toBeGreaterThanOrEqual(
      43.5,
    );
    await page.getByTestId('war-tab-send').tap();
    const squads = page.getByTestId('send-infantry');
    await expect(squads).toHaveValue('0');
    await page.getByTestId('send-infantry-more').tap();
    await page.getByTestId('send-infantry-more').tap();
    await page.getByTestId('send-infantry-more').tap();
    await expect(squads).toHaveValue('3');
    await page.getByTestId('send-infantry-less').tap();
    await expect(squads).toHaveValue('2');
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
    expect(await phoneProblems(page, '[data-testid="war-room"]')).toEqual([]);
    await page.screenshot({ path: 'test-results/hunt-panels/send.png', scale: 'css' });
    // Typed past what is at home, it is as many as there are.
    await squads.fill('99');
    await expect(squads).toHaveValue('4');
    await page.getByTestId('war-tab-economy').tap();
    await frames(page, 2);
    await page.screenshot({ path: 'test-results/hunt-panels/upkeep.png', scale: 'css' });
    errs.check();
  });
});

test.describe('a small Android, sideways', () => {
  const { use } = ownersPhone('landscape');
  const small = { ...use, viewport: { width: 640, height: 300 }, screen: { width: 640, height: 360 } };
  test.use(small);

  test('City history, the budget and the City panel fit and can be closed, however old and rich the city', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await grownTown(page);
    // (A very rich city: its treasury ran under the ×.)
    await page.evaluate(() =>
      window.__game!.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 98_765_432_109 }),
    );
    for (const [panel, id] of [
      ['history', 'history-panel'],
      ['budget', 'budget'],
      ['city', 'city-panel'],
    ] as const) {
      await openPanel(page, panel);
      await expect(page.getByTestId(id)).toBeVisible();
      if (panel === 'budget') await expect(page.locator('.budget-summary')).toContainText('$98.8B');
      expect(await cutWords(page, 'aside.panel > header *, aside.panel [role=tab]'), panel).toEqual([]);
      const shut = page.getByTestId(id).locator('header').getByLabel('Close');
      await expect(shut).toBeInViewport({ ratio: 1 });
      expect(await phoneProblems(page, `[data-testid="${id}"]`)).toEqual([]);
      await shut.tap();
      await expect(page.getByTestId(id)).toHaveCount(0);
    }
    errs.check();
  });
});

test.describe('a small laptop window', () => {
  test.use({ viewport: { width: 1024, height: 600 } });

  test('a map’s key stands clear of the options of the tool in hand, two lines of them or a park’s', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await openGame(page, '&seed=key&preset=river');
    await page.evaluate(async () => {
      await window.__game!.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      window.__game!.setOverlay('traffic');
    });
    await expect(page.getByTestId('map-legend')).toBeVisible();
    for (const tool of ['road', 'terrain', 'park', 'beach']) {
      // (Those two are among the parks'.)
      if (tool === 'park' || tool === 'beach') {
        await page.getByTestId('tool-select').click();
        await page.getByTestId('tool-parks').click();
      }
      await page.getByTestId(`tool-${tool}`).click();
      await expect(page.locator('.toolbar-wrap .subbar')).toBeVisible();
      await expect(page.getByTestId('map-legend')).toBeVisible();
      await frames(page, 2);
      await page.screenshot({ path: `test-results/hunt-panels/key-${tool}.png`, scale: 'css' });
      await nothingCovered(page, `a map’s key and ${tool}`);
    }
    errs.check();
  });
});

test.describe('a shared city', () => {
  closeContextsAfterEach();

  const player = async (browser: Browser, name: string, color: number): Promise<Page> => {
    const ctx = await newContext(browser, { viewport: { width: 1000, height: 680 } });
    await ctx.addInitScript(
      ([name, color]) => {
        localStorage.setItem('citybloom.player', JSON.stringify({ name, color }));
        localStorage.setItem(
          'citybloom.settings',
          JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, quality: 'low' }),
        );
      },
      [name, color] as const,
    );
    return ctx.newPage();
  };
  const net = (page: Page) => page.evaluate(() => window.__game!.getNet());

  test('a friend whom the host hasn’t let is told so, by a policy, the funding and Bulldoze', async ({
    browser,
  }) => {
    test.setTimeout(300_000);
    const ada = await player(browser, 'Ada', 0);
    await openGame(ada, '&seed=together&preset=river&name=Twinbrook');
    await buildTownViaApi(ada);
    // (A young town has no policies yet.)
    await ada.evaluate(() => window.__game!.dispatch({ type: 'cheat', cheat: 'unlockAll' }));
    expect(await ada.evaluate(() => window.__game!.placeCivic('firestation'))).not.toBeNull();
    await ada.keyboard.press('Escape');
    await ada.getByTestId('pause-invite').click();
    await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
    await ada.getByTestId('speed-0').click();
    const sam = await player(browser, 'Sam', 1);
    await sam.goto(`./?join=${(await net(ada))!.code}`);
    await sam.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
      timeout: 120_000,
    });
    await expect.poll(async () => (await net(sam))?.state, { timeout: 60_000 }).toBe('playing');
    const id = (await net(sam))!.you;
    await ada.getByTestId(`room-perms-${id}`).click();
    for (const p of ['bulldoze', 'money', 'policies']) {
      await ada.getByTestId(`perm-${id}-${p}`).click();
      await expect(ada.getByTestId(`perm-${id}-${p}`)).not.toBeChecked();
    }

    const says = (words: RegExp) => expect(sam.getByTestId('toast').filter({ hasText: words })).toBeVisible();
    await openPanel(sam, 'city');
    await sam.getByTestId('city-tab-policies').click();
    await sam.getByTestId('policy-recycling').click({ timeout: 15_000 });
    await says(/host hasn.t let you/);
    await expect(sam.getByTestId('policy-recycling')).not.toBeChecked();
    await expect(sam.getByTestId('toast')).toHaveCount(0);

    await openPanel(sam, 'budget');
    await sam.getByTestId('budget-tab-funding').click();
    await sam.getByTestId('funding-roads').focus();
    await sam.keyboard.press('ArrowLeft');
    await says(/host hasn.t let you/);
    await expect(sam.getByTestId('toast')).toHaveCount(0);
    await openPanel(sam, 'budget');

    // The fire station is Ada's: Sam's Bulldoze says why it stays, and so does its card.
    const at = await sam.evaluate(() => {
      const g = window.__game!;
      const c = g.getCivics().find((c) => c.def === 'firestation')!;
      g.setCamera({ x: c.x, z: c.z, distance: 220, tilt: 0.9 });
      return { x: c.x, z: c.z };
    });
    await sam.waitForTimeout(1500);
    const p = await sam.evaluate(({ x, z }) => window.__game!.worldToScreen(x, z), at);
    await sam.mouse.click(p.x, p.y);
    await expect(sam.getByTestId('inspector-name')).toHaveText('Fire station');
    await sam.getByTestId('bulldoze').click();
    await sam.getByTestId('bulldoze-yes').click();
    await says(/host hasn.t let you/);
    await expect(sam.getByTestId('toast').filter({ hasText: /host hasn.t let you/ })).toHaveCount(1);
    expect(await sam.evaluate(() => window.__game!.findCivic('firestation'))).not.toBeNull();
    await sam.screenshot({ path: 'test-results/hunt-panels/guest.png' });
  });
});
