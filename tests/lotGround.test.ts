import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import { assets } from '../src/render/assets/registry';
import { appendModel, Arrays } from '../src/render/modelMerge';
import { lawn, savedWorld } from './drawn';

/** Every lot in a city: its rectangle, the height it is drawn at and how far down its base goes. */
function lots(w: ClientWorld) {
  const out: {
    name: string;
    x: number;
    z: number;
    hw: number;
    hd: number;
    angle: number;
    y: number;
    foot: number;
  }[] = [];
  for (const b of w.buildings.values())
    out.push({
      name: `lot ${b.id}`,
      x: b.x,
      z: b.z,
      hw: b.w * 4,
      hd: b.d * 4,
      angle: b.angle,
      y: b.y,
      foot: w.buildingFoot(b),
    });
  for (const c of w.civics.values()) {
    const d = CIVIC.get(c.def)!;
    out.push({
      name: c.def,
      x: c.x,
      z: c.z,
      hw: d.w / 2,
      hd: d.d / 2,
      angle: c.angle,
      y: c.y,
      foot: w.civicFoot(c),
    });
  }
  return out;
}

describe('lots on the drawn ground', () => {
  for (const file of [
    'public/scenarios/stadium.citybloom',
    'public/demo.citybloom',
    'public/scenarios/resort.citybloom',
  ])
    it(`${file}: no lawn over a lot and no base in the air`, () => {
      const w = savedWorld(file);
      const all = lots(w);
      expect(all.length).toBeGreaterThan(1000);
      const buried: string[] = [];
      const hanging: string[] = [];
      let deeper = 0;
      for (const l of all) {
        const c = Math.cos(l.angle);
        const s = Math.sin(l.angle);
        const n = 16;
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= n; j++) {
            const u = ((i / n) * 2 - 1) * (l.hw - 0.2);
            const v = ((j / n) * 2 - 1) * (l.hd - 0.2);
            const g = lawn(w.heights, l.x + u * c - v * s, l.z + u * s + v * c);
            // Its top is 6 cm above the building's own height.
            if (g > l.y + 0.06 + 0.05) buried.push(`${l.name} by ${(g - l.y).toFixed(2)}`);
            if ((i % n === 0 || j % n === 0) && l.y + l.foot > g)
              hanging.push(`${l.name} by ${(l.y + l.foot - g).toFixed(2)}`);
          }
        if (l.foot < -5) deeper++;
      }
      expect(buried).toEqual([]);
      expect(hanging).toEqual([]);
      expect(deeper).toBeGreaterThan(0);
      // Nearly every base is the depth its model has it.
      expect(deeper).toBeLessThan(all.length * 0.03);
    });

  it('a deeper base moves only its foot', () => {
    const m = assets.civic('coal', 0, 0, []);
    const build = (foot?: number) => {
      const out = new Arrays(false);
      appendModel(out, m, 100, 20, 50, 0.3, false, undefined, 1, foot);
      return out;
    };
    const as = build();
    const deep = build(-9.7);
    expect(deep.n).toBe(as.n);
    let moved = 0;
    for (let k = 0; k < as.n; k++) {
      expect(deep.pos[k * 3]).toBe(as.pos[k * 3]);
      const [y0, y1] = [as.pos[k * 3 + 1]!, deep.pos[k * 3 + 1]!];
      if (y0 === y1) continue;
      expect(y0).toBeCloseTo(15, 3);
      expect(y1).toBeCloseTo(10.3, 3);
      moved++;
    }
    expect(moved).toBeGreaterThanOrEqual(12);
  });
});
