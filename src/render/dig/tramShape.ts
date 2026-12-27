import { Color } from 'three';
import { modelRng } from '../assets/builder';
import { face, type Lump } from './lump';
import { Soup, type P } from './soup';

/**
 * The 8:14 (docs/plans/the-dig.md): two cars of a tram from 1911, coupled, what the driver left in it, and the earth on
 * them. The tram's own metres: x along it (0 is the coupling, the driver at −x), y up from the rails, z across (the road
 * is at −z).
 */

const C = (hex: string) => new Color(hex);
const GREEN = C('#1f7a55');
const DARK = C('#155a3f');
const CREAM = C('#f7ebcd');
const ROOF = C('#e6dcc2');
const BRASS = C('#e9b93f');
const GLASS = C('#bfe0de');
const WOOD = C('#b0743a');
const SEAT = C('#c98a4b');
const IRON = C('#4b5157');
const INK = C('#2b2f33');
const RED = C('#d6412f');
const LIT = C('#fff3bf');

/** One car: half its length, half the saloon's, half its width; and how far from the coupling its middle is (m). */
export const CAR = { half: 5.25, saloon: 3.55, wide: 1.15, off: 6.05 };
/** From end to end, halved. */
export const TRAM_HALF = CAR.off + CAR.half;
/** Where its lamps are along it, the inner two first; and how high (m). */
export const LAMPS_AT = [-1.5, 1.5, -10.6, 10.6] as const;
export const LAMP_HIGH = 3.93;
/** The bell by the driver, and his lunch. */
export const BELL_AT = [-10.35, 2.38, -1.02] as const;
export const LUNCH_AT = [-11.0, 1.66, -0.28] as const;

/** A band of the roof from x0 to x1, between two lines (z, y each), looking up and out. */
function strip(
  s: Soup,
  x0: number,
  x1: number,
  a: readonly [number, number],
  b: readonly [number, number],
  col: Color,
  down = false,
): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let n: P = [0, (b[0] - a[0]) / l, -(b[1] - a[1]) / l];
  if (n[1] < 0 !== down || (Math.abs(n[1]) < 1e-6 && n[2] * (a[0] + b[0]) < 0)) n = [0, -n[1], -n[2]];
  face(s, [[x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]]], n, col); // prettier-ignore
}

/** Strokes of the figures one needs for the time, on a grid of 3 by 5. */
const FIGURES: Record<string, readonly (readonly [number, number, number, number])[]> = {
  '8': [[0, 0, 1, 5], [2, 0, 3, 5], [1, 0, 2, 1], [1, 2, 2, 3], [1, 4, 2, 5]],
  ':': [[1, 1, 2, 2], [1, 3, 2, 4]],
  '1': [[1, 0, 2, 5], [0, 3, 1, 4]],
  '4': [[2, 0, 3, 5], [0, 2, 2, 3], [0, 3, 1, 5]],
  '3': [[2, 0, 3, 5], [0, 0, 2, 1], [0, 2, 2, 3], [0, 4, 2, 5]],
}; // prettier-ignore

/**
 * A few figures on a face: `at` is the middle of them, `right` the way they are read along it, `n` the way it looks;
 * `h` high.
 */
export function figures(s: Soup, text: string, at: P, right: P, n: P, h: number, col: Color): void {
  const u = h / 5;
  const wide = [...text].reduce((w, c) => w + (c === ':' ? 2.6 : 4), -1) * u;
  let x = -wide / 2;
  for (const c of text) {
    const from = c === ':' ? x - u * 0.7 : x;
    for (const [a, b, c1, d] of FIGURES[c] ?? []) {
      const p = (i: number, j: number): P => {
        const [along, up] = [from + i * u, (j - 2.5) * u];
        return [at[0] + right[0] * along, at[1] + up, at[2] + right[2] * along];
      };
      face(s, [p(a, b), p(c1, b), p(c1, d), p(a, d)], n, col);
    }
    x += (c === ':' ? 2.6 : 4) * u;
  }
}

