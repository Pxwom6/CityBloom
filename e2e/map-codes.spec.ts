import { expect, test, type Browser, type Page } from '@playwright/test';
import { clickMain, closeContextsAfterEach, newContext, watchErrors } from './helpers';
import { insets, nothingCovered, ownersPhone, phoneProblems, type Orient } from './phone';
import { settings } from './ui';

closeContextsAfterEach();

/**
 * Maps shared with a code (docs/plans/map-codes.md), through the real screens against the local relay: one
 * page makes a map and shares it, another types the code and plays on the same land, on an iPhone held
 * sideways too; nothing the maker wrote leaves their page or shows on the other. Then the ways it can go
 * wrong, each in words, and what a player who kept a map can do with no internet.
 */
const RELAY = (process.env.E2E_RELAY_URL ?? 'ws://127.0.0.1:8787').replace(/^ws/, 'http');
const KEY = 'e2e-owner-key-0123456789';
/** What the maker writes: the map's name, and the seed typed as its land's code. */
const WORDS = ['Kevin', 'Hideout', 'grandma', 'biscuits'];
const wordsIn = (text: string) => WORDS.filter((w) => text.toLowerCase().includes(w.toLowerCase()));
const land = (page: Page) => page.evaluate(() => window.__game!.landHash());
const ready = (page: Page) =>
  page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });

const picture = (page: Page, name: string) =>
  page.screenshot({ path: `test-results/map-codes/${name}.png`, animations: 'disabled', scale: 'css' });

/** The city is open, however the page came to it (it may still be on its way there). */
const playing = (page: Page) =>
  expect
    .poll(
      () =>
        page
          .evaluate(() => window.__game?.ready === true && window.__game.getShell().mode)
          .catch(() => 'on its way'),
      { timeout: 120_000 },
    )
    .toBe('play');

async function laptop(browser: Browser): Promise<Page> {
  const ctx = await newContext(browser, {
    viewport: { width: 1280, height: 800 },
    // (WebKit knows no permission to write.)
    permissions:
      browser.browserType().name() === 'chromium'
        ? ['clipboard-read', 'clipboard-write']
        : ['clipboard-read'],
  });
  const page = await ctx.newPage();
  await settings(page, { reportsNotice: true, quality: 'low', tutorialAway: true });
  return page;
}

async function iphone(browser: Browser, orient: Orient): Promise<Page> {
  const { use, insets: sides } = ownersPhone(orient);
  const page = await (await newContext(browser, use)).newPage();
  await insets(page, sides);
  await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
  return page;
}

/** A map of the maker's own: a generated land with a hill and a lake drawn on it. Different for every `seed`. */
async function make(page: Page, seed: string, name: string, oreAt = 1200): Promise<void> {
  await page.goto(`./?${new URLSearchParams({ editor: 'new', seed, preset: 'river', name }).toString()}`);
  await ready(page);
  for (const [brush, x, z] of [
    ['raise', 1500, 600],
    ['water', 700, 1650],
    ['ore', oreAt, 400],
  ] as const) {
    const r = await page.evaluate(
      ([brush, x, z]) =>
        window.__game!.dispatch({ type: 'editMap', brush, points: [{ x, z }], radius: 140, stroke: x }),
      [brush, x, z] as const,
    );
    expect(r.ok).toBe(true);
  }
}

/** Share from the editor's bar: the code as it is shown. */
async function share(page: Page): Promise<string> {
  await page.getByTestId('editor-share').click();
  await expect(page.getByTestId('mapcode')).toBeVisible({ timeout: 60_000 });
  return (await page.getByTestId('mapcode').getAttribute('data-code'))!;
}

