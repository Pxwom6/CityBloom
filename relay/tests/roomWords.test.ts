import { describe, expect, it } from 'vitest';
import { MemoryStore, Room, type Conn } from '../room';
import { MemoryRegionStore, RegionRoom, type RegionConn, type RegionRoomMsg } from '../region';
import {
  KIT_PROTOCOL,
  LIFE_PROTOCOL,
  PROTOCOL_VERSION,
  STREET_PROTOCOL,
  versionWords,
  type RoomMsg,
} from '../protocol';
import { lifeReady } from '../../src/data/cityLife';
import { NEW_LANDS, type MapPreset } from '../../src/data/world';
import { MATCH, defaultMatch } from '../../src/data/match';
import { FakeClock } from './harness';

/**
 * What the rooms say, and to whom (December 2026): nobody is told by name what they just did
 * themselves; a match is called a match; a city that came for a region isn't put in a match's lobby;
 * and a shared city starts at the speed its host had it at.
 */
interface Raw<M> {
  got: M[];
  say(m: object): void;
  drop(): void;
}
const said = (r: Raw<RoomMsg> | Raw<RegionRoomMsg>): string[] =>
  (r.got as { t: string; text?: string }[]).filter((m) => m.t === 'notice').map((m) => m.text!);

function shared(create: object = {}) {
  const store = new MemoryStore();
  const room = new Room('7ROOMS', 'local', store, { now: () => 0 });
  const join = (name: string, color: number, extra: object = {}): Raw<RoomMsg> => {
    const got: RoomMsg[] = [];
    const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
    room.open(conn);
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    say({ t: 'hello', v: PROTOCOL_VERSION, name, color, ...extra });
    return { got, say, drop: () => room.closed(conn) };
  };
  const ada = join('Ada', 0, { create: { cityName: 'Twinbrook', ...create } });
  ada.say({
    t: 'snap',
    meta: { id: 'a', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'Twinbrook', population: 0 },
    part: 0,
    data: 'x',
  });
  return { room, store, join, ada };
}

describe('a shared city’s speed', () => {
  it('starts at the speed its host had it at, paused included; 1× from a page that doesn’t say', () => {
    expect(shared({ speed: 0 }).room.info.speed).toBe(0);
    expect(shared({ speed: 3 }).room.info.speed).toBe(3);
    expect(shared().room.info.speed).toBe(1);
    // Not a speed: as if it hadn't said.
    expect(shared({ speed: 9 }).room.info.speed).toBe(1);
  });

  it('tells the others who changed it, not the player who did', () => {
    const { join, ada } = shared();
    const sam = join('Sam', 1);
    ada.say({ t: 'speed', speed: 0 });
    ada.say({ t: 'speed', speed: 2 });
    expect(said(sam)).toEqual(['Ada paused the city', 'Ada set the city going']);
    expect(said(ada)).toEqual(['Sam is joining']);
    // Both still hear of the speed itself.
    for (const p of [ada, sam])
      expect(p.got.filter((m) => m.t === 'room').at(-1)).toMatchObject({ room: { speed: 2 } });
  });
});

function region(match?: ReturnType<typeof defaultMatch>) {
  const clock = new FakeClock();
  const room = new RegionRoom('7REGNS', 'online', new MemoryRegionStore(), clock);
  const join = (mayor: string, color: number, extra: object = {}): Raw<RegionRoomMsg> => {
    const got: RegionRoomMsg[] = [];
    const conn: RegionConn = { send: (m) => got.push(m), close: () => undefined };
    room.open(conn);
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    say({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color, city: `${mayor}ton`, ...extra });
    return { got, say, drop: () => room.closed(conn) };
  };
  const ada = join('Ada', 0, { create: { name: 'Vale', ...(match ? { match } : {}) } });
  return { clock, room, join, ada };
}
const refused = (r: Raw<RegionRoomMsg>) => r.got.find((m) => m.t === 'error');

describe('a region’s rules', () => {
  it('are told to the others, starting with whether war is on, and not to the host who set them', () => {
    const { join, ada } = region();
    const sam = join('Sam', 1);
    ada.say({ t: 'rrules', rules: { war: true, scale: 'skirmish' } });
    ada.say({ t: 'rrules', rules: { war: false, scale: 'skirmish' } });
    expect(said(sam)).toEqual([
      'War is on: skirmishes only (Adaton set the region’s rules)',
      'War is off (Adaton set the region’s rules)',
    ]);
    expect(said(ada)).toEqual(['Samton joined the region']);
  });
});

