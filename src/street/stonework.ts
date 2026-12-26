import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  RepeatWrapping,
} from 'three';
import type { ModelData } from '../render/assets/builder';
import type { CityPlace, NearBuilding } from './cityPlace';

/** A lot's plinth goes this far down into the hill (m): that is what tells its sides from a building's walls. */
const DEEP = -4.5;
/** Lower than this a side is a step, and stays plain (m). */
const TALL = 0.45;
/** It is laid a metre at a time, so far in front of the plinth's own side (m). */
const RUN = 1;
const OUT = 0.015;
/** The stones along its top: how far they stand out, how far they reach back, and how thick they are (m). */
const TOP = { out: 0.07, back: 0.24, thick: 0.1, step: 0.035 };
/** Metres to a turn of the picture: four courses high. */
const SIZE = 2;
/** The share of a tall wall that ivy hangs from, how tall it has to be (m), and how many leaves a clump has. */
const IVY = { share: 0.15, tall: 0.9, leaves: 46 };

const STONE = new Color('#cfc6b4');
const CAP = new Color('#e2dac9');
const GREENS = ['#3f8f3a', '#56a644', '#6fbb4e'].map((c) => new Color(c));

const hash = (a: number, b: number) => {
  const h = Math.imul(a ^ Math.imul(b, 0x27d4eb2d), 0x165667b1);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};

/** One side of a plinth in its design's own metres: from a to b along its top, and which way it faces. */
export interface Side {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  top: number;
  nx: number;
  nz: number;
}
const known = new WeakMap<ModelData, Side[]>();
export function sidesOf(m: ModelData): Side[] {
  let sides = known.get(m);
  if (sides) return sides;
  known.set(m, (sides = []));
  const { pos, nrm } = m;
  for (let i = 0; i + 8 < pos.length; i += 9) {
    if (Math.abs(nrm[i + 1]!) > 0.05) continue;
    const ys = [pos[i + 1]!, pos[i + 4]!, pos[i + 7]!];
    // (Two triangles to a side; the one with two corners up has the whole of its top.)
    const up = [0, 1, 2].filter((k) => ys[k]! > DEEP);
    if (up.length !== 2 || ys.every((y) => y > DEEP)) continue;
    const [a, b] = [i + up[0]! * 3, i + up[1]! * 3];
    if (Math.abs(pos[a + 1]! - pos[b + 1]!) > 0.01) continue;
    sides.push({
      ax: pos[a]!,
      az: pos[a + 2]!,
      bx: pos[b]!,
      bz: pos[b + 2]!,
      top: pos[a + 1]!,
      nx: nrm[i]!,
      nz: nrm[i + 2]!,
    });
  }
  return sides;
}

/** Corners as they are laid: where, facing, colour, and (the courses) where on the picture. */
interface Laid {
  courses: number[];
  rest: number[];
}

