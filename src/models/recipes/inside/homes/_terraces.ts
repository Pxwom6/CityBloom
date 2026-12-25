import { figureParts, JOINTS, PIVOT, type Build } from '../../../../inside/figure';
import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { Motion, RoomMaker } from '../../../../inside/maker';
import { wallsOf } from '../../../../inside/plan';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What the terraces' and the walk-up flats' rooms share: cloth and rope, washing, leaves, bedding for beds that aren't
 * beds, birds and the animals who have moved in, and the lamp on the wall. Each flat's own things are in its own file.
 */

export const shiny = { gloss: 1 } as const;
export const satin = { gloss: 0.55 } as const;
export const matt = { gloss: 0 } as const;
export const flat = { crease: 0, casts: false } as const;
export const lit = { glow: 1, casts: false } as const;
export const TAU = 6.28318;

/** What is made inside is nowhere until its toy is on, and then grows out of `at`. */
export const show = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

export const rod = (t: Tris, a: V3, b: V3, r: number, n = 6): void => pipe(t, [a, b], r, n);

export const rope = (m: RoomMaker, way: readonly V3[], c = 'linen-', r = 0.016): void =>
  m.part(c, (t) => pipe(t, way, r, 5), matt);

/** `n` points evenly round a circle: the angle, its cosine and its sine. */
export function around(
  n: number,
  make: (a: number, c: number, s: number, i: number) => void,
  from = 0,
): void {
  for (let i = 0; i < n; i++) {
    const a = from + (i * TAU) / n;
    make(a, cos(a), sin(a), i);
  }
}

/** A round face looking up. */
export function disc(t: Tris, x: number, y: number, z: number, r: number, n = 14, sz = 1): void {
  const q: V3[] = [];
  around(n, (_, c, s) => q.push([x + c * r, y, z + s * r * sz]));
  facing(t, q, [0, 1, 0]);
}

/** An outline in [x, z], lying on the floor at `y`. */
export const laidOut = (t: Tris, q: readonly P2[], y: number): void =>
  facing(
    t,
    q.map(([x, z]) => [x, y, z] as V3),
    [0, 1, 0],
  );
/** A flat oblong lying at `y`. */
export const mat = (t: Tris, x0: number, x1: number, z0: number, z1: number, y: number): void =>
  laidOut(
    t,
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    y,
  );

/** A flat ring lying at `y`. */
export function ring(t: Tris, x: number, y: number, z: number, r0: number, r1: number, n = 24, sz = 1): void {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * TAU) / n, ((i + 1) * TAU) / n];
    const at = (k: number, r: number): V3 => [x + cos(k) * r, y, z + sin(k) * r * sz];
    facing(t, [at(a, r0), at(a, r1), at(b, r1), at(b, r0)], [0, 1, 0]);
  }
}

/** A puddle, a splash, a patch: an outline that isn't quite round, the same for the same `seed`. */
export const blot = (r: number, x = 0, y = 0, seed = 1, n = 16, sy = 1): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * TAU) / n;
    const k = r * (0.84 + 0.13 * sin(a * 3 + seed) + 0.09 * sin(a * 5 + seed * 2.3));
    return [x + cos(a) * k, y + sin(a) * k * sy] as P2;
  });

/** A sheet of cloth through a grid of points (rows of as many each), seen from both sides. */
export function cloth(t: Tris, rows: readonly (readonly V3[])[]): void {
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < rows[i]!.length; j++) {
      const q = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!] as const;
      const [a, b, c] = q;
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
      const o = 0.006 / l;
      facing(t, q, n);
      facing(
        t,
        q.map((k) => [k[0] - n[0] * o, k[1] - n[1] * o, k[2] - n[2] * o] as V3),
        [-n[0], -n[1], -n[2]],
      );
    }
}

/** A lamp of one's own: it lights at dusk, and a tap turns it on and off. */
export function lamp(
  m: RoomMaker,
  o: { name?: string; at: V3; c?: string; power?: number; reach?: number; says?: string[]; on?: boolean },
  make: () => void,
): void {
  m.toy(
    { name: o.name ?? 'lamp', sound: 'click', dusk: !o.on, on: o.on ?? false, says: o.says ?? [] },
    () => {
      make();
      m.lamp(o.at, o.c ?? 'bulb', o.power ?? 1, o.reach ?? 4.6);
    },
  );
}

