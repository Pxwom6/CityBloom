import { describe, expect, it } from 'vitest';
import {
  cleanRide,
  cleanStreet,
  RIDES,
  StreetDesk,
  type RideSpot,
  type StreetNews,
  type StreetPlace,
} from '../../relay/street';
import { FakeClock } from '../../relay/tests/harness';
import {
  BACK,
  freeSeat,
  GONE,
  riderOf,
  Together,
  TIMES,
  trainOf,
  WAITS,
  type Aboard,
  type Rider,
} from '../../src/seat/together';

/** Friends in one train (src/seat/together.ts): several pages on the real desk, each on a line and a clock of its own. */
const ROUND = 40_000;
const INSIDE = 6;

interface Mate {
  id: number;
  /** Null: they aren't on it. */
  seat: Together | null;
  /** One way of their line (ms), and how far out their idea of the room's time is. */
  lag: () => number;
  skew: number;
  heard: Map<number, StreetPlace>;
  joined: string[];
  sent: number;
  got: number;
  /** Its page is so far behind (ms): home later than the others are. */
  late?: number;
  /** Frames stopped: a phone that hangs. */
  hung?: boolean;
}

function park(mates: { lag?: number | (() => number); skew?: number }[], lose = () => false) {
  const clock = new FakeClock();
  const post: { at: number; n: number; go: () => void }[] = [];
  let n = 0;
  const later = (ms: number, go: () => void) => post.push({ at: clock.now() + ms, n: n++, go });
  const on = new Set<number>();
  const all: Mate[] = mates.map((m, i) => ({
    ...{ id: i + 1, seat: null, skew: m.skew ?? 0, heard: new Map(), joined: [], sent: 0, got: 0 },
    lag: typeof m.lag === 'function' ? m.lag : () => (m.lag as number | undefined) ?? 30,
  }));
  for (const m of all) on.add(m.id);
  const of = (id: number) => all.find((m) => m.id === id)!;
  const hear = (m: Mate, w: StreetNews) => {
    m.got++;
    if (w.t !== 'st' || !('from' in w)) return;
    if ('up' in w) m.heard.delete(w.from);
    else m.heard.set(w.from, w);
  };
  const desk = new StreetDesk({ now: () => clock.now() }, () =>
    [...on].map((id) => ({
      id,
      send: (w: StreetNews) => {
        const m = of(id);
        const line = JSON.stringify(w);
        later(m.lag(), () => on.has(id) && hear(m, JSON.parse(line) as StreetNews));
      },
    })),
  );
  const say = (m: Mate, w: object) => {
    m.sent++;
    if (lose()) return;
    later(m.lag(), () => {
      const c = cleanStreet(JSON.parse(JSON.stringify(w)) as Record<string, unknown>);
      if (on.has(m.id) && c.t !== 'none') desk.message(m.id, c);
    });
  };
  const line = (m: Mate): Aboard => ({
    get you() {
      return on.has(m.id) ? m.id : 0;
    },
    get others() {
      return on.size - 1;
    },
    sure: true,
    riders: (c) => [...m.heard].flatMap(([id, w]) => (w.k?.[0] === c ? [riderOf(id, w.k)] : [])),
    now: () => clock.now() + m.skew,
    tell: (k) => say(m, { t: 'st', s: [clock.now() % 1e9, 0, 0, 0, 0, 0, INSIDE], k }),
  });
  const step = (dt = 16) => {
    clock.advance(dt);
    for (const p of post.splice(0).sort((a, b) => a.at - b.at || a.n - b.n))
      if (p.at <= clock.now()) p.go();
      else post.push(p);
    for (const m of all) {
      const { seat } = m;
      if (!seat || m.hung) continue;
      const now = clock.now() + m.skew;
      seat.frame(now);
      if (seat.state === GONE && now >= seat.at + ROUND + (m.late ?? 0)) seat.back();
    }
  };
  return {
    ...{ clock, desk, all, step, say },
    run: (ms: number) => {
      for (let t = 0; t < ms; t += 16) step();
    },
    sit(id: number, coaster = 5, one = false) {
      const m = of(id);
      m.seat = new Together(
        coaster,
        ROUND,
        () => line(m),
        (who, came) => void m.joined.push(`${came ? '+' : '-'}${who}`),
        undefined,
        one,
      );
      return m.seat;
    },
    off(id: number) {
      const m = of(id);
      m.seat = null;
      say(m, { t: 'st', up: true });
    },
    drop(id: number) {
      on.delete(id);
      of(id).seat = null;
      desk.left(id);
      // (The room's list of who is there, as every page has it.)
      for (const m of all) m.heard.delete(id);
    },
    of,
  };
}
const ids = (t: Together) => t.here().map((o) => o.id);

