import { expect, test, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone, touches } from './phone';
import { settings } from './ui';

/**
 * What a round of the game on the owner's iPhone, held sideways, found (docs/plans/iphone-round.md): fingers the phone
 * takes away without a word, the photo its share sheet refused, and cards that stood on each other or past the glass.
 */
closeContextsAfterEach();
const held = ownersPhone('landscape');
const upright = ownersPhone('portrait');

const now = (page: Page) => page.evaluate(() => window.__game!.street.now());

/** A straight street, and down into it as a person. */
async function downTheStreet(page: Page): Promise<void> {
  await insets(page, held.insets);
  await settings(page, {
    ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
  });
  await openGame(page, '&seed=together&preset=river');
  await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    const points = [
      { x: 24, z },
      { x: 504, z },
    ];
    await g.dispatch({ type: 'buildRoad', road: 'street', points });
    await g.street.goDown({ x: 200, z });
  });
  await expect.poll(async () => (await now(page))?.phase, { timeout: 60_000 }).toBe('on');
}

/** One finger on the street's glass as the page hears of it, which may never hear of its going. */
const finger = (page: Page, type: string, pointerId: number, x: number, y: number) =>
  page.evaluate(
    ([type, pointerId, clientX, clientY]) => {
      const e = { pointerId, clientX, clientY, pointerType: 'touch', isPrimary: true, bubbles: true };
      document.querySelector('[data-testid="street-pad"]')!.dispatchEvent(new PointerEvent(type, e));
    },
    [type, pointerId, x, y] as const,
  );

test.describe('alone, sideways', () => {
  test.use({ ...held.use, serviceWorkers: 'block' });

  test('a thumb the phone took away is forgotten: the next one walks', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await downTheStreet(page);
    const speed = async () => (await now(page))!.speed;
    await finger(page, 'pointerdown', 71, 150, 300);
    await finger(page, 'pointermove', 71, 150, 250);
    await expect.poll(speed).toBeGreaterThan(1);
    // Something of the phone's own comes up, and the thumb goes without a word.
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect.poll(speed).toBeLessThan(0.1);
    await finger(page, 'pointerdown', 72, 160, 300);
    await finger(page, 'pointermove', 72, 160, 250);
    await expect.poll(speed).toBeGreaterThan(1);
    await finger(page, 'pointerup', 72, 160, 250);
    await expect.poll(speed).toBeLessThan(0.1);
    errs.check();
  });

  test('the photo is taken as the finger comes down, and handed to the phone once it is up', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await page.addInitScript(() => {
      const w = window as unknown as { pictures: number; shared: boolean[] };
      Object.assign(w, { pictures: 0, shared: [] });
      const toBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (then, ...how) {
        toBlob.call(this, (b) => (then(b), w.pictures++), ...how);
      };
      const down = () => !!document.querySelector('[data-testid="street-photo"][data-on]');
      const share = async () => void w.shared.push(down());
      Object.defineProperties(navigator, { canShare: { value: () => true }, share: { value: share } });
    });
    await downTheStreet(page);
    const got = () => page.evaluate(() => (window as unknown as { shared: boolean[] }).shared);
    const pictures = () => page.evaluate(() => (window as unknown as { pictures: number }).pictures);
    const before = await pictures();
    const b = (await page.getByTestId('street-photo').boundingBox())!;
    const on = { id: 1, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const send = await touches(page);
    await send('touchStart', [on]);
    await expect.poll(pictures, 'taken at once').toBeGreaterThan(before);
    await page.evaluate(() => window.__game!.waitFrames(6));
    expect(await got(), 'an iPhone opens nothing for a finger still on the glass').toEqual([]);
    await send('touchEnd', []);
    await expect.poll(got).toEqual([false]);
    errs.check();
  });

  test('the menu: a notice beside Play and not on it, and the way to install put away by a tap', async ({
    page,
  }) => {
    test.setTimeout(200_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    await settings(page, { quality: 'phone', reportsNotice: false });
    await page.goto('./');
    await expect(page.getByTestId('main-play')).toBeVisible({ timeout: 90_000 });
    await page.evaluate(() =>
      window
        .__game!.street.game()
        .toast('Graphics set to Phone for this device (a phone). Change them any time in Settings.'),
    );
    const said = (await page.getByTestId('toast').filter({ hasText: 'Graphics set' }).boundingBox())!;
    const play = (await page.getByTestId('main-play').boundingBox())!;
    expect(said.x + said.width).toBeLessThanOrEqual(play.x);

    const ok = (await page.getByTestId('reports-notice-ok').boundingBox())!;
    const tapOk = () => page.touchscreen.tap(ok.x + ok.width / 2, ok.y + ok.height / 2);
    await page.getByTestId('main-install').tap();
    const steps = page.getByTestId('install-note');
    await expect(steps).toContainText('Add to Home Screen');
    await tapOk();
    await expect(steps).toHaveCount(0);
    await tapOk();
    await expect(page.getByTestId('reports-notice')).toHaveCount(0);
    // Its own button still opens it and puts it away.
    for (const n of [1, 0]) {
      await page.getByTestId('main-install').tap();
      await expect(steps).toHaveCount(n);
    }
    errs.check();
  });
});