/** Two eyes, looking along −z, `gap` from the middle. */
export function eyes(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  gap: number,
  r: number,
  white = true,
): void {
  if (white)
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, x + s * gap, y, z, r, 1.1, 8, 5);
      },
      shiny,
    );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        ball(t, x + s * gap * 0.94, y - r * 0.06, white ? z - r * 0.62 : z, white ? r * 0.5 : r, 1.15, 7, 4);
    },
    shiny,
  );
}

/** A mattress, pillows and a quilt, for whatever is slept in: heads to z = 0, feet to −l, its foot at `y`. */
export function bedding(
  m: RoomMaker,
  w: number,
  l: number,
  y: number,
  c: string,
  o: { c2?: string; two?: boolean; kind?: 'stripes' | 'dots' | 'plain' } = {},
): void {
  const beds = (o.two ?? w > 1.2) ? [-w / 4, w / 4] : [0];
  m.part('snow', (t) => {
    soft(t, -w / 2, w / 2, y, y + 0.16, -l, 0, 0.05);
    const k = Math.min(0.3, w * 0.38);
    for (const x of beds) soft(t, x - k, x + k, y + 0.14, y + 0.29, -0.44, -0.08, 0.06);
  });
  const [z0, z1, top] = [-l - 0.02, -l * 0.36, y + 0.25];
  m.part(c, (t) => soft(t, -w / 2 - 0.03, w / 2 + 0.03, y + 0.02, top, z0, z1, 0.06));
  const c2 = o.c2 ?? 'trim';
  m.part(c2, (t) =>
    soft(t, -w / 2 - 0.034, w / 2 + 0.034, top - 0.05, top + 0.02, z1 - 0.13, z1 + 0.05, 0.03),
  );
  if (o.kind && o.kind !== 'plain')
    m.part(
      c2,
      (t) => {
        if (o.kind === 'stripes')
          for (let z = z0 + 0.14; z < z1 - 0.26; z += 0.24) mat(t, -w / 2, w / 2, z, z + 0.11, top + 0.004);
        else
          for (let j = 0; z0 + 0.14 + j * 0.2 < z1 - 0.18; j++)
            for (let x = -w / 2 + 0.12 + (j % 2) * 0.13; x < w / 2 - 0.05; x += 0.26)
              disc(t, x, top + 0.004, z0 + 0.14 + j * 0.2, 0.05, 8);
      },
      flat,
    );
  for (const x of beds) m.place([x, y + 0.12, -l / 2], 'sleep', 'lie');
}

/** A bird on its feet, facing −z, about 0.42 high: a gull, a pigeon, a robin, by its colours. */
export function bird(
  m: RoomMaker,
  c: string,
  o: { belly?: string; wing?: string; beak?: string; tail?: string; s?: number } = {},
): void {
  m.at({ scale: o.s ?? 1 }, () => {
    m.part(c, (t) => {
      ball(t, 0, 0.18, 0.02, 0.11, 1.15, 10, 6);
      ball(t, 0, 0.34, -0.04, 0.08, 1, 9, 6);
    });
    m.part(o.belly ?? 'snow', (t) => ball(t, 0, 0.17, -0.028, 0.09, 1.1, 8, 5));
    m.part(o.wing ?? `${c}-`, (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [v(s * 0.1, 0.25, -0.02), v(s * 0.12, 0.17, 0.05), v(s * 0.06, 0.1, 0.18)],
          [0.035, 0.05, 0.012],
          6,
        );
    });
    m.part(o.tail ?? o.wing ?? `${c}-`, (t) =>
      pipe(t, [v(0, 0.15, 0.1), v(0, 0.08, 0.26)], [0.055, 0.03], 5),
    );
    m.part(o.beak ?? 'marigold', (t) => {
      pipe(t, [v(0, 0.335, -0.1), v(0, 0.315, -0.19)], [0.032, 0.006], 6);
      for (const s of [-1, 1])
        pipe(t, [v(s * 0.04, 0.08, 0), v(s * 0.045, 0.01, -0.01), v(s * 0.045, 0.01, -0.07)], 0.013, 4);
    });
    eyes(m, 0, 0.365, -0.105, 0.04, 0.014, false);
  });
}