describe('who goes with whom', () => {
  it('everybody ready within a few seconds of the first, and it leaves with the last of them', () => {
    const at = (id: number, at: number) => ({ id, at });
    expect(trainOf(at(1, 1000), [])).toEqual({ leaves: 1000, ids: [] });
    expect(trainOf(at(1, 1000), [at(2, 5000), at(3, 4000)])).toEqual({ leaves: 5000, ids: [3, 2] });
    // Whoever is ready much later takes the next one, and each of them works out the same.
    const late = at(4, 1000 + TIMES.gap + 1);
    expect(trainOf(at(1, 1000), [at(2, 5000), late])).toEqual({ leaves: 5000, ids: [2] });
    expect(trainOf(late, [at(1, 1000), at(2, 5000)])).toEqual({ leaves: late.at, ids: [] });
  });

  it('sits beside the one at the front, then behind', () => {
    expect([[], [0], [1], [0, 1], [0, 1, 2]].map(freeSeat)).toEqual([0, 1, 0, 2, 3]);
  });
});

describe('what the room lets through', () => {
  const now = 1_700_000_000_000;
  const k: RideSpot = [5, 1, now, 0, 1];
  it('a seat is five small whole numbers, from somebody who is out of the street', () => {
    expect(cleanRide(k)).toEqual(k);
    for (const bad of [
      null,
      'x',
      [5, 1, now, 0],
      [...k, 1],
      [0, 1, now, 0, 0],
      [5, RIDES.seats, now, 0, 0],
      [5, -1, now, 0, 0],
      [5, 1, Infinity, 0, 0],
      [5, 1, now, 3, 0],
      [5, 1, now, 0, 2],
      [5, '1', now, 0, 0],
    ])
      expect(cleanRide(bad), JSON.stringify(bad)).toBeNull();
    const s = (doing: number) => [1, 0, 0, 0, 0, 0, doing];
    expect(cleanStreet({ t: 'st', s: s(INSIDE), k })).toMatchObject({ k });
    expect(cleanStreet({ t: 'st', s: s(1), k })).not.toHaveProperty('k');
    // Behind a door, or in a train.
    const r = [0, 7, 0, 0, 0, 0, 0, 0, 0];
    expect(cleanStreet({ t: 'st', s: s(INSIDE), k, r })).not.toHaveProperty('k');
  });

  it('no train of last week, or of tomorrow, is passed on; and whoever comes hears who sits where', () => {
    const p = park([{}, {}, {}]);
    const t = p.clock.now();
    for (const [at, said] of [
      [t + RIDES.ahead + 1000, false],
      [t - RIDES.ago - 1000, false],
      [t + 4000, true],
    ] as const) {
      // prettier-ignore
      p.desk.message(1, { t: 'st', s: [0, 0, 0, 0, 0, 0, INSIDE], k: [5, 0, at, 0, 0] });
      p.run(200);
      expect(!!p.of(2).heard.get(1)!.k, `${at - t}`).toBe(said);
    }
    p.of(3).heard.clear();
    p.desk.came(3);
    p.run(200);
    expect(p.of(3).heard.get(1)!.k).toEqual([5, 0, t + 4000, 0, 0]);
  });
});

