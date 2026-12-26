import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MatchClient,
  OUT_OF_TOUCH_MS,
  loadMatchSession,
  saveMatchSession,
  type MatchHost,
  type MatchSession,
} from '../src/client/matchClient';
import { cityInMatch, matchOptions, planMatch } from '../src/client/matchBoot';
import { cutWords, lobbyHint, matchBarNote, rematchButton } from '../src/client/matchWords';
import { MATCH, defaultMatch } from '../src/data/match';
import { loopbackPair, type Link } from '../src/net/link';
import { attach, type Hub } from '../src/net/p2p';
import { RegionLink, type CityPort } from '../src/net/regionLink';
import type { RegionReport } from '../src/sim/systems/region';
import { Sim } from '../src/sim/sim';
import { packSave } from '../src/sim/saveBytes';
import type { SaveMeta } from '../src/sim/save';
import type { Game as GameClass } from '../src/game';
import { FakeIdb } from './fakeIdb';
import { MemoryRegionStore, RegionRoom, type RegionConn, type RegionMeta } from '../relay/region';

/**
 * A player's place in a quick match (December 2026): a refresh used to end it, and in the lobby left the
 * host's ghost holding everybody up. The page keeps its place from the moment it's in, comes back to it,
 * and asks before a city that isn't saved anywhere is thrown away. And what a match cut short says and
 * offers: never a region or its neighbours, and the city to keep.
 */
const settings = { ...defaultMatch('mabc12'), minutes: 15 };
const figures = (population: number, tick: number): RegionReport =>
  ({
    population,
    kind: 'suburb',
    workers: 0,
    jobs: 0,
    shoppers: 0,
    offers: { buy: { power: 0, water: 0, garbage: 0 }, sell: { power: 0, water: 0, garbage: 0 } },
    deals: [],
    projectBuilt: false,
    match: { tick, treasury: 100_000, assets: 0, approval: 50 },
  }) as unknown as RegionReport;

const store = (): Storage => {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
};

