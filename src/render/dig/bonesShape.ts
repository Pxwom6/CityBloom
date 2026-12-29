import { Color } from 'three';
import { FINDS } from '../../data/dig';
import type { Lump } from './lump';
import { Soup, type P } from './soup';

/**
 * The digger (docs/plans/the-dig.md): the bones of a very large dinosaur in a hard hat, who was brushing the earth off a
 * smaller one, who had found a smaller one, who had found a snail. In the lot's own metres, y over the pit's deepest floor.
 */

const C = (hex: string) => new Color(hex);
const BONE = C('#f6eed9');
const SHADE = C('#e6d9bb');
const DARK = C('#4a3f38');
const HAT = C('#ffc21f');
const HAT2 = C('#f0a912');
const WOOD = C('#b0743a');
const BRISTLE = C('#f0d9a2');
const IRON = C('#7d8b96');
const RED = C('#e2452c');
const LAMP = C('#fff3bf');

/** Its back from the hips to the shoulders, its neck, and its tail from the hips to the bow on the end. */
export const BACK: readonly P[] = [
  [3, 3.0, 11.5],
  [0.6, 3.2, 9.2],
  [-2.2, 3.3, 6.2],
  [-4.6, 3.1, 2.9],
  [-6.2, 2.8, -0.4],
];
const NECK: readonly P[] = [
  [-6.2, 2.8, -0.4],
  [-7.1, 2.9, -3.4],
  [-6.8, 3.0, -6.2],
  [-5.7, 2.75, -8.2],
];
export const TAIL: readonly P[] = [
  [3, 3.0, 11.5],
  [5.4, 2.25, 13.1],
  [8.2, 1.5, 14.3],
  [11.4, 1.2, 14.5],
  [14.3, 1.2, 13],
  [16, 1.25, 10],
  [16.1, 1.3, 6.6],
  [14.9, 1.4, 3.8],
  [13, 1.5, 2.3],
];

const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: P): P => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** So far along a line of points (0 to 1, a point to a share): where that is, and which way it goes there. */
export function along(line: readonly P[], t: number): { at: P; way: P } {
  const f = Math.max(0, Math.min(line.length - 1.0001, t * (line.length - 1)));
  const i = Math.floor(f);
  const u = f - i;
  const [a, b] = [line[i]!, line[i + 1]!];
  const before = line[i - 1] ?? add(a, add(b, a, -1), -1);
  const after = line[i + 2] ?? add(b, add(b, a, -1));
  const at = [0, 1, 2].map((k) => {
    const [p, q, r, s] = [before[k]!, a[k]!, b[k]!, after[k]!];
    return 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u); // prettier-ignore
  }) as unknown as P;
  const way = unit([0, 1, 2].map((k) => {
    const [p, q, r, s] = [before[k]!, a[k]!, b[k]!, after[k]!];
    return 0.5 * (r - p + 2 * (2 * p - 5 * q + 4 * r - s) * u + 3 * (3 * q - p - 3 * r + s) * u * u);
  }) as unknown as P); // prettier-ignore
  return { at, way };
}

/** How much there is of a drawing: from the map, on foot on a phone, and on anything else. */
export type Detail = 0 | 1 | 2;

/** Everything of one heap put somewhere, turned about the y axis and nodding (about its own z), and so much bigger. */
function put(s: Soup, o: Soup, at: P, yaw = 0, size = 1, nod = 0): void {
  const [c, d] = [Math.cos(yaw), Math.sin(yaw)];
  const [e, f] = [Math.cos(nod), Math.sin(nod)];
  const turn = (x: number, y: number, z: number): P => {
    const [u, v] = [x * e - y * f, x * f + y * e];
    return [u * c + z * d, v, -u * d + z * c];
  };
  for (let i = 0; i < o.pos.length; i += 3) {
    const p = turn(o.pos[i]! * size, o.pos[i + 1]! * size, o.pos[i + 2]! * size);
    s.pos.push(at[0] + p[0], at[1] + p[1], at[2] + p[2]);
    s.nrm.push(...turn(o.nrm[i]!, o.nrm[i + 1]!, o.nrm[i + 2]!));
    s.col.push(o.col[i]!, o.col[i + 1]!, o.col[i + 2]!);
  }
}

