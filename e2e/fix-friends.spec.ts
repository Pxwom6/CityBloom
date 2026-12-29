import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { closeContextsAfterEach, keepNotices, newContext } from './helpers';
import { build, getMatch, hostMatch, joinMatch, matchPlayer, until } from './match';

closeContextsAfterEach();
test.use({ actionTimeout: 30_000 });

/**
 * Playing together, what went wrong round the edges (December 2026), through real pages: a second city or
 * a friend's room no longer takes the player's own autosave; a host who closed the tab is the host again
 * in the next one; a page reloaded in a match's lobby keeps its place; a match's code typed for a region
 * is turned away; and the region's invite can be copied.
 */
async function player(browser: Browser, name: string, color: number): Promise<BrowserContext> {
  const ctx = await newContext(browser, { viewport: { width: 960, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(
        key,
        JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low', reportsNotice: true }),
      );
    },
    [name, color] as const,
  );
  return ctx;
}
async function open(ctx: BrowserContext, address: string): Promise<Page> {
  const page = await ctx.newPage();
  await go(page, address);
  return page;
}
async function go(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  // The interface is drawn, and its keys work, a frame after the city is ready.
  await page.evaluate(() => window.__game!.waitFrames(2));
}
const net = (p: Page) => p.evaluate(() => window.__game!.getNet());
const filmOf = (p: Page) => p.evaluate(async () => (await window.__game!.getTimelapse()).key);
const saves = (p: Page) =>
  p.evaluate(async () => (await window.__game!.saveList()).map((s) => `${s.label} | ${s.cityName}`));

test('two cities and a friend’s room: every one keeps its autosave, and Continue opens the last', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const sam = await player(browser, 'Sam', 1);
  const page = await open(sam, './?paused=1&seed=ff-a&preset=river&name=Ashford');
  expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  await go(page, './?paused=1&seed=ff-b&preset=lakes&name=Brookton');
  expect(await page.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  expect(await saves(page)).toEqual(['Autosave | Brookton', 'Autosave: Ashford | Ashford']);

  // Ada shares a paused city: it stays paused, and she's told of nothing she did herself.
  const ada = await player(browser, 'Ada', 1);
  const host = await open(ada, './?paused=1&seed=ff-c&preset=river&name=Roomsby');
  await host.keyboard.press('Escape');
  await host.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(host))?.state, { timeout: 30_000 }).toBe('playing');
  const code = (await net(host))!.code;
  await host.waitForTimeout(1500);
  expect(await net(host)).toMatchObject({ speed: 0, tick: 0 });

  // Sam looks in and quits from the menu: his own cities are as they were.
  await go(page, `./?join=${code}`);
  await expect.poll(async () => (await net(page))?.state, { timeout: 60_000 }).toBe('playing');
  // Both asked for the same colour; the room gave Sam one of his own.
  const colours = (await net(page))!.players.map((p) => p.color);
  expect(new Set(colours).size).toBe(2);
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-quit').click();
  await expect(page.getByTestId('main-menu')).toBeVisible({ timeout: 60_000 });
  expect(await saves(page)).toEqual([
    'Shared: Roomsby | Roomsby',
    'Autosave | Brookton',
    'Autosave: Ashford | Ashford',
  ]);

  // Ada locks the room and closes the tab; in the next one the invite brings her back as the host.
  await host.evaluate(() => window.__game!.getNet());
  if (!(await host.getByTestId('room-panel').isVisible())) await host.getByTestId('room-chip').click();
  // (The tick is the room's answer, not the press: on a slow page it comes a moment later.)
  await host.getByTestId('room-lock').click();
  await expect.poll(async () => (await net(host))!.locked).toBe(true);
  await expect(host.getByTestId('room-lock')).toBeChecked();
  expect(await host.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  const film = await filmOf(host);
  expect(film).toBeTruthy();
  await host.close();
  const again = await ada.newPage();
  // (The browser lets go of the closed tab's place a moment later, longer on a busy machine: her next tab is her by it.)
  await again.goto('./manifest.webmanifest');
  await expect
    .poll(() => again.evaluate(async () => (await navigator.locks.query()).held?.length ?? 0))
    .toBe(0);
  await go(again, `./?join=${code}`);
  await expect.poll(async () => (await net(again))?.state, { timeout: 60_000 }).toBe('playing');
  const back = (await net(again))!;
  expect(back).toMatchObject({ you: 1, host: true });
  expect(back.players.map((p) => p.name)).toEqual(['Ada', 'Sam']);
  // And at her own city: its autosave and its timelapse go on, with no "Shared: Roomsby" beside them.
  await expect.poll(() => filmOf(again)).toBe(film);
  expect(await again.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  expect(await saves(again)).toEqual(['Autosave | Roomsby']);
  // While that tab is there, another in the same browser isn't her: the room is locked to it.
  const other = await ada.newPage();
  await keepNotices(other);
  await go(other, `./?join=${code}`);
  await expect(other.locator('.toast', { hasText: 'The host has locked this room' })).toBeVisible();
  expect((await net(again))!.state).toBe('playing');
});

test('a reload in a match’s lobby keeps the place and the host’s part, and a region’s joiner is turned away', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const ada = await matchPlayer(browser, 0);
  const sam = await matchPlayer(browser, 1);
  const invite = await hostMatch(ada, { kind: 'online', mode: 'rich' });
  await joinMatch(sam, invite);
  await ada.reload();
  await ada.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  const m = await until(ada, (x) => x.phase === 'lobby' && x.slot > 0, 'the host back in the lobby');
  expect(m).toMatchObject({ slot: 1, host: true, invite });
  await until(sam, (x) => x.players.length === 2 && x.players.every((p) => p.ready), 'both ready');
  expect(await getMatch(sam)).toMatchObject({ slot: 2, host: false });
  await expect(ada.getByTestId('match-start')).toBeEnabled();

  // Kit types the match's code in the Region panel.
  const kit = await open(await player(browser, 'Kit', 2), './?paused=1&seed=ff-k&preset=river&name=Kitsbury');
  await kit.keyboard.press('Shift+N');
  await kit.getByTestId('region-code').fill(invite);
  await kit.getByTestId('region-join').click();
  await expect(kit.locator('.toast', { hasText: 'That code is a quick match’s' })).toBeVisible({
    timeout: 30_000,
  });
  expect(await kit.evaluate(() => window.__game!.getRegion())).toBeNull();
  await until(ada, (x) => x.players.length === 2, 'still two in the lobby');
  await ada.getByTestId('match-start').click();
  await until(sam, (x) => x.phase === 'countdown' || x.phase === 'playing', 'the match to start');

  // Mid-match the browser asks before the page goes, and Sam stays.
  await until(sam, (x) => x.started, 'the clock to start', 60_000);
  await sam.getByTestId('match-timer').click();
  const empty = await sam.evaluate(() => window.__game!.getState());
  let asked = 0;
  let stay = true;
  sam.on('dialog', (d) => {
    asked++;
    void (d.type() === 'beforeunload' && stay ? d.dismiss() : d.accept());
  });
  await sam.evaluate(() => setTimeout(() => location.reload(), 0));
  await expect.poll(() => asked, { timeout: 10_000 }).toBe(1);
  expect((await getMatch(sam)).phase).toBe('playing');

  // A phone that closes the page asks nobody: he is back in the match with his city as it was (it was an empty
  // map), and it is nowhere among his own cities.
  const town = () =>
    sam.evaluate(async () => {
      const s = await window.__game!.getState();
      return { segments: s.segments, tick: s.tick };
    });
  expect(await build(sam)).not.toContain(false);
  await expect.poll(async () => (await town()).segments).toBeGreaterThan(empty.segments);
  await sam.evaluate(() => window.__game!.autosaveNow());
  const before = await town();
  stay = false;
  await sam.reload();
  await sam.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await expect(sam.locator('.toast', { hasText: 'with your city as you left it' })).toBeVisible({
    timeout: 30_000,
  });
  const back = await town();
  expect(back.segments).toBe(before.segments);
  expect(back.tick).toBeGreaterThanOrEqual(before.tick);
  expect(await getMatch(sam)).toMatchObject({ slot: 2, phase: 'playing' });
  expect(await saves(sam)).toEqual([]);
});

