import { Matrix4, MeshBasicMaterial, PerspectiveCamera, Vector3, type Light, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import type { ClientWorld } from '../../src/client/world';
import { PLAIN } from '../../src/look/look';
import { HATS } from '../../src/look/wardrobe';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { BED, BED_RING } from '../../src/models/park/bedSizes';
import { LOO, TUB } from '../../src/models/park/haunted/bath';
import { NEST } from '../../src/models/park/haunted/bedroom';
import { CLOCK } from '../../src/models/park/haunted/hall';
import { TABLE } from '../../src/models/park/haunted/tea';
import recipe from '../../src/models/recipes/park/haunted';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { Hands } from '../../src/seat/hands';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import type { Sat } from '../../src/seat/ridden';
import { Riders, type Seen as SeenRider } from '../../src/seat/riders';
import { BEDSIDE, DOORS, FLAP, FRIGHT, HAUNT, HOME, homeFrom, HOUSE, inside, MOUTH, outside, ringAt, ROOMS, speedAt, wayAt, type Spot } from '../../src/seat/rides/bedway'; // prettier-ignore
import { bedOf, BOO, GONE as OVER, Ghosts, guestPulls, KINDS, PLAY, type Boo } from '../../src/seat/rides/ghosts'; // prettier-ignore
import { HauntedCarrier, HauntedRide, RUNS } from '../../src/seat/rides/haunted';
import { SIGHTS, type House } from '../../src/seat/rides/house';
import { Watched, type Rider } from '../../src/seat/rides/replay';
import { seated } from '../../src/seat/sit';
import { GONE } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, HELD, seenBy, standing } from './seen';

/** The haunted house, gone through (src/seat/rides): docs/plans/theme-park.md, "The haunted house". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'haunted',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'haunted', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const turns = model.turns!;

function drawn(stood = 0) {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => turns.map((_, i) => stood * (i + 1)),
    carry: (_: number, who: object, a: readonly number[] | null) =>
      void (a ? by.set(who, a) : by.delete(who)),
  } as unknown as ParkPicture;
  return { picture, by };
}
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});
const named = (r: Object3D, name: string) => r.children.filter((o) => o.name === name);
const NAMES: Record<number, string> = { 2: 'Sam', 3: 'Kit', 4: 'Ada', 5: 'Bo' };

/** The corners of a bed whose middle is there (with whatever sticks out of it). */
const corners = (p: Spot): [number, number][] =>
  [1, -1].flatMap((a) =>
    [1, -1].map((b): [number, number] => {
      const [x, z] = [a * 1.47, b * 0.93];
      return [p.x + Math.cos(p.way) * x - Math.sin(p.way) * z, p.z + Math.sin(p.way) * x + Math.cos(p.way) * z]; // prettier-ignore
    }),
  );