/** A bone from p to q, with a knob or two at either end, as in a cartoon. */
function bone(s: Soup, p: P, q: P, r: number, detail: Detail): void {
  s.pipe(p, q, r, BONE, [4, 6, 8][detail]!, r * 0.92);
  if (!detail) return;
  const w = unit(add(q, p, -1));
  const side = unit([w[2], 0, -w[0]]);
  const n = detail > 1 ? [7, 5] : [5, 4];
  for (const [e, k] of [
    [p, -1],
    [q, 1],
  ] as const)
    // prettier-ignore
    for (const o of detail > 1 ? [-0.62, 0.62] : [0])
      s.egg(add(add(e, side, o * r), w, k * r * 0.25), [r * 1.28, r * 1.28, r * 1.28], BONE, n[0], n[1]);
}

/** The bones along a line: one behind the other, each with a fin on top. */
function spine(
  s: Soup,
  line: readonly P[],
  n: number,
  r0: number,
  r1: number,
  detail: Detail,
  from = 0,
): void {
  for (let k = 0; k < n; k++) {
    const share = (u: number) => from + ((k + u) / n) * (1 - from);
    const { at, way } = along(line, share(0.5));
    const r = r0 + (r1 - r0) * share(0.5);
    const [a, b] = [along(line, share(0.08)).at, along(line, share(0.92)).at];
    s.pipe(a, b, r, k % 2 ? BONE : SHADE, [5, 6, 9][detail]!, r * 0.88);
    if (detail && r > 0.13)
      s.pipe(add(at, [0, r * 0.4, 0]), add(at, add([0, r * 1.9, 0], way, -r * 0.7)), r * 0.42, BONE, 4, r * 0.2); // prettier-ignore
    if (detail > 1) s.egg(b, [r * 1.12, r * 1.12, r * 1.12], BONE, 8, 5);
  }
}

/** Its ribs, eight a side: how far along its back each pair is, and how far out it goes (m). */
export const RIBS = Array.from({ length: 8 }, (_, k) => {
  const { at, way } = along(BACK, 0.14 + k * 0.088);
  const l = Math.hypot(way[0], way[2]);
  return {
    k,
    at,
    across: [way[2] / l, 0, -way[0] / l] as P,
    wide: [1.35, 1.7, 1.95, 2.08, 2.08, 1.95, 1.7, 1.4][k]!,
  };
});
/** A point of a rib: `u` from 0 at the back to 1 at its foot, on one side (−1 or 1). */
export function ribAt(k: number, side: number, u: number): P {
  const { at, across, wide } = RIBS[k]!;
  const a = u * 2.35;
  const high = (at[1] - 0.16) / (1 - Math.cos(2.35));
  return add(add(at, across, side * Math.sin(a) * wide), [0, 1, 0], -(1 - Math.cos(a)) * high);
}
/** One pair of them, each to be moved by itself: about its place on the back. */
export function ribSoup(k: number, detail: Detail): Soup {
  const s = new Soup();
  const n = [4, 6, 9][detail]!;
  const o = RIBS[k]!.at;
  const from = (p: P): P => [p[0] - o[0], p[1], p[2] - o[2]];
  for (const side of [-1, 1])
    for (let j = 0; j < n; j++) {
      const [a, b] = [from(ribAt(k, side, j / n)), from(ribAt(k, side, (j + 1) / n))];
      const r = (u: number) => 0.13 - 0.05 * u;
      s.pipe(a, b, r(j / n), k % 2 ? BONE : SHADE, [3, 5, 7][detail]!, r((j + 1) / n));
    }
  return s;
}