test('a region’s invite is there to copy, and leaving a region is for good', async ({ browser }) => {
  test.setTimeout(300_000);
  const ctx = await player(browser, 'Ada', 0);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const ada = await open(ctx, './?paused=1&seed=ff-r&preset=river&name=Adaville');
  await ada.keyboard.press('Shift+N');
  await ada.getByTestId('region-start').click();
  await expect
    .poll(async () => (await ada.evaluate(() => window.__game!.getRegion()))?.state, { timeout: 60_000 })
    .toBe('in');
  const code = (await ada.evaluate(() => window.__game!.getRegion()))!.code;
  await ada.getByTestId('region-copy').scrollIntoViewIfNeeded();
  await ada.getByTestId('region-copy').click();
  await expect(ada.getByTestId('region-copy')).toHaveText('Copied');
  expect(await ada.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`\\?region=${code}$`));
  // The code itself can be picked up with the pointer.
  await ada.getByTestId('region-invite').dblclick();
  expect(await ada.evaluate(() => getSelection()!.toString().trim())).toBe(code);
  await ada.screenshot({ path: 'test-results/fix-friends-region.png' });

  await ada.getByTestId('region-leave').click();
  await expect.poll(() => ada.evaluate(() => window.__game!.getRegion())).toBeNull();
  await ada.waitForTimeout(1500);
  expect(await ada.evaluate(() => window.__game!.autosaveNow())).toBe(true);
  await go(ada, './?load=auto');
  await ada.waitForTimeout(2500);
  expect(await ada.evaluate(() => window.__game!.getRegion())).toBeNull();
});
