import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, openGame, watchErrors } from './helpers';
import { fingers, insets, nothingCovered, ownersPhone } from './phone';
import { frames } from './ui';

/**
 * The front seat of a coaster (docs/plans/theme-park.md, step 4): from its card by one thumb on an iPhone held
 * sideways, both hands up and down again, a look round, the photo from the way down, once more and off; and on a laptop
 * from the street, with keys, through the park's own gate.
 */
const park = (page: Page) => page.evaluate(() => window.__game!.getPark());
const seat = async (page: Page) => (await park(page)).seat;
const phase = async (page: Page) => (await seat(page))?.phase ?? null;

/** A park with Grandad's Dipper in it, in a small town of its own; the coaster's number. */
async function dipper(page: Page, touch: boolean): Promise<number> {
  await openGame(page, '&seed=park&preset=river');
  await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  });
  await buildTownViaApi(page);
  const press = (id: string) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  await press(touch ? 'tool-build' : 'tool-parks');
  await press('tool-park');
  if (touch) await press('park-gate');
  else {
    // Along the avenue until the gate has room.
    await expect
      .poll(async () => {
        for (let x = 420; x < 900; x += 60) {
          await page.mouse.move(x, 330);
          await frames(page, 4);
          const g = (await park(page)).tool?.gate;
          if (g?.ok) return true;
        }
        return false;
      })
      .toBe(true);
    await page.mouse.down();
    await page.mouse.up();
  }
  await expect.poll(async () => (await park(page)).things.length).toBe(1);
  await press('park-tab-coasters');
  await press('park-dipper');
  const more = page.getByTestId('tool-question-yes');
  await expect.poll(async () => (await more.isVisible()) || !!(await park(page)).tool?.said?.ok).toBe(true);
  if (await more.isVisible()) await press('tool-question-yes');
  await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
  await press('park-build');
  await expect.poll(async () => (await park(page)).things.length).toBe(2);
  await expect.poll(async () => (await park(page)).drawn.waiting).toBe(false);
  await press('tool-select');
  return (await park(page)).things.find((t) => t.kind === 'coaster')!.id;
}

/** On to so many seconds into the round, and on from there. */
async function skip(page: Page, t: number): Promise<void> {
  await page.evaluate((t) => window.__game!.seatAt(t), t);
  await expect.poll(async () => (await seat(page))?.t).toBeCloseTo(t, 3);
  await page.evaluate(() => window.__game!.seatAt(null));
}

/** The card at the end is whole, and as far from the left as from the right (come to rest, with its photo in it). */
async function wholeCard(page: Page): Promise<void> {
  const card = page.getByTestId('seat-home');
  const img = page.getByTestId('seat-photo');
  await expect
    .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth))
    .toBeGreaterThan(900);
  await expect.poll(() => card.evaluate((c) => c.getAnimations().every((a) => a.playState === 'finished'))).toBe(true); // prettier-ignore
  await expect(card).toBeInViewport({ ratio: 1 });
  for (const id of ['seat-photo', 'seat-again', 'seat-off'])
    await expect(page.getByTestId(id), id).toBeInViewport({ ratio: 1 });
  const { left, right } = await card.evaluate((c) => {
    const b = c.getBoundingClientRect();
    return { left: b.left, right: innerWidth - b.right };
  });
  expect(Math.abs(left - right)).toBeLessThan(3);
  // And painted there: once it stood half off a laptop's screen while the page had it in the middle. So the yellow of
  // Again! is looked for in a picture, at both ends of where the button should be.
  const box = (await page.getByTestId('seat-again').boundingBox())!;
  const png = (await page.screenshot()).toString('base64');
  const seen = await page.evaluate(
    async ({ png, box }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const c = document.createElement('canvas');
      [c.width, c.height] = [img.width, img.height];
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const k = img.width / innerWidth;
      return [0.12, 0.88].map(
        (u) =>
        [...ctx.getImageData(Math.round((box.x + box.width * u) * k), Math.round((box.y + box.height / 2) * k), 1, 1).data].slice(0, 3), // prettier-ignore
      );
    },
    { png, box },
  );
  for (const [r, g, b] of seen) {
    expect(r, `${seen}`).toBeGreaterThan(200);
    expect(g, `${seen}`).toBeGreaterThan(160);
    expect(b, `${seen}`).toBeLessThan(150);
  }
}