/** Its hips: as big as a bath, and as good to sit in. */
function hips(detail: Detail): Soup {
  const s = new Soup();
  const n = [9, 12, 18][detail]!;
  s.lathe([0, 0, 0], [[0.3, -0.55], [1.05, -0.45], [1.5, -0.05], [1.62, 0.36], [1.5, 0.44]], n, BONE, { squash: 0.62 }); // prettier-ignore
  s.lathe(
    [0, 0, 0],
    [
      [1.5, 0.44],
      [1.32, 0.3],
      [1.05, -0.1],
      [0, -0.2],
    ],
    n,
    SHADE,
    { squash: 0.6 },
  );
  if (detail) for (const x of [-1, 1]) s.egg([x * 1.5, 0.34, 0], [0.24, 0.2, 0.42], BONE, 8, 5);
  return s;
}

/** Its head, looking along +x, smiling, with its hat on: a metre is a metre at size 1. */
function skull(detail: Detail): Soup {
  const s = new Soup();
  const n = [7, 9, 14][detail]!;
  const m = [4, 5, 8][detail]!;
  s.egg([0, 0.32, 0], [0.74, 0.58, 0.58], BONE, n, m);
  s.egg([0.95, 0.12, 0], [0.92, 0.36, 0.46], BONE, n, m);
  // (Its mouth is open a little, and it goes up at the back.)
  s.egg([0.78, -0.46, 0], [0.86, 0.15, 0.4], SHADE, n, m - 1);
  for (const z of [-1, 1]) {
    s.egg([0.42, 0.42, z * 0.46], [0.19, 0.22, 0.14], DARK, detail ? 8 : 5, detail ? 5 : 3);
    if (!detail) continue;
    s.egg([0.47, 0.48, z * 0.585], [0.055, 0.06, 0.03], BONE, 6, 4);
    s.egg([1.66, 0.3, z * 0.17], [0.08, 0.05, 0.06], DARK, 6, 4);
    for (let k = 0; k < 6; k++) {
      const x = 0.5 + k * 0.21;
      const w = 0.4 * Math.sqrt(Math.max(0.05, 1 - ((x - 0.95) / 0.95) ** 2));
      s.box([x, -0.17 - (k % 2) * 0.012, z * w], [0.13, 0.17, 0.08], BONE);
    }
  }
  // Safety first.
  const y = 0.55;
  s.lathe([-0.04, y, 0], [[0.78, 0], [0.74, 0.22], [0.56, 0.48], [0.28, 0.62], [0, 0.66]], detail ? n + 2 : 7, HAT); // prettier-ignore
  s.lathe(
    [0.03, y, 0],
    [
      [0.78, -0.03],
      [1.0, -0.02],
      [1.0, 0.04],
      [0.76, 0.06],
    ],
    detail ? n + 2 : 7,
    HAT2,
  );
  if (detail) {
    s.box([-0.04, y + 0.62, 0], [0.9, 0.12, 0.2], HAT2);
    s.pipe([0.6, y + 0.3, 0], [0.86, y + 0.3, 0], 0.15, IRON, 8, 0.18);
    s.pipe([0.86, y + 0.3, 0], [0.875, y + 0.3, 0], 0.15, LAMP, 8);
  }
  return s;
}

/** A brush, its handle at 0 and its bristles at (l, 0), looking along +x. */
function brush(s: Soup, at: P, to: P, l: number, detail: Detail): void {
  const w = unit(add(to, at, -1));
  const p = (k: number) => add(at, w, k * l);
  s.pipe(p(-0.35), p(0.42), 0.05 * l, WOOD, detail ? 6 : 3, 0.065 * l);
  s.pipe(p(0.42), p(0.58), 0.12 * l, IRON, detail ? 8 : 4, 0.14 * l);
  s.pipe(p(0.58), p(1), 0.14 * l, BRISTLE, detail ? 9 : 4, 0.24 * l);
}
/** A hand round something. */
function hand(s: Soup, at: P, r: number, detail: Detail): void {
  s.egg(at, [r, r, r], BONE, detail ? 7 : 4, detail ? 5 : 3);
  if (detail) for (let k = 0; k < 3; k++) s.egg(add(at, [(k - 1) * r * 0.85, -r * 0.5, -r * 0.7]), [r * 0.42, r * 0.62, r * 0.42], BONE, 6, 4); // prettier-ignore
}

