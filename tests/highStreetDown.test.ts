import { Group, PerspectiveCamera } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { HANDS } from '../relay/street';
import { dice } from '../src/audio/streetCheck';
import { Kit } from '../src/audio/streetKit';
import { ClientWorld } from '../src/client/world';
import { GOODS } from '../src/data/highStall';
import { HIGH_STEPS } from '../src/data/highStreet';
import { DOWN_WORDS, MEALS, NOON_WORDS, SUNDAE } from '../src/data/highWords';
import { CLOCK_THINGS } from '../src/render/high/clockThings';
import { closeBy } from '../src/render/crowd';
import { SHELF } from '../src/render/high/goods';
import { BASIN, piecesOf, planHigh, type HighPlan } from '../src/render/high/plan';
import type { HighEffects } from '../src/render/high/show';
import { Around } from '../src/street/body';
import { Band } from '../src/street/high/band';
import { Benches } from '../src/street/high/bench';
import { fromHand, hears, orderOf, pairSeed, toHand, whichOne } from '../src/street/high/orders';
import { away, by, HAND, MakesWay, type Here, type Mate, type Play } from '../src/street/high/play';
import { Solids } from '../src/street/high/solid';
import { HIGH_SOUNDS, type HighSoundName } from '../src/street/high/sounds';
import { Serving, Stalls } from '../src/street/high/stall';
import { Tables } from '../src/street/high/table';
import { BEAT, beatOf, BEATS, nextBeat, offBeat, sourness } from '../src/street/high/tune';
import { Water } from '../src/street/high/water';
import type { Lens, Stay, StreetHost } from '../src/street/parts';
import type { Place } from '../src/street/place';
import { FakeAudio } from './fakeAudio';
import { avenue, highTown } from './highTown';

/** What there is to do on the High Street on foot (docs/plans/high-street.md), alone and with a friend. */

let plan: HighPlan;
beforeAll(() => {
  const sim = highTown();
  sim.testMode = true;
  sim.state.options.sandbox = true;
  for (let step = 1; step <= HIGH_STEPS; step++) {
    const r = sim.dispatch({ type: 'highStreet', step, ...(step === 1 ? { seg: avenue(sim)[1]! } : {}) });
    if (!r.ok) throw new Error(r.reason);
  }
  const w = new ClientWorld(sim.snapshot());
  const trims = new Map([...w.netState.segments.keys()].map((id) => [id, [9, 9] as [number, number]]));
  plan = planHigh(w, piecesOf(w, trims), HIGH_STEPS);
}, 120_000);

/** Somebody's page: the street as far as these things ask for it, and the show they stand in. */
function page(id = 1) {
  const said: string[] = [];
  const told: number[] = [];
  const street = {
    scene: new Group(),
    stay: null as Stay | null,
    lens: null as Lens | null,
    said,
    told,
    place: { floor: () => null },
    self: { x: 0, y: 0, z: 0 },
    sound: () => null,
    say: (t: string) => said.push(t),
    settle(at: Stay | null) {
      const was = this.stay;
      this.stay = at;
      was?.up?.();
    },
    game: {
      lessMotion: false,
      drawNow: () => {},
      mates: {
        line: { you: id },
        here: { did: (n: number) => told.push(n), name: (n: number) => `Mate ${n}` },
      },
    },
  };
  const fx = {
    ...{ taken: new Set<number>(), sitting: new Set<number>(), served: new Set<number>() },
    ...{ sunk: 0, fountainUp: true, listeners: 0, shut: true, plan, hop: () => 0, bollardUp: () => true },
  };
  const at = { x: 0, y: 0, z: 0 };
  /** How it is there with them where they stand (or sit), these friends about, at this time. */
  const here = (friends: Mate[] = [], now = 1000): Here => ({
    fx: fx as unknown as HighEffects,
    plan,
    me: street.stay ?? at,
    friends,
    now,
  });
  return { street, host: street as unknown as StreetHost, fx, at, here, said, told };
}
type Page = ReturnType<typeof page>;
/** Them as their friend's page has them. */
const seenAs = (id: number, p: Page): Mate => {
  const { x, y, z, heading, sits } = p.street.stay ?? { ...p.at, heading: 0, sits: false };
  return { id, x, y, z, heading, sits };
};
const run = (it: Play, seconds: number, h: () => Here) => {
  for (let t = 0; t < seconds; t += 0.05) it.frame(0.05, h());
};