export interface Animal {
  /** Fur; tummy; inside of the ears; muzzle; nose. */
  c: string;
  belly?: string;
  ear?: 'cat' | 'round' | 'floppy' | 'tuft' | 'small' | 'none';
  inner?: string;
  muzzle?: string;
  nose?: string;
  arms?: 'down' | 'front' | 'up' | 'wave' | 'none';
  sit?: boolean;
  tail?: 'puff' | 'long' | 'brush' | 'none';
  asleep?: boolean;
  fat?: number;
  /** What it wears: on its head (0 in its middle, which is 0.21 round) and on its body. */
  head?: () => void;
  body?: () => void;
  /** Its head nods, turns or tilts, always. */
  nods?: Motion;
}

/**
 * An animal on its hind legs, a metre tall, as round as the people of the town, facing −z: a bear, a cat, a squirrel,
 * by its ears, its muzzle, its tail and what it wears.
 */
export function animal(m: RoomMaker, f: Animal, s = 1): void {
  m.at({ scale: s }, () => {
    const k = f.fat ?? 1;
    const low = f.sit ? -0.02 : 0.05;
    m.part(f.c, (t) => {
      lathe(
        t,
        [p(0, low), p(0.15 * k, low), p(0.21 * k, 0.15), p(0.195 * k, 0.33), p(0.13 * k, 0.5), p(0, 0.55)],
        11,
      );
      for (const q of [-1, 1])
        if (f.sit) {
          pipe(t, [v(q * 0.1 * k, 0.08, -0.1), v(q * 0.13 * k, 0.07, -0.34)], [0.075, 0.062], 7);
          ball(t, q * 0.13 * k, 0.1, -0.37, 0.07, 1.15, 7, 4);
        } else ball(t, q * 0.1 * k, 0.045, -0.07, 0.08, 0.6, 7, 4);
      const arms = f.arms ?? 'down';
      if (arms === 'none') return;
      for (const q of [-1, 1]) {
        const up = arms === 'up' || (arms === 'wave' && q > 0);
        const [to, by] = up
          ? [v(q * 0.33 * k, 0.72, -0.05), v(q * 0.33 * k, 0.45, 0)]
          : arms === 'front'
            ? [v(q * 0.13 * k, 0.33, -0.3), v(q * 0.3 * k, 0.3, -0.12)]
            : [v(q * 0.27 * k, 0.2, -0.04), v(q * 0.25 * k, 0.4, 0)];
        pipe(t, bend(v(q * 0.13 * k, 0.44, 0), by, to, 3), [0.055, 0.052, 0.048, 0.055], 6);
        ball(t, to[0], to[1], to[2], 0.06, 1, 7, 4);
      }
    });
    if (f.belly) m.part(f.belly, (t) => ball(t, 0, 0.25, -0.075 * k, 0.15 * k, 1.2, 9, 5));
    if (f.tail === 'puff') m.part(f.belly ?? f.c, (t) => ball(t, 0, 0.16, 0.2 * k, 0.085, 1, 7, 4), matt);
    if (f.tail === 'long' || f.tail === 'brush')
      m.move(
        { k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.16], by: 0.22, every: 2.8 },
        () =>
          m.part(f.c, (t) =>
            f.tail === 'long'
              ? pipe(
                  t,
                  bend([0, 0.12, 0.14], [0.05, 0.05, 0.42], [0.14, 0.42, 0.4], 5),
                  [0.04, 0.036, 0.03, 0.026],
                  6,
                )
              : pipe(
                  t,
                  [
                    v(0, 0.1, 0.12),
                    v(0, 0.12, 0.32),
                    v(0, 0.36, 0.42),
                    v(0, 0.62, 0.36),
                    v(0, 0.78, 0.42),
                    v(0, 0.76, 0.52),
                  ],
                  [0.04, 0.1, 0.13, 0.12, 0.08, 0.02],
                  8,
                ),
          ),
        false,
      );
    f.body?.();
    const face = () =>
      m.at({ at: [0, 0.7, -0.02] }, () => {
        const ear = f.ear ?? 'round';
        m.part(f.c, (t) => {
          ball(t, 0, 0, 0, 0.21, 0.94, 12, 7);
          for (const q of [-1, 1]) {
            if (ear === 'cat') lathe(t, [p(0.075, 0.12), p(0, 0.3)], 6, q * 0.12, 0);
            else if (ear === 'tuft') lathe(t, [p(0.055, 0.14), p(0.02, 0.27), p(0, 0.34)], 6, q * 0.11, 0);
            else if (ear === 'round') ball(t, q * 0.15, 0.16, 0, 0.075, 1, 7, 5);
            else if (ear === 'small') ball(t, q * 0.17, 0.11, 0, 0.045, 1.1, 7, 4);
          }
        });
        if (ear === 'floppy')
          m.part(`${f.c}-`, (t) => {
            for (const q of [-1, 1])
              pipe(
                t,
                bend([q * 0.13, 0.14, 0], [q * 0.3, 0.16, 0], [q * 0.27, -0.1, -0.03], 4),
                [0.05, 0.07, 0.078, 0.075, 0.05],
                6,
              );
          });
        if (ear === 'round' || ear === 'cat')
          m.part(f.inner ?? 'shell', (t) => {
            for (const q of [-1, 1])
              if (ear === 'round') ball(t, q * 0.15, 0.16, -0.035, 0.05, 1, 7, 4);
              else
                facing(
                  t,
                  [v(q * 0.075, 0.16, -0.055), v(q * 0.165, 0.16, -0.05), v(q * 0.12, 0.26, -0.022)],
                  [0, 0.3, -1],
                );
          });
        if (f.muzzle) m.part(f.muzzle, (t) => ball(t, 0, -0.055, -0.155, 0.095, 0.78, 9, 5));
        m.part(
          f.nose ?? 'ink',
          (t) => ball(t, 0, f.muzzle ? -0.01 : -0.03, f.muzzle ? -0.245 : -0.208, 0.028, 0.8, 7, 4),
          shiny,
        );
        if (f.asleep)
          m.part('ink', (t) => {
            for (const q of [-1, 1])
              soft(t, q * 0.08 - 0.032, q * 0.08 + 0.032, 0.035, 0.049, -0.206, -0.185, 0.005);
          });
        else eyes(m, 0, 0.045, -0.182, 0.08, 0.03, false);
        f.head?.();
      });
    if (f.nods) m.move(f.nods, face, false);
    else face();
  });
}

