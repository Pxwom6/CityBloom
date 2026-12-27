import { Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../../src/client/world';
import { PLANK, PLANKS, signpostShape } from '../../src/models/park/signpost';
import { fingersOf, lettersOn, ParkSign, pointOf, signAt } from '../../src/render/parkSign';
import { toWorld, whyNot, type ParkLayout, type ParkThing } from '../../src/sim/park/plan';
import { Solid } from '../../src/street/solid';

/** The signpost inside the gate (src/render/parkSign.ts): docs/plans/theme-park.md, "On foot". */

const FRAME = { x: 400, z: -120, angle: 0.6 };
const gate = { id: 1, kind: 'gate', u: 0, v: 2, turn: 0, y: 3, at: FRAME } as unknown as ParkThing;
const ride = (id: number, kind: string, u: number, v: number) =>
  ({ id, kind, u, v, turn: 0, y: 3, cost: 0, born: 0 }) as unknown as ParkThing;
const park = (...all: ParkThing[]) =>
  ({
    things: new Map([gate, ...all].map((t) => [t.id, t])),
    land: new Uint8Array(1024).fill(1),
    paths: new Uint8Array(128 * 128),
  }) as unknown as ParkLayout;
const worldOf = (p: ParkLayout | null, parkVersion = 1) =>
  ({ park: p, parkVersion }) as unknown as ClientWorld;

describe('the signpost inside the gate', () => {
  it('has a plank for every ride one can sit in, the nearest at the bottom, and none for a stall', () => {
    const p = park(
      ride(2, 'wheel', 40, 60),
      ride(3, 'popcorn', 12, 10),
      ride(4, 'teacups', -20, 20),
      ride(5, 'ship', 6, 120),
    );
    const all = fingersOf(p);
    expect(all.map((o) => o.name)).toEqual(['Teacups', 'Sunflower wheel', 'Swing ship']);
    const many = park(...Array.from({ length: 11 }, (_, i) => ride(i + 2, 'carousel', 0, 30 + i * 24)));
    const near = fingersOf(many);
    expect(near).toHaveLength(PLANKS);
    expect(near[0]!.id).toBe(2);
    // The lowest of them is over everybody's head.
    expect(PLANK.low - PLANK.high / 2).toBeGreaterThan(1.6);
  });

  it('points the way for whoever comes in at the gate', () => {
    // (They look from the turnstiles towards the sign, which is a little to the side of straight on.)
    const at = (u: number, v: number) => fingersOf(park(ride(2, 'wheel', u, v)))[0]!.way;
    const deg = (a: number) => (a * 180) / Math.PI;
    expect(Math.abs(deg(at(4.6 * 6, 3 + 8.2 * 6)))).toBeLessThan(1);
    // In the city's own metres somebody who looks along (dx, dz) has (−dz, dx) on their right.
    for (const [u, v] of [
      [-60, 30],
      [70, 20],
      [6, 130],
    ] as const) {
      const [a, b, c] = [toWorld(FRAME, 0, 3), signAt(FRAME), toWorld(FRAME, u, v)];
      const [lx, lz, tx, tz] = [b.x - a.x, b.z - a.z, c.x - b.x, c.z - b.z];
      const right = (tx * -lz + tz * lx) / (Math.hypot(lx, lz) * Math.hypot(tx, tz));
      expect(Math.sin(at(u, v))).toBeCloseTo(right, 5);
    }
    expect([-1.5, -0.2, 0.2, 1.5, 3.1].map(pointOf)).toEqual([-1, 0, 0, 1, 0]);
  });

  it('stands where nothing can ever be built', () => {
    expect(whyNot(park(), { kind: 'bench', u: 6, v: 10, turn: 0 })).not.toBeNull();
  });

  it('has its sharp end on the side it points to, and words that read from left to right on both sides', () => {
    const points = [1, -1, 0];
    const shape = signpostShape(points);
    points.forEach((point, i) => {
      const y = PLANK.low + i * PLANK.next;
      let [low, high] = [0, 0];
      for (let k = 0; k < shape.at.length; k += 3) {
        if (Math.abs(shape.at[k + 1]! - y) > 0.01) continue;
        low = Math.min(low, shape.at[k]!);
        high = Math.max(high, shape.at[k]!);
      }
      if (point > 0) expect(high).toBeCloseTo(PLANK.long / 2, 5);
      else if (point < 0) expect(low).toBeCloseTo(-PLANK.long / 2, 5);
    });
    const g = lettersOn(3);
    const [p, uv, n] = ['position', 'uv', 'normal'].map((k) => g.getAttribute(k));
    for (let f = 0; f < p!.count; f += 3) {
      const face = new Vector3().fromBufferAttribute(n!, f);
      // It looks away from the plank, and seen from there more to the right in the picture is more to the right on it.
      expect(Math.sign(face.z)).toBe(Math.sign(p!.getZ(f)));
      const right = new Vector3(0, 1, 0).cross(face);
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ] as const) {
        const d = (new Vector3().fromBufferAttribute(p!, f + b).dot(right) - new Vector3().fromBufferAttribute(p!, f + a).dot(right)) / PLANK.long; // prettier-ignore
        expect(uv!.getX(f + b) - uv!.getX(f + a)).toBeCloseTo(d, 5);
        expect(Math.sign(uv!.getY(f + b) - uv!.getY(f + a))).toBe(Math.sign(p!.getY(f + b) - p!.getY(f + a))); // prettier-ignore
      }
    }
  });

  it('is there for whoever is near, stops a body, and is made anew when the park changes', () => {
    const at = signAt(FRAME);
    const eye = new Vector3(at.x + 5, 5, at.z);
    const world = worldOf(park(ride(2, 'wheel', 40, 60)));
    const sign = new ParkSign(world);
    sign.update(eye);
    expect(sign.group.visible).toBe(true);
    const first = (sign.group.children[0]!.children[0] as Mesh).geometry;
    expect(sign.group.position.x).toBeCloseTo(at.x, 5);
    // Its front is towards the turnstiles.
    const front = new Vector3(0, 0, 1).applyEuler(sign.group.rotation);
    const [q, r] = [toWorld(FRAME, 0, 3), signAt(FRAME)];
    const d = Math.hypot(q.x - r.x, q.z - r.z);
    expect(front.x).toBeCloseTo((q.x - r.x) / d, 5);
    expect(front.z).toBeCloseTo((q.z - r.z) / d, 5);
    sign.update(eye);
    expect((sign.group.children[0]!.children[0] as Mesh).geometry).toBe(first);
    const solid = new Solid(
      sign.standing.map((v, i) => (i % 3 === 0 ? v - at.x : i % 3 === 2 ? v - at.z : v - 3)),
    );
    let hit = 0;
    solid.within(-1, -1, 1, 1, 0.5, 1.7, () => hit++);
    expect(hit).toBeGreaterThanOrEqual(4);
    sign.update(new Vector3(at.x + 400, 5, at.z));
    expect(sign.group.visible).toBe(false);
    // Another ride; then none that can be sat in; then no park at all.
    Object.assign(world, worldOf(park(ride(2, 'wheel', 40, 60), ride(3, 'ship', 0, 60)), 2));
    sign.update(eye);
    expect((sign.group.children[0]!.children[0] as Mesh).geometry).not.toBe(first);
    Object.assign(world, worldOf(park(ride(3, 'popcorn', 0, 60)), 3));
    sign.update(eye);
    expect(sign.group.visible).toBe(false);
    expect(sign.standing).toHaveLength(0);
    Object.assign(world, worldOf(null, 4));
    sign.update(eye);
    expect(sign.group.visible).toBe(false);
  });
});
