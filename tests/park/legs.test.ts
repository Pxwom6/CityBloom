import { describe, expect, it } from 'vitest';
import { standsOver } from '../../src/client/parkModels';
import { TRI_FAR, TRI_NEAR } from '../../src/models/baked';
import { READY_COASTERS } from '../../src/data/park';
import { coasterParts } from '../../src/models/park/coaster';
import { boxOf, spin, type ParkThing } from '../../src/sim/park/plan';
import { readyRing } from '../../src/sim/park/ring';

/** Whatever stands under a coaster (it may, where that is high enough) has none of its legs through the roof. */

const thing = (kind: string, u: number, v: number, turn = 0, more = {}) =>
  ({ id: 1, kind, u, v, turn, y: 0, ...more }) as unknown as ParkThing;

describe('a coaster over something else', () => {
  it('knows what stands under it, whichever way round it was built', () => {
    for (const turn of [0, 1, 2, 3]) {
      const t = thing('coaster', 40, 60, turn, { w: 64, d: 48 });
      const floor = thing('dodgems', 46, 54, 1);
      const far = thing('teacups', 140, 54);
      const off = standsOver([t, far, floor], t);
      expect(off).toHaveLength(4);
      const [a, b] = [spin(t, off[0]!, off[1]!), spin(t, off[2]!, off[3]!)];
      const box = boxOf(floor);
      expect([Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]).toEqual([box.u0, box.u1, box.v0, box.v1]); // prettier-ignore
      expect(off[0]).toBeLessThan(off[2]!);
      expect(off[1]).toBeLessThan(off[3]!);
    }
    // Whatever was built first: it is the same coaster.
    const t = thing('coaster', 0, 0, 0, { w: 80, d: 80 });
    const [p, q] = [thing('dodgems', -10, 4), thing('teacups', 14, -8)];
    expect(standsOver([p, q], t)).toEqual(standsOver([q, p], t));
  });

  it('has no leg and no brace through it, near or far, and all the others', () => {
    /** Every half metre along the edges of its legs, no higher than the roof of the dodgems. */
    const low = (track: Parameters<typeof coasterParts>[0], style: 'steel' | 'wood', off: number[]) => {
      const out: [number, number, number][] = [];
      for (const { name, tris, on = TRI_NEAR } of coasterParts(track, { style }, off).parts) {
        // (On the skyline a leg is a sliver, and drawn twice as thick.)
        if (name !== 'leg' || !(on & (TRI_NEAR | TRI_FAR))) continue;
        for (let v = 0; v < tris.length; v += 9)
          for (let e = 0; e < 3; e++) {
            const [a, b] = [v + e * 3, v + ((e + 1) % 3) * 3];
            const d = [0, 1, 2].map((c) => tris[b + c]! - tris[a + c]!);
            const parts = Math.max(1, Math.ceil(Math.hypot(...d) * 2));
            for (let q = 0; q < parts; q++) {
              const [x, y, z] = d.map((l, c) => tris[a + c]! + (l * q) / parts) as [number, number, number];
              if (y < 5) out.push([x, y, z]);
            }
          }
      }
      return out;
    };
    let tried = 0;
    for (const { id, ring } of READY_COASTERS)
      for (const style of ['steel', 'wood'] as const) {
        const { track } = readyRing(ring);
        const all = low(track, style, []);
        // The dodgems, here and there where it goes by high enough over them.
        for (let i = 0; i < track.n; i += Math.floor(track.n / 25)) {
          const [x, y, z] = [0, 1, 2].map((c) => track.at[i * 3 + c]!) as [number, number, number];
          if (y < 7) continue;
          const off = [x - 11, z - 7.5, x + 11, z + 7.5];
          const under = (p: readonly number[]) => p[0]! > off[0]! && p[0]! < off[2]! && p[2]! > off[1]! && p[2]! < off[3]!; // prettier-ignore
          if (!all.some(under)) continue;
          tried++;
          const left = low(track, style, off);
          expect(left.filter(under).slice(0, 3), `${id}, ${style}, at ${i}`).toEqual([]);
          expect(left.length, `${id}, ${style}, at ${i}`).toBeGreaterThan(all.length * 0.3);
        }
      }
    expect(tried).toBeGreaterThan(20);
  });
});