/** One building's plinth dressed where it stands out of the hill. */
function dress(place: CityPlace, b: NearBuilding): Laid {
  const out: Laid = { courses: [], rest: [] };
  const { standing } = b;
  const tint = new Color();
  sidesOf(b.model).forEach((s, side) => {
    const a = standing.out(s.ax, s.az);
    const e = standing.out(s.bx, s.bz);
    const f = standing.out(s.ax + s.nx, s.az + s.nz);
    const [nx, nz] = [f.x - a.x, f.z - a.z];
    const long = Math.hypot(e.x - a.x, e.z - a.z);
    const n = Math.max(1, Math.round(long / RUN));
    const [ux, uz] = [(e.x - a.x) / long, (e.z - a.z) / long];
    // The stones face outwards whichever way round the design has its corners.
    const flip = ux * nz - uz * nx < 0;
    const foot = (t: number) => {
      const x = a.x + ux * t + nx * 0.25;
      const z = a.z + uz * t + nz * 0.25;
      return place.floor(x, z, standing.at.y + s.top + 0.4) ?? standing.at.y - 1.5;
    };
    /** What the lot's ground is along its edge: the top of the design's own paving, not of the plinth under it. */
    const lawn = (t: number) => {
      const y = standing.at.y + s.top;
      const h = standing.floor(a.x + ux * t - nx * 0.1, a.z + uz * t - nz * 0.1, y + 0.32);
      return Math.max(y, h);
    };
    const quad = (
      to: number[],
      p: readonly (readonly [number, number, number])[],
      n3: readonly [number, number, number],
      col: Color,
      uv?: readonly (readonly [number, number])[],
    ) => {
      for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
        to.push(...p[k]!, ...n3, col.r, col.g, col.b);
        if (uv) to.push(...uv[k]!);
      }
    };
    /** A place along the side: `t` metres on, `o` metres out from it. */
    const at = (t: number, o: number, y: number) =>
      [a.x + ux * t + nx * o, y, a.z + uz * t + nz * o] as const;
    let low = foot(Math.min(0.15, long / 2));
    for (let k = 0; k < n; k++) {
      const [t0, t1] = [(k / n) * long, ((k + 1) / n) * long];
      const next = foot(k === n - 1 ? long - 0.15 : t1);
      const top = lawn((t0 + t1) / 2);
      const [l0, l1] = [low, next];
      low = next;
      if (top - Math.min(l0, l1) < TALL) continue;
      const out3 = [nx, 0, nz] as const;
      const [u0, u1] = [(t0 + side * 0.7) / SIZE, (t1 + side * 0.7) / SIZE];
      // (By the height over the sea: the courses run on from lot to lot.)
      const v = (y: number) => y / SIZE;
      // (Where the hill comes up past the top at one end, no higher than that.)
      const [b0, b1] = [Math.min(l0 - 0.06, top - 0.02), Math.min(l1 - 0.06, top - 0.02)];
      quad(out.courses, [at(t0, OUT, b0), at(t1, OUT, b1), at(t1, OUT, top), at(t0, OUT, top)], out3, STONE, [
        [u0, v(b0)],
        [u1, v(b1)],
        [u1, v(top)],
        [u0, v(top)],
      ]);
      // Its coping, a stone to a run, each a little lighter or darker than the last.
      const [y0, y1] = [top - TOP.thick, top + TOP.step];
      tint.copy(CAP).multiplyScalar(0.93 + 0.12 * hash(b.id * 7 + side, k));
      const gap = 0.012;
      const [c0, c1] = [t0 + gap, t1 - gap];
      quad(
        out.rest,
        [at(c0, TOP.out, y0), at(c1, TOP.out, y0), at(c1, TOP.out, y1), at(c0, TOP.out, y1)],
        out3,
        tint,
      );
      quad(
        out.rest,
        [at(c0, TOP.out, y1), at(c1, TOP.out, y1), at(c1, -TOP.back, y1), at(c0, -TOP.back, y1)],
        [0, 1, 0],
        tint,
      );
      quad(
        out.rest,
        [at(c0, OUT, y0), at(c1, OUT, y0), at(c1, TOP.out, y0), at(c0, TOP.out, y0)],
        [0, -1, 0],
        tint,
      );
      // Ivy over the edge here and there.
      const tall = top - Math.min(l0, l1);
      if (tall < IVY.tall || hash(b.id * 13 + side * 5, k + 400) > IVY.share) continue;
      const drop = Math.min(tall * 0.75, 1.5);
      const mid = (t0 + t1) / 2;
      for (let j = 0; j < IVY.leaves; j++) {
        const roll = hash(b.id + side * 31 + k * 57, j);
        const more = hash(j, b.id + k * 11) - 0.5;
        // A cushion over the edge, and three strands that hang from it.
        const strand = j % 3;
        const hangs = j > IVY.leaves * 0.45;
        const down = hangs ? 0.2 + (drop - 0.2) * roll * (0.65 + 0.35 * hash(strand, b.id + k)) : 0.32 * roll;
        const t = mid + (hangs ? (strand - 1) * 0.42 + more * 0.26 : more * 1.7);
        const y = top + 0.1 - down;
        const size = 0.17 - 0.07 * (down / drop) + 0.03 * more;
        const o = (y > y0 - 0.1 ? TOP.out : OUT) + 0.02 + 0.05 * hash(j, k);
        if (t < 0.15 || t > long - 0.15 || y < Math.max(l0, l1) + 0.1) continue;
        // (Its leaves lie over one another like tiles, each tipped its own way.)
        const tip = more * size;
        quad(
          out.rest,
          [
            at(t - size, o, y + tip),
            at(t + tip, o + 0.03, y - size),
            at(t + size, o, y - tip),
            at(t - tip, o + 0.01, y + size),
          ],
          [nx * 0.7, 0.7, nz * 0.7],
          GREENS[Math.floor(roll * 41) % GREENS.length]!,
        );
      }
    }
  });
  return out;
}

