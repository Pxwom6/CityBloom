import { expect, test, type Page } from '@playwright/test';
import { auditButtons, clickMain, openGame, skipGraphicsCheck, watchErrors } from './helpers';
import { phone } from './phone';
import { settingsTab } from './ui';

/**
 * Settings, the pause menu and Report a problem (the menu refresh): every setting still there under its
 * tab, the tabs by keyboard, the interface's size taking hold on letting go of its slider, the postcard
 * with the city's own picture and its words easy to read over snow, a report kept while Settings stands
 * over it and forgotten when the menu closes, a lesson left without a fuss, and phones both ways up with
 * the interface small, as it comes and large.
 */

const TABS = ['graphics', 'sound', 'game', 'controls'] as const;
/** Every setting the old long page had, by the tab it is under now. */
const SETTINGS: Record<(typeof TABS)[number], string[]> = {
  graphics: [
    'graphics-auto',
    'graphics-recheck',
    ...['phone', 'low', 'medium', 'high'].map((q) => `quality-${q}`),
    ...['0', '60', '30'].map((f) => `fps-cap-${f}`),
    'battery-saver',
    ...['near', 'medium', 'far'].map((d) => `draw-${d}`),
    'set-shadows',
    'tilt-shift',
  ],
  sound: ['vol-masterVolume', 'vol-effectsVolume', 'vol-ambientVolume', 'mute'],
  game: [
    'set-disasters',
    'set-elections',
    'set-seasons',
    ...[0, 1, 2, 3].map((i) => `weather-intensity-${i}`),
    ...[0, 2, 5, 10].map((m) => `autosave-${m}`),
    'set-timelapse',
    'set-tips',
    'set-crash-reports',
  ],
  controls: [
    'ui-scale',
    'reduce-flashes',
    ...['auto', 'mouse', 'trackpad'].map((d) => `pointer-${d}`),
    'edge-scroll',
  ],
};

async function menuUp(page: Page): Promise<void> {
  await skipGraphicsCheck(page);
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
}

const settingsNow = (page: Page) => page.evaluate(() => window.__game!.getShell().settings);

/** The screen has finished coming in (it grows a little as it does, so its sizes mean nothing till then). */
async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const screen = document.querySelector('.mscreen');
    return !!screen && screen.getAnimations().every((a) => a.playState === 'finished');
  });
}

/**
 * What runs off the screen, is under 44 px to press (on a phone), has its words cut or running out of
 * their button or card, or lies over something else's words.
 */
async function misfits(page: Page): Promise<string[]> {
  await settled(page);
  return page.evaluate(() => {
    const out: string[] = [];
    const onPhone = document.querySelector<HTMLElement>('#ui')!.dataset.phone !== undefined;
    const screen = document.querySelector('.mscreen')!;
    const box = screen.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth)
      out.push(`the screen itself: ${JSON.stringify(box)}`);
    for (const el of screen.querySelectorAll<HTMLElement>('button, textarea, input:not([type="file"])')) {
      // (A switch is pressed by its whole row.)
      const r = (el.closest('label.mtoggle') ?? el).getBoundingClientRect();
      if (!r.width) continue;
      const who = el.dataset.testid ?? el.textContent;
      if (r.left < box.left - 1 || r.right > box.right + 1) out.push(`${who} runs off the side`);
      if (onPhone && r.height < 43.5) out.push(`${who} is ${r.height.toFixed(1)} px tall`);
      if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 1)
        out.push(`${who} has its words cut`);
    }
    // Every line of words, where it really is.
    const lines: { el: Element; r: DOMRect; words: string }[] = [];
    const walk = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement!;
      const words = walk.currentNode.textContent!.trim();
      // (Not the postmark's; nor a phone's Back, whose word is only for screen readers.)
      if (!words || el.closest('svg') || el.offsetWidth <= 1) continue;
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) if (r.width > 1) lines.push({ el, r, words });
    }
    const over = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
    for (const { el, r, words } of lines) {
      const card = (el.closest('button, label, .mset-row, .postcard') ?? screen).getBoundingClientRect();
      if (r.left < card.left - 0.5 || r.right > card.right + 0.5) out.push(`"${words}" runs out of its box`);
      for (const slider of screen.querySelectorAll('.mset-slider'))
        if (!slider.contains(el) && over(slider.getBoundingClientRect(), r))
          out.push(`a slider lies over "${words}"`);
      const mark = screen.querySelector('.postcard-stamp > svg');
      if (mark && el.closest('.postcard-words') && over(mark.getBoundingClientRect(), r))
        out.push(`the postmark lies over "${words}"`);
    }
    return out;
  });
}

