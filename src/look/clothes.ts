import type { RoomMaker } from '../inside/maker';
import {
  ball,
  bend,
  board,
  dome,
  facing,
  lathe,
  p,
  pipe,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../inside/shapes';
import {
  boltLine,
  CLOTH,
  heartLine,
  SHINY,
  starLine,
  Trunk,
  type Body,
  type Joint,
  type Kit,
  type Ring,
} from './body';
import type { BackId, LegsId, ShoesId, TopId } from './wardrobe';

/** Tops, trousers, shoes, and what is carried on the back: made on the surface of either body (`body.ts`). */

const TAU = Math.PI * 2;
export const both = [1, -1] as const;
type Side = 1 | -1;

/** What clothes are made with: the body they are for, and a way on to each of its joints. */
export interface Fit extends Omit<Kit, 'm'> {
  b: Body;
  chest: Trunk;
  hips: Trunk;
  skin: string;
  on: (joint: Joint, make: (m: RoomMaker) => void) => void;
}

const armOf = (s: Side): Joint => (s > 0 ? 'armL' : 'armR');
const legOf = (s: Side): Joint => (s > 0 ? 'legL' : 'legR');

// ---------------------------------------------------------------- arms

/** Down an arm: 0 the shoulder, 1 the middle of the hand; a little away from the body, as a toy's are. */
const down = (b: Body, s: Side, f: number): V3 => [
  s * (b.arm.x + 0.035 * Math.sin(f * 1.9)),
  b.arm.y - b.arm.long * f,
  -0.012 * f,
];

export interface Sleeve {
  c: string;
  /** How far down it comes: 0.42 a T-shirt's, 0.86 to the wrist. */
  to: number;
  cuff?: string;
  /** Bands across it, from and to (of its arm), in another colour. */
  bands?: readonly (readonly [number, number, string])[];
  hand?: string;
  fat?: number;
  shiny?: boolean;
}

/** Both arms. */
export function arms(f: Fit, sleeve: Sleeve | ((s: Side) => Sleeve)): void {
  const { b } = f;
  for (const s of both) {
    const l = typeof sleeve === 'function' ? sleeve(s) : sleeve;
    const fat = l.fat ?? 1;
    const [r0, r1] = [b.arm.r[0] * fat, b.arm.r[1] * fat];
    const r = (k: number) => r0 + (r1 - r0) * Math.min(1, k / 0.8);
    f.on(armOf(s), (m) => {
      m.part(
        l.c,
        (t) => {
          ball(t, ...down(b, s, 0), r0 * 1.03, 0.95, 9, 5);
          pipe(
            t,
            [down(b, s, 0), down(b, s, l.to / 2), down(b, s, l.to)],
            [r0, r(l.to / 2) + 0.004, r(l.to) + 0.006],
            9,
          );
        },
        l.shiny ? SHINY : CLOTH,
      );
      for (const [from, to, c] of l.bands ?? [])
        m.part(
          c,
          (t) => pipe(t, [down(b, s, from), down(b, s, to)], [r(from) + 0.008, r(to) + 0.008], 9),
          CLOTH,
        );
      if (l.cuff)
        m.part(
          l.cuff,
          (t) => pipe(t, [down(b, s, l.to - 0.07), down(b, s, l.to + 0.03)], r(l.to) + 0.013, 9),
          CLOTH,
        );
      if (l.to < 0.8)
        m.part(
          f.skin,
          (t) =>
            pipe(t, [down(b, s, l.to - 0.06), down(b, s, 0.92)], [b.arm.r[1] * 0.98, b.arm.r[1] * 0.86], 8),
          {
            gloss: 0.3,
          },
        );
      m.part(
        l.hand ?? f.skin,
        (t) => {
          const [x, y, z] = down(b, s, 1);
          ball(t, x, y, z, b.arm.hand, 1.08, 9, 6);
          ball(
            t,
            x - s * b.arm.hand * 0.35,
            y + b.arm.hand * 0.25,
            z - b.arm.hand * 0.85,
            b.arm.hand * 0.42,
            1.1,
            6,
            4,
          );
        },
        { gloss: 0.3 },
      );
    });
  }
}

// ---------------------------------------------------------------- tops

/** A strip across the chest between two spots, front and back. */
function strap(
  t: Tris,
  trunk: Trunk,
  from: P2,
  to: P2,
  half: number,
  out: number,
  sides: 'front' | 'both' = 'both',
): void {
  const n = 9;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const l = Math.hypot(dx, dy) || 1;
  const off: P2 = [(-dy / l) * half, (dx / l) * half];
  for (const back of sides === 'both' ? [false, true] : [false]) {
    const at = (i: number, s: number, by = out): V3 => {
      const k = i / n;
      return trunk.face(from[0] + dx * k + off[0] * s, from[1] + dy * k + off[1] * s, by, back);
    };
    for (let i = 0; i < n; i++) {
      facing(t, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)], [0, 0, back ? 1 : -1]);
      for (const s of both)
        facing(
          t,
          [at(i, s), at(i + 1, s), at(i + 1, s, -0.01), at(i, s, -0.01)],
          [off[0] * s, off[1] * s, 0],
        );
    }
  }
}

const neck = (f: Fit, c: string, big = 1) =>
  f.on('body', (m) =>
    m.part(
      c,
      (t) => {
        const y = f.chest.high - 0.015;
        const [w, d] = f.chest.size(y - 0.02);
        const ring = Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * TAU;
          return v(Math.sin(a) * w * 0.84, y + Math.cos(a) * -0.008, -Math.cos(a) * d * 0.9);
        });
        pipe(t, ring, 0.026 * big, 6);
      },
      CLOTH,
    ),
  );

const plain = (f: Fit, c: string) =>
  f.on('body', (m) => m.part(c, (t) => f.chest.shell(t, f.chest.low, f.chest.high), CLOTH));

/** The ribbed hem of a jumper. */
const hem = (f: Fit, c: string) =>
  f.on('body', (m) =>
    m.part(c, (t) => f.chest.shell(t, f.chest.low - 0.006, f.chest.up(0.12), { out: 0.009 }), CLOTH),
  );

const jumper = (f: Fit, c = f.c) => {
  plain(f, c);
  hem(f, `${c}-`);
  neck(f, `${c}-`);
  arms(f, { c, to: 0.84, cuff: `${c}-` });
};

const picture = (line: (r: number) => P2[]) => (f: Fit) => {
  plain(f, f.c);
  neck(f, `${f.c}-`, 0.7);
  arms(f, { c: f.c, to: 0.42 });
  f.on('body', (m) => m.part(f.trim, (t) => f.chest.sticker(t, line(0.112), 0, f.chest.up(0.56)), CLOTH));
};

const banded = (f: Fit, dyes: readonly string[]) =>
  f.on('body', (m) => {
    const n = dyes.length;
    dyes.forEach((c, i) =>
      m.part(c, (t) => f.chest.shell(t, f.chest.up(i / n), f.chest.up((i + 1) / n)), CLOTH),
    );
  });

