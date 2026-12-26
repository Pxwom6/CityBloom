import { Box3, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { FAIR_LONG, FAIR_NOTES, notesIn } from '../../src/audio/fairTune';
import { dressed } from '../../src/client/parkModels';
import type { ClientWorld } from '../../src/client/world';
import { PLAIN } from '../../src/look/look';
import type { Person } from '../../src/look/person';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import recipe from '../../src/models/recipes/park/wheel';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { seated } from '../../src/seat/sit';
import { Riders, type Seen } from '../../src/seat/riders';
import { FAR_OUT, Pendulum } from '../../src/seat/rides/pendulum';
import { outwardOf, Way, WHEEL, WHEEL_PHOTO, WHEEL_TOP } from '../../src/seat/rides/way';
import { WheelCarrier, WheelRide } from '../../src/seat/rides/wheel';
import { BACK, GONE, WAITS } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { HATS, SUITS } from '../../src/look/wardrobe';
import { eyeOn, HELD, seenBy, standing } from './seen';

/** The sunflower wheel, sat in (src/seat/rides): docs/plans/theme-park.md, "The other rides, sat in". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'wheel',
  design: 1,
});
const model = dressed(made);
const thing = { id: 7, kind: 'wheel', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;

/** The park's side of it: who draws the wheel, and how far round it stood before. */
function drawn(stood = 0) {
  const by = new Set<object>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => [stood],
    carry: (_: number, who: object, a: readonly number[] | null) => void (a ? by.add(who) : by.delete(who)),
  } as unknown as ParkPicture;
  return { picture, by };
}
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});
const HUB = new Vector3(0, 8.55, 0);

describe('once round', () => {
  it('goes from standing to standing, never with a jerk, twice round and a while at the very top', () => {
    const dt = 1 / 60;
    let [was, pace] = [0, 0];
    let top = 0;
    for (let t = 0; t <= WHEEL.seconds + 1; t += dt) {
      const at = WHEEL.at(t);
      const now = (at - was) / dt;
      expect(now).toBeGreaterThanOrEqual(-1e-9);
      // (As fast at the rim as somebody strolls.)
      expect(now * Math.PI * 2 * 6).toBeLessThan(1.4);
      expect(Math.abs(now - pace)).toBeLessThan(0.001);
      if (now < 1e-6 && Math.abs(at - 1.5) < 1e-6) top += dt;
      [was, pace] = [at, now];
    }
    expect(was).toBeCloseTo(2, 9);
    expect(top).toBeGreaterThan(6.5);
    expect(WHEEL.at(WHEEL.starts(WHEEL_TOP) + 2)).toBeCloseTo(1.5, 9);
    expect(WHEEL.seconds).toBeLessThan(75);
  });

  it('has whoever is alone look out of the wheel, up the one side and down the other, and at the camera for the photo', () => {
    const dt = 1 / 60;
    for (let row = 0; row < 5; row++) {
      let was = 0;
      for (let t = 0; t <= WHEEL.seconds; t += dt) {
        const a = outwardOf(t, row);
        // No quicker than a head turns by itself.
        expect((a - was) / dt).toBeLessThan(0.95);
        expect(a).toBeGreaterThanOrEqual(was - 1e-9);
        was = a;
        // Well up either side of it, they look the way their pot is from the middle.
        const at = WHEEL.at(t) - row / 8;
        const out = Math.sin(at * Math.PI * 2);
        // (The pots behind the first are round the top again just before all of them come in.)
        if (at > 0 && Math.abs(out) > 0.55 && t < WHEEL.seconds - (row ? 12 : 7))
          expect(Math.cos(a) * out, `${row} ${t}`).toBeGreaterThan(0.5);
      }
      expect(Math.cos(was)).toBeCloseTo(1, 6);
    }
    expect(Math.sin(outwardOf(WHEEL_PHOTO))).toBeCloseTo(1, 6);
  });

  it('and a way too short to come to its pace is gone more slowly', () => {
    const w = new Way([{ to: 0.1, pace: 1, ease: 3 }]);
    expect(w.at(w.seconds)).toBeCloseTo(0.1, 9);
    expect(w.at(w.seconds / 2)).toBeCloseTo(0.05, 9);
  });
});