describe('who comes to a stall', () => {
  it('every stall has four things, asked for in words that never name them', () => {
    for (const [kind, goods] of Object.entries(GOODS)) {
      expect(goods, kind).toHaveLength(4);
      expect(new Set(goods.map((g) => g.colour)).size, kind).toBe(4);
      for (const g of goods) {
        expect(g.asks, g.name).toHaveLength(2);
        for (const a of g.asks) {
          expect(a.toLowerCase(), g.name).not.toContain(g.name.toLowerCase().replace(/s$/, ''));
          // (It has to fit between two buttons on a phone.)
          expect(a.length, a).toBeLessThan(56);
        }
      }
    }
  });

  it('are the same on both pages, all four wanted, never the same twice running', () => {
    expect(pairSeed(3, 7, 2, 400)).toBe(pairSeed(7, 3, 2, 400));
    expect(pairSeed(3, 7, 2, 400)).not.toBe(pairSeed(3, 7, 3, 400));
    const got = Array.from({ length: 200 }, (_, n) => orderOf(12345, n, 2));
    for (const k of [0, 1, 2, 3]) expect(got.filter((o) => o.want === k).length).toBeGreaterThan(25);
    expect(got.filter((o, i) => i && o.want === got[i - 1]!.want)).toEqual([]);
    expect(new Set(got.map((o) => o.ask))).toEqual(new Set([0, 1]));
  });

  it('one hears and one has the things, turn about', () => {
    for (let n = 0; n < 12; n++) expect(hears(3, 7, n)).toBe(!hears(7, 3, n));
    expect(new Set(Array.from({ length: 4 }, (_, n) => hears(3, 7, n))).size).toBe(2);
  });

  it('a word between pages says which thing and for whom, whatever was lost before it', () => {
    for (const how of ['give', 'point'] as const)
      for (let item = 0; item < 4; item++)
        for (let n = 0; n < 9; n++) {
          const part = toHand(how, item, n);
          expect(part).toBeGreaterThan(HAND.drum);
          expect(part).toBeLessThanOrEqual(HANDS.parts);
          const o = fromHand(part)!;
          expect(o).toMatchObject({ how, item });
          expect(whichOne(n, o.four)).toBe(n);
          expect(whichOne(n + 1, o.four)).toBeNull();
          if (n) expect(whichOne(n - 1, o.four)).toBe(n);
        }
    for (const part of [HAND.splash, HAND.kick, HAND.bite, HAND.ting, HAND.drum, 15, 48, 63])
      expect(fromHand(part)).toBeNull();
  });
});

