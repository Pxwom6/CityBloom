import type { Box, Part } from './maker';

/** Things of one toy this far apart (m) are two things to a finger: a button, and the bell across the room it rings. */
const APART = 0.6;
/** A toy no wider than this is one thing, whatever is in it. */
const SMALL = 1.3;
const AXES = [0, 1, 2] as const;

const near = (a: Box, b: Box) =>
  AXES.every((k) => a.min[k] < b.max[k] + APART && a.max[k] > b.min[k] - APART);
const both = (a: Box, b: Box): Box => ({
  min: AXES.map((k) => Math.min(a.min[k], b.min[k])) as [number, number, number],
  max: AXES.map((k) => Math.max(a.max[k], b.max[k])) as [number, number, number],
});

/** The boxes of what a toy is made of, for a finger: one for each thing of it that stands by itself. */
export function lumps(parts: readonly Part[], toy: number, all: Box): Box[] {
  if (AXES.every((k) => all.max[k] - all.min[k] <= SMALL)) return [all];
  let out: Box[] = [];
  const add = (box: Box) => {
    let one = box;
    // (What it brings together may reach further: until nothing more does.)
    for (;;) {
      const apart = out.filter((q) => !near(one, q));
      if (apart.length === out.length) break;
      for (const q of out) if (near(one, q)) one = both(one, q);
      out = apart;
    }
    out.push(one);
  };
  for (const p of parts) {
    if (p.toy !== toy || p.far) continue;
    const t = p.t;
    // (Tens of thousands of triangles, nearly all of them in a box there is already: told in plain numbers.)
    for (let i = 0; i < t.length; i += 9) {
      const x0 = Math.min(t[i]!, t[i + 3]!, t[i + 6]!);
      const y0 = Math.min(t[i + 1]!, t[i + 4]!, t[i + 7]!);
      const z0 = Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!);
      const x1 = Math.max(t[i]!, t[i + 3]!, t[i + 6]!);
      const y1 = Math.max(t[i + 1]!, t[i + 4]!, t[i + 7]!);
      const z1 = Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!);
      let home = false;
      for (const { min, max } of out)
        if (x0 >= min[0] && y0 >= min[1] && z0 >= min[2] && x1 <= max[0] && y1 <= max[1] && z1 <= max[2]) {
          home = true;
          break;
        }
      if (!home) add({ min: [x0, y0, z0], max: [x1, y1, z1] });
    }
  }
  return out.length ? out : [all];
}
