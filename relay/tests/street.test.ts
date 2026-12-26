import { describe, expect, it } from 'vitest';
import { MATCH } from '../../src/data/match';
import { MemoryStore, Room, type Conn } from '../room';
import { MemoryRegionStore, RegionRoom, type RegionConn, type RegionRoomMsg } from '../region';
import { RegionHost, type HostSocket, type SocketTag } from '../objects';
import { PROTOCOL_VERSION, STREET_PROTOCOL, parseClientMsg, type RoomMsg } from '../protocol';
import {
  STREET_LIMITS,
  StreetDesk,
  cleanLook,
  cleanSample,
  cleanStreet,
  type StreetNews,
  type StreetSample,
  DOINGS,
} from '../street';
import { GAME } from '../streetGame';
import { nodeSql } from '../nodeSql';
import { FakeClock, makeRoom } from './harness';

/**
 * Friends down in the street (docs/plans/street-mates.md): who is told what, how often, and what becomes of messages
 * that make no sense, of too many, of a game somebody drops out of, and of a line that comes back.
 */
interface Raw<M> {
  got: M[];
  closed: string | null;
  say(m: object | string): void;
  drop(): void;
}
type News = { t: string; from?: number; [k: string]: unknown };
const of = (r: Raw<RoomMsg> | Raw<RegionRoomMsg>, t: string) => (r.got as News[]).filter((m) => m.t === t);
const at = (
  x: number,
  z: number,
  more: { k?: number; v?: number; d?: number; y?: number } = {},
): StreetSample => [more.k ?? 0, x * 100, (more.y ?? 0) * 100, z * 100, 0, more.v ?? 0, more.d ?? 0];

function join(room: Room, name: string, extra: object = {}): Raw<RoomMsg> {
  const r: Raw<RoomMsg> = {
    got: [],
    closed: null,
    say: (m) => room.message(conn, typeof m === 'string' ? m : JSON.stringify(m)),
    drop: () => room.closed(conn),
  };
  const conn: Conn = { send: (m) => r.got.push(m), close: (_c, why) => (r.closed ??= why || 'closed') };
  room.open(conn);
  r.say({ t: 'hello', v: PROTOCOL_VERSION, name, color: 0, ...extra });
  return r;
}

function shared(names = ['Ben', 'Cam']) {
  const clock = new FakeClock();
  const store = new MemoryStore();
  const room = makeRoom('STREET', store, clock, {});
  const ada = join(room, 'Ada', { create: { cityName: 'Port Mates', speed: 0 } });
  ada.say({
    t: 'snap',
    meta: { id: 'up', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'Port Mates', population: 0 },
    part: 0,
    data: 'AAAA',
  });
  const rest = names.map((n) => join(room, n));
  for (const r of [ada, ...rest]) r.got.length = 0;
  return { clock, store, room, ada, rest, ben: rest[0]!, cam: rest[1]! };
}

describe('what a page says of the street', () => {
  it('is cleaned: whole numbers in their bounds, or nothing at all', () => {
    expect(cleanSample([5, 1.4, -2, 3, 0.2, 560, 2])).toEqual([5, 1, -2, 3, 0, 560, 2]);
    for (const bad of [
      null,
      'x',
      [],
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5, 6, 7, 8],
      [1, NaN, 0, 0, 0, 0, 0],
      [1, Infinity, 0, 0, 0, 0, 0],
      [1, 1e9, 0, 0, 0, 0, 0],
      [-1, 0, 0, 0, 0, 0, 0],
      [1, 0, 1e6, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 99_999, 0],
      [1, 0, 0, 0, 0, 0, DOINGS.length],
      [1, '2', 0, 0, 0, 0, 0],
      [1, [2], 0, 0, 0, 0, 0],
    ])
      expect(cleanSample(bad), JSON.stringify(bad)).toBeNull();
  });

  it('a look that can’t be read is the plain one, and a kind of car nobody knows is passed on for the page to judge', () => {
    const plain = { cap: '#d8433b', car: null };
    for (const bad of [null, 7, 'x', [], { cap: '<b>', car: 'x' }]) expect(cleanLook(bad)).toEqual(plain);
    expect(cleanLook({ cap: '#ABCDEF', car: ['icecream', '#112233'], more: 'x' })).toEqual({
      cap: '#abcdef',
      car: ['icecream', '#112233'],
    });
    expect(cleanLook({ car: ['<script>', 'red'] }).car).toEqual(['hatch', '#d8433b']);
    expect(cleanLook({ car: ['toString'.repeat(4), '#112233'] }).car![0]).toBe('hatch');
  });

  it('a game asked for with nonsense is nothing', () => {
    const ok = { t: 'sg', a: 'make', kind: 'race', at: [1, 2, 3, 0.5], to: [400, 9], len: 500 };
    expect(cleanStreet(ok)).toEqual(ok);
    for (const bad of [
      { kind: 'chess' },
      { at: [1, 2, 3] },
      { at: [1, 2, 3, 99] },
      { to: [1] },
      { to: [1, null] },
      { len: 1e9 },
      { len: undefined },
      { a: 'win' },
    ])
      expect(cleanStreet({ ...ok, ...bad }), JSON.stringify(bad)).toEqual({ t: 'none' });
    expect(cleanStreet({ t: 'sg', a: 'done', ms: -4 })).toEqual({ t: 'none' });
    // Words of a player's own have nowhere to go.
    expect(JSON.stringify(cleanStreet({ ...ok, text: 'hello', name: 'x' }))).not.toMatch(/hello|name/);
  });
});