test('Settings: every setting under its tab, the keys, and the size of the interface', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await menuUp(page);
  await clickMain(page, 'main-settings');
  await expect(page.getByTestId('settings-tab-graphics')).toHaveAttribute('aria-selected', 'true');
  await settled(page);
  const head = await page.locator('.mscreen-head').boundingBox();
  for (const tab of TABS) {
    await settingsTab(page, tab);
    for (const id of SETTINGS[tab]) await expect(page.getByTestId(id), `${tab}: ${id}`).toBeVisible();
    // The lid stays where it is from tab to tab, and nothing needs looking for below the fold.
    expect(await page.locator('.mscreen-head').boundingBox()).toEqual(head);
    const over = await page.locator('.mset-panel').evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(over, `${tab} fits a laptop without scrolling`).toBeLessThanOrEqual(0);
    expect(await auditButtons(page, tab)).toEqual([]);
    expect(await misfits(page), tab).toEqual([]);
  }

  // By keyboard: the arrows go along the tabs and round, Home and End to either end.
  await page.getByTestId('settings-tab-controls').focus();
  for (const [key, tab] of [
    ['ArrowDown', 'graphics'],
    ['ArrowRight', 'sound'],
    ['End', 'controls'],
    ['ArrowUp', 'game'],
    ['Home', 'graphics'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(page.getByTestId(`settings-tab-${tab}`)).toBeFocused();
    await expect(page.getByTestId(`settings-tab-${tab}`)).toHaveAttribute('aria-selected', 'true');
  }

  // Muting leaves the volumes as they were, waiting.
  await settingsTab(page, 'sound');
  await page.getByTestId('mute').check();
  await expect(page.getByTestId('vol-masterVolume')).toBeDisabled();
  await page.getByTestId('mute').uncheck();
  await expect(page.getByTestId('vol-masterVolume')).toHaveValue('80');

  // The interface keeps its size while the slider is dragged, and changes on letting go.
  await settingsTab(page, 'controls');
  const rem = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  const s = (await page.getByTestId('ui-scale').boundingBox())!;
  await page.mouse.move(s.x + s.width / 3, s.y + s.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width * 0.67, s.y + s.height / 2, { steps: 4 });
  await expect(page.getByTestId('ui-scale')).toHaveValue('120');
  expect(await rem()).toBe('16px');
  await page.mouse.up();
  await expect.poll(rem).toBe('19.2px');
  expect((await settingsNow(page)).uiScale).toBe(1.2);

  // Escape closes the screen, as it did.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('main-menu')).toBeVisible();
  errs.check();
});

/** How white words stand out against what is really behind them (their shadow not counted), at the least. */
async function whiteOn(page: Page, selector: string): Promise<number> {
  const box = (await page.locator(selector).boundingBox())!;
  const bare = await page.addStyleTag({
    content: '.postcard-words * { color: transparent !important; text-shadow: none !important }',
  });
  const png = (await page.screenshot({ clip: box, scale: 'css' })).toString('base64');
  await bare.evaluate((el) => (el as Element).remove());
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const f = (v: number) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    let least = 21;
    for (let i = 0; i < d.length; i += 4)
      least = Math.min(
        least,
        1.05 / (0.2126 * f(d[i]!) + 0.7152 * f(d[i + 1]!) + 0.0722 * f(d[i + 2]!) + 0.05),
      );
    return least;
  }, png);
}