describe('riding together', () => {
  it('a friend says yes while the train waits: side by side, and off at the same moment', () => {
    const p = park([
      { lag: 20, skew: 25 },
      { lag: 140, skew: -25 },
    ]);
    const sam = p.sit(1);
    p.run(3000);
    expect(sam.state).toBe(WAITS);
    const kit = p.sit(2);
    p.run(400);
    expect([sam.seat, kit.seat]).toEqual([0, 1]);
    expect([ids(sam), ids(kit)]).toEqual([[2], [1]]);
    p.run(9000);
    expect([sam.state, kit.state]).toEqual([GONE, GONE]);
    expect(Math.abs(sam.at - kit.at)).toBeLessThan(1);
    expect([ids(sam), ids(kit)]).toEqual([[2], [1]]);
    // Everybody who is in the city is in it: it didn't stand about for longer than it takes to sit down.
    expect(p.clock.now() - sam.at).toBeGreaterThan(4000);
    // Hands up: the other sees it, and nobody hears of it once they are down.
    kit.hands = true;
    p.run(400);
    expect(sam.here()[0]!.hands).toBe(true);
    kit.hands = false;
    p.run(400);
    expect(sam.here()[0]!.hands).toBe(false);
    p.run(ROUND);
    expect([sam.state, kit.state]).toEqual([BACK, BACK]);
    expect([ids(sam), ids(kit)]).toEqual([[2], [1]]);
    expect(p.of(1).joined).toEqual(['+2']);
  });

  it('a page a second behind is home a second later: nobody hops in or off for that', () => {
    const p = park([{ lag: 20 }, { lag: 90 }, {}]);
    p.of(2).late = 1500;
    p.of(3).late = 700;
    const all = [1, 2, 3].map((id) => p.sit(id));
    // (And the first of them hangs just as it sets out: the others' word that it has comes before its own turn.)
    while (all[2]!.leavesIn(p.clock.now()) > 100) p.step();
    p.of(1).hung = true;
    p.run(700);
    p.of(1).hung = false;
    p.run(ROUND + 14_000);
    expect(all.map((t) => t.state)).toEqual([BACK, BACK, BACK]);
    expect(Math.max(...all.map((t) => t.at)) - Math.min(...all.map((t) => t.at))).toBeLessThan(1);
    for (const m of p.all) expect(m.joined.sort(), `${m.id}`).toEqual([1, 2, 3].filter((i) => i !== m.id).map((i) => `+${i}`)); // prettier-ignore
  });

  it('a friend says yes while it is on its way round: they wait for it, and go together once he says so too', () => {
    const p = park([{}, {}, {}]);
    const sam = p.sit(1);
    p.run(20_000);
    expect(sam.state).toBe(GONE);
    const kit = p.sit(2);
    p.run(1000);
    expect(kit.waitsFor(p.clock.now()).map((o) => o.id)).toEqual([1]);
    expect(ids(kit)).toEqual([]);
    p.run(sam.at + ROUND - p.clock.now() + 300);
    expect(sam.state).toBe(BACK);
    expect(kit.state).toBe(WAITS);
    expect([ids(sam), ids(kit)]).toEqual([[2], [1]]);
    sam.again(p.clock.now());
    p.run(3000);
    expect([sam.state, kit.state]).toEqual([GONE, GONE]);
    expect(Math.abs(sam.at - kit.at)).toBeLessThan(1);
    expect(new Set([sam.seat, kit.seat]).size).toBe(2);
  });

  it('somebody joins the city while the train stands there: it goes when it would have, and he can still get on', () => {
    // Alone, a page goes by its own clock; with a friend in the city by the room's, which here is minutes away from it.
    let own = 5000;
    let line: Aboard | null = null;
    const heard: Rider[] = [];
    const said: RideSpot[] = [];
    const t = new Together(5, ROUND, () => line);
    const step = (ms: number) => {
      for (let k = 0; k < ms; k += 16) {
        own += 16;
        t.frame(line ? own + 1.7e12 : own, true, own);
      }
    };
    step(1000);
    const left = t.leavesIn(own);
    line = {
      ...{ you: 1, others: 1, sure: true, riders: () => heard, now: () => own + 1.7e12 },
      tell: (k) => void said.push(k),
    };
    step(160);
    expect(t.state).toBe(WAITS);
    expect(t.leavesIn(own + 1.7e12)).toBeCloseTo(left - 160, -2);
    expect(said.at(-1)![2]).toBeGreaterThan(1.7e12);
    heard.push({ id: 2, seat: 1, at: own + 1.7e12 + 4000, state: WAITS, hands: false });
    step(3000);
    expect([t.state, ids(t)]).toEqual([WAITS, [2]]);
    step(1500);
    expect(t.state).toBe(GONE);
    // And in the middle of a round: it left as long ago as it did.
    const alone = new Together(5, ROUND, () => line);
    line = null;
    heard.length = 0;
    for (let k = 0; k < 9000; k += 16) alone.frame((own += 16), true, own);
    const since = own - alone.at;
    line = {
      ...{ you: 1, others: 1, sure: true, riders: () => heard },
      now: () => own + 1.7e12,
      tell: () => {},
    };
    alone.frame((own += 16) + 1.7e12, true, own);
    expect(own + 1.7e12 - alone.at).toBeCloseTo(since + 16, -1);
  });

  it('never a stuck train: one who looks at his photo, gets off, or loses the line holds nobody up', () => {
    // He never says that he goes again.
    let p = park([{}, {}]);
    let sam = p.sit(1);
    p.run(12_000);
    let kit = p.sit(2);
    p.run(sam.at + ROUND + TIMES.back + 200 - p.clock.now());
    expect([sam.state, kit.state]).toEqual([BACK, GONE]);
    expect(ids(kit)).toEqual([]);
    // He gets off in the station.
    p = park([{}, {}, {}]);
    p.sit(1);
    p.run(2000);
    kit = p.sit(2);
    p.run(500);
    p.off(1);
    p.run(200);
    expect(ids(kit)).toEqual([]);
    p.run(TIMES.joins);
    expect(kit.state).toBe(GONE);
    // His line goes in the middle of the ride: an empty seat, and the train goes on.
    p = park([{}, {}]);
    sam = p.sit(1);
    kit = p.sit(2);
    p.run(12_000);
    expect(ids(kit)).toEqual([1]);
    const { at } = kit;
    p.drop(1);
    p.run(100);
    expect(ids(kit)).toEqual([]);
    expect([kit.state, kit.at]).toEqual([GONE, at]);
    p.run(ROUND);
    expect(kit.state).toBe(BACK);
    expect(p.of(2).joined).toEqual(['+1', '-1']);
    void sam;
  });

  it('a liar can’t hold a train, nor take a seat from anybody', () => {
    const p = park([{}, {}, {}]);
    const sam = p.sit(2);
    const say = (k: unknown) => p.say(p.of(1), { t: 'st', s: [0, 0, 0, 0, 0, 0, INSIDE], k });
    const from = p.clock.now();
    for (let i = 0; i < 200 && sam.state === WAITS; i++) {
      // Always about to be ready, in everybody's seat.
      say([5, i % 10, p.clock.now() + 4000 + i, 0, 1]);
      p.run(250);
    }
    expect(sam.state).toBe(GONE);
    expect(p.clock.now() - from).toBeLessThan(TIMES.friends + TIMES.gap + 1000);
    const seats = [sam.seat, ...sam.here().map((o) => o.seat)];
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('a liar can’t have them wait for a train that hasn’t left yet', () => {
    for (const [ahead, state] of [
      ...[0, 4000, 6000, 60_000, 290_000].flatMap((ms) => [[ms, GONE] as const, [ms, BACK] as const]),
      [290_000, WAITS] as const,
    ]) {
      const p = park([{}, {}]);
      const say = () => {
        const k = [5, 0, p.clock.now() + ahead, state, 0];
        p.say(p.of(1), { t: 'st', s: [0, 0, 0, 0, 0, 0, INSIDE], k });
      };
      say();
      p.run(300);
      const sam = p.sit(2);
      const from = p.clock.now();
      while (sam.state === WAITS && p.clock.now() - from < 400_000) {
        say();
        p.run(400);
      }
      // (As long as for somebody who really is on the way round, and no longer.)
      const most = ROUND + TIMES.back + RIDES.slip + 1000;
      expect(p.clock.now() - from, `${ahead} ms from now, ${state}`).toBeLessThan(most);
    }
  });

  it('a liar can’t hurry a train along that is on its way', () => {
    const p = park([{}, {}, {}]);
    const [sam, kit] = [p.sit(2), p.sit(3)];
    p.run(9000);
    expect([sam.state, kit.state]).toEqual([GONE, GONE]);
    const left = sam.at;
    for (let i = 1; i < 60 && sam.state === GONE; i++) {
      p.say(p.of(1), {
        t: 'st',
        s: [0, 0, 0, 0, 0, 0, INSIDE],
        k: [5, 4, Math.round(sam.at) - 2900, GONE, 0],
      });
      p.run(300);
    }
    expect(left - sam.at).toBeLessThanOrEqual(TIMES.same);
  });

  it('two who sit down in the same breath have a seat each', () => {
    const p = park([{ lag: 200 }, { lag: 200 }, { lag: 90 }]);
    const all = [p.sit(1), p.sit(2), p.sit(3)];
    for (let t = 0; t < 14_000; t += 16) {
      p.step();
      for (const a of all) {
        const seats = [a.seat, ...a.here().map((o) => o.seat)];
        expect(new Set(seats).size).toBe(seats.length);
      }
    }
    expect(new Set(all.map((a) => a.seat)).size).toBe(3);
    expect(all.map((a) => a.state)).toEqual([GONE, GONE, GONE]);
    expect(Math.max(...all.map((a) => a.at)) - Math.min(...all.map((a) => a.at))).toBeLessThan(1);
  });

  it('five phones at random, on poor lines: nobody waits for ever, and friends in a train see one drop', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let r = seed * 7919;
      const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const mates = Array.from({ length: 5 }, () => {
        const way = 15 + roll() * 120;
        return { lag: () => way + roll() ** 4 * 200, skew: (roll() - 0.5) * 60 };
      });
      const p = park(mates, () => roll() < 0.02);
      const since = new Map<number, number>();
      let shared = 0;
      for (let t = 0; t < 240_000; t += 16) {
        p.step();
        if (roll() < 0.012) {
          const m = p.all[Math.floor(roll() * 5)]!;
          const now = p.clock.now() + m.skew;
          const what = roll();
          if (!m.seat) p.sit(m.id, roll() < 0.85 ? 5 : 6);
          else if (what < 0.15) p.off(m.id);
          else if (m.seat.state === BACK && what < 0.7) m.seat.again(now);
          else if (m.seat.state === WAITS && what < 0.3) m.seat.go(now);
          else m.seat.hands = what > 0.6;
        }
        for (const m of p.all) {
          if (m.seat?.state !== WAITS) since.delete(m.id);
          else if (!since.has(m.id)) since.set(m.id, p.clock.now());
          else
            expect(p.clock.now() - since.get(m.id)!, `seed ${seed}, ${m.id} waits`).toBeLessThan(
              ROUND + TIMES.back + TIMES.gap + 2000,
            );
          const { seat } = m;
          if (seat?.state !== GONE || p.clock.now() + m.skew - seat.at < 1200) continue;
          for (const o of seat.here()) {
            const other = p.of(o.id).seat;
            if (other?.state !== GONE || other.coaster !== seat.coaster) continue;
            shared++;
            // The difference in what their phones take for the time, and no more.
            const apart = Math.abs(m.skew - seat.at - (p.of(o.id).skew - other.at));
            expect(apart, `seed ${seed}: ${m.id} and ${o.id}`).toBeLessThan(61);
          }
        }
      }
      expect(shared, `seed ${seed}`).toBeGreaterThan(0);
    }
  });
});

