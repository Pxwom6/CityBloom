import type { RoomMaker } from '../inside/maker';
import {
  ball,
  bend,
  board,
  dome,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../inside/shapes';
import { CLOTH, SHINY, starLine, type Kit } from './body';
import type { FaceId, HairId, HatId } from './wardrobe';

/**
 * Heads, hair, faces and hats. All of it is made on a ball of radius 1 with its middle at 0, looking along −z, and set
 * on whichever body's head: a hat that fits here fits everybody.
 */

const TAU = Math.PI * 2;
const both = [1, -1] as const;

/** A ball's skin round the back of the head, open at the front: `open` radians from straight ahead to its edge. */
export function hood(
  t: Tris,
  r: number,
  open: number,
  o: { y?: number; z?: number; tall?: number; high?: number; n?: number; rows?: number; lip?: number } = {},
): void {
  const { y = 0, z = 0, tall = 1, high = 1, n = 18, rows = 7, lip = 0.12 } = o;
  const at = (i: number, k: number, r1 = r): V3 => {
    const a = (i / n) * TAU;
    // (The way in may be taller than it is wide; by the back of the head it is round again.)
    const from = open * (1 + (high - 1) * Math.sin(a) ** 2);
    const b = from + (Math.PI - from) * (k / rows);
    return [Math.sin(b) * Math.cos(a) * r1, y + Math.sin(b) * Math.sin(a) * r1 * tall, z - Math.cos(b) * r1];
  };
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < n; i++) {
      const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
      facing(t, q, mid(q, [0, y, z]));
    }
  // Its thickness, inward to the cheeks.
  for (let i = 0; i < n; i++) {
    const inner = (j: number): V3 => {
      const q = at(j, 0);
      return [q[0] * (1 - lip), y + (q[1] - y) * (1 - lip), q[2] + lip * 0.3];
    };
    facing(t, [at(i, 0), at(i + 1, 0), inner(i + 1), inner(i)], [0, 0, -1]);
    // And its lining, back to the head: nobody looks past their ears into nothing.
    const lining = (j: number): V3 => {
      const [x, h] = inner(j);
      const k = 0.955 / Math.hypot(x, h);
      return [x * k, h * k, -0.12];
    };
    const q = [inner(i), inner(i + 1), lining(i + 1), lining(i)];
    facing(t, q, [-q[0]![0], -q[0]![1], -0.6]);
  }
}

const mid = (q: readonly V3[], from: V3): V3 =>
  q.reduce<V3>((s, w) => [s[0] + w[0] - from[0], s[1] + w[1] - from[1], s[2] + w[2] - from[2]], [0, 0, 0]);

/** A band round the head, open above and below: [radius, height] going up. */
const band = (t: Tris, line: readonly P2[], n = 18, z = 0) => lathe(t, line, n, 0, z);

// ---------------------------------------------------------------- the head

export function head(m: RoomMaker, skin: string): void {
  m.part(
    skin,
    (t) => {
      ball(t, 0, 0, 0, 1, 0.98, 18, 10);
      ball(t, 0, -0.1, -1, 0.13, 0.9, 7, 4);
      for (const s of both) ball(t, s * 0.985, -0.06, 0.04, 0.18, 1.2, 7, 4);
    },
    { gloss: 0.32 },
  );
  m.part('#2b2622', (t) => both.forEach((s) => ball(t, s * 0.35, 0.14, -0.905, 0.112, 1.35, 8, 5)), {
    gloss: 1,
  });
  m.part('#ffffff', (t) => both.forEach((s) => ball(t, s * 0.35 + 0.037, 0.205, -1.005, 0.036, 1, 5, 3)), {
    gloss: 1,
  });
  m.part('#8d3f38', (t) =>
    pipe(t, bend([0.27, -0.36, -0.905], [0, -0.56, -1.0], [-0.27, -0.36, -0.905], 5), 0.042, 5),
  );
  m.part('#f0958a', (t) => both.forEach((s) => onFace(t, disc(0.115, 9, 0.75), s * 0.58, -0.22)), {
    gloss: 0.1,
    casts: false,
  });
}

const disc = (r: number, n = 8, tall = 1): P2[] =>
  Array.from({ length: n }, (_, i) => p(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r * tall));

/** Something flat laid on the face, bent as it is. */
function onFace(t: Tris, line: readonly P2[], x: number, y: number, out = 1.012): void {
  const at = (q: P2): V3 => {
    const [a, b] = [x + q[0], (y + q[1]) / 0.98];
    return [a, y + q[1], -Math.sqrt(Math.max(0.01, out * out - a * a - b * b))];
  };
  const o = at([0, 0]);
  line.forEach((q, i) => facing(t, [o, at(q), at(line[(i + 1) % line.length]!)], [x * 0.6, y * 0.6, -1]));
}

// ---------------------------------------------------------------- hair

/** A cap of hair over the back and the top of the head, down to `low` behind and `brow` in front. */
export function crop(t: Tris, r: number, low: number, brow: number, rows = 5): void {
  const n = 18;
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const at = (i: number, k: number): V3 => {
    const a = (i / n) * TAU;
    const from = Math.asin((low + (brow - low) * smooth((1 - Math.cos(a)) / 2)) / r);
    const u = from + (Math.PI / 2 - from) * (k / rows);
    // (0 is behind.)
    return [Math.sin(a) * Math.cos(u) * r, Math.sin(u) * r * 0.99, Math.cos(a) * Math.cos(u) * r + 0.016];
  };
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < n; i++) {
      const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
      facing(t, q, mid(q, [0, 0, 0]));
    }
  for (let i = 0; i < n; i++) {
    const inn = (q: V3): V3 => [q[0] * 0.88, q[1] * 0.88, q[2] * 0.88];
    const [a, b] = [at(i, 0), at(i + 1, 0)];
    facing(t, [a, b, inn(b), inn(a)], [0, -1, -0.2]);
  }
}

/**
 * Hair that hangs, round the back from one side of the face to the other: `reach` radians each way from behind, through
 * these spots ([out, height] going down).
 */
function curtain(t: Tris, reach: number, line: readonly P2[], thick = 0.2, n = 14): void {
  const at = (i: number, k: number, inner = 0): V3 => {
    const a = (i / n) * 2 * reach - reach;
    const [r, y] = line[k]!;
    return [Math.sin(a) * (r - inner), y, Math.cos(a) * (r - inner) + 0.03];
  };
  const last = line.length - 1;
  for (let k = 0; k < last; k++) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * reach - reach;
      const way: V3 = [Math.sin(a), 0, Math.cos(a)];
      facing(t, [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], way);
      facing(
        t,
        [at(i, k, thick), at(i + 1, k, thick), at(i + 1, k + 1, thick), at(i, k + 1, thick)],
        [-way[0], 0, -way[2]],
      );
    }
    for (const i of [0, n])
      facing(
        t,
        [at(i, k), at(i, k + 1), at(i, k + 1, thick), at(i, k, thick)],
        [i ? Math.cos(reach) : -Math.cos(reach), 0, -Math.sin(reach)],
      );
  }
  for (let i = 0; i < n; i++)
    facing(t, [at(i, last), at(i + 1, last), at(i + 1, last, thick), at(i, last, thick)], [0, -1, 0]);
}