test('a map shared from the editor is played on by a friend, on a phone held sideways, on the same land', async ({
  browser,
}) => {
  test.setTimeout(480_000);
  const maker = await laptop(browser);
  const sent: string[] = [];
  maker.on('request', (r) => {
    if (r.url().startsWith(RELAY)) sent.push(`${r.url()} ${r.postData() ?? ''}`);
  });
  await make(maker, 'grandma biscuits', 'Kevin’s Hideout');
  const code = await share(maker);
  expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await expect(maker.getByTestId('mapcode-until')).toContainText(/works until \d+ [A-Z][a-z]+/);
  await maker.getByTestId('mapcode-copy').click();
  await expect(maker.getByTestId('mapcode-copy')).toHaveText('Copied');
  expect(await maker.evaluate(() => navigator.clipboard.readText())).toBe(code);
  await maker.getByTestId('mapcode-copy-link').click();
  await expect(maker.getByTestId('mapcode-copy-link')).toHaveText('Copied');
  const link = await maker.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).search).toBe(`?mapcode=${code}`);
  await picture(maker, 'share');
  // What left the page: the land, and none of the words.
  const posts = sent.filter((s) => s.includes('/maps '));
  expect(posts).toHaveLength(1);
  const body = JSON.parse(posts[0]!.slice(posts[0]!.indexOf('{'))) as { map: string };
  expect(Object.keys(body).sort()).toEqual(['map', 'token']);
  expect(wordsIn(Buffer.from(body.map, 'base64').toString('latin1'))).toEqual([]);
  expect(wordsIn(posts[0]!.replace(body.map, ''))).toEqual([]);
  // The maker plays on it.
  await maker.getByTestId('shell-back').click();
  await expect(maker.getByTestId('share-map')).toHaveCount(0);
  await maker.getByTestId('editor-play').click();
  await maker.waitForURL((u) => !u.search.includes('editor'));
  await ready(maker);
  await playing(maker);
  const theirs = await land(maker);
  // (Their part is done: drawn in software, their page would hold the friend's up.)
  await maker.context().close();

  // The friend, who has never been here: the code typed small, with a space.
  const friend = await iphone(browser, 'landscape');
  const { check } = watchErrors(friend);
  await friend.goto('./');
  await ready(friend);
  await clickMain(friend, 'main-friendmap', { tap: true });
  await expect(friend.getByTestId('friend-map')).toBeVisible();
  expect(await phoneProblems(friend, '[data-testid=friend-map]')).toEqual([]);
  await friend.getByTestId('friendmap-code').fill(code.toLowerCase().replace('-', ' '));
  await expect(friend.getByTestId('friendmap-play')).toBeVisible({ timeout: 60_000 });
  await expect(friend.getByTestId('friendmap-land')).toBeVisible();
  await expect(friend.getByTestId('friend-map')).toContainText('A friend’s map');
  expect(await phoneProblems(friend, '[data-testid=friend-map]')).toEqual([]);
  await nothingCovered(friend, 'a friend’s map, sideways');
  await friend.getByTestId('friendmap-name').fill('Moon Bay');
  await picture(friend, 'found-side');
  await friend.getByTestId('friendmap-play').tap();
  await friend.waitForURL((u) => !u.search.includes('mapcode'));
  await playing(friend);
  expect(await land(friend)).toBe(theirs);
  const map = (await friend.evaluate(() => window.__game!.getState())).map;
  expect(map).toMatchObject({ name: 'Moon Bay' });
  // Nothing the maker wrote is anywhere on the friend's page, or in what it keeps.
  const page = await friend.evaluate(
    () => document.documentElement.outerHTML + JSON.stringify({ ...localStorage }),
  );
  const save = await friend.evaluate(async () => JSON.stringify((await window.__game!.getState()).options));
  expect(wordsIn(page + save)).toEqual([]);
  check();
});

