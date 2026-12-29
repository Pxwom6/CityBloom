import { expect, test, type Page } from '@playwright/test';
import { CITY_LIFE } from '../src/data/cityLife';
import { clickMain, watchErrors } from './helpers';
import { phone, phoneProblems } from './phone';
import { frames, screen, settings, untilHour } from './ui';

/**
 * Residents with names (City Life, feature 1): meeting a home's people and somebody in the street, following
 * them, their diaries through a few months, a save and a reload, finding them, and a home that goes. On a
 * laptop and on a phone, in a harbour town saved before City Life.
 */
const TOWN = 'Saves/legacy/v34-coast.citybloom';
test.skip(!CITY_LIFE.people, 'residents with names aren’t ready in this build');

async function openTown(page: Page, tap = false): Promise<void> {
  await settings(page, { reportsNotice: true });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, ...(tap ? { tap } : {}) });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(TOWN)]);
  await inTown(page);
  await untilHour(page, 11);
}

async function inTown(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
}

/** Save the city through the pause menu, and open that save on a fresh page. */
async function saveAndReopen(page: Page, tap = false): Promise<void> {
  const press = (id: string) => (tap ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  await press('menu-button');
  await press('pause-save');
  await press('save-new');
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
  const slot = await page.evaluate(() => window.__game!.getShell().slot);
  await page.goto(`./?load=${slot}`);
  await inTown(page);
}

const people = (page: Page) => page.evaluate(() => window.__game!.getPeople());

/** Play until people are out near the view, stop the clock, and pick one there is a clear line to. */
async function pickWalker(page: Page, press: (x: number, y: number) => Promise<void>): Promise<void> {
  let tries = 0;
  await expect(async () => {
    // (A notice that came up under the finger has opened what it is about: the sticker book lay over the whole street.)
    const open = page.locator('aside.panel').getByLabel('Close').first();
    if (await open.isVisible()) await open.dispatchEvent('click');
    await page.evaluate(() => window.__game!.setSpeed(1));
    await expect
      .poll(() => page.evaluate(() => window.__game!.getWalkers().length), { timeout: 30_000 })
      .toBeGreaterThan(3);
    // (Nobody in this street, or only behind the houses: a phone sees one side of one. Look where somebody is.)
    if (tries++)
      await page.evaluate((k) => {
        const walkers = window.__game!.getWalkers();
        const w = walkers[k % walkers.length]!;
        window.__game!.setCamera({ x: w.x, z: w.z });
      }, tries * 5);
    await page.evaluate(() => window.__game!.setSpeed(0));
    await frames(page, 2);
    const spots = await page.evaluate(() => {
      const g = window.__game!;
      return g.getWalkers().flatMap((w) => {
        const p = g.worldToScreen(w.x, w.z);
        // (On the map itself, not under a panel or a bar, and with nothing in front.)
        if (document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS') return [];
        const hit = g.pickAt(p.x, p.y);
        return hit?.kind === 'walker' ? [p] : [];
      });
    });
    expect(spots.length).toBeGreaterThan(0);
    await press(spots[0]!.x, spots[0]!.y);
    await expect(page.getByTestId('car-trip')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('person-name')).toBeVisible({ timeout: 5_000 });
    // (Not one who was on their own doorstep, and has gone in.)
    await expect(page.getByTestId('people-tags')).toBeAttached({ timeout: 3_000 });
  }).toPass({ timeout: 90_000 });
}

test('Meet a home and a passer-by, follow them, read what they write, save, and find them again', async ({
  page,
}) => {
  test.setTimeout(600_000);
  const errs = watchErrors(page);
  await openTown(page);

  // Nobody followed: an invitation, and a first introduction.
  await page.getByTestId('open-people').click();
  const panel = page.getByTestId('people-panel');
  await expect(panel).toContainText('Who lives here, then?');
  await page.getByTestId('people-introduce').click();
  const card = page.getByTestId('person-card');
  await expect(card).toBeVisible();
  await expect(page.getByTestId('home-people')).toBeVisible();
  const first = (await page.getByTestId('person-name').innerText()).trim();
  expect(first).toMatch(/^\S+ \S+$/);
  await expect(page.getByTestId('person-role')).toContainText(/^\d+ · /);
  await expect(page.getByTestId('person-mind')).not.toBeEmpty();
  await page.getByTestId('person-follow').click();
  await expect(page.getByTestId('people-count')).toHaveText('1 of 6');
  await expect(page.getByTestId('person-diary')).toBeVisible();

  // Somebody else in the same house.
  const other = page.locator('[data-testid="home-person"][aria-pressed="false"]').first();
  const label = (await other.getAttribute('aria-label'))!;
  await other.click();
  await expect(page.getByTestId('person-name')).toHaveText(label.split(',')[0]!);

  // Somebody walking by: who they are, and a name over their head.
  await pickWalker(page, (x, y) => page.mouse.click(x, y));
  const passer = (await page.getByTestId('person-name').innerText()).trim();
  await expect(page.getByTestId('people-tags')).toContainText(passer.split(' ')[0]!);
  // The name is theirs to click, whatever street is behind it.
  const tag = page
    .locator('.people-tag')
    .filter({ hasText: passer.split(' ')[0]! })
    .first();
  const over = (await tag.boundingBox())!;
  await page.mouse.click(over.x + over.width / 2, over.y + over.height / 2);
  await expect(page.getByTestId('person-name')).toHaveText(passer);
  await expect(page.getByTestId('car-trip')).toBeVisible();
  // They get where they are going while the player is still reading: their card stays, to be followed from.
  await page.evaluate(() => window.__game!.setSpeed(3));
  await expect(page.getByTestId('car-trip')).toHaveCount(0, { timeout: 90_000 });
  await page.evaluate(() => window.__game!.setSpeed(0));
  await expect(page.getByTestId('inspector')).toContainText('Arrived');
  await expect(page.getByTestId('person-name')).toHaveText(passer);
  const follow = page.getByTestId('person-follow');
  if (await follow.count()) await follow.click();
  await expect.poll(async () => (await people(page)).followed.length).toBe(passer === first ? 1 : 2);

  // Up to six, and no more.
  for (let k = 0; k < 12 && (await people(page)).followed.length < 6; k++) {
    await page.getByTestId('people-introduce').click();
    await expect(page.getByTestId('person-follow')).toBeVisible();
    const n = (await people(page)).followed.length;
    await page.getByTestId('person-follow').click();
    await expect.poll(async () => (await people(page)).followed.length).toBe(n + 1);
  }
  await expect(page.getByTestId('people-count')).toHaveText('6 of 6');
  await expect(page.getByTestId('people-introduce')).toHaveCount(0);
  await expect(page.getByTestId('people-card')).toHaveCount(6);
  await page.locator('[data-testid="home-person"][aria-pressed="false"]').first().click();
  await expect(page.getByTestId('person-full')).toBeVisible();

  // Four months go by, and they write of them.
  for (let m = 0; m < 4; m++) {
    await page.evaluate(() => window.__game!.advance(1440));
    await page.waitForTimeout(400);
  }
  const wrote = await people(page);
  const lines = wrote.followed.flatMap((f) => f.lines);
  expect(lines.length).toBeGreaterThan(14);
  for (const l of lines) expect(l).not.toMatch(/[{}]|undefined|null|NaN/);
  for (const f of wrote.followed) expect(new Set(f.lines).size, f.name).toBe(f.lines.length);

  // The first's diary, in the panel.
  await page.getByTestId('people-open').first().click();
  const diary = page.getByTestId('people-diary');
  await expect(diary.getByTestId('person-name')).toHaveText(first);
  await expect(page.getByTestId('diary-entry')).toHaveCount(wrote.followed[0]!.lines.length);
  await expect(page.getByTestId('diary')).toContainText('mayor');
  await page.getByTestId('people-back').click();
  await expect(page.getByTestId('people-card')).toHaveCount(6);

  // Saved, and opened again: the same people, the same diaries.
  await page.evaluate(() => window.__game!.setSpeed(0));
  await saveAndReopen(page);
  const back = await people(page);
  expect(back.followed.map((f) => f.name)).toEqual(wrote.followed.map((f) => f.name));
  for (const [k, f] of back.followed.entries())
    expect(f.lines.slice(0, wrote.followed[k]!.lines.length)).toEqual(wrote.followed[k]!.lines);

  // Find the first: at work in the morning or at home, and what is there is picked.
  await page.getByTestId('open-people').click();
  await expect(page.getByTestId('people-card')).toHaveCount(6);
  await page.getByTestId('people-find').first().click();
  await expect(page.getByTestId('inspector')).toBeVisible();
  await expect(page.getByTestId('toast').filter({ hasText: first.split(' ')[0]! })).toBeVisible();

  // Their home is pulled down: they move away, kindly, and a neighbour says hello.
  const home = back.followed.find((f) => !f.gone)!;
  const at = back.followed.indexOf(home);
  await page.evaluate(
    (id) => window.__game!.dispatch({ type: 'bulldoze', target: { kind: 'building', id } }),
    home.id.home,
  );
  await expect.poll(async () => !!(await people(page)).followed[at]!.gone).toBe(true);
  await page.getByTestId('people-open').nth(at).click();
  await expect(diary).toContainText('Moved away');
  await expect(page.getByTestId('people-instead')).toBeVisible();
  await page.getByTestId('people-instead').click();
  await expect.poll(async () => (await people(page)).followed.length).toBe(6);
  expect((await people(page)).followed.some((f) => f.name === home.name && f.gone)).toBe(false);

  // Letting somebody go asks first.
  await page.getByTestId('people-unfollow').click();
  await page.getByTestId('people-keep').click();
  await page.getByTestId('people-unfollow').click();
  await page.getByTestId('people-unfollow-yes').click();
  await expect(page.getByTestId('people-count')).toHaveText('5 of 6');
  errs.check();
});

test.describe('on a phone', () => {
  test.use(phone('iPhone 13', 'portrait'));

  test('Tap a home and a walker, follow, save, reload and find them', async ({ page }) => {
    test.setTimeout(600_000);
    const errs = watchErrors(page);
    await openTown(page, true);
    const openPanel = async () => {
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-people').tap();
      await expect(page.getByTestId('people-panel')).toBeVisible();
    };

    // A home, tapped on the map.
    const home = await page.evaluate(() => {
      const g = window.__game!;
      return g.getBuildings().filter((b) => b.zone === 1 && b.state === 1)[4]!;
    });
    await page.evaluate(
      (b) => window.__game!.setCamera({ x: b.x, z: b.z, distance: 110, yaw: 0, tilt: 0.9 }),
      home,
    );
    await frames(page, 3);
    const p = await screen(page, home.x, home.z);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.getByTestId('home-people')).toBeVisible();
    await page.getByTestId('home-person').first().tap();
    const first = (await page.getByTestId('person-name').innerText()).trim();
    await page.getByTestId('person-follow').tap();
    expect(await phoneProblems(page, '[data-testid="home-people"]')).toEqual([]);
    await page.getByTestId('inspector').getByLabel('Close').tap();

    // A passer-by.
    await page.evaluate(() => window.__game!.setCamera({ distance: 60 }));
    await pickWalker(page, (x, y) => page.touchscreen.tap(x, y));
    expect(await phoneProblems(page, '[data-testid="inspector"]')).toEqual([]);
    const passer = (await page.getByTestId('person-name').innerText()).trim();
    if (passer !== first) await page.getByTestId('person-follow').tap();
    const names = [...new Set([first, passer])];
    await expect.poll(async () => (await people(page)).followed.map((f) => f.name)).toEqual(names);

    // The panel is a sheet, and everything in it is big enough for a finger.
    await openPanel();
    await expect(page.getByTestId('people-card')).toHaveCount(names.length);
    expect(await phoneProblems(page, '[data-testid="people-panel"]')).toEqual([]);
    await page.getByTestId('people-open').first().tap();
    await expect(page.getByTestId('people-diary')).toBeVisible();
    expect(await phoneProblems(page, '[data-testid="people-panel"]')).toEqual([]);

    // Saved from the menu, and opened again.
    await page.evaluate(() => window.__game!.advance(1440));
    await saveAndReopen(page, true);
    expect((await people(page)).followed.map((f) => f.name)).toEqual(names);
    await openPanel();
    await page.getByTestId('people-find').first().tap();
    // (The sheet steps aside for what was found.)
    await expect(page.getByTestId('people-panel')).toHaveCount(0);
    await expect(page.getByTestId('inspector')).toBeVisible();
    errs.check();
  });
});