/** A spike or a tuft from `a` to its tip. */
const tuft = (t: Tris, a: V3, tip: V3, r: number, n = 6) =>
  pipe(
    t,
    bend(a, [(a[0] + tip[0]) / 2, (a[1] + tip[1]) / 2 + 0.05, (a[2] + tip[2]) / 2], tip, 2),
    [r, r * 0.62, 0.015],
    n,
  );

/** `under`: a hat is over the top of it, and only what hangs out from under that is there. */
export const HAIR: Record<HairId, (k: Kit, under: boolean) => void> = {
  none: () => undefined,
  buzz: ({ m, c }) => m.part(c, (t) => crop(t, 1.035, -0.12, 0.6), { gloss: 0.1 }),
  short: ({ m, c }, under) => m.part(c, (t) => crop(t, under ? 1.045 : 1.11, -0.29, 0.53), CLOTH),
  side: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.045 : 1.1, -0.27, 0.6);
        if (under) return;
        // Combed over from one side, and up a little.
        pipe(
          t,
          bend([-0.66, 0.72, -0.5], [0.1, 1.18, -0.92], [0.86, 0.5, -0.56], 6),
          [0.13, 0.2, 0.24, 0.23, 0.18, 0.1, 0.05],
          7,
        );
        pipe(
          t,
          bend([-0.6, 0.86, -0.2], [0.1, 1.32, -0.5], [0.9, 0.6, -0.2], 5),
          [0.12, 0.2, 0.22, 0.2, 0.14, 0.05],
          7,
        );
      },
      CLOTH,
    ),
  spiky: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.045 : 1.08, -0.27, 0.55);
        for (let i = 0; i < 17; i++) {
          const a = i * 2.39996;
          const u = 0.42 + (i / 17) * 1.12;
          const d: V3 = [Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u) + 0.02];
          if (under && d[1] > 0.45) continue;
          if (d[2] < -0.72 && d[1] < 0.55) continue;
          const k = 1.44 + 0.1 * ((i * 7) % 3);
          tuft(
            t,
            [d[0] * 0.98, d[1] * 0.98, d[2] * 0.98],
            [d[0] * k, d[1] * k + 0.1, d[2] * k - 0.08],
            0.25,
            6,
          );
        }
      },
      CLOTH,
    ),
  mop: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.07 : 1.16, -0.42, 0.4);
        for (let i = 0; i < 7; i++) {
          const x = -0.66 + i * 0.22;
          const y = 0.62 - Math.abs(x) * 0.12;
          tuft(
            t,
            [x, y, -0.84 + Math.abs(x) * 0.42],
            [x + 0.13, 0.2 + (i % 2) * 0.09, -1.03 + Math.abs(x) * 0.5],
            0.17,
            6,
          );
        }
        for (let i = 0; i < 9; i++) {
          const a = -1.75 + (i / 8) * 3.5;
          tuft(
            t,
            [Math.sin(a) * 0.98, 0.05, Math.cos(a) * 0.98],
            [Math.sin(a) * 1.16, -0.72 + (i % 2) * 0.1, Math.cos(a) * 1.12],
            0.2,
            6,
          );
        }
      },
      CLOTH,
    ),
  curls: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.04 : 1.08, -0.4, 0.5);
        for (let i = 0; i < 22; i++) {
          const a = i * 2.39996;
          const u = -0.32 + (i / 22) * 1.85;
          const d: V3 = [Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u) + 0.06];
          if (under && d[1] > 0.3) continue;
          if (d[2] < -0.42 && d[1] < 0.55) continue;
          ball(t, d[0] * 1.06, d[1] * 1.04, d[2] * 1.06, 0.34, 1, 7, 4);
        }
      },
      CLOTH,
    ),
  afro: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        if (under) {
          crop(t, 1.05, -0.35, 0.5);
          // Out on both sides and behind, as far as a hat lets it.
          for (let i = 0; i < 9; i++) {
            const a = -1.9 + (i / 8) * 3.8;
            ball(t, Math.sin(a) * 1.08, -0.02, Math.cos(a) * 1.08, 0.46, 1, 8, 5);
          }
        } else ball(t, 0, 0.46, 0.4, 1.3, 1, 20, 11);
      },
      { gloss: 0.08 },
    ),
  puffs: ({ m, c }, under) => {
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.04 : 1.07, -0.3, 0.56);
        for (const s of both)
          ball(t, s * (under ? 1.18 : 0.86), under ? 0.02 : 0.95, 0.16, under ? 0.4 : 0.54, 0.95, 12, 7);
      },
      { gloss: 0.1 },
    );
    if (!under)
      m.part('#f2b632', (t) => both.forEach((s) => ball(t, s * 0.6, 0.76, 0.12, 0.19, 1, 8, 4)), CLOTH);
  },
  locs: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.05 : 1.12, -0.2, 0.55);
        for (let i = 0; i < 13; i++) {
          const a = -1.86 + (i / 12) * 3.72;
          const [s, k] = [Math.sin(a), Math.cos(a)];
          const low = -1.02 - (i % 2) * 0.16;
          pipe(
            t,
            bend([s * 0.98, 0.34, k * 0.98], [s * 1.3, -0.25, k * 1.26], [s * 1.16, low, k * 1.1], 3),
            [0.13, 0.135, 0.13, 0.1],
            6,
          );
        }
      },
      CLOTH,
    ),
  bob: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.05 : 1.13, -0.4, 0.42);
        // Down to the chin, all round but the face, and turned in there.
        curtain(t, 2.12, [p(under ? 1.05 : 1.1, 0.36), p(1.19, 0), p(1.22, -0.42), p(1.08, -0.78)], 0.24, 16);
      },
      CLOTH,
    ),
  long: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.05 : 1.13, -0.6, 0.45);
        curtain(
          t,
          2.0,
          [p(under ? 1.05 : 1.1, 0.36), p(1.18, -0.1), p(1.2, -0.7), p(1.14, -1.3), p(0.98, -1.62)],
          0.26,
          16,
        );
      },
      CLOTH,
    ),
  tail: ({ m, c }, under) => {
    const y = under ? -0.2 : 0.42;
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.045 : 1.1, -0.36, 0.55);
        pipe(
          t,
          bend([0, y, 0.98], [0, y + 0.35, 1.75], [0, y - 1.35, 1.42], 5),
          [0.16, 0.3, 0.33, 0.28, 0.2, 0.05],
          8,
        );
      },
      CLOTH,
    );
    m.part('#df3f7f', (t) => ball(t, 0, y + 0.03, 1.1, 0.2, 1, 8, 4), CLOTH);
  },
  plaits: ({ m, c }, under) => {
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.045 : 1.1, -0.45, 0.5);
        for (const s of both)
          for (let i = 0; i < 5; i++)
            ball(t, s * (1.02 + i * 0.04), -0.32 - i * 0.29, 0.14 - i * 0.05, 0.24 - i * 0.016, 0.9, 7, 4);
      },
      CLOTH,
    );
    m.part('#2f7fd0', (t) => both.forEach((s) => ball(t, s * 1.2, -1.72, -0.1, 0.15, 0.9, 7, 4)), CLOTH);
  },
  bun: ({ m, c }, under) =>
    m.part(
      c,
      (t) => {
        crop(t, under ? 1.045 : 1.09, -0.4, 0.55);
        if (under) ball(t, 0, -0.2, 1.14, 0.36, 0.95, 10, 6);
        else ball(t, 0, 1.24, 0.2, 0.44, 0.9, 11, 6);
      },
      CLOTH,
    ),
  mohawk: ({ m, c }, under) => {
    m.part(`${c}-`, (t) => crop(t, 1.03, -0.12, 0.62), { gloss: 0.1 });
    m.part(
      c,
      (t) => {
        const n = under ? 2 : 7;
        for (let i = 0; i < n; i++) {
          const u = under ? -0.15 + i * 0.35 : -0.2 + i * 0.36;
          const [a, b] = [Math.cos(u), Math.sin(u)];
          const k = under ? 1.4 : 1.62;
          tuft(t, [0, b * 0.95, a * 0.95], [0, b * k, a * k + 0.06], 0.3, 7);
        }
      },
      CLOTH,
    );
  },
  scarf: ({ m, c }, under) => {
    // Close round the face and down over the shoulders, a fold crossing under the chin.
    m.part(
      c,
      (t) => {
        hood(t, under ? 1.07 : 1.13, 0.9, { high: 1.04, lip: 0.14, n: 20 });
        lathe(t, [p(0, -1.4), p(1.02, -1.42), p(1.0, -1.22), p(0.86, -0.9), p(0.72, -0.62)], 16, 0, 0.1);
      },
      CLOTH,
    );
    m.part(`${c}-`, (t) =>
      pipe(
        t,
        bend([-0.78, -0.62, -0.42], [0.1, -1.2, -1.02], [0.84, -0.7, -0.1], 5),
        [0.1, 0.17, 0.2, 0.2, 0.17, 0.08],
        7,
      ),
    );
  },
  turban: ({ m, c }, under) => {
    if (under) return HAIR.short({ m, c, trim: c }, true);
    m.part(
      c,
      (t) => {
        dome(t, 0, 0.54, 0.06, 1.06, 0.86, 16, 5);
        // Its winds, crossing over the brow.
        for (const [y, tip, r] of [
          [0.6, 9, 0.2],
          [0.72, -11, 0.22],
          [0.94, 8, 0.22],
        ] as const)
          m.at({}, () => tilted(t, y, tip, 1.04 - (y - 0.6) * 0.42, r));
      },
      CLOTH,
    );
    m.part(`${c}+`, (t) => ball(t, 0, 0.74, -1.2, 0.13, 1.2, 8, 5), SHINY);
  },
};