describe('a quick match’s words', () => {
  const lobby = () => region({ ...defaultMatch('mabc12'), minutes: 15 });

  it('the new host is told it’s them, the others who it is', () => {
    const { clock, join, ada } = lobby();
    const sam = join('Sam', 1);
    const kit = join('Kit', 2);
    ada.drop();
    clock.advance(MATCH.hostGraceMs + 1);
    expect(said(sam)).toContain('You’re the host now');
    expect(said(sam)).not.toContain('Samton is the host now');
    expect(said(kit)).toContain('Samton is the host now');
  });

  it('a full match says so as a match, and a match that has started says that first', () => {
    const { join, ada } = lobby();
    const all = [ada, ...['Sam', 'Kit', 'Eve'].map((n, k) => join(n, k + 1))];
    expect(refused(join('Bo', 5))).toMatchObject({
      code: 'full',
      text: 'This match is full: four players at most',
    });
    all.forEach((p) => p.say({ t: 'mready', round: 1 }));
    ada.say({ t: 'mstart' });
    expect(refused(join('Bo', 5))).toMatchObject({
      text: 'This match has already started: ask for a place in the next one',
    });
    // A region's own words are as they were.
    const r = region();
    ['Sam', 'Kit', 'Eve'].forEach((n, k) => r.join(n, k + 1));
    expect(refused(r.join('Bo', 5))).toMatchObject({
      text: expect.stringContaining('This region is full: it has places for 4 cities') as string,
    });
  });

  it('a city that came for a region isn’t put in the match’s lobby, and is told where to go', () => {
    const { room, join, ada } = lobby();
    const kit = join('Kit', 2, { for: 'match' });
    const sam = join('Sam', 1, { for: 'region' });
    expect(refused(sam)).toMatchObject({
      code: 'no-region',
      text: expect.stringContaining('That code is a quick match’s') as string,
    });
    expect(room.record()!.cities.map((c) => c.mayor)).toEqual(['Ada', 'Kit']);
    // So the two who came for it can start.
    ada.say({ t: 'mready', round: 1 });
    kit.say({ t: 'mready', round: 1 });
    ada.say({ t: 'mstart' });
    expect(room.record()!.match!.phase).toBe('countdown');
  });

  it('a page from before this still joins a match, saying nothing of what it came for', () => {
    const { room, join } = lobby();
    expect(refused(join('Kit', 2))).toBeUndefined();
    expect(room.record()!.match!.players).toHaveLength(2);
    // And the other way round: a page that came for a match isn't put in a region.
    const r = region();
    expect(refused(r.join('Sam', 1, { for: 'match' }))).toMatchObject({
      text: expect.stringContaining('That code is a region’s') as string,
    });
    expect(refused(r.join('Kit', 2, { for: 'region' }))).toBeUndefined();
  });
});

describe('a page of another version (City Life took the protocol to 10, the builder to 11, the swarm’s fixes to 12 and 13)', () => {
  const OLD = LIFE_PROTOCOL - 1;
  const why = (r: Raw<RoomMsg> | Raw<RegionRoomMsg>) =>
    (r.got as { t: string; text?: string }[]).find((m) => m.t === 'error')?.text;

  it('a shared city takes only its own version, and says which of the two is to reload', () => {
    const { join } = shared();
    expect([LIFE_PROTOCOL, KIT_PROTOCOL, STREET_PROTOCOL, PROTOCOL_VERSION]).toEqual([10, 11, 13, 14]);
    for (const v of [OLD, LIFE_PROTOCOL, PROTOCOL_VERSION - 1])
      expect(why(join('Old', 1, { v }))).toMatch(/newer version of Citybloom: reload to update/);
    // And what they are missing, in plain words.
    expect(why(join('Old', 1, { v: KIT_PROTOCOL }))).toMatch(
      /New in it: meet your friends down in the street/,
    );
    expect(why(join('New', 1, { v: PROTOCOL_VERSION + 1 }))).toMatch(/newer .* than the server: try again/);
    // A friend's own page keeps a peer-to-peer room: it is theirs that must be reloaded.
    expect(versionWords('city', false, 'p2p')).toMatch(/ask them to reload the page and invite you again/);
  });

  it('a region still takes the pages before it, and a match too, but not on the two new lands', () => {
    expect(why(region().join('Old', 1, { v: OLD }))).toBeUndefined();
    const on = (preset: MapPreset) =>
      region({ ...defaultMatch('mabc12'), preset }).join('Old', 1, { v: OLD });
    expect(why(on('coast'))).toBeUndefined();
    for (const land of NEW_LANDS) {
      const settings = { ...defaultMatch('mabc12'), preset: land };
      if (!lifeReady('lands')) continue;
      expect(why(on(land)), land).toMatch(/^This match is on a newer version of Citybloom: reload/);
      // Nobody with it is turned away, and a page from before it can't have made one.
      expect(why(region(settings).join('Bo', 1))).toBeUndefined();
    }
  });
});
