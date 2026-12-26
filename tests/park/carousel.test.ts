import { MeshBasicMaterial, PerspectiveCamera, Vector3, type Group, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import type { ClientWorld } from '../../src/client/world';
import { PLAIN } from '../../src/look/look';
import { HATS, SUITS } from '../../src/look/wardrobe';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { HANGS } from '../../src/models/park/galloper';
import recipe from '../../src/models/recipes/park/carousel';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { Hands } from '../../src/seat/hands';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import { Riders, type Seen as SeenRider } from '../../src/seat/riders';
import { CarouselCarrier, CarouselRide } from '../../src/seat/rides/carousel';
import { HORSES, STANDS } from '../../src/seat/rides/nag';
import {
  CAROUSEL,
  CREEPS,
  Gallop,
  goingAt,
  guestDangles,
  NECK,
  PACE,
  RISES,
  type News,
} from '../../src/seat/rides/gallop';
import { Watched } from '../../src/seat/rides/replay';
import { seated } from '../../src/seat/sit';
import { GONE } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, HELD, seenBy, standing } from './seen';

/** The carousel, sat on (src/seat/rides): docs/plans/theme-park.md, "The carousel". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'carousel',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'carousel', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const turns = model.turns!;
const floor = turns.findIndex((q) => !q.swing && !q.on);

function drawn(stood = 0) {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => turns.map((_, i) => (i === floor ? stood : 0)),
    carry: (_: number, who: object, a: readonly number[] | null) =>
      void (a ? by.set(who, a) : by.delete(who)),
  } as unknown as ParkPicture;
  return { picture, by };
}
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});
const sat = (seat: number, mates: Sitter[], calm = false) => ({
  ...{ seat, mates, up: 0, handsUp: false, clock: 3, speed: 0, calm, soft: false },
});

/** A round of the sums alone: `held` says who holds their carrot out. */
function run(
  held: (t: number, seat: number, g: Gallop) => boolean,
  seats: readonly number[] = [0],
  dt = 1 / 60,
  each: (g: Gallop, t: number) => void = () => {},
  till: number = CAROUSEL.seconds,
) {
  const g = new Gallop(9);
  const w = new Watched();
  const news: { t: number; seat: number; what: News }[] = [];
  for (let t = dt; t < till; t += dt) {
    const riders = seats.map((s) => [s, { player: true, moves: w.moves(s, held(t, s, g), t, undefined, 0) }] as const); // prettier-ignore
    // (The first of them is this page's own.)
    const own = { seat: seats[0]!, out: held(t, seats[0]!, g) };
    g.to(t, new Map(riders), dt, (seat, what) => news.push({ t, seat, what }), own);
    each(g, t);
  }
  return { g, news };
}

