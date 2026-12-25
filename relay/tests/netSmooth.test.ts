import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROTOCOL_VERSION, parseClientMsg, type ClientMsg, type PlayerInfo, type RoomMsg } from '../protocol';
import type { SimDriver } from '../../src/net/driver';
import type { Link } from '../../src/net/link';
import { leadTicks, RoomSession } from '../../src/net/session';
import { MemoryStore } from '../room';
import { FakeClock, makeRoom } from './harness';

/** A player's page that keeps time, on a line whose answers take `trip` ms, with a machine that follows at once. */
function pacer(trip: () => number, others: Partial<PlayerInfo>[] = []) {
  const said: { at: number; m: ClientMsg }[] = [];
  const driver = {
    tick: 0,
    share: () => undefined,
    stamped: (_e: unknown, allow: number) => (driver.tick = Math.max(driver.tick, allow)),
    unshare: () => undefined,
    onShared: () => () => undefined,
    loadShared: () => Promise.resolve(),
    save: () => Promise.reject(new Error('no')),
  };
  const me: PlayerInfo = {
    id: 1,
    name: 'Ada',
    color: 0,
    online: true,
    host: true,
    tick: 0,
    visible: true,
    joining: false,
  };
  const link: Link = { send: () => undefined, close: () => undefined, onmessage: null, onclose: null };
  const hear = (m: RoomMsg, after = 0) => setTimeout(() => link.onmessage?.(JSON.stringify(m)), after);
  const mates = others.map((o, i) => ({ ...me, id: i + 2, name: `P${i + 2}`, host: false, ...o }));
  let pongs = true;
  link.send = (t) => {
    if (t === 'ping') return void (pongs && setTimeout(() => link.onpong?.(), trip()));
    const m = JSON.parse(t) as ClientMsg;
    said.push({ at: performance.now(), m });
    if (m.t === 'hello')
      hear({
        t: 'welcome',
        you: 1,
        secret: 's',
        room: { code: '2AAAAA', kind: 'online', locked: false, speed: 1, pacer: 1, rules: {}, cityName: 'x' },
        players: [me, ...mates],
        join: 'events',
      } as unknown as RoomMsg);
    if (m.t === 'clock') hear({ t: 'ev', list: [], allow: m.allow }, trip());
  };
  const s = new RoomSession(driver as unknown as SimDriver, () => Promise.resolve(link), {
    name: 'Ada',
    color: 0,
  });
  return { s, driver, said, hear, me, mates, quiet: () => (pongs = false) };
}
const clocks = (said: { m: ClientMsg }[]) => said.flatMap(({ m }) => (m.t === 'clock' ? [m.allow] : []));

describe('a shared city on real lines (net-smooth)', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  for (const trip of [60, 400, 900])
    it(`with answers ${trip} ms away the city runs at its speed`, async () => {
      // (Jitter: an answer now and then comes after the next word was due. The time between was lost.)
      let k = 0;
      const p = pacer(() => trip + (k++ % 3) * 150);
      void p.s.start();
      await vi.advanceTimersByTimeAsync(20_000);
      const all = clocks(p.said);
      expect(all.at(-1)).toBeGreaterThan(8 * 18.5);
      expect(all.at(-1)).toBeLessThanOrEqual(8 * 20);
      // Never back, and no more words than before: two a second.
      expect(all.every((v, i) => i === 0 || v > all[i - 1]!)).toBe(true);
      expect(all.length).toBeLessThanOrEqual(40);
      p.s.leave();
    });

  it('it never runs further ahead of everybody than four seconds of play', async () => {
    const p = pacer(() => 60, [{ tick: 0 }]);
    // (This machine has stopped too.)
    p.driver.stamped = () => 0;
    void p.s.start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(leadTicks(1)).toBe(32);
    expect(clocks(p.said).at(-1)).toBe(32);
    p.s.leave();
  });

  it('a machine that can’t keep up is late on its own: the city goes on at its speed, and says so', async () => {
    const p = pacer(() => 60, [{ tick: 0 }]);
    void p.s.start();
    await vi.advanceTimersByTimeAsync(100);
    let tick = 0;
    for (let s = 0; s < 60; s++) {
      await vi.advanceTimersByTimeAsync(1000);
      const far = clocks(p.said).at(-1) ?? 0;
      // Five ticks a second of the eight asked for.
      tick = Math.min(far, tick + 5);
      p.hear({ t: 'ticks', ticks: [[2, tick, far - tick]] });
    }
    await vi.advanceTimersByTimeAsync(10);
    expect(clocks(p.said).at(-1)!).toBeGreaterThan(8 * 58);
    expect(p.s.waitingFor).toBeNull();
    expect(p.s.lineOf(p.mates[0]!)).toBe('behind');
    p.s.leave();
  });

  it('but one coming in is waited for, a while', async () => {
    const p = pacer(() => 60, [{ tick: 0, joining: true, catchUp: true }]);
    void p.s.start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(clocks(p.said).at(-1)).toBe(32);
    expect(p.s.waitingFor).toBe('P2');
    p.s.leave();
  });

  it('where no machine can keep up the city goes at the pace of the best of them', async () => {
    const p = pacer(() => 60, [{ tick: 0 }]);
    // (This one manages three ticks a second.)
    let heard = 0;
    p.driver.stamped = (_e, allow) => (heard = allow);
    setInterval(() => (p.driver.tick = Math.min(heard, p.driver.tick + 3)), 1000);
    void p.s.start();
    await vi.advanceTimersByTimeAsync(100);
    let tick = 0;
    for (let s = 0; s < 60; s++) {
      await vi.advanceTimersByTimeAsync(1000);
      const far = clocks(p.said).at(-1) ?? 0;
      // Five ticks a second of the eight asked for.
      tick = Math.min(far, tick + 5);
      p.hear({ t: 'ticks', ticks: [[2, tick, far - tick]] });
    }
    await vi.advanceTimersByTimeAsync(10);
    const far = clocks(p.said).at(-1)!;
    expect(far - tick).toBeLessThan(16);
    expect(far).toBeGreaterThan(5 * 55);
    expect(p.s.waitingFor).toBeNull();
    p.s.leave();
  });

  it('says how each player’s connection is', async () => {
    let trip = 80;
    const p = pacer(() => trip, [{}, { online: false }]);
    void p.s.start();
    await vi.advanceTimersByTimeAsync(11_000);
    const [mate, away] = p.mates as [PlayerInfo, PlayerInfo];
    expect(p.s.lineOf(p.me)).toBe('good');
    expect(p.s.lineOf(mate)).toBe('good');
    expect(p.s.lineOf(away)).toBeNull();
    trip = 900;
    await vi.advanceTimersByTimeAsync(22_000);
    expect(p.s.lineOf(p.me)).toBe('slow');
    p.hear({ t: 'ticks', ticks: [[2, 1, 30]] });
    await vi.advanceTimersByTimeAsync(10);
    expect(p.s.lineOf(mate)).toBe('slow');
    // Nothing comes back any more.
    trip = 1e9;
    await vi.advanceTimersByTimeAsync(12_000);
    expect(p.s.lineOf(p.me)).toBe('lost');
    p.s.leave();
    expect(p.s.lineOf(p.me)).toBeNull();
  });

  it('a room in a browser, which answers no questions of the kind, isn’t called lost while the city stands', async () => {
    const p = pacer(() => 40);
    p.quiet();
    void p.s.start();
    await vi.advanceTimersByTimeAsync(1000);
    p.hear({
      t: 'room',
      room: { code: 'AAAAAA', kind: 'p2p', locked: false, speed: 0, pacer: 1, rules: {}, cityName: 'x' },
    } as unknown as RoomMsg);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(p.s.lineOf(p.me)).toBe('good');
    p.s.leave();
  });
});