test('The pause menu: a postcard of the city, and a report kept while Settings is open', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  const name = 'Llanfairpwllgwyngyll-under-Wychwood West';
  await openGame(page, `&seed=menus&name=${encodeURIComponent(name)}`);
  const pose = await page.evaluate(() => window.__game!.getCamera());
  await page.getByTestId('menu-button').click();
  const menu = page.getByTestId('pause-menu');
  await expect(menu.locator('h2')).toHaveText('Paused');
  // All of a long name is on the card, with the date and who lives here.
  const city = page.getByTestId('pause-city');
  await expect(city).toHaveText(name);
  expect(await city.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await expect(menu).toContainText('Mar, Year 1');
  await expect(menu).toContainText('No residents yet');
  await expect(page.getByTestId('pause-quit')).toContainText('Your city is autosaved first.');
  expect(await auditButtons(page, 'pause menu')).toEqual([]);
  expect(await misfits(page)).toEqual([]);
  // The photograph (skipped only where frames come too slowly for one) leaves the player's view alone.
  if (await page.evaluate(() => window.__game!.getPerf().fps >= 10)) {
    await expect(menu.locator('.postcard')).toHaveClass(/taken/);
    const colours = await menu.locator('canvas').evaluate((c) => {
      const d = (c as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 960, 400).data;
      const seen = new Set<number>();
      for (let i = 0; i < d.length; i += 4 * 997) seen.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
      return seen.size;
    });
    expect(colours, 'a picture, not a blank').toBeGreaterThan(20);
  }
  expect(await page.evaluate(() => window.__game!.getCamera())).toEqual(pose);

  // A report half written: its own link opens Settings at Game, and Back finds the words still there.
  await page.getByTestId('pause-report').click();
  await expect(page.getByTestId('report-screen')).toContainText('Write a message or add a picture first.');
  await page.getByTestId('report-note').fill('The tram stopped.');
  await page.getByTestId('report-shot').check();
  await page.getByTestId('report-what').click();
  await expect(page.getByTestId('report-lines')).toContainText('The tram stopped.');
  await expect(page.getByTestId('report-lines')).not.toContainText(name);
  expect(await misfits(page)).toEqual([]);
  await page.getByTestId('report-settings').click();
  await expect(page.getByTestId('set-crash-reports')).toBeVisible();
  await page.getByTestId('shell-back').click();
  await expect(page.getByTestId('report-note')).toHaveValue('The tram stopped.');
  await expect(page.getByTestId('report-shot-preview')).toBeVisible();
  // Closed, it is forgotten; and Settings opens at its first tab again.
  await page.getByTestId('report-cancel').click();
  await page.getByTestId('pause-report').click();
  await expect(page.getByTestId('report-note')).toHaveValue('');
  await page.getByTestId('shell-back').click();
  await page.getByTestId('pause-settings').click();
  await expect(page.getByTestId('settings-tab-graphics')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('shell-back').click();
  await page.getByTestId('pause-resume').click();
  await expect(menu).toHaveCount(0);

  // The menu closed from a screen over it (Settings starts the tutorial): next time the report is empty
  // and the photograph is taken afresh.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('pause-report').click();
  await page.getByTestId('report-note').fill('Old words from before');
  await page.getByTestId('report-shot').check();
  await page.getByTestId('report-what').click();
  await page.getByTestId('report-settings').click();
  await page.getByTestId('restart-tutorial').click();
  await expect(menu).toHaveCount(0);
  await page.getByTestId('menu-button').click();
  await expect(menu).toBeVisible();
  await page.getByTestId('pause-report').click();
  await expect(page.getByTestId('report-note')).toHaveValue('');
  await expect(page.getByTestId('report-shot')).not.toBeChecked();
  await page.getByTestId('shell-back').click();

  // Its words are easy to read whatever the photograph is of: here, nothing but snow.
  await menu.locator('canvas').evaluate((c) => {
    const ctx = (c as HTMLCanvasElement).getContext('2d')!;
    ctx.fillStyle = '#eef1f5';
    ctx.fillRect(0, 0, 960, 400);
    document.querySelector('.postcard')!.classList.add('taken');
  });
  await expect(menu.locator('canvas')).toHaveCSS('opacity', '1');
  for (const line of ['.postcard-words > span', '.postcard-words strong', '.postcard-words p'])
    expect(await whiteOn(page, line), `${line} over snow`).toBeGreaterThanOrEqual(4.5);
  errs.check();
});

test('Leaving a lesson goes straight to the main menu: a practice town has nothing to save', async ({
  page,
}) => {
  test.setTimeout(300_000);
  await skipGraphicsCheck(page);
  await page.goto('./?lesson=traffic');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await page.getByTestId('menu-button').click();
  await expect(page.getByTestId('pause-quit')).toContainText('A practice town isn’t autosaved.');
  await page.getByTestId('pause-quit').click();
  await expect(page.getByTestId('main-menu')).toBeVisible({ timeout: 120_000 });
});

for (const orient of ['portrait', 'landscape'] as const) {
  test.describe(`on a phone, ${orient}`, () => {
    test.use(phone('iPhone 13', orient));
    test('Settings, the pause menu and a report fit, and every press is a thumb’s', async ({ page }) => {
      test.setTimeout(300_000);
      await skipGraphicsCheck(page);
      await openGame(page, '&seed=menus&name=Pocketford');
      await page.getByTestId('menu-button').tap();
      await expect(page.getByTestId('pause-city')).toHaveText('Pocketford');
      expect(await misfits(page), 'pause menu').toEqual([]);
      // The way out is in sight without scrolling, both ways up.
      await expect(page.getByTestId('pause-quit')).toBeInViewport({ ratio: 1 });
      // With a tutorial left for now there is one button more, and the way out is still in sight.
      await page.getByTestId('pause-resume').tap();
      await page.evaluate(() => window.__game!.setSettings({ tutorialStep: 4, tutorialAway: true }));
      await page.getByTestId('menu-button').tap();
      await expect(page.getByTestId('pause-tutorial')).toContainText('step 5');
      // At every size of the interface the words stay in their buttons and off each other, and the way
      // out stays in sight (what doesn't fit scrolls above it).
      const sizes = [0.8, 1.2, 1.4, 1];
      const size = (uiScale: number) =>
        page.evaluate((s) => window.__game!.setSettings({ uiScale: s }), uiScale);
      for (const s of sizes) {
        await size(s);
        expect(await misfits(page), `pause menu, a tutorial waiting, at ${s}`).toEqual([]);
        await expect(page.getByTestId('pause-quit'), `the way out at ${s}`).toBeInViewport({ ratio: 1 });
      }
      // Buttons under the ones in sight are hinted at, until they're reached.
      const buttons = page.locator('.mpause-body');
      await size(1.4);
      await expect(buttons).toHaveAttribute('data-more', 'end');
      await page.getByTestId('pause-report').scrollIntoViewIfNeeded();
      await expect(buttons).toHaveAttribute('data-more', 'start');
      await size(1);
      await expect(buttons).toHaveAttribute('data-more', '');
      await page.getByTestId('pause-settings').tap();
      for (const s of sizes) {
        await size(s);
        for (const tab of TABS) {
          await settingsTab(page, tab);
          for (const id of SETTINGS[tab]) await expect(page.getByTestId(id), `${tab}: ${id}`).toBeVisible();
          expect(await misfits(page), `${tab} at ${s}`).toEqual([]);
        }
      }
      await page.getByTestId('shell-back').tap();
      await page.getByTestId('pause-report').tap();
      await page.getByTestId('report-shot').check();
      await page.getByTestId('report-what').tap();
      // A switch keeps its shape: a phone's rule for tick boxes once squashed it to a 20 px square.
      const knob = (await page.getByTestId('report-shot').boundingBox())!;
      expect(knob.width / knob.height).toBeGreaterThan(1.5);
      for (const s of sizes) {
        await size(s);
        expect(await misfits(page), `report at ${s}`).toEqual([]);
        await expect(page.getByTestId('report-send'), `Send at ${s}`).toBeInViewport({ ratio: 1 });
      }
      // Its link to one switch in Settings brings that switch into sight.
      await page.getByTestId('report-settings').tap();
      await expect(page.getByTestId('set-crash-reports')).toBeInViewport({ ratio: 1 });
    });
  });
}
