/**
 * Two bad players among four in a street, writing their own messages (fixed seeds): wrong types, numbers past every
 * bound, other people's numbers, words where numbers belong, too many and too fast, in a shared city's room and in a
 * region somebody is visiting. And two good ones, whose pages take all that comes of it.
 *
 * What must hold: nothing throws, in the room or on a page; the good ones stay connected; whatever reaches them is
 * whole numbers in their bounds, from whoever really sent it, with no word of the sender's own in it; no more than so
 * many a second; and nothing is written down.
 */
import { describe, expect, it } from 'vitest';
import { MATCH } from '../src/data/match';
import { PLAIN } from '../src/look/look';
import { Company, type FriendHere } from '../src/inside/company';
import { gather } from '../src/inside/gather';
import { pretend } from '../src/inside/pretend';
import { openSite } from '../src/inside/site';
import type { ClientWorld } from '../src/client/world';
import { READY_COASTERS } from '../src/data/park';
import { StreetBox } from '../src/net/streetLine';
import { Riders, type Seen } from '../src/seat/riders';
import { BACK, GONE, riderOf, TIMES, Together, WAITS } from '../src/seat/together';
import type { ParkThing } from '../src/sim/park/plan';
import { Rng } from '../src/sim/rng';
import { Friend } from '../src/street/mates/friend';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../relay/region';
import { MemoryStore, ROOM_LIMITS, type Conn, type Room } from '../relay/room';
import { PROTOCOL_VERSION } from '../relay/protocol';
import { DOINGS, LOOK, RIDES, ROOM_TOYS, STREET_LIMITS, type StreetPlace } from '../relay/street';
import { GAME, type StreetGame } from '../relay/streetGame';
import { FakeClock, makeRoom } from '../relay/tests/harness';

type Msg = { t: string; [k: string]: unknown };

/** What a field may hold instead of what it should. */
const WRONG: readonly unknown[] = [
  ...[null, '', '<img src=x>', 'hello from Eve', '__proto__', 'toString', 'a'.repeat(900), true, false],
  ...[[], {}, [[]], [null], [1], { x: 1 }, { length: 7 }, Array.from({ length: 400 }, (_, k) => k)],
  ...[-1, 0, 0.5, 99, 1e6, 1e9, -1e9, 1e300, 2 ** 53, 101, 102],
];
/** Nothing of these may ever come out at the other end. */
const THEIRS = /img|hello|Eve|proto|toString|aaaa/;

/** A message a good page might send. */
function word(r: Rng, now: number): Msg {
  const m = (lo: number, hi: number) => Math.round(r.range(lo, hi));
  const sample = (doing: number) => [
    ...[now % 1e9, m(0, 204_800), m(-200, 6000), m(0, 204_800), m(-3141, 3141), m(-300, 1600), doing],
  ];
  switch (r.int(10)) {
    case 0:
      return { t: 'st', up: true };
    case 1:
      return { t: 'cheer', e: r.int(MATCH.emotes.length) };
    case 2:
    case 3: {
      const k = r.int(8);
      if (k < 2) {
        const at = [m(0, 2048), m(0, 40), m(0, 2048), r.range(-3, 3)];
        return k
          ? { t: 'sg', a: 'make', kind: 'race', at, to: [m(0, 2048), m(0, 2048)], len: m(60, 4000) }
          : { t: 'sg', a: 'make', kind: 'hide', at };
      }
      if (k === 2) return { t: 'sg', a: 'done', ms: m(0, 90_000) };
      return { t: 'sg', a: r.pick(['join', 'join', 'leave', 'start', 'start', 'again', 'due']) };
    }
    case 4:
    case 5: {
      const spot = [r.int(2), r.int(400), r.int(4), m(-400, 400), m(0, 250), m(-400, 400), m(-3141, 3141)];
      return {
        ...{ t: 'st', s: sample(DOINGS.indexOf('inside')), r: [...spot, m(0, 400), r.int(DOINGS.length)] },
        ...(r.chance(0.5) ? { y: Array.from({ length: 3 * (1 + r.int(4)) }, () => r.int(2)) } : {}),
        ...(r.chance(0.3) ? { h: r.int(9) } : {}),
      };
    }
    case 6: {
      // (On one of the two coasters there are, more often than not.)
      const k = [
        r.chance(0.7) ? 1 + r.int(2) : 3 + r.int(400),
        r.int(10),
        now + m(-60_000, 10_000),
        r.int(3),
        r.int(2),
      ];
      return { t: 'st', s: sample(DOINGS.indexOf('inside')), k };
    }
    default:
      return {
        ...{ t: 'st', s: sample(r.int(DOINGS.length)) },
        ...(r.chance(0.3) ? { b: r.int(9) } : {}),
        ...(r.chance(0.3) ? { c: r.int(9) } : {}),
        ...(r.chance(0.3)
          ? {
              w: {
                cap: '#a1b2c3',
                car: r.chance(0.5) ? [r.pick(['van', 'tram', 'boat', 'hatch', 'bus']), '#445566'] : null,
                l: Array.from({ length: 17 }, () => r.int(40)),
              },
            }
          : {}),
      };
  }
}

