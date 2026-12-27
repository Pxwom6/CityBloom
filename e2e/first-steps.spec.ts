import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { TIPS } from '../src/client/tutorial';
import { clickMain, closeContextsAfterEach, newContext, watchErrors } from './helpers';
import { covered } from '../scripts/dev/covered.mjs';
import { insets, ownersPhone, phoneProblems } from './phone';
import { frames, pressAgain, settings } from './ui';

/**
 * Finding what is new (docs/plans/first-steps.md), by touch, both ways up: somebody who has never been down in the
 * street gets there by the button on the map and is told where their thumbs go; whoever had the game before the update
 * is shown what is new, once; and Learn's lesson goes on down there.
 */
const town = readFileSync('Saves/Ashton.citybloom');
/** Two houses' street in Ashton, well inside the town. */
const STREET = { x: 257, z: 1401 };

async function openAshton(page: Page): Promise<void> {
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer: town }),
  ]);
  await playing(page);
}
const playing = (page: Page) =>
  page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    {
      timeout: 180_000,
    },
  );
const street = (page: Page) => page.evaluate(() => window.__game!.street.now());
const tick = (page: Page) => page.evaluate(() => window.__game!.getState().then((s) => s.tick));
const down = (page: Page) =>
  page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 90_000 });
const up = (page: Page) =>
  page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 60_000 });

type Spot = { x: number; y: number };
/**
 * A thumb held down: Chromium's own touch; elsewhere (WebKit gives a test no way to hold a finger down) the pointer
 * events a finger makes, sent to whatever is under it.
 */
async function thumb(page: Page, id: number) {
  const chromium = page.context().browser()?.browserType().name() === 'chromium';
  const cdp = chromium ? await page.context().newCDPSession(page) : null;
  const send = (kind: 'Start' | 'Move' | 'End', at: Spot) =>
    cdp
      ? cdp.send('Input.dispatchTouchEvent', {
          type: `touch${kind}`,
          touchPoints: kind === 'End' ? [] : [{ ...at, id }],
        })
      : page.evaluate(
          ({ kind, at, id }) => {
            const w = window as unknown as { under?: Element | null };
            if (kind === 'Start') w.under = document.elementFromPoint(at.x, at.y);
            w.under?.dispatchEvent(
              new PointerEvent({ Start: 'pointerdown', Move: 'pointermove', End: 'pointerup' }[kind], {
                ...{ pointerId: 100 + id, pointerType: 'touch', isPrimary: true, bubbles: true },
                ...{ cancelable: true, clientX: at.x, clientY: at.y },
              }),
            );
          },
          { kind, at, id },
        );
  let last: Spot = { x: 0, y: 0 };
  return {
    down: (at: Spot) => send('Start', (last = at)),
    move: (at: Spot) => send('Move', (last = at)),
    up: () => send('End', last),
  };
}

/** One thumb pushed forward until `done`. */
async function push(page: Page, done: () => Promise<boolean>): Promise<void> {
  const { width, height } = page.viewportSize()!;
  const at = { x: width * 0.22, y: height * 0.72 };
  const t = await thumb(page, 1);
  await t.down(at);
  await t.move({ x: at.x, y: at.y - 48 });
  await expect.poll(done, { timeout: 90_000 }).toBe(true);
  await t.up();
}

closeContextsAfterEach();

