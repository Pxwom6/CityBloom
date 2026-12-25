import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, openGame, watchErrors } from './helpers';
import { fingers, insets, nothingCovered, ownersPhone } from './phone';
import { frames, screen, settledHint } from './ui';

/**
 * The theme park (docs/plans/theme-park.md) as it is played: by one thumb on an iPhone held sideways, from the gate to
 * a coaster, a path drawn with a finger, more field, the ticket price, undo, and the same park after a reload; and with
 * a mouse and keys on a laptop, the spade with it.
 */
const park = (page: Page) => page.evaluate(() => window.__game!.getPark());
const price = (p: Awaited<ReturnType<typeof park>>) => p.things.find((t) => t.kind === 'gate')?.price;
const things = async (page: Page) => (await park(page)).things.length;
/** Where a spot of the park's own metres is on the screen, once the camera is still. */
const spot = (page: Page, u: number, v: number) =>
  page.evaluate(([u, v]) => window.__game!.parkToScreen(u!, v!)!, [u, v]);

/** A town with an avenue and money, and nothing in the way of building anything. */
async function town(page: Page): Promise<void> {
  await openGame(page, '&seed=park&preset=river');
  await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  });
  await buildTownViaApi(page);
}

test.describe('on an iPhone held sideways', () => {
  const held = ownersPhone('landscape');
  test.use(held.use);

  test('a park from its gate to its price, by one thumb', async ({ page }) => {
    test.setTimeout(400_000);
    const errs = watchErrors(page);
    await insets(page, held.insets);
    await town(page);
    const f = await fingers(page);
    const tap = (id: string) => page.getByTestId(id).tap();

    // The gate: a first place for it is offered at once, and one tap builds it.
    await tap('tool-build');
    await tap('tool-park');
    await expect(page.getByTestId('park-say')).toContainText('Your park here?');
    await nothingCovered(page, 'the gate’s row');
    await tap('park-gate');
    await expect.poll(() => things(page)).toBe(1);
    await expect(page.getByTestId('park-me')).toBeVisible();
    await nothingCovered(page, 'the park’s row');

    // A carousel: offered where people can get to it, dragged somewhere else, turned, built.
    await tap('park-carousel');
    await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
    const first = (await park(page)).tool!;
    expect(first.said!.joined).toBe(true);
    await expect(page.getByTestId('park-build')).toContainText('$18,');
    await nothingCovered(page, 'something in hand');
    await expect.poll(async () => (await park(page)).drawn.waiting).toBe(false);
    await frames(page, 3);
    const from = await spot(page, first.hand!.u, first.hand!.v);
    const to = await spot(page, first.hand!.u, first.hand!.v + 16);
    await f.drag([from, to], 10);
    await expect.poll(async () => (await park(page)).tool!.hand!.v).toBeGreaterThan(first.hand!.v);
    await tap('park-turn');
    await expect.poll(async () => (await park(page)).tool!.hand!.turn).toBe((first.hand!.turn + 1) % 4);
    await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
    await tap('park-build');
    await expect.poll(() => things(page)).toBe(2);

    // A coaster placed whole; if there is no room for it, the park offers to grow.
    await tap('park-tab-coasters');
    await tap('park-caterpillar');
    await expect
      .poll(
        async () => !!(await park(page)).tool?.said || (await page.getByTestId('tool-question').isVisible()),
      )
      .toBe(true);
    if (await page.getByTestId('tool-question').isVisible()) await tap('tool-question-yes');
    await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
    await tap('park-build');
    await expect.poll(() => things(page)).toBe(3);
    await expect.poll(async () => (await park(page)).drawn.trains).toBe(1);
    await tap('park-tab-stalls');
    await tap('park-icecream');
    await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
    await tap('park-build');
    await expect.poll(() => things(page)).toBe(4);

    // A path drawn with a finger, and undone.
    await tap('park-tab-path');
    const free = await page.evaluate(async () => {
      const g = window.__game!;
      for (let b = 6; b < 19; b++)
        for (let a = -11; a < 7; a++) {
          const squares = [0, 1, 2, 3].map((k) => (b << 7) + a + k + 64);
          const at = [a * 4 + 2, (a + 3) * 4 + 2, b * 4 + 2] as const;
          const [p, q] = [g.parkToScreen(at[0], at[2])!, g.parkToScreen(at[1], at[2])!];
          const open = [p, q].every((s) => document.elementFromPoint(s.x, s.y)?.tagName === 'CANVAS');
          if (!open) continue;
          const r = await g.preview({ type: 'paintPath', on: true, squares });
          if (r.ok && r.cost === 80) return { p, q };
        }
      return null;
    });
    expect(free, 'somewhere free for a path').not.toBeNull();
    const paved = (await park(page)).paths;
    await f.drag([free!.p, free!.q], 12);
    await expect.poll(async () => (await park(page)).paths).toBeGreaterThan(paved + 2);
    await tap('tool-undo');
    await expect.poll(async () => (await park(page)).paths).toBe(paved);

    // The price: one more dollar, and what guests would say to it.
    await tap('park-me');
    await expect(page.getByTestId('park-name')).toBeVisible();
    await expect(page.getByTestId('park-price')).toHaveText('$5');
    await tap('park-price-slider-more');
    await expect(page.getByTestId('park-price')).toHaveText('$6');
    await expect.poll(async () => price(await park(page))).toBe(6);
    await nothingCovered(page, 'the park’s card');

    // Guests come, and they are drawn.
    await page.evaluate(() => window.__game!.advance(400));
    await expect.poll(async () => (await park(page)).report!.now.guests).toBeGreaterThan(0);
    await page.getByTestId('inspector').getByLabel('Close').tap();

    // The same park after the city is opened again.
    const kept = await park(page);
    await tap('menu-button');
    await tap('menu-save');
    await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
    await page.goto('./?load=quick&paused=1');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
    await expect.poll(async () => (await park(page)).drawn.things, { timeout: 60_000 }).toBe(4);
    const again = await park(page);
    expect(again.things).toEqual(kept.things);
    expect([again.land, again.paths]).toEqual([kept.land, kept.paths]);
    expect(price(again)).toBe(6);
    errs.check();
  });
});