/** The big one's arm turns at its elbow; the small ones' at the shoulder. Where, and which way its brush goes. */
export const ELBOW: P = [-4.3, 1.75, -6.2];
const WRIST: P = [-2.35, 1.5, -8.7];
const TIP: P = [-0.72, 0.72, -9.75];

/** The big one without its ribs and the arm with the brush, as far as it shows in a state. */
export function digger(state: number, detail: Detail): Soup {
  const all = new Soup();
  put(all, hips(detail), [3, 3.22, 11.5], Math.atan2(-1.6, 2.4) + 0.05);
  spine(all, BACK, detail ? 15 : 9, 0.3, 0.3, detail, 0.08);
  spine(all, TAIL, detail ? 28 : 15, 0.3, 0.085, detail, 0.05);
  const limb = (...p: P[]) => {
    for (let k = 0; k + 1 < p.length; k++) bone(all, p[k]!, p[k + 1]!, [0.25, 0.19, 0.13][k]!, detail);
  };
  // Its legs are folded under it. (Nobody says so before the third hole: a bath has none, and no more has a boat.)
  if (state > 2) {
    limb([4.1, 2.75, 10.9], [7.7, 1.45, 7.6], [4.6, 0.3, 6.2], [5.6, 0.16, 4.9]);
    limb([1.9, 2.75, 12.6], [-2.4, 1.4, 14.3], [0.6, 0.3, 15.6], [2.0, 0.16, 15.7]);
    // A bow on the end of its tail: somebody was fond of it.
    const { at } = along(TAIL, 0.985);
    for (const k of [-1, 1]) all.pipe(at, add(at, [k * 0.3, 0.22, k * 0.24]), 0.04, RED, detail ? 7 : 4, 0.19); // prettier-ignore
    all.egg(at, [0.12, 0.12, 0.12], RED, 6, 4);
  }
  if (state > 3) {
    // (Before that there is a sheet over them.)
    spine(all, NECK, detail ? 7 : 5, 0.28, 0.25, detail, 0.05);
    limb([-5.6, 2.4, -0.9], ELBOW);
    limb([-6.9, 2.4, 0.2], [-10.2, 1.4, -3.2], [-9.7, 0.3, -6.7]);
    hand(all, [-9.7, 0.2, -6.9], 0.3, detail);
    put(all, skull(detail), ...HEAD);
  }
  // (What lies in the earth isn't drawn: under the floor, or beyond the walls of the first two holes.)
  const low = [0, 2.5, 1.5, 0.65, -1][state]!;
  const wall = [0, 8.8, 1.8, -99, -99][state]!;
  const s = new Soup();
  for (let k = 0; k < all.pos.length; k += 9) {
    if (Math.max(all.pos[k + 1]!, all.pos[k + 4]!, all.pos[k + 7]!) < low) continue;
    if (Math.max(all.pos[k + 2]!, all.pos[k + 5]!, all.pos[k + 8]!) < wall) continue;
    for (let j = 0; j < 9; j++) {
      s.pos.push(all.pos[k + j]!);
      s.nrm.push(all.nrm[k + j]!);
      s.col.push(all.col[k + j]!);
    }
  }
  return s;
}
/** Where its head is, how it is turned, how big, and how far it nods. */
const HEAD: [P, number, number, number] = [[-5.0, 2.32, -9.05], 0.12, 1.32, -0.3];
/** The lamp on its hat: it is on. */
export function glowOf(): Soup {
  const [s, lamp] = [new Soup(), new Soup()];
  lamp.pipe([0.88, 0.85, 0], [0.9, 0.85, 0], 0.15, LAMP, 8);
  put(s, lamp, ...HEAD);
  return s;
}

