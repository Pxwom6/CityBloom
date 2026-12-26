import { hypot } from './maths';
import type { GlbFile, GlbPart } from './glb';
import { turnList } from './turns';
import {
  boxOf,
  emptyBox,
  groundLift,
  growBox,
  groupsNamed,
  onGround,
  orientFaces,
  orientOpen,
  PIT,
  under,
  type Box3,
} from './parts';
import { PART, ROLE_INDEX } from './roles';
import {
  DRIVEN_GROUPS,
  FAR_KEEP,
  SKY_KEEP,
  TRI_FAR,
  TRI_GROUND,
  TRI_NEAR,
  TRI_PARTY_NEG,
  TRI_PARTY_POS,
  TRI_SKY,
  TRI_TWO_SIDED,
  UNIT_BAND,
  UNIT_DARK,
  UNIT_GLOW,
  UNIT_SHOP,
  UNIT_WINDOW,
  type BakedModel,
  type Turn,
} from './baked';

/**
 * Build-time conversion of a checked model into what the game ships (phase 3): plain triangles
 * with every part's transform baked in, each tagged with its material role, its part and the
 * window it belongs to, plus markers for the things the game adds itself (trees, smoke) and a
 * far version picked from the named parts. Colours, night lights, rows and mirroring are decided
 * per copy in the game (src/render/assets/handmade.ts), not here.
 */

export * from './baked';

/** Small fittings left out of the distant versions whatever their size. */
const FAR_DROP =
  /^(window_frame|sill|door_frame|garage_door_frame|storefront_frame|bumper|bench.*|bin.*|bike_rack|lounger|valve|clock_hand|minute_hand|bay_line|tile|flower_bed_edge)$/;
/** Hidden-face test: how far a face may stand out of a box and still count as inside it (m). */
const EPS = 1e-3;
/** … and how far from a box a part can lie and still have a face it hides: looked at 2 cm out from it (m). */
const REACH = 0.02 + 2 * EPS;
/** A glass box no deeper than this is a pane set in a wall (m); deeper, a glazed room. */
const PANE_DEPTH = 0.6;
/** Ground on a civic site that nothing is put on: the roads in. */
const KEEP_CLEAR = /^(entrance_road|access_road|service_road|road|drive|driveway|lane)$/;
/** Doors whose approach is kept clear. */
const DOORWAY = /^(door|garage_door|entrance)$/;
/** Glass that stays dark at night: not a window. */
const UNLIT_GLASS = /heliostat|solar|panel|balcony|grille|slit|opening|mirror/;
/** Glass lit like a shop window. */
const SHOP_GLASS = /storefront|shop|lobby|entrance|door/;
/**
 * Long windows light in runs (model batch 3): a window or band longer than `RUN_SPLIT` along its
 * wall is cut across into runs of about `RUN_LENGTH`, each lit on its own, with an unlit strip
 * `MULLION` wide between two runs, so a floor-long band doesn't light up as one stripe at night
 * and two lit neighbours still read as two windows (m; 0.2 m read as a crack from a few hundred
 * metres). By day nothing changes: it is the same glass.
 */
const RUN_SPLIT = 4.5;
const RUN_LENGTH = 3.5;
const MULLION = 0.4;

/** A stretch of a long window along its run direction, and the window unit it lights as. */
interface Span {
  from: number;
  to: number;
  unit: number;
}

/** Where a long window is cut. */
interface Runs {
  /** The way it runs, across the ground. */
  tx: number;
  tz: number;
  /** The way it faces: its faces looking (nearly) this way or the other are cut into runs. */
  facing: [number, number, number];
  /** Near and far: each run, and the unlit strip between two. */
  near: Span[];
  /** In the skyline version, where the strip is a pixel or less: the runs alone, meeting halfway across it. */
  sky: Span[];
}

/**
 * The way a window faces, as a unit vector: the normal its faces share most area along (either
 * way), so the front of a band of glass, a skylight's top or a saw-tooth roof's slope; and the
 * way it runs across the ground, square to that (for glass facing straight up, its longer side).
 */
function runDirection(parts: GlbPart[]): { facing: [number, number, number]; tx: number; tz: number } {
  const area = new Map<string, { n: [number, number, number]; a: number }>();
  const b = emptyBox();
  for (const p of parts) {
    growBox(b, p.tris);
    const tr = p.tris;
    for (let i = 0; i < tr.length; i += 9) {
      const ux = tr[i + 3]! - tr[i]!;
      const uy = tr[i + 4]! - tr[i + 1]!;
      const uz = tr[i + 5]! - tr[i + 2]!;
      const vx = tr[i + 6]! - tr[i]!;
      const vy = tr[i + 7]! - tr[i + 1]!;
      const vz = tr[i + 8]! - tr[i + 2]!;
      let n: [number, number, number] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = hypot(n[0], n[1], n[2]);
      if (l < 1e-9) continue;
      n = n.map((c) => c / l) as [number, number, number];
      // A face and the one behind it count as one way.
      const lead = n.find((c) => Math.abs(c) > 1e-3) ?? 1;
      if (lead < 0) n = n.map((c) => -c) as [number, number, number];
      const key = n.map((c) => Math.round(c * 50)).join(',');
      const e = area.get(key);
      if (e) e.a += l / 2;
      else area.set(key, { n, a: l / 2 });
    }
  }
  let facing: [number, number, number] = [0, 0, 1];
  let most = -1;
  for (const e of area.values()) if (e.a > most) [most, facing] = [e.a, e.n];
  let tx: number;
  let tz: number;
  const h = hypot(facing[0], facing[2]);
  if (h < 0.05) [tx, tz] = b.max[0] - b.min[0] >= b.max[2] - b.min[2] ? [1, 0] : [0, 1];
  else [tx, tz] = [-facing[2] / h, facing[0] / h];
  // Exactly along x or z when it nearly is, so the cuts fall where the model's own lines do.
  if (Math.abs(tz) < 1e-4) [tx, tz] = [1, 0];
  else if (Math.abs(tx) < 1e-4) [tx, tz] = [0, 1];
  else if (tx < 0) [tx, tz] = [-tx, -tz];
  return { facing, tx, tz };
}

/** The part of a convex polygon (x, y, z each) whose place along (tx, tz) lies between from and to. */
function clipSpan(poly: number[], tx: number, tz: number, from: number, to: number): number[] {
  let out = poly;
  for (const [limit, above] of [
    [from, true],
    [to, false],
  ] as const) {
    if (!Number.isFinite(limit)) continue;
    const inp = out;
    out = [];
    const m = inp.length / 3;
    for (let k = 0; k < m; k++) {
      const a = k * 3;
      const b = ((k + 1) % m) * 3;
      const sa = inp[a]! * tx + inp[a + 2]! * tz - limit;
      const sb = inp[b]! * tx + inp[b + 2]! * tz - limit;
      const ina = above ? sa >= 0 : sa <= 0;
      const inb = above ? sb >= 0 : sb <= 0;
      if (ina) out.push(inp[a]!, inp[a + 1]!, inp[a + 2]!);
      if (ina !== inb) {
        const t = sa / (sa - sb);
        for (let c = 0; c < 3; c++) out.push(inp[a + c]! + (inp[b + c]! - inp[a + c]!) * t);
      }
    }
    if (out.length < 9) return [];
  }
  return out;
}

/**
 * Coplanar convex pieces (x, y, z each, wound about the normal n) that together make one convex
 * polygon, as that polygon: a rectangle cut into runs comes back as rectangles, two triangles each,
 * not the slivers either half of it makes. Pieces that don't (they leave a gap or overlap) as they are.
 */
