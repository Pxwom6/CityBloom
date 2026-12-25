import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial } from 'three';
import {
  FINE_M,
  FINE_SIZE,
  LAND_M,
  LAND_SIZE,
  coasterOf,
  fenceOf,
  fineAt,
  fineKey,
  landAt,
  landOf,
  passageOf,
  siteOf,
  spin,
  standing,
  toWorld,
  type ParkFrame,
  type ParkLayout,
  type ParkThing,
} from '../sim/park/plan';
import type { Drape, Pt } from './drape';
import type { GeoBuffer } from './geoBuffer';
import { GRADE_GLSL, SEASON_GLSL, SNOW_COLOUR, type WeatherUniforms } from './weather';

/**
 * What makes a field a park before there is a single ride in it (docs/plans/theme-park.md): a lawn mown in squares, a
 * bed of pale gravel under every coaster, hedges and strings of flags along the fence, and flowers and round little
 * trees beside the paths wherever nothing stands. All of it is only drawn: the sim knows none of it.
 */

/** How far above the ground each lies (m), the lowest first; the paths and their edge come after (`parkGround.ts`). */
const LIFT = { lawn: 0.05, rim: 0.08, bed: 0.1 } as const;

const LAWN = [new Color('#86b94f'), new Color('#7aad47')] as const;
/** From one stripe of the lawn to the next (m). */
const MOWN = 8;
const GRAVEL = new Color('#f0dfbb');
const RIM = new Color('#fffaf0');
/** Half as wide as the gravel is, and with its rim (m). */
const BED = [2.7, 3.15] as const;

const HEDGE = [new Color('#3f8f46'), new Color('#4a9d4d')] as const;
const TRUNK = new Color('#7d5638');
const CROWN = [new Color('#3f9a4a'), new Color('#57ab4a')] as const;
const TUB = new Color('#fdfaf3');
const FLOWERS = ['#ff5a6e', '#ffd23f', '#ff9cc0', '#ffffff', '#c58bff'].map((h) => new Color(h));
export const FLAGS = ['#ff4f5e', '#ffd23f', '#2fa8e0', '#ff8fc4', '#36b98d'].map((h) => new Color(h));
const POLE = new Color('#fffaf0');
/** The poles' height, and how high the string of flags hangs from them and in the middle (m). */
const POLES = { high: 6.6, tie: 5.4, sag: 1.5, flags: 9, size: 1.15 } as const;
/** No more little trees and flower beds than this. */
const MOST = 140;

