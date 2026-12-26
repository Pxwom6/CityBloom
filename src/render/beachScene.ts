/**
 * The beach on screen (City Life, feature 4): its sand laid over the shore, and who and what is where on it.
 * Everything has its place from the cells alone, so a beach looks the same on every page and every day; how
 * much of it is there at a moment is the crowd's (`beachCrowd`), each party with a crowd of its own that
 * brings it out. `waterLife.ts` draws them.
 */
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial } from 'three';
import type { ClientWorld } from '../client/world';
import { GRID_CELL, GRID_RES, HEIGHT_STEP } from '../data/world';
import { PAL } from './palette';
import { GRADE_GLSL, SNOW_COLOUR, type WeatherUniforms } from './weather';

/** What `ClientWorld.beach` holds for a cell (`beachView`). */
const DIRTY = 2;
const BUILT = 3;
const FLOODED = 5;

/** The kinds of thing on the sand and in the water by it. */
export type BeachKind =
  | 'parasol'
  | 'sunbather'
  | 'sitter'
  | 'bather'
  | 'child'
  | 'swimmer'
  | 'ring'
  | 'castle'
  | 'hut'
  | 'lifeguard';

export interface BeachThing {
  kind: BeachKind;
  x: number;
  y: number;
  z: number;
  /** 0 along +x, towards −z as it grows. */
  yaw: number;
  size: number;
  color: Color;
  /** The crowd (0 to 1) it comes out at; 0: always there. */
  from: number;
  /** A number of its own (0 to 1), for whatever it does. */
  own: number;
}

/** A cell with its things, those nearest the view being drawn first. */
export interface BeachCell {
  x: number;
  z: number;
  /** Closed: by dirty water, or a flood over it. */
  dirty: boolean;
  things: BeachThing[];
}

const PARASOLS = ['#e2574c', '#f2b63c', '#2f9fc4', '#3aa77b', '#ec7fa3', '#8a6bc9', '#f08a3c'].map(
  (h) => new Color(h),
);
const TOWELS = ['#4fa3d1', '#f4d35e', '#ee6c4d', '#f7f3e8', '#7bc47f', '#d98cc0', '#5b7fc7'].map(
  (h) => new Color(h),
);
const HUTS = ['#e76f61', '#f3c553', '#5fb3cf', '#7cc49a', '#f0a7b8', '#f08f4d', '#8f9fd6'].map(
  (h) => new Color(h),
);
const WHITE = new Color('#ffffff');