test.describe('turned upright and back', () => {
  test.use({ ...held.use, serviceWorkers: 'block' });

  test('the builder’s first cards are as they were', async ({ page }) => {
    test.setTimeout(200_000);
    const errs = watchErrors(page);
    await settings(page, { quality: 'phone', reportsNotice: true });
    await page.goto('./');
    await page.getByTestId('main-create').tap({ timeout: 90_000 });
    await page.getByText('Build your own').tap();
    const card = page.getByTestId('builder-surprise-new');
    await expect(card).toBeVisible({ timeout: 60_000 });
    // (The card, its picture and its name: Safari kept the picture as wide as it had been upright.)
    const sizes = () =>
      card.evaluate((c) =>
        [c, ...c.children].map((e) => {
          const b = e.getBoundingClientRect();
          return [Math.round(b.width), Math.round(b.height)];
        }),
      );
    const before = await sizes();
    await page.setViewportSize(upright.use.viewport);
    await expect.poll(sizes).not.toEqual(before);
    await page.setViewportSize(held.use.viewport);
    await expect.poll(sizes).toEqual(before);
    errs.check();
  });
});

test('a friend’s city, the first time: one card with its button in reach, and a name of one’s own', async ({
  browser,
}) => {
  test.setTimeout(400_000);
  const player = async (phone: typeof held) => {
    const page = await (await newContext(browser, { ...phone.use, serviceWorkers: 'block' })).newPage();
    await insets(page, phone.insets);
    const plain = { quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true };
    await settings(page, { ...plain, tips: true });
    return page;
  };
  const ada = await player(upright);
  const errs = [watchErrors(ada)];
  await ada.goto('./?paused=1&seed=iphone&name=Sharewell');
  await ada.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  const net = (p: Page) => p.evaluate(() => window.__game?.getNet() ?? null);
  await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
  // (Told of the room before it knew whose it was, whoever made it had the card for those who join.)
  await expect(ada.getByTestId('room-panel')).toBeVisible();
  await expect(ada.getByTestId('room-intro')).toHaveCount(0);
  // Asked for from the room's panel, it comes, and the panel makes way for it.
  await ada.getByTestId('room-intro-open').tap();
  await expect(ada.getByTestId('room-intro')).toContainText('You’re the host');
  await expect(ada.getByTestId('room-panel')).toHaveCount(0);
  await expect(ada.getByTestId('room-intro-ok')).toBeInViewport({ ratio: 1 });
  await nothingCovered(ada, 'the card, asked for, upright');
  await ada.getByTestId('room-intro-ok').tap();
  await expect(ada.getByTestId('room-intro')).toHaveCount(0);

  const mia = await player(held);
  errs.push(watchErrors(mia));
  await mia.goto(`./?join=${(await net(ada))!.code}`);
  // The name the game suggests goes as she types hers.
  await mia.getByTestId('join-name-input').tap();
  await mia.keyboard.type('Mia');
  await expect(mia.getByTestId('join-name-go')).toHaveText('Join as Mia');
  await mia.getByTestId('join-name-go').tap();
  const card = mia.getByTestId('room-intro');
  const gotIt = mia.getByTestId('room-intro-ok');
  await expect(card).toBeVisible({ timeout: 90_000 });
  await expect(gotIt).toBeInViewport({ ratio: 1 });
  await expect(mia.getByTestId('tip')).toHaveCount(0);
  await nothingCovered(mia, 'the card on how rooms work');
  if (process.env.PICS) await mia.screenshot({ path: `${process.env.PICS}/room-card.png`, scale: 'css' });
  await gotIt.tap();
  await expect(card).toHaveCount(0);
  for (const e of errs) e.check();
});