export const TOP: Record<TopId, (f: Fit) => void> = {
  tee: (f) => {
    plain(f, f.c);
    neck(f, `${f.c}-`, 0.7);
    arms(f, { c: f.c, to: 0.42 });
  },
  jumper: (f) => jumper(f),
  hoodie: (f) => {
    jumper(f);
    const { chest, c } = f;
    f.on('body', (m) => {
      m.part(
        c,
        (t) => {
          // The hood, down behind.
          const y = chest.high - 0.01;
          const [w, d] = chest.size(chest.up(0.85));
          const way = Array.from({ length: 11 }, (_, i) => {
            const a = -2.5 + (i / 10) * 5;
            return v(Math.sin(a) * w * 0.8, y + 0.012 - Math.cos(a) * 0.02, Math.cos(a) * d * 1.02);
          });
          pipe(t, way, [0.035, 0.05, 0.062, 0.075, 0.088, 0.094, 0.088, 0.075, 0.062, 0.05, 0.035], 7);
        },
        CLOTH,
      );
      m.part(
        `${c}-`,
        (t) =>
          chest.sticker(
            t,
            [p(0.13, -0.06), p(0.09, 0.065), p(-0.09, 0.065), p(-0.13, -0.06)],
            0,
            chest.up(0.3),
            { out: 0.014 },
          ),
        CLOTH,
      );
      m.part('#f4f4f0', (t) => {
        for (const s of both)
          pipe(
            t,
            [
              chest.face(s * 0.05, chest.up(0.93), 0.02),
              chest.face(s * 0.055, chest.up(0.72), 0.014),
              chest.face(s * 0.05, chest.up(0.6), 0.014),
            ],
            0.009,
            4,
          );
      });
    });
  },
  stripes: (f) => {
    banded(f, [f.c, f.trim, f.c, f.trim, f.c, f.trim, f.c]);
    neck(f, `${f.c}-`, 0.7);
    arms(f, { c: f.c, to: 0.44, bands: [[0.12, 0.27, f.trim]] });
  },
  spots: (f) => {
    plain(f, f.c);
    neck(f, `${f.c}-`, 0.7);
    arms(f, { c: f.c, to: 0.42 });
    f.on('body', (m) =>
      m.part(
        f.trim,
        (t) => {
          for (let row = 0; row < 3; row++)
            for (let i = 0; i < 9; i++)
              f.chest.spot(t, f.chest.up(0.2 + row * 0.27), ((i + (row % 2) / 2) / 9) * TAU, 0.034);
        },
        CLOTH,
      ),
    );
  },
  checks: (f) => {
    plain(f, f.c);
    neck(f, `${f.c}-`, 1.1);
    arms(f, {
      c: f.c,
      to: 0.84,
      cuff: `${f.c}-`,
      bands: [
        [0.14, 0.24, f.trim],
        [0.4, 0.5, f.trim],
        [0.64, 0.72, f.trim],
      ],
    });
    f.on('body', (m) => {
      m.part(
        f.trim,
        (t) => {
          for (const y of [0.16, 0.46, 0.76])
            f.chest.shell(t, f.chest.up(y), f.chest.up(y + 0.1), { out: 0.004 });
          for (let i = 0; i < 8; i++)
            f.chest.shell(t, f.chest.low, f.chest.up(0.93), {
              ...{ out: 0.0055, n: 48, lids: false },
              ...{ from: ((i * 6 + 2) / 48) * TAU, to: ((i * 6 + 4) / 48) * TAU },
            });
        },
        CLOTH,
      );
      m.part(
        `${f.c}--`,
        (t) => {
          for (const y of [0.18, 0.4, 0.62, 0.84])
            f.chest.sticker(t, starLine(0.014, 4, 0.9), 0, f.chest.up(y), { out: 0.012 });
        },
        SHINY,
      );
    });
  },
  halves: (f) => {
    const { low, high } = f.chest;
    f.on('body', (m) => {
      m.part(f.c, (t) => f.chest.shell(t, low, high, { from: 0, to: Math.PI }), CLOTH);
      m.part(f.trim, (t) => f.chest.shell(t, low, high, { from: Math.PI, to: TAU }), CLOTH);
    });
    neck(f, `${f.c}-`, 0.8);
    arms(f, (s) => ({ c: s > 0 ? f.trim : f.c, to: 0.44, cuff: s > 0 ? f.c : f.trim }));
  },
  sash: (f) => {
    plain(f, f.c);
    neck(f, f.trim, 0.8);
    arms(f, { c: f.c, to: 0.44, cuff: f.trim });
    const w = f.chest.size(f.chest.up(0.5))[0];
    f.on('body', (m) =>
      m.part(
        f.trim,
        (t) => strap(t, f.chest, [-w * 0.62, f.chest.up(0.97)], [w * 0.8, f.chest.up(0.08)], 0.045, 0.007),
        CLOTH,
      ),
    );
  },
  star: picture((r) => starLine(r * 1.08)),
  heart: picture((r) => heartLine(r * 0.92)),
  bolt: picture((r) => boltLine(r * 1.2)),
  zigzag: (f) => {
    jumper(f);
    f.on('body', (m) =>
      m.part(
        f.trim,
        (t) => {
          const n = 32;
          for (const y of [0.34, 0.62]) {
            const at = (i: number, up: number, out = 0.007) =>
              f.chest.at(f.chest.up(y) + (i % 2 ? 0.045 : 0) + up, (i / n) * TAU, out);
            for (let i = 0; i < n; i++) {
              const a = ((i + 0.5) / n) * TAU;
              const way: V3 = [Math.sin(a), 0, -Math.cos(a)];
              facing(t, [at(i, 0), at(i + 1, 0), at(i + 1, 0.042), at(i, 0.042)], way);
              facing(t, [at(i, 0), at(i + 1, 0), at(i + 1, 0, -0.004), at(i, 0, -0.004)], [0, -1, 0]);
              facing(
                t,
                [at(i, 0.042), at(i + 1, 0.042), at(i + 1, 0.042, -0.004), at(i, 0.042, -0.004)],
                [0, 1, 0],
              );
            }
          }
        },
        CLOTH,
      ),
    );
  },
  rainbow: (f) => {
    const dyes = ['#8457b8', '#2f7fd0', '#3fae5a', '#f2c832', '#ee8f34', '#d8433b'];
    banded(f, dyes);
    hem(f, f.c);
    neck(f, f.c);
    arms(f, {
      ...{ c: '#d8433b', to: 0.84, cuff: f.c },
      bands: [...dyes]
        .reverse()
        .slice(1)
        .map((c, i) => [0.14 + i * 0.13, 0.14 + (i + 1) * 0.13, c] as const),
    });
  },
  dress: (f) => {
    plain(f, f.c);
    neck(f, f.trim, 0.8);
    arms(f, { c: f.c, to: 0.3, cuff: f.trim });
    skirtOn(f, f.c, { from: f.chest.up(0.22), long: 0.6, wide: 1.62, hem: f.trim });
    f.on('body', (m) =>
      m.part(f.trim, (t) => f.chest.shell(t, f.chest.up(0.17), f.chest.up(0.27), { out: 0.01 }), CLOTH),
    );
  },
  bow: (f) => {
    const shirt = '#fbfaf4';
    plain(f, shirt);
    arms(f, { c: shirt, to: 0.84, cuff: '#e9e4d6' });
    const { chest } = f;
    f.on('body', (m) => {
      m.part(
        f.c,
        (t) =>
          chest.shell(t, chest.low - 0.006, chest.up(0.94), {
            out: 0.01,
            from: (2 / 32) * TAU,
            to: (30 / 32) * TAU,
            n: 32,
          }),
        CLOTH,
      );
      m.part(
        `${f.c}--`,
        (t) => {
          for (const y of [0.2, 0.4, 0.6])
            chest.sticker(t, starLine(0.015, 4, 0.9), 0, chest.up(y), { out: 0.008 });
        },
        SHINY,
      );
      m.part(
        f.trim === f.c || f.trim === '#f4f4f0' ? '#d8433b' : f.trim,
        (t) => {
          const [x, y, z] = chest.face(0, chest.up(0.95), 0.024);
          for (const s of both)
            pipe(
              t,
              [v(x + s * 0.008, y, z), v(x + s * 0.05, y, z + 0.004), v(x + s * 0.092, y, z + 0.012)],
              [0.016, 0.034, 0.046],
              6,
            );
          ball(t, x, y, z - 0.004, 0.024, 1, 7, 4);
        },
        CLOTH,
      );
    });
  },
  vest: (f) => {
    plain(f, f.trim);
    neck(f, `${f.trim}-`, 0.7);
    arms(f, { c: f.trim, to: 0.42 });
    const { chest } = f;
    f.on('body', (m) => {
      m.part(f.c, (t) => chest.shell(t, chest.low - 0.008, chest.up(0.93), { out: 0.012 }), CLOTH);
      m.part(
        '#eef3f5',
        (t) => {
          for (const y of [0.16, 0.46]) chest.shell(t, chest.up(y), chest.up(y + 0.1), { out: 0.017 });
          for (const s of both)
            strap(t, chest, [s * 0.105, chest.up(0.9)], [s * 0.112, chest.up(0.55)], 0.022, 0.017);
        },
        SHINY,
      );
      m.part(`${f.c}--`, (t) =>
        strap(t, chest, [0, chest.up(0.92)], [0, chest.up(0.0)], 0.007, 0.019, 'front'),
      );
    });
  },
  rain: (f) => {
    const { b, c, chest } = f;
    const coat = coatOf(f, 0.16);
    f.on('body', (m) => {
      m.part(c, (t) => coat.shell(t, coat.low, coat.high), SHINY);
      m.part(
        `${c}-`,
        (t) => {
          coat.shell(t, coat.low - 0.004, coat.low + 0.03, { out: 0.006 });
          strap(t, coat, [0, coat.high - 0.05], [0, coat.low + 0.02], 0.012, 0.004, 'front');
          for (const s of both)
            coat.sticker(
              t,
              [p(0.045, -0.035), p(0.045, 0.035), p(-0.045, 0.035), p(-0.045, -0.035)],
              s * 0.12,
              chest.up(0.1),
              { out: 0.008 },
            );
        },
        SHINY,
      );
      m.part(
        '#353941',
        (t) => {
          for (const y of [0.1, 0.34, 0.58, 0.82]) {
            const [x, yy, z] = coat.face(0.03, chest.up(y), 0.006);
            ball(t, x, yy, z, 0.017, 1, 6, 3);
          }
        },
        SHINY,
      );
      m.part(
        c,
        (t) => {
          const [w, d] = chest.size(chest.up(0.86));
          const way = Array.from({ length: 11 }, (_, i) => {
            const a = -2.7 + (i / 10) * 5.4;
            return v(Math.sin(a) * w * 0.84, b.head.y - b.head.r * 0.94, Math.cos(a) * d * 1.02);
          });
          pipe(t, way, [0.03, 0.045, 0.055, 0.07, 0.085, 0.09, 0.085, 0.07, 0.055, 0.045, 0.03], 7);
        },
        SHINY,
      );
    });
    arms(f, { c, to: 0.84, cuff: `${c}-`, fat: 1.12, shiny: true });
  },
};

