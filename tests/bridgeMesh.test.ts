import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import type { Ground } from '../src/render/drape';
import { GeoBuffer, mergeChunks } from '../src/render/geoBuffer';
import { buildBridgeStructure, HANDRAIL } from '../src/render/roadMesh';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { Curve, v2 } from '../src/sim/geom';
import { coloured, Drawn, type Tri } from './drawn';

/** A bridge's handrail stands on posts, and its girders face the way they are seen from (polish update). */
describe('bridge structure', () => {
  const style = ROAD_STYLES.street;
  const curve = new Curve(v2(100, 50), v2(200, 50), v2(300, 50));
  const flat: Ground = { h: () => 1, cell: () => 0 };
  // Ramps up from the ground at 40 m, level at 7 m, and down again to it at 160 m.
  const deck = (s: number) => Math.min(7, Math.max(1, 1 + Math.min(s - 40, 160 - s) * 0.12));
  const out = new GeoBuffer();
  buildBridgeStructure(out, curve, style, flat, deck);
  const { tris } = new Drawn(mergeChunks([out.trimmed()]));
  const rail = coloured(new Color('#d9d6cf'));
  const xs = (t: Tri) => [t.p[0]!, t.p[3]!, t.p[6]!];
  const ys = (t: Tri) => [t.p[1]!, t.p[4]!, t.p[7]!];
  const zs = (t: Tri) => [t.p[2]!, t.p[5]!, t.p[8]!];

  for (const side of [-1, 1])
    it(`has a post under both ends of the rail and one at least every ${HANDRAIL.post} m (side ${side})`, () => {
      const here = tris.filter((t) => rail(t) && zs(t).every((z) => Math.sign(z - 50) === side));
      const band = here.filter(
        (t) =>
          Math.max(...ys(t)) > deck(xs(t)[0]! - 100) + 0.95 &&
          xs(t).some((x, _, a) => Math.abs(x - a[0]!) > 1),
      );
      const posts = here.filter((t) => Math.max(...xs(t)) - Math.min(...xs(t)) < 0.2);
      const x0 = Math.min(...band.flatMap(xs));
      const x1 = Math.max(...band.flatMap(xs));
      expect(x1 - x0).toBeGreaterThan(90);
      const at = [
        ...new Set(posts.map((t) => Math.round((Math.max(...xs(t)) + Math.min(...xs(t))) / 2))),
      ].sort((a, b) => a - b);
      expect(at[0]! - x0).toBeLessThan(0.6);
      expect(x1 - at[at.length - 1]!).toBeLessThan(0.6);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeLessThanOrEqual(HANDRAIL.post + 1);
      // From the deck up to the rail.
      for (const t of posts) {
        const d = deck(xs(t)[0]! - 100);
        expect(Math.min(...ys(t))).toBeLessThan(d + 0.3);
        expect(Math.max(...ys(t))).toBeGreaterThan(d + 0.5);
      }
    });

  it('girders face outwards and the underside down', () => {
    const girder = tris.filter(coloured(new Color('#8d8a84')));
    expect(girder.length).toBeGreaterThan(50);
    for (const t of girder) {
      const under = Math.abs(t.n[1]) > 0.5;
      if (under) expect(t.n[1]).toBeLessThan(0);
      else expect(Math.sign(t.n[2])).toBe(Math.sign(zs(t)[0]! - 50));
    }
    // Piers too: each side looks away from the pier's middle.
    for (const t of tris.filter(coloured(new Color('#b9b4aa')))) {
      const mid = 112 + 24 * Math.round((xs(t)[0]! - 112) / 24);
      const cx = (xs(t)[0]! + xs(t)[1]! + xs(t)[2]!) / 3 - mid;
      const cz = (zs(t)[0]! + zs(t)[1]! + zs(t)[2]!) / 3 - 50;
      expect(t.n[0] * cx + t.n[2] * cz).toBeGreaterThan(0);
    }
  });
});