describe('the organ at its foot', () => {
  it('plays every note once, in time, whatever the pictures do; and none at a leap', () => {
    for (const dt of [1 / 60, 1 / 13]) {
      const heard: { at: number; f: number }[] = [];
      let t = 0;
      for (; t < FAIR_LONG * 2.4; t += dt)
        for (const { note, late } of notesIn(t || -1e-3, t + dt))
          heard.push({ at: t + dt - late, f: note.f });
      const due = [0, 1, 2].flatMap((k) => FAIR_NOTES.filter((n) => n.at + k * FAIR_LONG <= t));
      expect(heard).toHaveLength(due.length);
      for (const h of heard) expect(FAIR_NOTES.some((n) => n.f === h.f && Math.abs((h.at % FAIR_LONG) - n.at) < 1e-6 || Math.abs((h.at % FAIR_LONG) - FAIR_LONG) < 1e-6)).toBe(true); // prettier-ignore
    }
    expect(notesIn(3, 9)).toEqual([]);
    expect(notesIn(9, 3)).toEqual([]);
  });

  it('is a waltz: three beats to every bar, and it ends on the note it is in', () => {
    const bar = FAIR_LONG / 16;
    const tune = FAIR_NOTES.filter((n) => n.of === 'tune');
    expect(tune.reduce((s, n) => s + n.long, 0)).toBeCloseTo(FAIR_LONG, 6);
    for (let i = 0; i < 16; i++) expect(FAIR_NOTES.some((n) => n.of === 'bass' && Math.abs(n.at - i * bar) < 1e-9)).toBe(true); // prettier-ignore
    const bass = FAIR_NOTES.filter((n) => n.of === 'bass');
    const octaves = Math.log2(tune.at(-1)!.f / bass.at(-1)!.f);
    expect(octaves).toBeCloseTo(Math.round(octaves), 9);
  });
});

describe('a pot on its bar', () => {
  /** Swings for so long, `lean` saying who leans which way; the furthest it was out at the end (radians). */
  const swing = (s: number, fps: number, lean: (p: Pendulum, t: number) => number, p = new Pendulum()) => {
    let far = 0;
    for (let t = 0; t < s; t += 1 / fps) {
      p.step(1 / fps, lean(p, t));
      if (t > s - 3) far = Math.max(far, Math.abs(p.out));
    }
    return far;
  };
  /** Somebody who leans in time: always the way it is going. */
  const inTime = (n: number) => (p: Pendulum) => (p.goes > 0 ? -n : n);

  it('swings when somebody leans in time, further with two, and nobody ever turns it over', () => {
    const [one, two] = [swing(20, 60, inTime(1)), swing(20, 60, inTime(2))];
    expect(one).toBeGreaterThan(0.24);
    expect(two).toBeGreaterThan(one);
    expect(two).toBeLessThan(FAR_OUT * 1.15);
    // However it is done, by a whole pot of them.
    for (const w of [1.7, 2.4, 2.55, 3.1]) {
      const far = swing(60, 30, (_, t) => (Math.sin(w * t) > 0 ? 2 : -2));
      expect(far).toBeLessThan(FAR_OUT * 1.15);
    }
  });

  it('hangs still again by itself, and at once with a hand on it', () => {
    const p = new Pendulum();
    swing(20, 60, inTime(1), p);
    const far = Math.abs(p.out) + Math.abs(p.goes);
    expect(far).toBeGreaterThan(0.2);
    for (let t = 0; t < 2.5; t += 1 / 60) p.step(1 / 60, 0, 0, 0, true);
    expect(Math.abs(p.out)).toBeLessThan(0.02);
    expect(swing(40, 60, () => 0, p)).toBeLessThan(0.01);
  });

  it('swings as far on a slow phone as on a quick one', () => {
    expect(swing(12, 12, (_, t) => (Math.sin(2.5 * t) > 0 ? 1 : 0))).toBeCloseTo(
      swing(12, 120, (_, t) => (Math.sin(2.5 * t) > 0 ? 1 : 0)),
      1,
    );
  });
});