/** Its forearm, and the brush in its hand: about its elbow, at 0. */
export function forearm(detail: Detail): Soup {
  const s = new Soup();
  const from = (p: P): P => add(p, ELBOW, -1);
  bone(s, from(ELBOW), from(WRIST), 0.18, detail);
  hand(s, from(WRIST), 0.3, detail);
  brush(s, from(add(WRIST, [0.12, -0.05, -0.1])), from(TIP), 1.95, detail);
  return s;
}

/** The two it found, and the one that found: where, and how big. */
export const LITTLE = [
  { at: [1.95, 0, -9.75] as P, size: 1 },
  { at: [4.72, 0, -9.75] as P, size: 0.46 },
] as const;
const SHOULDER: P = [0.35, 1.22, -0.1];
/** One of them, looking along +x: at its size of 1 it is as high as a person. Its brushing arm is by itself. */
export function little(detail: Detail): Soup {
  const s = new Soup();
  const line: readonly P[] = [[-2.5, 0.45, 0.1], [-1.7, 0.5, 0], [-0.75, 0.9, 0], [0.3, 1.28, 0], [0.78, 1.55, 0], [1.0, 1.7, 0]]; // prettier-ignore
  spine(s, line, detail ? 14 : 8, 0.055, 0.1, detail && 1);
  s.egg([-0.75, 0.88, 0], [0.24, 0.17, 0.3], BONE, detail ? 9 : 5, detail ? 5 : 3);
  for (let k = 0; k < 4; k++) {
    const { at } = along(line, 0.47 + k * 0.048);
    for (const z of [-1, 1])
      for (let j = 0; j < (detail ? 4 : 2); j++) {
        const p = (u: number): P => add(at, [0, -(1 - Math.cos(u * 2.3)) * 0.3, z * Math.sin(u * 2.3) * 0.3]);
        const m = detail ? 4 : 2;
        s.pipe(p(j / m), p((j + 1) / m), 0.035, BONE, detail ? 4 : 3);
      }
  }
  const small: Detail = detail ? 1 : 0;
  for (const z of [-1, 1]) {
    bone(s, [-0.7, 0.8, z * 0.24], [0.02, 0.42, z * 0.42], 0.075, small);
    bone(s, [0.02, 0.42, z * 0.42], [-0.6, 0.08, z * 0.42], 0.06, small);
  }
  bone(s, [0.35, 1.18, 0.18], [0.62, 0.62, 0.42], 0.055, small);
  bone(s, [0.62, 0.62, 0.42], [0.95, 0.08, 0.36], 0.045, small);
  put(s, skull(small), [1.12, 1.62, 0], 0, 0.42, -0.42);
  return s;
}
/** The arm it brushes with, about its shoulder, at 0. */
export function littleArm(detail: Detail): Soup {
  const s = new Soup();
  const from = (p: P): P => add(p, SHOULDER, -1);
  const small: Detail = detail ? 1 : 0;
  bone(s, from([0.35, 1.18, -0.18]), from([0.78, 0.86, -0.42]), 0.055, small);
  bone(s, from([0.78, 0.86, -0.42]), from([1.2, 0.72, -0.12]), 0.045, small);
  hand(s, from([1.2, 0.72, -0.12]), 0.08, small);
  brush(s, from([1.22, 0.7, -0.1]), from([1.72, 0.32, 0]), 0.62, small);
  return s;
}
export const littleShoulder = SHOULDER;

