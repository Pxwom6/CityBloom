import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, ownersPhone, touches } from './phone';
import { frames, holdSim, screen, settings, state } from './ui';

/**
 * A road drawn by a finger always comes to its question. (Once, on a busy computer, the tutorial's first road came to
 * none; docs/plans/first-hour-2.md.) The city's answers and the page's frames are held over every stretch of the
 * gesture, and what else a finger does with a road is done here: drawn while the view still flies, slid to its end
 * from a start that was tapped, drawn again because nothing seemed to happen.
 */
type Pt = { x: number; y: number };
const PRICE = /This road costs \$[\d,]+\./;
const phone = ownersPhone('landscape');
const question = (page: Page) => page.getByTestId('tool-question');
const between = (a: Pt, b: Pt, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, id: 1 });

/** The page's frames, kept for later or let go. */
async function holdFrames(page: Page, hold: boolean): Promise<void> {
  await page.evaluate((hold) => {
    const w = window as unknown as {
      __frames?: FrameRequestCallback[] | null;
      __raf?: typeof requestAnimationFrame;
    };
    if (!w.__raf) {
      const raf = (w.__raf = window.requestAnimationFrame.bind(window));
      window.requestAnimationFrame = (f) => raf((t) => (w.__frames ? void w.__frames.push(f) : f(t)));
    }
    const kept = w.__frames;
    w.__frames = hold ? (kept ?? []) : null;
    if (!hold) for (const f of kept ?? []) w.__raf(f);
    // (The frame already asked for is drawn yet.)
    else return new Promise<void>((on) => w.__raf!(() => w.__raf!(() => on())));
  }, hold);
}

async function firstCard(page: Page): Promise<void> {
  await settings(page, {
    ...{ reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near', installOffered: true },
    autoGraphics: 'phone',
  });
  await page.goto('./?new=1&name=Quick&difficulty=normal&tutorial=1&seed=phone');
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await expect(page.getByTestId('tutorial')).toHaveAttribute('data-step', 'welcome', { timeout: 60_000 });
  await page.waitForFunction(() => !document.querySelector('.arriving'));
}
const middle = async (page: Page, id: string): Promise<Pt> => {
  const b = (await page.getByTestId(id).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** The mark at the highway's end, and the spot a hundred metres on, on the screen now. */
const ends = async (page: Page, z: number) =>
  [await screen(page, 24, z), await screen(page, 130, z)] as const;

test.use({ ...phone.use, serviceWorkers: 'block', actionTimeout: 30_000 });
test.beforeEach(({ page }) => insets(page, phone.insets));
closeContextsAfterEach();

test('drawn while the view is still on its way to the mark: the road is the one that was drawn', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await firstCard(page);
  const z = (await state(page)).highwayZ;
  const [next, road] = [await middle(page, 'tutorial-next'), await middle(page, 'tool-road')];
  const was = await screen(page, 24, z);
  const send = await touches(page);
  await page.touchscreen.tap(next.x, next.y);
  await page.touchscreen.tap(road.x, road.y);
  // (The view has set off, and the mark has come out from under the tutorial's card: a finger that comes down within
  // a few pixels of it presses the card, as the browser has it, and draws nothing.)
  await page.waitForFunction(
    ([x, y, z]) => {
      const p = window.__game!.worldToScreen(24, z!);
      const card = document.querySelector('[data-testid="tutorial"]')?.getBoundingClientRect();
      const clear = !card || p.y > card.bottom + 12 || p.x > card.right + 12;
      return clear && Math.hypot(p.x - x!, p.y - y!) > 3;
    },
    [was.x, was.y, z],
    { polling: 'raf' },
  );
  // (Pressed right on the mark: it is read off a picture that waits.)
  await holdFrames(page, true);
  const [a, b] = await ends(page, z);
  await page.evaluate(() =>
    addEventListener('pointerdown', (e) => (document.body.dataset.hit = (e.target as Element).tagName), {
      capture: true,
      once: true,
    }),
  );
  await send('touchStart', [{ ...a, id: 1 }]);
  expect(await page.evaluate(() => document.body.dataset.hit)).toBe('CANVAS');
  await holdFrames(page, false);
  await frames(page, 2);
  const under = await screen(page, 24, z);
  for (const t of [0.3, 0.6, 1]) {
    await send('touchMove', [between(a, b, t)]);
    await frames(page, 2);
  }
  // The map stood still under the finger.
  const then = await screen(page, 24, z);
  expect(Math.hypot(then.x - under.x, then.y - under.y)).toBeLessThan(1);
  await send('touchEnd', []);
  await expect(question(page)).toBeVisible();
  // (Some hundred metres of street: $10 each. It had come to $192, or to nothing.)
  const cost = Number((await question(page).textContent())!.match(/\$([\d,]+)/)![1]!.replace(',', ''));
  expect(cost).toBeGreaterThan(700);
  errs.check();
});

test('in whatever order the city answers, the page draws and the finger moves', async ({ page }) => {
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  await firstCard(page);
  const z = (await state(page)).highwayZ;
  await page.getByTestId('tutorial-next').tap();
  await page.getByTestId('tool-road').tap();
  let [a, b] = await ends(page, z);
  await expect(async () => {
    const was = a;
    [a, b] = await ends(page, z);
    expect(Math.hypot(a.x - was.x, a.y - was.y)).toBeLessThan(0.5);
  }).toPass({ timeout: 30_000, intervals: [400] });
  const send = await touches(page);
  const steps = [
    () => send('touchStart', [{ ...a, id: 1 }]),
    () => send('touchMove', [between(a, b, 0.3)]),
    async () => {
      for (const t of [0.7, 1]) await send('touchMove', [between(a, b, t)]);
    },
    () => send('touchEnd', []),
    () => page.waitForTimeout(250),
  ];
  const holds = { city: holdSim, frames: holdFrames };
  for (const what of ['city', 'frames'] as const)
    for (let from = 0; from < steps.length; from++)
      for (let to = from + 1; to <= steps.length; to++) {
        for (const [k, step] of steps.entries()) {
          if (k === from) await holds[what](page, true);
          if (k === to) await holds[what](page, false);
          await step();
        }
        await holds[what](page, false);
        await expect(question(page), `${what} held from step ${from} to ${to}`).toHaveText(PRICE);
        await page.getByTestId('tool-question-no').tap();
        await expect(question(page)).toHaveCount(0);
      }

  // Nothing seemed to happen, so the finger is back: while the city still counts, and just as the question comes.
  const draw = async () => {
    for (const step of steps.slice(0, 4)) await step();
  };
  await holdSim(page, true);
  await draw();
  await draw();
  await holdSim(page, false);
  await expect(question(page)).toHaveText(PRICE);
  await page.getByTestId('tool-question-no').tap();
  await expect(question(page)).toHaveCount(0);

  // Its start tapped, the end slid to.
  await send('touchStart', [{ ...a, id: 1 }]);
  await send('touchEnd', []);
  await page.waitForTimeout(500);
  await draw();
  await expect(question(page)).toHaveText(PRICE);
  await page.getByTestId('tool-question-yes').tap();
  await expect(page.getByTestId('tutorial')).toHaveAttribute('data-step', 'homes', { timeout: 30_000 });
  errs.check();
});
