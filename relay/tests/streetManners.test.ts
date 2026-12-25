import { describe, expect, it } from 'vitest';
import { MAP_SIZE } from '../../src/data/world';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import { MemoryStore, type Conn, type Room } from '../room';
import { cleanStreet, STREET_LIMITS, StreetDesk, type StreetNews } from '../street';
import { GAME, gameAct, makeGame, playing, type GameRoom } from '../streetGame';
import { FakeClock, makeRoom } from './harness';

/**
 * What a page is trusted with in the street, and what the room sees to itself: how often everybody is called, how often
 * somebody changes their clothes, where a game may be and who is in it.
 */
const word = (more: object = {}) => ({ t: 'st', s: [0, 1000, 0, 2000, 0, 0, 0], ...more });
const look = (n: number) => ({ cap: `#0000${n.toString(16).padStart(2, '0')}`, car: null });

function desk(ids = [1, 2]) {
  const clock = new FakeClock();
  const got: StreetNews[] = [];
  const d = new StreetDesk({ now: () => clock.now() }, () =>
    ids.map((id) => ({ id, send: (m: StreetNews) => void (id === 2 && got.push(m)) })),
  );
  const say = (m: object, after = 200, quiet = false) => {
    clock.advance(after);
    d.message(1, m as never, quiet);
    return got.splice(0) as Extract<StreetNews, { s: unknown }>[];
  };
  return { clock, d, say };
}
/** How often the other page would show the card and sound the bell: whenever the count goes up. */
function rings(words: { c?: number }[]): number {
  let [n, most] = [0, words[0]?.c ?? 0];
  for (const { c = 0 } of words) if (c > most) [n, most] = [n + 1, c];
  return n;
}

describe('calling everybody', () => {
  it('goes through once in a few seconds, whatever the page says and however it counts', () => {
    for (const count of [(k: number) => k, (k: number) => k % 2, (k: number) => 1e6 - (k % 7)]) {
      const { say } = desk();
      const heard = [...say(word({ c: 0 }))];
      const seconds = 60;
      for (let k = 1; k <= seconds * 5; k++) heard.push(...say(word({ c: count(k) })));
      expect(rings(heard)).toBeLessThanOrEqual(1 + (seconds * 1000) / STREET_LIMITS.callEvery);
    }
  });

  it('one every four seconds, as a page lets its player, is heard each time, and only once', () => {
    const { say } = desk();
    const heard = [...say(word())];
    for (let k = 1; k <= 10; k++) for (let n = 0; n < 20; n++) heard.push(...say(word({ c: k })));
    expect(rings(heard)).toBe(10);
  });

  it('is news to nobody from before the room knew them: it has slept, or they have only just come', () => {
    const { say } = desk();
    expect(rings([{ c: 7 }, ...say(word({ c: 7 }))])).toBe(0);
    expect(say(word({ c: 8 }), 5000)[0]).toMatchObject({ c: 8 });
  });

  it('isn’t for one the host has muted, nor is the horn', () => {
    const clock = new FakeClock();
    const room: Room = makeRoom('STREET', new MemoryStore(), clock, {});
    const join = (name: string, extra: object = {}) => {
      const got: RoomMsg[] = [];
      const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
      const say = (m: object) => room.message(conn, JSON.stringify(m));
      room.open(conn);
      say({ t: 'hello', v: PROTOCOL_VERSION, name, color: 0, ...extra });
      return { got, say, you: (got.find((m) => m.t === 'welcome') as { you: number }).you };
    };
    const ada = join('Ada', { create: { cityName: 'Port Mates', speed: 0 } });
    const meta = { id: 'up', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'P', population: 0 };
    ada.say({ t: 'snap', meta, part: 0, data: 'AAAA' });
    const ben = join('Ben');
    ben.say(word());
    ada.say({ t: 'admin', player: ben.you, action: 'mute' });
    ada.got.length = 0;
    clock.advance(5000);
    ben.say(word({ c: 1, b: 1 }));
    const heard = ada.got.filter((m) => m.t === 'st');
    expect(heard).toHaveLength(1);
    expect(heard[0]).not.toHaveProperty('c');
    expect(heard[0]).not.toHaveProperty('b');
  });
});

describe('changing clothes', () => {
  it('is passed on about once a second, and the last of them always', () => {
    const { say } = desk();
    let told: (object | undefined)[] = [];
    for (let k = 0; k < 100; k++) told.push(...say(word({ w: look(k) })).map((m) => m.w));
    told = told.filter(Boolean);
    expect(told.length).toBeLessThanOrEqual(STREET_LIMITS.looksBurst + 20);
    // (They stand there, and say so now and then.)
    const after = say(word(), 1000);
    expect(told.at(-1) ?? after[0]?.w).toBeDefined();
    expect([...told, after[0]?.w].filter(Boolean).at(-1)).toEqual(look(99));
  });
});

describe('a game', () => {
  const at = [10, 0, 10, 0] as [number, number, number, number];
  const room: GameRoom = { spot: () => null, roll: () => 0 };

  it('is somewhere in the city, or nowhere', () => {
    const race = { t: 'sg', a: 'make', kind: 'race', at, to: [900, 900], len: 1500 };
    expect(cleanStreet(race)).toMatchObject({ t: 'sg' });
    for (const bad of [
      { ...race, to: [900, MAP_SIZE + 1] },
      { ...race, to: [-1, 900] },
      { ...race, at: [9999, 0, 10, 0] },
      { t: 'sg', a: 'make', kind: 'hide', at: [10, 0, -5, 0] },
    ])
      expect(cleanStreet(bad)).toEqual({ t: 'none' });
  });

  it('that has yet to begin forgets whoever has left it: no coming and going makes its list longer', () => {
    let g = makeGame(1, 1, { a: 'make', kind: 'hide', at }, 0)!;
    for (let id = 101; id < 400; id++) {
      g = gameAct(g, id, { a: 'join' }, 10, room)!;
      g = gameAct(g, id, { a: 'leave' }, 10, room)!;
    }
    expect(g.players.length).toBeLessThanOrEqual(GAME.most);
    for (let id = 2; id < 20; id++) g = gameAct(g, id, { a: 'join' }, 10, room)!;
    expect(playing(g)).toHaveLength(GAME.most);
    expect(g.players).toHaveLength(GAME.most);
  });
});
