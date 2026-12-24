import { describe, expect, it } from 'vitest';
import { MemoryStore, type Conn, type Room } from '../room';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import { FakeClock, makeRoom } from './harness';

/**
 * A room's first moments: its code is on the host's screen before the city has gone up to it, which takes many
 * seconds for a big city on a phone's line. Whoever comes in meanwhile waits for the city.
 */
interface Raw {
  conn: Conn;
  got: RoomMsg[];
  say(m: object): void;
}

function raw(room: Room): Raw {
  const r: Raw = {
    got: [],
    conn: null as unknown as Conn,
    say: (m) => room.message(r.conn, JSON.stringify(m)),
  };
  r.conn = { send: (m) => r.got.push(m), close: () => undefined };
  room.open(r.conn);
  return r;
}

const hello = (name: string, extra: object = {}) => ({
  t: 'hello',
  v: PROTOCOL_VERSION,
  name,
  color: 0,
  ...extra,
});
const part = (n: number, parts = 3) => ({
  t: 'snap',
  meta: { id: '1-up', tick: 34560, seq: -1, eventHash: 0, parts, cityName: 'Stillwater', population: 0 },
  part: n,
  data: 'AAAA',
});
const tax = { type: 'setTax', zone: 'R', wealth: 'all', rate: 0.1 };
const kinds = (r: Raw, t: RoomMsg['t']) => r.got.filter((m) => m.t === t);

/** Ada has made a room, and the first of the three parts of her city is in it. */
function opening() {
  const clock = new FakeClock();
  const store = new MemoryStore();
  const room = makeRoom('FIRST2', store, clock, {});
  const ada = raw(room);
  ada.say(hello('Ada', { create: { cityName: 'Stillwater', speed: 1 } }));
  ada.say(part(0));
  return { clock, store, room, ada };
}

describe('a friend with the code before the city is up', () => {
  it('waits for it, and so does the next; both are given it the moment it is in', () => {
    const { clock, store, room, ada } = opening();
    const ben = raw(room);
    ben.say(hello('Ben'));
    const cy = raw(room);
    cy.say(hello('Cy'));
    for (const r of [ben, cy]) expect(r.got.some((m) => m.t === 'snap' || m.t === 'error')).toBe(false);
    // A slow line: they go on saying they're there, as a page that is joining does.
    for (let k = 0; k < 20; k++) {
      clock.advance(2000);
      for (const r of [ben, cy]) r.say({ t: 'status', tick: 0, visible: true });
    }
    ada.say(part(1));
    ada.say(part(2));
    expect(store.snapshot?.meta.tick).toBe(34560);
    for (const r of [ben, cy]) {
      expect(kinds(r, 'snap')).toHaveLength(3);
      expect(r.got.some((m) => m.t === 'error')).toBe(false);
    }
    expect(room.info.pacer).toBe(1);
    ada.say({ t: 'clock', allow: 34570 });
    expect(room.allowed).toBe(34570);
  });

  it('what the host does meanwhile doesn’t stop the city on its way, and what they allow holds from the start', () => {
    const { store, ada } = opening();
    ada.say({ t: 'cmd', ref: 5, cmd: tax });
    expect(kinds(ada, 'refused')).toMatchObject([
      { ref: 5, reason: expect.stringMatching(/still on its way/) },
    ]);
    ada.say({ t: 'rules', spendLimit: 5000 });
    ada.say(part(1));
    ada.say(part(2));
    expect(store.snapshot).not.toBeNull();
    const ordered = kinds(ada, 'ev').flatMap((m) => (m.t === 'ev' ? m.list : []));
    expect(ordered).toMatchObject([
      { tick: 34560, seq: 0, ev: { kind: 'rules', rules: { spendLimit: 5000 } } },
    ]);
  });

  it('is told so when the host is gone and has not come back', () => {
    const { clock, room, ada } = opening();
    const ben = raw(room);
    ben.say(hello('Ben'));
    room.closed(ada.conn);
    clock.advance(5000);
    ben.say({ t: 'status', tick: 0, visible: true });
    expect(kinds(ben, 'error')).toHaveLength(0);
    clock.advance(20_000);
    ben.say({ t: 'status', tick: 0, visible: true });
    expect(kinds(ben, 'error')).toMatchObject([{ code: 'gone' }]);
    // One who comes later hears it at once.
    const cy = raw(room);
    cy.say(hello('Cy'));
    expect(kinds(cy, 'error')).toMatchObject([{ code: 'gone' }]);
  });
});