describe('friends in one city’s street', () => {
  it('are passed on to the others as they are, and kept nowhere', () => {
    const { ada, ben, cam, store } = shared();
    const rows = store.rowsWritten;
    const w = { cap: '#112233', car: ['van', '#445566'] };
    ben.say({ t: 'st', s: at(10, 20, { d: 5, v: 900 }), w, b: 2, evil: '<img>' });
    for (const r of [ada, cam])
      expect(of(r, 'st')).toEqual([{ t: 'st', from: 2, s: at(10, 20, { d: 5, v: 900 }), w, b: 2 }]);
    expect(of(ben, 'st')).toEqual([]);
    ben.say({ t: 'st', up: true });
    expect(of(ada, 'st').at(-1)).toEqual({ t: 'st', from: 2, up: true });
    // Up already: nobody hears it twice.
    ben.say({ t: 'st', up: true });
    expect(of(ada, 'st')).toHaveLength(2);
    expect(store.rowsWritten).toBe(rows);
  });

  it('nonsense is dropped without a word, and costs nobody their place in the city', () => {
    const { ada, ben } = shared();
    for (const s of [null, [1], ['a', 'b', 'c', 'd', 'e', 'f', 'g'], [0, 1e300, 0, 0, 0, 0, 0]])
      ben.say({ t: 'st', s });
    ben.say({ t: 'sg', a: 'make', kind: '__proto__', at: [0, 0, 0, 0] });
    ben.say('{"t":"st","s":[0,1e999,0,0,0,0,0]}');
    expect(ben.closed).toBeNull();
    expect(ada.got).toEqual([]);
    ben.say({ t: 'st', s: at(1, 1) });
    expect(of(ada, 'st')).toHaveLength(1);
    // (Anything else malformed still ends a connection, as it always has.)
    expect(parseClientMsg('{"t":"here","at":[1]}')).toBeNull();
  });

  it('a flood is cut to what a page honestly sends, and a torrent ends the connection', () => {
    const { clock, ada, ben } = shared();
    for (let k = 0; k < 60; k++) ben.say({ t: 'st', s: at(k, 0, { k, v: 500, d: 1 }) });
    expect(of(ada, 'st').length).toBeLessThanOrEqual(STREET_LIMITS.burst);
    clock.advance(10_000);
    ada.got.length = 0;
    for (let s = 0; s < 10; s++) {
      for (let k = 0; k < 15; k++) ben.say({ t: 'st', s: at(k, 0, { k, v: 500, d: 1 }) });
      clock.advance(1000);
    }
    expect(of(ada, 'st').length).toBeLessThanOrEqual(STREET_LIMITS.burst + 10 * STREET_LIMITS.rate + 1);
    expect(ben.closed).toBeNull();
    for (let k = 0; k < 400 && !ben.closed; k++) ben.say({ t: 'st', s: at(k, 0) });
    expect(ben.closed).toBe('rate');
  });

  it('the whole room has a ceiling too', () => {
    const { ada, rest } = shared(['B', 'C', 'D', 'E', 'F', 'G', 'H']);
    ada.say({ t: 'st', s: at(0, 0) });
    for (let k = 0; k < 14; k++) for (const r of rest) r.say({ t: 'st', s: at(k, 0, { k, v: 400, d: 1 }) });
    expect(of(ada, 'st')).toHaveLength(STREET_LIMITS.roomBurst - 1);
  });

  it('somebody far off hears less of them, and always that they stopped', () => {
    const { clock, ada, ben, cam } = shared();
    cam.say({ t: 'st', s: at(3000, 0) });
    ada.say({ t: 'here', at: null, tool: 'select', cam: [0, 0, 300, 0, 0.5] });
    ada.got.length = 0;
    for (let k = 0; k < 20; k++) {
      ben.say({ t: 'st', s: at(20 + k, 0, { k: k * 200, v: 560, d: 2 }) });
      clock.advance(200);
    }
    expect(of(ada, 'st')).toHaveLength(20);
    expect(of(cam, 'st')).toHaveLength(4);
    ben.say({ t: 'st', s: at(40, 0, { k: 4000 }) });
    expect(of(cam, 'st').at(-1)).toMatchObject({ s: at(40, 0, { k: 4000 }) });
  });

  it('a day of a great many words asks everybody to be brief', () => {
    const clock = new FakeClock();
    const got: StreetNews[] = [];
    const desk = new StreetDesk(
      clock,
      () => [1, 2].map((id) => ({ id, send: (m) => id === 2 && got.push(m) })),
      () => 0,
      {
        ...STREET_LIMITS,
        day: 50 as typeof STREET_LIMITS.day,
      },
    );
    for (let k = 0; k < 60; k++) {
      clock.advance(300);
      desk.message(1, { t: 'st', s: at(k, 0) });
    }
    expect(got.filter((m) => 'slow' in m)).toHaveLength(1);
    // Tomorrow is another day.
    clock.advance(86_400_000);
    for (let k = 0; k < 60; k++) {
      clock.advance(300);
      desk.message(1, { t: 'st', s: at(k, 0) });
    }
    expect(got.filter((m) => 'slow' in m)).toHaveLength(2);
  });

  it('one who comes in later is told who is down there; one whose line goes is gone from it', () => {
    const { room, ada, ben } = shared();
    const w = { cap: '#112233', car: null };
    ben.say({ t: 'st', s: at(5, 5), w });
    const dot = join(room, 'Dot');
    expect(of(dot, 'st')).toEqual([{ t: 'st', from: 2, s: at(5, 5), w }]);
    ben.drop();
    expect(of(ada, 'st').at(-1)).toEqual({ t: 'st', from: 2, up: true });
    const eve = join(room, 'Eve');
    expect(of(eve, 'st')).toEqual([]);
  });

  it('nobody who stays above is sent for: no street, no words, no rows', () => {
    const { clock, ada, ben, store } = shared();
    const rows = store.rowsWritten;
    for (let k = 0; k < 50; k++) {
      ada.say({ t: 'here', at: [k, 0], tool: 'select', cam: [0, 0, 300, 0, 0.5] });
      clock.advance(250);
    }
    expect([...of(ben, 'st'), ...of(ben, 'sg'), ...of(ada, 'st')]).toEqual([]);
    expect(store.rowsWritten).toBe(rows);
    expect(clock.pending).toBe(0);
  });
});

