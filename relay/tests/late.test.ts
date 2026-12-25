import { describe, expect, it } from 'vitest';
import { LATE, Lateness } from '../late';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import { MemoryStore } from '../room';
import { FakeClock, makeRoom } from './harness';

/** Net-smooth, part two: a machine that can't keep up is late on its own, and nobody is slowed for it. */

describe('how late a game is', () => {
  it('goes by the clock: how long ago the city was let go past where it is', () => {
    const l = new Lateness();
    for (let s = 0; s <= 20; s++) l.moved(s * 8, s * 1000);
    expect(l.by(160, 20_000)).toBe(0);
    expect(l.by(80, 20_000)).toBe(9000);
    // (The city stands: it is as late as it was let to be, and level the moment it gets there.)
    expect(l.by(160, 90_000)).toBe(0);
  });

  it('it is late from a while behind until it is nearly level, and stuck when it gains nothing', () => {
    const l = new Lateness();
    let turned = 0;
    for (let s = 0; s <= 205; s++) {
      l.moved(s * 24, s * 1000);
      if (l.heard(1, s * 16, s * 24, s * 1000)) turned++;
      expect(l.isLate(2)).toBe(false);
    }
    // (Two thirds of the speed: eight seconds late after twenty-four.)
    expect(turned).toBe(1);
    expect(l.isLate(1)).toBe(true);
    // A minute late after three, and still losing.
    expect(l.isStuck(1, 205_000)).toBe(true);
    expect(l.isStuck(1, 182_000 + LATE.stuck / 2)).toBe(false);
    // Making it up: not stuck; and then not late.
    l.heard(1, 205 * 24 - 700, 205 * 24, 206_000);
    expect(l.isStuck(1, 206_000)).toBe(false);
    expect(l.heard(1, 205 * 24, 205 * 24, 208_000)).toBe(true);
    expect(l.isLate(1)).toBe(false);
  });
});

/** A room with Ada (its host) and Sam in it, driven by hand; `Ada` keeps time. */
function two() {
  const clock = new FakeClock();
  const room = makeRoom('LATE22', new MemoryStore(), clock, { rate: 1e6, burst: 1e6 });
  const got: RoomMsg[][] = [[], []];
  const conns = got.map((list) => ({ send: (m: RoomMsg) => void list.push(m), close: () => undefined }));
  const say = (k: number, m: object) => room.message(conns[k]!, JSON.stringify(m));
  conns.forEach((c) => room.open(c));
  const snap = (seq: number, tick: number, id: string) => ({
    t: 'snap',
    meta: { id, tick, seq, eventHash: 0, parts: 1, cityName: 'x', population: 0 },
    part: 0,
    data: 'AAAA',
  });
  say(0, { t: 'hello', v: PROTOCOL_VERSION, name: 'Ada', color: 0, create: { cityName: 'x', speed: 3 } });
  say(0, snap(-1, 0, 'up'));
  say(1, { t: 'hello', v: PROTOCOL_VERSION, name: 'Sam', color: 1 });
  let sent = 0;
  /** Whoever is asked to save the city does; answers with how often it was asked, and for whom. */
  const settles: number[] = [];
  const serve = (tick: number) => {
    const evs = got[0]!.flatMap((m) => (m.t === 'ev' ? m.list : [])).filter((e) => e.ev.kind === 'settle');
    for (const e of evs.slice(sent)) {
      if (e.ev.kind !== 'settle') continue;
      settles.push(e.ev.taker);
      say(e.ev.taker - 1, snap(e.seq, tick, `${e.ev.taker}-${tick}`));
    }
    sent = evs.length;
  };
  serve(0);
  const copyOf = (k: number) =>
    got[k]!.reduce<number | undefined>((c, m) => (m.t === 'snap' ? m.meta.seq : c), undefined);
  return { clock, room, got, say, serve, settles, copyOf };
}

describe('a room with a slow machine in it', () => {
  it('has the time kept by one that is level, and by its host again once that one is', () => {
    const r = two();
    const at = [0, 0];
    let far = 0;
    const second = (host: number) => {
      r.clock.advance(1000);
      far += 24;
      at[0] = Math.min(far, at[0]! + host);
      at[1] = far;
      // (Both say it: the room takes the word of the one that keeps time.)
      for (const k of [0, 1]) r.say(k, { t: 'clock', allow: far });
      for (const k of [0, 1])
        r.say(k, {
          t: 'status',
          tick: at[k],
          visible: true,
          back: far - at[k]!,
          ...(k ? { copy: r.copyOf(1) } : {}),
        });
      r.serve(far);
    };
    second(24);
    expect(r.room.info.pacer).toBe(1);
    for (let s = 0; s < 40; s++) second(12);
    expect(r.room.info.pacer).toBe(2);
    // The city was let on all the while.
    for (let s = 0; s < 60; s++) second(72);
    expect(r.room.info.pacer).toBe(1);
  });

  it('sends one that only falls further behind the city afresh, and nobody waits for it', () => {
    const r = two();
    let far = 0;
    let sam = 0;
    let copy = r.copyOf(1);
    let copies = 0;
    let most = 0;
    for (let s = 0; s < 600; s++) {
      r.clock.advance(1000);
      far += 24;
      r.say(0, { t: 'clock', allow: far });
      r.say(0, { t: 'status', tick: far, visible: true, back: 0 });
      // Sam's phone manages half of it. A fresh copy puts it where the city was then.
      sam += 12;
      if (r.copyOf(1) !== copy) {
        copy = r.copyOf(1);
        copies++;
        sam = far - 24;
      }
      r.say(1, { t: 'status', tick: sam, visible: true, back: far - sam, copy });
      r.serve(far);
      most = Math.max(most, (far - sam) / 24);
      const list = r.got[0]!.findLast((m) => m.t === 'players');
      if (list?.t === 'players' && s > 5) expect(list.list.some((p) => p.catchUp || p.joining)).toBe(false);
    }
    // (Half a second lost a second: a minute late after two, and never much more.)
    expect(most).toBeLessThan(90);
    expect(copies).toBeGreaterThanOrEqual(2);
    expect(copies).toBeLessThanOrEqual(600 / (LATE.apart / 1000));
    // Saved by the one that is level, each time.
    expect(new Set(r.settles)).toEqual(new Set([1]));
    expect(r.got[1]!.some((m) => m.t === 'resync')).toBe(false);
  });
});