/** A thick hoop lying tilted from side to side. */
function tilted(t: Tris, y: number, deg: number, r: number, thick: number): void {
  const at: Tris = [];
  hoop(at, 0, 0, 0.05, r, thick, 18, 6);
  const a = (deg * Math.PI) / 180;
  for (let i = 0; i < at.length; i += 3) {
    const [x, q] = [at[i]!, at[i + 1]!];
    t.push(x * Math.cos(a) - q * Math.sin(a), y + x * Math.sin(a) + q * Math.cos(a), at[i + 2]!);
  }
}

/** How far up hair lifts what sits on top of it. */
export const PUFF: Partial<Record<HairId, number>> = {
  short: 0.1,
  side: 0.2,
  spiky: 0.18,
  mop: 0.16,
  curls: 0.32,
  afro: 0.82,
  bun: 0.12,
  mohawk: 0.1,
  bob: 0.13,
  long: 0.13,
  locs: 0.12,
  tail: 0.1,
  plaits: 0.1,
  puffs: 0.07,
  scarf: 0.13,
  turban: 0.42,
};

// ---------------------------------------------------------------- faces

const glasses = (m: RoomMaker, frame: string, lens: string | null, line: (s: number) => P2[], out = 1.13) => {
  const at = (q: P2, s: number, by = 0): V3 => [
    s * 0.36 + q[0],
    0.13 + q[1],
    -out - by + Math.abs(s * 0.36 + q[0]) * 0.12,
  ];
  m.part(
    frame,
    (t) => {
      for (const s of both) {
        const l = line(s);
        pipe(
          t,
          [...l, l[0]!, l[1]!].map((q) => at(q, s)),
          0.038,
          5,
        );
        pipe(t, [v(s * 0.62, 0.17, -out + 0.08), v(s * 1.0, 0.13, -0.5), v(s * 1.02, 0.08, 0.05)], 0.034, 4);
      }
      pipe(t, [v(-0.13, 0.17, -out), v(0.13, 0.17, -out)], 0.034, 4);
    },
    SHINY,
  );
  if (lens)
    m.part(
      lens,
      (t) => {
        for (const s of both)
          for (const way of [-1, 1])
            facing(
              t,
              line(s).map((q) => at(q, s, -way * 0.004)),
              [0, 0, way],
            );
      },
      { gloss: 1 },
    );
};