describe('a horse and a carrot', () => {
  it('trots by itself, off gently and home gently, and has done with it in a minute', () => {
    let fastest = 0;
    const { g } = run(
      () => false,
      [0],
      1 / 60,
      (q) => {
        expect(Math.abs(q.goes - fastest)).toBeLessThan(0.45);
        fastest = Math.max(fastest, q.goes);
      },
    );
    expect(fastest).toBeCloseTo(PACE.trot, 6);
    expect(g.goes).toBe(0);
    expect(goingAt(0)).toBe(0);
    expect(goingAt(CAROUSEL.seconds)).toBe(0);
    expect(roundOf(thing)).toBe(CAROUSEL.seconds);
    expect(CAROUSEL.seconds).toBeLessThan(70);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the carousel');
  });

  it('runs while the carrot is before its nose, and all of the carousel with it; and takes it if it is left there', () => {
    const { news, g } = run((t) => t > 8 && t < 20);
    const aims = news.find((n) => n.what === 'aims')!.t;
    const gone = news.find((n) => n.what === 'crunch')!.t;
    // It creeps nearer for a while, shows that it means it, and has it.
    expect(aims - 8).toBeGreaterThan(CREEPS[0] - 0.1);
    expect(aims - 8).toBeLessThan(CREEPS[1] + 0.1);
    expect(gone - aims).toBeGreaterThan(NECK.aim);
    expect(gone - aims).toBeLessThan(NECK.aim + 0.3);
    // One carrot, however long they go on: the next one is there when they have taken the stick back.
    expect(news.filter((n) => n.what === 'crunch')).toHaveLength(1);
    expect(g.mount(0).eaten).toBe(1);
  });

  it('has let go of it at the last moment if they are quick, and says so', () => {
    const { news, g } = run((t, seat, q) => t > 8 && t < 30 && !(q.mounts.get(seat)?.aims ?? false));
    expect(news.filter((n) => n.what === 'crunch')).toHaveLength(0);
    expect(news.filter((n) => n.what === 'phew').length).toBeGreaterThan(2);
    expect(g.mount(0).saved).toBeGreaterThan(2);
  });

  it('takes no two carrots alike: nobody can count it out', () => {
    const long: number[] = [];
    let since = 0;
    run((t, seat, q) => {
      const m = q.mounts.get(seat);
      const out = t > 6 && !(m && (m.chews > 0 || m.spent));
      if (!out) since = t;
      return out;
    }, [0], 1 / 60, (_, t) => void t).news.forEach((n) => n.what === 'aims' && long.push(n.t)); // prettier-ignore
    expect(long.length).toBeGreaterThan(4);
    const gaps = long.slice(1).map((t, i) => t - long[i]!);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.8);
    expect(since).toBeGreaterThan(0);
  });

  it('makes the floor go faster alone, and faster yet with friends; never faster than is good for anybody', () => {
    const top = (seats: number[]) => {
      let most = 0;
      run((t, seat, q) => t > 6 && !(q.mounts.get(seat)?.aims ?? false), seats, 1 / 60, (q) => (most = Math.max(most, q.goes))); // prettier-ignore
      return most;
    };
    const [one, two, four] = [top([0]), top([0, 1]), top([0, 1, 2, 3])];
    expect(one).toBeGreaterThan(PACE.trot * 1.5);
    expect(two).toBeGreaterThan(one * 1.1);
    expect(four).toBeGreaterThan(two);
    expect(four).toBeLessThanOrEqual(PACE.gallop);
  });

  it('has two horses kiss when both carrots are out at once, and nobody loses a carrot over it', () => {
    const { g, news } = run((t) => t > 8 && t < 14, [0, 1]);
    expect(news.filter((n) => n.what === 'kiss').length).toBe(1);
    expect(news.filter((n) => n.what === 'crunch')).toHaveLength(0);
    expect([g.mount(0).kissed, g.mount(1).kissed]).toEqual([1, 1]);
    // Whoever is first waits for the other: it does for a friend who is up to two seconds late, whatever the carrots.
    for (let n = 0; n < 12; n++) {
      const [from, late] = [7 + n * 1.3, (n % 5) * 0.5];
      const q = run((t, seat) => t > from + (seat ? late : 0) && t < from + 7, [0, 1]);
      expect(q.news.filter((o) => o.what === 'kiss').length, `${n}`).toBe(1);
      expect(q.news.filter((o) => o.what === 'crunch').length, `${n}`).toBe(0);
    }
    // (Two that don't look at each other never do.)
    expect(run((t) => t > 8 && t < 14, [0, 3]).news.filter((n) => n.what === 'kiss')).toHaveLength(0);
  });

  it('is much the same on a slow page as on a quick one, and on a friend’s that hears of it a moment later', () => {
    const held = (late: number) => (t: number, seat: number) =>
      seat ? (t - late) % 11 > 7.4 : (t - late) % 9 > 6.6;
    const a = run(held(0), [0, 1], 1 / 60).g;
    for (const b of [run(held(0), [0, 1], 1 / 9).g, run(held(0.15), [0, 1]).g]) {
      expect(Math.abs(b.mount(0).ran - a.mount(0).ran)).toBeLessThan(a.mount(0).ran * 0.06);
      expect(b.mount(0).eaten).toBe(a.mount(0).eaten);
      expect(b.mount(0).kissed).toBe(a.mount(0).kissed);
    }
  });

  it('has a guest opposite who holds a carrot out now and then, and once for too long', () => {
    const { news } = run((t) => guestDangles(9, 1, t), [1]);
    expect(news.filter((n) => n.what === 'crunch')).toHaveLength(1);
  });
});