test('from the new-city screen a friend’s map is picked with the rest as it was, and a wrong code says why', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const maker = await laptop(browser);
  await make(maker, 'fernhill', 'Fern Hill');
  const code = await share(maker);
  await maker.context().close();
  const page = await laptop(browser);
  await page.goto('./');
  await ready(page);
  await clickMain(page, 'main-new');
  await page.getByTestId('new-name').fill('Tinytown');
  await page.getByTestId('difficulty-hard').click();
  await page.getByTestId('newmap-friend').click();
  const field = page.getByTestId('friendmap-code');
  const problem = page.getByTestId('friendmap-problem');
  for (const [typed, says] of [
    ['K7QM', /too short.*eight letters/],
    ['K7QM-2RX0', /never has 0, O, 1, I or L/],
    ['K7QM-2RXP-7', /too long/],
    // (As good a code as any, and nobody's.)
    ['K7QM-2RXP', /No map has that code/],
  ] as const) {
    await field.fill(typed);
    await field.press('Enter');
    await expect(problem).toHaveText(says);
    await expect(page.getByTestId('friendmap-play')).toHaveCount(0);
  }
  // A whole message pasted.
  await field.fill(`Play my map on Citybloom! The code is ${code}`);
  await expect(page.getByTestId('friendmap-play')).toHaveText('Use this map', { timeout: 60_000 });
  await expect(problem).toHaveCount(0);
  await page.getByTestId('friendmap-name').fill('Fernish');
  await page.getByTestId('friendmap-play').click();
  // Back where they were.
  await expect(page.getByTestId('new-game')).toBeVisible();
  await expect(page.getByTestId('new-name')).toHaveValue('Tinytown');
  await expect(page.getByTestId('difficulty-hard')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('new-game')).toContainText('Fernish');
  await expect(page.locator('[data-testid^="newmap-m"][aria-pressed=true]')).toHaveCount(1);
  // The code typed where a land's own goes is known for what it is, and the map for one they have.
  await page.getByTestId('preset-coast').click();
  await page.getByTestId('new-seed').fill(code);
  await expect(page.getByTestId('friendmap-same')).toContainText('Fernish', { timeout: 60_000 });
  await expect(page.getByTestId('friendmap-keep')).toHaveCount(0);
  await page.getByTestId('friendmap-play').click();
  await expect(page.locator('[data-testid^="newmap-m"]')).toHaveCount(1);
  await page.getByTestId('new-start').click();
  await playing(page);
  expect((await page.evaluate(() => window.__game!.getState())).map).toMatchObject({ name: 'Fernish' });
});

test('a link opens the map upright on a phone; kept, it plays with no internet', async ({ browser }) => {
  test.setTimeout(480_000);
  const maker = await laptop(browser);
  await make(maker, 'lanternreach', 'Lantern Reach');
  const code = await share(maker);
  await maker.context().close();

  const friend = await iphone(browser, 'portrait');
  // A link with something else written in it: none of that is shown.
  await friend.goto('./?mapcode=You+smell+of+cheese');
  await ready(friend);
  await expect(friend.getByTestId('friendmap-problem')).toHaveText(/no map’s code in that link/);
  await expect(friend.getByTestId('friendmap-code')).toHaveValue('');
  expect(await friend.evaluate(() => document.documentElement.outerHTML)).not.toMatch(/smell|cheese/);
  await friend.goto(`./?mapcode=${code}`);
  await ready(friend);
  await expect(friend.getByTestId('friendmap-play')).toBeVisible({ timeout: 60_000 });
  // (A reload is the menu again, not the link.)
  expect(new URL(friend.url()).search).toBe('');
  expect(await phoneProblems(friend, '[data-testid=friend-map]')).toEqual([]);
  await nothingCovered(friend, 'a friend’s map, upright');
  await picture(friend, 'found-upright');
  await friend.getByTestId('friendmap-name').fill('Lamp Land');
  // (Three quick taps keep one map: the next screen would show the others.)
  await friend.getByTestId('friendmap-keep').evaluate((b: HTMLElement) => {
    for (let n = 0; n < 3; n++) b.click();
  });
  await expect(friend.getByTestId('friendmap-keep')).toHaveText('Kept');
  // Passed on from the phone: the same land, so the same code.
  await friend.getByTestId('shell-back').tap();
  await clickMain(friend, 'main-editor', { tap: true });
  await expect(friend.locator('[data-testid^="maps-share-"]')).toHaveCount(1);
  await friend.locator('[data-testid^="maps-share-"]').tap();
  await expect(friend.getByTestId('mapcode')).toHaveAttribute('data-code', code, { timeout: 60_000 });
  expect(await phoneProblems(friend, '[data-testid=share-map]')).toEqual([]);
  await picture(friend, 'share-upright');
  await friend.getByTestId('shell-back').tap();
  await friend.getByTestId('shell-back').tap();

  // The game is on the phone, and the internet isn't.
  await friend.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect
    .poll(() => friend.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 60_000 })
    .toBe(true);
  await friend.context().setOffline(true);
  await clickMain(friend, 'main-friendmap', { tap: true });
  await friend.getByTestId('friendmap-code').fill(code);
  await expect(friend.getByTestId('friendmap-problem')).toHaveText(/You’re offline.*maps you’ve kept don’t/);
  await friend.getByTestId('shell-back').tap();
  await clickMain(friend, 'main-new', { tap: true });
  await friend.locator('[data-testid^="newmap-m"]').tap();
  await expect(friend.getByTestId('new-game')).toContainText('Lamp Land');
  await friend.getByTestId('new-start').tap();
  await playing(friend);
  expect((await friend.evaluate(() => window.__game!.getState())).map).toMatchObject({ name: 'Lamp Land' });
});