describe('the sunflower wheel with people in it', () => {
  const pots = (w: WheelCarrier) => [0, 2, 4, 6, 8].map((s) => w.of(s)).filter((p) => p !== null);

  it('has the first pot at the bottom when they get on and off, and at the very top for the photo', () => {
    for (const stood of [0, 1.234, 5.9]) {
      const { picture, by } = drawn(stood);
      const w = new WheelCarrier(thing, picture);
      const all = [sitter(2, 1)];
      w.show({ all, t: 0, dt: 0, time: 1, mine: 0 });
      // It comes round to them from where it stood, forwards, in less than a pot's way.
      const from = w.round;
      expect(Math.cos(from - stood)).toBeCloseTo(1, 6);
      let was = from;
      for (let i = 0; i < 120; i++) {
        w.show({ all, t: 0, dt: 1 / 60, time: 1, mine: 0 });
        expect(w.round).toBeGreaterThanOrEqual(was - 1e-9);
        was = w.round;
      }
      expect(w.round - from).toBeLessThan(Math.PI / 4 + 0.01);
      const bar = w.of(0)!.bar;
      expect(bar.x).toBeCloseTo(HUB.x, 3);
      expect(bar.y).toBeCloseTo(HUB.y - 6, 3);
      expect(by.size).toBe(1);
      for (let t = 0; t < WHEEL.starts(WHEEL_TOP) + 2; t += 0.1)
        w.show({ all, t, dt: 0.1, time: 1, mine: 0, out: true });
      expect(bar.y).toBeCloseTo(HUB.y + 6, 3);
      w.dispose();
      expect(by.size).toBe(0);
    }
  });

  it('puts each pot where the wheel has one, in its place, and never through the wheel or the ground', () => {
    const w = new WheelCarrier(thing, drawn().picture);
    const all = Array.from({ length: 9 }, (_, i) => sitter(i + 2, i + 1, i % 3 === 0));
    const box = new Box3();
    const v = new Vector3();
    const turns = model.turns!.map((t, i) => ({ t, i })).filter((q) => q.t.level);
    const wheel = w.group.children[0]!;
    for (let t = 0; t < WHEEL.seconds; t += 0.5) {
      for (let k = 0; k < 10; k++) {
        w.leans = Math.sin(t * 5) > 0 ? 1 : 0;
        w.show({ all, t: t + k * 0.05, dt: 0.05, time: t, mine: 0, out: true });
      }
      const all5 = pots(w);
      expect(all5).toHaveLength(5);
      expect(wheel.children.filter((c) => !c.visible)).toHaveLength(5);
      for (const p of all5) {
        // One of the wheel's own hangs from that very bar.
        const near = turns.map(({ t: q, i }) => v.set(...q.at).applyMatrix4(machine(w).carries[i]!).distanceTo(p.bar)); // prettier-ignore
        expect(Math.min(...near)).toBeLessThan(0.02);
        p.toy.group.updateMatrixWorld(true);
        // (From corner to corner: a box round a box that leans is larger than what is in it.)
        box.makeEmpty();
        p.toy.group.traverse((o) => {
          if (!(o instanceof Mesh)) return;
          const at = (o as Mesh).geometry.getAttribute('position');
          for (let i = 0; i < at.count; i += 7)
            box.expandByPoint(v.fromBufferAttribute(at, i).applyMatrix4(p.at));
        });
        // The step they get on from is 45 cm up; the rims are 1.16 m off the middle.
        expect(box.min.y, `${t}`).toBeGreaterThan(0.41);
        const inside = new Box3().copy(box);
        expect(Math.max(-inside.min.z, inside.max.z)).toBeLessThan(1.31);
      }
    }
    w.dispose();
  });

  it('and both of them look at the camera for the photo, from whichever side of the wheel it is taken', () => {
    for (const z of [100, -100]) {
      const r = new WheelRide(thing, drawn().picture, { x: 0, z });
      const all = [sitter(3, 1), sitter(4, 2)];
      const me = seated(PLAIN, '#d8433b');
      const s = { seat: 0, mates: all, up: 0, handsUp: false, clock: 3, speed: 0, calm: false, soft: false };
      r.place({ all, t: WHEEL_PHOTO, dt: 0.1, time: 3, mine: 0, eyes: true, out: true });
      r.pose(me, s, false);
      r.carrier.show({ all, t: WHEEL_PHOTO, dt: 0, time: 3, mine: 0, out: true });
      const [cam, look, up] = [new PerspectiveCamera(), new Vector3(), new Vector3()];
      r.photographer(s, cam, look, up);
      // (The town is behind them.)
      expect(Math.sign(look.z)).toBe(Math.sign(z));
      const him = (r.carrier as unknown as { people: { known: Map<number, { p: Person }> } }).people.known.get(3)!.p; // prettier-ignore
      for (const p of [me, him]) {
        const { head } = (p as unknown as { bones: Record<string, Object3D> }).bones;
        const m = new Matrix4().multiplyMatrices(p.group.matrix, head!.matrixWorld);
        const from = new Vector3().setFromMatrixPosition(m);
        const way = new Vector3(1, 0, 0).transformDirection(m);
        expect(way.dot(cam.position.clone().sub(from).normalize())).toBeGreaterThan(0.75);
      }
      r.dispose();
    }
  });

  /** Once round with these on it; `each` gets what this player sees every so often, once they are off the ground. */
  function round(
    all: Sitter[],
    seat: number,
    aspect: number,
    calm: boolean,
    each: (seen: ReturnType<typeof seenBy>, t: number) => void,
    every = 4,
  ) {
    const r = new WheelRide(thing, drawn().picture, { x: 0, z: 100 });
    const s = { seat, mates: all, up: 0, handsUp: false, clock: 1, speed: 0, calm, soft: false };
    const dt = 0.1;
    let next = 4;
    for (let t = 0; t < WHEEL.seconds - 4; t += dt) {
      r.place({ all, t, dt, time: t + 1, mine: seat, eyes: true, out: true });
      const cam = eyeOn(r, s, dt, aspect);
      if (t < next) continue;
      next += every;
      const [wheel, people, ...pots] = r.carrier.group.children;
      each(seenBy(cam, [['wheel', wheel!], ['wheel', stands], ['friend', people!], ...pots.map((p) => ['pot', p] as const)], aspect > 1 ? 80 : 40), t); // prettier-ignore
    }
    r.dispose();
  }
  const stands = standing(model);
  /** The middle of the picture, over the buttons. */
  const MIDDLE = [[0.25, 0.75], [0.15, 0.7]] as const; // prettier-ignore

  it('never has a wall of petals before anybody’s eyes, alone or two together, whichever way they sit', () => {
    for (const [held, aspect] of Object.entries(HELD))
      for (const calm of [false, true])
        for (const [seat, all] of [
          [0, []],
          [0, [sitter(2, 1)]],
          [1, [sitter(2, 0)]],
        ] as const) {
          // prettier-ignore
          const walls: number[] = [];
          round([...all], seat, aspect, calm, (seen, t) => {
            const say = `${held}, seat ${seat} of ${all.length + 1}, calm ${calm}, at ${t.toFixed(0)} s`;
            // (Close by the wheel's feet there are those; and it is never most of what there is.)
            walls.push(seen.part('wheel', ...MIDDLE));
            expect(walls.at(-1), say).toBeLessThan(0.45);
            expect(seen.part(''), say).toBeGreaterThan(all.length && aspect < 1 ? 0.17 : 0.33);
          });
          // (Along the wheel it was a quarter of it all the way round, and more than half of it for a third of that.)
          expect(walls.reduce((a, b) => a + b, 0) / walls.length).toBeLessThan(0.22);
        }
  });

  it('and a friend opposite is never more than a third of the picture, whatever they have on', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    const wide = ['top', 'straw', 'horns', 'wizard'].map((n) => ({ ...PLAIN, hat: hat(n) }));
    const suits = SUITS.map((_, suit) => ({ ...PLAIN, hat: hat('straw'), suit }));
    for (const look of [...wide, ...suits])
      for (const [held, aspect] of Object.entries(HELD))
        for (const hands of [false, true])
          round([{ ...sitter(2, 1, hands), look }], 0, aspect, false, (seen, t) => {
            const say = `${JSON.stringify(look)}, ${held}, arms ${hands}, at ${t.toFixed(0)} s`;
            expect(seen.part('friend'), say).toBeLessThan(0.3);
            // (But there they are.)
            expect(seen.part('friend'), say).toBeGreaterThan(0.08);
          }, 25); // prettier-ignore
  });

  it('everybody sits inside their pot, two and two and face to face', () => {
    const w = new WheelCarrier(thing, drawn().picture);
    const all = Array.from({ length: 10 }, (_, i) => sitter(i + 2, i));
    w.show({ all, t: 20, dt: 0.1, time: 1, out: true });
    const at = (o: Object3D) => new Vector3().setFromMatrixPosition(o.matrix);
    const people = w.group.children[1]!.children;
    expect(people).toHaveLength(10);
    for (let s = 0; s < 10; s += 2) {
      const [a, b] = [people[s]!, people[s + 1]!];
      const { bar } = w.of(s)!;
      for (const o of [a, b]) expect(Math.hypot(at(o).x - bar.x, at(o).z - bar.z)).toBeLessThan(0.62);
      expect(at(a).distanceTo(at(b))).toBeGreaterThan(1.1);
      const way = (o: Object3D) => new Vector3(1, 0, 0).transformDirection(o.matrix);
      // (Whoever sits opposite is ahead of them.)
      expect(way(a).dot(at(b).sub(at(a)).normalize())).toBeGreaterThan(0.85);
      expect(way(b).dot(way(a))).toBeCloseTo(-1, 5);
    }
    w.dispose();
  });
});
/** (The carrier keeps its machine to itself.) */
const machine = (w: WheelCarrier) =>
  (w as unknown as { machine: { carries: { elements: number[] }[] } }).machine as unknown as {
    carries: import('three').Matrix4[];
  };