export const FACE: Record<FaceId, (m: RoomMaker, hair: string, skin: string) => void> = {
  plain: () => undefined,
  freckles: (m, _, skin) =>
    m.part(
      `${skin}--`,
      (t) => {
        for (const s of both)
          for (const [x, y] of [
            [0.46, -0.1],
            [0.6, -0.04],
            [0.72, -0.14],
            [0.52, -0.24],
            [0.66, -0.28],
          ] as const)
            onFace(t, disc(0.036, 6), s * x, y, 1.02);
      },
      { casts: false },
    ),
  round: (m) => glasses(m, '#353941', null, () => disc(0.25, 10)),
  square: (m) =>
    glasses(m, '#2f7fd0', null, () => [
      p(0.24, 0.19),
      p(-0.24, 0.19),
      p(-0.24, -0.15),
      p(-0.15, -0.21),
      p(0.15, -0.21),
      p(0.24, -0.15),
    ]),
  shades: (m) =>
    glasses(m, '#26282d', '#1b2430', (s) =>
      [p(0.27, 0.17), p(-0.25, 0.17), p(-0.21, -0.12), p(-0.05, -0.21), p(0.14, -0.2), p(0.26, -0.06)].map(
        ([x, y]) => p(x * s, y),
      ),
    ),
  stars: (m) => glasses(m, '#f2b632', '#df3f7f', () => starLine(0.36, 5, 0.58), 1.15),
  tache: (m, hair) =>
    m.part(
      hair,
      (t) => {
        for (const s of both)
          pipe(
            t,
            bend([0, -0.245, -1.03], [s * 0.3, -0.27, -1.06], [s * 0.58, -0.1, -0.92], 4),
            [0.09, 0.115, 0.1, 0.06, 0.015],
            6,
          );
      },
      CLOTH,
    ),
  beard: (m, hair) =>
    m.part(
      hair,
      (t) => {
        // From ear to ear under the mouth.
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = -1.35 + (i / (n - 1)) * 2.7;
          const front = Math.cos(a);
          ball(
            t,
            Math.sin(a) * 0.9,
            -0.42 - front * 0.36,
            -Math.cos(a) * 0.76 - 0.02,
            0.27 + front * 0.06,
            1.05,
            8,
            5,
          );
        }
        for (const s of both)
          pipe(
            t,
            bend([0, -0.24, -1.02], [s * 0.26, -0.24, -1.04], [s * 0.46, -0.42, -0.94], 3),
            [0.07, 0.09, 0.08, 0.06],
            5,
          );
      },
      CLOTH,
    ),
  whiskers: (m) => {
    m.part('#353941', (t) => {
      for (const s of both)
        for (const [y0, y1] of [
          [-0.12, 0.0],
          [-0.22, -0.2],
          [-0.31, -0.4],
        ] as const)
          pipe(
            t,
            bend([s * 0.42, y0, -0.94], [s * 0.7, (y0 + y1) / 2, -0.84], [s * 0.9, y1, -0.52], 3),
            0.022,
            4,
          );
      ball(t, 0, -0.1, -1.09, 0.1, 0.8, 7, 4);
    });
  },
  nose: (m) => m.part('#e23a34', (t) => ball(t, 0, -0.1, -1.1, 0.22, 1, 10, 6), SHINY),
  plaster: (m) => {
    m.part('#f3c9a0', (t) =>
      onFace(
        t,
        [p(0.17, -0.02), p(0.13, 0.09), p(-0.15, 0.03), p(-0.19, -0.03), p(-0.15, -0.12), p(0.13, -0.09)],
        0.6,
        -0.12,
        1.025,
      ),
    );
    m.part('#fff4e4', (t) => onFace(t, disc(0.055, 4), 0.6, -0.12, 1.032));
  },
  snorkel: (m) => {
    glasses(
      m,
      '#2b9a94',
      '#bfe6f2',
      (s) => [
        p(-0.36 * s, 0.27),
        p(0.27 * s, 0.27),
        p(0.33 * s, 0),
        p(0.22 * s, -0.2),
        p(-0.18 * s, -0.2),
        p(-0.36 * s, -0.08),
      ],
      1.14,
    );
    m.part(
      '#f0742a',
      (t) =>
        pipe(
          t,
          [
            v(0.1, -0.46, -1.08),
            v(0.62, -0.5, -0.96),
            v(1.12, -0.2, -0.3),
            v(1.2, 0.6, -0.05),
            v(1.14, 1.35, 0.1),
          ],
          0.085,
          7,
        ),
      SHINY,
    );
  },
};

// ---------------------------------------------------------------- hats

/** A peak: half an oval that comes down in front and at its sides. */
const peak = (t: Tris, y: number, long: number, w = 0.86, thick = 0.09) => {
  const [n, rows] = [12, 3];
  const at = (i: number, k: number, by = 0): V3 => {
    const a = (i / n) * Math.PI;
    const r = k / rows;
    const z = -0.55 - Math.sin(a) * (0.35 + (long - 0.9) * r);
    const x = Math.cos(a) * (w + 0.06 * r);
    return [x, y + by - r * r * 0.17 * Math.sin(a) - x * x * 0.13 * r, z];
  };
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < n; i++) {
      facing(
        t,
        [at(i, k, thick), at(i + 1, k, thick), at(i + 1, k + 1, thick), at(i, k + 1, thick)],
        [0, 1, 0],
      );
      facing(t, [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [0, -1, 0]);
    }
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    facing(
      t,
      [at(i, rows), at(i + 1, rows), at(i + 1, rows, thick), at(i, rows, thick)],
      [Math.cos(a), 0, -Math.sin(a)],
    );
  }
};

const capOf = ({ m, c }: Kit, back: boolean) =>
  m.at({ deg: back ? 180 : 0, lean: back ? 5 : 0 }, () => {
    m.part(
      c,
      (t) => {
        dome(t, 0, 0.32, 0.03, 1.09, 0.8, 18, 5);
        ball(t, 0, 1.13, 0.03, 0.12, 0.8, 8, 4);
      },
      CLOTH,
    );
    m.part(
      `${c}-`,
      (t) => {
        peak(t, 0.3, 1.72);
        band(t, [p(1.0, 0.24), p(1.11, 0.3), p(1.11, 0.4), p(1.06, 0.44)], 18, 0.03);
      },
      CLOTH,
    );
  });

/** Ears that stand up on either side: an outline, and the pink inside it. */
const ears = ({ m, c }: Kit, line: (k: number) => P2[], x: number, tip: number) => {
  for (const s of both)
    m.at({ at: [s * x, 0.76, 0.02], tip: -s * tip }, () => {
      m.part(
        c,
        (t) =>
          board(
            t,
            line(1).map(([a, b]) => p(a * s, b)),
            -0.09,
            0.18,
            0.05,
          ),
        CLOTH,
      );
      m.part(
        '#f7a8bd',
        (t) =>
          board(
            t,
            line(0.62).map(([a, b]) => p(a * s, b + 0.05)),
            -0.115,
            0.05,
          ),
        CLOTH,
      );
    });
  m.part(
    `${c}-`,
    (t) => {
      const way = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI;
        return v(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.04);
      });
      pipe(t, way, 0.055, 6);
    },
    CLOTH,
  );
};

