import { Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import type { ClientWorld } from '../../src/client/world';
import { listOf, PLAIN, readLook } from '../../src/look/look';
import { Person } from '../../src/look/person';
import { HATS, SUITS } from '../../src/look/wardrobe';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { berthOf, boatShape } from '../../src/models/park/boat';
import recipe from '../../src/models/recipes/park/ship';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { guest } from '../../src/seat/guests';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import { Riders, type Seen as SeenRider } from '../../src/seat/riders';
import { TORN } from '../../src/seat/photo';
import { ShipCarrier, ShipRide } from '../../src/seat/rides/ship';
import { goesAt, HIGHS, MOST, photoOf, SWAY, swayAt, weightAt, wideAt } from '../../src/seat/rides/sway';
import { seated } from '../../src/seat/sit';
import { GONE } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, HELD, seenBy, standing } from './seen';

/** The swing ship, sat in (src/seat/rides): docs/plans/theme-park.md, "The other rides, sat in". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'ship',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'ship', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const swing = model.turns!.findIndex((q) => !!q.swing);

/** The park's side of it: who draws the ship, and how far round it was before. */
function drawn(stood = 0) {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => model.turns!.map((_, i) => (i === swing ? stood : 0.4)),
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

describe('to and fro', () => {
  const { x, y } = berthOf(0, true);
  const [far, off] = [Math.hypot(x, y), Math.atan2(x, -y)];

  it('goes a bit higher every time, stays there a few times over, and hangs still again at the end', () => {
    const wides = HIGHS.map(({ t }) => wideAt(t));
    const best = wides.indexOf(Math.max(...wides));
    for (let i = 1; i <= best; i++) expect(wides[i]).toBeGreaterThan(wides[i - 1]!);
    expect(wides.filter((w) => w === MOST).length).toBeGreaterThanOrEqual(6);
    // (The ends take turns, and nobody is up more often than the other by more than once.)
    HIGHS.slice(1).forEach(({ end }, i) => expect(end).toBe(-HIGHS[i]!.end));
    expect(swayAt(0)).toBe(0);
    for (const t of [SWAY.seconds - 0.5, SWAY.seconds, SWAY.seconds + 9]) expect(Math.abs(swayAt(t))).toBe(0);
    expect(SWAY.seconds).toBeLessThan(60);
  });

  it('is a swing and never a jolt: no corner in it, nobody lifted out of their seat, nobody pressed flat', () => {
    let [least, most, fastest] = [9, 0, 0];
    for (let t = 0; t < SWAY.seconds + 1; t += 0.01) {
      expect(Math.abs(goesAt(t + 0.01) - goesAt(t))).toBeLessThan(0.03);
      const w = weightAt(t, far, off);
      [least, most] = [Math.min(least, w), Math.max(most, w)];
      fastest = Math.max(fastest, Math.abs(goesAt(t)) * far);
    }
    expect(least).toBeGreaterThan(0.05);
    expect(least).toBeLessThan(0.3);
    expect(most).toBeLessThan(2.2);
    expect(fastest * 3.6).toBeGreaterThan(25);
    expect(fastest * 3.6).toBeLessThan(36);
  });

  it('says for either end when it is up, and when to take its picture', () => {
    for (const { t, end } of HIGHS) {
      expect(Math.sign(swayAt(t))).toBe(end);
      expect(Math.abs(swayAt(t))).toBeGreaterThan(0.5);
      // (While it grows it is a moment earlier or later.)
      expect(Math.abs(goesAt(t))).toBeLessThan(wideAt(t) === MOST ? 1e-3 : 0.15);
    }
    for (const end of [1, -1] as const) expect(swayAt(photoOf(end))).toBeCloseTo(end * MOST, 6);
    expect(roundOf(thing)).toBe(SWAY.seconds);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the swing ship');
  });
});

describe('HMS Quack', () => {
  it('has the first two at either end of her, looking at each other, and the rest beside and before them', () => {
    for (const turned of [false, true]) {
      const all = Array.from({ length: 10 }, (_, i) => berthOf(i, turned));
      expect(all[0]!.end).toBe(turned ? 1 : -1);
      all.forEach((b, i) => {
        expect(b.end).toBe(i % 2 ? -all[0]!.end : all[0]!.end);
        expect(Math.sign(b.x)).toBe(b.end);
        // Nobody sits in anybody's lap.
        for (const o of all.slice(0, i))
          expect(Math.hypot(b.x - o.x, b.z - o.z)).toBeGreaterThan(o.end === b.end ? 0.8 : 3);
      });
      // Nobody is before the two in the middle.
      for (const b of all.slice(6)) expect(Math.abs(b.z)).toBeGreaterThan(0.6);
    }
  });

  it('is the park’s own ship: as long, as deep, on the same axle', () => {
    const size = (at: ArrayLike<number>, n = at.length) => {
      const [lo, hi] = [
        [9, 9, 9],
        [-9, -9, -9],
      ];
      for (let i = 0; i < n; i++) {
        lo[i % 3] = Math.min(lo[i % 3]!, at[i]!);
        hi[i % 3] = Math.max(hi[i % 3]!, at[i]!);
      }
      return { lo, hi };
    };
    const own = size(boatShape().at);
    // (Its keel, its breadth, and as far as it goes at either end, from the axle.)
    const q = model.turns![swing]!;
    const theirs: number[] = [];
    const mesh = standing(model, swing);
    const p = mesh.geometry.getAttribute('position');
    const of = mesh.geometry.index!;
    for (let i = 0; i < of.count; i++) {
      const k = of.getX(i);
      theirs.push(p.getX(k) - q.at[0], p.getY(k) - q.at[1], p.getZ(k) - q.at[2]);
    }
    const city = size(theirs);
    expect(Math.abs(own.lo[1]! - city.lo[1]!)).toBeLessThan(0.05);
    expect(Math.abs(own.hi[2]! - city.hi[2]!)).toBeLessThan(0.2);
    expect(Math.abs(own.lo[0]! - city.lo[0]!)).toBeLessThan(0.45);
    expect(Math.abs(own.hi[0]! - city.hi[0]!)).toBeLessThan(0.45);
  });

  it('comes to them from wherever it was, and is the park’s again, where they left it', () => {
    for (const stood of [0, 0.7, -0.85]) {
      const { picture, by } = drawn(stood);
      const c = new ShipCarrier(thing, picture, { x: 50, z: 0 });
      c.show({ all: [], t: 0, dt: 0, time: 1, mine: 0 });
      expect(c.angle).toBeCloseTo(stood, 6);
      let was = c.angle;
      for (let i = 0; i < 120; i++) {
        c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0 });
        expect(Math.abs(c.angle - was)).toBeLessThan(0.02);
        was = c.angle;
      }
      expect(c.angle).toBeCloseTo(0, 6);
      c.show({ all: [], t: photoOf(1), dt: 0.1, time: 1, mine: 0, out: true });
      expect(by.get(c)![swing]).toBeCloseTo(MOST, 6);
      c.dispose();
      expect(by.size).toBe(0);
    }
  });

  it('swings clear of her own legs and of the ground, with everybody in her', () => {
    const c = new ShipCarrier(thing, drawn().picture, { x: 30, z: 40 });
    const all = Array.from({ length: 9 }, (_, i) => sitter(i + 2, i + 1, i % 2 === 0));
    const v = new Vector3();
    for (let t = 0; t < SWAY.seconds; t += 0.63) {
      c.show({ all, t, dt: 0.63, time: t, mine: 0, out: true });
      c.group.updateMatrixWorld(true);
      let [widest, lowest] = [0, Infinity];
      c.group.children.slice(2).forEach((o) =>
        o.traverse((q) => {
          if (!(q instanceof Mesh)) return;
          const at = (q as Mesh).geometry.getAttribute('position');
          for (let i = 0; i < at.count; i++) {
            v.fromBufferAttribute(at, i).applyMatrix4(q.matrixWorld);
            // (The legs lean out as they go down: 2.5 m aside at the axle, less 24 cm of leg.)
            if (v.y < 8) widest = Math.max(widest, Math.abs(v.z));
            lowest = Math.min(lowest, v.y);
          }
        }),
      );
      expect(widest).toBeLessThan(2.2);
      expect(lowest).toBeGreaterThan(0.35);
      const people = c.group.children[1]!.children;
      expect(people).toHaveLength(9);
      people.forEach((o, i) => {
        // Each in their own place in her, looking at the middle.
        const b = c.berth(i + 1);
        const hips = new Vector3(0, 0.74, 0).applyMatrix4(o.matrix);
        expect(hips.distanceTo(new Vector3(b.x, b.y, b.z).applyMatrix4(c.at))).toBeLessThan(0.06);
        const way = new Vector3(1, 0, 0).transformDirection(o.matrix);
        expect(way.x * Math.cos(c.angle) + way.y * Math.sin(c.angle)).toBeCloseTo(-b.end, 5);
      });
    }
    c.dispose();
  });

  it('has the park’s own guests on the back benches wherever no player sits, the same ones on every page', () => {
    const dressed = (all: Sitter[], t: number) => {
      const c = new ShipCarrier(thing, drawn().picture, { x: 30, z: 40 });
      c.show({ all, t, dt: 0, time: 1, mine: 0 });
      const { children } = c.group.children[1]!;
      const n = children.length;
      c.dispose();
      return n;
    };
    expect([[], [1], [1, 2], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]].map((q) => dressed(q.map((s) => sitter(s + 1, s)), 3))).toEqual([5, 5, 5, 5, 6]); // prettier-ignore
    const [a, b] = [guest(9, 2, true), guest(9, 2, false)];
    expect(a.look).toEqual(b.look);
    expect(a.shirt).toBe(b.shirt);
    const all = Array.from({ length: 40 }, (_, i) => guest(i, i % 6, true));
    for (const { id, look, shirt } of all) {
      expect(id).toBeLessThan(0);
      // (Nobody in a costume: that would be a friend.)
      expect(readLook(listOf(look))).toEqual(look);
      expect([look.suit, look.back]).toEqual([0, 0]);
      expect(shirt).toMatch(/^#/);
    }
    expect(new Set(all.map(({ look, shirt }) => listOf(look).join() + shirt)).size).toBeGreaterThan(35);
  });
});

