import { Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import type { ClientWorld } from '../../src/client/world';
import { PLAIN } from '../../src/look/look';
import { Person } from '../../src/look/person';
import { HATS, SUITS } from '../../src/look/wardrobe';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { BENCH, gondolaShape } from '../../src/models/park/gondola';
import recipe from '../../src/models/recipes/park/tower';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { Hands } from '../../src/seat/hands';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import { Riders, type Seen as SeenRider } from '../../src/seat/riders';
import {
  DROP,
  DROP_DIP,
  DROP_PHOTO,
  DROP_TOP,
  FALL,
  glanceAt,
  lookRound,
  paceAt,
  RING,
  ringAt,
  weightAt,
} from '../../src/seat/rides/drop';
import { alongOf, benchOf, besideOf, TowerCarrier, TowerRide } from '../../src/seat/rides/tower';
import { seated } from '../../src/seat/sit';
import { GONE, TIMES } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { EYES, eyeOn, HELD, seenBy, standing } from './seen';

/** The drop tower, sat in (src/seat/rides): docs/plans/theme-park.md, "The other rides, sat in". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'tower',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'tower', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const bob = model.turns!.findIndex((q) => !!q.swing);

/** The park's side of it: who draws the tower, and where its ring was before (the angle of what that hangs on). */
function drawn(stood = 0) {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => model.turns!.map((_, i) => (i === bob ? stood : 0.4)),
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

describe('once up and down', () => {
  it('is slowly up, a held breath, a fall, and a bounce that gets less and less; and it ends where it began', () => {
    const dt = 1 / 120;
    let was = ringAt(0);
    let [least, most, fastest] = [Infinity, 0, 0];
    for (let t = 0; t <= DROP.seconds + 1; t += dt) {
      const y = ringAt(t);
      const v = (y - was) / dt;
      if (t < DROP_TOP) {
        expect(v).toBeGreaterThanOrEqual(-1e-6);
        expect(v).toBeLessThan(1.3);
      }
      // (Never quicker down than anything falls, and never a leap.)
      fastest = Math.max(fastest, -v);
      [least, most] = [Math.min(least, y), Math.max(most, y)];
      was = y;
    }
    expect(ringAt(0)).toBe(RING.low);
    expect(was).toBeCloseTo(RING.low, 6);
    expect(most).toBeCloseTo(RING.high, 6);
    // The foot of the tower is under it: it is never lower than where they got on.
    expect(least).toBeGreaterThan(RING.low - 1e-6);
    expect(fastest).toBeGreaterThan(16);
    expect(fastest).toBeLessThan(Math.sqrt(2 * 9.81 * FALL) + 0.2);
    expect(FALL).toBeGreaterThan(14);
    // A breath of a few seconds up there, and nothing moves but for the clunk that isn't it yet.
    expect(DROP_DIP - DROP_TOP).toBeGreaterThan(3);
    expect(DROP.falls - DROP_DIP).toBeGreaterThan(1);
    expect(ringAt(DROP.falls)).toBeGreaterThan(RING.high - 0.4);
    // Up again by a few metres, then less.
    const peak = (a: number, b: number) => {
      let y = 0;
      for (let t = a; t < b; t += 0.02) y = Math.max(y, ringAt(t));
      return y - ringAt(a);
    };
    const [a, b, c] = DROP.caught as [number, number, number];
    expect(peak(a, b)).toBeGreaterThan(3.5);
    expect(peak(b, c)).toBeGreaterThan(0.8);
    expect(peak(b, c)).toBeLessThan(peak(a, b) / 2);
    expect(DROP.seconds).toBeLessThan(40);
  });

  it('weighs them nothing in the fall, never throws them about, and has no corner in it anywhere', () => {
    expect(weightAt(DROP.falls + 0.9)).toBeCloseTo(0, 3);
    for (let t = 0.1; t < DROP.seconds; t += 0.01) {
      expect(weightAt(t)).toBeGreaterThan(-0.1);
      expect(weightAt(t)).toBeLessThan(6);
      // (Its speed is the same just before and just after.)
      expect(Math.abs(paceAt(t + 0.005, 0.001) - paceAt(t - 0.005, 0.001))).toBeLessThan(0.8);
    }
  });

  it('goes once round on the way up, and is still when it falls', () => {
    expect(lookRound(0)).toBe(0);
    expect(lookRound(DROP_TOP - 0.3)).toBe(1);
    for (let t = 0; t < DROP_TOP; t += 0.1)
      expect((lookRound(t + 0.1) - lookRound(t)) * 3600).toBeLessThan(27); // degrees a second
    // They look at each other up there, and ahead again before it so much as clunks.
    expect(glanceAt(DROP_TOP + 1.9)).toBeCloseTo(1, 3);
    expect(glanceAt(DROP_DIP - 0.3)).toBe(0);
    expect(DROP_PHOTO).toBeGreaterThan(DROP.falls);
    expect(DROP_PHOTO).toBeLessThan(DROP.caught[0]!);
  });

  it('is as high as the tower in the park goes, and takes nobody on any more once it falls', () => {
    const q = model.turns![bob]!;
    const rise = q.swing! * q.at[0];
    expect(q.at[1] - rise).toBeCloseTo(RING.low, 0);
    expect(q.at[1] + rise).toBeCloseTo(RING.high, 0);
    expect(roundOf(thing)).toBe(DROP.seconds);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the drop tower');
    expect(DROP.seconds - TIMES.last / 1000).toBeLessThan(DROP_DIP);
  });
});

describe('the bench', () => {
  it('has friends side by side, the first two in the middle', () => {
    expect([0, 1, 2, 3].map(alongOf)).toEqual([-0.33, 0.33, -0.99, 0.99]);
    expect([0, 3, 4, 9].map(benchOf)).toEqual([0, 0, 1, 2]);
    expect(besideOf(0, [0, 1])).toBeCloseTo(0.66);
    expect(besideOf(0, [0, 2])).toBeCloseTo(-0.66);
    expect(besideOf(1, [1, 0, 3])).toBeCloseTo(0.66);
    expect(besideOf(3, [0, 3])).toBeCloseTo(-1.32);
    expect(besideOf(3, [3, 4, 5])).toBe(0);
  });

  it('comes to them from wherever it was, and is the park’s again, at the height they left it', () => {
    for (const stood of [0, 0.02, -0.02]) {
      const { picture, by } = drawn(stood);
      const c = new TowerCarrier(thing, picture, { x: 50, z: 0 });
      c.show({ all: [], t: 0, dt: 0, time: 1, mine: 0 });
      const q = model.turns![bob]!;
      expect(c.y).toBeCloseTo(q.at[1] - 400 * Math.sin(stood), 3);
      let was = c.y;
      for (let i = 0; i < 120; i++) {
        c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0 });
        expect(Math.abs(c.y - was)).toBeLessThan(0.4);
        was = c.y;
      }
      expect(c.y).toBeCloseTo(RING.low, 6);
      // What it says of itself is where it is: the city's own goes on from there.
      c.show({ all: [], t: DROP_TOP + 1, dt: 0.1, time: 1, mine: 0, out: true });
      expect(q.at[1] - 400 * Math.sin(by.get(c)![bob]!)).toBeCloseTo(RING.high, 6);
      c.dispose();
      expect(by.size).toBe(0);
    }
  });

  it('is clear of the mast and of the tower’s foot, all the way round', () => {
    const c = new TowerCarrier(thing, drawn().picture, { x: 30, z: 40 });
    const all = Array.from({ length: 9 }, (_, i) => sitter(i + 2, i + 1, i % 2 === 0));
    const v = new Vector3();
    for (let t = 0; t < DROP.seconds; t += 0.7) {
      c.show({ all, t, dt: 0.7, time: t, mine: 0, out: true });
      c.group.updateMatrixWorld(true);
      let [least, lowest] = [Infinity, Infinity];
      c.group.children.slice(2).forEach((o) =>
        o.traverse((q) => {
          if (!(q instanceof Mesh)) return;
          const at = (q as Mesh).geometry.getAttribute('position');
          for (let i = 0; i < at.count; i++) {
            v.fromBufferAttribute(at, i).applyMatrix4(q.matrixWorld);
            // (The mast has eight sides, 95 cm to its corners.)
            if (v.y < c.y + 1.2) least = Math.min(least, Math.hypot(v.x, v.z));
            lowest = Math.min(lowest, v.y);
          }
        }),
      );
      expect(least).toBeGreaterThan(1);
      expect(lowest).toBeGreaterThan(1.7);
      // Everybody sits on their bench and looks away from the mast.
      const people = c.group.children[1]!.children;
      expect(people).toHaveLength(9);
      people.forEach((o, i) => {
        const at = new Vector3().setFromMatrixPosition(o.matrix);
        const way = new Vector3(1, 0, 0).transformDirection(o.matrix);
        expect(Math.hypot(at.x, at.z)).toBeCloseTo(Math.hypot(BENCH.out, alongOf(i + 1)), 5);
        expect(way.x * at.x + way.z * at.z).toBeCloseTo(BENCH.out, 5);
      });
    }
    c.dispose();
  });

  it('makes room for players a bench at a time', () => {
    const many = [1, 2, 3, 4].map((n) => gondolaShape(n).at.length);
    for (let i = 1; i < 4; i++) expect(many[i]).toBeLessThan(many[i - 1]!);
  });
});

