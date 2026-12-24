import { describe, expect, it, vi } from 'vitest';
import { MemoryStore, SNAPSHOT_EVERY, type Conn, type Room } from '../room';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import type { SimDriver } from '../../src/net/driver';
import { loopbackPair } from '../../src/net/link';
import { RoomSession } from '../../src/net/session';
import { encodeSnapshot } from '../../src/net/snapshot';
import { Sim } from '../../src/sim/sim';
import type { SharedMessage } from '../../src/client/simClient';
import { FakeClock, makeRoom } from './harness';

/**
 * A room never stamps what a player does at a tick a game has passed: that game can't take it. An online
 * room is put to sleep ten seconds after the last word, and replaced when a new version of it goes up; it
 * comes back with what its record says, and the record is written now and then.
 */
interface Raw {
  conn: Conn;
  got: RoomMsg[];
  say(m: object): void;
}

function raw(room: () => Room): Raw {
  const r: Raw = {
    got: [],
    conn: null as unknown as Conn,
    say: (m) => room().message(r.conn, JSON.stringify(m)),
  };
  r.conn = { send: (m) => r.got.push(m), close: () => undefined };
  room().open(r.conn);
  return r;
}

const hello = (name: string, extra: object = {}) => ({
  t: 'hello',
  v: PROTOCOL_VERSION,
  name,
  color: 0,
  ...extra,
});
const tax = { type: 'setTax', zone: 'R', wealth: 'all', rate: 0.1 };
const welcomed = (r: Raw) => r.got.findLast((m) => m.t === 'welcome')!;
const events = (r: Raw) => r.got.flatMap((m) => (m.t === 'ev' ? m.list : []));
const allowed = (r: Raw) => r.got.findLast((m) => m.t === 'ev')!.allow;
const snap = (tick: number, seq: number, id = 'up') => ({
  t: 'snap',
  meta: { id, tick, seq, eventHash: 0, parts: 1, cityName: 'Stillwater', population: 0 },
  part: 0,
  data: 'AAAA',
});

/** A room whose city stands at tick 1000, with Ada in it keeping time. */
function running() {
  const clock = new FakeClock();
  const store = new MemoryStore();
  let room = makeRoom('STILL2', store, clock, {});
  const ada = raw(() => room);
  ada.say(hello('Ada', { create: { cityName: 'Stillwater', speed: 1 } }));
  ada.say(snap(1000, -1));
  const me = { id: welcomed(ada).you, secret: welcomed(ada).secret };
  /** The room as it is after a sleep, or with a new version of the relay: only what it wrote is left. */
  const back = () => (room = makeRoom('STILL2', store, clock, {}));
  return { clock, store, ada, me, back, room: () => room };
}

describe('the tick a room stamps', () => {
  it('is where the city was paused, though the room has slept since', () => {
    const { clock, ada, me, back, room } = running();
    ada.say({ t: 'clock', allow: 1004 });
    ada.say({ t: 'speed', speed: 0 });
    // The next clock was on its way before Ada's game heard that the city is paused, as it often is.
    clock.advance(120);
    ada.say({ t: 'clock', allow: 1012 });
    expect(allowed(ada)).toBe(1012);
    clock.advance(1000);
    ada.say({ t: 'status', tick: 1012, visible: true });
    // Nothing more is said, and there's nothing to keep the room awake; its sockets stay open.
    clock.advance(10_000);
    expect(clock.pending).toBe(0);
    back().reattach(ada.conn, me.id);
    // Everybody's game waits at 1012: a road stamped before it was built in nobody's.
    ada.say({ t: 'cmd', ref: 7, cmd: tax });
    expect(events(ada).at(-1)!.tick).toBe(1012);
    expect(room().allowed).toBe(1012);
  });

  it('is written once when the time stops, however long it then stands still', () => {
    const { clock, store, ada } = running();
    const before = store.rowsWritten;
    for (let i = 1; i <= 20; i++) {
      ada.say({ t: 'clock', allow: 1000 + i * 4 });
      clock.advance(500);
    }
    // (While it runs, once a minute as ever.)
    expect(store.rowsWritten).toBe(before);
    clock.advance(60 * 60_000);
    expect(store.rowsWritten).toBe(before + 1);
    expect(store.meta!.allowed).toBe(1080);
    expect(clock.pending).toBe(0);
  });

  it('is never behind a player back in a room that forgot its last minute', () => {
    const { clock, ada, me, back, room } = running();
    const ben = raw(room);
    ben.say(hello('Ben'));
    const settle = events(ada).at(-1)!;
    ada.say(snap(settle.tick, settle.seq, 'join'));
    ben.say({ t: 'status', tick: 1000, visible: true });
    const his = { id: welcomed(ben).you, secret: welcomed(ben).secret };
    // Half a minute of play; the record is written once a minute.
    for (let i = 1; i <= 60; i++) {
      ada.say({ t: 'clock', allow: 1000 + i * 4 });
      clock.advance(500);
    }
    back();
    // Ada's laptop slept: she comes back first, from further behind, and builds.
    const ada2 = raw(room);
    ada2.say(hello('Ada', { rejoin: { ...me, seq: settle.seq, allow: 1200 } }));
    expect(welcomed(ada2).join).toBe('events');
    ada2.say({ t: 'cmd', ref: 1, cmd: tax });
    expect(events(ada2).at(-1)!.tick).toBe(1200);
    // Ben's game has passed that: he is given the city, not an event he can't take.
    const ben2 = raw(room);
    ben2.say(hello('Ben', { rejoin: { ...his, seq: settle.seq, allow: 1240 } }));
    expect(welcomed(ben2).join).toBe('snapshot');

    // Back the other way round, time goes on from where the one furthest on had got to.
    back();
    const ben3 = raw(room);
    ben3.say(hello('Ben', { rejoin: { ...his, seq: settle.seq, allow: 1240 } }));
    expect(welcomed(ben3).join).toBe('events');
    const ada3 = raw(room);
    ada3.say(hello('Ada', { rejoin: { ...me, seq: settle.seq, allow: 1200 } }));
    expect(welcomed(ada3).join).toBe('events');
    ada3.say({ t: 'cmd', ref: 2, cmd: tax });
    expect(events(ada3).at(-1)!.tick).toBe(1240);
  });
});

