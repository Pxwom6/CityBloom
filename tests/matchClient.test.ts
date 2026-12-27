import { describe, expect, it, vi } from 'vitest';
import { MatchClient, type MatchHost } from '../src/client/matchClient';
import { defaultMatch, matchEndTick } from '../src/data/match';
import { loopbackPair, type Link } from '../src/net/link';
import { attach, type Hub } from '../src/net/p2p';
import { RegionLink, type CityPort } from '../src/net/regionLink';
import type { RegionReport } from '../src/sim/systems/region';
import {
  MemoryRegionStore,
  RegionRoom,
  type RegionConn,
  type RegionMeta,
  type RegionView,
} from '../relay/region';
import type { MatchView } from '../relay/match';

/**
 * M43, the page's side of a match: its clock follows the room's (a page that took the countdown late
 * moves its start up to the room's word, never back), its reports carry the round, Race's tick and
 * the last report's hash, and nothing can be built before the start.
 */
function client(rematch: MatchHost['rematch'] = () => undefined) {
  const clocks: unknown[] = [];
  let tick = 0;
  const host: MatchHost = {
    matchClock: (c) => clocks.push(c),
    hash: () => Promise.resolve('abcd1234'),
    tick: () => tick,
    population: () => 0,
    showSpeed: () => undefined,
    notify: () => undefined,
    rematch,
  };
  const c = new MatchClient(host);
  c.begin({ invite: '7ABCDE', kind: 'online', round: 1, city: 'Adaton' });
  return { c, clocks, setTick: (t: number) => (tick = t) };
}

const region = (match: MatchView): RegionView =>
  ({
    code: '7ABCDE',
    name: 'Quick match',
    kind: 'online',
    cities: [],
    project: {} as RegionView['project'],
    host: 1,
    rules: { war: false } as RegionView['rules'],
    match,
  }) as RegionView;

const settings = { ...defaultMatch('mabc12'), minutes: 15 };

describe('M43 the page’s match clock', () => {
  it('starts at the room’s word, and only ever moves earlier to it', () => {
    const { c, clocks } = client();
    expect(c.refusal()).toMatch(/hasn’t started/);
    c.view(region({ settings, phase: 'countdown', round: 1, startIn: 5_000, endsIn: 905_000, players: [] }));
    expect(clocks).toEqual([{ startIn: 5_000, endTick: 15 * 60 * 24 }]);
    const end = c.endsAt;
    // A score line says the timer ends 3 s sooner than this page thinks: it took the countdown late.
    const now = performance.now();
    c.message({ t: 'mscores', round: 1, rows: [], left: end - now - 3_000 });
    expect(c.endsAt).toBeLessThan(end - 2_900);
    expect(clocks).toHaveLength(2);
    const second = clocks[1] as { startIn: number };
    expect(second.startIn).toBeLessThan(5_000 - 2_900);
    // A line that arrived late itself (more time left than the page thinks) changes nothing.
    c.message({ t: 'mscores', round: 1, rows: [], left: c.endsAt - performance.now() + 2_000 });
    expect(clocks).toHaveLength(2);
  });

  it('of a phone that slept over the end of it catches up: the room still waits for its last report', () => {
    const { c, clocks } = client();
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    try {
      const on = { settings, round: 1, players: [{ slot: 1, ready: true }] };
      c.view(region({ ...on, phase: 'playing', startIn: 0, endsIn: 900_000 }));
      expect(clocks).toEqual([{ startIn: 0, endTick: matchEndTick(settings) }]);
      // (Its own clock stood still from the tenth minute on.)
      now.mockReturnValue(601_000);
      c.view(region({ ...on, phase: 'final', endedBy: 'time', startIn: -902_000, endsIn: -2000 }));
      expect(clocks.at(-1)).toEqual({ startIn: -902_000, endTick: matchEndTick(settings) });
      expect(c.timeLeft()).toBe(0);
    } finally {
      now.mockRestore();
    }
  });

  it('that began again without this page takes it along: it sits that round out, and is in the next', () => {
    const next: number[] = [];
    const { c } = client((s) => next.push(s.round));
    c.attach({ slot: 1, secret: 's', state: 'in', sendMatch: () => true } as unknown as RegionLink);
    const on = { settings, players: [{ slot: 1, ready: true }] };
    c.view(region({ ...on, phase: 'over', round: 1 }));
    c.view(region({ ...on, phase: 'over', round: 2 }));
    expect(next).toEqual([]);
    c.view(region({ ...on, phase: 'playing', round: 3, startIn: -9000, endsIn: 9000 }));
    c.view(region({ ...on, phase: 'playing', round: 3, startIn: -9500, endsIn: 8500 }));
    expect(next).toEqual([3]);
  });

  it('adds the round, Race’s tick and, at the end, the hash to its reports', async () => {
    const { c, setTick } = client();
    const report = { population: 1, match: { tick: 100, treasury: 1, assets: 0, approval: 50 } } as never;
    expect(c.extend(report)).toMatchObject({ match: { round: 1 } });
    c.view(region({ settings, phase: 'playing', round: 1, startIn: -1_000, endsIn: 899_000, players: [] }));
    setTick(15 * 60 * 24);
    expect(c.refusal()).toBe('The match is over');
  });
});