describe('behind the counter', () => {
  const counter = (p: Page) => {
    const it = new Stalls(p.host, () => null);
    const s = plan.stalls[0]!;
    Object.assign(p.at, { x: s.x + Math.sin(-s.yaw) * 1.4, y: s.y, z: s.z - Math.cos(s.yaw) * 1.4 });
    return { it, s };
  };
  const right = (l: Serving) => l.goods.findIndex((g) => g.asks.some((a) => l.asked?.includes(a)));

  it('alone: they come up, ask, and go off with what they wanted', () => {
    const p = page();
    const { it: stalls } = counter(p);
    const offer = stalls.offer(p.here())!;
    expect(offer.label).toBe('Serve');
    offer.go();
    const lens = p.street.lens as Serving;
    expect(lens).toBeInstanceOf(Serving);
    expect(p.street.stay?.sits).toBe(false);
    expect(stalls.offer(p.here())).toBeNull();
    // (Nothing to give anybody before there is somebody.)
    lens.press(0);
    expect(lens.sold + lens.slips).toBe(0);
    closeBy.list.length = 0;
    run(stalls, 1.5, p.here);
    expect(closeBy.list.length).toBeGreaterThan(20);
    expect(p.fx.served).toEqual(new Set([0]));
    expect(lens.phase).toBe('asks');
    const want = right(lens);
    expect(want).toBeGreaterThanOrEqual(0);
    lens.press((want + 1) % 4);
    expect(lens.slips).toBe(1);
    expect(lens.phase).toBe('asks');
    lens.press(want);
    expect(lens.sold).toBe(1);
    run(stalls, 3, p.here);
    expect(lens.n).toBe(1);
    expect(lens.phase).toBe('asks');
    // Nobody is told of it: there is nobody.
    expect(p.told).toEqual([]);
    lens.leave();
    expect(p.said.at(-1)).toContain('1 sold');
    p.street.settle(null);
    expect(p.street.lens).toBeNull();
    stalls.frame(0.05, p.here());
    expect(p.fx.served.size).toBe(0);
    closeBy.list.length = 0;
  });

  it('the friend beside one is drawn at the end of the counter, with all four goods in sight', () => {
    for (const first of [true, false]) {
      const [a, b] = [page(3), page(7)];
      const [sa, sb] = [counter(a).it, counter(b).it];
      sa.offer(a.here())!.go();
      sa.frame(0.05, a.here());
      sb.offer(b.here([seenAs(3, a)]))!.go();
      sb.frame(0.05, b.here([seenAs(3, a)]));
      const [me, mate] = first ? [a, b] : [b, a];
      const lens = me.street.lens as Serving;
      const cam = new PerspectiveCamera(60, 2, 0.1, 100);
      for (let k = 0; k < 20; k++) lens.aim(cam, 0.05);
      const at = mate.street.stay!;
      const to = lens.past(at.x, at.z);
      const { stall } = lens;
      /** How far from the line between the lens and each of the goods (m). */
      const off = (p: { x: number; z: number }) =>
        [0, 1, 2, 3].map((i) => {
          const g = by(stall, SHELF.from + i * SHELF.step, SHELF.z);
          const [dx, dz] = [g.x - cam.position.x, g.z - cam.position.z];
          return Math.abs((p.x - cam.position.x) * dz - (p.z - cam.position.z) * dx) / Math.hypot(dx, dz);
        });
      // (Somebody is 0.6 m wide, and the thing itself a few hands.)
      expect(Math.min(...off(at))).toBeLessThan(0.3);
      expect(Math.min(...off(to))).toBeGreaterThan(0.42);
      // Whoever only goes by is where they are; and so is the friend, once one has had enough of it.
      const other = by(stall, 3, 2);
      expect(lens.past(other.x, other.z)).toEqual(other);
      lens.leave();
      expect(lens.past(at.x, at.z)).toEqual({ x: at.x, z: at.z });
    }
    closeBy.list.length = 0;
  });

  /** Two of them at it for so long, every `loses`th word between them lost. */
  function together(loses: number) {
    const [a, b] = [page(3), page(7)];
    const [sa, sb] = [counter(a).it, counter(b).it];
    sa.offer(a.here())!.go();
    for (let k = 0; k < 40; k++) sa.frame(0.05, a.here());
    sb.offer(b.here([seenAs(3, a)]))!.go();
    expect(away(a.street.stay!, b.street.stay!)).toBeCloseTo(1.1, 2);
    const [la, lb] = [a.street.lens as Serving, b.street.lens as Serving];
    const roles = new Set<string>();
    let words = 0;
    const pass = (from: Page, id: number, to: Stalls) => {
      for (const part of from.told.splice(0)) if (++words % loses) to.heard(seenAs(id, from), part);
    };
    for (let k = 0; k < 2400; k++) {
      sa.frame(0.05, a.here([seenAs(7, b)]));
      sb.frame(0.05, b.here([seenAs(3, a)]));
      if (la.phase === 'asks' && lb.phase === 'asks' && la.n === lb.n) roles.add(`${la.role}/${lb.role}`);
      // Whoever hears points (and does so again now and then); the other one gives what is pointed at.
      if (k % 20 === 0)
        for (const l of [la, lb]) {
          if (l.role === 'ears') l.press(right(l));
          else if (l.pointed >= 0) l.press(l.pointed);
        }
      pass(a, 3, sb);
      pass(b, 7, sa);
    }
    closeBy.list.length = 0;
    return { la, lb, roles, a, b, sa };
  }

  it('with a friend: one hears, the other has the things, and both have the same customers', () => {
    const { la, lb, roles, a, b, sa } = together(1e9);
    expect(la.sold).toBeGreaterThan(15);
    expect(Math.abs(la.n - lb.n)).toBeLessThanOrEqual(1);
    expect(Math.abs(la.sold - lb.sold)).toBeLessThanOrEqual(1);
    expect(la.slips + lb.slips).toBe(0);
    expect(roles).toEqual(new Set(['ears/hands', 'hands/ears']));
    expect(la.said ?? '').not.toContain('gone');
    // One of them goes: the other serves on alone.
    b.street.settle(null);
    Object.assign(b.at, { x: 1e4 });
    for (let k = 0; k < 40; k++) sa.frame(0.05, a.here([seenAs(7, b)]));
    expect(la.role).toBe('both');
    closeBy.list.length = 0;
  });

  it('a word lost between them puts nobody out for good', () => {
    const { la, lb } = together(5);
    expect(la.n).toBeGreaterThan(10);
    expect(Math.abs(la.n - lb.n)).toBeLessThanOrEqual(1);
    expect(la.slips + lb.slips).toBe(0);
  });

  it('there is room for two, and no third', () => {
    const c = page(9);
    const { it: stalls } = counter(c);
    const at = (u: number): Mate => {
      const s = plan.stalls[0]!;
      const [co, si] = [Math.cos(s.yaw), Math.sin(s.yaw)];
      return { id: 20 + u, x: s.x + u * co + 0.25 * si, y: s.y, z: s.z - u * si + 0.25 * co, heading: 0, sits: false }; // prettier-ignore
    };
    const offers = (f: Mate[]) => stalls.offer(c.here(f));
    expect(offers([at(-0.55)])).not.toBeNull();
    const full = offers([at(-0.55), at(0.55)]);
    // (Unless the next stall along is near enough.)
    if (full) expect(full.away).toBeGreaterThan(1.4);
  });
});