test('a friend comes to play: the tip says so to both, and its button takes them down to each other', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const phone = ownersPhone('landscape');
  const player = async (name: string, color: number) => {
    const ctx = await newContext(browser, { ...phone.use, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errs = watchErrors(page);
    await insets(page, phone.insets);
    await page.addInitScript((me) => localStorage.setItem('citybloom.player', JSON.stringify(me)), {
      name,
      color,
    });
    // (Every other tip has been read, and who may do what in a room is known.)
    await settings(page, {
      ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, roomIntro: true },
      ...{
        installOffered: true,
        tips: true,
        seenTips: TIPS.map((t) => t.id).filter((id) => id !== 'mateWalk'),
      },
    });
    return { page, errs };
  };
  const inRoom = (page: Page) =>
    expect
      .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
        timeout: 180_000,
      })
      .toBe('playing');
  /** Whatever is open is shut, until the map is all there is. */
  const onTheMap = (page: Page) =>
    expect(async () => {
      if (await page.getByTestId('walk-down').count()) return;
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('walk-down')).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 60_000 });

  const { page: ada, errs: adas } = await player('Ada', 0);
  await openAshton(ada);
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  await inRoom(ada);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  // Alone in the room there is nobody to meet.
  await onTheMap(ada);
  await expect(ada.getByTestId('tip')).toHaveCount(0);

  const { page: sam, errs: sams } = await player('Sam', 3);
  await sam.goto(`./?join=${invite}`);
  await inRoom(sam);
  for (const page of [ada, sam]) {
    await onTheMap(page);
    const tip = page.getByTestId('tip');
    await expect(tip).toHaveAttribute('data-tip', 'mateWalk', { timeout: 60_000 });
    await expect(tip).toContainText('A friend is here');
    await expect.poll(() => page.evaluate(covered)).toEqual([]);
    await page.getByTestId('tip-go').tap();
    await down(page);
    await expect(tip).toHaveCount(0);
  }
  for (const page of [ada, sam])
    await expect
      .poll(async () => (await page.evaluate(() => window.__game!.street.mates()))?.friends.length ?? 0, {
        timeout: 30_000,
      })
      .toBe(1);
  // Once is enough: not again when they are back up.
  await ada.getByTestId('street-up').tap();
  await up(ada);
  await expect(ada.getByTestId('walk-down')).toBeVisible();
  await expect(ada.getByTestId('tip')).toHaveCount(0);
  adas.check();
  sams.check();
});