describe('what a page has left to run (net-smooth)', () => {
  const status = (more: object) =>
    parseClientMsg(JSON.stringify({ t: 'status', tick: 5, visible: true, ...more }));

  it('is read when it makes sense, and never a reason to turn the page away', () => {
    expect(status({ back: 7 })).toMatchObject({ tick: 5, back: 7 });
    for (const back of [-1, 1.5, 'x', null, 1e300, {}, [1]]) {
      const m = status({ back });
      expect(m).toMatchObject({ t: 'status', tick: 5 });
      expect(m).not.toHaveProperty('back');
    }
  });

  it('goes to the others with its tick; a page that doesn’t say is passed on as before', () => {
    const room = makeRoom('STILL2', new MemoryStore(), new FakeClock(), {});
    const got: RoomMsg[][] = [[], []];
    const conns = got.map((list) => ({ send: (m: RoomMsg) => void list.push(m), close: () => undefined }));
    const say = (k: number, m: object) => room.message(conns[k]!, JSON.stringify(m));
    conns.forEach((c) => room.open(c));
    say(0, { t: 'hello', v: PROTOCOL_VERSION, name: 'Ada', color: 0, create: { cityName: 'x', speed: 1 } });
    say(0, {
      t: 'snap',
      meta: { id: 'up', tick: 100, seq: -1, eventHash: 0, parts: 1, cityName: 'x', population: 0 },
      part: 0,
      data: 'AAAA',
    });
    say(1, { t: 'hello', v: PROTOCOL_VERSION, name: 'Sam', color: 1 });
    const ticks = () => got[0]!.flatMap((m) => (m.t === 'ticks' ? m.ticks : []));
    say(1, { t: 'status', tick: 101, visible: true, back: 3 });
    say(1, { t: 'status', tick: 102, visible: true });
    expect(ticks()).toEqual([
      [2, 101, 3],
      [2, 102],
    ]);
  });
});

describe('back from a pocket (net-smooth)', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('a page that comes back tries the room at once, not when its last wait is up', async () => {
    let up = true;
    let tries = 0;
    let link: Link | null = null;
    const driver = {
      tick: 0,
      share: () => undefined,
      stamped: () => undefined,
      unshare: () => undefined,
      onShared: () => () => undefined,
    } as unknown as SimDriver;
    const s = new RoomSession(
      driver,
      () => {
        tries++;
        if (!up) return Promise.reject(new Error('no network'));
        link = { send: () => undefined, close: () => undefined, onmessage: null, onclose: null };
        return Promise.resolve(link);
      },
      { name: 'Ada', color: 0 },
    );
    void s.start();
    await vi.advanceTimersByTimeAsync(10);
    link!.onmessage!(
      JSON.stringify({
        t: 'welcome',
        you: 1,
        secret: 's',
        room: { speed: 1, pacer: 2 },
        players: [],
        join: 'upload',
      }),
    );
    await vi.advanceTimersByTimeAsync(10);
    up = false;
    link!.onclose!('gone');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.state).toBe('reconnecting');
    // The next try is a quarter of a minute off by now.
    const before = tries;
    await vi.advanceTimersByTimeAsync(1000);
    expect(tries - before).toBeLessThanOrEqual(1);
    up = true;
    const then = tries;
    s.wake();
    s.wake();
    await vi.advanceTimersByTimeAsync(10);
    expect(tries).toBe(then + 1);
    s.leave();
  });
});
