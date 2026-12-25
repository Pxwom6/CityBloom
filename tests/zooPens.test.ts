import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { ANIMALS, ANIMAL, zooId, type AnimalId } from '../src/data/zoo';
import { buildRecipe } from '../src/models/kit/recipe';
import { PENS, Way, circuitWay, headcount, type P3 } from '../src/render/zooPens';

/** What the animals do in their enclosures and what stands there (docs/plans/zoo.md) are two files: they agree. */

const recipes = new Map((await loadRecipes(ANIMALS.map(zooId))).map((r) => [r.id, r]));

/** Half as wide as each is round, near enough, and as tall as it needs headroom for (m). */
const BODY: Record<AnimalId, [wide: number, tall: number]> = {
  penguin: [0.35, 1.2],
  kangaroo: [0.6, 2.4],
  turtle: [0.8, 0.8],
  flamingo: [0.4, 2.6],
  lion: [0.7, 1.7],
  monkey: [0.45, 1.6],
  giraffe: [0.75, 5],
  echidna: [0.5, 0.8],
  capybara: [0.6, 1.2],
  elephant: [1, 3],
  koala: [0.4, 0.9],
  panda: [0.7, 1.5],
};

/** Every height at which something in the enclosure crosses the upright line at (x, z). */
function heights(id: AnimalId): (x: number, z: number) => { y: number; part: string }[] {
  const tris: { t: ArrayLike<number>; i: number; part: string; box: number[] }[] = [];
  for (const p of buildRecipe(recipes.get(zooId(id))!)) {
    const t = p.tris;
    for (let i = 0; i < t.length; i += 9) {
      const xs = [t[i]!, t[i + 3]!, t[i + 6]!];
      const zs = [t[i + 2]!, t[i + 5]!, t[i + 8]!];
      tris.push({
        t,
        i,
        part: p.name,
        box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)],
      });
    }
  }
  return (x, z) => {
    const out: { y: number; part: string }[] = [];
    for (const { t, i, part, box } of tris) {
      if (x < box[0]! || x > box[1]! || z < box[2]! || z > box[3]!) continue;
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(
        { length: 9 },
        (_, k) => t[i + k]!,
      ) as number[] & [number, number, number, number, number, number, number, number, number];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      out.push({ y: u * ay + v * by + (1 - u - v) * cy, part });
    }
    return out;
  };
}

describe.each(ANIMALS.map((a) => [a]))('the %s’ enclosure', (animal) => {
  const pen = PENS[animal];
  const at = heights(animal);
  const [wide, tall] = BODY[animal];

  it('has as many living there as its card says', () => {
    const { many, young } = ANIMAL.get(animal)!;
    expect(headcount(pen)).toBe(many);
    const small =
      pen.rounds.reduce((n, r) => n + (r.young ?? 0), 0) + pen.seats.filter((s) => s.young).length;
    expect(small).toBe(young);
  });

  it('has nothing in the way of those who walk round it', () => {
    const out = { x: 0, y: 0, z: 0, yaw: 0, rise: 0 };
    const ways = pen.rounds.map((r) => new Way(r.way));
    if (pen.circuit) ways.push(circuitWay(pen.circuit.way).line);
    const bumps = new Set<string>();
    for (const way of ways)
      for (let s = 0; s < way.length; s += 0.4) {
        way.place(s, out);
        for (let k = 0; k < 9; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = k === 8 ? 0 : wide;
          const [x, z] = [out.x + Math.cos(a) * r, out.z + Math.sin(a) * r];
          // Inside the fence, clear of it.
          expect(Math.max(Math.abs(x), Math.abs(z)), `${out.x}, ${out.z}`).toBeLessThan(13.9);
          for (const h of at(x, z))
            if (h.y > out.y + 0.45 && h.y < out.y + tall)
              bumps.add(`${h.part} at ${out.x.toFixed(1)}, ${out.z.toFixed(1)} (${h.y.toFixed(1)} m up)`);
        }
      }
    expect([...bumps]).toEqual([]);
  });

  it('has something under everyone who sits, and nothing in their lap', () => {
    const bad: string[] = [];
    const spots: [at: P3, size: number, back?: number][] = [
      ...pen.seats.map((s): [P3, number, number?] => [s.at, s.young ? 0.55 : 1, s.up]),
      ...(pen.circuit?.beds ?? []).map((b): [P3, number] => [b, 1]),
    ];
    for (const [[x, y, z], size, back] of spots) {
      const there = at(x, z);
      // Those in the water float in it: there is nothing to stand on, and it comes up to their chins.
      const water = there.find(
        (h) => /^(pond|tub_pond)$/.test(h.part) && h.y > y - 0.3 && h.y < y + tall * size,
      );
      // What is under it isn't in its lap.
      const from = Math.max(water ? water.y + 0.1 : 0, y + 0.3);
      const floor = Math.max(...there.filter((h) => h.y < y + 0.3).map((h) => h.y), -9);
      // (One that sits back on its tail has its middle higher.)
      if (!water && Math.abs(floor - y) > (back ? 0.4 : 0.3))
        bad.push(`${x}, ${y}, ${z}: the floor is at ${floor.toFixed(2)}`);
      for (const h of there)
        if (h.y > from && h.y < y + tall * size) bad.push(`${x}, ${y}, ${z}: ${h.part} at ${h.y.toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });
});
