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
    for (let i = 0; i < p.t.length; i += 9) {
      const at = (s: 'min' | 'max') =>
        AXES.map((k) => Math[s](p.t[i + k]!, p.t[i + 3 + k]!, p.t[i + 6 + k]!)) as [number, number, number];
      const box = { min: at('min'), max: at('max') };
      const home = out.find((q) => AXES.every((k) => box.min[k] >= q.min[k] && box.max[k] <= q.max[k]));
      if (!home) add(box);
    }
  }
  return out.length ? out : [all];
}