describe('who won', () => {
  it('is the results card’s to say: the room’s notice of it isn’t shown over the card', () => {
    const { c } = client();
    c.view(region({ settings, phase: 'playing', round: 1, startIn: -1_000, endsIn: 899_000, players: [] }));
    expect(c.message({ t: 'notice', text: 'Samville won the match' })).toBe(true);
    expect(c.message({ t: 'notice', text: 'The match is over' })).toBe(true);
    // Any other notice still goes on to the player.
    expect(c.message({ t: 'notice', text: 'Samville left the region' })).toBe(false);
  });
});

/**
 * A peer-to-peer rematch (the Mac's GPU run, December 2026): the host's page waits a moment before it
 * reloads, so a guest that reloads faster gets into the region the old page still holds, says there that
 * it's ready, and is dropped when that page goes. The region opened again from the host's record hasn't
 * heard it: the guest has to say so again, or the round never starts.
 */
describe('M43 a rematch when the guest is back before the host', () => {
  const report = (): RegionReport =>
    ({
      population: 0,
      kind: 'suburb',
      workers: 0,
      jobs: 0,
      shoppers: 0,
      offers: { buy: { power: 0, water: 0, garbage: 0 }, sell: { power: 0, water: 0, garbage: 0 } },
      deals: [],
      projectBuilt: false,
      match: { tick: 0, treasury: 100_000, assets: 0, approval: 50 },
    }) as unknown as RegionReport;
  const city = (name: string): CityPort => ({
    command: () => Promise.resolve({ ok: true } as never),
    report: () => Promise.resolve(report()),
    save: () => Promise.resolve({} as never),
    cityName: () => name,
  });
  /** A region in a host's page, from its record; `close` is that page going. */
  const page = (meta: RegionMeta | null) => {
    const store = new MemoryRegionStore();
    if (meta) store.meta = JSON.parse(JSON.stringify(meta)) as RegionMeta;
    const hub = new RegionRoom('AMATCH', 'p2p', store, {
      now: () => Date.now(),
      later: (ms, fn) => {
        const t = setTimeout(fn, ms);
        return () => clearTimeout(t);
      },
    });
    const ends: Link[] = [];
    return {
      hub,
      connect: (): Promise<Link> => {
        const [mine, theirs] = loopbackPair();
        attach(hub as Hub<RegionConn>, theirs);
        ends.push(theirs);
        return Promise.resolve(mine);
      },
      close: () => ends.forEach((l) => l.close()),
    };
  };
  const player = (name: string, round: number, connect: () => Promise<Link>, extra: object) => {
    const { c } = client();
    c.begin({ invite: 'AMATCH-KEY', kind: 'p2p', round, city: name });
    const link = new RegionLink(city(name), connect, { mayor: name, color: 0, ...extra });
    c.attach(link);
    return { c, link };
  };

  it('says it is ready again to the region the host opens after its reload', async () => {
    // Round 1: the host and a guest have their places.
    const first = page(null);
    const a1 = player('Ada', 1, first.connect, { create: { name: 'Quick match', match: settings } });
    await a1.link.start();
    const b1 = player('Sam', 1, first.connect, {});
    await b1.link.start();
    const place = (l: RegionLink) => ({ rejoin: { slot: l.slot, secret: l.secret } });
    // A rematch: the host keeps the region's record as the new round begins, nobody ready yet.
    const record = first.hub.record()!;
    record.match = { ...record.match!, round: 2, auto: true, lobbyAt: Date.now() };
    for (const p of record.match.players) p.ready = false;
    await Promise.all([a1.link.leave(), b1.link.leave()]);

    // The guest is back first, in the region the host's old page still holds.
    const old = page(record);
    let host = old;
    const b2 = player('Sam', 2, () => host.connect(), place(b1.link));
    await b2.link.start();
    const ready = (r: RegionRoom, slot: number) =>
      r.record()!.match!.players.find((p) => p.slot === slot)?.ready;
    await vi.waitFor(() => expect(ready(old.hub, b2.link.slot)).toBe(true));
    // The host's page reloads: a new region from the record, and the old one gone.
    host = page(record);
    old.close();
    const a2 = player('Ada', 2, host.connect, place(a1.link));
    await a2.link.start();
    await vi.waitFor(() => expect(ready(host.hub, b2.link.slot)).toBe(true), { timeout: 4000 });
    // So the round starts by itself.
    await vi.waitFor(() => expect(host.hub.record()!.match!.phase).toBe('countdown'), { timeout: 4000 });
  });
});
