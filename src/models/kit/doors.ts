import { DMath } from '../../sim/dmath';
import { buildRecipe, type Recipe } from './recipe';

/**
 * A design's doors on the ground, from its recipe: where the middle of each one's sill is (m, the design's own, its
 * front at -z), the way it opens on to (radians: (cos, sin) is (x, z)), and how wide it is.
 */
export type Door = [x: number, y: number, z: number, out: number, wide: number];

/** The meshes that are a door's leaf, whatever piece they are of; and the big ones, for a works or a depot. */
const LEAF = /^(door|door_card|(hall|shell|pumpkin|fridge|box)_door)$/;
const GATE = /^garage_door$/;
/** A door is at least so tall, no wider than this, and its sill no higher than some steps lead (m). */
const TALL = 1.5;
const WIDE = { leaf: 5, gate: 9 };
const SILL = 1.7;
/** Leaves no further apart than this are one door (m). */
const PAIR = 0.35;

interface Leaf {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  /** Its outward way, by area. */
  nx: number;
  nz: number;
}

function leaves(tris: ArrayLike<number>): Leaf[] {
  const out: Leaf[] = [];
  for (let i = 0; i + 8 < tris.length; i += 9) {
    const v = (k: number) => tris[i + k]!;
    const nx = (v(4) - v(1)) * (v(8) - v(2)) - (v(5) - v(2)) * (v(7) - v(1));
    const nz = (v(3) - v(0)) * (v(7) - v(1)) - (v(4) - v(1)) * (v(6) - v(0));
    const ny = (v(5) - v(2)) * (v(6) - v(0)) - (v(3) - v(0)) * (v(8) - v(2));
    // (Its top and bottom edges say nothing of which way it faces.)
    if (DMath.hypot(nx, nz) < Math.abs(ny)) continue;
    let one: Leaf = {
      ...{ x0: Math.min(v(0), v(3), v(6)), x1: Math.max(v(0), v(3), v(6)) },
      ...{ y0: Math.min(v(1), v(4), v(7)), y1: Math.max(v(1), v(4), v(7)) },
      ...{ z0: Math.min(v(2), v(5), v(8)), z1: Math.max(v(2), v(5), v(8)) },
      ...{ nx, nz },
    };
    for (let k = out.length - 1; k >= 0; k--) {
      const o = out[k]!;
      const apart =
        Math.max(o.x0 - one.x1, one.x0 - o.x1) > PAIR ||
        Math.max(o.z0 - one.z1, one.z0 - o.z1) > PAIR ||
        Math.max(o.y0 - one.y1, one.y0 - o.y1) > 0.1 ||
        o.nx * one.nx + o.nz * one.nz < 0;
      if (apart) continue;
      out.splice(k, 1);
      one = {
        ...{ x0: Math.min(o.x0, one.x0), x1: Math.max(o.x1, one.x1) },
        ...{ y0: Math.min(o.y0, one.y0), y1: Math.max(o.y1, one.y1) },
        ...{ z0: Math.min(o.z0, one.z0), z1: Math.max(o.z1, one.z1) },
        ...{ nx: o.nx + one.nx, nz: o.nz + one.nz },
      };
    }
    out.push(one);
  }
  return out;
}

const cm = (v: number) => Math.round(v * 100) / 100 || 0;

/** Its doors, the ones at its front first and from its left there, as it faces the street; none: it has no door. */
export function doorsOf(r: Recipe): Door[] {
  const parts = buildRecipe(r);
  const find = (name: RegExp, most: number): Door[] =>
    parts
      .filter((p) => name.test(p.name))
      .flatMap((p) => leaves(p.tris))
      .flatMap((l): Door[] => {
        const out = DMath.atan2(l.nz, l.nx);
        const wide = Math.abs(DMath.sin(out)) * (l.x1 - l.x0) + Math.abs(DMath.cos(out)) * (l.z1 - l.z0);
        if (l.y1 - l.y0 < TALL || l.y0 > SILL || wide > most || wide < 0.5) return [];
        return [[cm((l.x0 + l.x1) / 2), cm(l.y0), cm((l.z0 + l.z1) / 2), cm(out), cm(wide)]];
      });
  const doors = find(LEAF, WIDE.leaf);
  const all = doors.length ? doors : find(GATE, WIDE.gate);
  // (The same door may be drawn twice, a leaf in front of its panel.)
  const kept: Door[] = [];
  for (const d of all) if (!kept.some((k) => DMath.hypot(k[0] - d[0], k[2] - d[2]) < 0.6)) kept.push(d);
  const front = (d: Door) => (DMath.sin(d[3]) < -0.7 ? 0 : 1);
  return kept.sort((a, b) => front(a) - front(b) || b[0] - a[0]);
}
