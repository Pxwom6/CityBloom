import { lifeReady } from '../src/data/cityLife';
import { test, expect, type Page } from '@playwright/test';
import { clickMain, closeContextsAfterEach } from './helpers';
import { nothingCovered, phone, phoneProblems, type Orient } from './phone';
import {
  getMatch,
  hostMatch,
  joinMatch,
  matchPlayer,
  playRound,
  quickMatchScreen,
  rematch,
  until,
} from './match';
import { frames, pressAgain } from './ui';

closeContextsAfterEach();

/**
 * M43 on phones, by touch: an iPhone and an Android phone (Playwright's emulation) play quick matches,
 * one held upright and the other sideways, then the other way round. Every screen of a match is
 * checked for what a finger needs (nothing off the screen, presses of 44 px): the Quick match screen,
 * the lobby, the scoreboard with the reactions open, a peek at the rival, and the results; the host
 * starts by a tap, a rematch is a tap, and the city is kept by a tap.
 */
async function check(p: Page, scope: string, where: string): Promise<void> {
  await frames(p, 2);
  expect(await phoneProblems(p, scope), where).toEqual([]);
}

async function shot(p: Page, name: string): Promise<void> {
  await frames(p, 2);
  // Kept for review (`docs/screenshots`), at the phone's CSS size.
  await p.screenshot({ path: `docs/screenshots/m43-${name}.png`, scale: 'css' });
}

/**
 * The scoreboard stays out of the way of what opens in a match: every building category in the Build
 * sheet and every tool in More takes a finger (held sideways, the bar lay over the first row, so no
 * player there could place a power plant), and a panel's title and its × are in sight.
 */
async function clearOfScoreboard(p: Page, where: string): Promise<void> {
  const under = (scope: string) =>
    p.evaluate((scope) => {
      const bar = document.querySelector('[data-testid=match-bar]')!;
      return [...document.querySelectorAll<HTMLElement>(scope)]
        .filter((el) => {
          const [a, b] = [el.getBoundingClientRect(), bar.getBoundingClientRect()];
          return a.width > 0 && a.top < b.bottom && a.bottom > b.top && a.left < b.right && a.right > b.left;
        })
        .map((el) => el.dataset.testid ?? el.textContent);
    }, scope);
  for (const button of ['tool-build', 'tool-more']) {
    await p.getByTestId(button).tap();
    await expect(p.locator('.phone-sheet')).toBeVisible();
    await frames(p, 2);
    expect(await p.locator('.phone-sheet button').count(), `${where} ${button}`).toBeGreaterThan(3);
    expect(await under('.phone-sheet button'), `${where}: under the scoreboard in ${button}`).toEqual([]);
    await pressAgain(p, button, 'tap');
    await expect(p.locator('.phone-sheet')).toHaveCount(0);
  }
  await p.getByTestId('open-budget').tap();
  await expect(p.getByTestId('budget')).toBeVisible();
  await frames(p, 2);
  expect(
    await under('[data-testid=budget] :is(h2, header button)'),
    `${where}: the Budget panel's header under the scoreboard`,
  ).toEqual([]);
  await pressAgain(p, 'open-budget', 'tap');
  await expect(p.getByTestId('budget')).toHaveCount(0);
  // The demand's and the weather's cards hang over the scoreboard, which hid their headings and Close.
  await nothingCovered(p, `${where}: the match itself`);
  for (const [button, card] of [
    ['rci', 'rci-card'],
    ['weather', 'weather-panel'],
  ] as const) {
    await p.getByTestId(button).tap();
    await expect(p.getByTestId(card)).toBeVisible();
    await nothingCovered(p, `${where}: ${card}`);
  }
  await p.getByTestId('weather-panel').getByLabel('Close').tap();
  await expect(p.getByTestId('weather-panel')).toHaveCount(0);
}