/** A cat curled up like a bun, its head to −x. */
export function curled(m: RoomMaker, c = 'ginger', s = 1): void {
  m.at({ scale: s }, () => {
    m.part(c, (t) => {
      lathe(t, [p(0, 0), p(0.18, 0), p(0.225, 0.06), p(0.19, 0.14), p(0.09, 0.17), p(0, 0.17)], 12);
      ball(t, -0.12, 0.12, -0.13, 0.085, 0.85, 9, 6);
      for (const k of [-1, 1]) lathe(t, [p(0.032, 0.17), p(0, 0.23)], 5, -0.12 + k * 0.05, -0.12);
    });
    m.part(`${c}-`, (t) =>
      pipe(
        t,
        bend([0.18, 0.06, 0.1], [0.2, 0.04, -0.24], [-0.06, 0.05, -0.2], 6),
        [0.034, 0.034, 0.03, 0.026, 0.02],
        6,
      ),
    );
    m.part('snow', (t) => ball(t, -0.12, 0.1, -0.2, 0.03, 0.7, 6, 4));
  });
}

/** A mouse sitting up, facing −z, about 0.24 high. */
export function mouse(m: RoomMaker, c = 'steel', bow = 'tomato', s = 1): void {
  m.at({ scale: s }, () => {
    m.part(c, (t) => {
      lathe(t, [p(0, 0), p(0.065, 0), p(0.07, 0.05), p(0.04, 0.13), p(0, 0.14)], 9);
      ball(t, 0, 0.17, -0.015, 0.055, 0.95, 8, 5);
      pipe(t, [v(0, 0.165, -0.04), v(0, 0.155, -0.1)], [0.035, 0.012], 6);
      for (const k of [-1, 1]) {
        ball(t, k * 0.055, 0.225, 0.005, 0.036, 1, 7, 4);
        ball(t, k * 0.045, 0.09, -0.06, 0.018, 1, 6, 3);
      }
    });
    m.part('shell', (t) => {
      for (const k of [-1, 1]) ball(t, k * 0.055, 0.225, -0.018, 0.024, 1, 6, 4);
      pipe(
        t,
        bend([0, 0.03, 0.06], [0.05, 0.02, 0.2], [0.17, 0.05, 0.14], 4),
        [0.014, 0.012, 0.01, 0.006],
        4,
      );
      ball(t, 0, 0.158, -0.103, 0.013, 1, 6, 3);
    });
    eyes(m, 0, 0.19, -0.058, 0.026, 0.01, false);
    m.part(bow, (t) => {
      for (const k of [-1, 1]) pipe(t, [v(0, 0.13, -0.055), v(k * 0.045, 0.135, -0.055)], [0.008, 0.024], 5);
    });
  });
}