describe('the fountain', () => {
  const beside = (p: Page) => {
    const f = plan.fountain!;
    Object.assign(p.at, { x: f.x + BASIN + 0.5, y: f.y, z: f.z });
  };

  it('one jumps in, sits in it, and is out before it goes down', () => {
    const p = page();
    const water = new Water(p.host);
    expect(water.offer(p.here())).toBeNull();
    beside(p);
    water.offer(p.here())!.go();
    const f = plan.fountain!;
    expect(p.street.stay?.sits).toBe(true);
    expect(away(p.street.stay!, f)).toBeLessThan(BASIN - 0.3);
    expect(away(p.street.stay!.out! as { x: number; z: number }, f)).toBeGreaterThan(BASIN + 0.3);
    expect(p.told).toEqual([HAND.splash]);
    expect(DOWN_WORDS.water.in).toContain(p.said[0]);
    const drops = p.street.scene.children[0] as unknown as { count: number };
    run(water, 0.2, p.here);
    expect(drops.count).toBeGreaterThan(10);
    water.offer(p.here())!.go();
    expect(p.told).toEqual([HAND.splash, HAND.kick]);
    run(water, 3, p.here);
    expect(drops.count).toBe(0);
    p.fx.sunk = 0.2;
    water.frame(0.05, p.here());
    expect(p.street.stay).toBeNull();
    expect(p.said.at(-1)).toBe(DOWN_WORDS.water.out);
    expect(water.offer(p.here())).toBeNull();
  });

  it('two sit apart, and one can get the other wet', () => {
    const [a, b] = [page(3), page(7)];
    const [wa, wb] = [new Water(a.host), new Water(b.host)];
    beside(a);
    beside(b);
    wa.offer(a.here())!.go();
    wb.offer(b.here([seenAs(3, a)]))!.go();
    expect(away(a.street.stay!, b.street.stay!)).toBeGreaterThan(0.7);
    run(wb, 1, () => b.here([seenAs(3, a)]));
    wb.heard(seenAs(3, a), HAND.kick, b.here([seenAs(3, a)]));
    expect(b.said.at(-1)).toContain('Mate 3');
  });
});