/** The chest carried on down over the hips by `long` metres, widening: a coat, a costume. */
export function coatOf(f: Fit, long: number, out = 0.016, wide = 1.14): Trunk {
  const [y, w, d] = f.b.chest[1]!;
  const rings: Ring[] = [
    [y - long, w * wide, d * wide * 1.06],
    [y - long * 0.4, w * 1.05, d * 1.08],
    ...f.b.chest.slice(1),
  ];
  return new Trunk(rings, f.b.square, out);
}

/** A skirt from `from` down, `long` of a leg's length, `wide` times as wide at its foot. */
function skirtOn(f: Fit, c: string, o: { from: number; long: number; wide: number; hem: string }): void {
  const [w, d] = f.chest.size(f.chest.up(0.12));
  const low = o.from - (f.b.leg.y - 0) * o.long;
  const n = 20;
  // Pleats: every other point of the hem stands out.
  const at = (i: number, k: number, by = 0): V3 => {
    const a = (i / n) * TAU;
    const wide = 1 + (o.wide - 1) * k ** 0.8;
    const pleat = 1 + (i % 2 ? 0.055 : -0.03) * k;
    return [
      Math.sin(a) * (w * wide + by) * pleat,
      o.from + (low - o.from) * k,
      -Math.cos(a) * (d * (wide + k * 0.25) + by) * pleat,
    ];
  };
  f.on('body', (m) => {
    m.part(
      c,
      (t) => {
        const rows = [0, 0.4, 1];
        for (let k = 0; k < 2; k++)
          for (let i = 0; i < n; i++) {
            const a = ((i + 0.5) / n) * TAU;
            facing(
              t,
              [at(i, rows[k]!), at(i + 1, rows[k]!), at(i + 1, rows[k + 1]!), at(i, rows[k + 1]!)],
              [Math.sin(a), 0.3, -Math.cos(a)],
            );
          }
        facing(
          t,
          Array.from({ length: n }, (_, i) => at(i, 0)),
          [0, 1, 0],
        );
      },
      CLOTH,
    );
    m.part(
      `${c}--`,
      (t) =>
        facing(
          t,
          Array.from({ length: n }, (_, i) => at(i, 0.98)),
          [0, -1, 0],
        ),
      CLOTH,
    );
    m.part(
      o.hem,
      (t) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * TAU;
          facing(
            t,
            [at(i, 0.9, 0.004), at(i + 1, 0.9, 0.004), at(i + 1, 1.005, 0.004), at(i, 1.005, 0.004)],
            [Math.sin(a), 0.2, -Math.cos(a)],
          );
        }
      },
      CLOTH,
    );
  });
}

// ---------------------------------------------------------------- legs

interface Leg {
  c: string;
  /** How far down: 0.45 shorts, 1 to the shoe. */
  to: number;
  bands?: readonly string[];
  sock?: string;
  fat?: number;
}

export function legs(f: Fit, l: Leg): void {
  const { b } = f;
  const { x, y, r } = b.leg;
  const foot = b.foot.h * 0.62;
  const h = (k: number) => y + 0.03 + (foot - y - 0.03) * k;
  const fat = l.fat ?? 1;
  const wide = (k: number) => (r[0] + (r[1] - r[0]) * k) * fat;
  for (const s of both)
    f.on(legOf(s), (m) => {
      const n = l.bands?.length ?? 1;
      for (let i = 0; i < n; i++)
        m.part(
          l.bands?.[i] ?? l.c,
          (t) => {
            const [a, z] = [(i / n) * l.to, ((i + 1) / n) * l.to];
            pipe(
              t,
              [v(s * x, h(a), 0), v(s * x, h((a + z) / 2), 0), v(s * x, h(z), 0)],
              [wide(a), wide((a + z) / 2), wide(z) + (l.to < 1 ? 0.012 : 0)],
              9,
            );
          },
          CLOTH,
        );
      if (l.to >= 1) return;
      m.part(
        f.skin,
        (t) => pipe(t, [v(s * x, h(l.to - 0.05), 0), v(s * x, h(1), 0)], [r[1] * 0.82, r[1] * 0.74], 8),
        { gloss: 0.3 },
      );
      if (l.sock)
        m.part(l.sock, (t) => pipe(t, [v(s * x, h(0.74), 0), v(s * x, h(1), 0)], r[1] * 0.86, 8), CLOTH);
    });
}

const seat = (f: Fit, c: string) =>
  f.on('body', (m) => m.part(c, (t) => f.hips.shell(t, f.hips.low, f.hips.high), CLOTH));