describe('what there is to see from her', () => {
  const stands = standing(model);
  function round(
    all: Sitter[],
    seat: number,
    aspect: number,
    calm: boolean,
    each: (seen: ReturnType<typeof seenBy>, t: number, r: ShipRide) => void,
    at: readonly number[],
  ) {
    const r = new ShipRide(thing, drawn().picture, { x: 60, z: 80 });
    const s = sat(seat, all, calm);
    const legs = new Person(PLAIN, '#d8433b', 'legs');
    legs.group.matrixAutoUpdate = false;
    const dt = 1 / 30;
    let k = 0;
    for (let t = 0; k < at.length; t += dt) {
      s.clock = t + 1;
      s.speed = r.speedAt(t);
      r.place({ all, t, dt, time: t + 1, mine: seat, eyes: true, out: true });
      const cam = eyeOn(r, s, dt, aspect);
      if (t < at[k]!) continue;
      k++;
      r.feet(legs, s);
      const [machine, people, boat, helm, stand] = r.carrier.group.children;
      const who = people!.children.map((o, i) => [i < all.length ? 'friend' : 'guest', o] as const);
      each(seenBy(cam, [['ship', machine!], ['ship', stands], ['boat', boat!], ['helm', helm!], ['helm', stand!], ...who, ['legs', legs.group]], aspect > 1 ? 120 : 56), t, r); // prettier-ignore
    }
    r.dispose();
  }
  /** Down, up, through the middle, down, up: as high as she goes. */
  const [UP, DOWN] = [photoOf(1), photoOf(-1)];
  const MOMENTS = [1, 12, DOWN, DOWN + 1.35, UP, UP + 1.35, 44, 51];

  it('is a friend at the other end all the way, whatever they wear, and never much of the picture', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    const looks = [
      ...['top', 'straw', 'horns', 'wizard'].map((n) => ({ ...PLAIN, hat: hat(n) })),
      ...SUITS.map((_, suit) => ({ ...PLAIN, hat: 0, suit })),
    ];
    for (const look of looks)
      for (const [held, aspect] of Object.entries(HELD))
        for (const seat of [0, 1])
          round([{ ...sitter(2, 1 - seat, true), look }], seat, aspect, false, (seen, t) => {
            const say = `${JSON.stringify(look)}, ${held}, seat ${seat}, at ${t.toFixed(1)} s`;
            // (On an iPhone held sideways: 26 points across and 38 high, at the very least.)
            expect(seen.part('friend'), say).toBeGreaterThan(0.003);
            expect(seen.part('friend'), say).toBeLessThan(0.1);
            expect(seen.part('guest'), say).toBeLessThan(0.15);
          }, MOMENTS); // prettier-ignore
  });

  it('and the park round the boat; and their own feet', () => {
    for (const [held, aspect] of Object.entries(HELD))
      for (const calm of [false, true])
        for (const all of [[], [sitter(2, 1, true)], [sitter(2, 1), sitter(3, 2)]])
          round(all, 0, aspect, calm, (seen, t) => {
            const say = `${held}, ${all.length} friends, calm ${calm}, at ${t.toFixed(1)} s`;
            expect(seen.part(''), say).toBeGreaterThan(aspect > 1 ? (calm ? 0.15 : 0.25) : 0.06);
            // (Whoever is pitched less has at least their friend's head at the edge of it, up there and down here.)
            if (calm && all.length) expect(seen.part('friend'), say).toBeGreaterThan(0.0008);
            // (Up there, or down, they look over it.)
            if (t < 2 || t > 50) expect(seen.part('helm'), say).toBeGreaterThan(0.004);
            expect(seen.part('helm'), say).toBeLessThan(aspect > 1 ? 0.12 : 0.17);
          }, MOMENTS); // prettier-ignore
  });

  it('the photo has every face in it, and both ends of her if there are friends at both', () => {
    for (const [mine, mates] of [
      [0, []],
      [0, [1]],
      [1, [0]],
      [0, [2, 4]],
      [3, [0, 1, 2, 4]],
    ] as const) {
      const r = new ShipRide(thing, drawn().picture, { x: -20, z: 80 });
      const all = mates.map((q, i) => sitter(i + 2, q, true));
      const s = { ...sat(mine, all), speed: 0.5 };
      const me = seated(PLAIN, '#3a7bd8');
      r.place({ all, t: 0, dt: 0.05, time: 1, mine, eyes: true, out: true });
      const at = r.photoAt;
      for (let t = at - 2; t < at; t += 0.05)
        r.place({ all, t, dt: 0.05, time: t, mine, eyes: true, out: true });
      r.pose(me, s, true);
      r.carrier.show({ all, t: at, dt: 0, time: 3, mine, out: true });
      const people = [me.group, ...r.carrier.group.children[1]!.children.slice(0, mates.length)];
      const both = r.twoInOne(s);
      expect(both).toBe(mates.some((q) => q % 2 !== mine % 2));
      const inIt = people.map(() => 0);
      for (const nth of both ? ([0, 1] as const) : ([0] as const)) {
        const cam = new PerspectiveCamera(50, both ? 1.5 * TORN.top : 1.5, 0.12, 100);
        const [look, up] = [new Vector3(), new Vector3()];
        cam.fov = r.photographer(s, cam, look, up, nth);
        cam.up.copy(up);
        cam.lookAt(look.clone().add(cam.position));
        const seen = seenBy(cam, [...people.map((o, i) => [String(i), o] as const), ...r.carrier.group.children[1]!.children.slice(mates.length).map((o) => ['guest', o] as const), ['ship', r.carrier.group.children[0]!], ['ship', stands], ['boat', r.carrier.group.children[2]!]], 90); // prettier-ignore
        people.forEach((p, i) => {
          const head = new Vector3(0.2, 1.4, 0).applyMatrix4((p as Object3D).matrix).project(cam);
          // (Clear of the tear, too, which runs askew through the inner side of either half.)
          if (Math.abs(head.x) > 0.8 || Math.abs(head.y) > 0.85 || head.z > 1) return;
          const at =
            seen.at[
              Math.floor(((1 - head.y) / 2) * seen.h) * seen.w + Math.floor(((head.x + 1) / 2) * seen.w)
            ];
          if (at === String(i) && seen.part(String(i)) > 0.01) inIt[i]!++;
        });
        if (!nth) expect(seen.part('0')).toBeGreaterThan(0.03);
        if (!both) expect(seen.part('')).toBeGreaterThan(0.08);
      }
      // Everybody's own face, once.
      expect(inIt, `${mine}: ${mates.join()}`).toEqual(people.map(() => 1));
      expect(r.caption(s, true)).toMatch(/^\d+ m up · /);
      me.dispose();
      r.dispose();
    }
  });
});

describe('the ship with friends in her, for whoever watches', () => {
  it('swings with them, and they have their names over their own end', () => {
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
    r.frame(all, 1000, 2, eye, null);
    const low = [r.spot(2)!.y, r.spot(3)!.y];
    r.frame(all, photoOf(1) * 1000, 0.1, eye, null);
    const high = [r.spot(2)!.y - low[0]!, r.spot(3)!.y - low[1]!];
    // (One of them went a long way up, and it wasn't both.)
    expect(Math.max(...high)).toBeGreaterThan(4);
    expect(Math.min(...high)).toBeLessThan(2);
    expect(by.size).toBe(1);
    r.frame([], 0, 0.1, eye, null);
    expect(by.size).toBe(0);
    r.dispose();
  });
});