/** Courses of toy stones: each its own shade, round at the edges, the lines between them a little darker. */
function courses(): DataTexture {
  const n = 128;
  const rows = 4;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const row = Math.floor((j / n) * rows);
      const v = ((j / n) * rows) % 1;
      // Two and a half stones to a course would not meet at the seam: three or two, turn about.
      const across = row % 2 ? 3 : 2;
      const u = ((i / n) * across + (row % 2 ? 0 : 0.35)) % 1;
      const stone = Math.floor((i / n) * across + (row % 2 ? 0 : 0.35)) % across;
      const w = n / across;
      const h = n / rows;
      const edge = Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h);
      const corner = Math.min(
        Math.hypot(Math.max(0, 4 - Math.min(u, 1 - u) * w), Math.max(0, 4 - Math.min(v, 1 - v) * h)),
        4,
      );
      const body = 0.86 + 0.14 * hash(row * 5 + 1, stone + 3);
      const inside = Math.max(0, Math.min(1, Math.min(edge - 0.6, 3.6 - corner + 0.6)));
      const shade = 0.66 + (body - 0.66) * inside;
      data.fill(Math.round(255 * shade), (j * n + i) * 4, (j * n + i) * 4 + 3);
      data[(j * n + i) * 4 + 3] = 255;
    }
  const t = new DataTexture(data, n, n);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/**
 * On a hill every lot stands on a plinth, plain from above and a great blank slab to somebody walking past it: down
 * here it is given its stones, a coping along the top and ivy over the edge. Drawing only: the walls people walk into
 * are the plinths' own.
 */
export class Stonework {
  readonly meshes: Mesh[];
  private readonly picture = courses();
  private readonly dressed = new Map<string, { of: ModelData; laid: Laid }>();
  private seen: unknown = null;
  private count = -1;
  private waiting: NearBuilding[] = [];

  constructor() {
    this.meshes = [
      new MeshLambertMaterial({ vertexColors: true, map: this.picture }),
      new MeshLambertMaterial({ vertexColors: true }),
    ].map((m) => {
      const mesh = new Mesh(new BufferGeometry(), m);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.name = 'street-stonework';
      return mesh;
    });
  }

  /** Once a frame: a building or two is dressed at a time, and what is near is laid again when that has changed. */
  update(place: CityPlace, most = 2): void {
    if (place.buildings !== this.seen || place.buildings.length !== this.count) {
      this.seen = place.buildings;
      this.count = place.buildings.length;
      this.waiting = place.buildings.filter((b) => this.dressed.get(key(b))?.of !== b.model);
      if (!this.waiting.length) this.lay(place.buildings);
    }
    if (!this.waiting.length) return;
    for (const b of this.waiting.splice(0, most))
      this.dressed.set(key(b), { of: b.model, laid: dress(place, b) });
    if (this.waiting.length) return;
    this.lay(place.buildings);
    if (this.dressed.size > 400) {
      const near = new Set(place.buildings.map(key));
      for (const k of this.dressed.keys()) if (!near.has(k)) this.dressed.delete(k);
    }
  }

  private lay(near: readonly NearBuilding[]): void {
    const all = near.map((b) => this.dressed.get(key(b))?.laid).filter((l): l is Laid => !!l);
    for (const [mesh, what, size] of [
      [this.meshes[0]!, 'courses', 11],
      [this.meshes[1]!, 'rest', 9],
    ] as const) {
      const n = all.reduce((sum, l) => sum + l[what].length, 0) / size;
      mesh.visible = n > 0;
      mesh.geometry.dispose();
      if (!n) continue;
      const [pos, nrm, col, uv] = [3, 3, 3, 2].map((k) => new Float32Array(n * k)) as [
        Float32Array,
        Float32Array,
        Float32Array,
        Float32Array,
      ];
      let i = 0;
      for (const l of all) {
        const from = l[what];
        for (let k = 0; k < from.length; k += size, i++) {
          for (let c = 0; c < 3; c++) {
            pos[i * 3 + c] = from[k + c]!;
            nrm[i * 3 + c] = from[k + 3 + c]!;
            col[i * 3 + c] = from[k + 6 + c]!;
          }
          if (size === 11) {
            uv[i * 2] = from[k + 9]!;
            uv[i * 2 + 1] = from[k + 10]!;
          }
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(pos, 3));
      g.setAttribute('normal', new BufferAttribute(nrm, 3));
      g.setAttribute('color', new BufferAttribute(col, 3));
      if (size === 11) g.setAttribute('uv', new BufferAttribute(uv, 2));
      mesh.geometry = g;
    }
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as MeshLambertMaterial).dispose();
    }
    this.picture.dispose();
    this.dressed.clear();
  }
}

const key = (b: NearBuilding): string => `${b.kind}${b.id}`;
