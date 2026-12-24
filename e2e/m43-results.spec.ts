import { test, expect, type Page } from '@playwright/test';
import { closeContextsAfterEach } from './helpers';
import { phone, phoneProblems } from './phone';
import { matchPlayer, until } from './match';
import type { RegionRoomMsg, RegionView } from '../relay/region';
import type { MatchResultRow } from '../relay/match';

closeContextsAfterEach();

/**
 * What a match of four looks like, on one page: a real match opened on the local relay, whose words are
 * changed on the way to the page so three more cities are in it and it ends as the test says (four pages
 * playing to an exact draw can't be arranged). The scoreboard shows all four on a phone held sideways, a
 * level finish is a draw and not a win for whoever joined first, and nothing lies over the results.
 */
const CITIES = [
  { name: 'Adaton', mayor: 'Ada', color: 0 },
  { name: 'Bartholomewville', mayor: 'Bartholomew the 3rd', color: 1 },
  { name: 'Kitford', mayor: 'Kit', color: 2 },
  { name: 'Louwick', mayor: 'Lou', color: 3 },
];

interface Staged {
  /** Show the match as `change` makes it. */
  show(change: (r: RegionView) => void): void;
  say(m: RegionRoomMsg): void;
}

async function stagedMatch(p: Page): Promise<Staged> {
  let change = (_: RegionView): void => undefined;
  let last: RegionView | null = null;
  let send = (_: RegionRoomMsg): void => undefined;
  const four = (real: RegionView): RegionView => {
    const r = JSON.parse(JSON.stringify(real)) as RegionView;
    const me = r.cities[0]!;
    r.cities = CITIES.map((c, i) => ({ ...me, ...c, slot: i + 1, thumb: null }));
    r.match!.players = r.cities.map((c) => ({ slot: c.slot, ready: true }));
    change(r);
    return r;
  };
  await p.routeWebSocket(/\/region\//, (ws) => {
    const room = ws.connectToServer();
    send = (m) => ws.send(JSON.stringify(m));
    room.onMessage((raw) => {
      const m = JSON.parse(String(raw)) as RegionRoomMsg;
      if (m.t === 'mscores') return;
      if ((m.t === 'region' || m.t === 'rwelcome') && m.region.match) {
        last = m.region;
        return send({ ...m, region: four(m.region) });
      }
      send(m);
    });
  });
  await p.goto('./?match=new&mkind=online&mode=race&minutes=1&target=5000&preset=river');
  await p.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await until(p, (m) => !!m.invite && m.phase === 'lobby', 'the match to open');
  return {
    say: (m) => send(m),
    show: (f) => {
      change = f;
      send({ t: 'region', region: four(last!) });
    },
  };
}

const row = (slot: number, population: number): MatchResultRow => ({
  ...CITIES[slot - 1]!,
  slot,
  population,
  treasury: 200_000,
  assets: 0,
  approval: 50,
  tick: 1440,
  score: population,
  final: true,
  hash: 'abcd1234',
});

function over(r: RegionView, rows: MatchResultRow[]): void {
  const settings = { ...r.match!.settings };
  Object.assign(r.match!, { phase: 'over', endedBy: 'time' });
  r.match!.result = {
    round: 1,
    settings,
    endedBy: 'time',
    winner: rows[0]!.slot,
    rows,
    sampleMs: 1000,
    samples: Object.fromEntries(rows.map((x) => [x.slot, Array.from({ length: 60 }, (_, k) => k * 10)])),
  };
}

/** Words of these parts of `scope` that lie over each other. */
const overlaps = (p: Page, scope: string, parts: string) =>
  p.evaluate(
    ([scope, parts]) => {
      const bad: string[] = [];
      for (const root of document.querySelectorAll(scope)) {
        const els = [...root.querySelectorAll<HTMLElement>(parts)];
        els.forEach((a, i) => {
          const r = a.getBoundingClientRect();
          for (const b of els.slice(i + 1)) {
            const q = b.getBoundingClientRect();
            if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom)
              bad.push(`“${a.textContent}” and “${b.textContent}”`);
          }
        });
      }
      return bad;
    },
    [scope, parts] as const,
  );

for (const [width, height, uiScale] of [
  [1366, 625, 1],
  [1280, 800, 1.4],
] as const)
  test(`the lobby keeps Start in sight at ${width} x ${height}, interface size ${uiScale}`, async ({
    browser,
  }) => {
    test.setTimeout(240_000);
    const p = await matchPlayer(browser, 0, { viewport: { width, height } });
    await p.addInitScript((uiScale) => {
      const key = 'citybloom.settings';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), uiScale }));
    }, uiScale);
    await stagedMatch(p);
    await expect(p.getByTestId('match-player-4')).toBeAttached();
    const start = (await p.getByTestId('match-start').boundingBox())!;
    const tools = (await p.getByTestId('toolbar').boundingBox())!;
    expect(start.y + start.height, 'Start above the tools').toBeLessThanOrEqual(tools.y);
    await p.getByTestId('match-start').click({ trial: true });
  });

/** The words of the results' lid that the scraps of coloured paper reach. */
const wordsUnderPaper = (p: Page) =>
  p.evaluate(() => {
    const scraps = [...document.querySelectorAll('.match-confetti i')].map((e) => e.getBoundingClientRect());
    const words: string[] = [];
    for (const el of document.querySelectorAll('.match-results .mscreen-head :is(h2, small, p)')) {
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of range.getClientRects())
        if (scraps.some((c) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top))
          words.push(el.textContent!);
    }
    return [...new Set(words)];
  });

