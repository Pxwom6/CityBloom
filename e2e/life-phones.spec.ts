import { expect, test, type Page } from '@playwright/test';
import { covered } from '../scripts/dev/covered.mjs';
import { encodeSave } from '../src/client/saves';
import { lifeReady } from '../src/data/cityLife';
import { TICKS_PER_MONTH, dateOf } from '../src/sim/time';
import { lifeTown } from '../tests/lifeTown';
import { auditButtons, auditText, clickMain, tabKey, watchErrors } from './helpers';
import { onMap, phoneInHand, phoneProblems, type Orient } from './phone';
import { frames, screen, settings } from './ui';

/**
 * Every panel, tab, card and tool of City Life on the smallest and largest phones, held both ways, in a town
 * with everything in it on the busiest day of its year (a street fair, a match and a hot beach at once), and
 * with the interface's words at their largest: nothing covered or off the screen, everything a finger's size,
 * a name for each control, and no text field small enough for a phone to zoom in on.
 */
test.skip(
  !['festivals', 'water', 'people', 'paper', 'stickers'].every((f) => lifeReady(f as never)),
  'City Life is off',
);

let town: Buffer;
let ids: { stadium: number; pier: number; marina: number };

test.beforeAll(() => {
  const { sim, stadium, piers, shore } = lifeTown('public/demo.citybloom');
  // A July afternoon: the fair since two o'clock, and the kick-off at three (the hour the town was saved at).
  while (dateOf(sim.tick).month !== 6) sim.advance(TICKS_PER_MONTH);
  if (sim.state.festivals!.now?.id !== 'midsummer') throw new Error('no fair on');
  sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 30 });
  sim.state.cityName = 'Llanfairpwllgwyngyll';
  ids = {
    stadium: stadium!,
    pier: piers[0]!,
    marina: shore[0]!,
  };
  town = Buffer.from(encodeSave(sim.save()));
});

async function open(page: Page, extra: Record<string, unknown> = {}): Promise<void> {
  await settings(page, {
    quality: 'phone',
    shadows: false,
    drawDistance: 'near',
    reportsNotice: true,
    ...extra,
  });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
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
}

/** Things wrong with what is on show now, `scope` the panel or card just opened. */
async function look(page: Page, what: string, scope: string, wrong: string[]): Promise<void> {
  await expect(page.locator(scope).first(), what).toBeVisible();
  await frames(page, 2);
  // (Words that are still fading in are too pale to be read, and on a slow machine that takes its time.)
  await page.waitForFunction(
    (scope) =>
      document
        .querySelector(scope)!
        .getAnimations({ subtree: true })
        .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity),
    scope,
  );
  await page.waitForTimeout(350);
  const say = (list: string[]) => wrong.push(...list.map((x) => `${what}: ${x}`));
  // Every control says what it is, and every word can be read.
  // (The tool bar's own words are held to a button's 3:1, as they are for every tool.)
  wrong.push(...(await auditButtons(page, what)));
  if (scope.includes('panel')) wrong.push(...(await auditText(page, what, scope)));
  say(await page.evaluate(covered));
  say(await phoneProblems(page, scope));
  say(
    await page.evaluate((scope) => {
      const bad: string[] = [];
      const root = document.querySelector<HTMLElement>(scope)!;
      const say = (el: HTMLElement) =>
        el.dataset.testid ?? `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`;
      for (const el of root.querySelectorAll<HTMLElement>(
        'input:not([type=range]):not([type=checkbox]), select, textarea',
      ))
        if (el.offsetParent && parseFloat(getComputedStyle(el).fontSize) < 16)
          bad.push(`${say(el)} has small text`);
      for (const el of root.querySelectorAll<HTMLElement>(
        'button, a[href], select, input, [role=tab], [role=radio]',
      )) {
        if (!el.offsetParent) continue;
        const label =
          el.getAttribute('aria-label') ??
          (el.getAttribute('aria-labelledby') ? 'labelled' : null) ??
          el.closest('label')?.textContent ??
          el.textContent ??
          el.title;
        if (!label?.trim()) bad.push(`${say(el)} has no name`);
      }
      // Words cut short by their box, where nothing says there is more.
      for (const el of root.querySelectorAll<HTMLElement>('p, h2, h3, h4, strong, small, dt, dd, li, button'))
        if (
          el.offsetParent &&
          el.scrollWidth > el.clientWidth + 2 &&
          getComputedStyle(el).overflowX === 'hidden'
        )
          if (getComputedStyle(el).textOverflow !== 'ellipsis') bad.push(`${say(el)} is cut short`);
      return bad;
    }, scope),
  );
}