describe('at a table', () => {
  const by = (p: Page, seat: number) => {
    const c = plan.tables[0]!.seats[seat]!;
    Object.assign(p.at, { x: c.x, y: c.y, z: c.z });
  };

  it('something comes that nobody ordered, and goes bite by bite', () => {
    const p = page();
    const tables = new Tables(p.host);
    by(p, 0);
    p.fx.sitting.add(0);
    p.fx.sitting.add(1);
    expect(tables.offer(p.here())?.away ?? 9).toBeGreaterThan(1.7);
    p.fx.sitting.clear();
    tables.offer(p.here())!.go();
    expect(p.street.stay?.sits).toBe(true);
    expect(tables.offer(p.here())).toBeNull();
    run(tables, 2, p.here);
    expect(p.fx.taken).toEqual(new Set([0, 1]));
    const meal = MEALS.find((m) => m.says === p.said[0])!;
    for (let k = 0; k < meal.bites; k++) {
      expect(tables.offer(p.here())).toMatchObject({ label: 'Eat', note: meal.name });
      tables.offer(p.here())!.go();
    }
    expect(tables.offer(p.here())).toBeNull();
    expect(DOWN_WORDS.table.gone).toContain(p.said.at(-1));
    // (And there is more where that came from.)
    run(tables, 5.5, p.here);
    expect(tables.offer(p.here())?.label).toBe('Eat');
    p.street.settle(null);
    run(tables, 0.1, p.here);
    expect(p.fx.taken.size).toBe(0);
  });

  it('with a friend opposite: one sundae, two spoons, and whoever eats faster', () => {
    const [a, b] = [page(3), page(7)];
    const [ta, tb] = [new Tables(a.host), new Tables(b.host)];
    by(a, 0);
    ta.offer(a.here())!.go();
    by(b, 1);
    tb.offer(b.here([seenAs(3, a)]))!.go();
    expect(away(a.street.stay!, b.street.stay!)).toBeCloseTo(1.6, 1);
    const both = (n: number) => {
      for (let k = 0; k < n; k++) {
        ta.frame(0.05, a.here([seenAs(7, b)]));
        tb.frame(0.05, b.here([seenAs(3, a)]));
      }
    };
    both(40);
    expect(a.said.at(-1)).toContain('Mate 7');
    expect(b.said.at(-1)).toContain('Mate 3');
    for (let k = 0; ; k++) {
      const [oa, ob] = [ta.offer(a.here()), tb.offer(b.here())];
      if (!oa && !ob) break;
      expect(k).toBeLessThan(SUNDAE.bites);
      // The first eats two for the other's one.
      if (k % 3 === 2) ob!.go();
      else oa!.go();
      for (const part of a.told.splice(0)) tb.heard(seenAs(3, a), part, b.here());
      for (const part of b.told.splice(0)) ta.heard(seenAs(7, b), part, a.here());
    }
    expect(a.said.at(-1)).toContain('You win');
    expect(b.said.at(-1)).toContain('Mate 3 10, you 4');
  });
});

/**
 * Both have pressed before word of the other came. Whoever came into the room first stays where they are.
 */