let links: RegionLink[] = [];
beforeEach(() => vi.stubGlobal('sessionStorage', store()));
afterEach(() => {
  for (const l of links) l.forget();
  links = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The match's region, online (it outlives its pages) or in a host's page (opened again from a record). */
function region(kind: 'online' | 'p2p', record?: RegionMeta) {
  const s = new MemoryRegionStore();
  if (record) s.meta = JSON.parse(JSON.stringify(record)) as RegionMeta;
  const room = new RegionRoom(kind === 'online' ? '7MATCH' : 'AMATCH', kind, s, { now: () => Date.now() });
  const ends: Link[] = [];
  return {
    room,
    connect: (): Promise<Link> => {
      const [mine, theirs] = loopbackPair();
      attach(room as Hub<RegionConn>, theirs);
      ends.push(theirs);
      return Promise.resolve(mine);
    },
    /** The network, or the host's page, goes. */
    cut: () => ends.splice(0).forEach((l) => l.close()),
  };
}

/** A page in the match, as `Game` runs one. */
async function page(
  name: string,
  invite: string,
  connect: () => Promise<Link>,
  extra: ConstructorParameters<typeof RegionLink>[2] extends infer O ? Partial<O> : never,
  round = 1,
) {
  const at = { tick: 0, population: 0 };
  const placed: (MatchSession | null)[] = [];
  const clocks: unknown[] = [];
  const host: MatchHost = {
    matchClock: (c) => clocks.push(c),
    hash: () => Promise.resolve('abcd1234'),
    tick: () => at.tick,
    population: () => at.population,
    showSpeed: () => undefined,
    notify: () => undefined,
    rematch: () => undefined,
    place: (s) => placed.push(s),
    figures: () => Promise.resolve(figures(at.population, at.tick)),
  };
  const m = new MatchClient(host);
  m.begin({ invite, kind: /^\d/.test(invite) ? 'online' : 'p2p', round, city: `${name}ton` });
  const city: CityPort = {
    command: () => Promise.resolve({ ok: true, cost: 0 }),
    report: () => Promise.resolve(figures(at.population, at.tick)),
    save: () => Promise.resolve({} as never),
    cityName: () => `${name}ton`,
  };
  const said: string[] = [];
  const link = new RegionLink(city, connect, { mayor: name, color: 0, ...extra });
  link.onNotice = (t) => said.push(t);
  links.push(link);
  m.attach(link);
  await link.start();
  return { m, link, at, placed, clocks, said };
}
const NEW = { create: { name: 'Quick match', match: settings } };

describe('a page’s place in its match', () => {
  it('is kept as soon as it’s in the lobby, so a host’s reload is the host in the same place', async () => {
    const r = region('online');
    const a = await page('Ada', '7MATCH', r.connect, NEW);
    await page('Sam', '7MATCH', r.connect, {});
    expect(a.placed).toEqual([
      { invite: '7MATCH', kind: 'online', slot: 1, secret: a.link.secret, city: 'Adaton', round: 1 },
    ]);
    saveMatchSession(a.placed[0]!);
    // The reload: the address leads back to the match, with the tab's place in it.
    a.link.forget();
    await vi.waitFor(() => expect(r.room.view().cities[0]!.online).toBe(false));
    const plan = await planMatch(new URLSearchParams('match=7MATCH&again=1'), false, 'Ada', () => r.connect);
    expect(plan).toMatchObject({
      host: false,
      round: 1,
      city: 'Adaton',
      rejoin: { slot: 1, secret: a.link.secret },
    });
    const back = await page('Ada', '7MATCH', r.connect, { rejoin: plan.rejoin! });
    expect(back.m.isHost).toBe(true);
    const v = r.room.view();
    expect(v.cities.map((c) => [c.slot, c.name, c.online])).toEqual([
      [1, 'Adaton', true],
      [2, 'Samton', true],
    ]);
  });

  it('the code typed again in the same tab is the same player, and a match left is left', async () => {
    const r = region('online');
    const a = await page('Ada', '7MATCH', r.connect, NEW);
    saveMatchSession(a.placed[0]!);
    const typed = () => planMatch(new URLSearchParams('match=7match'), false, 'Ada', () => r.connect);
    expect((await typed()).rejoin).toEqual({ slot: 1, secret: a.link.secret });
    a.m.leave();
    expect(a.placed.at(-1)).toBeNull();
    expect(loadMatchSession()).toBeNull();
    // (Nobody was left in the lobby: the match is still there for whoever comes.)
    expect((await typed()).rejoin).toBeUndefined();
  });

  it('a peer-to-peer host opens the match again from its record, and the guest finds it there', async () => {
    const first = region('p2p');
    const a = await page('Ada', 'AMATCH-BCDF-GHJK-MNPQ', first.connect, NEW);
    let at = first;
    const b = await page('Sam', 'AMATCH-BCDF-GHJK-MNPQ', () => at.connect(), {});
    // The page goes: its region's record is kept with its place (`Game.keepMatchHub`).
    saveMatchSession({ ...a.m.session()!, hub: first.room.record() });
    const plan = await planMatch(
      new URLSearchParams('match=AMATCH-BCDF-GHJK-MNPQ&again=1'),
      false,
      'Ada',
      () => () => Promise.reject(new Error('nobody there')),
    );
    expect(plan).toMatchObject({ host: true, kind: 'p2p', rejoin: { slot: 1 } });
    at = region('p2p', plan.hub as RegionMeta);
    a.link.forget();
    first.cut();
    const back = await page('Ada', 'AMATCH-BCDF-GHJK-MNPQ', at.connect, { rejoin: plan.rejoin! });
    await vi.waitFor(() => expect(b.link.state).toBe('in'), { timeout: 4000 });
    expect(back.m.isHost).toBe(true);
    expect(at.room.view().cities.map((c) => c.online)).toEqual([true, true]);
  });

  describe('and its city with it, for a phone that closes the page in the middle', () => {
    /** The game round a match's page, as far as keeping its city goes. */
    async function game(m: MatchClient, sim: Sim, hub: RegionRoom | null = null) {
      const { Game } = await import('../src/game');
      const g = Object.create(Game.prototype) as GameClass;
      const stats = { bankrupt: false, tick: 0 };
      Object.assign(g, { mode: 'play', readOnly: false, saving: false, lastSavedAt: 0, regionHub: hub });
      Object.assign(g, { settings: { autosaveMinutes: 0 }, world: { stats }, autosaveFailed: -Infinity });
      const savePacked = (add: Partial<SaveMeta>) => {
        const save = sim.save('2026-12-27T00:00:00.000Z');
        return Promise.resolve(packSave({ ...save, meta: { ...save.meta, ...add } }));
      };
      return Object.assign(g, { match: m, client: { savePacked } }) as GameClass;
    }
    const again = (invite: string, connect: () => Promise<Link>) =>
      planMatch(new URLSearchParams(`match=${invite}&again=1`), false, 'Ada', () => connect);
    beforeEach(() => vi.stubGlobal('indexedDB', new FakeIdb()));

    it('is there as it was left, for that page and that round, and not among the player’s saves', async () => {
      const { listSlots } = await import('../src/client/saves');
      const r = region('online');
      const a = await page('Ada', '7MATCH', r.connect, NEW);
      const b = await page('Sam', '7MATCH', r.connect, {});
      saveMatchSession(a.placed[0]!);
      const sim = Sim.create(matchOptions(settings, 'Adaton'));
      const g = await game(a.m, sim);
      // Nothing to keep in the lobby.
      expect(await g.saveOnHide(1e8)).toBe(false);
      expect(await cityInMatch(await again('7MATCH', r.connect))).toBeNull();
      await vi.waitFor(() => expect(a.m.info?.players.every((p) => p.ready)).toBe(true));
      a.m.start();
      await vi.waitFor(() => expect(a.m.phase).toBe('countdown'));
      for (let k = 0; k < 480; k++) sim.step();
      // The phone goes into a pocket (with autosaving switched off, which is for the player's own cities).
      expect(await g.saveOnHide(2e8)).toBe(true);
      expect(await listSlots()).toEqual([]);
      const plan = await again('7MATCH', r.connect);
      const kept = (await cityInMatch(plan))!;
      const back = Sim.fromSave(kept);
      // It goes on just as it would have, and catches up with the match by itself.
      for (let k = 0; k < 480; k++) for (const s of [sim, back]) s.step();
      expect(back.tick).toBe(960);
      expect(back.hash()).toBe(sim.hash());
      // Not for another round of it, another player of it in this browser, nor anybody new.
      expect(await cityInMatch({ ...plan, round: 2 })).toBeNull();
      expect(await cityInMatch({ ...plan, rejoin: { ...plan.rejoin!, slot: 5 } })).toBeNull();
      const { rejoin: _, ...stranger } = plan;
      expect(await cityInMatch(stranger)).toBeNull();
      // Left for good: forgotten.
      Object.assign(g, { matchPlace: null });
      vi.stubGlobal('history', { replaceState: () => undefined, state: null });
      vi.stubGlobal('location', { pathname: '/' });
      (g as unknown as { keepMatchPlace(at: null): void }).keepMatchPlace(null);
      await vi.waitFor(async () => expect(await cityInMatch(plan)).toBeNull());
      b.link.forget();
    });

    it('and the match itself, which a peer-to-peer host’s page runs, as far as it had got', async () => {
      const invite = 'AMATCH-BCDF-GHJK-MNPQ';
      const r = region('p2p');
      const a = await page('Ada', invite, r.connect, NEW);
      await page('Sam', invite, r.connect, {});
      const g = await game(a.m, Sim.create(matchOptions(settings, 'Adaton')), r.room);
      saveMatchSession({ ...a.m.session()!, hub: r.room.record() });
      await vi.waitFor(() => expect(a.m.info?.players.every((p) => p.ready)).toBe(true));
      a.m.start();
      await vi.waitFor(() => expect(a.m.phase).toBe('countdown'));
      expect(await g.saveOnHide(1e8)).toBe(true);
      const plan = await again(invite, () => Promise.reject(new Error('nobody there')));
      expect((plan.hub as RegionMeta).match).toMatchObject({ phase: 'countdown', round: 1 });
      expect(await cityInMatch(plan)).not.toBeNull();
    });
  });

  it('says "match" of the line dropping and coming back', async () => {
    const r = region('online');
    const a = await page('Ada', '7MATCH', r.connect, NEW);
    expect(a.m.connected).toBe(true);
    r.cut();
    await vi.waitFor(() => expect(a.m.connected).toBe(false));
    expect(matchBarNote(a.m.connected)).toBe('Reconnecting…');
    await vi.waitFor(() => expect(a.m.connected).toBe(true), { timeout: 4000 });
    expect(matchBarNote(a.m.connected)).toBeNull();
    expect(a.said).toEqual(['Reconnecting to the match…', 'Back in the match']);
  });
});

/** Two pages in a match that's playing. */
async function playing() {
  const r = region('online');
  const a = await page('Ada', '7MATCH', r.connect, NEW);
  const b = await page('Sam', '7MATCH', r.connect, {});
  await vi.waitFor(() => expect(r.room.record()!.match!.players.every((p) => p.ready)).toBe(true));
  a.m.start();
  await vi.waitFor(() => expect(b.m.phase).toBe('countdown'));
  return { r, a, b };
}

describe('leaving a match by closing the page', () => {
  it('is asked about once the clock is set, and not in the lobby, once kept, left or over', async () => {
    const r = region('online');
    const lobby = await page('Ada', '7MATCH', r.connect, NEW);
    expect(lobby.m.asksBeforeLeaving).toBe(false);
    const { a, b } = await playing();
    expect(a.m.asksBeforeLeaving).toBe(true);
    a.m.keptAs('Adaton (match)');
    expect(a.m.asksBeforeLeaving).toBe(false);
    expect(b.m.asksBeforeLeaving).toBe(true);
    b.m.leave();
    expect(b.m.asksBeforeLeaving).toBe(false);
  });
});

describe('a match whose host has gone', () => {
  it('ends in words about a match, with the scores as they stood and the city to keep', async () => {
    const { b } = await playing();
    expect(b.m.canKeep).toBe(false);
    Object.assign(b.at, { tick: 400, population: 120 });
    // As a page from before this puts it as it closes.
    const why =
      'Ada’s region closed: it ran in their browser. Your city keeps its neighbours as they last were.';
    expect(b.m.closed(why)).toBe(true);
    expect(b.m.cut).not.toMatch(/region|neighbour/i);
    expect(b.m.resultsOpen).toBe(true);
    expect(b.m.canKeep).toBe(true);
    expect(b.m.refusal()).toBe('The match is over');
    // Its own line is what its own city has, not the last the room heard.
    await vi.waitFor(() => expect(b.m.standings().find((s) => s.me)!.fig!.population).toBe(120));
    // Nothing to come back to.
    expect(b.placed.at(-1)).toBeNull();
    expect(b.m.cities).toEqual([
      { slot: 1, name: 'Adaton', online: true, ready: true, out: false },
      { slot: 2, name: 'Samton', online: true, ready: true, out: false },
    ]);
    b.m.keptAs('Samton (match)');
    expect(b.m.canKeep).toBe(false);
  });

  it('a minute after the timer with no word, there won’t be a result; if one comes after all, it stands', async () => {
    const { b, r } = await playing();
    Object.assign(b.at, { tick: 100, population: 40 });
    r.cut();
    await vi.waitFor(() => expect(b.m.connected).toBe(false));
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(b.m.endsAt + OUT_OF_TOUCH_MS - 1000);
    b.m.frame(100, 40);
    expect(b.m.cut).toBeNull();
    now.mockReturnValue(b.m.endsAt + OUT_OF_TOUCH_MS + 1000);
    b.m.frame(100, 40);
    expect(b.m.cut).toMatch(/can’t be reached any more/);
    expect(b.m.canKeep).toBe(true);
    now.mockRestore();
    const v = r.room.view();
    b.m.view({ ...v, match: { ...v.match!, phase: 'over', result: { rows: [] } as never } });
    expect(b.m.cut).toBeNull();
    expect(b.m.resultsOpen).toBe(true);
  });

  it('a guest whose host never comes back is told the match has gone, not a region', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      const said: string[] = [];
      const m = new MatchClient({ notify: () => undefined } as MatchHost);
      const link = new RegionLink(
        { cityName: () => 'Samton' } as CityPort,
        () => Promise.reject(new Error('x')),
        {
          mayor: 'Sam',
          color: 0,
          rejoin: { slot: 2, secret: 's' },
          giveUpAfter: 8,
        },
      );
      m.attach(link);
      link.onNotice = (t) => said.push(t);
      const failed = link.start().catch((e: Error) => e.message);
      for (let k = 0; k < 12; k++) await vi.advanceTimersByTimeAsync(20_000);
      for (const t of [...said, await failed]) expect(t).not.toMatch(/region|neighbour/i);
      expect(link.state).toBe('closed');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('saying something in a match', () => {
  it('a second line within two seconds isn’t sent, so the box keeps it', async () => {
    const r = region('online');
    const a = await page('Ada', '7MATCH', r.connect, NEW);
    const now = vi.spyOn(performance, 'now');
    const t = 1e6;
    now.mockReturnValue(t);
    expect(a.m.chat('hello')).toBe(true);
    now.mockReturnValue(t + 1000);
    expect(a.m.chat('again')).toBe(false);
    expect(a.m.emote(1)).toBe(false);
    expect(a.m.sayWait()).toBeGreaterThan(1000);
    now.mockReturnValue(t + MATCH.emoteEveryMs + 200);
    expect(a.m.sayWait()).toBe(0);
    expect(a.m.chat('again')).toBe(true);
  });
});

describe('the match’s words', () => {
  const me = { slot: 1, name: 'Adaton', online: true, ready: true };
  const sam = { slot: 2, name: 'Samton', online: true, ready: true };
  const o = { auto: true, isHost: true, hostName: 'Adaton', me: 1 };

  it('a rematch alone says what it waits for, not that it starts by itself', () => {
    expect(lobbyHint({ ...o, cities: [me] })).toMatch(/Everyone else has left\. Send the code to a friend/);
    expect(lobbyHint({ ...o, cities: [me, { ...sam, online: false }] })).toMatch(
      /^Waiting for Samton to come back/,
    );
    expect(lobbyHint({ ...o, cities: [me, { ...sam, ready: false }] })).toBe(
      'A rematch: it starts by itself once everyone’s new city is ready.',
    );
    const first = { ...o, auto: false };
    expect(lobbyHint({ ...first, cities: [me] })).toMatch(/a match needs 2 to 4 players/);
    expect(lobbyHint({ ...first, cities: [me, sam] })).toMatch(/^2 players ready/);
    expect(lobbyHint({ ...first, isHost: false, hostName: 'Samton', cities: [me, sam] })).toBe(
      'Waiting for Samton to start the match.',
    );
  });

  it('the rematch button says it’s with someone new when nobody’s left', () => {
    expect(rematchButton(1, [me, sam]).text).toBe('Rematch');
    expect(rematchButton(1, [me, { ...sam, out: true }]).text).toBe('Play again with someone new');
    expect(rematchButton(1, [me, { ...sam, online: false }]).text).toBe('Play again with someone new');
  });

  it('a match cut short never talks of a region', () => {
    const left = 'Ada left, and the match ran in their browser: it ends here.';
    expect(cutWords(left, 'p2p')).toBe(left);
    for (const why of ['Ada’s region closed', 'The match’s region closed', null])
      for (const kind of ['online', 'p2p', null] as const)
        expect(cutWords(why, kind)).not.toMatch(/region|neighbour/i);
  });
});