/** The snail, looking along +x, its foot at 0. It is still going. */
export function snail(detail: Detail): Soup {
  const s = new Soup();
  const n = detail ? 9 : 5;
  s.egg([0, 0.055, 0], [0.24, 0.05, 0.075], C('#c9b26a'), n, 4);
  s.egg([0.2, 0.11, 0], [0.06, 0.09, 0.055], C('#c9b26a'), n, 4);
  for (const z of [-0.03, 0.03]) s.pipe([0.21, 0.17, z], [0.26, 0.27, z * 1.8], 0.012, C('#c9b26a'), 4, 0.02);
  s.pipe([-0.04, 0.19, -0.09], [-0.04, 0.19, 0.09], 0.15, C('#d9803a'), detail ? 12 : 6);
  if (detail) for (const z of [-1, 1]) s.pipe([-0.04, 0.19, z * 0.09], [-0.04, 0.19, z * 0.12], 0.09, C('#f2c27a'), 9, 0.03); // prettier-ignore
  return s;
}
/** Where it is after so many seconds, on its way along the front of the pit: it turns round at the end of it. */
export const SNAIL = { from: 6.15, to: 13.5, z: -9.75, fast: 0.03 };
export function snailAt(t: number): { x: number; back: boolean } {
  const long = SNAIL.to - SNAIL.from;
  const w = (t * SNAIL.fast) % (long * 2);
  return { x: SNAIL.from + (w < long ? w : long * 2 - w), back: w >= long };
}

// ---------------------------------------------------------------- the earth on it

/** Which way it lies there: turned as the back or the tail goes. */
const lie = (line: readonly P[], t: number) => {
  const { at, way } = along(line, t);
  return { at, yaw: Math.atan2(-way[2], way[0]) };
};

/** The earth of a state, by piece: the first lump of a piece is the one somebody knocks off. */
export function bonesEarth(state: number): Lump[] {
  const out: Lump[] = [];
  if (state === 1) {
    const yaw = Math.atan2(-1.6, 2.4) + 0.05;
    for (const k of [0, 1, 2]) {
      const u = (k - 1) * 1.05;
      out.push({ piece: k, at: [3 + u * Math.cos(yaw), 3.2, 11.5 - u * Math.sin(yaw)], half: [0.72, 0.6, 1.2], yaw }); // prettier-ignore
    }
    const back = lie(BACK, 0.17);
    out.push({ piece: 0, at: [back.at[0], 3.12, back.at[2]], half: [0.95, 0.52, 0.6], yaw: back.yaw });
    const tail = lie(TAIL, 0.075);
    out.push({ piece: 2, at: [tail.at[0], 2.75, tail.at[2]], half: [0.95, 0.5, 0.55], yaw: tail.yaw });
  }
  if (state === 2)
    for (let k = 0; k < FINDS.bones.pieces[1]; k++) {
      const { at, yaw } = lie(BACK, 0.2 + k * 0.142);
      out.push({ piece: k, at: [at[0], 2.55, at[2]], half: [1.12, 1.05, 2.05], yaw });
    }
  if (state === 3) {
    out.push({ piece: 0, at: [7.6, 1.25, 7.6], half: [0.85, 0.72, 0.8] });
    for (const [piece, t] of [
      [1, 0.27],
      [1, 0.36],
      [2, 0.45],
      [2, 0.54],
      [3, 0.63],
      [3, 0.72],
      [4, 0.94],
      [4, 0.83],
    ] as const) {
      // prettier-ignore
      const { at, yaw } = lie(TAIL, t);
      out.push({ piece, at: [at[0], at[1] - 0.02, at[2]], half: [1.35, 0.52, 0.52], yaw });
    }
  }
  if (state === 4) {
    out.push({ piece: 0, at: [-4.5, 2.45, -9.2], half: [1.75, 1.35, 1.2] });
    out.push({ piece: 0, at: [-6.7, 2.7, -6.9], half: [0.8, 0.8, 1.1] });
    out.push({ piece: 1, at: [-1.75, 1.25, -9.2], half: [1.25, 0.72, 0.72], yaw: 0.35 });
    out.push({ piece: 2, at: [1.75, 0.98, -9.75], half: [1.55, 1.02, 0.7] });
    out.push({ piece: 3, at: [4.65, 0.5, -9.75], half: [0.85, 0.52, 0.45] });
    out.push({ piece: 4, at: [6.2, 0.2, -9.75], half: [0.4, 0.27, 0.32] });
  }
  return out;
}

/** What the diggers have put a sheet over in the third state: its neck and its arms. "Not that one yet." */
export const SHEET: Lump = { piece: 0, at: [-7, 1.55, -3.7], half: [3.9, 1.75, 2.9] };