/** The same with things in it that don't belong: what a bad one sends. */
function bad(r: Rng, now: number): string {
  if (r.chance(0.04)) return r.pick(['{"t":"st"', '{"t":"st","s":[0,1e999,0,0,0,0,0]}', '{"t":"st","s":7}']);
  const m = word(r, now);
  for (let n = r.int(3); n >= 0; n--) {
    const spots: [Record<string, unknown>, string][] = [];
    const walk = (o: Record<string, unknown>) => {
      for (const k of Object.keys(o)) {
        if (o !== m || k !== 't') spots.push([o, k]);
        if (o[k] && typeof o[k] === 'object') walk(o[k] as Record<string, unknown>);
      }
    };
    walk(m);
    const at = spots.length ? r.pick(spots) : null;
    const wrong = structuredClone(r.pick(WRONG));
    if (!at || r.chance(0.2))
      m[r.pick(['at', 'now', 'from', 'id', 'text', 'name', 'you', 'game', 'w', 'r', 'y'])] = wrong;
    else at[0][at[1]] = wrong;
  }
  return JSON.stringify(m);
}

const whole = (v: unknown, lo: number, hi: number) => {
  expect(Number.isInteger(v), String(v)).toBe(true);
  expect(v as number).toBeGreaterThanOrEqual(lo);
  expect(v as number).toBeLessThanOrEqual(hi);
};
const HEX = /^#[0-9a-f]{6}$/;

