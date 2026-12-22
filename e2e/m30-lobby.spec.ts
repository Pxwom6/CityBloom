import { test, expect, type Browser, type Page } from '@playwright/test';
import { closeContextsAfterEach, newContext, shot, clickMain } from './helpers';

closeContextsAfterEach();

/**
 * M30, the lobby: from the main menu, Play with friends → a name and colour → Host online founds a
 * new city in an online room (through the local relay); a friend's menu → Join a friend → Join with the
 * code lands in it. A bad code is caught before it's tried. The name asked for the first time is
 * remembered: the next visit has it in the lid, its fields put away.
 */
async function menuPage(browser: Browser): Promise<Page> {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 720 } });
  await ctx.addInitScript(() => {
    const key = 'citybloom.settings';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low' }));
  });
  const page = await ctx.newPage();
  await page.goto('./');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  return page;
}

test('play with friends from the main menu: host online, join with the code', async ({ browser }) => {
  test.setTimeout(300_000);
  const ada = await menuPage(browser);
  await clickMain(ada, 'main-friends');
  await expect(ada.getByTestId('friends-screen')).toBeVisible();
  await ada.getByTestId('friends-name').fill('Ada');
  await ada.getByTestId('friends-color-3').click();
  await shot(ada, 'm30-lobby');
  await ada.getByTestId('friends-host-online').click();
  // No saved cities in this browser: a new one, founded straight into a room.
  await expect(ada.getByTestId('new-start')).toBeVisible();
  await ada.getByTestId('new-start').click();
  await ada.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 90_000,
  });
  await expect
    .poll(async () => (await ada.evaluate(() => window.__game!.getNet()))?.state, { timeout: 30_000 })
    .toBe('playing');
  const code = (await ada.evaluate(() => window.__game!.getNet()))!.code;
  await expect(ada.getByTestId('room-chip')).toContainText(code);
  const me = (await ada.evaluate(() => window.__game!.getNet()))!.players[0]!;
  expect(me.name).toBe('Ada');

  const sam = await menuPage(browser);
  await clickMain(sam, 'main-friends');
  await sam.getByTestId('friends-name').fill('Sam');
  await expect(sam.getByTestId('friends-you')).toContainText('Sam');
  // Remembered: back out and in again, and the name is in the lid with its fields put away.
  await sam.getByTestId('shell-back').click();
  await clickMain(sam, 'main-friends');
  await expect(sam.getByTestId('friends-you')).toContainText('Sam');
  await expect(sam.getByTestId('friends-name')).toHaveCount(0);
  await sam.getByTestId('friends-you').click();
  await expect(sam.getByTestId('friends-name')).toHaveValue('Sam');
  // Only what the way picked needs: the code to type is under Join a friend.
  await expect(sam.getByTestId('friends-code')).toHaveCount(0);
  await sam.getByTestId('friends-way-join').click();
  await expect(sam.getByTestId('friends-host-online')).toHaveCount(0);
  // A code that can't be one is caught here.
  await sam.getByTestId('friends-code').fill('HELLO');
  await sam.getByTestId('friends-join').click();
  await expect(sam.getByRole('alert')).toContainText('six letters and numbers');
  await sam.getByTestId('friends-code').fill(code.toLowerCase());
  await sam.getByTestId('friends-join').click();
  await sam.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 90_000,
  });
  await expect
    .poll(async () => (await sam.evaluate(() => window.__game!.getNet()))?.state, { timeout: 60_000 })
    .toBe('playing');
  await expect(ada.getByTestId('room-chip')).toContainText(code);
  await ada.getByTestId('room-chip').click();
  await expect(ada.getByTestId('room-players')).toContainText('Sam');
  await shot(ada, 'm30-lobby-room');
  for (const p of [ada, sam]) await p.context().close();
});