async function phones(
  browser: Parameters<typeof matchPlayer>[0],
  host: [string, Orient],
  guest: [string, Orient],
  kind: 'online' | 'p2p',
): Promise<void> {
  const a = await matchPlayer(browser, 0, phone(host[0], host[1]));
  const b = await matchPlayer(browser, 1, phone(guest[0], guest[1]));
  const tag = (p: Page) => (p === a ? `${host[0]}-${host[1]}` : `${guest[0]}-${guest[1]}`).replace(/ /g, '');
  // The Quick match screen, by touch, on each phone.
  const invite = await hostMatch(a, { kind, mode: 'rich' }, true);
  await check(a, '[data-testid=match-lobby]', `${tag(a)} lobby`);
  await joinMatch(b, invite, true);
  await check(b, '[data-testid=match-lobby]', `${tag(b)} lobby`);
  await shot(b, `${tag(b)}-lobby`);
  let matchHasNoPaper = false;
  const { result } = await playRound([a, b], 1, {
    start: true,
    tap: true,
    during: async () => {
      // The scoreboard with the reactions open, and a peek at the rival, on both phones.
      for (const p of [a, b]) {
        await check(p, '[data-testid=match-bar]', `${tag(p)} scoreboard`);
        await p.getByTestId('open-more').tap();
        await expect(p.getByTestId('open-city')).toBeVisible();
        matchHasNoPaper = (await p.getByTestId('open-paper').count()) === 0;
        // (Not as a double tap, whose second press is let go.)
        await pressAgain(p, 'open-more', 'tap');
        await expect(p.getByTestId('open-city')).toBeHidden();
        await p.getByTestId('match-emote-btn').tap();
        await check(p, '[data-testid=match-bar]', `${tag(p)} reactions`);
        await p.getByTestId('match-emote-btn').tap();
        const rival = (await getMatch(p)).slot === 1 ? 2 : 1;
        await p.getByTestId(`match-chip-${rival}`).tap();
        await expect(p.getByTestId('match-peek')).toBeVisible();
        await check(p, '[data-testid=match-peek]', `${tag(p)} peek`);
        await shot(p, `${tag(p)}-peek`);
        await p.getByTestId(`match-chip-${rival}`).tap();
        await clearOfScoreboard(p, tag(p));
      }
    },
  });
  expect(result.settings.mode).toBe('rich');
  for (const p of [a, b]) {
    await check(p, '[data-testid=match-results]', `${tag(p)} results`);
    await shot(p, `${tag(p)}-results`);
  }
  // A rematch by a tap, in another mode; both phones reload into the next round.
  await rematch(a, 'mixed', true);
  const second = await playRound([a, b], 2, { tap: true });
  expect(second.result.settings.mode).toBe('mixed');
  // The guest keeps its city by a tap.
  await b.getByTestId('match-keep').tap();
  const kept = await until(b, (m) => !!m.kept, 'the city to be kept', 60_000);
  expect(kept.kept).toContain('(match)');
  await expect(b.getByTestId('match-kept')).toBeVisible();
  // And plays on with it as an ordinary city, at its own speed.
  await b.getByTestId('match-play-on').tap();
  await expect(b.getByTestId('match-results')).toBeHidden();
  await expect(b.getByTestId('speed-1')).toBeEnabled();
  await b.getByTestId('speed-1').tap();
  await expect.poll(async () => (await getMatch(b)).tick, { timeout: 60_000 }).toBeGreaterThan(1440 + 30);
  // City Life has begun there: a match prints no paper, and its city's next month has one.
  const paper = () => b.evaluate(() => window.__game!.getPaper().issues.length);
  expect(await paper()).toBe(0);
  expect(matchHasNoPaper, 'a way in to an empty newsstand during the match').toBe(true);
  await b.evaluate(() => window.__game!.advance(1440));
  if (lifeReady('paper')) await expect.poll(paper, { timeout: 60_000 }).toBeGreaterThan(0);
}

test('an iPhone upright hosts an Android phone held sideways, online', async ({ browser }) => {
  test.setTimeout(1_200_000);
  await phones(browser, ['iPhone 13', 'portrait'], ['Pixel 7', 'landscape'], 'online');
});

test('an Android phone upright hosts an iPhone held sideways, peer-to-peer', async ({ browser }) => {
  test.setTimeout(1_200_000);
  await phones(browser, ['Pixel 7', 'portrait'], ['iPhone 13', 'landscape'], 'p2p');
});

for (const orient of ['portrait', 'landscape'] as const)
  test(`the multiplayer screens by touch on an iPhone held ${orient}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const p = await matchPlayer(browser, 0, phone('iPhone 13', orient));
    const tap = async (id: string) => {
      await p.getByTestId(id).scrollIntoViewIfNeeded();
      await p.getByTestId(id).tap();
    };
    // Quick match: the name's fields open, hosting on this computer open, and without Race's target.
    await quickMatchScreen(p, true);
    await tap('friends-you');
    await expect(p.getByTestId('friends-name')).toHaveValue('Ada');
    await tap('match-more');
    await expect(p.getByTestId('match-host-p2p')).toBeVisible();
    await check(p, '[data-testid=match-screen]', `Quick match, ${orient}`);
    await tap('match-mode-happy');
    await expect(p.getByTestId('match-target-5000')).toHaveCount(0);
    await expect(p.getByTestId('match-mode-blurb')).toContainText('2,000 residents');
    await tap('match-chat');
    await expect(p.getByTestId('match-chat')).toBeChecked();
    // (A switch keeps its shape on a phone: wider than it is tall.)
    const knob = (await p.getByTestId('match-chat').boundingBox())!;
    expect(knob.width).toBeGreaterThan(knob.height * 1.4);
    await tap('shell-back');
    // Play with friends: each way to play, with what it needs.
    await clickMain(p, 'main-friends', { tap: true });
    await tap('friends-more');
    await check(p, '[data-testid=friends-screen]', `one city together, ${orient}`);
    await tap('friends-way-region');
    await expect(p.getByTestId('friends-region-start')).toBeEnabled();
    await check(p, '[data-testid=friends-screen]', `side by side, ${orient}`);
    await tap('friends-way-join');
    await tap('friends-joining-region');
    await p.getByTestId('friends-region-code').fill('7KQ2MX');
    await expect(p.getByTestId('friends-region-join')).toBeEnabled();
    await check(p, '[data-testid=friends-screen]', `join a friend, ${orient}`);
  });