describe('the bed’s way through the house', () => {
  it('takes less than a minute, never goes backwards, and never sets off or stops with a jolt', () => {
    expect(roundOf(thing)).toBe(HAUNT.seconds);
    expect(HAUNT.seconds).toBeLessThan(60);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the wonky ghost house');
    let v = 0;
    for (let t = 0; t <= HAUNT.seconds; t += 1 / 60) {
      const now = speedAt(t);
      expect(now, `${t}`).toBeGreaterThan(-1e-6);
      expect(now).toBeLessThan(3.4);
      expect(Math.abs(now - v) * 60, `${t}`).toBeLessThan(4);
      expect((wayAt(t + 1e-4) - wayAt(t)) * 1e4).toBeCloseTo(now, 2);
      v = now;
    }
    expect([wayAt(0), wayAt(HAUNT.seconds)]).toEqual([0, HOME]);
    // It stands still beside whoever sleeps there, for as long as that takes.
    for (let t = FRIGHT.from; t <= FRIGHT.off; t += 0.3) expect(wayAt(t)).toBeCloseTo(BEDSIDE, 6);
  });

  it('stays on its own place in the park, comes back to where it stood, and goes nowhere at a leap', () => {
    for (const lag of [0, 3.7]) {
      let was: Spot | null = null;
      for (let t = 0; t <= HAUNT.seconds; t += 1 / 60) {
        const s = wayAt(t) - lag;
        const out = s < MOUTH + 1.5 || s > FLAP - 1.5;
        const p = out ? outside(s) : inside(s);
        if (out) for (const [x, z] of corners(p)) expect(Math.abs(x) < 10 && Math.abs(z) < 8, `${t}: ${x}, ${z}`).toBe(true); // prettier-ignore
        const now = outside(s);
        if (was && out) expect(Math.hypot(now.x - was.x, now.z - was.z) < 0.08 || s > 30, `${t}`).toBe(true);
        was = out ? now : null;
      }
    }
    const [a, b] = [outside(0), outside(HOME)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
  });

  it('keeps off the walls, out of the core of the house and clear of everybody’s furniture', () => {
    // (Where it is, and how far it reaches towards the bed.)
    const things = { tub: [TUB.at, 0.95], loo: [LOO.at, 0.7], table: [TABLE.at, TABLE.r + 0.1], clock: [CLOCK.at, 0.45] } as const; // prettier-ignore
    for (let s = MOUTH + 2; s < FLAP - 1.5; s += 0.05) {
      const at = corners(inside(s));
      for (const [x, z] of at) {
        expect(Math.max(Math.abs(x), Math.abs(z)), `${s}`).toBeLessThan(HOUSE.out - 0.05);
        expect(Math.max(Math.abs(x), Math.abs(z)), `${s}`).toBeGreaterThan(HOUSE.core + 0.8);
        if (s > ROOMS[2]) expect(z).toBeGreaterThan(NEST.at[2] + NEST.wide + 0.3);
      }
      // (All along its two sides.)
      for (const [a, b] of [[at[0]!, at[2]!], [at[1]!, at[3]!]] as const) // prettier-ignore
        for (let u = 0; u <= 1; u += 0.1)
          for (const [what, [p, r]] of Object.entries(things))
            expect(Math.hypot(a[0] + (b[0] - a[0]) * u - p[0], a[1] + (b[1] - a[1]) * u - p[2]), `${what}, ${s}`).toBeGreaterThan(r); // prettier-ignore
    }
  });

  it('has everything there is to see before those who are to see it, and near enough', () => {
    for (const q of SIGHTS)
      for (const [end, seen] of [
        [-1, q.ahead],
        [1, q.back],
      ] as const) {
        if (!seen) continue;
        for (let t = seen[0]; t <= seen[1]; t += 0.1) {
          const p = inside(wayAt(t));
          const [x, z] = [p.x + Math.cos(p.way) * end * BED.seat, p.z + Math.sin(p.way) * end * BED.seat];
          const round = Math.atan2(q.at[2] - z, q.at[0] - x) - p.way + (end > 0 ? Math.PI : 0);
          const a = Math.abs(Math.atan2(Math.sin(round), Math.cos(round)));
          expect(a, `${q.what}, ${end}, ${t.toFixed(1)} s`).toBeLessThan(1.5);
          expect(Math.hypot(q.at[0] - x, q.at[2] - z), `${q.what}, ${end}`).toBeLessThan(7.2);
        }
      }
  });
});

/** A round of the sums alone: who holds their cord when, and the park's guests on the rest, as the ride has them. */
function run(held: (t: number, seat: number, g: Ghosts) => boolean, seats: readonly number[], dt = 1 / 60) {
  const g = new Ghosts();
  const w = new Watched();
  const boos: Boo[] = [];
  for (let t = dt; t < HAUNT.seconds; t += dt) {
    const on = new Map<number, Rider>();
    if (seats.length === 1) for (let q = 0; q < 4; q++) on.set(q, { player: false, moves: guestPulls(q) });
    for (const q of seats) on.set(q, { player: true, moves: w.moves(q, held(t, q, g), t, undefined, 0) });
    g.to(t, on, (b) => boos.push(b));
  }
  return { g, boos };
}
/** Whoever has let go once their ghost was out, and pulls again as soon as the box is wound up. */
const eager = () => {
  const gave: Record<number, number> = {};
  return (t: number, seat: number, g: Ghosts) => {
    const n = g.gave(seat);
    const lets = n > (gave[seat] ?? 0);
    gave[seat] = n;
    return !lets && t > 6;
  };
};

describe('the ghost in the box', () => {
  it('is let loose on whoever sits there alone by the others in their bed, and by them on those', () => {
    const quiet = run(() => false, [0]);
    expect(quiet.boos).toHaveLength(3);
    for (const b of quiet.boos) {
      expect(b.at).toBe(0);
      expect(b.by).not.toBe(0);
    }
    expect(quiet.g.got(0)).toBe(3);
    const busy = run(eager(), [2]);
    expect(busy.g.gave(2)).toBeGreaterThanOrEqual(5);
    // (Not one of them is for themselves, and they get their own share all the same.)
    for (const b of busy.boos) expect(b.at).not.toBe(b.by);
    expect(busy.g.got(2)).toBeGreaterThanOrEqual(1);
  });

  it('comes to friends by turns, and never to a guest when there is a friend to have', () => {
    for (const seats of [
      [0, 1],
      [0, 1, 2],
      [0, 1, 2, 3],
      [0, 1, 2, 3, 4, 5],
    ]) {
      const { g, boos } = run(eager(), seats);
      expect(boos.length).toBeGreaterThanOrEqual(8);
      for (const b of boos) {
        expect(seats).toContain(b.at);
        expect(seats).toContain(b.by);
        expect(b.at).not.toBe(b.by);
      }
      const [gave, got] = [seats.map((q) => g.gave(q)), seats.map((q) => g.got(q))];
      expect(Math.max(...gave) - Math.min(...gave), `${seats}`).toBeLessThanOrEqual(1);
      expect(Math.max(...got) - Math.min(...got), `${seats}`).toBeLessThanOrEqual(2);
      // Another ghost every time, only one at a time, and none before somebody who is asleep.
      boos.forEach((b, i) => {
        expect(b.kind).toBe(KINDS[i % KINDS.length]);
        expect(b.tick / 60).toBeGreaterThanOrEqual(PLAY.from);
        expect(b.tick / 60 + OVER).toBeLessThan(FRIGHT.up);
        if (i) expect((b.tick - boos[i - 1]!.tick) / 60).toBeGreaterThanOrEqual(BOO.again - 1e-6);
      });
    }
  });

  it('is out once for every pull, and not for holding on', () => {
    const { boos } = run((t) => t > 8, [0, 1]);
    // (Each of the two held on all the way.)
    expect(boos).toHaveLength(2);
  });
});

/** A round as a player has it, in moments of a thirtieth of a second. */
function sits(
  o: { seat?: number; mates?: Sitter[]; calm?: boolean; steady?: boolean; aspect?: number },
  each: (r: HauntedRide, cam: PerspectiveCamera, t: number, s: Sat & { up: number }) => void | boolean,
  hands: (t: number, r: HauntedRide) => boolean = () => false,
) {
  const { seat = 0, mates = [], calm = false, aspect = HELD.sideways } = o;
  const r = new HauntedRide(thing, drawn(0.3).picture);
  r.steady = o.steady ?? false;
  const s = { seat, mates, up: 0, handsUp: false, clock: 3, speed: 0, calm, soft: false, nameOf: (id: number) => NAMES[id]! }; // prettier-ignore
  const dt = 1 / 30;
  for (let t = dt; t < HAUNT.seconds; t += dt) {
    s.clock = t + 1;
    s.handsUp = hands(t, r);
    s.up = s.handsUp ? Math.min(1, s.up + dt * 6) : Math.max(0, s.up - dt * 6);
    r.stage.within(r.stage.holds(t, seat));
    r.place({ all: mates, t, dt, time: t + 1, mine: seat, eyes: true, out: true });
    s.speed = r.speedAt(t);
    if (each(r, eyeOn(r, s, dt, aspect), t, s) === false) break;
  }
  return r;
}
const isIn = (r: HauntedRide) => r.carrier.within;
const house = (r: HauntedRide): House => r.carrier.house!;

describe('from the street', () => {
  it('it goes in at the mouth and comes out at the flap, and there is nothing of it in between but a ghost that laughs', () => {
    const c = new HauntedCarrier(thing, drawn().picture);
    const all = [sitter(2, 0), sitter(3, 1)];
    const over = new Vector3();
    let [hidden, seen] = [0, 0];
    for (let t = 0; t < HAUNT.seconds; t += 0.1) {
      c.show({ all, t, dt: 0.1, time: t + 1 });
      const s = wayAt(t);
      const bed = named(c.group, 'bed')[0]!;
      const people = named(c.group, 'people')[0]!.children;
      expect(people.length).toBeGreaterThanOrEqual(4);
      for (const p of people.slice(0, 4)) expect(p.visible).toBe(bed.visible);
      c.over(0, over);
      if (bed.visible) {
        seen++;
        const at = new Vector3().setFromMatrixPosition(bed.matrix);
        // (Their names are over their own heads.)
        expect(Math.hypot(over.x - at.x, over.z - at.z)).toBeLessThan(1.6);
        expect(over.y).toBeGreaterThan(1.6);
        const p = outside(s);
        expect(Math.hypot(at.x - p.x, at.z - p.z)).toBeLessThan(0.08);
      } else {
        hidden++;
        // Over the way in; and never before the chimney, where the ghost comes out.
        expect(over.y).toBeGreaterThan(6.5);
        expect(over.y).toBeLessThan(8);
        expect(s > MOUTH && s < FLAP).toBe(true);
      }
      expect(c.house).toBeNull();
    }
    expect(hidden).toBeGreaterThan(300);
    expect(seen).toBeGreaterThan(120);
    c.dispose();
  });

  /** Where the bed on the map is, so far round its ring; and whether the house hides it there. */
  const onMap = (ring: number) => ({
    x: BED_RING.x + BED_RING.r * Math.sin(ring),
    z: BED_RING.z - BED_RING.r * Math.cos(ring),
  });
  const bedTurn = turns.findIndex((q) => !q.on && !q.swing && q.at[0] < 0);

  it('is the bed of the map: that walks round with or without anybody, in at the mouth and out at the cat flap', () => {
    const { at, rate, axis } = turns[bedTurn]!;
    expect([at[0], at[2]]).toEqual([BED_RING.x, BED_RING.z]);
    // (Round about an upright axle that way it goes in at the front; the legs go up and down on it, across from each other.)
    expect(axis[1]).toBeGreaterThan(0.99);
    expect(rate).toBeLessThan(0);
    const legs = turns.filter((q) => q.on === bedTurn + 1);
    expect(legs).toHaveLength(2);
    expect(legs[0]!.swing).toBe(-legs[1]!.swing!);
    // Where people get on it is as it was made, along the front of the house.
    const [x, z] = [outside(0).x, outside(0).z];
    expect(Math.hypot(onMap(0).x - x, onMap(0).z - z)).toBeLessThan(1e-9);
    expect(ringAt(0)).toBe(0);
    // It goes through both doors in the middle, and straight.
    for (const [s, door] of [
      [MOUTH, DOORS.mouth],
      [FLAP, DOORS.flap],
    ] as const) {
      const ring = ringAt(s);
      expect(Math.hypot(onMap(ring).x - door.x, onMap(ring).z - door.z)).toBeLessThan(0.2);
      expect(Math.abs(outside(s).way - ring)).toBeLessThan(0.22);
    }
    // The ways of the two are never a bed's breadth apart, and one is the other the other way round.
    let was = -1;
    for (let s = 0; s < HOME; s += 0.1) {
      const ring = ringAt(s);
      expect(ring).toBeGreaterThan(was);
      was = ring;
      if (s > MOUTH && s < FLAP) continue;
      const p = outside(s);
      expect(Math.hypot(onMap(ring).x - p.x, onMap(ring).z - p.z), `${s}`).toBeLessThan(1.1);
      const back = homeFrom(ring);
      const q = outside(back);
      if (s < MOUTH * 0.5 || s > FLAP) expect(Math.hypot(q.x - p.x, q.z - p.z), `${s}`).toBeLessThan(0.5);
    }
  });

  it('comes running from wherever it was for whoever sits down, and walks on from where they leave it', () => {
    for (let ring = 0; ring < 6.28; ring += 0.31) {
      const { picture, by } = drawn(-ring / (bedTurn + 1));
      expect(picture.angles(9)[bedTurn]).toBeCloseTo(-ring);
      const c = new HauntedCarrier(thing, picture);
      const at = new Vector3();
      let was: Vector3 | null = null;
      let [fast, runs] = [0, 0];
      for (let t = 0; t < 3; t += 1 / 30) {
        // (They still wait for it to go: the round's own time stands.)
        c.show({ all: [], t: 0, dt: 1 / 30, time: t + 1, mine: 0 });
        const bed = named(c.group, 'bed')[0]!;
        const now = at.setFromMatrixPosition(bed.matrix).clone();
        if (!was && bed.visible) {
          const from = onMap(ring);
          const hid = ring > ringAt(MOUTH) * 0.6 && ring < ringAt(FLAP);
          expect(Math.hypot(now.x - from.x, now.z - from.z), `from ${ring}`).toBeLessThan(hid ? 9 : 1.05);
          if (hid) expect(Math.hypot(now.x - DOORS.flap.x, now.z - DOORS.flap.z)).toBeLessThan(1.6);
        }
        if (was) fast = Math.max(fast, now.distanceTo(was) * 30);
        was = now;
        if (t > RUNS + 0.05)
          expect(Math.hypot(now.x - outside(0).x, now.z - outside(0).z)).toBeLessThan(0.05);
        else runs++;
        // What the city has it back at is where it is.
        const back = onMap(-by.get(c)![bedTurn]!);
        expect(Math.hypot(back.x - now.x, back.z - now.z), `back ${ring}`).toBeLessThan(1.1);
      }
      expect(runs).toBeGreaterThan(40);
      // (Never so fast that it is a leap.)
      expect(fast).toBeLessThan(13);
      c.dispose();
      expect(by.size).toBe(0);
    }
  });

  it('is there at once for whoever asked for less movement, and doesn’t run for friends who are on their way', () => {
    for (const quiet of [true, false]) {
      const { picture } = drawn(-4 / (bedTurn + 1));
      const c = new HauntedCarrier(thing, picture);
      c.steady = quiet;
      const t = quiet ? 0 : 3.2;
      c.show({ all: [], t, dt: 1 / 30, time: 1, ...(quiet ? { mine: 0 } : {}) });
      const at = new Vector3().setFromMatrixPosition(named(c.group, 'bed')[0]!.matrix);
      const p = outside(wayAt(t));
      expect(Math.hypot(at.x - p.x, at.z - p.z)).toBeLessThan(0.08);
      c.dispose();
    }
  });

  it('the ghost in the chimney shoots up with every boo in there, higher than it ever goes by itself', () => {
    const { picture, by } = drawn();
    const c = new HauntedCarrier(thing, picture);
    const all = [sitter(2, 0), sitter(3, 1)];
    const ghost = turns.findIndex((q) => Math.abs(q.at[0]) > 100);
    const [at, spot] = [new Matrix4(), new Vector3()];
    let [idle, booed, big] = [0, 0, 0];
    for (let t = 0; t < HAUNT.seconds; t += 1 / 30) {
      all[0]!.hands = t > 12 && t < 14;
      c.show({ all, t, dt: 1 / 30, time: t + 1 });
      const [x, y, z] = turns[ghost]!.at;
      at.makeRotationZ(by.get(c)![ghost]!).setPosition(x, y, z);
      const up = spot.set(-2.9 - x, 9.9 - y, 0.7 - z).applyMatrix4(at).y - 9.9;
      if (c.ghosts.out(t)) booed = Math.max(booed, up);
      else if (t < FRIGHT.up) idle = Math.max(idle, up);
      else big = Math.max(big, up);
    }
    expect(idle).toBeLessThan(1.1);
    expect(booed).toBeGreaterThan(idle + 0.4);
    expect(big).toBeGreaterThan(booed + 0.4);
    c.dispose();
  });

  it('friends’ names are there for whoever watches', () => {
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
    for (let t = 1; t < 50; t += 0.1) {
      r.frame([seen(2, 0), seen(3, 1)], t * 1000, 0.1, { x: 0, z: 30 }, null);
      const [a, b] = [r.spot(2)!, r.spot(3)!];
      expect(a.y).toBeGreaterThan(1.6);
      // (One over the other, while they are both over the way in.)
      if (a.y > 6) expect([a.nth, b.nth].sort()).toEqual([0, 1]);
    }
    r.frame([], 0, 0.1, { x: 0, z: 30 }, null);
    expect(by.size).toBe(0);
    r.dispose();
  });
});

describe('in the house', () => {
  const stands = standing(model);
  const kinds = (r: HauntedRide, friends: number): (readonly [string, Object3D])[] => {
    const { group, house: h } = r.carrier;
    const all: (readonly [string, Object3D])[] = isIn(r)
      ? h!.group.children.map((o) => [o.name || 'room', o] as const)
      : [['park', stands], ...named(group, 'machine').map((o) => ['park', o] as const)];
    return [
      ...all,
      ...group.children.filter((o) => !['house', 'machine', 'people'].includes(o.name)).map((o) => [o.name || 'bed', o] as const), // prettier-ignore
      ...named(group, 'people')[0]!.children.map(
        (o, i) => [i < friends ? `friend ${i}` : 'guest', o] as const,
      ),
    ];
  };

  it('the player is in there from the mouth to the flap, wherever they sit, and sees nothing else of it', () => {
    for (const seat of [0, 1, 4]) {
      const been: number[] = [];
      let was = false;
      const r = sits({ seat }, (q, _, t) => {
        if (isIn(q) !== was) been.push(t);
        was = isIn(q);
        expect(named(q.carrier.group, 'machine')[0]!.visible).toBe(!was);
        if (q.carrier.house) expect(house(q).group.visible).toBe(was);
      });
      expect(been).toHaveLength(2);
      expect(been[0]).toBeGreaterThan(4);
      expect(been[1]! - been[0]!).toBeGreaterThan(38);
      r.dispose();
    }
  });

  it('there is everybody to see who lives there, from the back of the bed and from the front of it, on every screen', () => {
    // What is said to be in sight is there: so much of the picture at the best moment of it.
    const least: Record<string, number> = { bather: 0.0025, mummy: 0.004, tea: 0.006, spider: 0.004, monster: 0.07 }; // prettier-ignore
    const parts: Record<string, string[]> = {
      bather: ['bather', 'scrub'],
      mummy: ['mummy', 'news'],
      tea: ['sipper0', 'sipper1', 'sipper2'],
      spider: ['spider', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `boot${i}`)],
      monster: ['monster', 'phone', 'teddy'],
    };
    for (const [held, aspect] of Object.entries(HELD))
      for (const seat of [0, 1, 2, 3]) {
        const best: Record<string, number> = {};
        let next = 6;
        const r = sits({ seat, aspect }, (q, cam, t) => {
          if (t < next || !isIn(q)) return;
          next += 0.35;
          const seen = seenBy(cam, kinds(q, 0), aspect > 1 ? 130 : 60);
          for (const [who, of] of Object.entries(parts))
            best[who] = Math.max(
              best[who] ?? 0,
              of.reduce((n, k) => n + seen.part(k), 0),
            );
          // The bed under them, never the whole of the picture.
          expect(seen.part('quilt')).toBeLessThan(0.5);
          expect(seen.part(''), `${t}`).toBeLessThan(0.02);
        });
        for (const [who, n] of Object.entries(least)) expect(best[who], `${held}, seat ${seat}: ${who}`).toBeGreaterThan(n); // prettier-ignore
        r.dispose();
      }
  }, 120_000);

  it('nobody’s hat is before what there is to see: one leans forward to look past whoever sits beside one', () => {
    const hat = HATS.findIndex(([m]) => m === 'straw');
    for (const [held, aspect] of Object.entries(HELD))
      for (const seat of [0, 1, 2, 3]) {
        const mates = [0, 1, 2, 3]
          .filter((q) => q !== seat)
          .map((q, i) => ({ ...sitter(i + 2, q), look: { ...PLAIN, hat } }));
        const beside = mates.findIndex((o) => (o.seat - seat) % 2 === 0);
        let next = 42.9;
        let [monster, hides] = [0, 1];
        const r = sits({ seat, mates, aspect }, (q, cam, t) => {
          if (t < next) return;
          next = t + 0.3;
          const seen = seenBy(cam, kinds(q, 3), aspect > 1 ? 100 : 52);
          monster = Math.max(monster, seen.part('monster'));
          hides = Math.min(hides, seen.part(`friend ${beside}`));
          return t < 44.4;
        });
        expect(monster, `${held}, ${seat}`).toBeGreaterThan(0.07);
        expect(hides, `${held}, ${seat}`).toBeLessThan(0.12);
        r.dispose();
      }
    // From the second bed too, over the head of its own. (It is half as large from there: a fiftieth of the picture, all of it.)
    for (const seat of [4, 6]) {
      const mates = [0, 1, 2, 3, 5].map((q, i) => sitter(i + 2, q));
      let monster = 0;
      const r = sits({ seat, mates }, (q, cam, t) => {
        if (t < 43) return;
        monster = Math.max(monster, seenBy(cam, kinds(q, 5), 100).part('monster'));
        return t < 43.3;
      });
      expect(monster, `${seat}`).toBeGreaterThan(0.01);
      r.dispose();
    }
  }, 60_000);

  it('a ghost comes right before one’s nose, and one’s friends’ faces are there all the way', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    for (const [held, aspect] of Object.entries(HELD))
      for (const wears of ['none', 'straw', 'wizard']) {
        const mates = [1, 2, 3].map((q) => ({ ...sitter(q + 1, q, true), look: { ...PLAIN, hat: hat(wears) } })); // prettier-ignore
        let ghost = 0;
        let next = 1;
        const least = [1, 1, 1];
        const r = sits({ mates, aspect }, (q, cam, t) => {
          if (t < next) return;
          next += 0.8;
          const seen = seenBy(cam, kinds(q, 3), aspect > 1 ? 100 : 52);
          const out = q.carrier.ghosts.out(t);
          ghost = Math.max(ghost, seen.part('ghost'));
          if (!out) least.forEach((n, i) => (least[i] = Math.min(n, seen.part(`friend ${i}`))));
        }, () => false); // prettier-ignore
        expect(ghost, `${held}, ${wears}`).toBeGreaterThan(0.1);
        expect(ghost).toBeLessThan(0.45);
        // The one opposite; and sideways the one beside that.
        if (aspect > 1) expect(least[0], `${held}, ${wears}`).toBeGreaterThan(0.008);
        r.dispose();
      }
  }, 120_000);

  it('has one’s own hand on the cord while one pulls, and both of them up at a ghost', () => {
    for (const seat of [0, 1, 2, 3]) {
      const hands = new Hands('#3a7bd8', '#e2b08a');
      let [on, up] = [0, 0];
      const pulls = eager();
      const r = sits(
        { seat },
        (q, _, t, s) => {
          q.holds(s, hands);
          hands.group.updateMatrixWorld(true);
          const palms = [1, 3].map((i) => new Vector3().setFromMatrixPosition(hands.group.children[i]!.matrixWorld)); // prettier-ignore
          const bed = q.carrier.beds[0]!;
          const out = q.carrier.ghosts.out(t);
          const mine = out?.boo.at === seat;
          if (s.up === 1 && !mine) {
            const at = bed.bobble(seat, 1, new Vector3()).applyMatrix4(bed.sits(seat, new Matrix4()));
            expect(Math.min(...palms.map((p) => p.distanceTo(at)))).toBeLessThan(0.12);
            on++;
          }
          if (mine && out.ago > 0.8 && out.ago < 1.4) {
            const hips = new Vector3().setFromMatrixPosition(bed.sits(seat, new Matrix4()));
            for (const p of palms) expect(p.y - hips.y).toBeGreaterThan(0.7);
            up++;
          }
          return t < 38;
        },
        (t, q) => pulls(t, seat, q.carrier.ghosts),
      );
      expect(on).toBeGreaterThan(30);
      expect(up).toBeGreaterThan(10);
      hands.dispose();
      r.dispose();
    }
  });

  it('is quieter for whoever is dizzy, or asked for less movement anywhere: no waddle, small turns, a ghost that floats', () => {
    const look = new Vector3();
    const goes = (o: Parameters<typeof sits>[0]) => {
      let [bobs, turns_, near, was, y] = [0, 0, 9, NaN, NaN];
      const r = sits(o, (q, cam, t) => {
        cam.getWorldDirection(look);
        const p = isIn(q) ? inside(wayAt(t)) : outside(wayAt(t));
        const off = Math.atan2(look.z, look.x) - p.way + (isIn(q) ? 0 : 20);
        const a = Math.atan2(Math.sin(off), Math.cos(off));
        if (isIn(q) && t > 8 && t < 46) {
          if (!Number.isNaN(was)) turns_ = Math.max(turns_, Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) * 30); // prettier-ignore
          if (!Number.isNaN(y)) bobs += Math.abs(cam.position.y - y);
          was = a;
          y = cam.position.y;
        }
        const [ghost] = named(q.carrier.group, 'ghost');
        if (ghost?.visible)
          near = Math.min(near, new Vector3().setFromMatrixPosition(ghost.matrix).distanceTo(cam.position));
      });
      r.dispose();
      return { bobs, turns: turns_, near };
    };
    const wild = goes({});
    expect(wild.bobs).toBeGreaterThan(1);
    // (Never closer than arm's length, never a whip of the head.)
    expect(wild.near).toBeGreaterThan(0.5);
    expect(wild.turns).toBeLessThan(1.6);
    for (const o of [{ steady: true }, { calm: true }]) {
      const quiet = goes(o);
      expect(quiet.bobs, JSON.stringify(o)).toBeLessThan(0.02);
      expect(quiet.turns, JSON.stringify(o)).toBeLessThan(0.7);
      expect(quiet.near, JSON.stringify(o)).toBeGreaterThan(wild.near + 0.1);
    }
  });

  it('nothing in it flashes: every lamp comes up and goes down slowly, and never more than three times in a second', () => {
    for (const seat of [0, 1]) {
      const past: number[][] = [];
      const r = new HauntedRide(thing, drawn().picture);
      const lights = () => house(r).group.children.filter((o): o is Light => !!(o as Light).isLight);
      for (let t = 4; t < 50; t += 1 / 60) {
        r.stage.within(r.stage.holds(t, seat));
        r.place({ all: [], t, dt: 1 / 60, time: t + 1, mine: seat, eyes: true, out: true });
        if (isIn(r)) past.push(lights().map((l) => l.intensity));
      }
      expect(past[0]).toHaveLength(4);
      const most = past[0]!.map((_, k) => Math.max(...past.map((p) => p[k]!)));
      most.forEach((top, k) => {
        let turns_ = 0;
        const flips: number[] = [];
        for (let i = 2; i < past.length; i++) {
          const [a, b, c] = [past[i - 2]![k]!, past[i - 1]![k]!, past[i]![k]!];
          // (From dark to bright in a third of a second at the very quickest.)
          expect(Math.abs(c - b) / top, `lamp ${k}, ${i}`).toBeLessThan(0.05);
          if ((c - b) * (b - a) < 0) {
            flips.push(i);
            if (flips.filter((q) => q > i - 60).length > 6) turns_++;
          }
        }
        expect(turns_, `lamp ${k}`).toBe(0);
      });
      r.dispose();
    }
  });

  it('says who did it, lets go of the cord by itself, and counts', () => {
    const mates = [sitter(2, 1), sitter(3, 3)];
    const said: string[] = [];
    let drops = 0;
    const pulls = eager();
    const r = sits(
      { mates },
      (q, _, t) => {
        // (Sam pulls now and then.)
        mates[0]!.hands = t > 12 && t < 14;
        const line = q.tells();
        if (line) said.push(line);
        if (q.drops()) drops++;
      },
      (t, q) => t > 16 && pulls(t, 0, q.carrier.ghosts),
    );
    const { ghosts } = r.carrier;
    expect(ghosts.gave(1)).toBe(1);
    expect(ghosts.gave(0)).toBeGreaterThan(3);
    expect(drops).toBe(ghosts.gave(0));
    expect(said).toContain('Mind your head!');
    expect(said).toContain('AAAH! PEOPLE!');
    expect(said.some((l) => /^Boo! You got (Sam|Kit)!$/.test(l))).toBe(true);
    expect(said.some((l) => l === 'Boo! That was Sam!' || l === 'Sam got Kit!')).toBe(true);
    expect(r.gauge()).toEqual([ghosts.gave(0), 'boos']);
    expect(r.words().fact).toBe(`${ghosts.gave(0)} boos given, ${ghosts.got(0)} got`);
    r.dispose();
    const alone = sits({}, () => {});
    expect(alone.gauge()).toEqual([0, 'boos']);
    expect(alone.words()).toEqual({ fact: '0 boos given, 3 got', said: 'They’ll be sorry next time!' });
    alone.dispose();
  });

  it('the photo is taken by whoever lives there, and has everybody in it who sits in the bed', () => {
    for (const [mine, mates] of [
      [0, []],
      [1, [0]],
      [3, [0, 1, 2]],
      [2, [0]],
    ] as const) {
      const all = mates.map((q, i) => sitter(i + 2, q, true));
      const me = seated(PLAIN, '#3a7bd8');
      let done = false;
      const r = sits({ seat: mine, mates: all }, (q, _, t, s) => {
        if (t < q.photoAt) return;
        done = true;
        q.pose(me);
        q.carrier.show({ all, t, dt: 0, time: t + 1, mine, out: true });
        const people = [...named(q.carrier.group, 'people')[0]!.children];
        expect(people).toHaveLength(3);
        const cam = new PerspectiveCamera(50, 1.5, 0.12, 100);
        const [look, up] = [new Vector3(), new Vector3()];
        cam.fov = q.photographer(s, cam, look, up);
        cam.up.copy(up);
        cam.lookAt(look.clone().add(cam.position));
        const faces: Object3D[] = [me.group, ...people];
        const seen = seenBy(cam, [...faces.map((o, i) => [String(i), o] as const), ...kinds(q, 0).filter(([, o]) => !people.includes(o))], 150); // prettier-ignore
        expect(seen.part('monster')).toBeGreaterThan(0.1);
        faces.forEach((p, i) => {
          const say = `${mine}: ${mates.join()}, ${i}`;
          const head = new Vector3(0, 1.3, 0).applyMatrix4(p.matrix).project(cam);
          expect(Math.abs(head.x), say).toBeLessThan(0.92);
          expect(Math.abs(head.y), say).toBeLessThan(0.85);
          expect(seen.part(String(i)), say).toBeGreaterThan(i ? 0.0015 : 0.004);
        });
        expect(q.caption()).toBe('0 boos · photo by the monster');
        return false;
      });
      expect(done).toBe(true);
      me.dispose();
      r.dispose();
    }
  });

  it('the photo is of the worst moment, however late a page is that was put away meanwhile', () => {
    const r = new HauntedRide(thing, drawn().picture);
    const at = (t: number) => {
      r.stage.within(r.stage.holds(t, 0));
      r.place({ all: [], t, dt: 1 / 60, time: t + 1, mine: 0, eyes: true, out: true });
      return new Vector3().setFromMatrixPosition(named(r.carrier.group, 'bed')[0]!.matrix);
    };
    const there = at(r.photoAt).clone();
    at(20);
    expect(at(52).distanceTo(there)).toBeGreaterThan(2);
    const me = seated(PLAIN, '#3a7bd8');
    r.stage.within(r.stage.holds(r.photoAt, 0));
    expect(isIn(r)).toBe(true);
    r.pose(me);
    r.carrier.show({ all: [], t: 52, dt: 0, time: 53, mine: 0, out: true });
    const now = new Vector3().setFromMatrixPosition(named(r.carrier.group, 'bed')[0]!.matrix);
    expect(now.distanceTo(there)).toBeLessThan(0.05);
    expect(new Vector3().setFromMatrixPosition(me.group.matrix).distanceTo(now)).toBeLessThan(1.6);
    me.dispose();
    r.dispose();
  });

  it('has a second bed for more than four, a little way behind the first, and nobody is ever through anybody', () => {
    const all = [1, 2, 3, 4, 5].map((q) => sitter(q + 1, q));
    const c = new HauntedCarrier(thing, drawn().picture);
    c.within = true;
    for (const t of [12, 20, 30, 42]) {
      c.show({ all, t, dt: 0.1, time: t, mine: 0 });
      const beds = named(c.group, 'bed').filter((o) => o.visible);
      expect(beds).toHaveLength(2);
      const [a, b] = beds.map((o) => new Vector3().setFromMatrixPosition(o.matrix)) as [Vector3, Vector3];
      expect(a.distanceTo(b)).toBeGreaterThan(3);
      const people = named(c.group, 'people')[0]!.children;
      expect(people).toHaveLength(7);
      const hips = people.map((p) => new Vector3(0, 0.74, 0).applyMatrix4(p.matrix));
      hips.forEach((h, i) => hips.slice(i + 1).forEach((o) => expect(o.distanceTo(h)).toBeGreaterThan(0.75)));
    }
    expect(bedOf(4)).toBe(1);
    c.dispose();
  });
});
