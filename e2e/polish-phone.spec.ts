import { expect, test, type Page } from '@playwright/test';
import { clickMain, openGame, tabKey, watchErrors } from './helpers';
import { fingers, nothingCovered, phoneInHand, phoneProblems, type Orient } from './phone';
import { frames, pressAgain, settings } from './ui';

/**
 * The polish update on a phone: what was covered, cut off or out of reach. Three phones, upright and
 * sideways as their own browsers show the page. With everything up that can be up at once (a raid, a battle, a
 * bomb on its way, a data map, a tool's options, a sheet, a lesson), nothing on show may be covered or off the
 * screen, and one sheet is open at a time.
 */
const PHONES: [string, string][] = [
  ['iphone', 'iPhone 13'],
  ['se', 'iPhone SE (3rd gen)'],
  ['pixel', 'Pixel 7'],
];
const ORIENTS: Orient[] = ['portrait', 'landscape'];
/**
 * Drawn in software a test here takes about four minutes, so there only the two tightest screens run; on the
 * Mac's GPU (playwright.gpu.config.ts), a quarter of a minute each, all six do.
 */
const TIGHTEST = ['iphone portrait', 'se landscape'];

const SETTINGS = { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' };

const ready = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    {
      timeout: 180_000,
    },
  );

/** Hold the Line, begun and paused: a scenario's goals in the bar, and a war city to raid. */
async function holdTheLine(page: Page): Promise<void> {
  await page.goto('./?scenario=holdline');
  await ready(page);
  await page.getByTestId('scenario-begin').tap();
  await page.getByTestId('speed-0').tap();
  await frames(page, 3);
}

/** A grown town (20,000 residents), loaded from its save file as a player would. */
async function grownTown(page: Page): Promise<void> {
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 180_000 });
  await clickMain(page, 'main-load', { tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('Saves/Town20k.citybloom'),
  ]);
  await ready(page);
  await page.evaluate(() => window.__game!.setCamera('city'));
  await frames(page, 3);
}

const cheat = (page: Page, cmd: Record<string, unknown>) =>
  page.evaluate(async (cmd) => {
    const r = await window.__game!.dispatch({ type: 'cheat', ...cmd } as never);
    if (!r.ok) throw new Error(String((r as { reason?: string }).reason));
  }, cmd);
const advance = (page: Page, ticks: number) => page.evaluate((n) => window.__game!.advance(n), ticks);
const openPanel = (page: Page, name: string) => page.evaluate((n) => window.__game!.openPanel(n), name);

const box = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r
      ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
      : null;
  }, selector);

const meet = (
  a: { left: number; top: number; right: number; bottom: number } | null,
  b: { left: number; top: number; right: number; bottom: number } | null,
) =>
  !!a && !!b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `test-results/polish-phone/${name}.png`, scale: 'css' });
}

/** A building of the map in that part of the screen, with room round it for a finger. */
const buildingAt = (page: Page, part: { x0: number; x1: number; y0: number; y1: number }) =>
  page.evaluate((part) => {
    const g = window.__game!;
    const free = (x: number, y: number) => document.elementFromPoint(x, y)?.tagName === 'CANVAS';
    for (const b of g.getBuildings()) {
      const s = g.worldToScreen(b.x, b.z);
      if (s.x < innerWidth * part.x0 || s.x > innerWidth * part.x1) continue;
      if (s.y < innerHeight * part.y0 || s.y > innerHeight * part.y1) continue;
      if ([-14, 0, 14].every((d) => free(s.x, s.y + d) && free(s.x + d, s.y)))
        return { x: b.x, z: b.z, at: s };
    }
    throw new Error('no building in that part of the screen');
  }, part);