test('a draft can’t be shared, a code runs out, and the owner can take a map down', async ({ browser }) => {
  test.setTimeout(420_000);
  const maker = await laptop(browser);
  // (Another land each time: one taken down stays down, on a relay that has been up since the last run too.)
  await make(maker, 'harrow', 'Harrow', 1000 + (Date.now() % 600_000) / 1000);
  const code = await share(maker);
  await maker.getByTestId('shell-back').click();
  // The sea over the whole start area: nobody could play on it.
  const drowned = await maker.evaluate(async () => {
    const points = [
      { x: 0, z: 0 },
      { x: 0, z: 2048 },
    ];
    let ok = false;
    for (let n = 0; n < 30; n++)
      ok =
        (await window.__game!.dispatch({ type: 'editMap', brush: 'sea', points, radius: 250, stroke: 99 }))
          .ok || ok;
    return ok;
  });
  expect(drowned).toBe(true);
  await maker.getByTestId('editor-share').click();
  await expect(maker.getByTestId('mapcode-problem')).toHaveText(/Nobody could play on this map yet/, {
    timeout: 60_000,
  });
  await expect(maker.getByTestId('mapcode')).toHaveCount(0);
  await maker.context().close();

  const friend = await laptop(browser);
  await friend.goto('./');
  await ready(friend);
  await clickMain(friend, 'main-friendmap');
  const field = friend.getByTestId('friendmap-code');
  const clock = (at: number | null) =>
    friend.request.post(`${RELAY}/__clock`, {
      data: JSON.stringify({ at }),
      headers: { 'content-type': 'text/plain' },
    });
  try {
    await clock(Date.now() + 62 * 86_400_000);
    await field.fill(code);
    await expect(friend.getByTestId('friendmap-problem')).toHaveText(/has run out: they last 60 days/);
  } finally {
    await clock(null);
  }
  await friend.getByTestId('friendmap-find').click();
  await expect(friend.getByTestId('friendmap-play')).toBeVisible({ timeout: 60_000 });

  const owner = await laptop(browser);
  owner.on('dialog', (d) => void d.accept());
  await owner.goto('./owner.html');
  await owner.getByTestId('owner-key').fill(KEY);
  await owner.getByTestId('owner-signin-go').click();
  await owner.getByTestId('owner-section-maps').click();
  await owner.getByTestId('owner-map-find').fill(code);
  const row = owner.getByTestId(`owner-map-${code.replace('-', '')}`);
  await expect(row).toBeVisible();
  await expect(owner.locator('[data-testid="owner-maps"] .owner-entry')).toHaveCount(1);
  await row.getByRole('button').first().click();
  await expect(owner.getByTestId('owner-map-land')).toHaveAttribute('aria-busy', 'false');
  await picture(owner, 'owner');
  await owner.getByTestId('owner-map-delete').click();
  await expect(row).toContainText('Taken down');

  await field.fill('');
  await field.fill(code);
  await expect(friend.getByTestId('friendmap-problem')).toHaveText(/isn’t shared any more/);
});