describe('what it costs the line', () => {
  it('nothing while nobody else is in the city, and a handful of words a round however long it is', () => {
    const alone = park([{}]);
    alone.sit(1);
    alone.run(60_000);
    expect(alone.of(1).sent).toBe(0);
    // Somebody is in the city, and up over it: they hear that there is a train to catch.
    const one = park([{}, {}]);
    one.sit(1);
    one.run(7000 + ROUND + 6000);
    expect(one.of(1).seat!.state).toBe(BACK);
    expect(one.of(1).sent).toBeLessThanOrEqual(6);
    // (Hands go up and down for nobody.)
    const busy = park([{}, {}]);
    busy.sit(1);
    busy.run(9000);
    const { sent } = busy.of(1);
    for (let i = 0; i < 20; i++) {
      busy.of(1).seat!.hands = i % 2 === 0;
      busy.run(500);
    }
    expect(busy.of(1).sent - sent).toBeLessThanOrEqual(1);
    // Two, with their hands up at every drop.
    const two = park([{}, {}]);
    const [a, b] = [two.sit(1), two.sit(2)];
    two.run(8000);
    for (let i = 0; i < 6; i++) {
      a.hands = b.hands = i % 2 === 0;
      two.run(ROUND / 6);
    }
    two.run(4000);
    expect([a.state, b.state]).toEqual([BACK, BACK]);
    for (const id of [1, 2]) expect(two.of(id).sent).toBeLessThanOrEqual(18);
  });
});

