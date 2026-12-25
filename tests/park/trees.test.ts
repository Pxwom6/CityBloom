import { describe, expect, it } from 'vitest';
import { READY_COASTERS } from '../../src/data/park';
import { pools } from '../../src/render/parkTrim';
import {
  coasterOf,
  FINE_SIZE,
  fineOf,
  siteOf,
  spin,
  treeless,
  type ParkThing,
} from '../../src/sim/park/plan';

/** No tree stands where a train comes by, on a path, or in a ride (`treeless`, asked by the trees as they are drawn). */
const paths = new Uint8Array(FINE_SIZE);
paths[fineOf(2, 6)] = 1;
const put = (t: Partial<ParkThing>): ParkThing => ({ id: 1, kind: 'coaster', u: 0, v: 90, turn: 0, y: 0, ...t }) as ParkThing; // prettier-ignore
const bare = (...list: ParkThing[]) =>
  treeless({ things: new Map(list.map((t) => [t.id, t])), land: new Uint8Array(1024), paths });

describe('where no tree is drawn in a park', () => {
  it.each(READY_COASTERS.map((r) => [r.name, r] as const))('beside the rails of %s', (_, r) => {
    for (const turn of [0, 1, 2, 3] as const) {
      const t = put({ ring: r.ring, w: r.w, d: r.d, turn });
      const none = bare(t);
      const { track } = coasterOf(r.ring);
      let woods = 0;
      for (let i = 0; i < track.n; i++) {
        const [x, y, z] = [0, 1, 2].map((c) => track.at[i * 3 + c]!) as [number, number, number];
        const at = spin(t, x, z);
        if (y > 9) {
          if (!none.has(fineOf(at.x, at.z))) woods++;
          continue;
        }
        // A crown's width to every side of it.
        for (const [du, dv] of [
          [0, 0],
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ] as const)
          // prettier-ignore
          expect(none.has(fineOf(at.x + du, at.z + dv)), `${turn} ${i}`).toBe(true);
      }
      // Under the high hill there may be some.
      if (r.id !== 'caterpillar') expect(woods).toBeGreaterThan(0);
    }
  });

  it('on a path and all over a ride, turned or not, and nowhere else', () => {
    expect([...bare()]).toEqual([fineOf(2, 6)]);
    for (const turn of [0, 1] as const) {
      const t = put({ kind: 'ship', u: 40, v: 40, turn });
      const none = bare(t);
      const [w, d] = turn ? [...siteOf(t)].reverse() : siteOf(t);
      expect(none.has(fineOf(40 + w! / 2 - 1, 40))).toBe(true);
      expect(none.has(fineOf(40, 40 + d! / 2 - 1))).toBe(true);
      expect(none.has(fineOf(40 + w! / 2 + 5, 40))).toBe(false);
      expect(none.has(fineOf(40, 40 - d! / 2 - 5))).toBe(false);
    }
  });
});

describe('the lamps on the ground after dark', () => {
  it.each(READY_COASTERS.map((r) => [r.name, r] as const))('never add up to a glare under %s', (_, r) => {
    const t = put({ ring: r.ring, w: r.w, d: r.d });
    const g = pools(
      { things: new Map([[1, t]]), land: new Uint8Array(1024), paths: new Uint8Array(FINE_SIZE) },
      { x: 0, z: 0, angle: 0 },
      () => 0,
    )!;
    const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
    // A pool's middle is the brightest there is of it.
    const middles: [number, number][] = [];
    const lit = new Map<string, number>();
    for (let i = 0; i < pos.count; i++) lit.set(`${pos.getX(i)},${pos.getZ(i)}`, col.getX(i));
    const best = Math.max(...lit.values());
    for (const [at, b] of lit)
      if (b > best * 0.99) middles.push(at.split(',').map(Number) as [number, number]);
    expect(middles.length).toBeGreaterThan(3);
    for (const [i, a] of middles.entries())
      for (const b of middles.slice(i + 1))
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(12.9);
  });
});