export const LEG: Record<LegsId, (f: Fit, top: TopId) => void> = {
  trousers: (f) => {
    seat(f, f.c);
    legs(f, { c: f.c, to: 1 });
  },
  shorts: (f) => {
    seat(f, f.c);
    legs(f, { c: f.c, to: 0.46, sock: '#f4f4f0', fat: 1.05 });
  },
  skirt: (f, top) => {
    seat(f, f.c);
    legs(f, { c: `${f.c}--`, to: 0.3, sock: '#f4f4f0' });
    if (top !== 'dress') skirtOn(f, f.c, { from: f.chest.low + 0.03, long: 0.5, wide: 1.6, hem: `${f.c}-` });
  },
  bib: (f, top) => {
    seat(f, f.c);
    legs(f, { c: f.c, to: 1, fat: 1.04 });
    if (top === 'dress' || top === 'rain' || top === 'vest') return;
    const { chest, c } = f;
    f.on('body', (m) => {
      m.part(
        c,
        (t) => {
          chest.shell(t, chest.low - 0.008, chest.up(0.24), { out: 0.014 });
          chest.sticker(
            t,
            [p(0.12, -0.12), p(0.105, 0.12), p(-0.105, 0.12), p(-0.12, -0.12)],
            0,
            chest.up(0.44),
            { out: 0.018 },
          );
          for (const s of both)
            strap(t, chest, [s * 0.1, chest.up(0.97)], [s * 0.088, chest.up(0.62)], 0.022, 0.016, 'front');
          for (const s of both) strapBack(t, chest, s);
        },
        CLOTH,
      );
      m.part(
        `${c}-`,
        (t) =>
          chest.sticker(
            t,
            [p(0.055, -0.04), p(0.055, 0.045), p(-0.055, 0.045), p(-0.055, -0.04)],
            0,
            chest.up(0.46),
            { out: 0.026 },
          ),
        CLOTH,
      );
      m.part(
        '#f2b632',
        (t) => {
          for (const s of both) ball(t, ...chest.face(s * 0.086, chest.up(0.64), 0.03), 0.018, 1, 7, 4);
        },
        SHINY,
      );
    });
  },
  track: (f) => {
    seat(f, f.c);
    legs(f, { c: f.c, to: 1, fat: 1.02 });
    const { x, y, r } = f.b.leg;
    for (const s of both)
      f.on(legOf(s), (m) => {
        m.part(
          '#f4f4f0',
          (t) => {
            for (const z of [-0.022, 0.022])
              pipe(t, [v(s * (x + r[0] - 0.006), y, z), v(s * (x + r[1] - 0.004), f.b.foot.h, z)], 0.013, 4);
          },
          CLOTH,
        );
        m.part(
          `${f.c}--`,
          (t) => pipe(t, [v(s * x, f.b.foot.h * 1.35, 0), v(s * x, f.b.foot.h * 0.8, 0)], r[1] * 1.08, 9),
          CLOTH,
        );
      });
  },
  leggings: (f) => {
    seat(f, f.c);
    const w = f.c === '#f4f4f0' ? '#353941' : '#f4f4f0';
    legs(f, { c: f.c, to: 1, fat: 0.9, bands: [f.c, w, f.c, w, f.c, w, f.c, w, f.c] });
  },
  patches: (f) => {
    seat(f, f.c);
    legs(f, { c: f.c, to: 1 });
    const { x, y, r } = f.b.leg;
    for (const [s, k, c] of [
      [1, 0.52, '#f2b632'],
      [-1, 0.36, '#d8433b'],
    ] as const)
      f.on(legOf(s), (m) =>
        m.part(
          c,
          (t) => {
            const mid = y * (1 - k);
            const rr = (r[0] + r[1]) / 2 + 0.006;
            const at = (a: number, dy: number): V3 => [s * x + Math.sin(a) * rr, mid + dy, -Math.cos(a) * rr];
            for (let i = 0; i < 4; i++) {
              const [a0, a1] = [-0.75 + i * 0.375, -0.75 + (i + 1) * 0.375];
              facing(
                t,
                [at(a0, -0.055), at(a1, -0.055), at(a1, 0.055), at(a0, 0.055)],
                [Math.sin(a0), 0, -1],
              );
            }
          },
          CLOTH,
        ),
      );
  },
};

/** Dungarees' straps go over and cross behind. */
function strapBack(t: Tris, chest: Trunk, s: Side): void {
  const n = 7;
  const at = (i: number, k: number, by = 0.016) =>
    chest.face(s * (0.1 - 0.16 * (i / n)) + k * 0.022, chest.up(0.97 - 0.74 * (i / n)), by, true);
  for (let i = 0; i < n; i++) {
    facing(t, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)], [0, 0, 1]);
    for (const k of both)
      facing(t, [at(i, k), at(i + 1, k), at(i + 1, k, -0.01), at(i, k, -0.01)], [k, 0, 0]);
  }
}

// ---------------------------------------------------------------- shoes

const lighter = (c: string) => (c === '#f4f4f0' ? '#cfd6db' : '#fbfaf4');