/** A number in [0, 1) for a cell and a purpose, the same everywhere. */
function chance(k: number, n: number): number {
  let h = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const pick = <T>(list: readonly T[], c: number): T => list[Math.floor(c * list.length) % list.length]!;

/** The furthest a stretch of beach is looked for down to the water (m). */
const REACH = 96;

/** The way out to sea from the middle of a cell: straight down the slope. */
function seaward(h: (x: number, z: number) => number, x: number, z: number): { dx: number; dz: number } {
  const dx = h(x - 12, z) - h(x + 12, z);
  const dz = h(x, z - 12) - h(x, z + 12);
  const slope = Math.hypot(dx, dz) || 1;
  return { dx: dx / slope, dz: dz / slope };
}

/**
 * Metres from the middle of a cell to where the sea begins as it is drawn. A coast's sand is a cell wide; an
 * island's can run on past it, and the last few metres look dry though the sim counts them as water.
 */
export function sandRun(
  h: (x: number, z: number) => number,
  x: number,
  z: number,
  way = seaward(h, x, z),
): number {
  for (let d = 0; d <= REACH; d += 2) if (h(x + way.dx * d, z + way.dz * d) < 0.05) return d;
  return 0;
}

/** Work out a beach's things from its cells and the ground under them. */
export function layBeach(world: ClientWorld): BeachCell[] {
  const beach = world.beach;
  if (!beach) return [];
  const h = (x: number, z: number) => world.ground.h(x, z);
  const cells: BeachCell[] = [];
  let sinceGuard = 99;
  const huts: { x: number; z: number }[] = [];
  for (let k = 0; k < beach.length; k++) {
    const v = beach[k]!;
    if (!v || v === BUILT) continue;
    const i = k % GRID_RES;
    const j = (k - i) / GRID_RES;
    const x = (i + 0.5) * GRID_CELL;
    const z = (j + 0.5) * GRID_CELL;
    // Down the slope is out to sea.
    const { dx, dz } = seaward(h, x, z);
    // Where the sand runs on past the cell people spread out over all of it, and there are more of them.
    const wide = Math.max(0, sandRun(h, x, z, { dx, dz }) - 14);
    const out = Math.atan2(-dz, dx);
    const things: BeachThing[] = [];
    const cell: BeachCell = { x, z, dirty: v === DIRTY || v === FLOODED, things };
    const add = (
      kind: BeachKind,
      px: number,
      pz: number,
      yaw: number,
      from: number,
      color: Color,
      size = 1,
    ) => {
      const y = h(px, pz);
      // (Nobody lies down in the sea, though their parasol may stand just clear of it.)
      if (y < -0.05) return;
      things.push({
        kind,
        x: px,
        y,
        z: pz,
        yaw,
        size,
        color,
        from,
        own: chance(k, things.length + 60),
      });
    };
    const dry = (px: number, pz: number) => {
      const y = h(px, pz);
      const c = Math.floor(pz / GRID_CELL) * GRID_RES + Math.floor(px / GRID_CELL);
      return y > (wide ? 0.16 : 0.35) && beach[c] !== BUILT;
    };
    // Huts in a row along the back, in bright colours, on beaches with a back to put them on.
    const inland = (d: number) => {
      const c = Math.floor((z - dz * d) / GRID_CELL) * GRID_RES + Math.floor((x - dx * d) / GRID_CELL);
      return !beach[c];
    };
    if (inland(GRID_CELL) && chance(Math.floor(k / 3), 7) < 0.6) {
      for (let n = 0; n < 4; n++) {
        const along = (n - 1.5) * 3.5;
        const px = x - dx * 6.2 - dz * along;
        const pz = z - dz * 6.2 + dx * along;
        const c = Math.floor(pz / GRID_CELL) * GRID_RES + Math.floor(px / GRID_CELL);
        if (beach[c] === 0 || !dry(px, pz) || clash(world, px, pz, 2.4)) continue;
        // (Two cells' rows can meet at a corner: one hut there, not one inside another.)
        if (huts.some((t) => Math.hypot(t.x - px, t.z - pz) < 3.4)) continue;
        huts.push({ x: px, z: pz });
        // (Its door faces the sea.)
        add('hut', px, pz, out + Math.PI, 0, pick(HUTS, chance(k * 5 + n, 11)));
      }
    }
    // A lifeguard every so often, near the water.
    if (++sinceGuard > 9 && !cell.dirty) {
      const px = x + dx * (4.5 + wide);
      const pz = z + dz * (4.5 + wide);
      if (dry(px, pz) && !clash(world, px, pz)) {
        add('lifeguard', px, pz, out, 0, WHITE);
        sinceGuard = 0;
      }
    }
    // Parties on the sand: five places to a cell, each with the crowd that brings it out.
    for (let s = 0; s < 5 + Math.min(4, Math.floor(wide / 8)); s++) {
      const u = ((s % 3) - 1) * 5 + (chance(k, s * 7 + 1) - 0.5) * 3.4;
      const w = (s < 3 ? -2.6 : 3.4) + (chance(k, s * 7 + 2) - 0.5) * 3 + wide * chance(k, s * 7 + 90);
      const px = x + dx * w - dz * u;
      const pz = z + dz * w + dx * u;
      if (!dry(px, pz) || clash(world, px, pz)) continue;
      if (
        things.some((t) => (t.kind === 'hut' || t.kind === 'lifeguard') && Math.hypot(t.x - px, t.z - pz) < 3)
      )
        continue;
      const from = 0.08 + 0.88 * chance(k, s * 7 + 3);
      const what = chance(k, s * 7 + 4);
      const turn = out + (chance(k, s * 7 + 5) - 0.5) * 1.6;
      const side = (d: number, e: number): [number, number] => [
        px + Math.cos(turn) * d + Math.sin(turn) * e,
        pz - Math.sin(turn) * d + Math.cos(turn) * e,
      ];
      const towel = () => pick(TOWELS, chance(k, s * 7 + 20 + things.length));
      if (what < 0.72) add('parasol', px, pz, turn, from, pick(PARASOLS, chance(k, s * 7 + 6)));
      if (what < 0.45) {
        add('sunbather', ...side(0.2, 0.85), turn + Math.PI, from, towel());
        add('sunbather', ...side(0.35, -0.85), turn + Math.PI, from + 0.03, towel());
      } else if (what < 0.72) {
        add('sitter', ...side(-0.3, 0.8), turn, from, towel());
        add('castle', ...side(2.4, -0.6), turn, from + 0.02, pick(PARASOLS, chance(k, s * 7 + 8)));
        add('child', ...side(2.2, 0.7), turn + 2, from + 0.02, pick(PARASOLS, chance(k, s * 7 + 9)), 0.62);
      } else if (what < 0.86) add('sitter', px, pz, turn, from, towel());
      else {
        // Two playing catch.
        add('bather', ...side(0, 2.2), turn - Math.PI / 2, from, pick(TOWELS, chance(k, s * 7 + 8)));
        add('bather', ...side(0, -2.2), turn + Math.PI / 2, from, pick(PARASOLS, chance(k, s * 7 + 9)));
      }
    }
    // Swimmers: out from the sand to where it is up to their shoulders.
    for (let s = 0; s < 3; s++) {
      const u = (chance(k, 40 + s) - 0.5) * 15;
      const want = 0.7 + chance(k, 43 + s) * 1.3;
      for (let d = 4; d < 60 + wide; d += 2) {
        const px = x + dx * d - dz * u;
        const pz = z + dz * d + dx * u;
        const y = h(px, pz);
        if (y > -want) continue;
        if (y < -3.2 || world.civicAt(px, pz)) break;
        const from = 0.15 + 0.8 * chance(k, 46 + s);
        const ring = chance(k, 49 + s) < 0.35;
        const color = pick(PARASOLS, chance(k, 52 + s));
        things.push({
          kind: ring ? 'ring' : 'swimmer',
          x: px,
          y: 0,
          z: pz,
          yaw: chance(k, 55 + s) * Math.PI * 2,
          size: 1,
          color,
          from,
          own: chance(k, 58 + s),
        });
        break;
      }
    }
    cells.push(cell);
  }
  return cells;
}

/** Is something built here, or nearer than `room` metres (a building, a road's edge)? */
function clash(world: ClientWorld, x: number, z: number, room = 0): boolean {
  if (world.buildingAt(x, z, 1.5 + room) || world.civicAt(x, z)) return true;
  if (room)
    for (let a = 0; a < 4; a++)
      if (world.civicAt(x + (a < 2 ? 1 : -1) * room, z + (a % 2 ? 1 : -1) * room)) return true;
  const hit = world.net.nearestSegment({ x, z }, 14);
  return !!hit && hit.d < world.net.halfWidth(hit.seg) + 2;
}

// ---------------------------------------------------------------- the sand

/**
 * The sand itself: the painted cells and a soft edge round them, laid on the ground's own triangles so it
 * neither floats nor sinks, raked and a little brighter than the shore's own sand.
 */
export class SandMesh {
  readonly mesh: Mesh;

  constructor(weather: WeatherUniforms) {
    const mat = new MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uSnow: weather.uSnow, uWet: weather.uWet, uGrade: weather.uGrade });
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aSand;\nvarying float vSand;\nvarying vec3 vAt;',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand = aSand;\nvAt = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vSand;
          varying vec3 vAt;
          uniform float uSnow;
          uniform float uWet;
          uniform vec2 uGrade;
          ${GRADE_GLSL}
          float sHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
          float sNoise(vec2 q) {
            vec2 i = floor(q), f = fract(q);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
                       mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x), u.y);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float wide = sNoise(vAt.xz * 0.22) * 0.7 + sNoise(vAt.xz * 0.9) * 0.3;
          float edge = smoothstep(0.24, 0.5, vSand + (wide - 0.5) * 0.34);
          // A little lighter and darker, as if raked; and darker where the waves reach.
          diffuseColor.rgb *= 0.95 + 0.11 * wide;
          diffuseColor.rgb *= 1.0 - 0.2 * (1.0 - smoothstep(0.12, 0.75, vAt.y + (wide - 0.5) * 0.3));
          // Rain darkens it, and cloud greys it, as they do the ground round it.
          diffuseColor.rgb *= 1.0 - 0.12 * uWet;
          // Snow lies on it as on the ground round it (terrain.ts), and never where the waves come.
          if (uSnow > 0.01) {
            float drift = sNoise(vAt.xz * 0.045) * 0.6 + sNoise(vAt.xz * 0.19) * 0.4;
            float cover = smoothstep(0.0, 0.45, uSnow * 1.6 - drift * 0.75 + 0.05) * smoothstep(0.5, 0.8, vAt.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW_COLOUR} * (0.93 + 0.07 * drift), cover);
          }
          diffuseColor.rgb = weatherGrade(diffuseColor.rgb);
          // Under the water it is lost in the deep, not cut off.
          diffuseColor.a = edge * smoothstep(-2.2, -0.25, vAt.y + (wide - 0.5) * 0.8);`,
        );
    };
    mat.customProgramCacheKey = () => 'beach-sand';
    this.mesh = new Mesh(new BufferGeometry(), mat);
    this.mesh.name = 'beach-sand';
    // Over the ground and the roads' edges, under the water.
    this.mesh.renderOrder = 1;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false;
  }

  /** Shown, but not under a data map, whose ground it would hide. */
  show(on: boolean): void {
    this.mesh.visible = on && this.mesh.geometry.hasAttribute('position');
  }

  /** Lay it again over these cells. */
  lay(world: ClientWorld): void {
    this.mesh.geometry.dispose();
    const g = (this.mesh.geometry = new BufferGeometry());
    const beach = world.beach;
    if (!beach) return;
    // Every 8 m sample a painted cell touches, and one more all round for the edge to fade over.
    const n = (GRID_RES * GRID_CELL) / HEIGHT_STEP;
    const per = GRID_CELL / HEIGHT_STEP;
    const cellOf = (i: number, j: number) => beach[Math.floor(j / per) * GRID_RES + Math.floor(i / per)]!;
    let sands = new Set<number>();
    for (let k = 0; k < beach.length; k++) {
      if (!beach[k] || beach[k] === BUILT) continue;
      const ci = (k % GRID_RES) * per;
      const cj = Math.floor(k / GRID_RES) * per;
      for (let j = cj; j < cj + per; j++) for (let i = ci; i < ci + per; i++) sands.add(j * n + i);
    }
    // Straight down to where the sea is drawn, however far out that is over the flats.
    const ground = (x: number, z: number) => world.ground.h(x, z);
    for (let k = 0; k < beach.length; k++) {
      if (!beach[k] || beach[k] === BUILT) continue;
      const x = ((k % GRID_RES) + 0.5) * GRID_CELL;
      const z = (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL;
      const { dx, dz } = seaward(ground, x, z);
      const run = sandRun(ground, x, z, { dx, dz });
      for (let d = 12; d <= run + 8; d += 4)
        for (const u of [-8, -4, 0, 4, 8]) {
          const i = Math.floor((x + dx * d - dz * u) / HEIGHT_STEP);
          const j = Math.floor((z + dz * d + dx * u) / HEIGHT_STEP);
          if (i >= 0 && j >= 0 && i < n && j < n && cellOf(i, j) !== BUILT) sands.add(j * n + i);
        }
    }
    // And on down to the water and a little way under it, whatever the cells between are: a beach with a
    // strip of grass along its waterline is no beach.
    const around = (q: number, each: (i: number, j: number) => void) => {
      const i = q % n;
      const j = (q - i) / n;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++)
          if (i + a >= 0 && j + b >= 0 && i + a < n && j + b < n) each(i + a, j + b);
    };
    const mid = (i: number, j: number) => world.ground.h((i + 0.5) * HEIGHT_STEP, (j + 0.5) * HEIGHT_STEP);
    for (let step = 0; step < 3; step++) {
      const more = new Set(sands);
      for (const q of sands) {
        const from = mid(q % n, Math.floor(q / n));
        around(q, (i, j) => {
          if (cellOf(i, j) === BUILT) return;
          const y = mid(i, j);
          if (y < 1.7 && y > -2.4 && y < from + 0.2) more.add(j * n + i);
        });
      }
      sands = more;
    }
    const painted = (i: number, j: number) =>
      i >= 0 && j >= 0 && i < n && j < n && sands.has(j * n + i) ? 1 : 0;
    const quads = new Set<number>();
    for (const q of sands) around(q, (i, j) => quads.add(j * n + i));
    const list = [...quads];
    const index = new Map<number, number>();
    const pos: number[] = [];
    const sand: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const base = PAL.sand.clone().lerp(new Color('#fff0c4'), 0.3);
    const vertex = (i: number, j: number): number => {
      const key = j * (n + 1) + i;
      let v = index.get(key);
      if (v === undefined) {
        v = pos.length / 3;
        index.set(key, v);
        const x = i * HEIGHT_STEP;
        const z = j * HEIGHT_STEP;
        pos.push(x, world.ground.h(x, z) + 0.05, z);
        sand.push((painted(i - 1, j - 1) + painted(i, j - 1) + painted(i - 1, j) + painted(i, j)) / 4);
        col.push(base.r, base.g, base.b);
      }
      return v;
    };
    for (const q of list) {
      const i = q % n;
      const j = (q - i) / n;
      // (Cut the way the ground is, from (x + 1, z) to (x, z + 1).)
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i, j + 1);
      const d = vertex(i + 1, j + 1);
      if (sand[a]! + sand[b]! + sand[c]! > 0) idx.push(a, c, b);
      if (sand[b]! + sand[c]! + sand[d]! > 0) idx.push(b, c, d);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute('aSand', new BufferAttribute(new Float32Array(sand), 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }

  /** Triangles laid (tests). */
  get triangles(): number {
    return (this.mesh.geometry.index?.count ?? 0) / 3;
  }
}
