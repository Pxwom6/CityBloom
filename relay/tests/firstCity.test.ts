import { describe, expect, it } from 'vitest';
import { MemoryStore, type Conn, type Room } from '../room';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import type { Link } from '../../src/net/link';
import { FakeClock, loopTo, makeRoom, player, stopAll, until } from './harness';
import { Sim } from '../../src/sim/sim';

/**
 * A room's first moments: its code is on the host's screen before the city has gone up to it, which takes many
 * seconds for a big city on a phone's line. Whoever comes in meanwhile waits for the city, and a line that drops
 * on the way costs nothing but the time to send it again.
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
const me = (r: Raw) => {
  const w = r.got.findLast((m) => m.t === 'welcome')!;
  return { id: w.you, secret: w.secret };
};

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

describe('a host on a slow line', () => {
  it('has the room wait up for the rest of the city: one put to sleep forgot the parts it had', () => {
    const { clock, store, ada } = opening();
    for (const n of [1, 2]) {
      // An online room with nothing to wait for is put to sleep ten seconds after the last word.
      clock.advance(25_000);
      expect(clock.pending).toBeGreaterThan(0);
      ada.say(part(n));
    }
    expect(store.snapshot?.parts).toHaveLength(3);
    // The city is in, or never comes: the room may sleep.
    clock.advance(5000);
    expect(clock.pending).toBe(0);
    const other = opening();
    clock.advance(1000);
    other.clock.advance(10 * 60_000);
    expect(other.clock.pending).toBe(0);
  });
});

describe('a host whose line drops while the city goes up', () => {
  it('is asked for the city again, whole', () => {
    const { store, room, ada } = opening();
    const ben = raw(room);
    ben.say(hello('Ben'));
    room.closed(ada.conn);
    const back = raw(room);
    back.say(hello('Ada', { rejoin: { ...me(ada), seq: -1, allow: 0 } }));
    expect(back.got.findLast((m) => m.t === 'welcome')).toMatchObject({ join: 'upload' });
    back.say(part(1));
    back.say(part(2));
    expect(store.snapshot).toBeNull();
    back.say(part(0));
    expect(store.snapshot?.parts).toHaveLength(3);
    expect(kinds(ben, 'snap')).toHaveLength(3);
  });

  it('is told so when its page was opened afresh, with no city to send again, and so are the friends waiting', () => {
    const { store, room, ada } = opening();
    const ben = raw(room);
    ben.say(hello('Ben'));
    const back = raw(room);
    back.say(hello('Ada', { rejoin: { ...me(ada), seq: -2 } }));
    expect(kinds(back, 'error')).toMatchObject([
      { code: 'gone', text: expect.stringMatching(/open the city/) },
    ]);
    expect(kinds(back, 'welcome')).toHaveLength(0);
    expect(kinds(ben, 'error')).toMatchObject([{ code: 'gone' }]);
    expect(store.snapshot).toBeNull();
  });

  it('plays on with friends as if nothing had happened', async () => {
    const store = new MemoryStore();
    const room = makeRoom('FIRST3', store);
    const connect = loopTo(room);
    let tries = 0;
    const flaky = async (): Promise<Link> => {
      const link = await connect();
      if (tries++) return link;
      // The first time, the line goes as the city does.
      const send = link.send.bind(link);
      link.send = (t) => {
        if (!t.includes('"t":"snap"')) return send(t);
        link.close();
        link.onclose?.('lost');
      };
      return link;
    };
    const ada = player('Ada', flaky, Sim.create({ seed: 'first' }), {
      create: { cityName: 'Adaville', speed: 1 },
    });
    const ben = player('Ben', loopTo(room), null);
    try {
      await ada.session.start();
      await until(() => store.snapshot !== null, 5000, 'the city to reach the room');
      expect(tries).toBe(2);
      await ben.session.start();
      await until(() => ben.driver.tick > 100, 5000, 'time to run');
      expect((await ada.session.command({ type: 'renameCity', name: 'Adatown' })).ok).toBe(true);
      await until(() => ben.driver.sim.state.cityName === 'Adatown', 5000, 'the name to reach Ben');
    } finally {
      stopAll([ada, ben]);
    }
  }, 30_000);
});
