import { Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../../src/client/world';
import { ARM, ARMS, signpostShape } from '../../src/models/park/signpost';
import { fingersOf, lettersOn, ParkSign, signAt } from '../../src/render/parkSign';
import { squaresOf, whyNot, type ParkLayout, type ParkThing } from '../../src/sim/park/plan';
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
  it('has an arm for every ride one can sit in, the nearest at the bottom, and none for a stall', () => {
    const p = park(
      ride(2, 'wheel', 40, 60),
      ride(3, 'popcorn', 12, 10),
      ride(4, 'teacups', -20, 20),
      ride(5, 'ship', 6, 120),
    );
    const all = fingersOf(p);
    expect(all.map((o) => o.name)).toEqual(['Swing ship', 'Sunflower wheel', 'Teacups']);
    // The ship is straight on into the park, the teacups are on the left of whoever comes in.
    expect(all[0]!.way).toBeCloseTo(Math.PI / 2, 1);
    expect(Math.cos(all[2]!.way)).toBeLessThan(-0.7);
    const many = park(...Array.from({ length: 11 }, (_, i) => ride(i + 2, 'carousel', 0, 30 + i * 24)));
    const near = fingersOf(many);
    expect(near).toHaveLength(ARMS);
    expect(near.at(-1)!.id).toBe(2);
    // The lowest of them is over everybody's head.
    expect(ARM.top - (ARMS - 1) * ARM.next - ARM.high).toBeGreaterThan(0.8);
  });

  it('stands where nothing can ever be built', () => {
    const p = park();
    for (const [u, v] of [
      [6, 6],
      [6, 10],
    ] as const)
      expect(whyNot(p, { kind: 'bench', u, v, turn: 0 })).not.toBeNull();
    expect(squaresOf({ u0: 4, u1: 8, v0: 4, v1: 8 })).toHaveLength(1);
  });

  it('points its arms the way there, with words that read from left to right on either side', () => {
    const ways = [0, Math.PI / 2, 2.4];
    const shape = signpostShape(ways);
    expect(shape.at.length).toBeGreaterThan(0);
    // The tip of each is as far out as an arm is long, that way.
    ways.forEach((a, i) => {
      const y = ARM.top - i * ARM.next;
      let best = 0;
      for (let k = 0; k < shape.at.length; k += 3) {
        if (Math.abs(shape.at[k + 1]! - y) > ARM.high / 2 + 0.01) continue;
        best = Math.max(best, shape.at[k]! * Math.cos(a) + shape.at[k + 2]! * Math.sin(a));
      }
      expect(best).toBeCloseTo(ARM.long, 1);
    });
    const g = lettersOn(ways);
    const [p, uv, n] = ['position', 'uv', 'normal'].map((k) => g.getAttribute(k));
    for (let f = 0; f < p!.count; f += 3) {
      const at = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p!, f + k));
      const face = new Vector3().fromBufferAttribute(n!, f);
      // Seen from where it faces, more to the right in the picture is more to the right on the board.
      const right = new Vector3(0, 1, 0).cross(face);
      const [a, b] = at[0]!.dot(right) < at[1]!.dot(right) ? [0, 1] : [1, 0];
      expect(uv!.getX(f + b!)).toBeGreaterThanOrEqual(uv!.getX(f + a!));
      for (const [k, q] of at.entries()) expect(uv!.getY(f + k) > uv!.getY(f + ((k + 1) % 3))).toBe(q.y > at[(k + 1) % 3]!.y + 1e-6); // prettier-ignore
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