for (const [width, height] of [
  [1280, 800],
  [820, 1180],
] as const)
  test(`a draw’s words are clear of the coloured paper at ${width} x ${height}`, async ({ browser }) => {
    test.setTimeout(300_000);
    const p = await matchPlayer(browser, 0, { viewport: { width, height } });
    const match = await stagedMatch(p);
    match.show((r) => over(r, [row(1, 3_000), row(2, 3_000), row(4, 1_200), row(3, 900)]));
    await expect(p.getByTestId('match-winner')).toHaveText('It’s a draw!');
    expect(await p.locator('.match-confetti i').count()).toBeGreaterThan(10);
    // (Falling, and once they lie still.)
    expect(await wordsUnderPaper(p)).toEqual([]);
    await p.waitForTimeout(2_600);
    expect(await wordsUnderPaper(p)).toEqual([]);
    await p.screenshot({ path: test.info().outputPath('draw.png'), animations: 'disabled' });
  });

for (const orient of ['landscape', 'portrait'] as const)
  test(`four cities on an iPhone held ${orient}: the scoreboard, a draw and its results`, async ({
    browser,
  }) => {
    test.setTimeout(300_000);
    const p = await matchPlayer(browser, 0, phone('iPhone 13', orient));
    const match = await stagedMatch(p);
    await expect(p.getByTestId('match-player-4')).toContainText('Louwick');
    expect(await phoneProblems(p, '[data-testid=match-lobby]'), 'the lobby').toEqual([]);
    // (On smaller phones too: the invite button once lay over the code's last letters.)
    const screen = p.viewportSize()!;
    const sizes = orient === 'portrait' ? [screen, { width: 360, height: 640 }] : [screen];
    for (const size of sizes) {
      await p.setViewportSize(size);
      expect(await overlaps(p, '.match-ticket', 'b, button'), `the code at ${size.width}`).toEqual([]);
    }
    await p.setViewportSize(screen);

    // Playing: every city's score is on the scoreboard, whole.
    match.show((r) => Object.assign(r.match!, { phase: 'playing', startIn: -5_000, endsIn: 45_000 }));
    match.say({
      t: 'mscores',
      round: 1,
      rows: [12_450, 11_980, 10_310, 10_200].map((population, k) => ({
        slot: k + 1,
        population,
        treasury: 0,
        assets: 0,
        approval: 50,
        tick: 100,
      })),
    });
    await expect(p.getByTestId('match-chip-4')).toContainText('10,200');
    await expect(p.getByTestId('match-last-minute')).toBeVisible();
    const cut = await p.evaluate(() => {
      const bar = document.querySelector('[data-testid=match-bar]')!.getBoundingClientRect();
      const list = document.querySelector('.match-chips')!.getBoundingClientRect();
      const bad = bar.left < 0 || bar.right > innerWidth ? ['the bar'] : [];
      for (const el of document.querySelectorAll('.match-chip, .match-score')) {
        const r = el.getBoundingClientRect();
        if (r.left < list.left - 1 || r.right > list.right + 1) bad.push(el.textContent!);
      }
      return bad;
    });
    expect(cut, 'cut off the scoreboard').toEqual([]);

    // Level at the end: a draw between two, the others in third and fourth place.
    match.say({ t: 'notice', text: 'Adaton won the match' });
    match.show((r) => over(r, [row(1, 3_000), row(2, 3_000), row(4, 1_200), row(3, 900)]));
    const card = p.getByTestId('match-results');
    await expect(card).toBeVisible();
    await expect(p.getByTestId('match-winner')).toHaveText('It’s a draw!');
    await expect(card).toContainText('Adaton and Bartholomewville finished level');
    expect(await wordsUnderPaper(p), 'words the coloured paper lies over').toEqual([]);
    await p.screenshot({ path: test.info().outputPath('draw.png'), animations: 'disabled', scale: 'css' });
    for (const [slot, place] of [
      [1, '1'],
      [2, '1'],
      [4, '3'],
      [3, '4'],
    ] as const)
      await expect(p.getByTestId(`match-row-${slot}`)).toHaveAttribute('data-place', place);
    // The room's notice names a winner: it isn't shown, over the card or anywhere.
    await expect(p.getByTestId('toast').filter({ hasText: 'won the match' })).toHaveCount(0);
    expect(await phoneProblems(p, '[data-testid=match-results]'), 'the results').toEqual([]);
    // Every row and its figures inside the card, a margin from its edge.
    const tight = await p.evaluate(() => {
      const box = document.querySelector('.match-results')!.getBoundingClientRect();
      return [...document.querySelectorAll<HTMLElement>('.match-rows li, .match-rows li *')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && (r.left < box.left + 6 || r.right > box.right - 6);
        })
        .map((el) => el.textContent);
    });
    expect(tight, 'against the card’s edge').toEqual([]);
    // Every mode's score, name and other figures clear of each other, on smaller phones too.
    for (const mode of ['mixed', 'happy', 'rich', 'race'] as const) {
      match.show((r) => {
        r.match!.settings.mode = mode;
        over(r, [row(1, 12_450), row(2, 11_980), row(4, 1_850), row(3, 900)]);
      });
      await expect(p.getByTestId('match-rematch-mode')).toHaveValue(mode);
      for (const size of sizes) {
        await p.setViewportSize(size);
        const over = await overlaps(
          p,
          '.match-rows li',
          '.match-row-name, .match-row-score, .match-row-more > span',
        );
        expect(over, `${mode} at ${size.width}`).toEqual([]);
      }
      await p.setViewportSize(screen);
    }
    await p.getByTestId('match-menu').tap();
    await expect(p.getByTestId('main-menu')).toBeVisible({ timeout: 120_000 });
  });