function mergePieces(pieces: number[][], nx: number, ny: number, nz: number): number[][] {
  if (pieces.length < 2) return pieces;
  // A frame in the plane, e1 × e2 = n: anticlockwise in it is anticlockwise about n.
  const p0 = pieces[0]!;
  let e1x = p0[3]! - p0[0]!;
  let e1y = p0[4]! - p0[1]!;
  let e1z = p0[5]! - p0[2]!;
  const l = hypot(e1x, e1y, e1z);
  if (l < 1e-9) return pieces;
  e1x /= l;
  e1y /= l;
  e1z /= l;
  const e2x = ny * e1z - nz * e1y;
  const e2y = nz * e1x - nx * e1z;
  const e2z = nx * e1y - ny * e1x;
  const pts: { u: number; v: number; x: number; y: number; z: number }[] = [];
  let area = 0;
  for (const p of pieces) {
    const m = p.length / 3;
    const at = pts.length;
    for (let k = 0; k < m; k++) {
      const [x, y, z] = [p[k * 3]!, p[k * 3 + 1]!, p[k * 3 + 2]!];
      // On a micrometre grid, so the corners along one side sort by where they are along it, not
      // by rounding noise (which could drop a corner as if it lay along a side).
      const u = Math.round((x * e1x + y * e1y + z * e1z) * 1e6) / 1e6;
      const v = Math.round((x * e2x + y * e2y + z * e2z) * 1e6) / 1e6;
      pts.push({ u, v, x, y, z });
    }
    for (let k = 0; k < m; k++) {
      const a = pts[at + k]!;
      const b = pts[at + ((k + 1) % m)]!;
      area += (a.u * b.v - b.u * a.v) / 2;
    }
  }
  // Convex hull, anticlockwise, without points along its sides (Andrew's monotone chain).
  pts.sort((a, b) => a.u - b.u || a.v - b.v);
  const cross = (o: (typeof pts)[0], a: (typeof pts)[0], b: (typeof pts)[0]) =>
    (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  const hull: typeof pts = [];
  for (const pass of [pts, [...pts].reverse()]) {
    const start = hull.length;
    for (const p of pass) {
      while (hull.length >= start + 2 && cross(hull[hull.length - 2]!, hull[hull.length - 1]!, p) <= 1e-7)
        hull.pop();
      hull.push(p);
    }
    hull.pop();
  }
  if (hull.length < 3) return pieces;
  let hullArea = 0;
  for (let k = 0; k < hull.length; k++) {
    const a = hull[k]!;
    const b = hull[(k + 1) % hull.length]!;
    hullArea += (a.u * b.v - b.u * a.v) / 2;
  }
  if (Math.abs(hullArea - area) > 1e-5 + 1e-5 * Math.abs(area)) return pieces;
  return [hull.flatMap((p) => [p.x, p.y, p.z])];
}

/**
 * A part is a plain axis-aligned box when it is twelve triangles, two in each face of its bounding
 * box. (A wedge or a sloped sheet also has every corner on its bounding box, and hides nothing.)
 */
function isBox(tris: Float32Array, b: Box3): boolean {
  if (tris.length !== 12 * 9) return false;
  if (![0, 1, 2].every((k) => b.max[k]! - b.min[k]! > 1e-3)) return false;
  const faces = [0, 0, 0, 0, 0, 0];
  for (let t = 0; t < tris.length; t += 9) {
    let face = -1;
    for (let k = 0; k < 3 && face < 0; k++)
      for (const [side, at] of [b.min[k]!, b.max[k]!].entries())
        if ([0, 3, 6].every((c) => Math.abs(tris[t + c + k]! - at) <= 1e-4)) face = k * 2 + side;
    if (face < 0) return false;
    // Every corner at a corner of the box.
    for (let c = 0; c < 9; c++) {
      const v = tris[t + c]!;
      if (Math.abs(v - b.min[c % 3]!) > 1e-4 && Math.abs(v - b.max[c % 3]!) > 1e-4) return false;
    }
    faces[face]!++;
  }
  return faces.every((n) => n === 2);
}

/** Each triangle, and the same triangle turned round. */
function bothSides(tris: Float32Array): Float32Array {
  const out = new Float32Array(tris.length * 2);
  out.set(tris);
  for (let t = 0; t < tris.length; t += 9) {
    const o = tris.length + t;
    for (let k = 0; k < 3; k++) {
      out[o + k] = tris[t + k]!;
      out[o + 3 + k] = tris[t + 6 + k]!;
      out[o + 6 + k] = tris[t + 3 + k]!;
    }
  }
  return out;
}

/**
 * What a war building builds below ground (its quay, dry dock or basement ramp): each part that
 * reaches lower than a pit's depth, as its box across the site and its lowest point (x0, z0, x1, z1,
 * bottom; cm), leaving out a box inside another that goes as deep.
 */
export function pitsOf(parts: GlbPart[]): number[] {
  const cm = (v: number) => Math.round(v * 100) / 100;
  const boxes = parts
    .map((p) => growBox(emptyBox(), p.tris))
    .filter((b) => b.min[1] < -PIT)
    .map((b) => [cm(b.min[0]), cm(b.min[2]), cm(b.max[0]), cm(b.max[2]), cm(b.min[1])] as const);
  const inside = (a: readonly number[], b: readonly number[]) =>
    a[0]! >= b[0]! && a[1]! >= b[1]! && a[2]! <= b[2]! && a[3]! <= b[3]! && b[4]! <= a[4]!;
  const out: number[] = [];
  boxes.forEach((a, i) => {
    // Inside another (the first of two the same).
    if (boxes.some((b, j) => j !== i && inside(a, b) && (!inside(b, a) || j < i))) return;
    out.push(...a);
  });
  return out;
}

/** Corners that agree to the millimetre made one, in the order they first come. */
function weld(pos: number[]): { index: Uint32Array; unique: number[] } {
  const n = pos.length / 3;
  const index = new Uint32Array(n);
  const unique: number[] = [];
  let size = 16;
  while (size < n * 2) size *= 2;
  const at = new Int32Array(size).fill(-1);
  for (let i = 0; i < n; i++) {
    const x = Math.round(pos[i * 3]! * 1000) / 1000;
    const y = Math.round(pos[i * 3 + 1]! * 1000) / 1000;
    const z = Math.round(pos[i * 3 + 2]! * 1000) / 1000;
    let h = Math.imul(
      Math.imul(Math.round(x * 1000), 73856093) ^
        Math.imul(Math.round(y * 1000), 19349663) ^
        Math.imul(Math.round(z * 1000), 83492791),
      0x9e3779b1,
    );
    h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) {
      const v = at[h]!;
      if (v < 0) {
        at[h] = index[i] = unique.length / 3;
        unique.push(x, y, z);
        break;
      }
      if (unique[v * 3] === x && unique[v * 3 + 1] === y && unique[v * 3 + 2] === z) {
        index[i] = v;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  return { index, unique };
}

/** What the conversion needs to know of a model that passed its check (`ModelReport`). */
export interface BakeReport {
  id: string;
  target: Pick<BakedModel, 'kind' | 'def' | 'design'> | null;
  footprint: { w: number; d: number } | null;
  war: boolean;
  triangles: number;
}

const LEVELS = [
  [0, TRI_NEAR],
  [1, TRI_FAR],
  [2, TRI_SKY],
] as const;

/** A plainer shape for the skyline alone, of something that is only there if there is room. */
const spareOnly = (p: GlbPart) => !!p.room && p.on === TRI_SKY;
/** Is a part drawn in a version (`TRI_NEAR`, `TRI_FAR`, `TRI_SKY`)? */
const drawnIn = (p: GlbPart, level: number) => p.on === undefined || (p.on & level) !== 0;

export interface BakeOptions {
  /** Leaves long windows whole when false (to compare with in tests and dev tools). */
  runs?: boolean;
  /**
   * The most triangles its skyline may have (a kit building: 1.3 times the one it takes the place of). Over it,
   * the parts that show least for what they cost are left out, its fittings before what gives it its shape.
   */
  skyline?: number;
  /** Leave the thin edges of a part's boards and steps out of its distant versions (a kit building). */
  plain?: boolean;
  /** Filled with each part's triangles near, far and on the skyline, and its surface (dev tools). */
  tally?: Map<GlbPart, [near: number, far: number, sky: number, area: number]>;
}

/**
 * The parts to give back to a skyline with `spare` triangles left, for what they fill of the building's outline seen
 * from in front and from beside it (in half metres). `cost`: 0 for a part that is there already, −1 for one that
 * can't be given back.
 */
function outlineParts(
  boxes: readonly ReturnType<typeof emptyBox>[],
  cost: readonly number[],
  ground: readonly boolean[],
  spare: number,
): number[] {
  const seen = [new Set<number>(), new Set<number>()] as const;
  const cells = (pi: number, view: 0 | 1): number[] => {
    const [b, k] = [boxes[pi]!, view * 2];
    const out: number[] = [];
    for (let y = Math.max(1, Math.round(b.min[1]! * 2)); y < Math.round(b.max[1]! * 2); y++)
      for (let x = Math.round(b.min[k]! * 2); x < Math.round(b.max[k]! * 2); x++)
        out.push(y * 4096 + x + 2048);
    return out;
  };
  const views = [0, 1] as const;
  const left: number[] = [];
  boxes.forEach((_, pi) => {
    if (ground[pi] || cost[pi]! < 0) return;
    if (cost[pi]) left.push(pi);
    else for (const v of views) for (const c of cells(pi, v)) seen[v].add(c);
  });
  const fills = (pi: number) =>
    Math.max(...views.map((v) => cells(pi, v).reduce((n, c) => (seen[v].has(c) ? n : n + 1), 0)));
  const back: number[] = [];
  for (;;) {
    // (At least a square metre of it, and a quarter of that for each triangle.)
    let best = -1;
    let most = 0.999;
    for (const pi of left) {
      const n = cost[pi]! <= spare ? fills(pi) : 0;
      if (n >= 4 && n / cost[pi]! > most) [best, most] = [pi, n / cost[pi]!];
    }
    if (best < 0) return back;
    back.push(best);
    left.splice(left.indexOf(best), 1);
    spare -= cost[best]!;
    for (const v of views) for (const c of cells(best, v)) seen[v].add(c);
  }
}

/**
 * What a triangle of a kit building must show for itself in the distant versions (m² of the flat face it is part
 * of). The edge of a shutter, the riser of a course of tiles or the top of a post takes as many as a window does,
 * for less than a pixel.
 */
const WORTH = 0.05;
/** … and on the skyline, where a pixel is a good part of that; not of what lights at night or makes its outline. */
const WORTH_SKY = 1;
const WORTH_WHOLE = 0.5;
const STAYS = new Set(['glass', 'shop_glass', 'wall', 'wall_alt', 'roof']);

/**
 * Per triangle of a part: the versions (`TRI_FAR`, `TRI_SKY`) it is left out of, for its face shows too little. And
 * where all of a part shows too little for the skyline, `TRI_NEAR`: not one of its broadest faces, which are what is
 * drawn of it if it has a place there all the same (a shutter's front).
 */
function littleFaces(tris: ArrayLike<number>, stays: boolean): Uint8Array | null {
  const n = tris.length / 9;
  const faces = new Map<number, { area: number; of: number[] }>();
  for (let t = 0; t < n; t++) {
    const a = t * 9;
    const [ax, ay, az] = [tris[a]!, tris[a + 1]!, tris[a + 2]!];
    const [ux, uy, uz] = [tris[a + 3]! - ax, tris[a + 4]! - ay, tris[a + 5]! - az];
    const [vx, vy, vz] = [tris[a + 6]! - ax, tris[a + 7]! - ay, tris[a + 8]! - az];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const l = hypot(cx, cy, cz);
    if (l < 1e-9) continue;
    const d = (cx * ax + cy * ay + cz * az) / l;
    // (Its plane as one number: the way it faces, a two hundredth each way, and how far out it lies.)
    const facing =
      ((Math.round((cx / l) * 200) + 200) * 401 + Math.round((cy / l) * 200) + 200) * 401 +
      Math.round((cz / l) * 200) +
      200;
    const key = facing * 0x1000000 + Math.round(d * 200) + 0x800000;
    let f = faces.get(key);
    if (!f) faces.set(key, (f = { area: 0, of: [] }));
    f.area += l / 2;
    f.of.push(t);
  }
  let out: Uint8Array | null = null;
  const leave = (f: { of: number[] }, level: number) => {
    out ??= new Uint8Array(n);
    for (const t of f.of) out[t]! |= level;
  };
  const all = [...faces.values()];
  const shows = (f: { area: number; of: number[] }) => f.area / f.of.length;
  for (const f of all) if (shows(f) < WORTH) leave(f, TRI_FAR | (stays ? TRI_SKY : 0));
  if (stays) return out;
  // On the skyline a slab does without its edges; what is much of it small faces (a duck, a claw) is there whole,
  // or, where they are very small, only if its outline asks for it: never with holes in it.
  const sum = (of: typeof all) => of.reduce((a, f) => a + f.area, 0);
  const slab = sum(all.filter((f) => shows(f) >= WORTH_SKY)) > sum(all) * 0.8;
  if (slab || sum(all) / n < WORTH_WHOLE)
    for (const f of all) if (!slab || shows(f) < WORTH_SKY) leave(f, TRI_SKY);
  if (!slab && out) {
    const most = Math.max(...all.map((f) => f.area));
    for (const f of all) if (f.area < most / 2) leave(f, TRI_NEAR);
  }
  return out;
}
/** A lawn's green, as a part's colour is given. */
const GRASS = [0.1, 0.25, 0.03] as const;

type Colour = readonly [number, number, number];
/** How differently two colours look (0 to about 1.7). */
const apart = (a: Colour, b: Colour) =>
  hypot(
    Math.sqrt(a[0]) - Math.sqrt(b[0]),
    Math.sqrt(a[1]) - Math.sqrt(b[1]),
    Math.sqrt(a[2]) - Math.sqrt(b[2]),
  );

/** … and one from the nearest of those around it. */
const tellsApart = (c: Colour, around: readonly Colour[]) => Math.min(...around.map((a) => apart(a, c)));

/** The colours of the largest of a building's walls and roofs. */
function mainColours(src: readonly GlbPart[], areas: readonly number[]): Colour[] {
  return (['wall', 'roof'] as const).flatMap((m) => {
    let most = -1;
    src.forEach((p, pi) => {
      if (p.material === m && (most < 0 || areas[pi]! > areas[most]!)) most = pi;
    });
    return most < 0 ? [] : [src[most]!.color];
  });
}

/** The parts that tell most from the colours around them for each triangle (`cost`; 0: not one of them), kind by kind. */
function tellingParts(
  parts: readonly { kind: string; colour: Colour; area: number; cost: number }[],
  around: readonly Colour[],
  spare: number,
): number[] {
  const kinds = new Map<string, { of: number[]; cost: number; tells: number }>();
  parts.forEach((p, pi) => {
    if (!p.cost) return;
    let k = kinds.get(p.kind);
    if (!k) kinds.set(p.kind, (k = { of: [], cost: 0, tells: 0 }));
    k.of.push(pi);
    k.cost += p.cost;
    k.tells += p.area * tellsApart(p.colour, around);
  });
  const out: number[] = [];
  for (const [, k] of [...kinds].sort(
    ([a, x], [b, y]) => y.tells / y.cost - x.tells / x.cost || (a < b ? -1 : 1),
  )) {
    if (k.cost > spare || k.tells / k.cost < TELLS_SKY) continue;
    out.push(...k.of);
    spare -= k.cost;
  }
  return out;
}
/** … and at least this much for each (m² times how far apart the colours are). */
const TELLS = 0.1;
/** … and on the skyline, where a building's budget settles the rest: a cornice, a band of white. */
const TELLS_SKY = 0.14;
/** … a slight thing, seen by its broad faces, counting for this much of itself: not every pot and post comes back. */
const SLIGHT = 0.2;
/** … and a field of colour that tells this much for each has a place before the rest is weighed. */
const TELLS_MOST = 0.3;
const FIELDS = new Set(['grass', 'paving', 'asphalt', 'water']);

export function bakeModel(file: GlbFile, report: BakeReport, options: BakeOptions = {}): BakedModel {
  const t = report.target;
  const fp = report.footprint;
  if (!t || !fp) throw new Error(`${report.id}: can't bake a model that failed its check`);

  const treeParts = new Set<GlbPart>(groupsNamed(file, PART.treeSpot).flat());
  const trees: number[] = [];
  for (const g of groupsNamed(file, PART.treeSpot)) {
    const b = boxOf(g);
    trees.push((b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2);
  }
  const stacks: number[] = [];
  for (const g of groupsNamed(file, PART.smokeStack)) {
    // (A kit's plainer stack for the skyline stands where the real one does.)
    const near = g.filter((p) => drawnIn(p, TRI_NEAR));
    if (!near.length) continue;
    const b = boxOf(near);
    stacks.push((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2);
  }

  // A part in a double-sided material that isn't a closed solid is a sheet seen from both sides
  // (a canopy, an open roof): the game draws one side of a triangle, so it gets both.
  // A closed part with faces wound inside out has them turned round (`orientFaces`).
  const kept = file.parts.filter((p) => !treeParts.has(p));
  const doubled = new Set<GlbPart>();
  const oriented = kept.map((p) => orientFaces(p.tris));
  const src = kept.map((p, i) => {
    const o = oriented[i]!;
    if (p.doubleSided && !o.closed) {
      const sheet = { ...p, tris: bothSides(p.tris) };
      doubled.add(sheet);
      return sheet;
    }
    if (o.turned) return { ...p, tris: o.tris };
    // War models (phase 5): an open part's odd faces too (a tyre stack's side, a drum's face).
    const q = report.war ? orientOpen(p.tris) : o;
    return q.turned ? { ...p, tris: q.tris } : p;
  });
  // The file's part each of those is (a doubled sheet or a part turned round is a copy).
  const original = new Map<GlbPart, GlbPart>(src.map((p, i) => [p, kept[i]!]));
  const boxes = src.map((p) => growBox(emptyBox(), p.tris));
  const solid = src.map((p, i) => isBox(p.tris, boxes[i]!));

  // Window units: every `window` group, every window_band, and every other pane that lights up.
  const unitOf = new Map<GlbPart, number>();
  const unitKinds: number[] = [];
  const isGlass = (p: GlbPart) => p.material === 'glass' || p.material === 'shop_glass';
  for (const g of groupsNamed(file, PART.window)) {
    const panes = g.filter(isGlass);
    if (!panes.length) continue;
    unitKinds.push(UNIT_WINDOW);
    for (const p of panes) unitOf.set(p, unitKinds.length);
  }
  for (const copy of src) {
    const p = original.get(copy)!;
    if (unitOf.has(p) || !isGlass(p)) continue;
    if (p.name === PART.windowBand) {
      unitKinds.push(UNIT_BAND);
      unitOf.set(p, unitKinds.length);
    } else if (p.name === PART.windowGlass) {
      unitKinds.push(UNIT_WINDOW);
      unitOf.set(p, unitKinds.length);
    } else if (!UNLIT_GLASS.test(p.name) && !p.path.some((n) => UNLIT_GLASS.test(n))) {
      unitKinds.push(
        SHOP_GLASS.test(p.name) || p.path.some((n) => SHOP_GLASS.test(n)) ? UNIT_SHOP : UNIT_GLOW,
      );
      unitOf.set(p, unitKinds.length);
    }
  }

  // Long windows are lit in runs: each run after the first a unit of its own kind, and the strips
  // between them one unit that never lights.
  const runs = new Map<number, Runs>();
  let mullion = 0;
  const partsOf = new Map<number, GlbPart[]>();
  for (const copy of src) {
    const u = unitOf.get(original.get(copy)!);
    if (u) partsOf.set(u, [...(partsOf.get(u) ?? []), copy]);
  }
  for (const [u, parts] of partsOf) {
    const kind = unitKinds[u - 1]!;
    if (options.runs === false || (kind !== UNIT_WINDOW && kind !== UNIT_BAND)) continue;
    const { facing, tx, tz } = runDirection(parts);
    let s0 = Infinity;
    let s1 = -Infinity;
    for (const p of parts)
      for (let i = 0; i < p.tris.length; i += 3) {
        const s = p.tris[i]! * tx + p.tris[i + 2]! * tz;
        s0 = Math.min(s0, s);
        s1 = Math.max(s1, s);
      }
    const len = s1 - s0;
    if (len <= RUN_SPLIT) continue;
    const n = Math.max(2, Math.round(len / RUN_LENGTH));
    const w = (len - (n - 1) * MULLION) / n;
    const near: Span[] = [];
    const sky: Span[] = [];
    for (let k = 0; k < n; k++) {
      const from = s0 + k * (w + MULLION);
      let unitK = u;
      if (k > 0) {
        unitKinds.push(kind);
        unitK = unitKinds.length;
      }
      const first = k === 0;
      const last = k === n - 1;
      near.push({ from: first ? -Infinity : from, to: last ? Infinity : from + w, unit: unitK });
      sky.push({
        from: first ? -Infinity : from - MULLION / 2,
        to: last ? Infinity : from + w + MULLION / 2,
        unit: unitK,
      });
      if (!last) {
        if (!mullion) {
          unitKinds.push(UNIT_DARK);
          mullion = unitKinds.length;
        }
        near.push({ from: from + w, to: from + w + MULLION, unit: mullion });
      }
    }
    runs.set(u, { tx, tz, facing, near, sky });
  }

  // Its size is what stands there close up.
  const whole = src.filter((p) => drawnIn(p, TRI_NEAR));
  const walls = whole.filter((p) => p.material === 'wall' || p.material === 'wall_alt');
  const wb = walls.length ? boxOf(walls) : null;
  const party =
    t.kind === 'zoned' &&
    !!wb &&
    Math.abs(wb.max[0] - fp.w / 2) < 0.05 &&
    Math.abs(wb.min[0] + fp.w / 2) < 0.05;
  const all = boxOf(whole);

  const pos: number[] = [];
  const role: number[] = [];
  const group: number[] = [];
  const flags: number[] = [];
  const unit: number[] = [];
  /** Per triangle, which of the framed windows it is (`BakedModel.rims`), and those. */
  const rim: number[] = [];
  const rims: number[][] = [];
  const rimOf = new Map<GlbPart, number>();
  /** Per triangle, which of its turns it goes round with (`BakedModel.turns`), and those, each once. */
  const turn: number[] = [];
  const turns: Turn[] = [];
  const turnNumber = turnList(turns);
  const colors: Record<number, [number, number, number]> = {};
  /** Colours of pieces' own (`BakedModel.own`), and which each triangle wears. */
  const owns: [number, number, number][] = [];
  const own: number[] = [];
  const ownOf = (c: GlbPart['own']): number => {
    if (!c) return 0;
    const had = owns.findIndex((o) => o.every((v, k) => v === c[k]));
    return had >= 0 ? had + 1 : owns.push(c);
  };

  // Each part's surface as seen from one side: a sheet's area, half a closed solid's.
  const areas = kept.map((p, pi) => {
    let a = 0;
    const tr = p.tris;
    for (let i = 0; i < tr.length; i += 9) {
      const ux = tr[i + 3]! - tr[i]!;
      const uy = tr[i + 4]! - tr[i + 1]!;
      const uz = tr[i + 5]! - tr[i + 2]!;
      const vx = tr[i + 6]! - tr[i]!;
      const vy = tr[i + 7]! - tr[i + 1]!;
      const vz = tr[i + 8]! - tr[i + 2]!;
      a += hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    }
    return oriented[pi]!.closed ? a / 2 : a;
  });
  // What each part is, and whether the far and the skyline versions keep it.
  // How much a kit building's small parts tell for each triangle: a red flower box as much as a window does.
  const around = options.plain ? [...mainColours(src, areas), GRASS] : [];
  const tells = (p: GlbPart, pi: number) =>
    options.plain ? (areas[pi]! * tellsApart(p.color, around)) / (p.tris.length / 9) : 0;
  const edges = src.map((p) =>
    options.plain && !p.sure ? littleFaces(p.tris, STAYS.has(p.material)) : null,
  );
  const info = src.map((p, pi) => {
    const b = boxes[pi]!;
    const ext = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]] as const;
    // How big the part looks face on: its second-largest dimension; for a slanting bar or sheet
    // (a fire escape's flight), whose box is mostly air, its area over its length.
    const [largest, boxSecond] = [...ext].sort((x, y) => y - x) as [number, number, number];
    const second = Math.min(boxSecond, areas[pi]! / Math.max(largest, 1e-6));
    const ground = onGround(p, b);
    const u = unitOf.get(original.get(p)!) ?? 0;
    // (A kit building's courses of tiles are a third of what tells its roof.)
    const fitting =
      (FAR_DROP.test(p.name) && !(options.plain && p.name === 'tile')) ||
      p.path.some((n) => FAR_DROP.test(n));
    // A window's frame stays in the distant versions as its outward face, or the wall would
    // read darker (a brick tenement's white frames are a quarter of its brightness).
    const frame = p.name === 'window_frame' && solid[pi]!;
    const keeps = (level: number, k: typeof FAR_KEEP) =>
      drawnIn(p, level) &&
      !spareOnly(p) &&
      (((p.sure ?? 0) & level) !== 0 ||
        (level === TRI_FAR && !ground && tells(p, pi) >= TELLS) ||
        (u > 0 || frame
          ? second >= k.pane
          : ground
            ? // Flat on the ground: big patches, and long lines (a pitch's touchlines, a runway's).
              second >= k.ground || (!fitting && largest >= k.line && second >= k.thin)
            : !fitting &&
              (second >= k.part ||
                (largest >= k.long && second >= k.thin) ||
                (largest * second >= k.sheet && second >= k.thin))));
    return { ext, ground, u, frame, fitting, keep: [keeps(TRI_FAR, FAR_KEEP), keeps(TRI_SKY, SKY_KEEP)] };
  });
  /** Parts too small in all their faces for the skyline, and those of them drawn there all the same, by the broadest. */
  const slight = edges.map((e) => !!e && e.every((b) => b & TRI_SKY));
  const broad = new Set<number>();
  /** Parts drawn on the skyline with all their little faces: its largest, what holds one up, and what fills its outline. */
  const outlined = new Set<number>();
  // Whatever holds up a part that stays, stays: legs under a water tank, posts under a canopy.
  for (const level of [0, 1])
    for (let pass = 0; pass < 2; pass++)
      src.forEach((p, pi) => {
        const me = info[pi]!;
        if (!drawnIn(p, level ? TRI_SKY : TRI_FAR) || spareOnly(p)) return;
        if (me.keep[level] || me.u > 0 || me.ground || me.fitting || me.ext[1] < 1) return;
        const b = boxes[pi]!;
        const cx = (b.min[0] + b.max[0]) / 2;
        const cz = (b.min[2] + b.max[2]) / 2;
        me.keep[level] = src.some((_, o) => {
          if (o === pi || !info[o]!.keep[level]) return false;
          const k = boxes[o]!;
          // It reaches the part's underside from well below (and may run on past it: the posts
          // at the corners of a tower's crown).
          return (
            b.max[1] > k.min[1] - 0.4 &&
            b.max[1] < k.max[1] + 1.5 &&
            k.min[1] > b.min[1] + 0.5 &&
            cx > k.min[0] - 0.2 &&
            cx < k.max[0] + 0.2 &&
            cz > k.min[2] - 0.2 &&
            cz < k.max[2] + 0.2
          );
        });
        if (level && me.keep[1]) outlined.add(pi);
      });

  // The model's own ground, clear of the lot base the game draws under it (GROUND_FLOOR).
  const lift = groundLift(kept);
  /** Triangles each part has on the skyline. */
  const skyOf = src.map(() => 0);
  const standing = src.reduce(
    (sum, _, pi) => (info[pi]!.keep[1] && !info[pi]!.ground ? sum + areas[pi]! : sum),
    0,
  );
  src.forEach((_, pi) => {
    if (areas[pi]! > standing / 6) outlined.add(pi);
  });
  const farOf = src.map(() => 0);
  /** … and would have there if it were kept: without the little faces at its edges, which are only drawn nearer. */
  const wouldOf = src.map(() => 0);
  // The solid boxes that could hide any of a part's faces: those it touches.
  const overs = src.map((p, pi) => {
    const mine = boxes[pi]!;
    const over: number[] = [];
    for (let o = 0; o < src.length; o++) {
      // (Nothing hides what turns, nor is hidden by it: it moves out of the way.)
      if (o === pi || !solid[o] || p.turn || src[o]!.turn) continue;
      const ob = boxes[o]!;
      let meets = true;
      for (let k = 0; k < 3 && meets; k++)
        meets = mine.min[k]! <= ob.max[k]! + REACH && mine.max[k]! >= ob.min[k]! - REACH;
      if (meets) over.push(o);
    }
    return over;
  });
  /**
   * What each part gives, and what that was made for (`madeFor`): fitting a skyline to its budget asks for the whole
   * building again and again with a part or two changed, and the rest are as they were.
   */
  const drawn: { by: string; pos: number[]; flags: number[]; unit: number[] }[] = [];
  const stands = (pi: number) => (info[pi]!.keep[0] ? 1 : 0) + (info[pi]!.keep[1] ? 2 : 0);
  /** All that changes between one time and the next of what a part's triangles come from. */
  const madeFor = (pi: number) => {
    let by = `${stands(pi) + (outlined.has(pi) ? 4 : 0) + (broad.has(pi) ? 8 : 0)}:`;
    for (const o of overs[pi]!) by += stands(o);
    return by;
  };
  const emit = (p: GlbPart, pi: number) => {
    const by = madeFor(pi);
    if (drawn[pi]?.by === by) return;
    const pos: number[] = [];
    const flags: number[] = [];
    const unit: number[] = [];
    drawn[pi] = { by, pos, flags, unit };
    skyOf[pi] = farOf[pi] = wouldOf[pi] = 0;
    const r = ROLE_INDEX.get(p.material) ?? 0;
    colors[r] ??= p.color;
    ownOf(p.own);
    if (p.rim && !rimOf.has(p)) {
      // (A window in a frame of its own colour says so at the end of its row.)
      const framed = ownOf(p.rim.own);
      const row = [ROLE_INDEX.get(p.rim.role) ?? 0, ...p.rim.at.map((v) => Math.round(v * 1e4) / 1e4)];
      rimOf.set(p, rims.push(framed ? [...row, framed] : row));
    }
    const { ext, ground, u, frame } = info[pi]!;
    const [farPart, skyPart] = info[pi]!.keep as [boolean, boolean];
    // Which way a pane faces: its thinnest direction.
    const thin = ext[0] <= ext[1] && ext[0] <= ext[2] ? 0 : ext[2] <= ext[1] ? 2 : 1;
    turnNumber(p.turn);
    const tally = options.tally && ([0, 0, 0, areas[pi]!] as [number, number, number, number]);
    if (tally) options.tally!.set(p, tally);
    const put = (v: ArrayLike<number>, at: number, f: number, un: number) => {
      for (let k = 0; k < 9; k++) pos.push(v[at + k]! + (k % 3 === 1 && ground ? lift : 0));
      flags.push(f);
      unit.push(un);
      if (f & TRI_SKY) skyOf[pi]!++;
      if (f & TRI_FAR) farOf[pi]!++;
      if (tally) for (const [k, l] of LEVELS) if (f & l) tally[k]++;
    };
    const near = drawnIn(p, TRI_NEAR);
    const edge = edges[pi];
    const over = overs[pi]!;
    // A long window's faces, kept to cut into its runs once the part is done.
    const cut = runs.get(u);
    const pending: { v: number[]; f: number; n: [number, number, number] }[] = [];

    const tr = p.tris;
    for (let i = 0; i < tr.length; i += 9) {
      const ax = tr[i]!;
      const ay = tr[i + 1]!;
      const az = tr[i + 2]!;
      const ux = tr[i + 3]! - ax;
      const uy = tr[i + 4]! - ay;
      const uz = tr[i + 5]! - az;
      const vx = tr[i + 6]! - ax;
      const vy = tr[i + 7]! - ay;
      const vz = tr[i + 8]! - az;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const l = hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      // Hidden faces: the space just outside the face is inside another part that is a solid
      // box (a wall's foot on the lawn slab, a window frame's back in the wall). A distant
      // version that leaves that box out shows the face again.
      const cy = (ay + tr[i + 4]! + tr[i + 7]!) / 3;
      const covered = [false, false, false];
      for (const o of over) {
        const keep = info[o]!.keep;
        if (covered[0] && (covered[1] || !keep[0]) && (covered[2] || !keep[1])) continue;
        const ob = boxes[o]!;
        let inside = true;
        for (let k = 0; k < 9 && inside; k += 3) {
          const qx = tr[i + k]! + nx * 0.02;
          const qy = tr[i + k + 1]! + ny * 0.02;
          const qz = tr[i + k + 2]! + nz * 0.02;
          inside =
            qx >= ob.min[0] - EPS &&
            qx <= ob.max[0] + EPS &&
            qy >= ob.min[1] - EPS &&
            qy <= ob.max[1] + EPS &&
            qz >= ob.min[2] - EPS &&
            qz <= ob.max[2] + EPS;
        }
        if (!inside) continue;
        if (drawnIn(src[o]!, TRI_NEAR)) covered[0] = true;
        if (keep[0]) covered[1] = true;
        if (keep[1]) covered[2] = true;
      }
      // Faces on the ground looking down are never seen either.
      if (ny < -0.99 && cy < 0.02) continue;
      let f = covered[0] || !near ? 0 : TRI_NEAR;
      // Faces looking down stay in the distant versions: they show from a low camera (a deck
      // on a tower, the back of a solar panel), and they are what casts a part's shadow (the
      // shadow pass draws the faces turned away from the sun). Only those at the ground go.
      if (ny > -0.97 || cy > 0.5) {
        // Distant panes are flat panels: only the faces that look out of (or into) the wall; a
        // glazed room (a lobby standing out of its building) keeps its walls. Distant ground is
        // its top alone.
        const nThin = thin === 0 ? nx : thin === 1 ? ny : nz;
        const pane =
          frame || (u > 0 && solid[pi] && unitKinds[u - 1] !== UNIT_GLOW && ext[thin]! <= PANE_DEPTH);
        if ((!pane || Math.abs(nThin) > 0.7) && (!ground || ny > 0.5)) {
          if (farPart && !covered[1] && !(edge && edge[i / 9]! & TRI_FAR)) f |= TRI_FAR;
          if (!covered[1] && !(edge && edge[i / 9]! & (slight[pi] ? TRI_NEAR : TRI_SKY))) wouldOf[pi]!++;
          if (
            skyPart &&
            !covered[2] &&
            !(edge && !outlined.has(pi) && edge[i / 9]! & (broad.has(pi) ? TRI_NEAR : TRI_SKY))
          )
            f |= TRI_SKY;
        }
      }
      if (!f) continue;
      if (ground) f |= TRI_GROUND;
      if (doubled.has(p)) f |= TRI_TWO_SIDED;
      if (party) {
        // What the neighbour in a row hides: whatever lies within 20 cm of the party line, but
        // not a wall set back from it and looking out (the gap between two would show).
        const edge = fp.w / 2;
        const xs = [ax, tr[i + 3]!, tr[i + 6]!];
        if (xs.every((x) => x >= edge - 0.2) && !(nx > 0.5 && Math.max(...xs) < edge - 0.01))
          f |= TRI_PARTY_POS;
        if (xs.every((x) => x <= -edge + 0.2) && !(nx < -0.5 && Math.min(...xs) > -edge + 0.01))
          f |= TRI_PARTY_NEG;
      }
      if (cut) pending.push({ v: Array.from(tr.subarray(i, i + 9)), f, n: [nx, ny, nz] });
      else put(tr, i, f, u);
    }
    if (!cut) return;
    // The faces it looks out of are cut into its spans (near and far with the unlit strips between
    // runs, in the skyline the runs alone), and the pieces of one plane in one span joined again.
    // Its edges (a band's top and bottom) light with the run they lie in, or stay unlit where they
    // run past one.
    const pieces = new Map<
      string,
      { unit: number; f: number; n: [number, number, number]; polys: number[][] }
    >();
    const [fx, fy, fz] = cut.facing;
    for (const { v, f, n } of pending) {
      if (Math.abs(n[0] * fx + n[1] * fy + n[2] * fz) < 0.7) {
        const s = [0, 3, 6].map((k) => v[k]! * cut.tx + v[k + 2]! * cut.tz);
        const [lo, hi] = [Math.min(...s), Math.max(...s)];
        const in1 = cut.near.find((sp) => lo >= sp.from - 1e-4 && hi <= sp.to + 1e-4);
        put(v, 0, f, in1 ? in1.unit : mullion);
        continue;
      }
      const plane = `${n.map((c) => Math.round(c * 1e4)).join(',')}|${Math.round((n[0] * v[0]! + n[1] * v[1]! + n[2] * v[2]!) * 1e3)}`;
      for (const [spans, lf] of [
        [cut.near, f & (TRI_NEAR | TRI_FAR) ? f & ~TRI_SKY : 0],
        [cut.sky, f & TRI_SKY ? f & ~(TRI_NEAR | TRI_FAR) : 0],
      ] as const) {
        if (!lf) continue;
        spans.forEach((sp, k) => {
          const poly = clipSpan(v, cut.tx, cut.tz, sp.from, sp.to);
          if (!poly.length) return;
          const key = `${lf}|${k}|${plane}`;
          let e = pieces.get(key);
          if (!e) pieces.set(key, (e = { unit: sp.unit, f: lf, n, polys: [] }));
          e.polys.push(poly);
        });
      }
    }
    const t = new Float64Array(9);
    for (const e of pieces.values())
      for (const poly of mergePieces(e.polys, ...e.n))
        for (let k = 1; k + 1 < poly.length / 3; k++) {
          t.set(poly.slice(0, 3), 0);
          t.set(poly.slice(k * 3, k * 3 + 6), 3);
          // Leave out the slivers a cut along an edge leaves.
          const ux = t[3]! - t[0]!;
          const uy = t[4]! - t[1]!;
          const uz = t[5]! - t[2]!;
          const vx = t[6]! - t[0]!;
          const vy = t[7]! - t[1]!;
          const vz = t[8]! - t[2]!;
          if (hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 2e-6) continue;
          put(t, 0, e.f, e.unit);
        }
  };
  src.forEach(emit);
  const skyline = () => skyOf.reduce((s, n) => s + n, 0);
  // (After each change: a part gone may uncover a face of another, or leave what it carried behind.)
  const again = () => src.forEach(emit);
  /** Windows of a kind on one side of the building come and go together. */
  const kindOf = (pi: number) => {
    const [{ ext }, { min }, p] = [info[pi]!, boxes[pi]!, src[pi]!];
    const side = ext[0] < ext[2] ? (min[0] > 0 ? 'right' : 'left') : min[2] > 0 ? 'back' : 'front';
    return `${p.name}|${p.material}|${side}`;
  };
  /** What was put back to fill its budget, and what it can't do without there. */
  const added: number[] = [];
  const fixed = new Set<number>();
  if (options.skyline !== undefined && skyline() > options.skyline) {
    // Over its budget: the parts that show least for what they cost go first. Fittings before what gives it its
    // shape, that before its lights; never the largest of its walls, the largest of its roofs, or what is tallest,
    // nor any part that is a sixth of all there is to see (a wing, a drum, a shop's giant fish) or that makes its
    // outline from above: a building all of such parts stays over.
    const shape = (p: GlbPart, pi: number) =>
      p.material === 'wall' ||
      p.material === 'wall_alt' ||
      p.material === 'roof' ||
      ((p.sure ?? 0) & TRI_SKY) !== 0 ||
      info[pi]!.ground ||
      (solid[pi]! && info[pi]!.ext[1] >= SKY_KEEP.part);
    const most = (what: (p: GlbPart) => boolean, of: (pi: number) => number) =>
      src.reduce((m, p, pi) => (skyOf[pi] && what(p) && (m < 0 || of(pi) > of(m)) ? pi : m), -1);
    const kept = [
      most(
        (p) => p.material === 'wall' || p.material === 'wall_alt',
        (pi) => areas[pi]!,
      ),
      most(
        (p) => p.material === 'roof',
        (pi) => areas[pi]!,
      ),
      most(
        () => true,
        (pi) => boxes[pi]!.max[1],
      ),
    ];
    const all = src.reduce((s, _, pi) => (skyOf[pi] && !info[pi]!.ground ? s + areas[pi]! : s), 0);
    src.forEach((_, pi) => {
      if (skyOf[pi] && !info[pi]!.ground && areas[pi]! > all / 6) kept.push(pi);
    });
    for (const [end, k] of [
      ['min', 0],
      ['min', 2],
      ['max', 0],
      ['max', 2],
    ] as const) {
      const out = (pi: number) => (end === 'min' ? -boxes[pi]!.min[k]! : boxes[pi]!.max[k]!);
      const far = most((p) => !info[src.indexOf(p)]!.ground, out);
      if (far >= 0 && out(far) > Math.max(...kept.filter((pi) => pi >= 0).map(out)) + 0.5) kept.push(far);
    }
    // (A kit building's parts all go by what they show for what they cost, a row of windows of a kind at once: one
    // without a wall, half its roof or its water tank is worse off than one with fewer windows.)
    const turn = (pi: number) => (options.plain ? 0 : info[pi]!.u > 0 ? 2 : shape(src[pi]!, pi) ? 1 : 0);
    for (const pi of kept) fixed.add(pi);
    const least = src.flatMap((_, pi) => (skyOf[pi] && !kept.includes(pi) ? [pi] : []));
    const rows = new Map<string, [area: number, cost: number]>();
    const row = (pi: number) => (options.plain && info[pi]!.u > 0 ? kindOf(pi) : `${pi}`);
    for (const pi of least) {
      const r = rows.get(row(pi)) ?? [0, 0];
      rows.set(row(pi), [r[0] + areas[pi]!, r[1] + skyOf[pi]!]);
    }
    const shows = (pi: number) => rows.get(row(pi))![0] / rows.get(row(pi))![1];
    least.sort((a, b) => turn(a) - turn(b) || shows(a) - shows(b) || a - b);
    const gone: [part: number, cost: number][] = [];
    while (least.length && skyline() > options.skyline) {
      for (let over = skyline() - options.skyline; over > 0 && least.length;) {
        const pi = least.shift()!;
        info[pi]!.keep[1] = false;
        gone.push([pi, skyOf[pi]!]);
        over -= skyOf[pi]!;
      }
      again();
    }
    // The last to go may have been far dearer than what was wanted: whatever still fits comes back.
    for (const [pi, cost] of gone.reverse()) {
      if (skyline() + cost > options.skyline) continue;
      info[pi]!.keep[1] = true;
      again();
      if (skyline() <= options.skyline) continue;
      info[pi]!.keep[1] = false;
      again();
    }
  }

  if (options.skyline !== undefined && skyline() < options.skyline) {
    // Under it: what is left goes to its outline, the parts that fill most of it for what they cost.
    const back = outlineParts(
      boxes,
      src.map((p, pi) =>
        skyOf[pi] === p.tris.length / 9
          ? 0
          : drawnIn(p, TRI_SKY) && info[pi]!.u === 0 && !info[pi]!.fitting
            ? p.tris.length / 9 - skyOf[pi]!
            : skyOf[pi]
              ? 0
              : -1,
      ),
      src.map((_, pi) => info[pi]!.ground),
      options.skyline - skyline(),
    );
    for (const pi of back) {
      info[pi]!.keep[1] = true;
      outlined.add(pi);
      fixed.add(pi);
      added.push(pi);
    }
    if (back.length) again();
  }

  if (options.skyline !== undefined && options.plain) {
    // What costs next to nothing for all it tells (a path, a roof's deck) has a place, whatever has to make room.
    const worth = (pi: number) =>
      (areas[pi]! / Math.max(1, skyOf[pi]!)) *
      Math.max(info[pi]!.u > 0 ? 0 : 0.3, tellsApart(src[pi]!.color, around));
    const most = src.flatMap((p, pi) =>
      !skyOf[pi] &&
      FIELDS.has(p.material) &&
      p.tris.length <= 6 * 9 &&
      drawnIn(p, TRI_SKY) &&
      tells(p, pi) >= TELLS_MOST
        ? [pi]
        : [],
    );
    most.sort((a, b) => tells(src[b]!, b) - tells(src[a]!, a) || a - b);
    const least = src.flatMap((_, pi) => (skyOf[pi] && !fixed.has(pi) ? [pi] : []));
    least.sort((a, b) => worth(a) - worth(b) || a - b);
    let spare = options.skyline - skyline();
    for (const pi of most) {
      const cost = src[pi]!.tris.length / 9;
      const out: number[] = [];
      let room = spare;
      for (const o of least) {
        if (room >= cost || worth(o) * 2 > tells(src[pi]!, pi)) break;
        out.push(o);
        room += skyOf[o]!;
      }
      if (room < cost) continue;
      least.splice(0, out.length);
      for (const o of out) info[o]!.keep[1] = false;
      info[pi]!.keep[1] = true;
      added.push(pi);
      spare = room - cost;
    }
    if (most.length) again();
  }

  if (options.skyline !== undefined && skyline() < options.skyline) {
    // And then to what tells it at a glance from its wall and its roof, all of a kind together or none: its small
    // windows, the white round them, a cornice, a coloured door.
    // (Its windows first: they light at night. The white round a window only where its glass is there.)
    const homes = new Set<number>();
    for (const glass of [true, false]) {
      const back = tellingParts(
        src.map((p, pi) => {
          const { keep, u } = info[pi]!;
          const home = file.nodes[p.node]?.parent ?? -1;
          const card = p.name === 'window_card';
          const may =
            !skyOf[pi] &&
            (keep[0] === true || spareOnly(p)) &&
            (glass ? u > 0 && drawnIn(p, TRI_SKY) : u === 0 && (drawnIn(p, TRI_SKY) || !!p.room)) &&
            (!card || homes.has(home));
          return {
            kind: u || card ? kindOf(pi) : `${p.name}|${p.material}`,
            colour: p.color,
            area: areas[pi]! * (card ? 0.4 : slight[pi] ? SLIGHT : 1),
            cost: may ? (!slight[pi] && farOf[pi]) || wouldOf[pi]! : 0,
          };
        }),
        // (Glass is set in a wall, whatever the colour of the roof.)
        glass ? around.slice(0, 1) : around,
        Math.floor(options.skyline) - skyline(),
      );
      for (const pi of back) {
        info[pi]!.keep[1] = true;
        if (slight[pi]) broad.add(pi);
      }
      added.push(...back);
      if (back.length) again();
      src.forEach((p, pi) => {
        if (info[pi]!.u > 0 && skyOf[pi]) homes.add(file.nodes[p.node]?.parent ?? -1);
      });
      homes.delete(-1);
    }
  }

  if (options.skyline !== undefined && options.plain) {
    // What still found no room but tells twice as much as something that has a place (a terrace's coloured shutters,
    // against the rim of its roof) takes it, a kind at a time.
    const kinds = new Map<string, { of: number[]; cost: number; tells: number }>();
    src.forEach((p, pi) => {
      const { keep, u } = info[pi]!;
      if (skyOf[pi] || !wouldOf[pi] || u > 0 || p.name === 'window_card') return;
      if (!(keep[0] || spareOnly(p)) || !(drawnIn(p, TRI_SKY) || p.room)) return;
      const key = `${p.name}|${p.material}`;
      const k = kinds.get(key) ?? { of: [], cost: 0, tells: 0 };
      kinds.set(key, k);
      k.of.push(pi);
      k.cost += wouldOf[pi]!;
      k.tells += areas[pi]! * tellsApart(p.color, around);
    });
    const worth = (pi: number) =>
      (areas[pi]! / skyOf[pi]!) * Math.max(info[pi]!.u > 0 ? 0.3 : 0.15, tellsApart(src[pi]!.color, around));
    // (Never for a wall, a roof, or what stands up: that is its shape, or holds something.)
    const least = src.flatMap((p, pi) =>
      skyOf[pi] &&
      !fixed.has(pi) &&
      !info[pi]!.u &&
      !STAYS.has(p.material) &&
      ((p.sure ?? 0) & TRI_SKY) === 0 &&
      info[pi]!.ext[1] < 1
        ? [pi]
        : [],
    );
    least.sort((a, b) => worth(a) - worth(b) || a - b);
    let spare = options.skyline - skyline();
    let moved = false;
    for (const k of [...kinds.values()].sort(
      (a, b) => b.tells / b.cost - a.tells / a.cost || a.of[0]! - b.of[0]!,
    )) {
      const rate = k.tells / k.cost;
      if (rate < TELLS_SKY * 2) break;
      const out: number[] = [];
      let room = spare;
      for (const o of least) {
        if (room >= k.cost || worth(o) * 2 > rate) break;
        out.push(o);
        room += skyOf[o]!;
      }
      if (room < k.cost) continue;
      least.splice(0, out.length);
      for (const o of out) info[o]!.keep[1] = false;
      for (const pi of k.of) {
        info[pi]!.keep[1] = true;
        if (slight[pi]) broad.add(pi);
      }
      added.push(...k.of);
      spare = room - k.cost;
      moved = true;
    }
    if (moved) again();
  }

  if (options.skyline !== undefined) {
    // What is left with nothing near it gets what it stood on back, or goes with it: no hat of a water
    // tank over a tank that went.
    const within = (a: number, b: number, d: number) =>
      [0, 1, 2].every(
        (k) => boxes[a]!.min[k]! < boxes[b]!.max[k]! + d && boxes[a]!.max[k]! > boxes[b]!.min[k]! - d,
      );
    // (A part that goes may uncover more of another than it saved.)
    while (skyline() > options.skyline && added.length) {
      const pi = added.pop()!;
      info[pi]!.keep[1] = false;
      again();
    }
    const costs = (o: number) => farOf[o]! || src[o]!.tris.length / 9;
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      let spare = options.skyline - skyline();
      src.forEach((_, pi) => {
        if (!skyOf[pi] || boxes[pi]!.min[1] < 1) return;
        if (src.some((__, o) => o !== pi && skyOf[o]! > 0 && within(pi, o, 0.3))) return;
        // (What was only brought back goes again: a lamp's hat, without its post.)
        if (added.includes(pi)) {
          info[pi]!.keep[1] = false;
          changed = true;
          return;
        }
        const under = src
          .flatMap((p, o) =>
            o !== pi && drawnIn(p, TRI_SKY) && boxes[o]!.min[1] < boxes[pi]!.min[1] && within(pi, o, 0.2)
              ? [o]
              : [],
          )
          .sort((a, b) => areas[b]! - areas[a]!)[0];
        // (A roof whose posts are too thin to see stays.)
        if (under === undefined || areas[under]! <= areas[pi]! * 0.3) return;
        if (!info[under]!.keep[1] && costs(under) <= spare) {
          info[under]!.keep[1] = true;
          added.push(under);
          spare -= costs(under);
        } else info[pi]!.keep[1] = false;
        changed = true;
      });
      if (!changed) break;
      again();
    }
  }

  // All of them, part by part.
  src.forEach((p, pi) => {
    const d = drawn[pi]!;
    const r = ROLE_INDEX.get(p.material) ?? 0;
    const driven = DRIVEN_GROUPS.findIndex((g) => under(p, g)) + 1;
    const [wears, turning, framed] = [ownOf(p.own), turnNumber(p.turn), rimOf.get(p) ?? 0];
    for (const v of d.pos) pos.push(v);
    d.flags.forEach((f, k) => {
      role.push(r);
      group.push(driven);
      own.push(wears);
      flags.push(f);
      unit.push(d.unit[k]!);
      rim.push(framed);
      turn.push(turning);
    });
  });

  // Weld equal corners so the shipped data is small; normals are rebuilt from the winding.
  const { index, unique } = weld(pos);

  // Civic sites: what is built on, a bit per square metre (a part's whole bounding box counts),
  // and what is kept clear.
  const cols = Math.ceil(fp.w);
  const rows = Math.ceil(fp.d);
  const occupied = new Uint8Array(t.kind === 'civic' ? Math.ceil((cols * rows) / 8) : 0);
  const approach = new Uint8Array(occupied.length);
  if (t.kind === 'civic') {
    const mark = (x0: number, z0: number, x1: number, z1: number, into = occupied) => {
      const c0 = Math.max(0, Math.floor(x0 + fp.w / 2));
      const c1 = Math.min(cols - 1, Math.floor(x1 + fp.w / 2 - 1e-6));
      const r0 = Math.max(0, Math.floor(z0 + fp.d / 2));
      const r1 = Math.min(rows - 1, Math.floor(z1 + fp.d / 2 - 1e-6));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) into[(r * cols + c) >> 3]! |= 1 << ((r * cols + c) & 7);
    };
    src.forEach((p, pi) => {
      const b = boxes[pi]!;
      if (!drawnIn(p, TRI_NEAR)) return;
      // Buildings and machinery; an annex may stand on a hedge, a kerb or a low wall.
      if (b.max[1] > 2.2 && !info[pi]!.ground) mark(b.min[0], b.min[2], b.max[0], b.max[2]);
    });
    for (let i = 0; i < trees.length; i += 3)
      mark(trees[i]! - 1, trees[i + 2]! - 1, trees[i]! + 1, trees[i + 2]! + 1);
    // Roads in.
    src.forEach((p, pi) => {
      const b = boxes[pi]!;
      if (info[pi]!.ground && KEEP_CLEAR.test(p.name)) mark(b.min[0], b.min[2], b.max[0], b.max[2], approach);
    });
    // The approach to each door: a strip as wide as it, out from the wall it is set in.
    const inWall = (x: number, y: number, z: number) =>
      src.some((q, qi) => {
        const k = boxes[qi]!;
        return (
          !DOORWAY.test(q.name) &&
          (q.material === 'wall' || q.material === 'wall_alt') &&
          x > k.min[0] &&
          x < k.max[0] &&
          y > k.min[1] &&
          y < k.max[1] &&
          z > k.min[2] &&
          z < k.max[2]
        );
      });
    src.forEach((p, pi) => {
      if (!DOORWAY.test(p.name)) return;
      const b = boxes[pi]!;
      const along = b.max[0] - b.min[0] < b.max[2] - b.min[2] ? 0 : 2;
      const cx = (b.min[0] + b.max[0]) / 2;
      const cz = (b.min[2] + b.max[2]) / 2;
      const y = b.min[1] + 1;
      const reach = p.name === 'garage_door' ? 9 : 6;
      for (const dir of [-1, 1]) {
        // Out on the side that isn't wall (both, if the door isn't in a wall).
        if (along === 0 ? inWall(cx + dir * 0.6, y, cz) : inWall(cx, y, cz + dir * 0.6)) continue;
        const face = dir > 0 ? b.max[along]! : b.min[along]!;
        const [lo, hi] = dir > 0 ? [face, face + reach] : [face - reach, face];
        if (along === 0) mark(lo, b.min[2] - 0.5, hi, b.max[2] + 0.5, approach);
        else mark(b.min[0] - 0.5, lo, b.max[0] + 0.5, hi, approach);
      }
    });
  }

  const pits = report.war ? pitsOf(kept) : [];

  return {
    id: report.id,
    kind: t.kind,
    def: t.def,
    design: t.design,
    w: fp.w,
    d: fp.d,
    h: all.max[1],
    over: {
      front: Math.max(0, -fp.d / 2 - all.min[2]),
      back: Math.max(0, all.max[2] - fp.d / 2),
      side: Math.max(0, all.max[0] - fp.w / 2, -fp.w / 2 - all.min[0]),
    },
    party,
    positions: new Float32Array(unique),
    index,
    triRole: Uint8Array.from(role),
    triFlags: Uint8Array.from(flags),
    triUnit: Uint16Array.from(unit),
    triGroup: Uint8Array.from(group),
    ...(rims.length ? { rims, triRim: Uint16Array.from(rim) } : {}),
    ...(turns.length ? { turns, triTurn: Uint8Array.from(turn) } : {}),
    colors,
    ...(owns.length ? { own: owns, triOwn: Uint8Array.from(own) } : {}),
    units: Uint8Array.from(unitKinds),
    occupied,
    approach,
    trees,
    stacks,
    // Only war buildings dig below ground: every other model's file stays as it was.
    ...(pits.length ? { pits } : {}),
    counts: {
      file: report.triangles,
      near: flags.filter((f) => f & TRI_NEAR).length,
      far: flags.filter((f) => f & TRI_FAR).length,
      sky: flags.filter((f) => f & TRI_SKY).length,
    },
  };
}