describe('two who press in the same moment', () => {
  const things = {
    'behind a stall': {
      make: (p: Page) => new Stalls(p.host, () => null),
      at: () => plan.stalls[0]!,
      apart: 1.1,
    },
    'at a table': { make: (p: Page) => new Tables(p.host), at: () => plan.tables[0]!.seats[0]!, apart: 1.6 },
    'on a bench': {
      make: (p: Page) => new Benches(p.host),
      at: () => by(plan.benches[0]!, -0.4, 0),
      apart: 0.9,
    },
    'in the band': { make: (p: Page) => new Band(p.host), at: () => plan.busker!, apart: 0 },
  };
  it.each(Object.entries(things))('%s: one of them makes way', (_, { make, at, apart }) => {
    const pages = [page(3), page(7)] as const;
    const [a, b] = pages;
    const plays = pages.map((p) => make(p)) as unknown as [Play, Play];
    const ways = pages.map((p) => new MakesWay(p.host)) as [MakesWay, MakesWay];
    for (const [i, p] of pages.entries()) {
      Object.assign(p.at, { x: at().x, y: 0, z: at().z });
      ways[i]!.took(plays[i]!);
      plays[i]!.offer!(p.here())!.go();
    }
    const first = a.street.stay!;
    expect(away(first, b.street.stay!)).toBeLessThan(0.01);
    for (let k = 0; k < 60; k++) {
      const seen = [a.here([seenAs(7, b)]), b.here([seenAs(3, a)])];
      for (const i of [0, 1]) {
        ways[i]!.frame(0.05, seen[i]!);
        plays[i]!.frame(0.05, seen[i]!);
      }
    }
    expect(a.street.stay).toMatchObject({ x: first.x, z: first.z });
    const off = away(first, b.street.stay!);
    if (apart) expect(off).toBeCloseTo(apart, 1);
    else expect(off).toBeGreaterThan(0.7);
    // (And they have each other for company now.)
    if (plays[0] instanceof Stalls)
      expect([a, b].map((p) => (p.street.lens as Serving).role).sort()).toEqual(['ears', 'hands']);
    if (plays[0] instanceof Tables) expect([a.fx, b.fx].map((f) => (f as { meal?: { name: string } }).meal?.name)).toEqual(['sundae', 'sundae']); // prettier-ignore
    closeBy.list.length = 0;
  });

  it('nobody makes way for somebody who only walks past, and one with nowhere to go gets up', () => {
    const [a, b, c] = [page(3), page(7), page(9)];
    const it = new Benches(c.host);
    const way = new MakesWay(c.host);
    const o = plan.benches[0]!;
    for (const [p, u] of [[a, -0.45], [b, 0.45], [c, -0.45]] as const) Object.assign(p.at, { ...by(o, u, 0), y: 0 }); // prettier-ignore
    way.took(it);
    it.offer(c.here())!.go();
    const { x, y, z } = c.street.stay!;
    const past: Mate = { id: 3, x, y, z, heading: 0, sits: false };
    for (let k = 0; k < 40; k++) way.frame(0.05, c.here([past]));
    expect(c.street.stay).not.toBeNull();
    for (const p of [a, b]) new Benches(p.host).offer(p.here())!.go();
    for (let k = 0; k < 40; k++) way.frame(0.05, c.here([seenAs(3, a), seenAs(7, b)]));
    expect(c.street.stay).toBeNull();
  });
});

describe('on a bench', () => {
  it('there is room for two', () => {
    const [a, b, c] = [page(3), page(7), page(9)];
    const o = plan.benches[0]!;
    for (const p of [a, b, c]) Object.assign(p.at, { x: o.x, y: o.y, z: o.z });
    const [ba, bb, bc] = [a, b, c].map((p) => new Benches(p.host)) as [Benches, Benches, Benches];
    ba.offer(a.here())!.go();
    bb.offer(b.here([seenAs(3, a)]))!.go();
    expect(away(a.street.stay!, b.street.stay!)).toBeCloseTo(0.9, 1);
    expect(bc.offer(c.here([seenAs(3, a), seenAs(7, b)]))).toBeNull();
  });
});