test.describe('on an iPhone held sideways', () => {
  const held = ownersPhone('landscape');
  test.use(held.use);

  test('ride it from its card: hands up, a look round, the photo, again, and off', async ({ page }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    const id = await dipper(page, true);
    const f = await fingers(page);
    await page.evaluate((id) => window.__game!.pickPark(id), id);
    // On show without a scroll: it is the best thing on the card.
    await expect(page.getByTestId('park-ride')).toBeInViewport({ ratio: 1 });
    const before = await page.evaluate(() => window.__game!.getCamera());
    await page.getByTestId('park-ride').tap();
    await expect(page.getByTestId('seat-out')).toBeVisible();
    await expect.poll(() => phase(page)).toBe('on');
    await expect(page.getByTestId('tool-select')).toHaveCount(0);
    await nothingCovered(page, 'the front seat');

    // A tap keeps both hands up until the next one; held, they are up as long as the thumb is.
    const hands = page.getByTestId('seat-hands');
    await hands.tap();
    await expect(hands).toHaveAttribute('aria-pressed', 'true');
    await hands.tap();
    await expect(hands).toHaveAttribute('aria-pressed', 'false');
    const b = (await hands.boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(44);
    const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const holding = f.hold(at, 900);
    await expect(hands).toHaveAttribute('aria-pressed', 'true');
    await holding;
    await expect(hands).toHaveAttribute('aria-pressed', 'false');

    // A finger on the view turns their head, and it comes back by itself.
    await f.drag([{ x: 300, y: 180 }, { x: 420, y: 180 }], 6); // prettier-ignore
    expect((await seat(page))!.head).toBeGreaterThan(0.1);
    await expect.poll(async () => Math.abs((await seat(page))!.head)).toBeLessThan(0.02);

    // Over the edge with both hands up: the camera by the track goes off.
    await hands.tap();
    const { photoAt, seconds } = (await seat(page))!;
    expect(photoAt).toBeGreaterThan(5);
    await skip(page, photoAt - 0.6);
    await expect.poll(async () => (await seat(page))!.photo).toBe(true);
    await skip(page, seconds - 1);
    await expect.poll(() => phase(page)).toBe('home');
    const photo = page.getByTestId('seat-photo');
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(900);
    await nothingCovered(page, 'back in the station');
    await wholeCard(page);

    // Once more, and off in the middle of it: the map as it was.
    await page.getByTestId('seat-again').tap();
    await expect.poll(() => phase(page)).toBe('on');
    expect((await seat(page))!.photo).toBe(false);
    await page.getByTestId('seat-out').tap();
    await expect.poll(() => phase(page)).toBe(null);
    await expect(page.getByTestId('seat')).toHaveCount(0);
    await expect(page.getByTestId('tool-select')).toBeVisible();
    const after = await page.evaluate(() => window.__game!.getCamera());
    for (const k of ['x', 'z', 'distance', 'yaw', 'tilt'] as const)
      expect(after[k], k).toBeCloseTo(before[k], 1);
    // Their own train is gone, and the park's goes round again.
    await expect.poll(async () => (await park(page)).drawn.trains).toBe(1);
    errs.check();
  });
});

test('from the street, by keys: through the gate, along to the station, on, off and on foot again', async ({
  page,
}) => {
  test.setTimeout(400_000);
  const errs = watchErrors(page);
  const id = await dipper(page, false);
  const street = () => page.evaluate(() => window.__game!.street.now());
  const gate = await page.evaluate(() => window.__game!.getPark().then((p) => p.gateway));
  await page.evaluate((g) => void window.__game!.street.goDown(g), gate!.out);
  await expect.poll(async () => (await street())?.phase).toBe('on');
  const card = page.getByTestId('street-card-go');
  if (await card.isVisible()) await card.click();
  // Outside the gate, facing it: nothing in the way of walking in.
  await page.evaluate((g) => window.__game!.street.put(g.out.x, g.out.z, g.heading), gate!);
  const from = (await street())!;
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => {
      const s = (await street())!;
      return Math.hypot(s.x - from.x, s.z - from.z);
    })
    .toBeGreaterThan(gate!.through);
  await page.keyboard.up('KeyW');
  // Straight at one of its towers they are stopped: the park stands in the way of whoever walks.
  const aside = {
    x: gate!.out.x - Math.sin(gate!.heading) * 5.7,
    z: gate!.out.z + Math.cos(gate!.heading) * 5.7,
  };
  await page.evaluate(
    ([x, z, h]) => window.__game!.street.put(x!, z!, h!),
    [aside.x, aside.z, gate!.heading],
  );
  await page.keyboard.down('KeyW');
  let last = (await street())!;
  for (let k = 0, still = 0; k < 60 && still < 2; k++) {
    await page.evaluate(() => window.__game!.waitFrames(10));
    const s = (await street())!;
    still = Math.hypot(s.x - last.x, s.z - last.z) < 0.02 ? still + 1 : 0;
    last = s;
  }
  await page.keyboard.up('KeyW');
  expect(Math.hypot(last.x - aside.x, last.z - aside.z)).toBeLessThan(gate!.through);
  // By the station there is a button for it.
  const at = await page.evaluate(
    (id) => window.__game!.getPark().then((p) => p.stations.find((s) => s.id === id)!),
    id,
  );
  await page.evaluate((s) => window.__game!.street.put(s.x, s.z, 0), at);
  await expect(page.getByTestId('street-offer')).toContainText('Ride it!');
  await expect(page.getByTestId('street-offer')).toContainText('Grandad’s Dipper');
  const stood = (await street())!;
  await page.getByTestId('street-offer').click();
  await expect.poll(() => phase(page)).toBe('on');
  await expect(page.getByTestId('street')).toHaveCount(0);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await seat(page))!.hands).toBe(true);
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await seat(page))!.head).toBeGreaterThan(0.3);
  await page.keyboard.up('ArrowRight');
  // Home with the photo, which is large on a wide screen: all of its card is on the screen, in the middle.
  const { photoAt, seconds } = (await seat(page))!;
  await skip(page, photoAt - 0.6);
  await expect.poll(async () => (await seat(page))!.photo).toBe(true);
  await skip(page, seconds - 1);
  await expect.poll(() => phase(page)).toBe('home');
  await wholeCard(page);
  await page.getByTestId('seat-again').click();
  await expect.poll(() => phase(page)).toBe('on');
  // Escape is off the ride, not up out of the street.
  await page.keyboard.press('Escape');
  await expect.poll(() => phase(page)).toBe(null);
  await expect(page.getByTestId('street')).toBeVisible();
  const back = (await street())!;
  expect(back.phase).toBe('on');
  expect(Math.hypot(back.x - stood.x, back.z - stood.z)).toBeLessThan(0.5);
  // Taken away under them: off at once, and told why where they are.
  await page.getByTestId('street-offer').click();
  await expect.poll(() => phase(page)).toBe('on');
  await page.evaluate((id) => window.__game!.dispatch({ type: 'removeRide', id }), id);
  await expect.poll(() => phase(page)).toBe(null);
  await expect(page.getByTestId('street')).toContainText('Somebody is at work on this coaster');
  await page.keyboard.press('Escape');
  await expect.poll(street).toBe(null);
  errs.check();
});