describe('the wheel with friends on it, for whoever watches', () => {
  const world = {
    park: {
      things: new Map<number, unknown>([
        [1, { id: 1, kind: 'gate', u: 0, v: 0, turn: 0, y: 0, at: { x: 0, z: 0, angle: 0 } }],
        [7, thing],
      ]),
    },
  } as unknown as ClientWorld;
  const seen = (id: number, seat: number, state: number, at: number): Seen => ({
    ...{ id, seat, state, at, hands: false, coaster: 7, look: PLAIN, shirt: '#d8433b' },
  });
  const eye = { x: 0, z: 30 };
  type Spot = NonNullable<ReturnType<Riders['spot']>>;

  it('is one wheel, however many moments they got on at; and it is the park’s again once they are off', () => {
    const { picture, by } = drawn();
    const r = new Riders(world, () => picture);
    r.frame([seen(2, 0, GONE, 0), seen(3, 1, GONE, 9000), seen(4, 2, WAITS, 99_000)], 15_000, 0.1, eye, null);
    expect(r.group.children).toHaveLength(1);
    expect([...r.busy]).toEqual([7]);
    expect(by.size).toBe(1);
    // It is as far round as the first of them is, and those in one pot have their names in one place.
    const names = () => [2, 3, 4].map((id) => r.spot(id)!);
    const [a, b, c] = names() as [Spot, Spot, Spot];
    expect([a.nth, b.nth, c.nth]).toEqual([0, 1, 0]);
    expect(a.y).toBeCloseTo(b.y, 6);
    expect(Math.abs(a.y - c.y)).toBeGreaterThan(0.5);
    // (From far off, all of them over the one pot.)
    r.frame([seen(2, 0, GONE, 0), seen(3, 1, GONE, 9000), seen(4, 2, WAITS, 99_000)], 15_100, 0.1, { x: 0, z: -90 }, null); // prettier-ignore
    expect(names().map((o) => o.nth)).toEqual([0, 1, 2]);
    expect(names()[2]!.y).toBeCloseTo(names()[0]!.y, 6);
    // The player gets on: it is theirs to draw.
    r.frame([seen(2, 0, GONE, 0)], 15_100, 0.1, eye, { coaster: 7, with: new Set([2]) });
    expect(r.group.children).toHaveLength(0);
    expect(by.size).toBe(0);
    r.frame([seen(2, 0, BACK, 0)], 80_000, 0.1, eye, null);
    expect(by.size).toBe(1);
    r.frame([], 80_100, 0.1, eye, null);
    expect(by.size).toBe(0);
    r.dispose();
  });
});