describe('the band', () => {
  it('plays thirty-two beats round and round, the same for everybody, better with more to hear it', () => {
    for (let n = 0; n < BEATS * 2; n++) {
      const notes = beatOf(n, 0);
      expect(notes.length).toBeGreaterThan(0);
      expect(beatOf(n + BEATS, 0)).toEqual(notes);
      for (const p of beatOf(n, 0.3)) {
        expect(p.f).toBeGreaterThan(60);
        expect(p.f).toBeLessThan(2200);
        expect(p.at + p.long).toBeLessThan(BEAT * 1.6);
      }
    }
    expect(sourness(0)).toBeGreaterThan(sourness(5));
    expect(sourness(40)).toBe(0);
    const wrong = (sour: number) =>
      Array.from({ length: 256 }, (_, n) => JSON.stringify(beatOf(n, sour)) !== JSON.stringify(beatOf(n, 0)))
        .filter(Boolean).length; // prettier-ignore
    expect(wrong(0.34)).toBeGreaterThan(wrong(0.1));
    expect(wrong(0.1)).toBeGreaterThan(0);
  });

  it('keeps time by a clock as big as a room’s', () => {
    const at = 1_798_000_000;
    const drum = at + nextBeat(at, false);
    const ting = at + nextBeat(at, true);
    expect(offBeat(drum, false)).toBeCloseTo(0, 5);
    expect(offBeat(ting, true)).toBeCloseTo(0, 5);
    expect(Math.abs(offBeat(drum, true))).toBeCloseTo(BEAT, 5);
    expect(offBeat(ting + 0.1, true)).toBeCloseTo(0.1, 5);
    expect(offBeat(ting - 0.1, true)).toBeCloseTo(-0.1, 5);
  });

  it('one joins in with the triangle, a friend with the drum, and the beat counts', () => {
    const p = page();
    const band = new Band(p.host);
    const { busker } = plan;
    Object.assign(p.at, { x: busker!.x + 1.5, y: busker!.y, z: busker!.z });
    band.frame(0.05, p.here());
    band.offer(p.here())!.go();
    let now = 1000;
    const on = (off: number) => {
      now += nextBeat(now, true) + BEAT * 2 + off;
      band.frame(0.05, p.here([], now));
      expect(band.offer(p.here([], now))!.label).toBe('Ting');
      band.offer(p.here([], now))!.go();
    };
    for (let k = 0; k < 4; k++) on(k % 2 ? 0.08 : -0.08);
    expect(p.told).toEqual([4, 4, 4, 4]);
    expect(p.said).toEqual([DOWN_WORDS.band.good[0]]);
    on(0.35);
    expect(p.told).toHaveLength(4);
    expect(DOWN_WORDS.band.off).toContain(p.said.at(-1));
    // The next one along has the drum.
    const b = page(7);
    const drum = new Band(b.host);
    Object.assign(b.at, p.at);
    const h = () => b.here([seenAs(1, p)], now);
    drum.frame(0.05, h());
    drum.offer(h())!.go();
    drum.frame(0.05, h());
    expect(drum.offer(h())!.label).toBe('Boom');
    expect(b.said.at(-1)).toContain('Mate 1');
  });
});

