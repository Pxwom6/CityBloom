import { describe, expect, it } from 'vitest';
import { MATCH } from '../../src/data/match';
import { MemoryStore, type Conn, type Room } from '../room';
import { MAX_PAPER, PROTOCOL_VERSION, parseClientMsg, type RoomMsg } from '../protocol';
import { FakeClock, makeRoom } from './harness';

/**
 * What friends in a shared city see of each other's City Life: the host's town wears the host's looks on every
 * page, one page's paper goes to the others, and a goal is cheered. Ids from fixed lists, small and capped; the
 * room keeps nothing but the looks.
 */
interface Raw {
  conn: Conn;
  got: RoomMsg[];
  closed: string | null;
  say(m: object): void;
}

function raw(room: Room): Raw {
  const r: Raw = {
    got: [],
    closed: null,
    conn: null as unknown as Conn,
    say: (m) => room.message(r.conn, JSON.stringify(m)),
  };
  r.conn = { send: (m) => r.got.push(m), close: (_c, reason) => (r.closed = reason || 'closed') };
  room.open(r.conn);
  return r;
}

const of = <T extends RoomMsg['t']>(r: Raw, t: T) =>
  r.got.filter((m): m is Extract<RoomMsg, { t: T }> => m.t === t);
const hello = (name: string, extra: Record<string, unknown> = {}) => ({
  t: 'hello',
  v: PROTOCOL_VERSION,
  name,
  color: 0,
  ...extra,
});

function room3() {
  const clock = new FakeClock();
  const store = new MemoryStore();
  const room = makeRoom('MATES2', store, clock, {});
  const ada = raw(room);
  ada.say(hello('Ada', { create: { cityName: 'Port Mates' } }));
  ada.say({
    t: 'snap',
    meta: { id: 'up', tick: 1000, seq: -1, eventHash: 0, parts: 1, cityName: 'Port Mates', population: 0 },
    part: 0,
    data: 'AAAA',
  });
  const [ben, cam] = ['Ben', 'Cam'].map((n) => {
    const r = raw(room);
    r.say(hello(n));
    return r;
  }) as [Raw, Raw];
  const id = (r: Raw) => of(r, 'welcome')[0]!.you;
  return { clock, store, room, ada, ben, cam, ids: { ada: id(ada), ben: id(ben), cam: id(cam) } };
}

describe('the looks a town wears', () => {
  it('are its host’s, for everybody in the room and whoever comes later', () => {
    const { clock, store, room, ada, ben } = room3();
    ada.say({ t: 'looks', looks: ['bus-bee', 'lamp-candy'] });
    expect(room.info.looks).toEqual(['lamp-candy', 'bus-bee']);
    expect(of(ben, 'room').at(-1)!.room.looks).toEqual(['lamp-candy', 'bus-bee']);
    // The same again tells nobody and writes nothing; a guest has no say.
    const told = of(ben, 'room').length;
    ada.say({ t: 'looks', looks: ['lamp-candy', 'bus-bee'] });
    ben.say({ t: 'looks', looks: ['flag-smile'] });
    expect(of(ben, 'room')).toHaveLength(told);
    // Kept with the room: one woken from its record has them, and tells a newcomer.
    const again = makeRoom('MATES2', store, clock, {});
    expect(again.info.looks).toEqual(['lamp-candy', 'bus-bee']);
    const dot = raw(again);
    dot.say(hello('Dot'));
    expect(of(dot, 'welcome')[0]!.room.looks).toEqual(['lamp-candy', 'bus-bee']);
    ada.say({ t: 'looks', looks: [] });
    expect(room.info).not.toHaveProperty('looks');
  });

  it('are ids from the game’s own list, one of a kind, and nothing else', () => {
    const parse = (looks: unknown) => parseClientMsg(JSON.stringify({ t: 'looks', looks }));
    expect(parse(['<b>hello</b>', 'bus-red', 'bus-blue', 7, null, 'flag-sun'])).toEqual({
      t: 'looks',
      looks: ['bus-red', 'flag-sun'],
    });
    expect(parse(['toString', '__proto__'])).toEqual({ t: 'looks', looks: [] });
    // (Six kinds: whatever is past the first six isn't read.)
    expect(parse([...Array<string>(6).fill('x'), 'bus-red'])).toEqual({ t: 'looks', looks: [] });
    expect(parse('bus-red')).toBeNull();
  });
});