/** Whose feet went where: cats' (`cat`) or birds' prints along a line on the floor, [x, z] points. */
export function prints(m: RoomMaker, c: string, way: readonly P2[], y = 0.008, s = 1, apart = 0.2): void {
  m.part(
    c,
    (t) => {
      let n = 0;
      for (let i = 0; i + 1 < way.length; i++) {
        const [a, b] = [way[i]!, way[i + 1]!];
        const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        const [ux, uz] = [dx / l, dz / l];
        for (let q = 0; q < l - 0.02; q += apart, n++) {
          const side = (n % 2 ? 1 : -1) * 0.07 * s;
          const [x, z] = [a[0] + ux * q - uz * side, a[1] + uz * q + ux * side];
          disc(t, x, y, z, 0.05 * s, 7);
          for (const k of [-1, 0, 1])
            disc(
              t,
              x + ux * 0.07 * s - uz * k * 0.045 * s,
              y,
              z + uz * 0.07 * s + ux * k * 0.045 * s,
              0.021 * s,
              5,
            );
        }
      }
    },
    flat,
  );
}

export type Garment = 'sock' | 'shirt' | 'trousers' | 'bloomers' | 'dress' | 'towel' | 'vest';
/** Something hung out to dry, its top at y 0, facing −z, with its two pegs. */
export function garment(m: RoomMaker, kind: Garment, c: string, c2 = 'trim', s = 1): void {
  const of: Record<Garment, P2[]> = {
    sock: [
      p(-0.07, 0),
      p(0.07, 0),
      p(0.07, -0.24),
      p(0.2, -0.3),
      p(0.19, -0.4),
      p(-0.03, -0.39),
      p(-0.08, -0.3),
    ],
    shirt: [
      p(-0.14, 0),
      p(0.14, 0),
      p(0.4, -0.14),
      p(0.33, -0.3),
      p(0.22, -0.24),
      p(0.23, -0.66),
      p(-0.23, -0.66),
      p(-0.22, -0.24),
      p(-0.33, -0.3),
      p(-0.4, -0.14),
    ],
    vest: [
      p(-0.16, 0),
      p(-0.08, 0),
      p(-0.07, -0.13),
      p(0.07, -0.13),
      p(0.08, 0),
      p(0.16, 0),
      p(0.2, -0.24),
      p(0.21, -0.62),
      p(-0.21, -0.62),
      p(-0.2, -0.24),
    ],
    trousers: [
      p(-0.2, 0),
      p(0.2, 0),
      p(0.27, -0.78),
      p(0.08, -0.79),
      p(0, -0.26),
      p(-0.08, -0.79),
      p(-0.27, -0.78),
    ],
    bloomers: [
      p(-0.4, 0),
      p(0.4, 0),
      p(0.56, -0.36),
      p(0.5, -0.7),
      p(0.18, -0.72),
      p(0, -0.44),
      p(-0.18, -0.72),
      p(-0.5, -0.7),
      p(-0.56, -0.36),
    ],
    dress: [
      p(-0.13, 0),
      p(0.13, 0),
      p(0.27, -0.12),
      p(0.2, -0.22),
      p(0.13, -0.2),
      p(0.12, -0.34),
      p(0.34, -0.8),
      p(-0.34, -0.8),
      p(-0.12, -0.34),
      p(-0.13, -0.2),
      p(-0.2, -0.22),
      p(-0.27, -0.12),
    ],
    towel: [p(-0.24, 0), p(0.24, 0), p(0.25, -0.7), p(-0.23, -0.71)],
  };
  m.at({ scale: s }, () => {
    m.part(c, (t) => board(t, of[kind], -0.02, 0.04, 0.012), matt);
    m.part(
      c2,
      (t) => {
        const dots: P2[] =
          kind === 'bloomers'
            ? [
                p(-0.3, -0.16),
                p(0, -0.2),
                p(0.3, -0.16),
                p(-0.36, -0.44),
                p(0.36, -0.44),
                p(-0.16, -0.36),
                p(0.16, -0.36),
              ]
            : [];
        for (const [x, y] of dots) for (const z of [-0.024, 0.024]) ballOn(t, x, y, z, 0.055);
        const bar = (x0: number, x1: number, y: number, h: number) => box(t, x0, x1, y - h, y, -0.026, 0.026);
        if (kind === 'sock') for (const y of [-0.05, -0.13, -0.21]) bar(-0.072, 0.072, y, 0.035);
        if (kind === 'towel') for (const y of [-0.1, -0.56]) bar(-0.24, 0.24, y, 0.06);
        if (kind === 'vest') for (const y of [-0.27, -0.39, -0.51]) bar(-0.205, 0.205, y, 0.05);
        if (kind === 'trousers') bar(-0.2, 0.2, 0, 0.06);
        if (kind === 'bloomers') bar(-0.41, 0.41, 0, 0.05);
        if (kind === 'dress') bar(-0.13, 0.13, -0.31, 0.06);
        if (kind === 'shirt') for (const y of [-0.16, -0.3, -0.44]) ballOn(t, 0, y, -0.024, 0.022);
      },
      { crease: 0, casts: false, gloss: 0 },
    );
    m.part('larch', (t) => {
      const w = Math.min(0.14, Math.max(...of[kind].filter(([, y]) => y > -0.01).map(([x]) => x)) * 0.8);
      for (const x of [-w, w]) soft(t, x - 0.018, x + 0.018, -0.05, 0.05, -0.035, 0.035, 0.008);
    });
  });
}
const ballOn = (t: Tris, x: number, y: number, z: number, r: number): void => {
  const q: V3[] = [];
  around(8, (_, c, s) => q.push([x + c * r, y + s * r, z]));
  facing(t, q, [0, 0, z]);
};