describe('the horses', () => {
  it('stand where the city has them, up and down by turns, all twelve of them', () => {
    expect(STANDS).toHaveLength(HORSES.length);
    expect(new Set(HORSES).size).toBe(12);
    const bobs = turns.flatMap((q, i) => (q.swing && q.on === floor + 1 && q.by === 'power' ? [i] : []));
    expect(bobs).toHaveLength(2);
    // Every one of them stands in the middle of one of the city's.
    const near = STANDS.map(() => 0);
    for (const i of bobs) {
      const mesh = standing(model, i);
      const p = mesh.geometry.getAttribute('position');
      const of = mesh.geometry.index!;
      for (let k = 0; k < of.count; k++) {
        const [x, z] = [p.getX(of.getX(k)), p.getZ(of.getX(k))];
        const off = STANDS.map((s) => Math.hypot(x - s.x, z - s.z));
        const best = Math.min(...off);
        expect(best).toBeLessThan(1.75);
        near[off.indexOf(best)]!++;
      }
    }
    for (const n of near) expect(n).toBeGreaterThan(200);
    // The two of a pair are never up at the same time.
    STANDS.forEach((s, i) => expect(STANDS[i ^ 1]!.first).toBe(-s.first));
  });

  /** Three seconds of a round, with everybody where they are at `t`. */
  function at(c: CarouselCarrier, all: Sitter[], t: number, mine = 0) {
    for (let q = Math.max(0.05, t - 3); q < t + 1e-6; q += 0.05)
      c.show({ all, t: q, dt: 0.05, time: q, mine, out: true });
    c.group.updateMatrixWorld(true);
  }

  it('turn to each other, nose to nose, and never through each other', () => {
    for (const [mine, mates] of [
      [0, []],
      [0, [1]],
      [2, [0, 1, 3]],
      [9, [8]],
      [11, [10]],
    ] as const) {
      // prettier-ignore
      const c = new CarouselCarrier(thing, drawn().picture);
      const all = mates.map((s, i) => sitter(i + 2, s));
      for (const t of [10, 20, 31]) {
        at(c, all, t, mine);
        const [a, b] = [mine, mine ^ 1].map((s) => {
          const { level } = c.nag(s);
          return { at: new Vector3().setFromMatrixPosition(level), way: new Vector3(1, 0, 0).transformDirection(level) }; // prettier-ignore
        });
        const to = b!.at.clone().sub(a!.at).setY(0).normalize();
        expect(to.dot(a!.way)).toBeGreaterThan(0.999);
        expect(to.dot(b!.way)).toBeLessThan(-0.999);
        expect(Math.abs(a!.at.y - 2)).toBeLessThanOrEqual(RISES + 1e-6);
      }
      c.dispose();
    }
  });

  it('come to a stop for whoever gets on, from wherever they were, and are the park’s again afterwards', () => {
    const { picture, by } = drawn(1.3);
    const c = new CarouselCarrier(thing, picture);
    c.show({ all: [], t: 0, dt: 0, time: 1, mine: 0 });
    expect(by.get(c)![floor]).toBeCloseTo(1.3, 6);
    let was = 1.3;
    for (let i = 0; i < 200; i++) {
      c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0 });
      const now = by.get(c)![floor]!;
      expect(now - was).toBeGreaterThanOrEqual(0);
      expect(now - was).toBeLessThan(0.007);
      was = now;
    }
    c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0 });
    expect(by.get(c)![floor]).toBeCloseTo(was, 6);
    c.dispose();
    expect(by.size).toBe(0);
  });

  it('stand where the last round left them, for whoever stays on for another one', () => {
    const c = new CarouselCarrier(thing, drawn().picture);
    for (let t = 0.05; t < CAROUSEL.seconds - 0.05; t += 0.05) c.show({ all: [], t, dt: 0.05, time: t, mine: 0 }); // prettier-ignore
    const was = [0, 3, 6].map((q) => c.nag(q).at.clone());
    c.show({ all: [], t: 0, dt: 0.016, time: 70, mine: 0 });
    [0, 3, 6].forEach((q, i) =>
      c.nag(q).at.elements.forEach((n, k) => expect(n).toBeCloseTo(was[i]!.elements[k]!, 2)),
    );
    c.dispose();
  });

  it('keep clear of the floor, the tent and each other’s riders, at a trot and at a gallop', () => {
    const c = new CarouselCarrier(thing, drawn().picture);
    const all = Array.from({ length: 11 }, (_, i) => sitter(i + 2, i + 1, true));
    const v = new Vector3();
    c.mine = true;
    for (let t = 0.05; t < 40; t += 0.05) {
      c.show({ all, t, dt: 0.05, time: t, mine: 0, out: true });
      if (Math.round(t * 20) % 37) continue;
      c.group.updateMatrixWorld(true);
      c.group.children.slice(4).forEach((o) => {
        if (!o.visible) return;
        o.traverse((q) => {
          const g = (q as unknown as { geometry?: { getAttribute(n: string): import('three').BufferAttribute } }).geometry; // prettier-ignore
          if (!g) return;
          const p = g.getAttribute('position');
          for (let i = 0; i < p.count; i += 5) {
            v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld);
            expect(v.y).toBeGreaterThan(0.67);
            expect(v.y).toBeLessThan(4.9);
          }
        });
      });
      // (The hats are under the tent.)
      for (const p of c.group.children[1]!.children)
        expect(v.set(0, 1.95, 0).applyMatrix4(p.matrix).y).toBeLessThan(4.9);
    }
    c.dispose();
  });

  it('hold a carrot they have bitten in their mouth, and there is less of it with every bite', () => {
    const c = new CarouselCarrier(thing, drawn().picture);
    const nag = c.nag(0);
    const sizes: number[] = [];
    const spot = new Vector3();
    for (let t = 1 / 60; t < 20; t += 1 / 60) {
      c.mine = t > 9;
      nag.stick = c.mine ? 1 : 0;
      c.show({ all: [sitter(2, 1)], t, dt: 1 / 60, time: t, mine: 0, out: true });
      if (!c.gallop.mount(0).chews) continue;
      const { group } = nag.pieces!.carrot;
      if (!group.visible) continue;
      sizes.push(group.matrix.getMaxScaleOnAxis());
      // The middle of the carrot, from the middle of the head: where the lips are.
      spot.set(0, -HANGS, 0).applyMatrix4(group.matrix);
      spot.applyMatrix4(nag.pieces!.head.group.matrix.clone().invert());
      expect(spot.distanceTo(new Vector3(0.5, -0.13, 0))).toBeLessThan(0.01);
    }
    expect(sizes.length).toBeGreaterThan(30);
    expect(sizes[0]).toBeCloseTo(1, 5);
    expect(sizes.at(-1)).toBeLessThan(0.3);
    c.dispose();
  });

  it('has a guest opposite every player, and some more round about; nobody twice', () => {
    const count = (seats: number[], mine: number) => {
      const c = new CarouselCarrier(thing, drawn().picture);
      c.show({ all: seats.map((s, i) => sitter(i + 2, s)), t: 5, dt: 0, time: 1, mine });
      const n = c.group.children[1]!.children.length;
      c.dispose();
      return n;
    };
    expect([count([], 0), count([1], 0), count([1, 2], 0), count([1, 2, 3], 0), count([0], 2)]).toEqual([5, 5, 6, 6, 6]); // prettier-ignore
  });
});