describe('the town’s paper through the room', () => {
  it('an issue goes to the others, or to the one who asked, and is not kept', () => {
    const { room, store, ada, ben, cam, ids } = room3();
    ada.say({ t: 'paper', data: '{"a":1}' });
    for (const r of [ben, cam])
      expect(of(r, 'paper')).toEqual([{ t: 'paper', from: ids.ada, data: '{"a":1}' }]);
    expect(of(ada, 'paper')).toHaveLength(0);
    cam.say({ t: 'pneed', to: ids.ada, since: 3 });
    expect(of(ada, 'pneed')).toEqual([{ t: 'pneed', from: ids.cam, since: 3 }]);
    expect(of(ben, 'pneed')).toHaveLength(0);
    ada.say({ t: 'paper', to: ids.cam, data: '{"a":2}' });
    expect(of(cam, 'paper')).toHaveLength(2);
    expect(of(ben, 'paper')).toHaveLength(1);
    expect(JSON.stringify([store.loadMeta(), store.loadEvents(), room.info])).not.toContain('{\\"a\\"');
  });

  it('is capped in size and in number', () => {
    expect(parseClientMsg(JSON.stringify({ t: 'paper', data: 'x'.repeat(MAX_PAPER) }))).not.toBeNull();
    expect(parseClientMsg(JSON.stringify({ t: 'paper', data: 'x'.repeat(MAX_PAPER + 1) }))).toBeNull();
    expect(parseClientMsg(JSON.stringify({ t: 'paper', data: { text: 'x' } }))).toBeNull();
    const { clock, ada, ben } = room3();
    for (let k = 0; k < 60; k++) ada.say({ t: 'paper', data: String(k) });
    expect(of(ben, 'paper')).toHaveLength(24);
    clock.advance(10_000);
    for (let k = 0; k < 10; k++) ada.say({ t: 'paper', data: String(k) });
    expect(of(ben, 'paper')).toHaveLength(26);
    expect(ada.closed).toBeNull();
  });
});

describe('a goal cheered', () => {
  it('reaches the others, one every two seconds, and never from somebody muted', () => {
    const { clock, ada, ben, cam, ids } = room3();
    clock.advance(5_000);
    ben.say({ t: 'cheer', e: 4 });
    ben.say({ t: 'cheer', e: 1 });
    expect(of(ada, 'cheer')).toEqual([{ t: 'cheer', from: ids.ben, e: 4 }]);
    expect(of(cam, 'cheer')).toHaveLength(1);
    expect(of(ben, 'cheer')).toHaveLength(0);
    clock.advance(MATCH.emoteEveryMs);
    ben.say({ t: 'cheer', e: 1 });
    expect(of(ada, 'cheer')).toHaveLength(2);
    ada.say({ t: 'admin', action: 'mute', player: ids.ben });
    clock.advance(MATCH.emoteEveryMs);
    ben.say({ t: 'cheer', e: 1 });
    expect(of(ada, 'cheer')).toHaveLength(2);
    // Only the fixed ones are a message at all.
    for (const e of [-1, MATCH.emotes.length, 1.5, '🎉'])
      expect(parseClientMsg(JSON.stringify({ t: 'cheer', e }))).toBeNull();
  });

  it('what a friend is building comes with the name of it', () => {
    const { ada, ben, ids } = room3();
    ben.say({ t: 'here', at: [10, 20], tool: 'place:clockworkwhale' });
    expect(of(ada, 'here').at(-1)).toEqual({
      t: 'here',
      from: ids.ben,
      at: [10, 20],
      tool: 'place:clockworkwhale',
    });
    expect(ben.closed).toBeNull();
  });
});