/** One shoe at a time: `x` is the middle of the foot, and its sole stands on 0. */
export const SHOE: Record<ShoesId, (m: RoomMaker, f: Fit, x: number, s: Side) => void> = {
  trainers: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      lighter(c),
      (t) => soft(t, x - w - 0.006, x + w + 0.006, 0, h * 0.34, -toe - 0.012, heel + 0.01, 0.02),
      CLOTH,
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w, x + w, h * 0.26, h * 0.78, -toe * 0.94, heel, 0.035);
        soft(t, x - w * 0.86, x + w * 0.86, h * 0.5, h * 1.1, -toe * 0.38, heel * 0.94, 0.04);
      },
      CLOTH,
    );
    m.part(lighter(c), (t) => {
      for (const z of [0.42, 0.62])
        soft(t, x - w * 0.6, x + w * 0.6, h * 0.8, h * 0.86, -toe * z - 0.012, -toe * z + 0.012, 0.008);
    });
  },
  boots: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      `${c}--`,
      (t) => {
        soft(t, x - w - 0.008, x + w + 0.008, 0, h * 0.26, -toe - 0.014, heel + 0.01, 0.015);
        pipe(t, [v(x, h * 2.12, 0), v(x, h * 2.4, 0)], b.leg.r[1] * 1.23, 9);
      },
      CLOTH,
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w, x + w, h * 0.2, h * 0.92, -toe, heel, 0.045);
        pipe(t, [v(x, h * 0.4, 0), v(x, h * 2.3, 0)], [b.leg.r[1] * 1.12, b.leg.r[1] * 1.16], 9);
      },
      CLOTH,
    );
  },
  wellies: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      `${c}--`,
      (t) => soft(t, x - w - 0.008, x + w + 0.008, 0, h * 0.24, -toe - 0.012, heel + 0.008, 0.012),
      SHINY,
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w, x + w, h * 0.18, h * 0.95, -toe, heel, 0.05);
        pipe(
          t,
          [v(x, h * 0.4, 0), v(x, h * 1.6, 0), v(x, h * 2.9, 0)],
          [b.leg.r[1] * 1.12, b.leg.r[1] * 1.14, b.leg.r[1] * 1.22],
          10,
        );
      },
      SHINY,
    );
    m.part(`${c}+`, (t) => pipe(t, [v(x, h * 2.72, 0), v(x, h * 2.96, 0)], b.leg.r[1] * 1.28, 10), SHINY);
  },
  sandals: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      '#f4f4f0',
      (t) => {
        // With socks, of course.
        soft(t, x - w * 0.84, x + w * 0.84, h * 0.18, h * 0.72, -toe * 0.86, heel * 0.86, 0.04);
        pipe(t, [v(x, h * 0.4, 0), v(x, h * 1.7, 0)], b.leg.r[1] * 0.9, 9);
      },
      CLOTH,
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w, x + w, 0, h * 0.24, -toe, heel, 0.016);
        soft(t, x - w * 0.92, x + w * 0.92, h * 0.2, h * 0.79, -toe * 0.72, -toe * 0.42, 0.02);
        soft(t, x - w * 0.92, x + w * 0.92, h * 0.2, h * 0.79, -toe * 0.12, toe * 0.12, 0.02);
      },
      CLOTH,
    );
  },
  clown: (m, { b, c }, x, s) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      '#fdfaf3',
      (t) => soft(t, x - w - 0.012, x + w + 0.012, 0, h * 0.24, -toe * 1.75, heel + 0.01, 0.015),
      CLOTH,
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w * 0.95, x + w * 0.95, h * 0.18, h * 0.95, -toe * 0.8, heel, 0.045);
        ball(t, x + s * 0.01, h * 0.55, -toe * 1.22, w * 1.32, 0.72, 12, 6);
      },
      SHINY,
    );
    m.part('#f2b632', (t) => ball(t, x, h * 1.28, -toe * 1.28, w * 0.42, 1, 8, 5), CLOTH);
  },
  skates: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      c,
      (t) => {
        soft(t, x - w * 0.94, x + w * 0.94, h * 0.62, h * 1.3, -toe * 0.92, heel, 0.04);
        pipe(t, [v(x, h * 0.9, 0), v(x, h * 2.3, 0)], [b.leg.r[1] * 1.14, b.leg.r[1] * 1.2], 9);
      },
      CLOTH,
    );
    m.part(
      '#aab4be',
      (t) => soft(t, x - w * 0.8, x + w * 0.8, h * 0.44, h * 0.66, -toe * 0.94, heel, 0.012),
      SHINY,
    );
    m.part(
      '#df3f7f',
      (t) => {
        for (const z of [-toe * 0.62, heel * 0.5])
          for (const s of both)
            pipe(t, [v(x + s * w * 0.36, h * 0.3, z), v(x + s * w * 1.04, h * 0.3, z)], h * 0.31, 9);
      },
      SHINY,
    );
  },
  flippers: (m, { b, c, skin }, x, s) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      skin,
      (t) => soft(t, x - w * 0.8, x + w * 0.8, h * 0.2, h * 0.75, -toe * 0.5, heel * 0.86, 0.035),
      { gloss: 0.3 },
    );
    m.part(
      c,
      (t) => {
        soft(t, x - w * 0.95, x + w * 0.95, 0, h * 0.24, -toe * 0.6, heel, 0.014);
        soft(t, x - w * 0.95, x + w * 0.95, h * 0.18, h * 0.88, -toe * 0.62, -toe * 0.06, 0.03);
        const o = s * w * 0.35;
        const [y0, y1] = [0.004, h * 0.22];
        const fan: P2[] = [
          [x - w * 0.95, -toe * 0.4],
          [x + w * 0.95, -toe * 0.4],
          [x + w * 1.55 + o, -toe * 1.95],
          [x + w * 0.5 + o, -toe * 2.12],
          [x - w * 0.5 + o, -toe * 2.12],
          [x - w * 1.55 + o, -toe * 1.95],
        ];
        const at = ([a, z]: P2, y: number): V3 => [a, y, z];
        facing(
          t,
          fan.map((q) => at(q, y1)),
          [0, 1, 0],
        );
        facing(
          t,
          fan.map((q) => at(q, y0)),
          [0, -1, 0],
        );
        fan.forEach((q, i) => {
          const n = fan[(i + 1) % fan.length]!;
          facing(
            t,
            [at(q, y0), at(n, y0), at(n, y1), at(q, y1)],
            [(q[0] + n[0]) / 2 - x, 0, (q[1] + n[1]) / 2 + toe],
          );
        });
      },
      SHINY,
    );
    m.part(
      `${c}-`,
      (t) => {
        for (const k of [-1, 0, 1])
          pipe(
            t,
            [
              v(x + k * w * 0.55, h * 0.24, -toe * 0.62),
              v(x + k * w * 0.95 + s * w * 0.35, h * 0.23, -toe * 1.9),
            ],
            0.011,
            4,
          );
      },
      SHINY,
    );
  },
  bunnies: (m, { b, c }, x) => {
    const { w, h, toe, heel } = b.foot;
    m.part(
      c,
      (t) => {
        soft(t, x - w, x + w, 0, h * 0.8, -toe * 0.5, heel, 0.045);
        ball(t, x, h * 0.62, -toe * 0.66, w * 1.18, 0.82, 11, 6);
        for (const s of both)
          pipe(
            t,
            bend(
              [x + s * w * 0.42, h * 1.2, -toe * 0.5],
              [x + s * w * 0.62, h * 1.95, -toe * 0.42],
              [x + s * w * 0.95, h * 2.2, -toe * 0.1],
              3,
            ),
            [0.022, 0.03, 0.026, 0.01],
            6,
          );
      },
      CLOTH,
    );
    m.part(
      '#353941',
      (t) => both.forEach((s) => ball(t, x + s * w * 0.42, h * 0.86, -toe * 1.05, 0.013, 1, 6, 3)),
      SHINY,
    );
    m.part('#df3f7f', (t) => ball(t, x, h * 0.66, -toe * 1.18, 0.016, 0.8, 6, 3), SHINY);
  },
};

// ---------------------------------------------------------------- on the back

/** How something on the back moves by itself. */
export type Moves = 'wings' | 'flutter' | 'cape' | 'sway' | 'float' | 'jet';

export interface Behind {
  /** Behind the chest: its height in the middle, how far back its surface is, and how tall the chest is. */
  y: number;
  z: number;
  tall: number;
}

const straps = (f: Fit, c: string, x = 0.105) => {
  const { chest } = f;
  f.on('body', (m) =>
    m.part(
      c,
      (t) => {
        for (const s of both) {
          const [w] = chest.size(chest.up(0.9));
          const at = Math.min(x, w * 0.72);
          pipe(
            t,
            [
              chest.face(s * at, chest.up(0.8), 0.03, true),
              v(s * at, chest.up(0.99), 0),
              chest.face(s * at, chest.up(0.82), 0.012),
              chest.face(s * at * 1.16, chest.up(0.4), 0.012),
              chest.at(chest.up(0.24), s * 2.25, 0.012),
            ],
            0.021,
            5,
          );
        }
      },
      CLOTH,
    ),
  );
};

const bag = (f: Fit, { y, z, tall }: Behind) => {
  straps(f, `${f.c}-`);
  const [lo, hi] = [y - tall * 0.42, y + tall * 0.4];
  f.on('body', (m) => {
    m.part(f.c, (t) => soft(t, -0.17, 0.17, lo, hi, z - 0.02, z + 0.21, 0.07), CLOTH);
    m.part(
      `${f.c}-`,
      (t) => {
        soft(t, -0.125, 0.125, lo + 0.03, lo + tall * 0.36, z + 0.17, z + 0.265, 0.035);
        soft(t, -0.176, 0.176, hi - 0.12, hi + 0.008, z + 0.02, z + 0.222, 0.05);
        pipe(t, bend([-0.045, hi, z + 0.05], [0, hi + 0.07, z + 0.05], [0.045, hi, z + 0.05], 4), 0.012, 5);
      },
      CLOTH,
    );
    m.part('#f4f4f0', (t) => soft(t, -0.03, 0.03, hi - 0.15, hi - 0.1, z + 0.2, z + 0.236, 0.01), SHINY);
  });
};