const tap = (page: Page, id: string) => page.getByTestId(id).first().tap();
async function panel(page: Page, id: string): Promise<void> {
  if (!(await page.getByTestId(`open-${id}`).isVisible())) await tap(page, 'open-more');
  await tap(page, `open-${id}`);
}
const unpick = (page: Page) => page.getByTestId('inspector').getByLabel('Close').first().tap();
const shut = async (page: Page) => {
  await page.locator('aside.panel').last().getByLabel('Close').first().tap();
  await expect(page.locator('aside.panel')).toHaveCount(0);
};
/** Look at a spot from above, wherever on the screen nothing of the interface lies on it, and tap it. */
async function tapAt(page: Page, x: number, z: number, distance: number): Promise<void> {
  const seen: string[] = [];
  // (What was said as the city opened has been read, and gone.)
  await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 30_000 });
  for (const dz of [0, 1, -1, 2, -2, 3, -3].map((k) => (k * distance) / 9)) {
    await page.evaluate(
      ([x, z, distance]) => window.__game!.setCamera({ x: x!, z: z!, distance: distance!, yaw: 0, tilt: 0 }),
      [x, z + dz, distance],
    );
    await frames(page, 3);
    const p = await screen(page, x, z);
    if (await onMap(page, p)) return page.touchscreen.tap(p.x, p.y);
    seen.push(
      await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return `${Math.round(x)},${Math.round(y)} ${el?.closest('[data-testid]')?.getAttribute('data-testid') ?? el?.tagName}`;
      }, p),
    );
  }
  throw new Error(`the interface covers ${x}, ${z} wherever it is looked at from:\n${seen.join('\n')}`);
}

/** Stand over something of the city's and tap it. */
async function tapCivic(page: Page, id: number): Promise<void> {
  const c = await page.evaluate((id) => window.__game!.getCivics().find((c) => c.id === id)!, id);
  await tapAt(page, c.x, c.z, 220);
}

/** All of it, one after another; what is wrong with any. */
async function everything(page: Page): Promise<string[]> {
  const wrong: string[] = [];
  const see = (what: string, scope: string) => look(page, what, scope, wrong);
  // Somebody's home, and two of them followed.
  const home = await page.evaluate(
    () => window.__game!.getBuildings().filter((b) => b.zone === 1 && b.state === 1 && !b.flags)[4]!,
  );
  await tapAt(page, home.x, home.z, 110);
  await see('a home', '[data-testid=inspector]');
  await expect(page.getByTestId('home-people')).toBeVisible();
  await page.getByTestId('home-person').first().tap();
  await see('somebody at home', '[data-testid=inspector]');
  await page.getByTestId('person-follow').first().tap();
  await unpick(page);
  await panel(page, 'people');
  await see('the people followed', '[data-testid=people-panel]');
  await page.getByTestId('people-open').first().tap();
  await see('a diary', '[data-testid=people-panel]');
  await shut(page);

  // The year's festivals with one on, down to the table of the league.
  await panel(page, 'city');
  await page.getByTestId('city-tab-festivals').tap();
  await expect(page.getByTestId('festival-now')).toBeVisible();
  for (const part of ['festival-now', 'festival-card', 'club', 'league-table']) {
    await page.getByTestId(part).first().scrollIntoViewIfNeeded();
    await see(`festivals, ${part}`, '[data-testid=city-panel]');
  }
  await shut(page);

  // The stadium, a pier, the marina and the sand, each by its card.
  for (const [what, id, inside] of [
    ['the stadium', ids.stadium, 'stadium-season'],
    ['a ferry pier', ids.pier, 'depot-stops'],
    ['the marina', ids.marina, 'shore-visitors'],
  ] as const) {
    await tapCivic(page, id);
    await expect(page.getByTestId(inside), what).toBeVisible();
    await see(what, '[data-testid=inspector]');
    await unpick(page);
  }
  const sand = await page.evaluate(async () => (await window.__game!.getWaterLife()).sand!);
  await tapAt(page, sand.x, sand.z, 200);
  await expect(page.getByTestId('beach-crowd')).toBeVisible();
  await see('the beach', '[data-testid=inspector]');
  await unpick(page);

  // The beach brush, asking for its price; then a pier picked to be placed.
  await tap(page, 'tool-build');
  await tap(page, 'tool-parks');
  await tap(page, 'tool-beach');
  await see('the beach brush', '[data-testid=beach-options]');
  await tap(page, 'beach-done');
  await tap(page, 'tool-build');
  await tap(page, 'tool-transit');
  await tap(page, 'place-ferrypier');
  await see('a pier to place', '[data-testid=place-options]');
  await tap(page, 'tool-select');

  // The sticker book: a page, a sticker close up, and the looks.
  await panel(page, 'stickers');
  await see('the sticker book', '[data-testid=stickers-panel]');
  await page.locator('[data-testid^="sticker-"][data-won]').first().tap();
  await see('a sticker close up', '[data-testid=stickers-panel]');
  await tap(page, 'sticker-back');
  await tap(page, 'sticker-looks-tab');
  await see('the looks', '[data-testid=stickers-panel]');
  await shut(page);

  // Two months on there are two issues of the paper, and so a newsstand to pick from.
  for (let n = 1; n <= 2; n++) {
    await page.evaluate(() => window.__game!.advance(1440));
    await expect
      .poll(() => page.evaluate(() => window.__game!.getPaper().issues.length), { timeout: 30_000 })
      .toBeGreaterThanOrEqual(n);
  }
  await panel(page, 'paper');
  await expect(page.getByTestId('paper-page')).toBeVisible({ timeout: 30_000 });
  await see('the paper', '[data-testid=paper-panel]');
  await page.getByTestId('paper-stand').scrollIntoViewIfNeeded();
  await see('the newsstand', '[data-testid=paper-panel]');
  await shut(page);
  return wrong;
}