/** What a good page may be told of the street, and nothing else. `from`: whoever spoke just now. */
function fine(raw: string, m: Msg, from: number | null, now: number): void {
  // (A kind of car this room doesn't know goes on as one word, for the page to take for a plain one: `isCar`.)
  expect(raw.replace(/"car":\["[a-z0-9-]*"/i, '')).not.toMatch(THEIRS);
  expect(raw.length).toBeLessThan(2000);
  const keys = Object.keys(m).sort().join();
  if (m.t === 'cheer') {
    expect(keys).toBe('e,from,t');
    whole(m.e, 0, MATCH.emotes.length - 1);
    if (from) expect(m.from).toBe(from);
    return;
  }
  if (m.t === 'sg') {
    expect(keys).toBe('game,now,t');
    expect(m.now).toBe(now);
    const g = m.game as StreetGame | null;
    if (!g) return;
    expect(GAME.most).toBeGreaterThanOrEqual(g.players.length);
    expect(new Set(g.players.map((p) => p.id)).size).toBe(g.players.length);
    expect(g.players.some((p) => p.id === g.by && p.state !== 'out')).toBe(true);
    for (const v of [...g.at, ...(g.to ?? [])]) expect(Number.isFinite(v)).toBe(true);
    // (It is played in the city: nobody who joins is set down off the edge of it.)
    for (const v of [g.at[0], g.at[2], ...(g.to ?? [])]) expect(v >= 0 && v <= 2048, String(v)).toBe(true);
    if (g.seeker !== undefined) expect(g.players.some((p) => p.id === g.seeker)).toBe(true);
    return;
  }
  expect(m.t).toBe('st');
  if (m.slow) return;
  if (from) expect(m.from).toBe(from);
  if (m.up) return expect(keys).toBe('from,t,up');
  for (const k of Object.keys(m))
    expect(['t', 'from', 's', 'w', 'b', 'r', 'y', 'h', 'c', 'k', 'at']).toContain(k);
  const s = m.s as number[];
  expect(s).toHaveLength(7);
  for (const v of s) whole(v, -1e6, 1e11);
  whole(s[6], 0, DOINGS.length - 1);
  for (const k of ['b', 'c', 'h']) if (m[k] !== undefined) whole(m[k], 0, 1e6);
  if (m.r !== undefined) {
    expect(m.r).toHaveLength(9);
    for (const v of m.r as number[]) whole(v, -7000, 1e9);
  }
  if (m.k !== undefined) {
    expect(m.k).toHaveLength(5);
    const [coaster, seat, at, state, hands] = m.k as number[];
    whole(coaster, 1, 1e9);
    whole(seat, 0, RIDES.seats - 1);
    whole(state, 0, 2);
    whole(hands, 0, 1);
    // (One said a while ago is told to whoever comes now.)
    if (from) whole(at, now - RIDES.ago, now + (state ? RIDES.slip : RIDES.ahead));
    expect(m.r).toBeUndefined();
  }
  // The time friends dance by is the room's own, whatever a player says it is.
  const inside = m.r !== undefined || m.k !== undefined;
  if (from || m.at !== undefined) expect(m.at).toBe(inside ? now : undefined);
  if (m.y !== undefined) {
    expect((m.y as number[]).length).toBeLessThanOrEqual(ROOM_TOYS.most * 3);
    for (const v of m.y as number[]) whole(v, 0, 65_535);
  }
  const w = m.w as { cap: string; car: [string, string] | null; l?: number[] } | undefined;
  if (!w) return;
  expect(Object.keys(w).every((k) => ['cap', 'car', 'l'].includes(k))).toBe(true);
  expect(w.cap).toMatch(HEX);
  if (w.car) {
    expect(w.car).toHaveLength(2);
    expect(w.car[0]).toMatch(/^[a-z][a-z0-9-]{0,15}$/i);
    expect(w.car[1]).toMatch(HEX);
  }
  if (w.l) {
    expect(w.l.length).toBeLessThanOrEqual(LOOK.slots);
    for (const v of w.l) whole(v, 0, LOOK.most);
  }
}

const rooms = gather(
  import.meta.glob<Record<string, unknown>>('../src/models/recipes/inside/*/*.ts', { eager: true }),
);
const site = openSite(
  pretend({ design: 'C001', seed: 3, when: { hour: 11, season: 'summer', weather: 'clear' } }),
  rooms.get('C001') ?? null,
);

/** A park with two coasters. */
const things = new Map<number, ParkThing>();
things.set(9, {
  id: 9,
  kind: 'gate',
  u: 0,
  v: 0,
  turn: 0,
  y: 2,
  cost: 0,
  born: 0,
  at: { x: 900, z: 900, angle: 0.4 },
});
for (const id of [1, 2])
  things.set(id, {
    ...{ id, kind: 'coaster', u: id * 60, v: 0, turn: 1, y: 2, cost: 0, born: 0 },
    ring: READY_COASTERS[id - 1]!.ring,
  });
/** How long once round takes, for whoever sits there (ms); and the longest a page may have them wait. */
const ROUND = 30_000;
const WAIT = ROUND + TIMES.back + TIMES.gap + RIDES.slip + 2000;

/**
 * A good player's page, as far as it can go without a screen: friends in the street, in the room they are in, and on
 * their coaster, where they go round and round.
 */
class Page {
  readonly riders = new Riders({ park: { things } } as unknown as ClientWorld);
  readonly seat: Together;
  private since: number;
  private left = 0;
  rounds = 0;
  readonly box = new StreetBox();
  readonly friends = new Map<number, Friend>();
  readonly company: Company;
  readonly calls: number[] = [];

  constructor(now: number) {
    this.since = now;
    const { friends } = this;
    this.seat = new Together(1, ROUND, () => ({
      ...{ you: 1, others: 3, sure: true, now: () => this.now, tell: () => undefined },
      riders: (c) => this.aboard().filter((o) => o.coaster === c),
    }));
    this.aboard = () =>
      [...friends].flatMap(([id, f]): Seen[] => {
        const k = f.said?.m.k;
        return k && things.has(k[0])
          ? [{ ...riderOf(id, k), coaster: k[0], look: f.look ?? PLAIN, shirt: '#d8433b' }]
          : [];
      });
    this.company = new Company([0, 7, 0], site, { toy: () => undefined, heard: () => undefined }, false, now);
    this.company.meet({
      friends: this.friends as unknown as ReadonlyMap<number, FriendHere>,
      ...{ you: 1, others: 3, look: { cap: '#d8433b', car: null } },
      ...{ door: { x: 0, y: 0, z: 0, heading: 0 }, slow: false },
      time: (at) => this.box.clock.now(at),
      send: () => undefined,
    });
    this.box.listen((w, at) => {
      if (w.t !== 'st' || 'slow' in w) return;
      let f = this.friends.get(w.from);
      if ('up' in w) {
        f?.dispose();
        this.friends.delete(w.from);
        return this.company.gone(w.from, false);
      }
      if (!f) this.friends.set(w.from, (f = new Friend(w.from, '#2f7fd0')));
      if (f.hear(w, at) === 'call') this.calls.push(at);
      this.company.hear(f as unknown as FriendHere, w as StreetPlace, at);
    });
  }
  private aboard: () => Seen[];
  private now = 0;
  hear(m: Msg, at: number): void {
    this.box.hear(m as never, at);
  }
  /** Once round after another, whatever the others say. */
  private ride(now: number): void {
    const { seat } = this;
    this.now = now;
    if (seat.frame(now)) {
      this.left = now;
      this.rounds++;
    }
    for (const o of seat.here()) whole(o.seat, 0, RIDES.seats - 1);
    if (seat.state === WAITS) expect(now - this.since, 'they wait for ever').toBeLessThan(WAIT);
    else if (seat.state === GONE) {
      finite(seat.at);
      // It has left when it did, give or take a moment.
      expect(Math.abs(seat.at - this.left)).toBeLessThan(TIMES.same * 2 + 500);
      if (now >= seat.at + ROUND) seat.back();
    } else if (seat.state === BACK) {
      seat.again(now);
      this.since = now;
    }
    const mine = { coaster: 1, with: new Set(seat.here().map((o) => o.id)) };
    this.riders.frame(this.aboard(), now, 1 / 30, { x: 900, z: 900 }, mine);
    for (const id of this.friends.keys()) {
      const at = this.riders.spot(id);
      if (at) for (const v of [at.x, at.y, at.z, at.nth]) finite(v);
    }
  }
  frame(now: number): void {
    for (const f of this.friends.values()) {
      expect(f.look).toEqual({ ...PLAIN, ...f.look });
      f.show(now, 1 / 30, null, false, null);
      if (f.at) for (const v of [f.at.x, f.at.y, f.at.z, f.at.heading, f.at.speed, f.scale]) finite(v);
      for (const v of f.group.position.toArray()) finite(v);
    }
    this.ride(now);
    this.company.frame(now, 1 / 30, { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' });
    for (const s of this.company.shown) for (const v of [...s.at, s.face, s.seen ?? 0]) finite(v);
  }
}
const finite = (v: number) => expect(Number.isFinite(v), String(v)).toBe(true);

interface Player {
  id: number;
  closed: string | null;
  got: { at: number; m: Msg }[];
  say(raw: string): void;
}

/** Everybody talks at once for a while, and the good ones' pages show it. */
function talk(
  r: Rng,
  clock: FakeClock,
  good: Player[],
  evil: Player[],
  speaker: { id: number | null },
  again: (p: Player) => void,
  steps = 900,
): void {
  const pages = good.map(() => new Page(clock.t));
  let read = good.map((p) => p.got.length);
  for (let k = 0; k < steps; k++) {
    for (const p of [...good, ...evil]) {
      const isEvil = evil.includes(p);
      const n = isEvil ? r.pick([0, 1, 1, 2, r.chance(0.02) ? 120 : 1]) : r.chance(0.25) ? 1 : 0;
      for (let i = 0; i < n && !p.closed; i++) {
        speaker.id = p.id;
        p.say(isEvil ? bad(r, clock.t) : JSON.stringify(word(r, clock.t)));
        speaker.id = null;
      }
      if (p.closed && isEvil) again(p);
      else expect(p.closed, 'a good player stays').toBeNull();
    }
    clock.advance(r.pick([20, 100, 150, 400]));
    read = good.map((p, i) => {
      for (const { at, m } of p.got.slice(read[i]!)) pages[i]!.hear(m, at);
      pages[i]!.frame(clock.t);
      return p.got.length;
    });
  }
  const seconds = (clock.t - good[0]!.got[0]!.at) / 1000;
  for (const [i, p] of good.entries()) {
    const words = p.got.filter((g) => g.m.t === 'st' && !g.m.up).length;
    expect(words).toBeGreaterThan(50);
    expect(words).toBeLessThanOrEqual(STREET_LIMITS.roomBurst + STREET_LIMITS.roomRate * seconds);
    // A call is a card on the screen and a sound: each friend's are a good while apart, whatever their page says.
    expect(pages[i]!.calls.length).toBeLessThanOrEqual(3 * (2 + seconds / 3));
    expect(pages[i]!.rounds).toBeGreaterThan(1);
  }
}

const seeds = Array.from(
  { length: Number(process.env.FUZZ_SEEDS ?? 5) },
  (_, k) => `${process.env.FUZZ_SEED ?? 'street'}-${k}`,
);

describe('the street, with somebody in it who writes their own messages', () => {
  it.each(seeds)('a shared city’s room (%s)', (seed) => {
    const r = Rng.fromSeed(seed);
    const clock = new FakeClock();
    const store = new MemoryStore();
    const room: Room = makeRoom('STREET', store, clock, ROOM_LIMITS);
    const speaker: { id: number | null } = { id: null };
    const join = (p: Partial<Player>, name: string, extra: object = {}): Player => {
      const me = Object.assign(p, { got: p.got ?? [], closed: null }) as Player;
      const conn: Conn = {
        send: (m) => {
          const raw = JSON.stringify(m);
          const back = JSON.parse(raw) as Msg;
          if (back.t === 'welcome') me.id = back.you as number;
          if (!['st', 'sg', 'cheer'].includes(back.t)) return;
          fine(raw, back, back.t === 'sg' ? null : speaker.id, clock.t);
          me.got.push({ at: clock.t, m: back });
        },
        close: (_c, why) => (me.closed ??= why || 'closed'),
      };
      me.say = (raw) => room.message(conn, raw);
      room.open(conn);
      me.say(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name, color: 0, ...extra }));
      return me;
    };
    const ada = join({}, 'Ada', { create: { cityName: 'Port Mates', speed: 0 } });
    const meta = { id: 'up', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'P', population: 0 };
    ada.say(JSON.stringify({ t: 'snap', meta, part: 0, data: 'AAAA' }));
    const good = [ada, join({}, 'Ben')];
    const evil = [join({}, 'Mal'), join({}, 'Val')];
    clock.advance(5000);
    const rows = store.rowsWritten;
    let joined = 0;
    talk(r, clock, good, evil, speaker, (p) => {
      joined++;
      join(p, 'Mal');
    });
    // Only coming and going is ever written down.
    clock.advance(5000);
    expect(store.rowsWritten - rows).toBeLessThanOrEqual(4 * joined + 2);
  });

  it.each(seeds)('a city of a region somebody is visiting (%s)', (seed) => {
    const r = Rng.fromSeed(`${seed} region`);
    const clock = new FakeClock();
    const store = new MemoryRegionStore();
    const region = new RegionRoom('7STREE', 'online', store, clock);
    const speaker: { id: number | null } = { id: null };
    const join = (p: Partial<Player>, mayor: string, extra: object): Player => {
      const me = Object.assign(p, { got: p.got ?? [], closed: null }) as Player;
      const conn: RegionConn = {
        send: (m) => {
          const raw = JSON.stringify(m);
          const back = JSON.parse(raw) as Msg;
          if (back.t === 'stwho') {
            me.id = back.you as number;
            for (const o of back.list as { name: string }[]) expect(o.name).toMatch(/^(Ada|Ben|Mal|Val)$/);
          }
          if (!['st', 'sg', 'cheer'].includes(back.t)) return;
          fine(raw, back, back.t === 'sg' ? null : speaker.id, clock.t);
          me.got.push({ at: clock.t, m: back });
        },
        close: (_c, why) => (me.closed ??= why || 'closed'),
      };
      me.say = (raw) => region.message(conn, raw);
      region.open(conn);
      me.say(JSON.stringify({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color: 0, ...extra }));
      return me;
    };
    const visitor = (p: Partial<Player>, name: string) => {
      const me = join(p, name, { city: '', visitor: true });
      me.say(JSON.stringify({ t: 'stin', city: 1 }));
      return me;
    };
    const ada = join({}, 'Ada', { city: 'Adaton', create: { name: 'Vale' } });
    const good = [ada, visitor({}, 'Ben')];
    const evil = [visitor({}, 'Mal'), visitor({}, 'Val')];
    expect([ada, ...evil].map((p) => p.id)).toEqual([1, 102, 103]);
    clock.advance(5000);
    const rows = store.rowsWritten;
    talk(r, clock, good, evil, speaker, (p) => {
      if (!p.closed) return;
      visitor(p, 'Mal');
    });
    clock.advance(5000);
    expect(store.rowsWritten).toBe(rows);
  });
});