describe('what there is to see from it', () => {
  const stands = standing(model);
  function round(
    all: Sitter[],
    seat: number,
    aspect: number,
    calm: boolean,
    each: (seen: ReturnType<typeof seenBy>, t: number, r: TowerRide) => void,
    at: readonly number[],
  ) {
    const r = new TowerRide(thing, drawn().picture, { x: 60, z: 80 });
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
      const [machine, people, handle, ring] = r.carrier.group.children;
      each(seenBy(cam, [['tower', machine!], ['tower', stands], ['ring', ring!], ['handle', handle!], ['friend', people!], ['legs', legs.group]], aspect > 1 ? 80 : 40), t, r); // prettier-ignore
    }
    r.dispose();
  }
  const MOMENTS = [1, 8, 16, DROP_TOP + 0.6, DROP_DIP - 0.1, DROP.falls + 0.5, DROP.caught[0]! - 0.05, DROP.caught[0]! + 0.7, DROP.caught[1]! + 0.3, 33]; // prettier-ignore

  it('is the town, all of it: nothing of the tower is ever in the way', () => {
    for (const [held, aspect] of Object.entries(HELD))
      for (const calm of [false, true])
        for (const all of [[], [sitter(2, 1, true)], [sitter(2, 1), sitter(3, 2)]])
          round(all, 0, aspect, calm, (seen, t) => {
            const say = `${held}, ${all.length} friends, calm ${calm}, at ${t.toFixed(1)} s`;
            // (Its foot, straight below, where the air has caught them.)
            expect(seen.part('tower', [0, 1], [0, 0.6]), say).toBeLessThan(0.01);
            expect(seen.part('tower'), say).toBeLessThan(0.2);
            expect(seen.part(''), say).toBeGreaterThan(all.length > 1 ? 0.5 : 0.6);
            // (What they hold on to is there at the foot of it.)
            expect(seen.part('handle'), say).toBeGreaterThan(0.001);
          }, MOMENTS); // prettier-ignore
  });

  it('and their own feet, up in the air as it falls', () => {
    for (const aspect of Object.values(HELD)) {
      const legs: number[] = [];
      round([], 0, aspect, false, (seen) => legs.push(seen.part('legs')), [10, DROP.falls + 0.9]);
      expect(legs[1]).toBeGreaterThan(0.015);
      expect(legs[1]).toBeGreaterThan(legs[0]!);
    }
  });

  it('a friend is at the edge of it, in sight; and up there they look at each other', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    const looks = [
      ...['top', 'straw', 'horns', 'wizard'].map((n) => ({ ...PLAIN, hat: hat(n) })),
      ...SUITS.map((_, suit) => ({ ...PLAIN, hat: hat('straw'), suit })),
    ];
    for (const look of looks)
      for (const [held, aspect] of Object.entries(HELD))
        for (const seat of [0, 1])
          round([{ ...sitter(2, 1 - seat, true), look }], seat, aspect, false, (seen, t) => {
            const say = `${JSON.stringify(look)}, ${held}, seat ${seat}, at ${t.toFixed(1)} s`;
            const part = seen.part('friend');
            if (t > DROP_TOP + 1 && t < DROP_DIP) {
              // Their face is in the picture, and never a third of it, whatever they have on.
              expect(part, say).toBeGreaterThan(0.1);
              expect(part, say).toBeLessThan(1 / 3);
              return;
            }
            if (aspect < 1 && t < DROP_TOP) {
              // (There is no room beside them in a narrow picture: they look a little that way, and the friend leans in.)
              expect(part, say).toBeGreaterThan(0.07);
              expect(part, say).toBeLessThan(0.2);
              expect(seen.part('friend', [0.25, 0.75], [0, 0.7]), say).toBeLessThan(0.1);
              return;
            }
            expect(part, say).toBeLessThan(0.22);
            // (Whose feet fly up beside the player's own.)
            expect(seen.part('friend', [0.25, 0.75], [0, 0.7]), say).toBeLessThan(0.01);
            if (aspect > 1) expect(part, say).toBeGreaterThan(0.005);
          }, [4, 8, 14, DROP_TOP + 1.9, DROP.falls + 0.8]); // prettier-ignore
  });

  it('held upright, their own arms in the air stand neither before a friend nor in the middle of it', () => {
    for (const seat of [0, 1]) {
      const r = new TowerRide(thing, drawn().picture, { x: 60, z: 80 });
      const hands = new Hands('#d8433b', '#e2b08a');
      const all = [sitter(2, 1 - seat, true)];
      const s = { ...sat(seat, all), up: 1, handsUp: true };
      for (let t = 0; t < DROP_DIP; t += 1 / 20) {
        s.clock = t + 1;
        r.place({ all, t, dt: 1 / 20, time: t + 1, mine: seat, eyes: true, out: true });
        const cam = eyeOn(r, s, 1 / 20, HELD.upright);
        if (t < 3.5 || t % 2 > 0.05) continue;
        r.eyes(s, EYES, 0, HELD.upright);
        const { side, up, look, at } = EYES;
        const from = new Matrix4().makeBasis(side, up, look.clone().negate()).setPosition(at);
        hands.pose(1, 0, HELD.upright * 0.8, from, 0, r.beside(s, HELD.upright));
        const seen = seenBy(
          cam,
          [
            ['arms', hands.group],
            ['friend', r.carrier.group.children[1]!],
          ],
          50,
        );
        const say = `seat ${seat}, at ${t.toFixed(1)} s`;
        expect(seen.part('arms', [0.3, 0.7]), say).toBeLessThan(0.04);
        expect(seen.part('friend'), say).toBeGreaterThan(0.07);
      }
      hands.dispose();
      r.dispose();
    }
  });

  it('the photo has everybody on the bench in it, from under their feet, and the sky', () => {
    for (const mates of [[], [1], [1, 2, 3], [2, 4]]) {
      const r = new TowerRide(thing, drawn().picture, { x: -20, z: 80 });
      const all = mates.map((q, i) => sitter(i + 2, q, true));
      const s = { ...sat(0, all), speed: 7.8 };
      const me = seated(PLAIN, '#3a7bd8');
      for (let t = DROP_PHOTO - 0.5; t < DROP_PHOTO; t += 0.05)
        r.place({ all, t, dt: 0.05, time: t, mine: 0, eyes: true, out: true });
      r.pose(me, s, true);
      r.carrier.show({ all, t: DROP_PHOTO, dt: 0, time: 3, mine: 0, out: true });
      const cam = new PerspectiveCamera(50, 1.35, 0.12, 100);
      const [look, up] = [new Vector3(), new Vector3()];
      cam.fov = r.photographer(s, cam, look, up);
      cam.up.copy(up);
      cam.lookAt(look.clone().add(cam.position));
      expect(look.y).toBeGreaterThan(0.1);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const people = [me.group, ...r.carrier.group.children[1]!.children.filter((_, i) => mates[i]! < 4)];
      for (const p of people) {
        // (Where their face is.)
        const head = new Vector3(0.2, 1.5, 0).applyMatrix4((p as Object3D).matrix).project(cam);
        expect(Math.abs(head.x)).toBeLessThan(0.85);
        expect(Math.abs(head.y)).toBeLessThan(0.85);
      }
      const seen = seenBy(cam, [['me', me.group], ['friend', r.carrier.group.children[1]!], ['ring', r.carrier.group.children[3]!], ['tower', r.carrier.group.children[0]!], ['tower', stands]]); // prettier-ignore
      expect(seen.part('me')).toBeGreaterThan(0.02);
      expect(seen.part('')).toBeGreaterThan(0.2);
      expect(r.caption(s, true)).toContain('28 km/h');
      me.dispose();
      r.dispose();
    }
  });
});

describe('the tower with friends on it, for whoever watches', () => {
  it('goes up and down with them, and they have their names over it', () => {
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
    const low = r.spot(2)!.y;
    r.frame(all, (DROP_TOP + 1) * 1000, 0.1, eye, null);
    expect(r.spot(2)!.y - low).toBeGreaterThan(15);
    expect(r.spot(3)!.nth).toBe(1);
    expect(by.size).toBe(1);
    r.frame([], 0, 0.1, eye, null);
    expect(by.size).toBe(0);
    r.dispose();
  });
});