/** A wheel on its side. */
function wheel(s: Soup, x: number, z: number, fine: boolean): void {
  const out = Math.sign(z);
  s.pipe([x, 0.42, z - 0.07], [x, 0.42, z + 0.07], 0.42, IRON, fine ? 14 : 8);
  if (fine) s.pipe([x, 0.42, z + out * 0.07], [x, 0.42, z + out * 0.11], 0.15, BRASS, 8);
}

/** One car, its middle at (x, 0); `lead`: which way its own end looks. `fine`: for whoever stands beside it. */
function car(s: Soup, x: number, lead: 1 | -1, fine: boolean): void {
  const { half: H, saloon: S, wide: W } = CAR;
  const box = (u: number, y: number, z: number, w: number, h: number, d: number, col: Color, top = col) =>
    s.box([x + u, y, z], [w, h, d], col, 0, top);

  for (const u of [-1.4, 1.4]) for (const z of [-0.92, 0.92]) wheel(s, x + u, z, fine);
  box(0, 0.72, 0, S * 2 + 0.1, 0.2, 2.1, DARK, WOOD);
  if (fine) for (const z of [-1, 1]) box(0, 0.5, z * 1.0, 4.3, 0.16, 0.1, INK);

  for (const z of [-1, 1]) {
    // The panel under the windows, with its lines of gold.
    box(0, 1.2, z * (W - 0.05), S * 2, 0.78, 0.09, GREEN);
    box(0, 1.63, z * W, S * 2 + 0.04, 0.1, 0.12, CREAM);
    box(0, 2.62, z * W, H * 2 - 0.5, 0.2, 0.1, CREAM);
    if (fine) {
      for (const y of [0.92, 1.48]) face(s, [[x - S + 0.15, y, z * (W + 0.004)], [x + S - 0.15, y, z * (W + 0.004)], [x + S - 0.15, y + 0.035, z * (W + 0.004)], [x - S + 0.15, y + 0.035, z * (W + 0.004)]], [0, 0, z], BRASS); // prettier-ignore
      face(s, [[x - S, 2.54, z * (W + 0.06)], [x + S, 2.54, z * (W + 0.06)], [x + S, 2.58, z * (W + 0.06)], [x - S, 2.58, z * (W + 0.06)]], [0, 0, z], BRASS); // prettier-ignore
    }
    // Six windows a side: from near by one looks in.
    const n = 6;
    for (let k = 0; k <= n; k++) {
      const u = -S + 0.06 + (k * (S * 2 - 0.12)) / n;
      if (fine) box(u, 2.1, z * (W - 0.04), 0.13, 0.86, 0.09, CREAM);
      else if (k < n) {
        const w = (S * 2 - 0.12) / n;
        const p = (i: number, y: number): P => [x + u + i, y, z * (W - 0.02)];
        face(s, [p(0.09, 1.7), p(w - 0.09, 1.7), p(w - 0.09, 2.5), p(0.09, 2.5)], [0, 0, z], GLASS);
        face(s, [p(-0.09, 1.66), p(0.09, 1.66), p(0.09, 2.54), p(-0.09, 2.54)], [0, 0, z], CREAM);
      }
    }
  }
  // The saloon's ends, with a door each; and the seats, all of them facing the same way.
  for (const e of [-1, 1]) {
    for (const z of [-1, 1]) box(e * S, 1.72, z * 0.76, 0.08, 1.8, 0.7, CREAM);
    box(e * S, 1.6, 0, 0.05, 1.55, 0.84, WOOD);
    if (fine) box(e * (S + 0.03), 2.02, 0, 0.03, 0.5, 0.56, GLASS);
  }
  if (fine)
    for (let k = 0; k < 6; k++)
      for (const z of [-0.62, 0.62]) {
        const u = -2.7 + k * 1.05;
        box(u, 1.2, z, 0.42, 0.08, 0.78, SEAT);
        box(u + 0.22, 1.5, z, 0.06, 0.62, 0.78, SEAT);
      }

  // A platform at either end: open to the road's side, a rounded front, and a brass post to hold on to.
  for (const e of [-1, 1] as const) {
    box(e * (S + 0.86), 0.55, 0, 1.72, 0.14, 2.0, DARK, WOOD);
    const round: readonly (readonly [number, number])[] = [
      [4.15, 1.05],
      [4.85, 0.98],
      [H, 0.5],
      [H, -0.5],
      [4.85, -0.98],
    ];
    for (let k = 0; k + 1 < round.length; k++) {
      const [a, b] = [round[k]!, round[k + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: P = [(e * Math.abs(b[1] - a[1])) / l, 0, (Math.sign(a[1] + b[1]) * Math.abs(b[0] - a[0])) / l];
      const p = (q: readonly [number, number], y: number, inner = 0): P => [x + e * (q[0] - inner), y, q[1] * (1 - inner)]; // prettier-ignore
      face(s, [p(a, 0.5), p(b, 0.5), p(b, 1.62), p(a, 1.62)], n, GREEN);
      face(s, [p(a, 0.62, 0.06), p(b, 0.62, 0.06), p(b, 1.62, 0.06), p(a, 1.62, 0.06)], [-n[0], 0, -n[2]], WOOD); // prettier-ignore
      face(s, [p(a, 1.62), p(b, 1.62), p(b, 1.62, 0.06), p(a, 1.62, 0.06)], [0, 1, 0], CREAM);
      if (fine) face(s, [p(a, 1.44, -0.002), p(b, 1.44, -0.002), p(b, 1.49, -0.002), p(a, 1.49, -0.002)], n, BRASS); // prettier-ignore
    }
    for (const z of [-0.98, 0.98]) s.pipe([x + e * 4.85, 0.6, z], [x + e * 4.85, 2.72, z], 0.04, BRASS, fine ? 6 : 3); // prettier-ignore
    box(e * (S + 0.62), 0.27, -1.22, 1.1, 0.08, 0.42, WOOD);
    if (fine) {
      box(e * (S + 0.62), 0.42, -1.06, 1.1, 0.24, 0.04, DARK);
      s.pipe([x + e * 3.66, 0.62, -1.02], [x + e * 3.66, 1.9, -1.02], 0.03, BRASS, 5);
    }
    box(e * (H + 0.12), 0.62, 0, 0.24, 0.18, 1.1, RED);
  }

  // The roof, with a row of little windows along the top of it.
  const [R, T] = [H - 0.05, H - 0.75];
  strip(s, x - R, x + R, [-1.3, 2.7], [1.3, 2.7], CREAM, true);
  for (const z of [-1, 1]) {
    strip(s, x - R, x + R, [z * 1.3, 2.7], [z * 1.12, 2.84], ROOF);
    strip(s, x - R, x + R, [z * 1.12, 2.84], [z * 0.6, 2.94], ROOF);
    strip(s, x - T, x + T, [z * 0.6, 2.94], [z * 0.6, 3.22], GREEN);
    strip(s, x - T - 0.08, x + T + 0.08, [z * 0.72, 3.22], [z * 0.4, 3.35], ROOF);
    strip(s, x - T - 0.08, x + T + 0.08, [z * 0.4, 3.35], [0, 3.39], ROOF);
    const n = fine ? 9 : 5;
    for (let k = 0; k < n; k++) {
      const w = (T * 2 - 0.3) / n;
      const u = -T + 0.15 + k * w;
      const open = fine && z < 0 && k === 6 ? 0.1 : 0;
      face(s, [[x + u + 0.07, 2.99, z * (0.606 + open)], [x + u + w - 0.07, 2.99, z * (0.606 + open)], [x + u + w - 0.07, 3.18, z * 0.606], [x + u + 0.07, 3.18, z * 0.606]], [0, 0, z], GLASS); // prettier-ignore
    }
  }
  for (const e of [-1, 1]) {
    const end = (list: readonly (readonly [number, number])[], at: number, y0: number) => {
      for (let k = 0; k + 1 < list.length; k++) {
        const [a, b] = [list[k]!, list[k + 1]!];
        face(
          s,
          [
            [at, y0, a[0]],
            [at, y0, b[0]],
            [at, b[1], b[0]],
            [at, a[1], a[0]],
          ],
          [e, 0, 0],
          ROOF,
        );
      }
    };
    end([[-1.3, 2.7], [-1.12, 2.84], [-0.6, 2.94], [0.6, 2.94], [1.12, 2.84], [1.3, 2.7]], x + e * R, 2.7); // prettier-ignore
    end(
      [
        [-0.72, 3.22],
        [-0.4, 3.35],
        [0, 3.39],
        [0.4, 3.35],
        [0.72, 3.22],
      ],
      x + e * (T + 0.08),
      2.94,
    );
  }

  // Where it goes, for whoever is waiting: on its own end, and over the windows.
  box(lead * (H + 0.02), 2.96, 0, 0.1, 0.36, 1.35, INK);
  figures(s, '8:14', [x + lead * (H + 0.075), 2.96, 0], [0, 0, -lead], [lead, 0, 0], 0.24, CREAM);
  box(0, 2.98, -1.24, 1.7, 0.46, 0.07, INK);
  figures(s, '8:14', [x, 2.98, -1.28], [-1, 0, 0], [0, 0, -1], 0.32, CREAM);
}

/** A lamp on the roof at x, looking that way; its glass is left out for whoever draws it alight. */
function lamp(s: Soup, x: number, way: 1 | -1, fine: boolean, glass: Color): void {
  const y = LAMP_HIGH;
  s.pipe([x, 2.92, 0], [x, 3.66, 0], 0.05, IRON, fine ? 6 : 3);
  s.pipe([x - way * 0.2, y, 0], [x + way * 0.2, y, 0], 0.26, BRASS, fine ? 12 : 7, 0.33);
  if (fine) s.pipe([x, y + 0.24, 0], [x, y + 0.4, 0], 0.1, BRASS, 7, 0.06);
  s.pipe([x + way * 0.2, y, 0], [x + way * 0.215, y, 0], 0.27, glass, fine ? 12 : 7);
}
/** Which way a lamp looks: the inner two at each other. */
export const lampWay = (k: number): 1 | -1 => (k === 0 || k === 3 ? 1 : -1);

/**
 * The whole tram as it is in a state: before the last there is nothing under its windows to be seen, and nothing under
 * its roof before the third.
 */
export function tramSoup(fine: boolean, state: number, coarse = false): Soup {
  const s = new Soup(coarse ? 6 : 99);
  const all = new Soup(coarse ? 6 : 99);
  car(all, -CAR.off, -1, fine);
  car(all, CAR.off, 1, fine);
  all.box([0, 0.66, 0], [1.7, 0.1, 0.12], IRON);
  LAMPS_AT.forEach((x, k) => lamp(all, x, lampWay(k), fine, k === 1 ? LIT : CREAM));
  if (fine && state > 2) {
    // The bell, which says not to; and the driver's place, his lunch beside it.
    const [bx, by, bz] = BELL_AT;
    all.pipe([bx, 2.7, bz], [bx, by + 0.14, bz], 0.02, IRON, 4);
    all.lathe([bx, by - 0.12, bz], [[0, 0], [0.19, 0], [0.16, 0.07], [0.12, 0.22], [0.05, 0.29], [0, 0.3]], 10, BRASS); // prettier-ignore
    all.pipe([bx, by - 0.1, bz], [bx, by - 0.42, bz], 0.012, CREAM, 4);
    all.box([bx, by - 0.5, bz], [0.26, 0.17, 0.02], CREAM);
    for (const y of [0.05, 0, -0.05]) all.box([bx, by - 0.5 + y, bz - 0.012], [0.17, 0.016, 0.004], INK);
  }
  if (fine && state > 3) {
    const [lx, ly, lz] = LUNCH_AT;
    all.box([lx + 0.02, ly - 0.02, lz], [0.42, 0.04, 1.1], WOOD);
    all.pipe([-10.95, 0.62, 0.55], [-10.95, 1.75, 0.55], 0.13, IRON, 8);
    all.pipe([-10.95, 1.75, 0.55], [-10.95, 1.82, 0.55], 0.17, BRASS, 10);
    all.pipe([-10.95, 1.86, 0.55], [-10.62, 1.86, 0.62], 0.025, BRASS, 5);
    // A cloth in squares, a flask and an apple.
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        all.box([lx - 0.13 + i * 0.09, ly + 0.006, lz - 0.2 + j * 0.13], [0.09, 0.008, 0.13], (i + j) % 2 ? RED : CREAM); // prettier-ignore
    all.pipe([lx, ly, lz + 0.42], [lx, ly + 0.3, lz + 0.42], 0.065, C('#3f8fc4'), 8);
    all.pipe([lx, ly + 0.3, lz + 0.42], [lx, ly + 0.38, lz + 0.42], 0.05, RED, 8);
    all.egg([lx + 0.02, ly + 0.07, lz - 0.38], [0.075, 0.07, 0.075], C('#d8362a'), 7, 5);
  }
  // (What lies in the earth is not drawn: faces from the floor of the pit down, but for a little.)
  const low = [0, 3.35, 2.35, 1.5, -1][state]!;
  for (let k = 0; k < all.pos.length; k += 9) {
    if (Math.max(all.pos[k + 1]!, all.pos[k + 4]!, all.pos[k + 7]!) < low) continue;
    for (let j = 0; j < 9; j++) {
      s.pos.push(all.pos[k + j]!);
      s.nrm.push(all.nrm[k + j]!);
      s.col.push(all.col[k + j]!);
    }
  }
  return s;
}

/** What shines of it by itself: the one lamp that is on, and with everything up all of them, and the saloon's. */
export function glowSoup(state: number, all: boolean): Soup {
  const s = new Soup();
  LAMPS_AT.forEach((x, k) => {
    if (!all && k !== 1) return;
    const way = lampWay(k);
    s.pipe([x + way * 0.216, LAMP_HIGH, 0], [x + way * 0.222, LAMP_HIGH, 0], 0.25, LIT, 12);
  });
  if (all && state > 3)
    for (const c of [-CAR.off, CAR.off])
      for (const u of [-2.2, 0, 2.2]) s.egg([c + u, 2.58, 0], [0.13, 0.1, 0.13], LIT, 7, 4);
  return s;
}

/** The driver's sandwich after so many bites (one is his). */
export const BITES = 6;
export function sandwich(bites: number): Soup {
  const s = new Soup();
  const [bread, crust, cheese, pickle] = [C('#f3dcae'), C('#b9763a'), C('#f6c12f'), C('#6f9a3a')];
  const w = 0.06;
  for (let k = Math.min(bites, BITES - 1); k < BITES; k++) {
    // (Where it was bitten it is a bit shorter than elsewhere.)
    const bitten = k === bites;
    const d = bitten ? 0.17 : 0.26;
    const x = (k - (BITES - 1) / 2) * w;
    const last = k === BITES - 1;
    for (const y of [0.03, 0.12]) s.box([x, y, 0], [w, 0.05, d], last ? crust : bread);
    if (last) continue;
    s.box([x, 0.065, 0], [w, 0.022, d + 0.03], cheese);
    s.box([x, 0.086, 0.01], [w, 0.02, d - 0.02], pickle);
  }
  return s;
}

/** An umbrella, open, its handle at 0: white where it takes a colour. */
export function umbrella(): Soup {
  const s = new Soup();
  s.lathe([0, 0.95, 0], [[0.62, 0], [0.5, 0.17], [0.26, 0.3], [0, 0.35]], 8, C('#ffffff')); // prettier-ignore
  s.pipe([0, 0.06, 0], [0, 1.4, 0], 0.018, C('#8a5a34'), 4);
  s.pipe([0, 0.06, 0], [0.09, 0, 0], 0.024, C('#8a5a34'), 4);
  s.pipe([0.09, 0, 0], [0.15, 0.09, 0], 0.024, C('#8a5a34'), 4);
  return s;
}

/** The rails, the stop, and what somebody left at it: the fourth state's. In the lot's metres across, `x0` to `x1`. */
export const STOP_AT = { x: -14.6, z: -2.9 };
export function stopSoup(x0: number, x1: number, fine: boolean): Soup {
  const s = new Soup(fine ? 99 : 6);
  const r = modelRng(814);
  const SETT = ['#a99c88', '#9c907c', '#b5a994'].map(C);
  for (const z of [-0.74, 0.74]) s.box([(x0 + x1) / 2, 0.06, z], [x1 - x0, 0.08, 0.1], C('#8d979e'));
  if (fine)
    for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.95)
      for (const z of [-1.15, -0.35, 0.35, 1.15])
        if (r() < 0.72) s.box([x + (r() - 0.5) * 0.2, 0.025, z], [0.7, 0.05, 0.42], SETT[Math.floor(r() * 3)]!, (r() - 0.5) * 0.1); // prettier-ignore
  // The stop: a post with a sign on it, a bench, a bag and a newspaper.
  const { x, z } = STOP_AT;
  s.pipe([x, 0, z], [x, 2.7, z], 0.06, DARK, 7);
  s.box([x, 2.45, z], [1.25, 0.6, 0.08], CREAM);
  s.box([x, 2.45, z], [1.35, 0.7, 0.05], RED);
  figures(s, '8:14', [x, 2.45, z - 0.045], [-1, 0, 0], [0, 0, -1], 0.34, INK);
  figures(s, '8:14', [x, 2.45, z + 0.045], [1, 0, 0], [0, 0, 1], 0.34, INK);
  s.box([x + 1.9, 0.48, z], [1.7, 0.08, 0.5], WOOD);
  s.box([x + 1.9, 0.86, z - 0.24], [1.7, 0.3, 0.06], WOOD);
  for (const u of [-0.7, 0.7]) s.box([x + 1.9 + u, 0.23, z], [0.09, 0.46, 0.42], IRON);
  s.box([x + 3.2, 0.24, z + 0.05], [0.62, 0.46, 0.24], C('#a8623a'));
  if (fine) {
    s.box([x + 3.2, 0.52, z + 0.05], [0.2, 0.05, 0.05], INK);
    for (const u of [-0.18, 0.18]) s.box([x + 3.2 + u, 0.24, z + 0.05], [0.05, 0.47, 0.25], BRASS);
    s.box([x + 1.5, 0.53, z], [0.34, 0.02, 0.26], CREAM, 0.3);
  }
  return s;
}

// ---------------------------------------------------------------- the earth on it

/** The earth of a state, by piece. */
export function lumpsOf(state: number): Lump[] {
  const out: Lump[] = [];
  /** The four halves of cars, from the driver's end: their middles. */
  const quarters = [-8.7, -3.35, 3.35, 8.7];
  if (state === 1)
    for (const k of [0, 1]) out.push({ piece: k, at: [LAMPS_AT[k]!, 3.84, 0], half: [0.56, 0.55, 0.56] });
  if (state === 2)
    quarters.forEach((x, piece) => out.push({ piece, at: [x, 3.02, 0], half: [2.75, 0.62, 1.5] }));
  if (state === 3)
    quarters.forEach((x, piece) => {
      for (const z of [-1.3, 1.3]) out.push({ piece, at: [x, 2.08, z], half: [2.75, 0.58, 0.4] });
    });
  if (state === 4)
    CORNERS.forEach(([u, v], piece) => {
      for (const k of [0, 1])
        out.push({ piece, at: [u * (3.35 + k * 5.35), 1.08, v * 1.34], half: [2.75, 0.78, 0.42] });
    });
  return out;
}
/** The four corners it is wound up by: which end, and which side. */
export const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

// ---------------------------------------------------------------- to walk into, and on to

/** What stops a body, and holds it: the cars as closed boxes, or (`up`) with their platforms to step on to. */
export function tramSolid(up: boolean): Soup {
  const s = new Soup();
  const { half: H, saloon: S, wide: W } = CAR;
  for (const c of [-CAR.off, CAR.off]) {
    s.box([c, 1.7, 0], [(up ? S : H) * 2, 3.4, W * 2], IRON);
    if (!up) continue;
    for (const e of [-1, 1]) {
      s.box([c + e * (S + 0.86), 0.31, 0], [1.72, 0.62, 2], IRON);
      s.box([c + e * (S + 0.62), 0.155, -1.22], [1.1, 0.31, 0.42], IRON);
      s.box([c + e * (H - 0.05), 1.1, 0], [0.12, 1.1, 1.9], IRON);
      s.box([c + e * (S + 0.86), 1.1, 1], [1.72, 1.1, 0.1], IRON);
    }
  }
  s.box([0, 0.4, 0], [1.6, 0.8, 0.4], IRON);
  // (Room for it to roll in: nobody stands so close before it that it goes through them.)
  if (up) for (const e of [-1, 1]) s.box([e * (TRAM_HALF + 0.25), 0.8, 0], [0.5, 1.6, 1.6], IRON);
  return s;
}
