import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import type { Ground } from '../src/render/drape';
import { GeoBuffer, mergeChunks } from '../src/render/geoBuffer';
import { buildBridgeStructure, HANDRAIL } from '../src/render/roadMesh';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { Curve, v2 } from '../src/sim/geom';
import { RoadRenderer } from '../src/render/roads';
import { coloured, Drawn, worldOf, type Tri } from './drawn';
import { connectPoint, newSim, road } from './helpers';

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

  it('piers stand beside a road that passes under, or are left out, and nowhere else change', () => {
    const pier = coloured(new Color('#b9b4aa'));
    const feet = (onRoad?: (x: number, z: number) => boolean) => {
      const buf = new GeoBuffer();
      buildBridgeStructure(buf, curve, style, flat, deck, undefined, onRoad);
      const walls = new Drawn(mergeChunks([buf.trimmed()])).tris.filter(pier);
      return [
        ...new Set(
          walls
            .filter((t) => Math.abs(t.n[0]) > 0.5)
            .flatMap(xs)
            .map(Math.round),
        ),
      ].sort((a, b) => a - b);
    };
    const all = feet();
    // (A pier every 24 m where the deck is up: 2.2 m thick, so a wall either side of 136, 160, … each.)
    expect(all).toEqual(feet(() => false));
    const spans = (xs: number[]) => xs.filter((_, i) => i % 2 === 0).map((x, i) => (x + xs[2 * i + 1]!) / 2);
    expect(spans(all)).toContain(184);
    // A street 11 m across under the pier at 184: it moves the least it can.
    const street = spans(feet((x) => Math.abs(x - 186) < 7));
    expect(street).not.toContain(184);
    expect(street.filter((x) => Math.abs(x - 186) < 7)).toEqual([]);
    expect(street).toContain(178);
    expect(street.length).toBe(spans(all).length);
    // A boulevard 28 m across: no room beside it.
    expect(spans(feet((x) => Math.abs(x - 184) < 15)).length).toBe(spans(all).length - 1);
  });

  it('no pier of a city highway stands on the road beneath it', () => {
    const sim = newSim({ seed: 'hwy' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const c = connectPoint(sim);
    const pier = coloured(new Color('#b9b4aa'));
    for (const under of ['street', 'boulevard'] as const)
      for (const dx of [392, 396, 400, 404, 408, 412]) {
        const x = c.x + dx;
        road(sim, [v2(x, c.z - 200), v2(x, c.z + 200)], under);
        road(sim, [v2(c.x + 250, c.z + 60), v2(c.x + 600, c.z + 60)], 'motorway');
        const { tris } = new Drawn(new RoadRenderer(worldOf(sim)).group);
        const piers = tris.filter(pier);
        expect(piers.length, 'it still has some').toBeGreaterThanOrEqual(8);
        const half = ROAD_STYLES[under].totalHalf;
        const on = piers.filter((t) =>
          xs(t).some((px, i) => Math.abs(px - x) < half && Math.abs(zs(t)[i]! - c.z - 60) < 14),
        );
        expect(on.length, `${under} at ${dx}`).toBe(0);
        for (let k = 0; k < 2; k++) sim.dispatch({ type: 'undo' });
      }
  });
});