describe('what there is to see from a horse', () => {
  const stands = standing(model);
  type Look = ReturnType<typeof seenBy>;
  function round(
    all: Sitter[],
    seat: number,
    aspect: number,
    calm: boolean,
    out: boolean,
    each: (seen: Look, t: number, r: CarouselRide) => void,
    moments: readonly number[],
  ) {
    const r = new CarouselRide(thing, drawn().picture);
    const s = { ...sat(seat, all, calm), handsUp: false };
    const dt = 1 / 30;
    let k = 0;
    for (let t = dt; k < moments.length; t += dt) {
      s.clock = t + 1;
      // (Out for two and a half seconds before each moment.)
      s.handsUp = out && moments[k]! - t < 2.2;
      s.up = s.handsUp ? Math.min(1, s.up + dt * 6) : Math.max(0, s.up - dt * 6);
      s.speed = r.speedAt();
      r.place({ all, t, dt, time: t + 1, mine: seat, eyes: true, out: true });
      const cam = eyeOn(r, s, dt, aspect);
      if (t < moments[k]!) continue;
      k++;
      each(seenBy(cam, kinds(r.carrier.group, all.length), aspect > 1 ? 120 : 56), t, r);
    }
    r.dispose();
  }
  const kinds = (group: Group, friends: number): (readonly [string, Object3D])[] => {
    const [machine, people, , , ...nags] = group.children;
    return [
      ['park', machine!],
      ['park', stands],
      ...people!.children.map((o, i) => [i < friends ? 'friend' : 'guest', o] as const),
      ...nags.filter((o) => o.visible).map((o) => ['horse', o] as const),
    ];
  };
  const MOMENTS = [9, 13.4, 19, 24.2, 31, 40.7, 52];

  it('is a friend’s face over two horses’ ears, whatever they wear, up or down, on every screen', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    const looks = [
      ...['top', 'straw', 'horns', 'wizard'].map((n) => ({ ...PLAIN, hat: hat(n) })),
      ...SUITS.map((_, suit) => ({ ...PLAIN, hat: 0, suit })),
    ];
    for (const look of looks)
      for (const [held, aspect] of Object.entries(HELD))
        for (const seat of [0, 1, 2, 3])
          round([{ ...sitter(2, seat ^ 1, true), look }], seat, aspect, false, seat % 2 === 0, (seen, t) => {
            const say = `${JSON.stringify(look)}, ${held}, seat ${seat}, at ${t.toFixed(1)} s`;
            expect(seen.part('friend'), say).toBeGreaterThan(0.006);
            expect(seen.part('friend'), say).toBeLessThan(0.16);
            expect(seen.part('horse'), say).toBeGreaterThan(0.06);
            expect(seen.part('horse'), say).toBeLessThan(0.5);
          }, look === looks[0] ? MOMENTS : MOMENTS.slice(2, 4)); // prettier-ignore
  });

  it('has the carrot in the middle of it, both of one’s own hands, and the ears that tell when to stop', () => {
    for (const [held, aspect] of Object.entries(HELD))
      for (const calm of [false, true]) {
        const r = new CarouselRide(thing, drawn().picture);
        const s = { ...sat(0, [sitter(2, 1)], calm) };
        const hands = new Hands('#3a7bd8', '#e2b08a');
        const dt = 1 / 60;
        let seen: Look | null = null;
        for (let t = dt; t < 20 && !seen; t += dt) {
          s.clock = t;
          s.handsUp = t > 9;
          s.up = s.handsUp ? Math.min(1, s.up + dt * 6) : 0;
          r.place({ all: s.mates, t, dt, time: t, mine: 0, eyes: true, out: true });
          const cam = eyeOn(r, s, dt, aspect);
          r.holds(s, hands);
          const { neck, ears } = r.carrier.gallop.mount(0);
          if (t < 9 || neck < NECK.aims || ears < 0.8) continue;
          const on = r.carrier.group.children.slice(4);
          // (Its body, neck, head, jaw, ears, stick, string and carrot, in this order; before them the ones nobody rides.)
          const own = on.filter((o) => new Vector3().setFromMatrixPosition(o.matrix).distanceTo(cam.position) < 2.2); // prettier-ignore
          seen = seenBy(cam, [['arms', hands.group], ...on.map((o) => [own.includes(o) ? 'mine' : 'other', o] as const)], 120); // prettier-ignore
          const spot = new Vector3().setFromMatrixPosition(on.at(-1)!.matrix);
          expect(spot.x).not.toBeNaN();
        }
        const say = `${held}, calm ${calm}`;
        expect(seen, say).not.toBeNull();
        expect(seen!.part('arms'), say).toBeGreaterThan(0.01);
        expect(seen!.part('arms'), say).toBeLessThan(0.16);
        expect(seen!.part('mine'), say).toBeGreaterThan(0.02);
        // Nothing of all that stands before the friend's face.
        expect(seen!.part('arms', [0.4, 0.6], [0, 0.45]), say).toBe(0);
        hands.dispose();
        r.dispose();
      }
  });

  it('takes the stick back by itself when the carrot is gone, and says in a word what happened', () => {
    const r = new CarouselRide(thing, drawn().picture);
    const s = { ...sat(0, [sitter(2, 1)]) };
    const said: string[] = [];
    let drops = 0;
    for (let t = 1 / 30; t < 40; t += 1 / 30) {
      s.handsUp = t > 9 && !drops;
      r.place({ all: s.mates, t, dt: 1 / 30, time: t, mine: 0, eyes: true, out: true });
      eyeOn(r, s, 1 / 30, HELD.sideways);
      const line = r.tells();
      if (line) said.push(line);
      if (r.drops()) drops++;
    }
    expect(said).toEqual(['Crunch! There goes the carrot.']);
    expect(drops).toBe(1);
    expect(r.words(2).fact).toMatch(/^Biscuit ran \d+ metres$/);
    expect(r.words(2).said).toBe('One carrot was the price.');
    // (And another round is another round.)
    r.place({ all: s.mates, t: 0, dt: 1 / 30, time: 50, mine: 0, eyes: true });
    r.place({ all: s.mates, t: 1, dt: 1 / 30, time: 51, mine: 0, eyes: true, out: true });
    expect(r.words(0).said).toBe('No carrots, no hurry.');
    expect(r.words(3).said).toBe('And never got near that carrot.');
    r.dispose();
  });

  it('the photo has the whole pair in it, and the pair behind them if there are friends on it', () => {
    for (const [mine, mates] of [
      [0, []],
      [0, [1]],
      [1, [0]],
      [2, [0, 1]],
      [0, [1, 2, 3]],
      [4, [5]],
      [7, [6]],
      [9, [8]],
      [11, [10]],
    ] as const) {
      const r = new CarouselRide(thing, drawn().picture);
      const all = mates.map((q, i) => sitter(i + 2, q, true));
      const s = { ...sat(mine, all), speed: 3 };
      const me = seated(PLAIN, '#3a7bd8');
      for (let t = 0.05; t < r.photoAt; t += 0.05)
        r.place({ all, t, dt: 0.05, time: t, mine, eyes: true, out: true });
      r.pose(me, s, true);
      r.carrier.show({ all, t: r.photoAt, dt: 0, time: 3, mine, out: true });
      const people = r.carrier.group.children[1]!.children;
      // (Whoever sits opposite is in it, a friend or a guest.)
      const faces = [me.group, ...people.slice(0, Math.max(1, mates.length))];
      const cam = new PerspectiveCamera(50, 1.5, 0.12, 100);
      const [look, up] = [new Vector3(), new Vector3()];
      cam.fov = r.photographer(s, cam, look, up);
      cam.up.copy(up);
      cam.lookAt(look.clone().add(cam.position));
      const [machine, , , , ...nags] = r.carrier.group.children;
      const seen = seenBy(cam, [...faces.map((o, i) => [String(i), o] as const), ...people.slice(faces.length - 1).map((o) => ['guest', o] as const), ['park', machine!], ['park', stands], ...nags.map((o) => ['horse', o] as const)], 120); // prettier-ignore
      const say = `${mine}: ${mates.join()}`;
      faces.forEach((p, i) => {
        const head = new Vector3(0.2, 1.4, 0).applyMatrix4((p as Object3D).matrix).project(cam);
        expect(Math.abs(head.x), `${say}, ${i}`).toBeLessThan(0.93);
        expect(Math.abs(head.y), `${say}, ${i}`).toBeLessThan(0.85);
        expect(seen.part(String(i)), `${say}, ${i}`).toBeGreaterThan(0.003);
        // Their brow, nose and chin: nothing much stands before them.
        const clear = [1.5, 1.4, 1.3, 1.35].filter((y) => {
          const h = new Vector3(y === 1.35 ? 0.1 : 0.2, y, 0).applyMatrix4((p as Object3D).matrix).project(cam); // prettier-ignore
          return seen.at[Math.floor(((1 - h.y) / 2) * seen.h) * seen.w + Math.floor(((h.x + 1) / 2) * seen.w)] === String(i); // prettier-ignore
        });
        expect(clear.length, `${say}, the face of ${i}`).toBeGreaterThan(1);
      });
      expect(seen.part('horse'), say).toBeGreaterThan(0.08);
      expect(r.caption(s, true)).toMatch(/^\d+ km\/h · \w+ wants that carrot$/);
      me.dispose();
      r.dispose();
    }
  });
});