for (const orient of ['landscape', 'portrait'] as const) {
  const phone = ownersPhone(orient);
  test.describe(orient, () => {
    test.use({ ...phone.use, serviceWorkers: 'block' });

    test('somebody new: the button on the map, two thumbs, a car, and a way in at a tapped building', async ({
      page,
    }) => {
      test.setTimeout(600_000);
      const errs = watchErrors(page);
      await insets(page, phone.insets);
      // (Every other tip has been read.)
      const seenTips = TIPS.map((t) => t.id).filter((id) => id !== 'goInside');
      await settings(page, {
        ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true },
        ...{ tips: true, seenTips },
      });
      await openAshton(page);
      await page.evaluate(
        (s) => window.__game!.setCamera({ ...s, distance: 420, yaw: 0, tilt: 0.3 }),
        STREET,
      );
      await frames(page, 4);

      const walk = page.getByTestId('walk-down');
      await expect(walk).toBeVisible();
      const box = (await walk.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(covered)).toEqual([]);
      // It gives its corner up to whatever is opened, and has it back.
      await page.getByTestId('tool-build').tap();
      await expect(walk).toHaveCount(0);
      await pressAgain(page, 'tool-build', 'tap');
      await expect(walk).toBeVisible();

      // One tap, and the city, which opened standing still, goes on while they are down in it.
      const still = await tick(page);
      await frames(page, 6);
      expect(await tick(page)).toBe(still);
      await walk.tap();
      await down(page);
      const words = page.getByTestId('street-card');
      await expect(words).toContainText('Push to walk');
      await expect(page.getByTestId('jobs-open')).toHaveCount(0);
      expect(await phoneProblems(page, '[data-testid="street"]')).toEqual([]);
      await expect.poll(() => tick(page), { timeout: 30_000 }).toBeGreaterThan(still);
      const from = (await street(page))!;
      await push(page, async () => {
        const s = (await street(page))!;
        return Math.hypot(s.x - from.x, s.z - from.z) > 2;
      });
      await expect(words).not.toContainText('Push to walk');
      await expect(page.getByTestId('jobs-open')).toBeVisible();
      // (The other thumb's word goes by itself, if nobody looks round.)
      await expect(words).toHaveCount(0, { timeout: 30_000 });

      // The first wheel: which button, and that it is held.
      await expect(async () => {
        if ((await street(page))!.doing !== 'drive') await page.getByTestId('street-act').tap();
        expect((await street(page))!.doing).toBe('drive');
      }).toPass({ timeout: 60_000 });
      const first = page.getByTestId('street-first');
      await expect(first).toContainText('Hold to go');
      const go = (await page.getByTestId('street-go').boundingBox())!;
      const right = await thumb(page, 3);
      await right.down({ x: go.x + go.width / 2, y: go.y + go.height / 2 });
      await expect(first).toHaveCount(0, { timeout: 60_000 });
      await right.up();
      await expect(page.getByTestId('street-brake')).toBeVisible();

      await page.getByTestId('street-up').tap();
      await up(page);
      await expect(walk).toBeVisible();
      await expect(page.locator('[data-testid="speed-0"]')).toHaveClass(/active/);
      // The second time there is nothing to tell.
      await walk.tap();
      await down(page);
      await expect(page.getByTestId('jobs-open')).toBeVisible();
      await expect(words).toHaveCount(0);
      await page.getByTestId('street-up').tap();
      await up(page);

      // A building tapped: the way in.
      const home = await page.evaluate(({ x, z }) => {
        const near = window
          .__game!.getBuildings()
          .filter((b) => b.state === 1)
          .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!;
        window.__game!.setCamera({ x: near.x, z: near.z, distance: 200, yaw: 0, tilt: 0.3 });
        return { x: near.x, z: near.z };
      }, STREET);
      await frames(page, 6);
      const spot = await page.evaluate((h) => window.__game!.worldToScreen(h.x, h.z), home);
      await page.touchscreen.tap(spot.x, spot.y);
      const inside = page.getByTestId('inspector-inside');
      await expect(inside).toBeVisible();
      expect((await inside.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(walk).toHaveCount(0);
      const tip = page.getByTestId('tip');
      await expect(tip).toHaveAttribute('data-tip', 'goInside');
      await expect(inside).toHaveAttribute('data-guide', '');
      expect(await page.evaluate(covered)).toEqual([]);
      await inside.tap();
      await expect(page.getByTestId('inside')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByTestId('inside-how')).toContainText('Tap anything!');
      errs.check();
    });

    test('an old city the day after the update: what is new, once, and straight to it', async ({ page }) => {
      test.setTimeout(600_000);
      const errs = watchErrors(page);
      await insets(page, phone.insets);
      await page.addInitScript(() => localStorage.setItem('citybloom.news', 'on'));
      await settings(page, { quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true });
      await openAshton(page);
      const news = page.getByTestId('news');
      await expect(news).toBeVisible({ timeout: 60_000 });
      const cards = news.locator('.news-card');
      await expect(cards).toHaveCount(6);
      expect(await phoneProblems(page, '[data-testid="news"]')).toEqual([]);
      await expect
        .poll(() =>
          news
            .locator('img')
            .evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth > 0)),
        )
        .toBe(true);
      // Ashton is too small for a zoo yet, and its card says from when; a theme park it may open.
      await expect(page.getByTestId('news-zoo')).toBeDisabled();
      await expect(page.getByTestId('news-zoo')).toContainText('From 2,000 residents');
      await expect(page.getByTestId('news-park')).toBeEnabled();
      await expect(page.getByTestId('news-park')).not.toContainText('residents');

      await page.getByTestId('news-inside').tap();
      await expect(page.getByTestId('inside')).toBeVisible({ timeout: 60_000 });
      await page.getByTestId('inside-out').tap();
      await expect(page.getByTestId('inside')).toHaveCount(0);
      // Never again: not in this city, and not when the page is opened anew.
      await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('citybloom.settings')!) as { news: string };
        sessionStorage.setItem('told', s.news);
      });
      expect(await page.evaluate(() => sessionStorage.getItem('told'))).toBe('step-inside');
      await openAshton(page);
      await expect(page.getByTestId('walk-down')).toBeVisible();
      // (Longer than it takes to find a quiet moment: three looks at the city, a second apart.)
      await page.waitForFunction(
        () => {
          const w = window as unknown as { looks?: number; at?: number };
          if (performance.now() - (w.at ?? 0) > 1_000)
            [w.looks, w.at] = [(w.looks ?? 0) + 1, performance.now()];
          return (w.looks ?? 0) >= 5;
        },
        null,
        { timeout: 60_000 },
      );
      await expect(news).toHaveCount(0);
      errs.check();
    });
  });
}