describe('a game given a fresh copy of the city', () => {
  it('says nothing more of the copy it had: it was told it had fallen out of step, once back in it', async () => {
    let tell: (m: SharedMessage) => void = () => undefined;
    const driver: SimDriver = {
      tick: 600,
      share: () => undefined,
      stamped: () => undefined,
      loadShared: () => {
        // (The old copy's last hour, on its way as the new one was loaded.)
        tell({ type: 'checksum', tick: 600, sum: 'old' });
        return Promise.resolve();
      },
      unshare: () => undefined,
      save: () => Promise.reject(new Error('no city')),
      onShared: (l) => ((tell = l), () => undefined),
    };
    const [mine, theirs] = loopbackPair();
    const s = new RoomSession(driver, () => Promise.resolve(mine), { name: 'Ada', color: 0, statusEvery: 5 });
    const say = (m: object) => theirs.send(JSON.stringify(m));
    const sums: string[] = [];
    const save = Sim.create({ seed: 'fresh', preset: 'river' }).save('');
    const { meta, parts } = encodeSnapshot({ save, history: [], seq: 4, eventHash: 0 }, '1-0');
    theirs.onmessage = (t) => {
      const m = JSON.parse(t) as { t: string; sums?: [number, string][] };
      for (const [, sum] of m.sums ?? []) sums.push(sum);
      if (m.t !== 'hello') return;
      const room = { speed: 0, pacer: 2, rules: { perms: {}, host: 1, spendLimit: null } };
      say({ t: 'welcome', you: 1, secret: 'x', room, players: [], join: 'snapshot' });
      parts.forEach((data, part) => say({ t: 'snap', meta, part, data, reason: 'join' }));
      say({ t: 'ev', list: [], allow: 600 });
    };
    await s.start();
    tell({ type: 'checksum', tick: 600, sum: 'new' });
    for (let k = 0; k < 100 && !sums.length; k++) await new Promise((r) => setTimeout(r, 5));
    expect(sums).toEqual(['new']);
    s.leave();
  });
});

describe('a player who leaves while a copy of the city is being opened', () => {
  it('is gone: nothing that was on its way brings them back, or takes the city they are left with', async () => {
    const done: string[] = [];
    let opened: () => void = () => undefined;
    const driver: SimDriver = {
      tick: 600,
      share: () => undefined,
      stamped: () => void done.push('stamped'),
      loadShared: () => (done.push('load'), new Promise<void>((r) => (opened = r))),
      unshare: () => void done.push('unshare'),
      save: () => Promise.reject(new Error('no city')),
      onShared: () => () => undefined,
    };
    const [mine, theirs] = loopbackPair();
    const connect = vi.fn(() => Promise.resolve(mine));
    const s = new RoomSession(driver, connect, { name: 'Ada', color: 0 });
    const say = (m: object) => theirs.send(JSON.stringify(m));
    const save = Sim.create({ seed: 'fresh', preset: 'river' }).save('');
    const { meta, parts } = encodeSnapshot({ save, history: [], seq: 4, eventHash: 0 }, '1-0');
    const room = { speed: 1, pacer: 2, rules: { perms: {}, host: 1, spendLimit: null } };
    const welcome = { t: 'welcome', you: 1, secret: 'x', room, players: [], join: 'snapshot' };
    const copy = (reason: string) =>
      parts.forEach((data, part) => say({ t: 'snap', meta, part, data, reason }));
    theirs.onmessage = (t) => {
      if ((JSON.parse(t) as { t: string }).t !== 'hello') return;
      say(welcome);
      copy('join');
      // All of this waits behind the first copy.
      say(welcome);
      copy('resync');
      say({ t: 'ev', list: [], allow: 700 });
    };
    void s.start().catch(() => undefined);
    await vi.waitFor(() => expect(done).toEqual(['load']));
    s.leave();
    opened();
    await new Promise((r) => setTimeout(r, 40));
    opened();
    await new Promise((r) => setTimeout(r, 40));
    expect(s.state).toBe('closed');
    expect(done.filter((x) => x !== 'unshare')).toEqual(['load']);
    expect(done.at(-1)).toBe('unshare');
    expect(connect).toHaveBeenCalledTimes(1);
  });
});