test('with a mouse and keys on a laptop, and the spade', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await town(page);
  await page.getByTestId('tool-parks').click();
  await page.getByTestId('tool-park').click();
  await expect(page.getByTestId('park-say')).toContainText('starts with its gate');
  // The gate where the mouse is, beside the avenue.
  const place = await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    for (let x = 80; x < 500; x += 20)
      for (const dz of [-22, 22]) {
        const r = await g.preview({ type: 'buildPark', x, z: z + dz });
        if (r.ok && (r.info!.squares as number[]).length === 30) return { x, z: z + dz };
      }
    return null;
  });
  expect(place, 'somewhere for the gate').not.toBeNull();
  await page.evaluate((p) => window.__game!.setCamera({ ...p, distance: 380, yaw: 0, tilt: 0.3 }), place!);
  await frames(page, 3);
  const at = await screen(page, place!.x, place!.z);
  await page.mouse.move(at.x, at.y, { steps: 3 });
  await expect(page.getByTestId('park-gate')).toBeEnabled();
  await page.mouse.click(at.x, at.y);
  await expect.poll(() => things(page)).toBe(1);

  // A stall follows the mouse, R turns it, a click builds it and another is in hand; Escape puts that away.
  await page.getByTestId('park-tab-stalls').click();
  await page.getByTestId('park-popcorn').click();
  await expect.poll(async () => (await park(page)).tool?.hand?.kind).toBe('popcorn');
  const p = await spot(page, 26, 34);
  await page.mouse.move(p.x, p.y, { steps: 4 });
  await expect.poll(async () => (await park(page)).tool!.hand!.u).toBeGreaterThan(20);
  const turn = (await park(page)).tool!.hand!.turn;
  await page.keyboard.press('r');
  await expect.poll(async () => (await park(page)).tool!.hand!.turn).toBe((turn + 1) % 4);
  await expect.poll(async () => (await park(page)).tool?.said?.ok).toBe(true);
  await page.mouse.click(p.x, p.y);
  await expect.poll(() => things(page)).toBe(2);
  await expect.poll(async () => (await park(page)).tool?.hand?.kind).toBe('popcorn');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await park(page)).tool?.hand ?? null).toBeNull();

  // Its card, and the spade says what it would take away.
  const stall = (await park(page)).things.find((t) => t.kind === 'popcorn')!;
  await expect.poll(async () => (await park(page)).drawn.waiting).toBe(false);
  await frames(page, 3);
  await page.getByTestId('tool-select').click();
  const s = await spot(page, stall.u, stall.v);
  await page.mouse.click(s.x, s.y);
  await expect(page.getByTestId('inspector')).toContainText('Popcorn stall');
  await page.getByTestId('tool-bulldoze').click();
  await page.mouse.move(s.x + 1, s.y);
  await expect.poll(async () => (await settledHint(page)).text).toContain('popcorn stall');
  await page.mouse.click(s.x, s.y);
  await expect.poll(() => things(page)).toBe(1);
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => things(page)).toBe(2);
  errs.check();
});