for (const device of ['iPhone SE (3rd gen)', 'iPhone 13', 'Pixel 7'])
  for (const orient of ['portrait', 'landscape'] as Orient[])
    test.describe(`${device}, ${orient}`, () => {
      test.use({ ...phoneInHand(device, orient) });
      test('every panel, card and tool of City Life', async ({ page }) => {
        test.setTimeout(300_000);
        const errs = watchErrors(page);
        await open(page);
        expect(await everything(page)).toEqual([]);
        errs.check();
      });
    });

test.describe('words at 140%', () => {
  test.use({ ...phoneInHand('iPhone 13', 'portrait') });
  test('every panel, card and tool of City Life', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await open(page, { uiScale: 1.4 });
    expect(await everything(page)).toEqual([]);
    errs.check();
  });
});

test('by the keyboard alone, at a desk', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await open(page, { quality: 'low', drawDistance: 'near' });
  const press = async (id: string, key = 'Enter') => {
    await page.getByTestId(id).first().focus();
    await page.keyboard.press(key);
  };
  const ring = (id: string) =>
    page
      .getByTestId(id)
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
      });
  const speed = () => page.evaluate(() => window.__game!.getTutorial().speed);
  await expect(page.getByTestId('topbar')).toBeVisible();
  await expect(async () => {
    if (!(await page.getByTestId('city-panel').isVisible())) await page.keyboard.press('p');
    await expect(page.getByTestId('city-panel')).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  await press('city-tab-festivals');
  // The year's tabs one after another by Tab, and a size chosen by Space, which doesn't start the clock.
  await page.getByTestId('festival-newyear').focus();
  await page.keyboard.press(tabKey(page));
  await expect(page.getByTestId('festival-townday')).toBeFocused();
  expect(await ring('festival-townday')).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('festival-townday')).toHaveAttribute('aria-selected', 'true');
  const was = await speed();
  await press('festival-size-small', 'Space');
  await expect(page.getByTestId('festival-size-small')).toHaveAttribute('aria-checked', 'true');
  expect(await speed()).toBe(was);
  await press('club-back-none', 'Space');
  await expect(page.getByTestId('club-back-none')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('city-panel')).toHaveCount(0);
  // With less motion asked for, nothing in the panels moves as they open or lie open.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const id of ['people', 'paper', 'stickers']) {
    // (A rich town's figures and a long name fill the top bar: then these are in More, by the keyboard too.)
    if (!(await page.getByTestId(`open-${id}`).first().isVisible())) await press('open-more');
    await press(`open-${id}`);
    await expect(page.getByTestId(`${id}-panel`)).toBeVisible();
    const moving = await page.evaluate(
      (sel) =>
        document
          .querySelector(sel)!
          .getAnimations({ subtree: true })
          .filter((a) => a instanceof CSSAnimation && a.playState === 'running')
          .map((a) => (a as CSSAnimation).animationName),
      `[data-testid=${id}-panel]`,
    );
    expect(moving, `${id}: still moving`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId(`${id}-panel`)).toHaveCount(0);
  }
  errs.check();
});