describe('a player the room has just sent a fresh copy', () => {
  it('isn’t judged by the copy they had: what they said of it was on its way, or somebody slower says it', () => {
    const { ada, room } = running();
    const join = (name: string) => {
      const r = raw(room);
      r.say(hello(name));
      const settle = events(ada).findLast((e) => e.ev.kind === 'settle')!;
      ada.say(snap(settle.tick, settle.seq, `1-${settle.seq}`));
      const seq = r.got.findLast((m) => m.t === 'snap')!.meta.seq;
      r.say({ t: 'status', tick: 1000, visible: true, copy: seq });
      return { r, seq };
    };
    const { r: ben, seq } = join('Ben');
    const { r: cat, seq: hers } = join('Cat');
    const resyncs = () => ada.got.filter((m) => m.t === 'resync').length;
    const say = (r: Raw, tick: number, sum: string, copy: number) =>
      r.say({ t: 'status', tick: 1100, visible: true, sums: [[tick, sum]], copy });
    ada.say({ t: 'clock', allow: 1100 });
    say(ada, 1020, 'right', -2);
    say(ben, 1020, 'wrong', seq);
    expect(resyncs()).toBe(1);
    // The fresh copy goes to him, and the next hour of the old one is still on its way.
    const settle = events(ada).findLast((e) => e.ev.kind === 'settle')!;
    ada.say(snap(settle.tick, settle.seq, `1-${settle.seq}`));
    const fresh = ben.got.findLast((m) => m.t === 'snap')!.meta.seq;
    expect(fresh).toBeGreaterThan(seq);
    say(ada, 1080, 'right', -2);
    say(ben, 1080, 'wrong', seq);
    ben.say({ t: 'status', tick: 1100, visible: true, copy: fresh });
    // Cat is slower: her sum for the hour he had wrong comes last.
    say(cat, 1020, 'right', hers);
    say(cat, 1080, 'right', hers);
    expect(resyncs()).toBe(1);
    // The copy he has now is judged like any other.
    say(ben, 1080, 'wrong', fresh);
    expect(resyncs()).toBe(2);
  });
});

describe('a command the room stamped behind this game', () => {
  it('is answered all the same: its button doesn’t wait for ever', async () => {
    let tell: (m: SharedMessage) => void = () => undefined;
    const driver: SimDriver = {
      tick: 1010,
      share: () => undefined,
      stamped: (list) => list.forEach((e) => tell({ type: 'late', tick: e.tick, seq: e.seq })),
      loadShared: () => Promise.resolve(),
      unshare: () => undefined,
      save: () => Promise.reject(new Error('no city')),
      onShared: (l) => ((tell = l), () => undefined),
    };
    const [mine, theirs] = loopbackPair();
    const s = new RoomSession(driver, () => Promise.resolve(mine), { name: 'Ada', color: 0 });
    const say = (m: object) => theirs.send(JSON.stringify(m));
    theirs.onmessage = (t) => {
      const m = JSON.parse(t) as { t: string; ref: number; cmd: object };
      if (m.t === 'hello')
        say({
          t: 'welcome',
          you: 1,
          secret: 'x',
          room: { speed: 0, pacer: 1, rules: { perms: {}, host: 1, spendLimit: null } },
          players: [],
          join: 'events',
        });
      if (m.t === 'cmd')
        say({
          t: 'ev',
          list: [{ tick: 1004, seq: 3, ev: { kind: 'cmd', cmd: m.cmd, by: 1, ref: m.ref } }],
          allow: 1004,
        });
    };
    await s.start();
    const r = await s.command({ type: 'undo' });
    expect(r.ok).toBe(false);
    s.leave();
  });
});

describe('the city a room keeps', () => {
  it('is fresh again ten minutes after one was lost with a line that dropped', () => {
    const { clock, store, ada, me, room } = running();
    const settle = (r: Raw) => events(r).findLast((e) => e.ev.kind === 'settle')!;
    ada.say({ t: 'cmd', ref: 1, cmd: tax });
    clock.advance(SNAPSHOT_EVERY + 1000);
    ada.say({ t: 'clock', allow: 1010 });
    const lost = settle(ada);
    expect(lost).toMatchObject({ tick: 1010 });
    // The copy never arrives. Ada is back a second later, and plays on alone.
    room().closed(ada.conn);
    clock.advance(1000);
    const back = raw(room);
    back.say(hello('Ada', { rejoin: { ...me, seq: lost.seq, allow: 1010 } }));
    expect(welcomed(back).join).toBe('events');
    clock.advance(SNAPSHOT_EVERY + 1000);
    back.say({ t: 'clock', allow: 1020 });
    expect(settle(back)).toMatchObject({ tick: 1020 });
    back.say(snap(1020, settle(back).seq, 'later'));
    expect(store.snapshot!.meta.tick).toBe(1020);
  });
});
