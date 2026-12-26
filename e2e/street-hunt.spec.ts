import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { clickMain, watchErrors } from './helpers';
import { insets, ownersPhone, touches } from './phone';
import { frames, settings } from './ui';

/**
 * What playing the street with two thumbs turned up (docs/plans/street-hunt.md), on the owner's phone held sideways with
 * Safari's bars on show. A phone makes a click of the first finger's tap only: the other thumb's is the game's to see to.
 */
const town = readFileSync('Saves/Ashton.citybloom');
const phone = ownersPhone('landscape', 'bars');
test.use({ ...phone.use, serviceWorkers: 'block' });

const now = (page: Page) => page.evaluate(() => window.__game!.street.now());
const pedals = (page: Page) =>
  page.evaluate(() => ({ ...window.__game!.street.game().street!.controls.pedals }));
const middle = async (page: Page, id: string) => {
  const b = (await page.getByTestId(id).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** Ashton out of a file, and down into its streets. */
async function down(page: Page): Promise<void> {
  await insets(page, phone.insets);
  await settings(page, {
    ...{ quality: 'phone', shadows: false, drawDistance: 'near', reportsNotice: true, streetCard: true },
  });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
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
  await frames(page, 4);
  await page.evaluate(() => window.__game!.street.goDown({ x: 257, z: 1401 }));
  await page.waitForFunction(() => window.__game!.street.now()?.phase === 'on', null, { timeout: 60_000 });
}

test('two thumbs: every button answers the second one, and nothing stays pressed', async ({ page }) => {
  test.setTimeout(400_000);
  const errs = watchErrors(page);
  await down(page);

  const send = await touches(page);
  const thumb = { id: 1, x: 150, y: 230 };
  /** The other thumb taps it while the first stays where it is. */
  const second = async (id: string) => {
    const at = { id: 2, ...(await middle(page, id)) };
    await send('touchStart', [thumb, at]);
    await send('touchEnd', [at]);
  };

  // Walking, the other thumb opens the jobs and shuts them.
  await send('touchStart', [thumb]);
  await send('touchMove', [{ ...thumb, y: 190 }]);
  thumb.y = 190;
  await second('jobs-open');
  await expect(page.getByTestId('jobs-list')).toBeVisible();
  // (All four of them fit the short window.)
  const last = (await page.getByTestId('jobs-chase').boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await second('jobs-open');
  await expect(page.getByTestId('jobs-list')).toHaveCount(0);
  await send('touchEnd', [thumb]);

  // Go held as the other hand hops out: it is let go of, and the next car waits for its driver.
  await page.evaluate(() => window.__game!.street.drive('taxi'));
  await expect(page.getByTestId('street-go')).toBeVisible();
  // (Once they sit: nobody hops out while they hop in.)
  await page.waitForFunction(() => !(window.__game!.street.game().street as unknown as { hop: unknown }).hop);
  const go = { id: 3, ...(await middle(page, 'street-go')) };
  const out = { id: 4, ...(await middle(page, 'street-act')) };
  await send('touchStart', [go]);
  // (Before it goes too fast for that.)
  await send('touchStart', [go, out]);
  await send('touchEnd', [out]);
  await expect.poll(async () => (await now(page))!.doing).not.toBe('drive');
  await expect(page.getByTestId('street-go')).toHaveCount(0);
  expect(await pedals(page)).toEqual({ go: false, brake: false });
  await send('touchEnd', [go]);

  // The one left in the lane is gone soon after they sit in another right behind it: nothing else would ever move it.
  const [lane, on] = await page.evaluate(() => {
    const { spot } = window.__game!.street;
    const [a, b] = [spot(4, 30, 'lane'), spot(4, 39, 'lane')];
    const heading = Math.atan2(b.z - a.z, b.x - a.x);
    return [
      { x: a.x, z: a.z, heading },
      { x: b.x, z: b.z, heading },
    ] as const;
  });
  await page.evaluate((at) => window.__game!.street.drive('fire', at), on);
  const sits = () =>
    page.waitForFunction(() => !(window.__game!.street.game().street as unknown as { hop: unknown }).hop);
  await sits();
  await page.getByTestId('street-act').tap();
  await expect.poll(async () => (await now(page))!.doing).not.toBe('drive');
  const leftOnes = () => page.evaluate(() => window.__game!.street.game().street!.left.map((c) => c.model));
  expect(await leftOnes()).toContain('fire');
  await page.evaluate((at) => window.__game!.street.drive('taxi', at), lane);
  await expect.poll(leftOnes).not.toContain('fire');

  // A job's card at its end: Done and Again are in the short window whole.
  await page.evaluate(() => window.__game!.street.takeJob('taxi'));
  await expect(page.getByTestId('jobs-stop')).toBeVisible();
  await page.evaluate(() => {
    const jobs = window
      .__game!.street.game()
      .street!.parts.find((p) => (p as { name?: string }).name === 'jobs') as unknown as {
      job: { result: unknown };
    };
    const lines = ['Fare', 'Quick', 'Smooth', 'Tip'].map((label) => ({ label, coins: 20 }));
    jobs.job.result = {
      ...{ kind: 'taxi', won: true, title: 'Rowan is there!', words: '“What a lovely drive!”' },
      ...{ lines, coins: 80, stars: 3 },
    };
  });
  for (const id of ['jobs-done', 'jobs-again']) {
    await expect(page.getByTestId(id)).toBeVisible();
    const at = await middle(page, id);
    const [hit, box] = [
      await page.evaluate(
        (p) => document.elementFromPoint(p.x, p.y)?.closest('[data-testid]')?.getAttribute('data-testid'),
        at,
      ),
      (await page.getByTestId(id).boundingBox())!,
    ];
    expect(hit).toBe(id);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height - phone.insets.bottom);
  }
  await send('touchStart', [thumb]);
  await second('jobs-done');
  await expect(page.getByTestId('jobs-done')).toHaveCount(0);

  // And up to the city, a thumb still on the stick.
  await second('street-up');
  await page.waitForFunction(() => !window.__game!.street.now(), null, { timeout: 30_000 });
  await send('touchEnd', [thumb]);
  errs.check();
});

test('a clinic that goes up round them sets them down beside it: on foot, and as they hop out of a car', async ({
  page,
}) => {
  test.setTimeout(400_000);
  const errs = watchErrors(page);
  await down(page);
  const clinic = await page.evaluate(() => {
    const c = window.__game!.getCivics().find((c) => c.def === 'clinic')!;
    return { id: c.id, x: c.x, z: c.z };
  });
  const away = async () => {
    const s = (await now(page))!;
    return Math.hypot(s.x - clinic.x, s.z - clinic.z);
  };
  /** Cleared, they stand where it was, and it comes back. */
  const round = async () => {
    const clear = { type: 'bulldoze', target: { kind: 'civic', id: clinic.id } } as const;
    expect(await page.evaluate((c) => window.__game!.dispatch(c).then((r) => r.ok), clear)).toBe(true);
    await page.evaluate((c) => window.__game!.street.put(c.x, c.z, 0), clinic);
    await expect.poll(away).toBeLessThan(1);
    // (So long that they know the place is empty.)
    await frames(page, 6);
    expect(await page.evaluate(() => window.__game!.dispatch({ type: 'undo' }).then((r) => r.ok))).toBe(true);
  };
  const told = page.getByText('Out of the way, something new stands here!');
  await round();
  await expect(told).toBeVisible({ timeout: 60_000 });
  expect(await away()).toBeGreaterThan(5);
  // In a car they stay as long as they like; out of it they are out of the clinic too.
  await expect(told).toHaveCount(0, { timeout: 60_000 });
  await page.evaluate(() => window.__game!.street.drive('taxi'));
  await expect(page.getByTestId('street-go')).toBeVisible();
  await page.waitForFunction(() => !(window.__game!.street.game().street as unknown as { hop: unknown }).hop);
  await round();
  await frames(page, 100);
  expect(await away()).toBeLessThan(3);
  await page.getByTestId('street-act').tap();
  await expect(told).toBeVisible({ timeout: 60_000 });
  expect(await away()).toBeGreaterThan(5);
  errs.check();
});