/** Lambert with the season on what is green, snow on what faces up, and the grey of a dull day: as the ground has. */
export function outdoors(
  weather: WeatherUniforms,
  /** 0 by day … 1 at night: whatever isn't green then has the park's lamps on it. */
  lamps: { value: number },
  cloth = false,
): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true, ...(cloth ? { side: DoubleSide } : {}) });
  mat.onBeforeCompile = (sh) => {
    const { uSnow, uGrade, uSeason } = weather;
    Object.assign(sh.uniforms, { uSnow, uGrade, uSeason, uLamps: lamps });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLevel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLevel = normal.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vLevel;
        uniform float uSnow;
        uniform vec2 uGrade;
        uniform vec4 uSeason;
        uniform float uLamps;
        ${SEASON_GLSL}
        ${GRADE_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float green = smoothstep(0.02, 0.09, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, seasonGrass(diffuseColor.rgb), green * 0.7);
        // (The paths are swept: a park all in white had no ways in it.)
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW_COLOUR}, smoothstep(0.1, 0.8, uSnow) * smoothstep(0.55, 0.85, vLevel) * mix(0.3, 0.92, green));
        diffuseColor.rgb = weatherGrade(diffuseColor.rgb);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.52) * mix(${cloth ? '0.34, 0.34' : '0.24, 0.06'}, green) * uLamps;`,
      );
  };
  mat.customProgramCacheKey = () => `park-outdoors${cloth ? '-cloth' : ''}`;
  return mat;
}

/** The mown lawn, over the whole field. */
export function mowLawn(lay: Drape, park: ParkLayout, f: ParkFrame): void {
  const n = LAND_M / MOWN;
  for (let k = 0; k < LAND_SIZE; k++) {
    if (!park.land[k]) continue;
    const [i, j] = landAt(k);
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        const [u, v] = [i * LAND_M + a * MOWN, j * LAND_M + b * MOWN];
        lay.face(square(lay, f, u, v, u + MOWN, v + MOWN), LIFT.lawn, LAWN[(a + b) % 2]!);
      }
  }
}

const at = (lay: Drape, f: ParkFrame, u: number, v: number): Pt => {
  const p = toWorld(f, u, v);
  return lay.pt(p.x, p.z);
};
const square = (lay: Drape, f: ParkFrame, u0: number, v0: number, u1: number, v1: number): Pt[] => [
  at(lay, f, u0, v0),
  at(lay, f, u1, v0),
  at(lay, f, u1, v1),
  at(lay, f, u0, v1),
];

/** Pale gravel all the way under a coaster, with a white rim: from high up it is what draws the ride on the grass. */
export function layBed(lay: Drape, f: ParkFrame, t: ParkThing): void {
  const { track } = coasterOf(t.ring!);
  const pts: [number, number, number, number][] = [];
  let far = Infinity;
  for (let i = 0; i < track.n; i++) {
    const p = spin(t, track.at[i * 3]!, track.at[i * 3 + 2]!);
    const last = pts[pts.length - 1];
    far = last ? Math.hypot(p.x - last[0], p.z - last[1]) : Infinity;
    if (far < 2.4) continue;
    // Which way it goes over the ground here (upside down as well).
    const w = spin({ u: 0, v: 0, turn: t.turn }, track.way[i * 3]!, track.way[i * 3 + 2]!);
    const l = Math.hypot(w.x, w.z);
    const [x, z] = l > 0.2 ? [w.x / l, w.z / l] : last ? [-last[3], last[2]] : [1, 0];
    pts.push([p.x, p.z, -z, x]);
  }
  if (track.closed && pts.length > 2) pts.push(pts[0]!);
  for (const [wide, lift, colour] of [
    [BED[1], LIFT.rim, RIM],
    [BED[0], LIFT.bed, GRAVEL],
  ] as const)
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1]!, pts[i]!];
      const side = (o: (typeof pts)[number], s: number) => at(lay, f, o[0] + o[2] * s, o[1] + o[3] * s);
      // (Round the top of a loop the two sides change places: each quad's own way round is put right by `face`.)
      const same = p[2] * q[2] + p[3] * q[3] >= 0 ? 1 : -1;
      lay.face([side(p, wide), side(q, wide * same), side(q, -wide * same), side(p, -wide)], lift, colour);
    }
}

/** Never the same twice, and the same every time: a number from 0 to 1 for a square. */
const lot = (k: number, salt: number): number => {
  const h = Math.imul(k * 2654435761 + salt * 40503, 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

export interface Trim {
  /** Hedges, trees, flower beds, poles: things that stand and throw a shadow. */
  solid: GeoBuffer;
  /** Flags, seen from both sides. */
  cloth: GeoBuffer;
  /** The lamps on their strings. */
  lamps: GeoBuffer;
}

/** Hedges along the fence, flags over it, and flowers and little trees by the paths: wherever there is nothing else. */
export function dress(
  out: Trim,
  park: ParkLayout,
  f: ParkFrame,
  height: (x: number, z: number) => number,
): number {
  const taken = standing(park);
  const coasters = [...park.things.values()].filter((t) => t.kind === 'coaster').map(passageOf);
  const free = (k: number) =>
    k >= 0 &&
    park.land[landOf(k)] === 1 &&
    !park.paths[k] &&
    !taken.has(k) &&
    !coasters.some((c) => c.has(k));
  const spot = (u: number, v: number) => {
    const p = toWorld(f, u, v);
    return { x: p.x, y: Math.max(0, height(p.x, p.z)), z: p.z };
  };
  const [c, s] = [Math.cos(f.angle), Math.sin(f.angle)];
  const poles = new Set<string>();
  let n = 0;
  for (const [u0, v0, u1, v1] of fenceOf(park.land)) {
    const long = Math.hypot(u1 - u0, v1 - v0);
    const [du, dv] = [(u1 - u0) / long, (v1 - v0) / long];
    // (The field is on the right of a fence as it runs.)
    const [iu, iv] = [-dv, du];
    for (let m = 0; m < long; m += FINE_M) {
      const [mu, mv] = [u0 + du * (m + 2) + iu * 1.6, v0 + dv * (m + 2) + iv * 1.6];
      if (!free(fineKey(Math.floor(mu / FINE_M), Math.floor(mv / FINE_M)))) continue;
      const [p, q] = [spot(mu - du * 2, mv - dv * 2), spot(mu + du * 2, mv + dv * 2)];
      hedge(out.solid, p, q, 0.75, 1.35, HEDGE[n++ % 2]!);
    }
    for (const [u, v] of [
      [u0, v0],
      [u1, v1],
    ] as const) {
      const key = `${Math.round(u)},${Math.round(v)}`;
      if (poles.has(key)) continue;
      poles.add(key);
      const p = spot(u, v);
      post(out.solid, p, 0.12, POLES.high, POLE);
      const flag = FLAGS[poles.size % FLAGS.length]!;
      const [x, y, z] = [p.x, p.y + POLES.high, p.z];
      out.cloth.tri(x, y, z, x, y - 1.5, z, x + c * 2.4, y - 0.75, z + s * 2.4, flag);
    }
    const [p, q] = [spot(u0, v0), spot(u1, v1)];
    const hang = (k: number) => ({
      x: p.x + (q.x - p.x) * k,
      y: p.y + (q.y - p.y) * k + POLES.tie - POLES.sag * 4 * k * (1 - k),
      z: p.z + (q.z - p.z) * k,
    });
    const flags = Math.max(3, Math.round((POLES.flags * long) / LAND_M));
    for (let i = 0; i < flags; i++) {
      const [a, b, m] = [hang(i / flags), hang((i + 1) / flags), hang((i + 0.5) / flags)];
      const by = 0.13;
      const [a1, b1] = [
        { x: a.x + (b.x - a.x) * by, y: a.y + (b.y - a.y) * by, z: a.z + (b.z - a.z) * by },
        { x: b.x + (a.x - b.x) * by, y: b.y + (a.y - b.y) * by, z: b.z + (a.z - b.z) * by },
      ];
      out.cloth.tri(
        a1.x,
        a1.y,
        a1.z,
        m.x,
        m.y - POLES.size,
        m.z,
        b1.x,
        b1.y,
        b1.z,
        FLAGS[(i + n) % FLAGS.length]!,
      );
      if (i) gem(out.lamps, a, 0.2, FLAGS[(i * 2) % FLAGS.length]!);
      out.cloth.quad(
        [a.x, a.y, a.z],
        [b.x, b.y, b.z],
        [b.x, b.y + 0.09, b.z],
        [a.x, a.y + 0.09, a.z],
        POLE,
        false,
      );
    }
  }
  // Beside the paths, by lot: a tree in a tub, a bed of flowers, or nothing.
  let bits = 0;
  for (let k = 0; k < FINE_SIZE && bits < MOST; k++) {
    if (!free(k)) continue;
    const [a, b] = fineAt(k);
    const gate = b === 0 && a >= -4 && a < 4;
    const by = [fineKey(a - 1, b), fineKey(a + 1, b), fineKey(a, b + 1), fineKey(a, b - 1)];
    if (!gate && !by.some((o) => o >= 0 && park.paths[o])) continue;
    const what = lot(k, 1);
    if (!gate && what > 0.45) continue;
    bits++;
    const p = spot((a + 0.5) * FINE_M, (b + 0.5) * FINE_M);
    if (gate || what > 0.2) flowerBed(out.solid, p, f.angle, k);
    else tree(out.solid, p, 0.85 + lot(k, 2) * 0.35, CROWN[k % 2]!);
  }
  return bits;
}

interface P3 {
  x: number;
  y: number;
  z: number;
}

/** A lamp: eight faces are round enough at its size. */
export function gem(out: GeoBuffer, p: P3, r: number, c: Color): void {
  const ring = [
    [r, 0],
    [0, r],
    [-r, 0],
    [0, -r],
  ] as const;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % 4]!];
    out.tri(p.x + b[0], p.y, p.z + b[1], p.x + a[0], p.y, p.z + a[1], p.x, p.y + r, p.z, c);
    out.tri(p.x + a[0], p.y, p.z + a[1], p.x + b[0], p.y, p.z + b[1], p.x, p.y - r, p.z, c);
  }
}

/** Light on the ground after dark: butter-coloured by the gate and the stalls, and a colour of its own round every ride. */
const POOLS = {
  warm: '#ffc873',
  rides: ['#ff9a5c', '#ffb36b', '#ff8fb0', '#ffd27a', '#e79cff'],
  sides: 14,
  most: 90,
  /** The nearest two of one coaster's may be to each other (m). */
  apart: 13,
};

/** Pools of light, bright in the middle and gone at the rim, laid on the ground. */
export function pools(
  park: ParkLayout,
  f: ParkFrame,
  height: (x: number, z: number) => number,
): BufferGeometry | null {
  const spots: { u: number; v: number; r: number; c: Color; k: number; of?: number }[] = [];
  const warm = new Color(POOLS.warm);
  for (const t of park.things.values()) {
    if (t.kind === 'coaster') {
      const { track } = coasterOf(t.ring!);
      const step = Math.ceil(track.n / Math.max(4, track.length / 24));
      for (let i = 0; i < track.n; i += step) {
        const p = spin(t, track.at[i * 3]!, track.at[i * 3 + 2]!);
        // (Where it goes over itself, in a loop or a corkscrew, one lamp is enough: they add up to a glare.)
        if (spots.some((s) => s.of === t.id && Math.hypot(s.u - p.x, s.v - p.z) < POOLS.apart)) continue;
        spots.push({ u: p.x, v: p.z, r: 11, c: new Color(POOLS.rides[t.id % 5]!), k: 0.5, of: t.id });
      }
      continue;
    }
    const [w, d] = siteOf(t);
    const ride = t.kind !== 'gate' && w >= 12 && d >= 12;
    const c = ride ? new Color(POOLS.rides[t.id % 5]!) : warm;
    spots.push({ u: t.u, v: t.v, r: ride ? Math.max(w, d) * 0.95 : 9, c, k: ride ? 0.85 : 0.7 });
  }
  for (let k = 0; k < FINE_SIZE; k++) {
    const [a, b] = fineAt(k);
    if (park.paths[k] && a % 3 === 0 && b % 3 === 0) spots.push({ u: (a + 0.5) * FINE_M, v: (b + 0.5) * FINE_M, r: 8, c: warm, k: 0.4 }); // prettier-ignore
  }
  if (!spots.length) return null;
  const pos: number[] = [];
  const col: number[] = [];
  const point = (s: (typeof spots)[number], i: number, k: number, bright: number) => {
    const a = (i / POOLS.sides) * Math.PI * 2;
    const p = toWorld(f, s.u + Math.cos(a) * s.r * k, s.v + Math.sin(a) * s.r * k);
    pos.push(p.x, Math.max(0, height(p.x, p.z)) + 0.42, p.z);
    col.push(s.c.r * bright, s.c.g * bright, s.c.b * bright);
  };
  for (const s of spots.slice(0, POOLS.most))
    for (let i = 0; i < POOLS.sides; i++) {
      // (Its middle, a ring half way out, and nothing at the rim.)
      point(s, 0, 0, s.k);
      point(s, i + 1, 0.5, s.k * 0.45);
      point(s, i, 0.5, s.k * 0.45);
      point(s, i, 0.5, s.k * 0.45);
      point(s, i + 1, 0.5, s.k * 0.45);
      point(s, i, 1, 0);
      point(s, i, 1, 0);
      point(s, i + 1, 0.5, s.k * 0.45);
      point(s, i + 1, 1, 0);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** A clipped hedge from p to q, its shoulders cut off so it looks soft. */
function hedge(out: GeoBuffer, p: P3, q: P3, half: number, high: number, c: Color): void {
  const l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
  const [nx, nz] = [(-(q.z - p.z) / l) * half, ((q.x - p.x) / l) * half];
  const line = [
    [1, -0.3],
    [1, high * 0.7],
    [0.55, high],
    [-0.55, high],
    [-1, high * 0.7],
    [-1, -0.3],
  ] as const;
  const on = (o: P3, [w, h]: readonly [number, number]) => [o.x + nx * w, o.y + h, o.z + nz * w];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    out.quad(on(p, a), on(q, a), on(q, b), on(p, b), c, false);
  }
  for (const [o, flip] of [
    [p, false],
    [q, true],
  ] as const)
    for (let i = 1; i + 1 < line.length; i++) {
      const [a, b, d] = [on(o, line[0]!), on(o, line[flip ? i : i + 1]!), on(o, line[flip ? i + 1 : i]!)];
      out.tri(a[0]!, a[1]!, a[2]!, d[0]!, d[1]!, d[2]!, b[0]!, b[1]!, b[2]!, c);
    }
}

/** A thin post: three sides are enough. */
function post(out: GeoBuffer, p: P3, r: number, high: number, c: Color): void {
  for (let i = 0; i < 3; i++) {
    const [a, b] = [(i * Math.PI * 2) / 3, ((i + 1) * Math.PI * 2) / 3];
    const [px, pz, qx, qz] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.x + Math.cos(b) * r, p.z + Math.sin(b) * r]; // prettier-ignore
    out.quad([qx, p.y - 0.3, qz], [px, p.y - 0.3, pz], [px, p.y + high, pz], [qx, p.y + high, qz], c, false);
  }
}

/** Rings of points, one over the other, joined up: a trunk, a tub, a ball. */
function turned(
  out: GeoBuffer,
  p: P3,
  rings: readonly (readonly [r: number, y: number])[],
  n: number,
  c: Color,
): void {
  const pt = ([r, y]: readonly [number, number], i: number) => {
    const a = (i / n) * Math.PI * 2;
    return [p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r];
  };
  for (let k = 0; k + 1 < rings.length; k++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [rings[k]!, rings[k + 1]!];
      const [q0, q1, q2, q3] = [pt(a, i + 1), pt(a, i), pt(b, i), pt(b, i + 1)];
      if (a[0] > 0) out.tri(q0[0]!, q0[1]!, q0[2]!, q1[0]!, q1[1]!, q1[2]!, q2[0]!, q2[1]!, q2[2]!, c);
      if (b[0] > 0) out.tri(q0[0]!, q0[1]!, q0[2]!, q2[0]!, q2[1]!, q2[2]!, q3[0]!, q3[1]!, q3[2]!, c);
    }
}

/** A round little tree in a white tub. */
function tree(out: GeoBuffer, p: P3, k: number, c: Color): void {
  turned(out, p, [[0.75 * k, -0.2], [0.9 * k, 0.75 * k], [0, 0.75 * k]], 6, TUB); // prettier-ignore
  turned(out, p, [[0.16 * k, 0.6 * k], [0.13 * k, 1.8 * k]], 4, TRUNK); // prettier-ignore
  const [y, r] = [2.7 * k, 1.35 * k];
  turned(out, p, [[0, y - r], [r * 0.8, y - r * 0.6], [r, y], [r * 0.8, y + r * 0.6], [0, y + r]], 7, c); // prettier-ignore
}

/** A round bed with a white rim, and flowers in two colours. */
function flowerBed(out: GeoBuffer, p: P3, angle: number, k: number): void {
  turned(out, p, [[1.7, -0.3], [1.7, 0.28], [1.45, 0.28]], 8, TUB); // prettier-ignore
  turned(out, p, [[1.45, 0.2], [0, 0.5]], 8, HEDGE[1]); // prettier-ignore
  const [one, two] = [FLOWERS[k % 5]!, FLOWERS[(k + 2) % 5]!];
  for (let i = 0; i < 8; i++) {
    const a = angle + (i / 7) * Math.PI * 2;
    const r = i === 7 ? 0 : 0.95;
    const q = { x: p.x + Math.cos(a) * r, y: p.y + (i === 7 ? 0.45 : 0.25), z: p.z + Math.sin(a) * r };
    turned(out, q, [[0, 0.05], [0.42, 0.42], [0, 0.6]], 5, i % 2 ? one : two); // prettier-ignore
  }
}