describe('what stands in the way', () => {
  const place = (posts: Solids['posts']): Place => ({
    floor: (x, z) => (x === x && z === z ? 0 : null),
    walls: () => {},
    posts: (x, z, r, lo, hi, each) => {
      for (const p of posts)
        if (p.y1 > lo && p.y0 < hi && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) each(p);
    },
  });
  const laid = (o: { up?: boolean; fountainUp?: boolean } = {}) => {
    const { up = true, fountainUp = true } = o;
    const s = new Solids();
    s.update({ plan, shut: true, hop: () => 0, bollardUp: () => up, fountainUp } as unknown as HighEffects);
    return s.posts;
  };
  /** How much room there is round somebody (m) there. */
  const room = (posts: Solids['posts'], o: { x: number; y: number; z: number }) => {
    const around = new Around().gather(place(posts), o.x, o.z, 3, o.y + 0.6, o.y + 1.6);
    return around.clearance(o.x, o.z, 3);
  };

  it('one can walk down the middle from end to end, and round the fountain', () => {
    const posts = laid();
    for (const [k, p] of plan.pieces.entries())
      for (let s = p.from + 1; s < p.to - 1; s += 0.5) {
        const c = p.curve.pointAt(s);
        const t = p.curve.tangentAt(s);
        const y = plan.poles[0]!.y;
        const f = plan.fountain!;
        const near = f.piece === k && Math.abs(f.s - s) < BASIN + 0.6;
        const free = (near ? [-BASIN - 0.6, BASIN + 0.6] : [0]).map((v) =>
          room(posts, { x: c.x - t.z * v, y, z: c.z + t.x * v }),
        );
        expect(Math.max(...free), `${k} ${s}`).toBeGreaterThan(0.35);
      }
  });

  it('nobody walks through the fountain, a table or a stall; and what is down is no hindrance', () => {
    const posts = laid();
    const down = laid({ up: false, fountainUp: false });
    const [f, t, stall, b] = [plan.fountain!, plan.tables[0]!, plan.stalls[0]!, plan.bollards[0]!];
    // (A stall's counter, at its front: behind that is where one stands to sell.)
    const counter = { ...by(stall, 0, -0.68), y: stall.y };
    for (const o of [f, t, counter, b]) expect(room(posts, o)).toBeLessThan(0.3);
    expect(room(down, f)).toBeGreaterThan(0.5);
    expect(room(down, b)).toBeGreaterThan(0.5);
  });

  it('whoever gets up again stands clear of everything', () => {
    const posts = laid();
    for (const make of [Tables, Stalls, Benches, Band, Water] as const) {
      const p = page();
      const it = make === Stalls ? new Stalls(p.host, () => null) : new (make as typeof Tables)(p.host);
      const from =
        make === Tables ? plan.tables[1]!.seats[0]! : make === Stalls ? plan.stalls[1]! : make === Benches ? plan.benches[0]! : make === Band ? plan.busker! : { ...plan.fountain!, x: plan.fountain!.x + BASIN + 0.4 }; // prettier-ignore
      Object.assign(p.at, { x: from.x, y: from.y, z: from.z });
      it.frame(0.05, p.here());
      it.offer!(p.here())!.go();
      const { stay } = p.street;
      const to = stay!.out ?? stay!;
      expect(room(posts, { ...to, y: stay!.y }), make.name).toBeGreaterThan(0.2);
    }
  });
});

describe('its noises and its words', () => {
  it('ask nothing of a browser it would refuse, and end', () => {
    for (const name of Object.keys(HIGH_SOUNDS) as HighSoundName[])
      for (const pitch of [0.8, 1, 2.6])
        for (let seed = 1; seed <= 4; seed++) {
          const ctx = new FakeAudio();
          const k = new Kit(
            ctx.as(),
            ctx.destination as unknown as AudioNode,
            0.01,
            dice(seed),
            pitch,
            0.5,
            seed,
          );
          expect(() => HIGH_SOUNDS[name](k), name).not.toThrow();
          expect(k.sources.length, name).toBeGreaterThan(0);
          expect(k.end, name).toBeLessThan(5);
          expect(ctx.nodes.length, name).toBeLessThan(260);
        }
  });

  it('whatever comes out of the clock has a sound and something to be said of it', () => {
    for (const thing of CLOCK_THINGS) {
      expect(HIGH_SOUNDS[thing]).toBeTypeOf('function');
      expect(NOON_WORDS[thing].length).toBeGreaterThan(1);
      for (const w of NOON_WORDS[thing]) expect(w.startsWith('Noon.')).toBe(true);
    }
  });
});