for (const [key, name] of PHONES)
  for (const orient of ORIENTS)
    test.describe(`${key} ${orient}`, () => {
      test.use(phoneInHand(name, orient));
      test.skip(
        ({ launchOptions }) =>
          !TIGHTEST.includes(`${key} ${orient}`) && !launchOptions.args?.includes('--use-angle=metal'),
        'the other phones run on the GPU',
      );

      test(`a raid, a battle and a bomb leave the menu, the tools and their own cards in reach (${key} ${orient})`, async ({
        page,
      }) => {
        test.setTimeout(900_000);
        const errs = watchErrors(page);
        await settings(page, SETTINGS);
        const tag = `${key}-${orient}`;
        /** The bar on the screen with every button of it, and upright no taller than its two rows. */
        const barFits = async (what: string) => {
          expect(await phoneProblems(page, '[data-testid="topbar"]'), `the top bar, ${what}`).toEqual([]);
          if (orient === 'portrait')
            expect((await box(page, '.topbar'))!.bottom, `two rows, ${what}`).toBeLessThanOrEqual(116);
        };

        await holdTheLine(page);
        await barFits('a scenario');
        await cheat(page, { cheat: 'raidIn', hours: 3 });
        await expect
          .poll(
            async () => {
              await advance(page, 15);
              return page.getByTestId('raid-chip').count();
            },
            { timeout: 60_000 },
          )
          .toBe(1);
        await nothingCovered(page, 'a raid on its way');
        await barFits('a raid on its way');

        await holdTheLine(page);
        await cheat(page, { cheat: 'raidIn', hours: 0 });
        await advance(page, 3);
        await expect(page.getByTestId('battle-bar')).toBeVisible();
        await nothingCovered(page, 'a battle');
        await barFits('a battle');
        const bar = (await box(page, '.battle-bar'))!;
        expect(bar.top, 'the battle bar starts below the top bar').toBeGreaterThanOrEqual(
          (await box(page, '.topbar'))!.bottom,
        );
        expect(await phoneProblems(page, '[data-testid="battle-bar"]'), 'the battle bar').toEqual([]);
        await shot(page, `${tag}-battle`);
        for (const id of ['tool-build', 'tool-road'] as const) {
          await page.getByTestId(id).tap();
          await nothingCovered(page, `a battle, then ${id}`);
        }
        await page.getByTestId('tool-select').tap();
        await page.getByTestId('tool-maps').tap();
        await page.getByTestId('map-traffic').tap();
        await expect(page.getByTestId('map-legend')).toBeVisible();
        await nothingCovered(page, "a battle and a data map's key");
        // The war room's tabs are one row that scrolls, and leave the room to what is in them.
        await openPanel(page, 'war');
        await expect(page.getByTestId('war-room')).toBeVisible();
        await nothingCovered(page, 'the war room in a battle');
        expect((await box(page, '.war-room .tabs'))!.height, 'the tabs').toBeLessThanOrEqual(48);
        expect((await box(page, '.war-room .tab-body'))!.height, "the tab's page").toBeGreaterThanOrEqual(
          160,
        );
        await expect(page.locator('.war-room .tabs')).toHaveAttribute('data-more', 'end');
        await page.evaluate(() =>
          document.querySelector<HTMLElement>('.war-room .tabs')!.scrollBy({ left: 9999 }),
        );
        await page.getByTestId('war-tab-reports').tap();
        const tabs = (await box(page, '.war-room .tabs'))!;
        const open = (await box(page, '[data-testid="war-tab-reports"]'))!;
        expect(open.left, 'the open tab is in view').toBeGreaterThanOrEqual(tabs.left - 1);
        expect(open.right, 'the open tab is in view').toBeLessThanOrEqual(tabs.right + 1);

        await holdTheLine(page);
        await cheat(page, { cheat: 'bombIn', hours: 20 });
        await advance(page, 5);
        await expect(page.getByTestId('atom-countdown')).toBeVisible();
        await nothingCovered(page, 'a bomb on its way');
        await barFits('a bomb on its way');
        await shot(page, `${tag}-bomb`);
        await page.getByTestId('tool-build').tap();
        await expect(page.getByTestId('build-sheet')).toBeVisible();
        await nothingCovered(page, 'a bomb on its way and the Build sheet');
        await pressAgain(page, 'tool-build', 'tap');
        await expect(page.getByTestId('build-sheet')).toHaveCount(0);
        // Put away, the card is gone for good; the bar's chip goes on counting and opens the Bomb tab.
        await page.getByTestId('atom-hide').tap();
        await expect(page.getByTestId('atom-countdown')).toHaveCount(0);
        await expect(page.getByTestId('raid-chip')).toBeVisible();
        errs.check();
      });

      test(`a grown town: one sheet at a time, and every card whole (${key} ${orient})`, async ({ page }) => {
        test.setTimeout(900_000);
        const errs = watchErrors(page);
        await settings(page, SETTINGS);
        const tag = `${key}-${orient}`;
        await grownTown(page);
        const width = page.viewportSize()!.width;
        const whole = async (selector: string, what: string) => {
          const r = (await box(page, selector))!;
          expect(r, what).not.toBeNull();
          expect(r.left, `${what}: its left edge`).toBeGreaterThanOrEqual(0);
          expect(r.right, `${what}: its right edge`).toBeLessThanOrEqual(width);
        };

        // Why nobody wants shops: a tap opens the demand card, and Back closes it.
        await page.getByTestId('rci').tap();
        await expect(page.getByTestId('rci-card')).toContainText('Commercial demand');
        await whole('.rci-pop', 'the demand card');
        await nothingCovered(page, 'the demand card');
        await shot(page, `${tag}-demand`);
        await page.goBack();
        await expect(page.getByTestId('rci-card')).toHaveCount(0);
        expect(await page.evaluate(() => window.__game!.getShell().screens)).toEqual([]);

        // The weather over an open budget: its Close takes the tap.
        await page.getByTestId('open-budget').tap();
        await page.getByTestId('weather').tap();
        await expect(page.getByTestId('weather-panel')).toBeVisible();
        await whole('.weather-pop', 'the weather card');
        await nothingCovered(page, 'the weather over the budget');
        await page.getByTestId('weather-panel').getByLabel('Close').tap();
        await expect(page.getByTestId('weather-panel')).toHaveCount(0);

        // A tool picked with a sheet open has the map to work on, and its options.
        await page.getByTestId('tool-zone').tap();
        await expect(page.getByTestId('budget')).toHaveCount(0);
        await expect(page.getByTestId('zone-options')).toBeVisible();
        // A sheet opened with a tool in hand hides the tool's options; the tool's button brings them back.
        await page.getByTestId('open-budget').tap();
        await expect(page.getByTestId('zone-options')).toBeHidden();
        await nothingCovered(page, 'the budget with a tool in hand');
        await pressAgain(page, 'tool-zone', 'tap');
        await expect(page.getByTestId('budget')).toHaveCount(0);
        await expect(page.getByTestId('zone-options')).toBeVisible();
        // The bar's sheets and the panels put each other away.
        await page.getByTestId('tool-build').tap();
        await expect(page.getByTestId('build-sheet')).toBeVisible();
        await page.getByTestId('open-budget').tap();
        await expect(page.getByTestId('build-sheet')).toHaveCount(0);
        await expect(page.getByTestId('budget')).toBeVisible();
        await page.getByTestId('tool-build').tap();
        await expect(page.getByTestId('budget')).toHaveCount(0);
        // (The Districts panel comes with its tool, and stays.)
        await page.getByTestId('tool-more').tap();
        await page.getByTestId('tool-district').tap();
        await expect(page.getByTestId('districts-panel')).toBeVisible();
        await expect(page.getByTestId('district-options')).toBeVisible();
        await nothingCovered(page, 'the district tool and its panel');
        await page.getByTestId('tool-select').tap();
        await expect(page.getByTestId('districts-panel')).toHaveCount(0);

        // A building tapped with the Advisors open shows its card, not something underneath them.
        await page.getByTestId('open-more').tap();
        await page.getByTestId('open-advisors').tap();
        await expect(page.getByTestId('advisors')).toBeVisible();
        await page.waitForTimeout(600);
        const strip = await buildingAt(page, { x0: 0.04, x1: 0.96, y0: 0.05, y1: 0.95 });
        await page.touchscreen.tap(strip.at.x, strip.at.y);
        await expect(page.getByTestId('inspector')).toBeVisible();
        await expect(page.getByTestId('advisors')).toHaveCount(0);
        await nothingCovered(page, 'a building tapped with the Advisors open');
        await page.getByTestId('inspector').getByLabel('Close').tap();
        await expect(page.getByTestId('inspector')).toHaveCount(0);

        // "Show me" shows it: the sheet it was pressed in steps aside.
        await openPanel(page, 'advisors');
        await page.getByTestId('advice-show').first().tap();
        await expect(page.getByTestId('advisors')).toHaveCount(0);
        await nothingCovered(page, 'what an advisor showed');
        await page.getByLabel('Hide data map').tap();

        // What was tapped low on the screen comes out from under its card.
        await page.evaluate(() => window.__game!.setCamera('city'));
        await page.waitForTimeout(600);
        const lowDown =
          orient === 'portrait'
            ? { x0: 0.1, x1: 0.9, y0: 0.62, y1: 0.85 }
            : { x0: 0.6, x1: 0.92, y0: 0.3, y1: 0.9 };
        const low = await buildingAt(page, lowDown);
        await page.touchscreen.tap(low.at.x, low.at.y);
        await expect(page.getByTestId('inspector')).toBeVisible();
        const under = (b: { x: number; z: number }) =>
          page.evaluate(
            ([x, z]) => {
              const s = window.__game!.worldToScreen(x!, z!);
              return document.elementFromPoint(s.x, s.y)?.tagName;
            },
            [b.x, b.z],
          );
        await expect
          .poll(() => under(low), { timeout: 10_000, message: 'the building tapped is in sight' })
          .toBe('CANVAS');
        await shot(page, `${tag}-low-building`);
        await page.getByTestId('inspector').getByLabel('Close').tap();
        await expect(page.getByTestId('inspector')).toHaveCount(0);

        // And what was held there, its card up before the finger left: once it has.
        await page.evaluate(() => window.__game!.setCamera('city'));
        await page.waitForTimeout(600);
        const held = await buildingAt(page, lowDown);
        const f = await fingers(page);
        await f.hold(held.at, 900);
        await expect(page.getByTestId('inspector')).toBeVisible();
        await expect
          .poll(() => under(held), { timeout: 10_000, message: 'the building held is in sight' })
          .toBe('CANVAS');
        await page.getByTestId('inspector').getByLabel('Close').tap();

        // A data map's key: beside a tool's options, and with a sheet open.
        await page.getByTestId('tool-maps').tap();
        await page.getByTestId('map-traffic').tap();
        await expect(page.getByTestId('map-legend')).toBeVisible();
        await nothingCovered(page, "a data map's key");
        await page.getByTestId('tool-road').tap();
        await nothingCovered(page, "a data map's key and the road tool");
        await page.getByTestId('tool-select').tap();
        for (const p of ['budget', 'advisors', 'city', 'history']) {
          await openPanel(page, p);
          await expect(page.locator('#ui aside.panel')).toBeVisible();
          await whole('.legend', `the key beside ${p}`);
          await nothingCovered(page, `a data map's key and ${p}`);
          await page.waitForTimeout(600);
        }
        await shot(page, `${tag}-key-and-sheet`);
        await page.getByLabel('Hide data map').tap();
        await expect(page.getByTestId('map-legend')).toHaveCount(0);

        // The Taxes lesson stands beside the taxes it teaches.
        await page.evaluate(() => window.__game!.showTutorialStep('taxes'));
        await openPanel(page, 'budget');
        await page.getByTestId('budget-tab-taxes').tap();
        await expect(page.getByTestId('tutorial')).toBeVisible();
        await page.waitForTimeout(900);
        expect(
          meet(await box(page, '.guide'), await box(page, '[data-testid="budget"]')),
          'card over sheet',
        ).toBe(false);
        await nothingCovered(page, 'the Taxes lesson beside the taxes');
        await shot(page, `${tag}-taxes`);
        await page.evaluate(() => window.__game!.showTutorialStep('none'));
        await page.getByTestId('budget').getByLabel('Close').tap();

        // Photo mode hides both bars, so its sheet uses their room.
        await page.getByTestId('tool-more').tap();
        await page.getByTestId('tool-photo').tap();
        await expect(page.getByTestId('photo-panel')).toBeVisible();
        const photo = (await box(page, '.photo-panel'))!;
        const height = page.viewportSize()!.height;
        expect(Math.abs(photo.bottom - height), 'on the bottom of the screen').toBeLessThanOrEqual(1);
        if (orient === 'landscape') expect(photo.height).toBeGreaterThanOrEqual(height - 24);
        await shot(page, `${tag}-photo`);
        errs.check();
      });
    });