describe('the carousel with friends on it, for whoever watches', () => {
  it('goes round with them, and they have their names over their own horse', () => {
    const world = {
      buildings: new Map([[1, { x: 100, z: 0 }]]),
      park: {
        things: new Map<number, unknown>([
          [1, { id: 1, kind: 'gate', u: 0, v: 0, turn: 0, y: 0, at: { x: 0, z: 0, angle: 0 } }],
          [9, thing],
        ]),
      },
    } as unknown as ClientWorld;
    const { picture, by } = drawn();
    const r = new Riders(world, () => picture);
    const seen = (id: number, seat: number): SeenRider => ({
      ...{ id, seat, state: GONE, at: 0, hands: false, coaster: 9, look: PLAIN, shirt: '#d8433b' },
    });
    const all = [seen(2, 0), seen(3, 1)];
    const eye = { x: 0, z: 30 };
    const been: number[] = [];
    for (let t = 1; t < 20; t += 0.1) {
      r.frame(all, t * 1000, 0.1, eye, null);
      const [a, b] = [r.spot(2)!, r.spot(3)!];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(3);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(4.2);
      expect(a.y).toBeGreaterThan(3);
      been.push(a.x);
    }
    expect(Math.max(...been) - Math.min(...been)).toBeGreaterThan(8);
    expect(by.size).toBe(1);
    r.frame([], 0, 0.1, eye, null);
    expect(by.size).toBe(0);
    r.dispose();
  });

  it('goes round with whoever is on it now, though somebody hasn’t been heard of since the round before', () => {
    const world = {
      buildings: new Map(),
      park: {
        things: new Map<number, unknown>([
          [1, { id: 1, kind: 'gate', u: 0, v: 0, turn: 0, y: 0, at: { x: 0, z: 0, angle: 0 } }],
          [9, thing],
        ]),
      },
    } as unknown as ClientWorld;
    const { picture, by } = drawn();
    const r = new Riders(world, () => picture);
    const seen = (id: number, seat: number, at: number): SeenRider => ({
      ...{ id, seat, state: GONE, at, hands: false, coaster: 9, look: PLAIN, shirt: '#d8433b' },
    });
    const next = (CAROUSEL.seconds + 20) * 1000;
    const all = [seen(2, 0, 0), seen(3, 1, next)];
    const round: number[] = [];
    for (let t = 5; t < 12; t += 0.1) {
      r.frame(all, next + t * 1000, 0.1, { x: 0, z: 30 }, null);
      round.push([...by.values()][0]![floor]!);
    }
    for (const [i, a] of round.entries()) if (i > 5) expect(a - round[i - 1]!).toBeGreaterThan(0.01);
    r.dispose();
  });
});