/** The buttons of the lesson's card that stick out of it ("Leave lesson" did, on a small card). */
const outside = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="tutorial"]');
    if (!card) return ['no card'];
    const c = card.getBoundingClientRect();
    return [...card.querySelectorAll('button')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && (r.left < c.left || r.right > c.right || r.bottom > c.bottom);
      })
      .map((b) => b.textContent);
  });

for (const orient of ['landscape', 'portrait'] as const) {
  const phone = ownersPhone(orient);
  test.describe(`the lesson, ${orient}`, () => {
    test.use({ ...phone.use, serviceWorkers: 'block' });

    test('Down in the street, from the first card to the last, by touch', async ({ page }) => {
      test.setTimeout(900_000);
      const errs = watchErrors(page);
      await insets(page, phone.insets);
      await settings(page, { quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true });
      await page.goto('./?lesson=street');
      await playing(page);
      const card = page.getByTestId('tutorial');
      const step = async (id: string) => {
        await expect(card).toHaveAttribute('data-step', id, { timeout: 60_000 });
        expect(await outside(page), id).toEqual([]);
      };
      await step('streetDown');
      await page.getByTestId('walk-down').tap();
      await down(page);
      await step('streetWalk');
      const start = (await street(page))!;
      await push(page, async () => {
        const s = (await street(page))!;
        return Math.hypot(s.x - start.x, s.z - start.z) > 8;
      });
      // (Pushed on, wherever there is room to go.)
      await page.evaluate(() => {
        const s = window.__game!.street.now()!;
        window.__game!.street.put(s.x, s.z, s.heading + Math.PI);
      });
      await push(page, async () => (await card.getAttribute('data-step')) !== 'streetWalk');

      // To the nearest door, and in.
      await step('streetDoor');
      await page.evaluate(() => {
        const d = window.__game!.street.doors(90, 1.6)[0]!;
        window.__game!.street.put(d.from.x, d.from.z, d.out + Math.PI);
      });
      await page.getByTestId('street-offer').tap({ timeout: 60_000 });
      await expect(page.getByTestId('inside')).toBeVisible({ timeout: 60_000 });
      await page.getByTestId('inside-out').tap();
      await expect(page.getByTestId('inside')).toHaveCount(0, { timeout: 60_000 });

      await step('streetDrive');
      await page.evaluate((s) => window.__game!.street.put(s.x, s.z, s.heading), start);
      await expect(async () => {
        if ((await street(page))!.doing !== 'drive') await page.getByTestId('street-act').tap();
        expect((await street(page))!.doing).toBe('drive');
      }).toPass({ timeout: 60_000 });
      const go = (await page.getByTestId('street-go').boundingBox())!;
      const right = await thumb(page, 3);
      await right.down({ x: go.x + go.width / 2, y: go.y + go.height / 2 });
      await step('streetJob');
      await right.up();
      await page.getByTestId('jobs-open').tap();
      // (The list has the screen: upright the card lay on the taxi.)
      await expect(card).toBeHidden();
      await page.getByTestId('jobs-taxi').tap();
      await expect(card).toBeVisible();
      // (And under the job's own line, which says where to go.)
      await expect
        .poll(() =>
          page.evaluate(() => {
            const line = document.querySelector('[data-testid="jobs-line"]')?.getBoundingClientRect();
            const c = document.querySelector('[data-testid="tutorial"]')?.getBoundingClientRect();
            return !!line && !!c && c.top >= line.bottom;
          }),
        )
        .toBe(true);
      await step('streetUp');
      await page.getByTestId('street-up').tap();
      await up(page);
      await step('lessonDone');
      errs.check();
    });
  });
}