/** A clump of leaves: cut like the town's own trees and hedges, in flat faces. */
export function bush(
  m: RoomMaker,
  c: string,
  at: readonly (readonly [number, number, number, number])[],
): void {
  m.part(
    c,
    (t) => {
      for (const [x, y, z, r] of at) ball(t, x, y, z, r, 0.85, 7, 4);
    },
    { crease: 18, gloss: 0.1 },
  );
}

/** A trail of leaves hanging from `at`, `l` long, swaying a little. */
export function vine(m: RoomMaker, at: V3, l: number, c = 'leaf', out = -0.05, seed = 0): void {
  m.at({ at }, () => {
    const n = Math.max(3, Math.round(l / 0.13));
    const pt = (i: number): V3 => [
      sin(i * 0.9 + seed) * 0.05,
      -(i / n) * l,
      out * (i / n) + sin(i * 1.3 + seed) * 0.02 - 0.03,
    ];
    m.part('moss', (t) =>
      pipe(t, [pt(0), pt(n * 0.33), pt(n * 0.66), pt(n)], [0.016, 0.013, 0.01, 0.005], 4),
    );
    m.part(
      c,
      (t) => {
        for (let i = 0; i <= n; i++) {
          const [x, y, z] = pt(i);
          const s = i % 2 ? 1 : -1;
          const k = 0.12 - (i / n) * 0.045;
          facing(
            t,
            [
              v(x, y + 0.02, z - 0.01),
              v(x + s * k * 0.62, y + k * 0.34, z - 0.045),
              v(x + s * k * 1.45, y - k * 0.42, z - 0.05),
              v(x + s * k * 0.5, y - k * 0.62, z - 0.05),
            ],
            [0, 0.35, -1],
          );
        }
      },
      { crease: 0, gloss: 0.3 },
    );
  });
}