const game = (r: Raw<RoomMsg> | Raw<RegionRoomMsg>) =>
  of(r, 'sg').at(-1)?.game as {
    phase: string;
    players: { id: number; state: string }[];
    until: number;
  } | null;

describe('a game in a room', () => {
  const race = { t: 'sg', a: 'make', kind: 'race', at: [0, 0, 0, 0], to: [400, 0], len: 450 };

  it('is the same on every page from first to last, in a paused city too', () => {
    const { clock, room, ada, ben, cam } = shared();
    expect(room.info.speed).toBe(0);
    // From above there is no start line to ask from.
    ada.say(race);
    expect(game(ada)).toBeNull();
    clock.advance(5000);
    ada.say({ t: 'st', s: at(0, 0) });
    ada.say(race);
    ben.say({ t: 'st', s: at(1, 0) });
    ben.say({ t: 'sg', a: 'join' });
    // One at a time: a second is turned away with how the first stands.
    cam.say({ t: 'st', s: at(2, 0) });
    cam.say(race);
    expect(game(cam)).toMatchObject({ phase: 'gather', by: 1 });
    clock.advance(1000);
    ada.say({ t: 'sg', a: 'start' });
    // The room's own timer starts it: nobody has to move, and the city stands still.
    clock.advance(GAME.ready + 50);
    for (const r of [ada, ben, cam]) expect(game(r)).toMatchObject({ phase: 'go' });
    clock.advance(20_000);
    ada.say({ t: 'st', s: at(399, 0, { v: 2000, d: 5 }) });
    ada.say({ t: 'sg', a: 'done', ms: 19_900 });
    clock.advance(GAME.last + 50);
    for (const r of [ada, ben, cam])
      expect(game(r)).toMatchObject({
        phase: 'over',
        players: [
          { id: 1, ms: 19_900 },
          { id: 2, state: 'in' },
        ],
      });
    expect(of(ada, 'sg').at(-1)).toEqual(of(cam, 'sg').at(-1));
    clock.advance(GAME.over + 50);
    expect(game(ben)).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('goes on without somebody who goes up, and waits a while for a line that drops', () => {
    const { clock, room, ada, ben, cam } = shared();
    for (const r of [ada, ben, cam]) r.say({ t: 'st', s: at(0, 0) });
    ada.say(race);
    ben.say({ t: 'sg', a: 'join' });
    cam.say({ t: 'sg', a: 'join' });
    ada.say({ t: 'sg', a: 'start' });
    clock.advance(GAME.ready + 50);
    cam.say({ t: 'st', up: true });
    expect(game(ada)!.players.find((p) => p.id === 3)!.state).toBe('out');
    const { players } = room as unknown as { players: Map<number, { secret: string }> };
    const { secret } = players.get(2)!;
    ben.drop();
    expect(game(ada)!.players.find((p) => p.id === 2)).toMatchObject({ state: 'in' });
    clock.advance(GAME.grace / 2);
    // Back on a new line: the same player, told of the game it is still in.
    const back = join(room, 'Ben', { rejoin: { id: 2, secret, seq: -1 } });
    expect(game(back)).toMatchObject({ phase: 'go' });
    clock.advance(GAME.grace);
    expect(game(ada)!.players.find((p) => p.id === 2)).toEqual({ id: 2, state: 'in' });
    back.drop();
    clock.advance(GAME.grace + 50);
    expect(game(ada)!.players.find((p) => p.id === 2)!.state).toBe('out');
  });

  it('is left behind by a room that lost it: a page that asks is told there is none', () => {
    const { ada } = shared();
    ada.say({ t: 'st', s: at(0, 0) });
    ada.say({ t: 'sg', a: 'due' });
    expect(of(ada, 'sg')).toMatchObject([{ game: null }]);
  });

  it('needs no timers: a page that says it is due is enough', () => {
    let t = 1000;
    const room = makeRoom('STREEU', new MemoryStore(), { now: () => t }, {});
    const ada = join(room, 'Ada', { create: { cityName: 'Port' } });
    ada.say({ t: 'st', s: at(0, 0) });
    ada.say(race);
    t += 1000;
    ada.say({ t: 'sg', a: 'start' });
    t += GAME.ready;
    ada.say({ t: 'sg', a: 'due' });
    expect(game(ada)).toMatchObject({ phase: 'go' });
    // Everybody gone: the game with them.
    ada.drop();
    expect((room as unknown as { street: unknown }).street).toBeNull();
  });
});

describe('older and newer pages', () => {
  it('a shared city tells a page from before the street to reload', () => {
    const { room } = shared();
    const old = join(room, 'Old', { v: STREET_PROTOCOL - 1 });
    expect(old.got.find((m) => m.t === 'error')).toMatchObject({
      code: 'version',
      text: expect.stringMatching(/newer version of Citybloom: reload to update/) as string,
    });
  });
});

describe('a friend’s city in a region', () => {
  const report = {
    ...{ population: 900, kind: 'suburb', workers: 0, jobs: 0, shoppers: 0, deals: [], projectBuilt: false },
    offers: {
      buy: { power: 0, water: 0, garbage: 0 },
      sell: { power: 0, water: 0, garbage: 0 },
    },
  };
  function region() {
    const clock = new FakeClock();
    const room = new RegionRoom('7STREE', 'online', new MemoryRegionStore(), clock);
    const page = (mayor: string, extra: object = {}): Raw<RegionRoomMsg> => {
      const r: Raw<RegionRoomMsg> = {
        got: [],
        closed: null,
        say: (m) => room.message(conn, typeof m === 'string' ? m : JSON.stringify(m)),
        drop: () => room.closed(conn),
      };
      const conn: RegionConn = { send: (m) => r.got.push(m), close: (_c, why) => (r.closed ??= why) };
      room.open(conn);
      r.say({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color: 0, city: `${mayor}ton`, ...extra });
      return r;
    };
    const ada = page('Ada', { create: { name: 'Vale' } });
    return { clock, room, page, ada };
  }
  const who = (r: Raw<RegionRoomMsg>) =>
    of(r, 'stwho').at(-1) as { you: number; list: { id: number; name: string; color: number }[] } | undefined;

  it('its player and whoever is visiting see each other there, in colours of their own', () => {
    const { page, ada } = region();
    ada.say({ t: 'st', s: at(1, 1) });
    const sam = page('Sam', { visitor: true });
    expect(who(ada)).toBeUndefined();
    sam.say({ t: 'stin', city: 1 });
    expect(who(sam)).toEqual({
      ...{ t: 'stwho', city: 1, you: 101 },
      list: [
        { id: 1, name: 'Ada', color: 0, owner: true },
        { id: 101, name: 'Sam', color: 1 },
      ],
    });
    expect(who(ada)).toMatchObject({ you: 1, list: who(sam)!.list });
    sam.say({ t: 'st', s: at(5, 5) });
    ada.say({ t: 'st', s: at(6, 5) });
    expect(of(ada, 'st')).toEqual([{ t: 'st', from: 101, s: at(5, 5) }]);
    expect(of(sam, 'st')).toEqual([{ t: 'st', from: 1, s: at(6, 5) }]);
    ada.say({ t: 'cheer', e: 4 });
    ada.say({ t: 'cheer', e: 1 });
    ada.say({ t: 'cheer', e: MATCH.emotes.length });
    expect(of(sam, 'cheer')).toEqual([{ t: 'cheer', from: 1, e: 4 }]);
    // A game between the two of them.
    sam.say({ t: 'sg', a: 'make', kind: 'hide', at: [5, 0, 5, 0] });
    ada.say({ t: 'sg', a: 'join' });
    sam.say({ t: 'sg', a: 'start' });
    expect(game(ada)).toMatchObject({ phase: 'ready' });
    sam.drop();
    expect(who(ada)!.list).toEqual([{ id: 1, name: 'Ada', color: 0, owner: true }]);
    expect(of(ada, 'st').at(-1)).toEqual({ t: 'st', from: 101, up: true });
  });

  /** Ada at home, so many friends in her street, and a game of hide and seek that is on. */
  function hiding(...names: string[]) {
    const r = region();
    const visit = (name: string) => {
      const p = r.page(name, { visitor: true });
      p.say({ t: 'stin', city: 1 });
      p.say({ t: 'st', s: at(5, 5) });
      return p;
    };
    const friends = names.map(visit);
    r.ada.say({ t: 'st', s: at(6, 5) });
    r.ada.say({ t: 'sg', a: 'make', kind: 'hide', at: [5, 0, 5, 0] });
    for (const f of friends) f.say({ t: 'sg', a: 'join' });
    r.ada.say({ t: 'sg', a: 'start' });
    expect(game(r.ada)).toMatchObject({ phase: 'ready' });
    return { ...r, visit, friends };
  }
  const playing = (r: Raw<RegionRoomMsg>) =>
    game(r)?.players.filter((p) => p.state !== 'out').map((p) => p.id); // prettier-ignore

  it('a visitor whose page is closed in the middle of a game doesn’t leave whose city it is in it for good', () => {
    const { clock, ada, friends } = hiding('Sam');
    friends[0]!.drop();
    clock.advance(GAME.grace + 1000);
    expect(of(ada, 'sg').at(-1)).toMatchObject({ game: null });
    // And one whose page still has a game that this region has forgotten hears so when it asks.
    ada.got.length = 0;
    clock.advance(5000);
    ada.say({ t: 'sg', a: 'due' });
    expect(of(ada, 'sg')).toEqual([{ t: 'sg', game: null, now: clock.now() }]);
  });

  it('a visitor whose line drops for a moment comes back to the game as who they were, and nobody else does', () => {
    for (const names of [['Sam'], ['Sam', 'Mia']]) {
      const { clock, ada, friends, visit } = hiding(...names);
      const all = playing(ada);
      expect(all).toHaveLength(names.length + 1);
      friends[0]!.drop();
      clock.advance(3000);
      // (Somebody else comes in the meantime.)
      const tom = visit('Tom');
      expect(all).not.toContain(who(tom)!.you);
      const sam = visit('Sam');
      expect(who(sam)!.you).toBe(101);
      expect(game(sam)).toMatchObject({ phase: 'ready' });
      clock.advance(GAME.grace + 1000);
      expect(playing(ada)).toEqual(all);
    }
  });

  it('another city’s player, an older page and somebody with no city in it are left out', () => {
    const { page, ada } = region();
    const ben = page('Ben');
    const sam = page('Sam', { visitor: true });
    sam.say({ t: 'stin', city: 7 });
    sam.say({ t: 'st', s: at(5, 5) });
    expect(who(sam)).toBeUndefined();
    sam.say({ t: 'stin', city: 2 });
    sam.say({ t: 'st', s: at(5, 5) });
    expect(of(ben, 'st')).toHaveLength(1);
    expect(of(ada, 'st')).toHaveLength(0);
    // An older page has a city there: it hears nothing it wouldn't know, and is told once what it is missing. The
    // visitor hears why whose city it is doesn't answer.
    const old = page('Old', { v: STREET_PROTOCOL - 1 });
    old.got.length = 0;
    const kit = page('Kit', { visitor: true });
    for (const city of [3, 2, 3]) kit.say({ t: 'stin', city });
    kit.say({ t: 'st', s: at(1, 1) });
    expect(who(kit)!.list.map((p) => p.name)).toEqual(['Kit']);
    expect(old.got).toEqual([
      { t: 'notice', text: expect.stringMatching(/^Kit is walking about in your city. Reload/) as string },
    ]);
    expect(of(kit, 'notice')[0]).toEqual({
      t: 'notice',
      text: 'Old is here too, but has to reload to see you',
    });
  });

  it('only a page that knows all there may be in a city visits one; an older one is told to reload', () => {
    const { page, ada } = region();
    const old = page('Old', { visitor: true, v: STREET_PROTOCOL - 1 });
    expect(old.got.at(-1)).toMatchObject({
      ...{ t: 'error', code: 'version' },
      text: expect.stringMatching(/newer version of Citybloom: reload to update/) as string,
    });
    expect(old.closed).not.toBeNull();
    expect(ada.closed).toBeNull();
    // (Its own city there goes on as ever.)
    expect(page('Bea', { v: STREET_PROTOCOL - 1 }).closed).toBeNull();
  });

  it('a flood of it leaves the region’s own business its room, and a city reports as ever', () => {
    const { ada, page } = region();
    const sam = page('Sam', { visitor: true });
    sam.say({ t: 'stin', city: 1 });
    for (let k = 0; k < 30; k++) ada.say({ t: 'st', s: at(k, 0, { v: 100, d: 1 }) });
    sam.got.length = 0;
    ada.say({ t: 'report', city: 'Adaton', report });
    expect(of(sam, 'region')).toHaveLength(1);
    expect(ada.closed).toBeNull();
    for (let k = 0; k < 200 && !ada.closed; k++) ada.say({ t: 'st', s: at(k, 0) });
    expect(ada.closed).toBe('rate');
  });

  it('a region that slept knows its visitors again', async () => {
    const clock = new FakeClock();
    const { sql } = await nodeSql();
    const socks: (HostSocket & { got: News[]; tagged: SocketTag | null })[] = [];
    const sock = () => {
      const s = {
        got: [] as News[],
        tagged: null as SocketTag | null,
        send: (t: string) => void s.got.push(JSON.parse(t) as News),
        close: () => undefined,
        tag: () => s.tagged && (JSON.parse(JSON.stringify(s.tagged)) as SocketTag),
        setTag: (t: SocketTag) => void (s.tagged = t),
      };
      socks.push(s);
      return s;
    };
    const host = () => new RegionHost(sql, () => socks, clock);
    let h = host();
    const say = (s: HostSocket, m: object) => h.message(s, JSON.stringify(m));
    const [ada, sam] = [sock(), sock()];
    h.accept(ada, '7STREE', true);
    say(ada, {
      ...{ t: 'rhello', v: PROTOCOL_VERSION, mayor: 'Ada', color: 0, city: 'Adaton' },
      create: { name: 'Vale' },
    });
    h.accept(sam, '7STREE', false);
    say(sam, { t: 'rhello', v: PROTOCOL_VERSION, mayor: 'Sam', color: 0, city: '', visitor: true });
    say(sam, { t: 'stin', city: 1 });
    // Everything in memory goes; the sockets stay.
    h = host();
    say(ada, { t: 'st', s: at(9, 9) });
    expect(sam.got.at(-1)).toEqual({ t: 'st', from: 1, s: at(9, 9) });
    say(sam, { t: 'st', s: at(3, 3) });
    expect(ada.got.at(-1)).toEqual({ t: 'st', from: 101, s: at(3, 3) });
  });
});