for (const [name, orient] of [
  ['iPhone 13', 'portrait'],
  ['iPhone SE (3rd gen)', 'landscape'],
] as [string, Orient][])
  test.describe(`money, ${name} ${orient}`, () => {
    test.use(phoneInHand(name, orient));

    test(`the money warning is a wide line, and steps aside for the budget (${name} ${orient})`, async ({
      page,
    }) => {
      const errs = watchErrors(page);
      await settings(page, SETTINGS);
      await page.goto('./?paused=1&seed=x');
      await ready(page);
      await page.evaluate(async () => {
        const g = window.__game!;
        const s = await g.getState();
        await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: -s.treasury - 60_000 } as never);
        await g.advance(5);
      });
      const banner = page.getByTestId('money-warning');
      await expect(banner).toContainText('60,000');
      await nothingCovered(page, 'the money warning');
      expect((await box(page, '.banner'))!.width).toBeGreaterThan(orient === 'portrait' ? 300 : 240);
      // The minus sign stays on one line with its amount.
      const lines = await page.evaluate(
        () =>
          new Set(
            [...document.querySelector('.banner .amount')!.getClientRects()].map((r) => Math.round(r.top)),
          ).size,
      );
      expect(lines).toBe(1);
      await page.getByTestId('open-budget').tap();
      await expect(page.getByTestId('budget')).toBeVisible();
      await expect(banner).toBeHidden();
      await nothingCovered(page, 'the budget of a city in debt');
      errs.check();
    });
  });

test('the demand bars by mouse, click and keyboard', async ({ page }) => {
  const errs = watchErrors(page);
  await openGame(page);
  const card = page.getByTestId('rci-card');
  const bars = page.getByTestId('rci-button');
  // A mouse standing on them opens the card, and leaving closes it.
  await page.getByTestId('rci').hover();
  await expect(card).toBeVisible();
  await page.mouse.move(10, 400);
  await expect(card).toHaveCount(0);
  // The Tab key reaches them, their label says the figures, Enter opens the card and Escape closes it alone.
  await expect(bars).toHaveAccessibleName(/^Demand: homes [+−]?\d+, shops [+−]?\d+, industry [+−]?\d+$/);
  await page.getByTestId('open-budget').focus();
  await page.keyboard.press(tabKey(page));
  await expect(bars).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
  await expect(bars).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  expect(await page.evaluate(() => window.__game!.getShell().screens)).toEqual([]);
  errs.check();
});