/** A flower's outline for `board`, `n` petals. */
export const flower = (n: number, R: number, x = 0, y = 0): P2[] =>
  Array.from({ length: n * 4 }, (_, i) => {
    const a = (i / (n * 4)) * TAU;
    const r = R * (0.72 + 0.28 * cos(a * n));
    return [x + cos(a) * r, y + sin(a) * r] as P2;
  });

/** A pole in two colours, wound round like a barber's, from `y0` to `y1`. */
export function barber(
  m: RoomMaker,
  x: number,
  z: number,
  y0: number,
  y1: number,
  r: number,
  a: string,
  b: string,
): void {
  const n = 8;
  const rows = Math.round((y1 - y0) / 0.13);
  const at = (i: number, j: number): V3 => {
    const k = ((i + j * 0.5) * TAU) / n;
    return [x + cos(k) * r, y0 + ((y1 - y0) * j) / rows, z + sin(k) * r];
  };
  for (const [c, odd] of [
    [a, 0],
    [b, 1],
  ] as const)
    m.part(
      c,
      (t) => {
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < n; i++) {
            if (Math.floor(i / 2) % 2 !== odd) continue;
            const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
            facing(t, q, [q[0]![0] + q[1]![0] - 2 * x, 0, q[0]![2] + q[1]![2] - 2 * z]);
          }
      },
      { gloss: 0.5, crease: 50 },
    );
}

/** A little stand of steps, a plinth, a box: square, its middle at (x, z), standing at `y`. */
export function block(
  t: Tris,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.02,
): void {
  soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, r);
}

/** A round pot or jar from its outline [r, y]. */
export const turned = (t: Tris, x: number, z: number, line: readonly P2[], n = 12): void =>
  lathe(t, line, n, x, z);

/** A bowl with something in it. */
export function bowl(m: RoomMaker, x: number, y: number, z: number, r: number, c: string, of: string): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0, y),
          p(r * 0.5, y),
          p(r * 0.95, y + r * 0.6),
          p(r, y + r * 0.78),
          p(r * 0.88, y + r * 0.78),
          p(r * 0.8, y + r * 0.6),
          p(0, y + r * 0.45),
        ],
        14,
        x,
        z,
      ),
    shiny,
  );
  m.part(of, (t) => disc(t, x, y + r * 0.62, z, r * 0.84, 12), { crease: 0, gloss: 0.4 });
}

/** A stool, a tuffet, a stump: something round to sit on. */
export const pouf = (t: Tris, x: number, z: number, r: number, h: number): void =>
  drum(t, x, z, 0, h, r, 12, Math.min(0.06, h * 0.3));

/** The walls of a round room, back half (what is seen of them): their numbers and how long each is. */
export const roundWalls = (w: number, d: number, from = 3, to = 11): { i: number; l: number }[] =>
  wallsOf('round', w, d)
    .map((q, i) => ({ i, l: q.l }))
    .slice(from, to + 1);

/** Castors, for whatever is pushed about: four little wheels under something `w` by `d`, `r` big. */
export function castors(m: RoomMaker, w: number, d: number, z = 0, r = 0.055): void {
  const at = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => [sx * (w / 2 - 0.09), z + sz * (d / 2 - 0.09)] as const),
  );
  m.part('rubber', (t) => {
    for (const [x, q] of at) rod(t, v(x - 0.025, r, q), v(x + 0.025, r, q), r, 9);
  });
  m.part(
    'steel',
    (t) => {
      for (const [x, q] of at) soft(t, x - 0.04, x + 0.04, r * 1.3, r * 2.1, q - 0.045, q + 0.045, 0.01);
    },
    shiny,
  );
}