describe('a ride there is only one of', () => {
  it('takes whoever comes while it goes, there and then, in a seat of their own; and all are back together', () => {
    const p = park([{}, { lag: 90 }, {}]);
    const a = p.sit(1, 5, true);
    p.run(TIMES.friends + 400);
    expect(a.state).toBe(GONE);
    p.run(10_000);
    const b = p.sit(2, 5, true);
    p.run(400);
    expect([b.state, b.at, b.seat]).toEqual([GONE, a.at, 1]);
    expect(ids(a)).toEqual([2]);
    expect(ids(b)).toEqual([1]);
    expect(p.of(1).joined).toEqual(['+2']);
    // They all come home at once, and one after the other says yes: it goes again with whoever is on it.
    p.run(ROUND - 9000);
    expect([a.state, b.state]).toEqual([BACK, BACK]);
    a.again(p.clock.now());
    a.go(p.clock.now());
    p.run(2000);
    expect(a.state).toBe(GONE);
    // Whoever still looks at their photo goes along meanwhile, and gets on when they say so.
    expect(b.state).toBe(BACK);
    expect(b.gone(p.clock.now())! / 1000).toBeCloseTo((p.clock.now() - a.at) / 1000, 1);
    expect(ids(a)).toEqual([2]);
    b.again(p.clock.now());
    p.run(200);
    expect([b.state, b.at]).toEqual([GONE, a.at]);
  });

  it('but nobody gets on for the last of its way: they wait till it is back', () => {
    const p = park([{}, {}]);
    const a = p.sit(1, 5, true);
    p.run(TIMES.friends + 400);
    p.run(ROUND - TIMES.last + 1500);
    const b = p.sit(2, 5, true);
    p.run(500);
    expect(b.state).toBe(WAITS);
    expect(b.waitsFor(p.clock.now()).map((o) => o.id)).toEqual([1]);
    p.run(TIMES.last);
    expect(a.state).toBe(BACK);
    a.again(p.clock.now());
    p.run(TIMES.again + TIMES.joins);
    expect([a.state, b.state]).toEqual([GONE, GONE]);
    expect(a.at).toBe(b.at);
  });
});
