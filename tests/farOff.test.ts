import { MathUtils, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { balloons, FarOff, farSize, mayorsFlag } from '../src/render/farOff';

/** What marks the High Street and the mayor's house from high up (docs/plans/high-street.md). */
describe('a mark for whoever looks from high up', () => {
  it('is not there from near by, and as tall in the picture from any height there is', () => {
    for (const off of [5, 60, 120, 170]) expect(farSize(off, 85)).toBe(0);
    let was = 0;
    for (let off = 175; off <= 300; off += 5) {
      const now = farSize(off, 85) / off;
      expect(now).toBeGreaterThan(was);
      was = now;
    }
    for (const off of [300, 547, 670, 2000]) expect(farSize(off, 85) / off).toBeCloseTo(1 / 85, 9);
  });

  it('stands on its own spot, turned to whoever looks, and still where no movement is wanted', () => {
    const flag = new FarOff(mayorsFlag(), 85, true);
    flag.group.position.set(100, 8, 200);
    const mesh = flag.group.children[0] as Mesh;
    flag.update(new Vector3(100, 60, 320), 3, 0, false);
    expect(flag.group.visible).toBe(false);
    for (const [x, z] of [
      [100, 700],
      [600, 200],
      [-300, -200],
    ] as const) {
      flag.update(new Vector3(x, 300, z), 3, 0, true);
      expect(flag.group.visible).toBe(true);
      expect(flag.group.position.toArray()).toEqual([100, 8, 200]);
      expect(mesh.rotation.z).toBe(0);
      // Its near side (−z) looks at them.
      const out = new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), flag.group.rotation.y);
      const to = new Vector3(x - 100, 0, z - 200).normalize();
      expect(out.dot(to)).toBeCloseTo(1, 6);
    }
    flag.dispose();
  });

  it('is cheap', () => {
    for (const [soup, most] of [
      [balloons(), 700],
      [mayorsFlag(), 260],
    ] as const) {
      expect(soup.pos.length / 9).toBeLessThan(most);
      // (And stands on the ground it is put on.)
      const ys = soup.pos.filter((_, i) => i % 3 === 1);
      expect(Math.min(...ys)).toBeGreaterThan(-0.15);
      expect(MathUtils.clamp(Math.max(...ys), 5, 10)).toBe(Math.max(...ys));
    }
  });
});