/** A duckling on its feet (or afloat), about 0.3 high, facing −z, and what it has on its head. */
export function duckling(m: RoomMaker, c = 'sunflower', s = 1, hat?: () => void): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        ball(t, 0, 0.1, 0.03, 0.13, 0.78, 10, 5);
        ball(t, 0, 0.25, -0.06, 0.09, 1, 10, 6);
        pipe(t, [v(0, 0.13, 0.13), v(0, 0.2, 0.2)], [0.05, 0.012], 5);
      },
      satin,
    );
    m.part('marigold', (t) => pipe(t, [v(0, 0.24, -0.13), v(0, 0.23, -0.2)], [0.036, 0.024], 7), satin);
    eyes(m, 0, 0.275, -0.14, 0.038, 0.014, false);
    hat?.();
  });
}

/** Both sides of one flat piece of paper (or card) with these corners. */
export function sheet(t: Tris, q: readonly V3[]): void {
  const [a, b, c] = [q[0]!, q[1]!, q[2]!];
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
  const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
  facing(t, q, n);
  facing(
    t,
    q.map((k) => [k[0] - (n[0] * 0.006) / l, k[1] - (n[1] * 0.006) / l, k[2] - (n[2] * 0.006) / l] as V3),
    [-n[0], -n[1], -n[2]],
  );
}

/** A lamp on the wall, out of the way of whoever is looking in: a shade, a globe, or candles that never burn down. */
export const sconce = piece({
  id: 'in_terrace_sconce',
  name: 'Wall lamp',
  shelf: 'lights',
  zero: 'wall',
  params: {
    kind: pick('Kind', ['shade', 'globe', 'candles'], 'shade'),
    skin: skin('cream', 'Shade'),
    arm: skin('brass', 'Arm'),
    power: size('How bright', 1.1, 0.3, 2, 0.1),
  },
  build(o, m) {
    m.part(
      o.arm,
      (t) => {
        const q: P2[] = Array.from({ length: 12 }, (_, i) =>
          p(cos((i * TAU) / 12) * 0.07, sin((i * TAU) / 12) * 0.1),
        );
        board(t, q, -0.03, 0.03, 0.01);
        const arms = o.kind === 'candles' ? [-0.13, 0.13] : [0];
        for (const x of arms) {
          pipe(t, bend([0, -0.02, -0.02], [x, -0.12, -0.1], [x, 0, -0.17], 5), 0.016, 5);
          drum(t, x, -0.17, 0, 0.03, 0.045, 9, 0.008);
        }
      },
      shiny,
    );
    lamp(m, { name: 'wall lamp', at: [0, 0.05, -0.45], c: 'flame', power: o.power, reach: 4.6 }, () => {
      if (o.kind === 'candles') {
        m.part(
          'ivory',
          (t) => {
            for (const x of [-0.13, 0.13]) rod(t, v(x, 0.03, -0.17), v(x, 0.17, -0.17), 0.024, 7);
          },
          satin,
        );
        for (const x of [-0.13, 0.13])
          m.move({ k: 'flicker', at: [x, 0.17, -0.17], by: 0.14, rate: 5 }, () =>
            m.part('flame', (t) => lathe(t, [p(0, 0.17), p(0.026, 0.2), p(0, 0.28)], 7, x, -0.17), lit),
          );
      } else if (o.kind === 'globe')
        m.part(o.skin, (t) => ball(t, 0, 0.12, -0.17, 0.11, 1, 12, 7), { glow: 0.95, casts: false });
      else
        m.part(o.skin, (t) => lathe(t, [p(0.14, 0.04), p(0.085, 0.24), p(0, 0.24)], 13, 0, -0.17), {
          glow: 0.75,
          casts: false,
        });
    });
  },
});

/** One of the town's own people, made to stay: `held` leans (forwards) and tips (outwards) an arm, a leg or a head. */
export function someone(
  m: RoomMaker,
  build: Build,
  held: Partial<Record<(typeof JOINTS)[number], readonly [number, number]>> = {},
  legs = true,
): void {
  for (const f of figureParts(build)) {
    const name = JOINTS[f.joint]!;
    if (!legs && (name === 'legL' || name === 'legR')) continue;
    const [lean, tip] = held[name] ?? [0, 0];
    const [x, y, z] = PIVOT[name];
    m.at({ at: [x, y, z], lean, tip }, () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(f.part.c, (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      ),
    );
  }
}