/** A wing's outline, its root at 0, out along +x. */
const upper: P2[] = [
  p(0, 0.02),
  p(0.1, 0.2),
  p(0.28, 0.38),
  p(0.46, 0.42),
  p(0.56, 0.32),
  p(0.55, 0.16),
  p(0.42, 0.03),
  p(0.2, -0.04),
];
const lower: P2[] = [
  p(0, 0.0),
  p(0.2, -0.03),
  p(0.38, -0.07),
  p(0.44, -0.2),
  p(0.38, -0.34),
  p(0.26, -0.36),
  p(0.12, -0.24),
  p(0.03, -0.1),
];
const shrunk = (line: readonly P2[], k: number): P2[] => {
  const x = line.reduce((n, q) => n + q[0], 0) / line.length;
  const y = line.reduce((n, q) => n + q[1], 0) / line.length;
  return line.map((q) => p(x + (q[0] - x) * k, y + (q[1] - y) * k));
};
const flipped = (line: readonly P2[], s: Side): P2[] => line.map(([x, y]) => p(x * s, y));

export const BACK: Record<BackId, (f: Fit, at: Behind) => Partial<Record<'wings' | 'tail', Moves>>> = {
  none: () => ({}),
  pack: (f, at) => (bag(f, at), {}),
  teddy: (f, at) => {
    bag(f, at);
    const [y, z] = [at.y + at.tall * 0.4 + 0.055, at.z + 0.11];
    f.on('body', (m) => {
      m.part(
        '#a8713f',
        (t) => {
          ball(t, 0, y + 0.02, z, 0.105, 0.95, 12, 7);
          for (const s of both) {
            ball(t, s * 0.082, y + 0.1, z, 0.042, 1, 8, 5);
            ball(t, s * 0.105, y - 0.055, z + 0.085, 0.04, 1.1, 8, 5);
          }
        },
        CLOTH,
      );
      m.part('#e3bd8a', (t) => ball(t, 0, y - 0.005, z + 0.085, 0.052, 0.8, 9, 5), CLOTH);
      m.part(
        '#2b2622',
        (t) => {
          for (const s of both) ball(t, s * 0.04, y + 0.045, z + 0.093, 0.014, 1, 6, 4);
          ball(t, 0, y + 0.012, z + 0.134, 0.017, 0.8, 6, 4);
        },
        SHINY,
      );
    });
    return {};
  },
  wings: (f, { y, z }) => {
    for (const s of both)
      f.on(s > 0 ? 'wingL' : 'wingR', (m) =>
        m.at({ at: [s * 0.03, y + 0.05, z + 0.03] }, () => {
          const edge = f.c === '#353941' ? '#6cc3ea' : '#353941';
          m.part(
            edge,
            (t) => {
              board(t, flipped(upper, s), -0.008, 0.016, 0.004);
              board(t, flipped(lower, s), -0.008, 0.016, 0.004);
            },
            CLOTH,
          );
          m.part(
            f.c,
            (t) => {
              board(t, flipped(shrunk(upper, 0.8), s), -0.014, 0.028, 0.004);
              board(t, flipped(shrunk(lower, 0.76), s), -0.014, 0.028, 0.004);
            },
            SHINY,
          );
          m.part(
            '#fff4d6',
            (t) => {
              for (const [x, h, r] of [
                [0.42, 0.29, 0.055],
                [0.29, 0.2, 0.035],
                [0.31, -0.2, 0.048],
              ] as const)
                board(t, ring8(s * x, h, r), -0.018, 0.036, 0.003);
            },
            SHINY,
          );
        }),
      );
    f.on('body', (m) =>
      m.part('#353941', (t) => soft(t, -0.035, 0.035, y - 0.1, y + 0.16, z - 0.02, z + 0.05, 0.02), CLOTH),
    );
    return { wings: 'wings' };
  },
  feathers: (f, { y, z }) => {
    for (const s of both)
      f.on(s > 0 ? 'wingL' : 'wingR', (m) =>
        m.at({ at: [s * 0.03, y + 0.08, z + 0.03] }, () => {
          // Three rows of feathers, the longest behind.
          for (const [row, dye, long] of [
            [0, f.c, 0.62],
            [1, `${f.c}-`, 0.47],
            [2, f.c, 0.31],
          ] as const)
            m.part(
              dye,
              (t) => {
                const n = 6 - row;
                for (let i = 0; i < n; i++) {
                  const a = 1.12 - (i / (n - 1)) * 1.95;
                  const l = long * (1 - i * 0.075);
                  const [c, d] = [Math.cos(a), Math.sin(a)];
                  const w = 0.062 - row * 0.008;
                  const line: P2[] = [
                    p(0.02, -w * 0.6),
                    p(l * 0.7, -w),
                    p(l * 0.94, -w * 0.55),
                    p(l, 0),
                    p(l * 0.94, w * 0.55),
                    p(l * 0.7, w),
                    p(0.02, w * 0.6),
                  ];
                  board(
                    t,
                    line.map(([x, q]) => p((x * c - q * d) * s, x * d + q * c)),
                    -0.03 + row * -0.0 + 0.017 * row - 0.02 * (i % 2) * 0.3,
                    0.018,
                    0.004,
                  );
                }
              },
              CLOTH,
            );
        }),
      );
    f.on('body', (m) =>
      m.part(`${f.c}-`, (t) => soft(t, -0.045, 0.045, y - 0.06, y + 0.18, z - 0.02, z + 0.05, 0.02), CLOTH),
    );
    return { wings: 'wings' };
  },
  cape: (f, { z }) => {
    const { chest, b } = f;
    const top = chest.high - 0.02;
    const low = b.leg.y * 0.42;
    f.on('tail', (m) => {
      const [cols, rows] = [10, 6];
      const at = (i: number, k: number, by = 0): V3 => {
        const [x, h] = [(i / cols) * 2 - 1, k / rows];
        const w = chest.size(chest.up(0.8))[0] * (0.9 + 0.62 * h);
        const fold = Math.sin(i * 1.9) * 0.022 * h;
        // Round the shoulders at the top, out behind at the foot.
        const deep = z + 0.03 + h * 0.11 - x * x * (0.13 - 0.06 * h);
        return [x * w, top + (low - top) * h - (1 - x * x) * 0.03 * h, deep + fold + by];
      };
      for (const [dye, by, way] of [
        [f.c, 0.012, 1],
        [`${f.c}--`, -0.004, -1],
      ] as const)
        m.part(
          dye,
          (t) => {
            for (let k = 0; k < rows; k++)
              for (let i = 0; i < cols; i++)
                facing(
                  t,
                  [at(i, k, by), at(i + 1, k, by), at(i + 1, k + 1, by), at(i, k + 1, by)],
                  [0, 0, way],
                );
          },
          CLOTH,
        );
      m.part(
        f.c,
        (t) => {
          for (let k = 0; k < rows; k++)
            for (const [i, way] of [
              [0, -1],
              [cols, 1],
            ] as const)
              facing(
                t,
                [at(i, k, 0.012), at(i, k + 1, 0.012), at(i, k + 1, -0.004), at(i, k, -0.004)],
                [way, 0, 0],
              );
          for (let i = 0; i < cols; i++)
            facing(
              t,
              [at(i, rows, 0.012), at(i + 1, rows, 0.012), at(i + 1, rows, -0.004), at(i, rows, -0.004)],
              [0, -1, 0],
            );
        },
        CLOTH,
      );
    });
    f.on('body', (m) => {
      m.part(
        `${f.c}-`,
        (t) => {
          const [w, d] = chest.size(chest.up(0.88));
          const way = Array.from({ length: 13 }, (_, i) => {
            const a = -2.95 + (i / 12) * 5.9;
            return v(Math.sin(a) * w * 0.86, top + 0.018, Math.cos(a) * d * 0.98);
          });
          pipe(t, way, 0.036, 6);
        },
        CLOTH,
      );
      m.part('#f2b632', (t) => ball(t, ...chest.face(0, top - 0.005, 0.03), 0.032, 1, 9, 5), SHINY);
    });
    return { tail: 'cape' };
  },
  guitar: (f, { y, z }) => {
    f.on('body', (m) => {
      m.at({ at: [0.02, y - 0.05, z + 0.09], tip: 38 }, () => {
        const half: P2[] = [
          p(0, -0.3),
          p(0.1, -0.285),
          p(0.17, -0.2),
          p(0.165, -0.1),
          p(0.105, -0.02),
          p(0.125, 0.07),
          p(0.085, 0.14),
          p(0, 0.155),
        ];
        const line = [
          ...half,
          ...half
            .slice(1, -1)
            .map(([a, b]) => p(-a, b))
            .reverse(),
        ];
        m.part(f.c, (t) => board(t, line, -0.05, 0.1, 0.012), SHINY);
        m.part(
          `${f.c}--`,
          (t) => {
            board(t, ring8(0, 0.0, 0.05, 12), 0.046, 0.008);
            soft(t, -0.055, 0.055, -0.2, -0.175, 0.045, 0.062, 0.006);
            soft(t, -0.024, 0.024, 0.1, 0.55, 0.012, 0.062, 0.01);
          },
          CLOTH,
        );
        m.part(
          '#353941',
          (t) => {
            soft(t, -0.04, 0.04, 0.53, 0.68, 0.01, 0.05, 0.012);
          },
          CLOTH,
        );
        m.part(
          '#f7ecd0',
          (t) => {
            for (const x of [-0.014, 0, 0.014])
              soft(t, x - 0.0025, x + 0.0025, -0.19, 0.55, 0.062, 0.067, 0.001);
            for (const s of both)
              for (const h of [0.57, 0.62, 0.66]) ball(t, s * 0.05, h, 0.03, 0.012, 1, 5, 3);
          },
          SHINY,
        );
      });
    });
    const { chest } = f;
    const w = chest.size(chest.up(0.5))[0];
    f.on('body', (m) =>
      m.part(
        '#7a3f2a',
        (t) => strap(t, chest, [-w * 0.6, chest.up(0.96)], [w * 0.86, chest.up(0.12)], 0.02, 0.014, 'front'),
        CLOTH,
      ),
    );
    return {};
  },
  dragon: (f, { y, z, tall }) => {
    const [hx, hy] = [-f.b.arm.x * 0.98, f.b.arm.y + 0.21];
    f.on('body', (m) => {
      m.part(
        f.c,
        (t) => {
          // Hanging on behind, its chin over a shoulder, its tail round the other side.
          ball(t, -0.03, y + 0.02, z + 0.1, 0.15, 1.12, 12, 7);
          pipe(
            t,
            [
              v(-0.06, y + 0.1, z + 0.12),
              v(-0.14, y + tall * 0.42, z + 0.09),
              v(hx, hy - 0.04, z - 0.02),
              v(hx, hy, z - 0.1),
            ],
            [0.11, 0.085, 0.08, 0.085],
            9,
          );
          ball(t, hx, hy + 0.012, z - 0.13, 0.1, 0.92, 12, 7);
          ball(t, hx, hy - 0.016, z - 0.225, 0.066, 0.8, 10, 6);
          for (const s of both) {
            pipe(
              t,
              [
                v(s * 0.1 - 0.03, y - 0.06, z + 0.12),
                v(s * 0.19, y - 0.1, z + 0.02),
                v(s * 0.17, y - 0.07, z - 0.07),
              ],
              [0.05, 0.04, 0.045],
              7,
            );
            pipe(
              t,
              [v(s * 0.1 - 0.05, y + 0.1, z + 0.06), v(s * 0.2 - 0.02, y + 0.12, z - 0.02)],
              [0.036, 0.034],
              6,
            );
          }
        },
        CLOTH,
      );
      m.part(
        '#f7e3a0',
        (t) => {
          for (const s of both)
            pipe(
              t,
              [v(hx + s * 0.045, hy + 0.08, z - 0.1), v(hx + s * 0.07, hy + 0.165, z - 0.05)],
              [0.02, 0.004],
              5,
            );
        },
        CLOTH,
      );
      m.part(
        `${f.c}--`,
        (t) => {
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              [
                v(-0.05 - i * 0.035, y + 0.16 + i * 0.075, z + 0.2 - i * 0.045),
                v(-0.055 - i * 0.035, y + 0.2 + i * 0.08, z + 0.275 - i * 0.04),
              ],
              [0.03, 0.004],
              4,
            );
        },
        CLOTH,
      );
      m.part(
        '#fdfaf3',
        (t) => both.forEach((s) => ball(t, hx + s * 0.052, hy + 0.05, z - 0.19, 0.027, 1.15, 7, 4)),
        SHINY,
      );
      m.part(
        '#2b2622',
        (t) => {
          for (const s of both) {
            ball(t, hx + s * 0.056, hy + 0.05, z - 0.211, 0.014, 1.3, 6, 4);
            ball(t, hx + s * 0.022, hy + 0.004, z - 0.283, 0.008, 1, 5, 3);
          }
        },
        SHINY,
      );
    });
    f.on('tail', (m) => {
      m.part(
        f.c,
        (t) =>
          pipe(
            t,
            bend([0, y - 0.1, z + 0.12], [0.02, y - 0.45, z + 0.14], [0.2, y - 0.46, z + 0.3], 5),
            [0.085, 0.07, 0.056, 0.042, 0.03, 0.018],
            7,
          ),
        CLOTH,
      );
      m.part('#f0742a', (t) => ball(t, 0.215, y - 0.455, z + 0.32, 0.042, 1, 6, 3), CLOTH);
    });
    for (const s of both)
      f.on(s > 0 ? 'wingL' : 'wingR', (m) =>
        m.at({ at: [s * 0.05 - 0.03, y + 0.1, z + 0.2] }, () =>
          m.part(
            '#f0742a',
            (t) => {
              const line = [
                p(0, 0),
                p(0.06, 0.17),
                p(0.24, 0.27),
                p(0.34, 0.2),
                p(0.26, 0.12),
                p(0.28, 0.03),
                p(0.17, 0.05),
                p(0.13, -0.04),
              ];
              board(t, flipped(line, s), -0.008, 0.016, 0.004);
            },
            CLOTH,
          ),
        ),
      );
    return { wings: 'flutter', tail: 'sway' };
  },
  jets: (f, { y, z, tall }) => {
    straps(f, '#353941');
    const [lo, hi] = [y - tall * 0.34, y + tall * 0.34];
    f.on('body', (m) => {
      m.part(
        f.c,
        (t) => {
          for (const s of both)
            lathe(
              t,
              [p(0, lo + 0.02), p(0.085, lo + 0.02), p(0.1, lo + 0.08), p(0.1, hi - 0.02), p(0.09, hi)],
              14,
              s * 0.105,
              z + 0.1,
            );
          soft(t, -0.1, 0.1, lo + 0.08, hi - 0.07, z - 0.02, z + 0.12, 0.03);
        },
        SHINY,
      );
      m.part(
        '#d8433b',
        (t) => {
          for (const s of both) {
            lathe(t, [p(0.093, hi - 0.004), p(0.07, hi + 0.06), p(0, hi + 0.125)], 14, s * 0.105, z + 0.1);
            lathe(
              t,
              [p(0.1, y), p(0.105, y + 0.005), p(0.105, y + 0.05), p(0.1, y + 0.055)],
              14,
              s * 0.105,
              z + 0.1,
            );
          }
        },
        SHINY,
      );
      m.part(
        '#3f444b',
        (t) => {
          for (const s of both)
            lathe(t, [p(0.095, lo - 0.05), p(0.05, lo + 0.03), p(0.0, lo + 0.02)], 12, s * 0.105, z + 0.1);
          for (const s of both) facing(t, ringFlat(s * 0.105, lo - 0.046, z + 0.1, 0.09), [0, -1, 0]);
        },
        SHINY,
      );
    });
    f.on('tail', (m) => {
      m.part(
        '#ff9a2e',
        (t) =>
          both.forEach((s) =>
            lathe(
              t,
              [p(0, lo - 0.3), p(0.045, lo - 0.17), p(0.07, lo - 0.08), p(0.05, lo - 0.045), p(0, lo - 0.04)],
              10,
              s * 0.105,
              z + 0.1,
            ),
          ),
        { glow: 0.7 },
      );
      m.part(
        '#fff0a8',
        (t) =>
          both.forEach((s) =>
            lathe(
              t,
              [p(0, lo - 0.19), p(0.045, lo - 0.1), p(0.074, lo - 0.05), p(0, lo - 0.038)],
              10,
              s * 0.105,
              z + 0.1,
            ),
          ),
        { glow: 0.9 },
      );
    });
    return { tail: 'jet' };
  },
  shell: (f, { y, z }) => {
    straps(f, '#d9b98a');
    f.on('body', (m) => {
      const [w, h, deep] = [0.25, 0.3, 0.2];
      const at = (u: number, a: number, out = 1): V3 => [
        Math.sin(a) * Math.cos(u) * w * out,
        y + Math.cos(a) * Math.cos(u) * h * out,
        z + Math.sin(u) * deep * out,
      ];
      m.part(
        f.c,
        (t) => {
          const [n, rows] = [16, 5];
          for (let k = 0; k < rows; k++)
            for (let i = 0; i < n; i++) {
              const [u0, u1] = [(k / rows) * 1.571, ((k + 1) / rows) * 1.571];
              const [a0, a1] = [(i / n) * TAU, ((i + 1) / n) * TAU];
              const am = (a0 + a1) / 2;
              const um = (u0 + u1) / 2;
              facing(
                t,
                [at(u0, a0), at(u0, a1), at(u1, a1), at(u1, a0)].slice(
                  k === rows - 1 ? 0 : 0,
                  k === rows - 1 ? 3 : 4,
                ),
                [Math.sin(am) * Math.cos(um), Math.cos(am) * Math.cos(um), Math.sin(um)],
              );
            }
        },
        SHINY,
      );
      m.part(
        `${f.c}--`,
        (t) => {
          const plate = (u: number, a: number, r: number) => {
            const n = 6;
            const o = at(u, a, 1.02);
            const way: V3 = [Math.sin(a) * Math.cos(u), Math.cos(a) * Math.cos(u), Math.sin(u)];
            const ring = Array.from({ length: n }, (_, i): V3 => {
              const q = (i / n) * TAU;
              const [du, da] = [Math.sin(q) * r, (Math.cos(q) * r) / Math.max(0.35, Math.cos(u))];
              return u > 1.4
                ? [Math.sin(q) * r * w, y + Math.cos(q) * r * h, z + deep * 1.0]
                : at(u + du, a + da, 1.012);
            });
            for (let i = 0; i < n; i++) facing(t, [o, ring[i]!, ring[(i + 1) % n]!], way);
          };
          plate(1.571, 0, 0.36);
          for (let i = 0; i < 6; i++) plate(0.78, (i / 6) * TAU + 0.52, 0.27);
        },
        SHINY,
      );
      m.part(
        '#ecd3a0',
        (t) => {
          const way = Array.from({ length: 21 }, (_, i) => at(0.02, (i / 20) * TAU, 1.02));
          pipe(t, way, 0.034, 6);
          facing(
            t,
            Array.from({ length: 16 }, (_, i) => at(0, (i / 16) * TAU)),
            [0, 0, -1],
          );
        },
        CLOTH,
      );
    });
    return {};
  },
  balloon: (f, { y, z }) => {
    const h = f.b.head.y + 0.95;
    f.on('body', (m) =>
      m.part('#7d5638', (t) => soft(t, -0.03, 0.03, y + 0.06, y + 0.12, z - 0.01, z + 0.035, 0.01), CLOTH),
    );
    f.on('tail', (m) => {
      m.part('#f4f4f0', (t) =>
        pipe(
          t,
          bend([0, y + 0.09, z + 0.03], [0.04, y + 0.5, z + 0.24], [0, h - 0.27, z + 0.14], 5),
          0.007,
          4,
        ),
      );
      m.part(
        f.c,
        (t) => {
          ball(t, 0, h, z + 0.14, 0.235, 1.12, 16, 10);
          lathe(t, [p(0.04, h - 0.3), p(0.012, h - 0.255), p(0.05, h - 0.235)], 8, 0, z + 0.14);
        },
        { gloss: 1 },
      );
      m.part('#ffffff', (t) => ball(t, -0.095, h + 0.115, z + 0.29, 0.036, 1.5, 7, 4), { gloss: 1 });
    });
    return { tail: 'float' };
  },
  board: (f, { y, z }) => {
    f.on('body', (m) =>
      m.at({ at: [0, y, z + 0.05], tip: 24 }, () => {
        const line = Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * TAU;
          return p(Math.cos(a) * 0.115, Math.sign(Math.sin(a)) * (0.24 + Math.abs(Math.sin(a)) * 0.115));
        });
        m.part(f.c, (t) => board(t, line, -0.014, 0.028, 0.008), SHINY);
        m.part(
          '#fff4d6',
          (t) =>
            board(
              t,
              boltLine(0.13).map(([a, b]) => p(a, b)),
              0.012,
              0.006,
            ),
          SHINY,
        );
        m.part(
          '#aab4be',
          (t) => {
            for (const s of both)
              soft(t, -0.08, 0.08, s * 0.235 - 0.018, s * 0.235 + 0.018, 0.012, 0.045, 0.008);
          },
          SHINY,
        );
        m.part(
          '#f2b632',
          (t) => {
            for (const s of both)
              for (const q of both)
                pipe(t, [v(q * 0.062, s * 0.235, 0.05), v(q * 0.112, s * 0.235, 0.05)], 0.034, 9);
          },
          SHINY,
        );
      }),
    );
    const { chest } = f;
    const w = chest.size(chest.up(0.5))[0];
    f.on('body', (m) =>
      m.part(
        '#353941',
        (t) => strap(t, chest, [w * 0.6, chest.up(0.96)], [-w * 0.86, chest.up(0.12)], 0.018, 0.014, 'front'),
        CLOTH,
      ),
    );
    return {};
  },
};

const ring8 = (x: number, y: number, r: number, n = 9): P2[] =>
  Array.from({ length: n }, (_, i) => p(x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r));
const ringFlat = (x: number, y: number, z: number, r: number, n = 12): V3[] =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y, z + Math.sin((i / n) * TAU) * r]);
export { dome };