export const HAT: Record<HatId, (k: Kit) => void> = {
  none: () => undefined,
  cap: (k) => capOf(k, false),
  back: (k) => capOf(k, true),
  beanie: ({ m, c }) => {
    m.part(c, (t) => dome(t, 0, 0.3, 0.03, 1.12, 1.0, 18, 6), CLOTH);
    m.part(
      `${c}+`,
      (t) => {
        band(t, [p(1.05, 0.1), p(1.2, 0.16), p(1.22, 0.32), p(1.18, 0.46), p(1.05, 0.5)], 18, 0.03);
        ball(t, 0, 1.44, 0.03, 0.29, 1, 9, 6);
      },
      CLOTH,
    );
  },
  bucket: ({ m, c }) => {
    m.part(c, (t) => lathe(t, [p(1.12, 0.42), p(1.02, 0.98), p(0.9, 1.1), p(0, 1.12)], 18, 0, 0.03), CLOTH);
    m.part(
      `${c}-`,
      (t) => band(t, [p(1.0, 0.36), p(1.52, 0.1), p(1.55, 0.16), p(1.12, 0.46), p(1.1, 0.52)], 18, 0.03),
      CLOTH,
    );
  },
  straw: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        band(t, [p(0.96, 0.3), p(1.86, 0.26), p(1.88, 0.34), p(1.05, 0.42)], 20, 0);
        dome(t, 0, 0.36, 0, 1.06, 0.78, 18, 5);
      },
      CLOTH,
    );
    m.part('#d8433b', (t) => band(t, [p(1.04, 0.38), p(1.11, 0.42), p(1.07, 0.62), p(1.0, 0.64)], 18), CLOTH);
  },
  ranch: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        // The brim turned up at both sides.
        const n = 20;
        const at = (i: number, r: number, up: number): V3 => {
          const a = (i / n) * TAU;
          const side = Math.sin(a) ** 2;
          return [Math.sin(a) * r * 0.98, 0.32 + up + side * (r - 1) * 0.55, -Math.cos(a) * r * 1.02];
        };
        for (let i = 0; i < n; i++) {
          const way: V3 = [Math.sin((i / n) * TAU), 0, -Math.cos((i / n) * TAU)];
          facing(
            t,
            [at(i, 1, 0.08), at(i + 1, 1, 0.08), at(i + 1, 1.72, 0.08), at(i, 1.72, 0.08)],
            [0, 1, 0],
          );
          facing(t, [at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1.72, 0), at(i, 1.72, 0)], [0, -1, 0]);
          facing(t, [at(i, 1.72, 0), at(i + 1, 1.72, 0), at(i + 1, 1.72, 0.08), at(i, 1.72, 0.08)], way);
        }
        lathe(t, [p(1.06, 0.34), p(1.0, 0.9), p(0.86, 1.24), p(0.6, 1.3), p(0, 1.14)], 16, 0, 0);
      },
      CLOTH,
    );
    m.part(`${c}--`, (t) => band(t, [p(1.02, 0.42), p(1.09, 0.45), p(1.07, 0.6), p(1.0, 0.62)], 16), CLOTH);
  },
  top: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        band(t, [p(0.9, 0.42), p(1.42, 0.4), p(1.44, 0.48), p(0.96, 0.54)], 20);
        lathe(t, [p(0.93, 0.45), p(0.9, 1.0), p(1.0, 1.86), p(0.95, 1.92), p(0, 1.92)], 18);
      },
      SHINY,
    );
    m.part(
      '#d8433b',
      (t) => band(t, [p(0.9, 0.52), p(0.985, 0.55), p(0.97, 0.82), p(0.88, 0.84)], 18),
      CLOTH,
    );
  },
  chef: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        lathe(t, [p(0.98, 0.36), p(1.08, 0.4), p(1.04, 0.98), p(0.6, 1.02)], 18);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          ball(t, Math.sin(a) * 0.68, 1.28, Math.cos(a) * 0.68, 0.56, 0.86, 9, 6);
        }
        ball(t, 0, 1.45, 0, 0.72, 0.75, 10, 6);
      },
      CLOTH,
    );
  },
  hard: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        dome(t, 0, 0.3, 0, 1.18, 0.94, 18, 6);
        band(t, [p(1.0, 0.22), p(1.32, 0.2), p(1.34, 0.28), p(1.16, 0.36)], 20);
        peak(t, 0.22, 1.6, 0.86, 0.08);
        // The ridge over the top.
        const ridge = Array.from({ length: 9 }, (_, i) => {
          const a = 0.35 + (i / 8) * (Math.PI - 0.7);
          return v(0, 0.3 + Math.sin(a) * 0.96, Math.cos(a) * 1.18);
        });
        pipe(t, ridge, 0.13, 6);
      },
      SHINY,
    );
    m.part(
      '#fff7e0',
      (t) => {
        m.at({}, () => ball(t, 0, 0.62, -1.14, 0.2, 1, 9, 5));
      },
      { gloss: 1 },
    );
  },
  crown: ({ m, c }) => {
    const n = 7;
    const [low, dip, tip] = [0.6, 0.98, 1.36];
    m.part(
      c,
      (t) => {
        for (const [r, way] of [
          [0.98, 1],
          [0.89, -1],
        ] as const)
          for (let i = 0; i < n * 2; i++) {
            const at = (j: number, y: number, k = 1): V3 => {
              const a = (j / (n * 2)) * TAU;
              return [Math.sin(a) * r * k, y, -Math.cos(a) * r * k];
            };
            const h = (j: number) => (j % 2 ? dip : tip);
            const a = ((i + 0.5) / (n * 2)) * TAU;
            facing(
              t,
              [at(i, low), at(i + 1, low), at(i + 1, h(i + 1), 1.08), at(i, h(i), 1.08)],
              [Math.sin(a) * way, 0, -Math.cos(a) * way],
            );
          }
        // (Its edge along the points.)
        for (let i = 0; i < n * 2; i++) {
          const at = (j: number, r: number): V3 => {
            const a = (j / (n * 2)) * TAU;
            return [Math.sin(a) * r * 1.08, j % 2 ? dip : tip, -Math.cos(a) * r * 1.08];
          };
          facing(t, [at(i, 0.98), at(i + 1, 0.98), at(i + 1, 0.89), at(i, 0.89)], [0, 1, 0]);
          const under = (j: number, r: number): V3 => {
            const a = (j / (n * 2)) * TAU;
            return [Math.sin(a) * r, low, -Math.cos(a) * r];
          };
          facing(t, [under(i, 0.98), under(i + 1, 0.98), under(i + 1, 0.89), under(i, 0.89)], [0, -1, 0]);
        }
        band(t, [p(0.9, 0.52), p(1.04, 0.56), p(1.04, 0.7), p(0.97, 0.74)], 18);
      },
      SHINY,
    );
    m.part(
      `${c}+`,
      (t) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          ball(t, Math.sin(a) * 1.02, 1.4, -Math.cos(a) * 1.02, 0.09, 1, 7, 4);
        }
      },
      SHINY,
    );
    for (const [i, gem] of [
      [0, '#df3f7f'],
      [1, '#2f9fe0'],
      [2, '#3fae5a'],
      [3, '#df3f7f'],
      [4, '#2f9fe0'],
      [5, '#3fae5a'],
    ] as const)
      m.part(
        gem,
        (t) => {
          const a = (i / 6) * TAU;
          ball(t, Math.sin(a) * 1.0, 0.82, -Math.cos(a) * 1.0, 0.1, 1.1, 6, 4);
        },
        SHINY,
      );
  },
  party: ({ m, c }) => {
    m.at({ at: [0.16, 0.82, 0], tip: -9 }, () => {
      const r = (y: number) => 0.6 * (1 - y / 1.32);
      for (let i = 0; i < 4; i++) {
        const [a, b] = [i * 0.31, (i + 1) * 0.31];
        m.part(i % 2 ? '#fff4d6' : c, (t) => lathe(t, [p(r(a), a), p(r(b), b)], 14), CLOTH);
      }
      m.part('#f2b632', (t) => ball(t, 0, 1.28, 0, 0.19, 1, 8, 5), CLOTH);
    });
    m.part('#fff4d6', (t) => {
      for (const s of both)
        pipe(
          t,
          [v(s * 0.72, 0.86, -0.02), v(s * 1.02, 0.1, -0.12), v(s * 0.72, -0.76, -0.3), v(0, -0.98, -0.34)],
          0.018,
          3,
        );
    });
  },
  wizard: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        band(t, [p(0.94, 0.36), p(1.68, 0.3), p(1.7, 0.38), p(1.02, 0.46)], 20);
        // The tip has seen some weather.
        const at = (y: number, r: number, z: number, x = 0) => ({ y, r, z, x });
        const rings = [
          at(0.4, 1.04, 0),
          at(0.95, 0.76, 0.02),
          at(1.5, 0.5, 0.08),
          at(1.95, 0.32, 0.2, 0.05),
          at(2.2, 0.2, 0.46, 0.12),
          at(2.2, 0.03, 0.78, 0.2),
        ];
        pipe(
          t,
          rings.map((q) => v(q.x, q.y, q.z)),
          rings.map((q) => q.r),
          16,
        );
      },
      CLOTH,
    );
    m.part(
      '#f7d774',
      (t) => {
        band(t, [p(0.96, 0.42), p(1.05, 0.46), p(0.98, 0.64), p(0.9, 0.66)], 18);
        for (const [a, y, r] of [
          [0.0, 1.12, 0.17],
          [2.2, 0.98, 0.15],
          [-2.0, 1.2, 0.14],
          [3.4, 1.55, 0.11],
          [-0.9, 1.62, 0.11],
        ] as const) {
          const out = 1.06 - (y - 0.4) * 0.5;
          const star: Tris = [];
          board(star, starLine(r), -out - 0.03, 0.08);
          for (let i = 0; i < star.length; i += 3) {
            const [x, z] = [star[i]!, star[i + 2]!];
            t.push(
              x * Math.cos(a) - z * Math.sin(a),
              star[i + 1]! + y,
              x * Math.sin(a) + z * Math.cos(a) + 0.04,
            );
          }
        }
      },
      SHINY,
    );
  },
  winter: ({ m, c }) => {
    m.part(
      c,
      (t) =>
        pipe(
          t,
          [
            v(0, 0.36, 0.02),
            v(0, 0.85, 0.04),
            v(0.14, 1.3, 0.1),
            v(0.55, 1.52, 0.2),
            v(0.98, 1.3, 0.3),
            v(1.2, 0.9, 0.34),
          ],
          [1.08, 0.98, 0.7, 0.44, 0.27, 0.12],
          16,
        ),
      CLOTH,
    );
    m.part(
      '#fdfaf3',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * TAU;
          ball(t, Math.sin(a) * 1.02, 0.36, Math.cos(a) * 1.02, 0.3, 0.85, 8, 5);
        }
        ball(t, 1.22, 0.72, 0.35, 0.26, 1, 9, 6);
      },
      CLOTH,
    );
  },
  horns: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        dome(t, 0, 0.28, 0, 1.13, 0.96, 18, 6);
        ball(t, 0, 1.26, 0, 0.13, 1, 7, 4);
      },
      SHINY,
    );
    m.part(
      '#c9973f',
      (t) => {
        band(t, [p(1.02, 0.18), p(1.19, 0.22), p(1.19, 0.42), p(1.1, 0.46)], 18);
        const way = (z: (a: number) => V3) =>
          Array.from({ length: 7 }, (_, i) => z(0.2 + (i / 6) * (Math.PI - 0.4)));
        pipe(
          t,
          way((a) => v(0, 0.28 + Math.sin(a) * 0.98, Math.cos(a) * 1.14)),
          0.075,
          5,
        );
        pipe(
          t,
          way((a) => v(Math.cos(a) * 1.14, 0.28 + Math.sin(a) * 0.98, 0)),
          0.075,
          5,
        );
      },
      SHINY,
    );
    m.part(
      '#f6ecd2',
      (t) => {
        for (const s of both)
          pipe(
            t,
            bend([s * 1.05, 0.66, 0], [s * 1.95, 0.5, 0], [s * 1.78, 1.6, -0.05], 5),
            [0.27, 0.27, 0.23, 0.17, 0.1, 0.02],
            9,
          );
      },
      SHINY,
    );
  },
  whirl: ({ m, c }) => {
    const wedge = ['#f2b632', c, '#3fae5a', c, '#2f7fd0', c];
    wedge.forEach((dye, i) =>
      m.part(
        dye,
        (t) => {
          const n = 3;
          const rows = 5;
          const at = (j: number, k: number): V3 => {
            const a = ((i + j / n) / 6) * TAU;
            const u = (k / rows) * (Math.PI / 2);
            return [
              Math.sin(a) * Math.cos(u) * 1.09,
              0.32 + Math.sin(u) * 0.78,
              -Math.cos(a) * Math.cos(u) * 1.09 + 0.03,
            ];
          };
          for (let k = 0; k < rows; k++)
            for (let j = 0; j < n; j++) {
              const q = [at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)];
              facing(t, q, mid(q, [0, 0, 0]));
            }
        },
        CLOTH,
      ),
    );
    m.part(
      `${c}-`,
      (t) => {
        peak(t, 0.3, 1.6, 0.74);
        band(t, [p(1.0, 0.24), p(1.11, 0.3), p(1.11, 0.38), p(1.06, 0.42)], 18, 0.03);
        pipe(t, [v(0, 1.05, 0.03), v(0, 1.4, 0.03)], 0.05, 6);
      },
      CLOTH,
    );
  },
  phones: ({ m, c }) => {
    m.part(
      '#353941',
      (t) => {
        const way = Array.from({ length: 13 }, (_, i) => {
          const a = (i / 12) * Math.PI;
          return v(Math.cos(a) * 1.2, Math.sin(a) * 1.24, 0.04);
        });
        pipe(t, way, 0.075, 6);
      },
      SHINY,
    );
    for (const s of both)
      m.at({ at: [s * 1.02, -0.04, 0.04], tip: s * 90 }, () => {
        m.part(c, (t) => lathe(t, [p(0, -0.34), p(0.34, -0.33), p(0.42, -0.24), p(0.42, -0.05)], 14), SHINY);
        m.part(
          '#353941',
          (t) => lathe(t, [p(0.42, -0.06), p(0.45, 0.02), p(0.3, 0.08), p(0, 0.08)], 14),
          CLOTH,
        );
      });
  },
  cat: (k) => ears(k, (q) => [p(-0.32 * q, 0), p(0.36 * q, -0.1 * q), p(0.22 * q, 0.62 * q)], 0.56, 14),
  bunny: (k) =>
    ears(
      k,
      (q) => [
        p(-0.15 * q, -0.05),
        p(0.17 * q, -0.08),
        p(0.27 * q, 0.6 * q),
        p(0.24 * q, 1.12 * q),
        p(0.08 * q, 1.42 * q),
        p(-0.1 * q, 1.2 * q),
        p(-0.2 * q, 0.6 * q),
      ],
      0.4,
      11,
    ),
  unicorn: ({ m, c }) => {
    m.at({ at: [0, 0.7, -0.62], lean: -32 }, () => {
      m.part(c, (t) => pipe(t, [v(0, 0, 0), v(0, 0.55, 0), v(0, 1.15, 0)], [0.21, 0.13, 0.015], 9), SHINY);
      m.part(
        `${c}--`,
        (t) => {
          const way = Array.from({ length: 22 }, (_, i) => {
            const y = 0.06 + i * 0.046;
            const r = 0.21 * (1 - y / 1.2) + 0.008;
            return v(Math.cos(i * 0.92) * r, y, Math.sin(i * 0.92) * r);
          });
          pipe(t, way, 0.024, 4);
        },
        SHINY,
      );
    });
    for (const s of both)
      m.at({ at: [s * 0.62, 0.78, -0.02], tip: -s * 16 }, () =>
        m.part(
          '#fdfaf3',
          (t) => board(t, [p(-0.16, 0), p(0.16, 0), p(0.02, 0.44)], -0.07, 0.14, 0.04),
          CLOTH,
        ),
      );
  },
  flowers: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        hoop(t, 0, 0.56, 0, 0.96, 0.09, 18, 5);
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.5) / 9) * TAU;
          ball(t, Math.sin(a) * 1.04, 0.6, -Math.cos(a) * 1.04, 0.13, 0.6, 6, 3);
        }
      },
      CLOTH,
    );
    const dyes = [
      '#f59ac0',
      '#fdfaf3',
      '#f2b632',
      '#df3f7f',
      '#fdfaf3',
      '#c3a3e6',
      '#f59ac0',
      '#f2b632',
      '#fdfaf3',
    ];
    dyes.forEach((dye, i) => {
      const a = (i / dyes.length) * 360;
      m.at({ deg: a, at: [0, 0.6, 0] }, () => {
        m.part(
          dye,
          (t) => {
            for (let k = 0; k < 5; k++) {
              const q = (k / 5) * TAU;
              ball(t, Math.cos(q) * 0.15, Math.sin(q) * 0.15, -1.06, 0.12, 1, 6, 3);
            }
          },
          CLOTH,
        );
        m.part(dye === '#f2b632' ? '#8a5a38' : '#f2b632', (t) => ball(t, 0, 0, -1.15, 0.09, 1, 6, 3), CLOTH);
      });
    });
  },
  cone: ({ m, c }) => {
    m.at({ at: [0, 0.42, 0], tip: 4 }, () => {
      const r = (y: number) => 0.92 - (y / 2.05) * 0.78;
      m.part(
        c,
        (t) => {
          soft(t, -1.18, 1.18, 0, 0.16, -1.18, 1.18, 0.06);
          lathe(t, [p(r(0.12), 0.12), p(r(0.62), 0.62)], 16);
          lathe(t, [p(r(1.02), 1.02), p(r(1.38), 1.38)], 16);
          lathe(t, [p(r(1.66), 1.66), p(r(2.0), 2.0), p(0.08, 2.05), p(0, 2.04)], 16);
        },
        SHINY,
      );
      m.part(
        '#fdfaf3',
        (t) => {
          lathe(t, [p(r(0.62), 0.62), p(r(1.02), 1.02)], 16);
          lathe(t, [p(r(1.38), 1.38), p(r(1.66), 1.66)], 16);
        },
        SHINY,
      );
    });
  },
  duck: ({ m, c }) => {
    m.at({ at: [0, 0.84, 0.05], scale: 1.08 }, () => {
      m.part(
        c,
        (t) => {
          // Body, breast and a tail that turns up.
          ball(t, 0, 0.34, 0.06, 0.74, 0.68, 14, 8);
          ball(t, 0, 0.42, -0.3, 0.5, 0.8, 12, 7);
          pipe(t, bend([0, 0.4, 0.55], [0, 0.42, 0.95], [0, 0.85, 1.02], 3), [0.36, 0.28, 0.16, 0.03], 8);
          ball(t, 0, 1.12, -0.4, 0.46, 1, 14, 8);
          for (const s of both) ball(t, s * 0.62, 0.44, 0.14, 0.3, 0.85, 9, 5);
        },
        SHINY,
      );
      m.part(
        '#f0742a',
        (t) => {
          pipe(t, [v(0, 1.06, -0.74), v(0, 1.04, -0.95), v(0, 1.09, -1.12)], [0.2, 0.18, 0.09], 8);
        },
        SHINY,
      );
      m.part('#2b2622', (t) => both.forEach((s) => ball(t, s * 0.21, 1.24, -0.78, 0.075, 1.2, 7, 4)), {
        gloss: 1,
      });
    });
  },
  pumpkin: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        // Ribs all round, pulled in at the top and the bottom.
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const [s, k] = [Math.sin(a), Math.cos(a)];
          const way = Array.from({ length: 6 }, (_, j) => {
            const u = -0.95 + (j / 5) * 2.2;
            return v(s * Math.cos(u) * 0.82, 0.95 + Math.sin(u) * 0.62, k * Math.cos(u) * 0.82);
          });
          pipe(t, way, [0.2, 0.36, 0.44, 0.44, 0.36, 0.2], 8);
        }
      },
      CLOTH,
    );
    m.part(
      '#5c8a3a',
      (t) => pipe(t, bend([0, 1.5, 0], [0, 1.95, 0], [0.24, 2.04, -0.1], 3), [0.19, 0.13, 0.11, 0.13], 7),
      CLOTH,
    );
    m.part(
      '#3f9a5a',
      (t) => {
        m.at({}, () => ball(t, -0.36, 1.62, -0.1, 0.24, 0.35, 8, 4));
      },
      CLOTH,
    );
  },
  plant: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        lathe(t, [p(0, 0.52), p(0.74, 0.5), p(0.9, 1.22), p(0.6, 1.24)], 16);
        band(t, [p(0.88, 1.12), p(1.02, 1.14), p(1.04, 1.4), p(0.9, 1.42), p(0.84, 1.3)], 16);
      },
      CLOTH,
    );
    m.part('#5c3f2c', (t) => lathe(t, [p(0.9, 1.28), p(0, 1.34)], 14), CLOTH);
    m.part(
      '#4f9a45',
      (t) => {
        pipe(t, bend([0, 1.3, 0], [0.12, 1.8, 0], [0, 2.3, 0], 4), 0.07, 6);
        for (const [s, y] of [
          [1, 1.55],
          [-1, 1.75],
        ] as const)
          pipe(
            t,
            bend([0.04, y, 0], [s * 0.42, y + 0.02, -0.06], [s * 0.66, y + 0.34, -0.1], 3),
            [0.05, 0.17, 0.15, 0.02],
            6,
          );
      },
      CLOTH,
    );
    m.part(
      '#fdfaf3',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          ball(t, Math.cos(a) * 0.33, 2.36 + Math.sin(a) * 0.33, -0.05, 0.17, 1, 7, 4);
        }
      },
      CLOTH,
    );
    m.part(
      '#f2b632',
      (t) => {
        ball(t, 0, 2.36, -0.13, 0.2, 1, 8, 5);
        ball(t, 0, 2.36, 0.04, 0.2, 1, 8, 5);
      },
      CLOTH,
    );
  },
  ice: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        dome(t, 0, 0.5, 0, 1.06, 0.74, 16, 5);
        // It has begun to run.
        for (const [a, low, r] of [
          [0.0, 0.34, 0.2],
          [0.75, 0.12, 0.23],
          [1.6, 0.36, 0.22],
          [2.35, 0.02, 0.24],
          [3.2, 0.24, 0.24],
          [4.0, 0.06, 0.21],
          [4.75, 0.34, 0.24],
          [5.55, 0.2, 0.2],
        ] as const)
          pipe(
            t,
            [
              v(Math.sin(a) * 0.86, 0.72, -Math.cos(a) * 0.86),
              v(Math.sin(a) * 1.05, 0.44, -Math.cos(a) * 1.05),
              v(Math.sin(a) * 1.07, low, -Math.cos(a) * 1.07),
            ],
            [r, r, r * 0.72],
            7,
          );
      },
      SHINY,
    );
    m.at({ at: [0, 1.06, 0], tip: -12, lean: 6 }, () => {
      m.part(
        '#e0a558',
        (t) => lathe(t, [p(0.0, -0.02), p(0.7, 0.0), p(0.72, 0.16), p(0.05, 1.62), p(0, 1.66)], 14),
        CLOTH,
      );
      m.part(
        '#c4843a',
        (t) => {
          band(t, [p(0.68, 0.02), p(0.79, 0.04), p(0.79, 0.2), p(0.68, 0.22)], 14);
          for (const way of both)
            for (let i = 0; i < 5; i++) {
              const line = Array.from({ length: 7 }, (_, k) => {
                const y = 0.2 + (k / 6) * 1.28;
                const r = 0.72 * (1 - (y - 0.16) / 1.5) + 0.004;
                const a = (i / 5) * TAU + way * (k / 6) * 1.6;
                return v(Math.cos(a) * r, y, Math.sin(a) * r);
              });
              pipe(t, line, 0.026, 3);
            }
        },
        CLOTH,
      );
    });
    for (const [a, y, dye] of [
      [0.4, 0.98, '#fdfaf3'],
      [-0.5, 0.9, '#6cc3ea'],
      [1.3, 0.95, '#f2b632'],
      [2.6, 0.95, '#fdfaf3'],
      [-1.5, 0.92, '#a3cc52'],
      [-2.5, 0.98, '#f2b632'],
    ] as const)
      m.part(dye, (t) => {
        const [s, k] = [Math.sin(a), -Math.cos(a)];
        pipe(t, [v(s * 0.8 - 0.08, y, k * 0.8), v(s * 0.8 + 0.08, y + 0.05, k * 0.8)], 0.05, 5);
      });
  },
  egg: ({ m, c }) => {
    m.part(
      c,
      (t) => {
        // Laid over the crown, an edge that runs down wherever it likes.
        const n = 18;
        const low = [
          0.92, 1.05, 1.2, 1.02, 0.86, 0.95, 1.18, 1.28, 1.1, 0.9, 0.85, 1.0, 1.22, 1.16, 0.96, 0.84, 0.8,
          0.86,
        ];
        const at = (i: number, k: number): V3 => {
          const a = (i / n) * TAU;
          const u = low[i % n]! * k;
          const r = k > 0.97 ? 1.05 : 1.15 - k * 0.03;
          return [Math.sin(a) * Math.sin(u) * r, Math.cos(u) * r, -Math.cos(a) * Math.sin(u) * r];
        };
        const rows = [0, 0.36, 0.7, 0.93, 1.0];
        for (let k = 0; k + 1 < rows.length; k++)
          for (let i = 0; i < n; i++) {
            const q = [at(i, rows[k]!), at(i + 1, rows[k]!), at(i + 1, rows[k + 1]!), at(i, rows[k + 1]!)];
            facing(t, k ? q : q.slice(1), mid(q, [0, 0, 0]));
          }
      },
      SHINY,
    );
    m.part('#ffb52e', (t) => dome(t, 0.06, 1.1, -0.1, 0.42, 0.34, 14, 4), { gloss: 1 });
  },
};

/** The blades on top of a propeller cap: they turn by themselves. */
export function whirl(m: RoomMaker): void {
  m.part(
    '#d8433b',
    (t) => {
      for (const s of both)
        soft(t, s > 0 ? 0.04 : -0.78, s > 0 ? 0.78 : -0.04, 1.38, 1.44, -0.09, 0.15, 0.03);
    },
    SHINY,
  );
  m.part('#f2b632', (t) => ball(t, 0, 1.42, 0.03, 0.12, 1, 7, 4), SHINY);
}
