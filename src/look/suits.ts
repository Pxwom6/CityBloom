import {
  ball,
  bend,
  board,
  facing,
  lathe,
  p,
  pipe,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../models/kit/rounded';
import { CLOTH, SHINY, starLine, Trunk, type Body, type Ring } from './body';
import { arms, both, coatOf, legs, SHOE, type Fit } from './clothes';
import { crop, hood, HAT } from './heads';
import type { SuitId } from './wardrobe';

/**
 * Whole costumes: everything from the neck down and what goes round the head, so that whoever is in it is still seen,
 * looking out. A hat goes on top of one all the same.
 */

const TAU = Math.PI * 2;

export interface Costume {
  /** How far over the head a hat goes (heads), and how much bigger it must be. */
  crown: readonly [lift: number, k: number];
  /** How much farther back than a shirt's its own back is (m). */
  deep: number;
  /** Their own hair is seen; otherwise a little of it at the brow. */
  hair?: boolean;
  /** It has a hat of its own, which gives way to theirs. */
  hat?: boolean;
  tail?: 'sway';
  wings?: 'flutter';
}

type Make = (f: Fit, hatted: boolean, hair: string | null) => Costume;

const brow = (f: Fit, hair: string | null) =>
  hair && f.on('head', (m) => m.part(hair, (t) => crop(t, 1.04, -0.1, 0.56, 4), CLOTH));

const feet = (f: Fit, make: (m: Parameters<(typeof SHOE)['boots']>[0], x: number, s: 1 | -1) => void) => {
  for (const s of both) f.on(s > 0 ? 'legL' : 'legR', (m) => make(m, s * f.b.leg.x, s));
};

/** The same body with thicker legs, for boots that go over a suit's. */
const big = (b: Body, k: number): Body => ({ ...b, leg: { ...b.leg, r: [b.leg.r[0] * k, b.leg.r[1] * k] } });

/** A chest let out all round, and down over the hips. */
const roomy = (f: Fit, by: number, long: number, belly = 0): Trunk => {
  const rings: Ring[] = coatOf(f, long, 0, 1.02).rings.map(([y, w, d], i, all) => {
    const k = Math.sin((i / (all.length - 1)) * Math.PI);
    return [y, w + by + k * belly, d + by + k * belly * 1.4];
  });
  return new Trunk(rings, 2.2, 0);
};

/** A lighter front, from the hips to the chest. */
const bib = (t: Tris, trunk: Trunk, wide: number, from: number, to: number, out = 0.012) => {
  const n = 16;
  const [lo, hi] = [trunk.up(from), trunk.up(to)];
  const at = (i: number, k: number, by = out): V3 => {
    const a = (i / n) * TAU;
    const y = (lo + hi) / 2 + (Math.sin(a) * k * (hi - lo)) / 2;
    return trunk.face(Math.cos(a) * k * wide, y, by);
  };
  for (const [k0, k1] of [
    [0, 0.35],
    [0.35, 0.7],
    [0.7, 1],
  ] as const)
    for (let i = 0; i < n; i++)
      facing(
        t,
        k0 ? [at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)] : [at(0, 0), at(i, k1), at(i + 1, k1)],
        [0, 0, -1],
      );
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    facing(
      t,
      [at(i, 1), at(i + 1, 1), at(i + 1, 1.03, -0.01), at(i, 1.03, -0.01)],
      [Math.cos(a), Math.sin(a), 0],
    );
  }
};

export const SUIT: Record<Exclude<SuitId, 'none'>, Make> = {
  astro: (f, _, hair) => {
    const { b, c } = f;
    brow(f, hair);
    const trunk = roomy(f, 0.03, 0.1, 0.012);
    const [red, blue, grey] = ['#e8573c', '#2f7fd0', '#aab4be'];
    f.on('body', (m) => {
      m.part(c, (t) => trunk.shell(t, trunk.low, trunk.high), CLOTH);
      m.part(
        grey,
        (t) => {
          trunk.shell(t, trunk.up(0.27), trunk.up(0.34), { out: 0.008 });
          trunk.sticker(
            t,
            [p(0.1, -0.062), p(0.1, 0.062), p(-0.1, 0.062), p(-0.1, -0.062)],
            0,
            trunk.up(0.6),
            { out: 0.03 },
          );
          lathe(
            t,
            [
              p(b.head.r * 0.78, b.head.y - b.head.r * 1.12),
              p(b.head.r * 1.0, b.head.y - b.head.r * 1.0),
              p(b.head.r * 0.98, b.head.y - b.head.r * 0.8),
            ],
            18,
          );
        },
        SHINY,
      );
      for (const [x, dye] of [
        [-0.055, red],
        [0, '#f2b632'],
        [0.055, '#3fae5a'],
      ] as const)
        m.part(dye, (t) => ball(t, ...trunk.face(x, trunk.up(0.625), 0.036), 0.019, 1, 7, 4), SHINY);
      m.part(blue, (t) => trunk.sticker(t, starLine(0.05), -0.1, trunk.up(0.83), { out: 0.007 }), CLOTH);
      // What keeps the air fresh.
      const z = trunk.size(trunk.up(0.6))[1];
      const [lo, hi] = [trunk.up(0.36), trunk.up(0.92)];
      m.part(`${c}-`, (t) => soft(t, -0.17, 0.17, lo, hi, z - 0.03, z + 0.16, 0.04), CLOTH);
      m.part(red, (t) => soft(t, -0.12, 0.12, lo + 0.05, lo + 0.13, z + 0.14, z + 0.18, 0.015), CLOTH);
      m.part(
        grey,
        (t) => {
          for (const s of both)
            pipe(
              t,
              bend(
                [s * 0.1, hi - 0.03, z + 0.05],
                [s * 0.2, hi + 0.06, z - 0.02],
                [s * 0.13, trunk.up(0.98), z * 0.3],
                4,
              ),
              0.02,
              6,
            );
        },
        CLOTH,
      );
    });
    arms(f, { c, to: 0.84, fat: 1.2, cuff: grey, bands: [[0.36, 0.44, red]], hand: `${c}-` });
    legs(f, { c, to: 1, fat: 1.14, bands: [c, c, c, blue, c, c] });
    feet({ ...f, c: grey }, (m, x, s) => SHOE.boots(m, { ...f, b: big(b, 1.16), c: `${c}-` }, x, s));
    f.on('head', (m) => {
      m.part(
        c,
        (t) => hood(t, 1.36, 0.86, { y: 0.06, z: 0.06, high: 0.94, lip: 0.15, n: 20, rows: 8 }),
        SHINY,
      );
      m.part(
        '#f2b632',
        (t) => {
          // Its visor, pushed up over the brow.
          const n = 9;
          const at = (i: number, k: number, r: number): V3 => {
            const a = -0.98 + (i / n) * 1.96;
            const u = 0.62 + k * 0.52;
            return [
              Math.sin(a) * Math.cos(u) * r,
              0.06 + Math.sin(u) * r,
              0.06 - Math.cos(a) * Math.cos(u) * r,
            ];
          };
          for (let k = 0; k < 3; k++)
            for (let i = 0; i < n; i++) {
              const q = [
                at(i, k / 3, 1.45),
                at(i + 1, k / 3, 1.45),
                at(i + 1, (k + 1) / 3, 1.45),
                at(i, (k + 1) / 3, 1.45),
              ];
              facing(t, q, [q[0]![0], q[0]![1], q[0]![2]]);
            }
          for (let i = 0; i < n; i++)
            for (const k of [0, 1])
              facing(
                t,
                [at(i, k, 1.45), at(i + 1, k, 1.45), at(i + 1, k, 1.33), at(i, k, 1.33)],
                [0, k ? 1 : -1, k ? 0.6 : -0.6],
              );
        },
        { gloss: 1 },
      );
      m.part(
        red,
        (t) => both.forEach((s) => pipe(t, [v(s * 1.28, 0.06, 0.06), v(s * 1.46, 0.06, 0.06)], 0.26, 12)),
        SHINY,
      );
    });
    return { crown: [0.06, 1.34], deep: 0.19 };
  },

  dino: (f, _, hair) => {
    const { b, c } = f;
    brow(f, hair);
    const trunk = roomy(f, 0.026, 0.14, 0.03);
    const [cream, spike] = ['#f7eab4', '#f0843a'];
    f.on('body', (m) => {
      m.part(c, (t) => trunk.shell(t, trunk.low, trunk.high), CLOTH);
      m.part(cream, (t) => bib(t, trunk, 0.155, 0.02, 0.9), CLOTH);
      m.part(`${cream}-`, (t) => {
        for (const y of [0.24, 0.42, 0.6]) {
          const way = Array.from({ length: 7 }, (_, i) =>
            trunk.face(-0.13 + (i / 6) * 0.26, trunk.up(y) + Math.abs(i - 3) * 0.004, 0.014),
          );
          pipe(t, way, 0.006, 3);
        }
      });
      m.part(
        spike,
        (t) => {
          for (let i = 0; i < 4; i++) {
            const y = trunk.up(0.2 + i * 0.21);
            const z = trunk.size(y)[1];
            pipe(t, [v(0, y, z - 0.02), v(0, y + 0.035, z + 0.1)], [0.062, 0.008], 5);
          }
        },
        CLOTH,
      );
    });
    f.on('tail', (m) => {
      const y = trunk.up(0.1);
      const z = trunk.size(y)[1];
      const way = bend([0, y, z - 0.08], [0, y - 0.2, z + 0.28], [0, y - 0.1, z + 0.52], 6);
      m.part(c, (t) => pipe(t, way, [0.15, 0.14, 0.12, 0.095, 0.068, 0.042, 0.014], 10), CLOTH);
      m.part(
        spike,
        (t) => {
          for (const i of [1, 2, 3, 4, 5]) {
            const [, h, d] = way[i]!;
            const r = [0.14, 0.12, 0.095, 0.068, 0.042][i - 1]!;
            pipe(
              t,
              [v(0, h + r * 0.8, d), v(0, h + r + 0.06 - i * 0.005, d + 0.025)],
              [0.045 - i * 0.004, 0.006],
              5,
            );
          }
        },
        CLOTH,
      );
    });
    arms(f, { c, to: 0.88, fat: 1.12, hand: c });
    legs(f, { c, to: 1, fat: 1.12 });
    feet(f, (m, x) => {
      const { w, h, toe, heel } = b.foot;
      m.part(c, (t) => soft(t, x - w * 1.15, x + w * 1.15, 0, h, -toe, heel, 0.05), CLOTH);
      m.part(
        cream,
        (t) => {
          for (const k of [-1, 0, 1])
            pipe(
              t,
              [v(x + k * w * 0.66, h * 0.3, -toe * 0.9), v(x + k * w * 0.72, h * 0.16, -toe * 1.24)],
              [0.026, 0.008],
              6,
            );
        },
        SHINY,
      );
    });
    f.on('head', (m) => {
      m.part(
        c,
        (t) => {
          hood(t, 1.24, 0.88, { y: 0.05, z: 0.08, high: 0.96, lip: 0.14, n: 20, rows: 8 });
          // Its own snout over the brow.
          ball(t, 0, 1.02, -0.72, 0.56, 0.66, 14, 8);
        },
        CLOTH,
      );
      m.part(
        '#fdfaf3',
        (t) => {
          for (const s of both) ball(t, s * 0.46, 1.34, -0.42, 0.24, 1, 10, 6);
          for (const x of [-0.42, -0.2, 0.2, 0.42])
            pipe(
              t,
              [v(x, 0.8, -1.08 + Math.abs(x) * 0.35), v(x, 0.62, -1.1 + Math.abs(x) * 0.35)],
              [0.075, 0.01],
              5,
            );
        },
        SHINY,
      );
      m.part(
        '#2b2622',
        (t) => {
          for (const s of both) {
            ball(t, s * 0.48, 1.38, -0.62, 0.105, 1.15, 8, 5);
            ball(t, s * 0.17, 1.14, -1.23, 0.05, 1, 6, 3);
          }
        },
        SHINY,
      );
      m.part(
        spike,
        (t) => {
          for (const [y, z, r] of [
            [1.36, 0.16, 0.24],
            [1.1, 0.74, 0.27],
            [0.42, 1.18, 0.27],
          ] as const) {
            const l = Math.hypot(y, z);
            pipe(t, [v(0, y * 0.86, z * 0.86), v(0, y * (1 + 0.42 / l), z * (1 + 0.42 / l))], [r, 0.03], 6);
          }
        },
        CLOTH,
      );
    });
    return { crown: [0.42, 1.16], deep: 0.05, tail: 'sway' };
  },

  robber: (f, hatted) => {
    const { c } = f;
    const white = '#f4f4f0';
    const n = 7;
    f.on('body', (m) => {
      for (let i = 0; i < n; i++)
        m.part(i % 2 ? c : white, (t) => f.chest.shell(t, f.chest.up(i / n), f.chest.up((i + 1) / n)), CLOTH);
      m.part(c, (t) => f.hips.shell(t, f.hips.low, f.hips.high), CLOTH);
    });
    arms(f, {
      c: white,
      to: 0.84,
      bands: [
        [0.1, 0.22, c],
        [0.34, 0.46, c],
        [0.58, 0.7, c],
      ],
      cuff: c,
      hand: c,
    });
    legs(f, { c, to: 1 });
    feet(f, (m, x, s) => SHOE.trainers(m, { ...f, c }, x, s));
    f.on('head', (m) => {
      // The mask nobody has ever been fooled by.
      m.part(
        c,
        (t) => {
          const cols = 18;
          const at = (i: number, y: number, r = 1.03): V3 => {
            const a = -2.0 + (i / cols) * 4.0;
            const q = Math.sqrt(Math.max(0.05, r * r - y * y));
            return [Math.sin(a) * q, y, -Math.cos(a) * q];
          };
          for (let i = 0; i < cols; i++) {
            const wide = (j: number) => 0.17 + 0.045 * Math.cos(((j / cols) * 4 - 2) * 2.4);
            for (const s of both)
              facing(
                t,
                [at(i, 0.14), at(i + 1, 0.14), at(i + 1, 0.14 + s * wide(i + 1)), at(i, 0.14 + s * wide(i))],
                [at(i, 0)[0], 0, at(i, 0)[2]],
              );
          }
          for (const s of both) pipe(t, [v(s * 0.1, 0.12, 1.02), v(s * 0.36, -0.22, 1.16)], [0.1, 0.05], 5);
        },
        CLOTH,
      );
      m.part(
        '#ffffff',
        (t) => both.forEach((s) => ball(t, s * 0.36, 0.14, -0.93, 0.165, 1.12, 10, 6)),
        SHINY,
      );
      m.part('#2b2622', (t) => both.forEach((s) => ball(t, s * 0.35, 0.13, -1.05, 0.085, 1.2, 8, 5)), {
        gloss: 1,
      });
      if (!hatted) HAT.beanie({ m, c, trim: c });
    });
    const y = f.chest.up(0.5);
    const z = f.chest.size(y)[1];
    f.on('body', (m) => {
      // Something for the weekend, over a shoulder.
      m.part(
        '#c9a36b',
        (t) => {
          ball(t, 0.04, y - 0.05, z + 0.15, 0.175, 1.12, 13, 8);
          pipe(
            t,
            [v(0.05, y + 0.1, z + 0.12), v(0.09, y + 0.2, z + 0.07), v(0.12, y + 0.265, z + 0.05)],
            [0.085, 0.045, 0.085],
            9,
          );
        },
        CLOTH,
      );
      m.part(
        '#7d5638',
        (t) => {
          pipe(t, [v(0.083, y + 0.19, z + 0.075), v(0.095, y + 0.215, z + 0.068)], 0.053, 8);
          pipe(
            t,
            bend(
              [0.1, y + 0.2, z + 0.06],
              [0.16, f.chest.high + 0.05, z * 0.5],
              [0.13, f.chest.up(0.72), -f.chest.size(f.chest.up(0.72))[1] - 0.012],
              5,
            ),
            0.013,
            5,
          );
        },
        CLOTH,
      );
      m.part('#f2b632', (t) => ball(t, 0.04, y - 0.05, z + 0.29, 0.075, 1, 12, 5), SHINY);
    });
    return { crown: [0, 1], deep: 0.02, hair: true, hat: true };
  },

  penguin: (f, _, hair) => {
    const { b, c } = f;
    brow(f, hair);
    const trunk = roomy(f, 0.03, b.leg.y * 0.34, 0.045);
    const [white, orange] = ['#fdfaf3', '#f59a2e'];
    f.on('body', (m) => {
      m.part(c, (t) => trunk.shell(t, trunk.low, trunk.high), CLOTH);
      m.part(white, (t) => bib(t, trunk, trunk.size(trunk.up(0.4))[0] * 0.78, 0.01, 0.95), CLOTH);
      m.part(
        '#e8573c',
        (t) => {
          const [x, y, z] = trunk.face(0, trunk.up(0.93), 0.02);
          for (const s of both)
            pipe(
              t,
              [v(x + s * 0.006, y, z), v(x + s * 0.05, y, z + 0.006), v(x + s * 0.088, y, z + 0.014)],
              [0.016, 0.034, 0.045],
              6,
            );
          ball(t, x, y, z - 0.005, 0.024, 1, 7, 4);
        },
        CLOTH,
      );
      // A stub of a tail.
      const z = trunk.size(trunk.up(0.04))[1];
      m.part(
        c,
        (t) => pipe(t, [v(0, trunk.up(0.1), z - 0.04), v(0, trunk.up(0.02), z + 0.09)], [0.09, 0.02], 7),
        CLOTH,
      );
    });
    for (const s of both)
      f.on(s > 0 ? 'armL' : 'armR', (m) => {
        // Flippers: flat, and longer than arms.
        const { x, y, long } = b.arm;
        const line: P2[] = [
          p(-0.06, 0.05),
          p(0.03, 0.075),
          p(0.085, 0.0),
          p(0.1, -long * 0.6),
          p(0.075, -long * 1.08),
          p(0.02, -long * 1.2),
          p(-0.035, -long * 0.95),
          p(-0.075, -long * 0.4),
        ];
        m.at({ at: [s * (x + 0.02), y, 0], deg: s * 90 }, () => {
          m.part(c, (t) => board(t, line, -0.034, 0.068, 0.026), CLOTH);
        });
      });
    legs(f, { c: orange, to: 1, fat: 0.66 });
    feet(f, (m, x, s) => {
      const { h, toe, heel, w } = b.foot;
      m.part(
        orange,
        (t) => {
          for (const k of [-1, 0, 1])
            pipe(
              t,
              [
                v(x + s * 0.01, h * 0.42, heel * 0.4),
                v(x + s * 0.012 + k * w * 0.5, h * 0.34, -toe * 0.6),
                v(x + s * 0.016 + k * w * 0.98, h * 0.3, -toe * 1.12),
              ],
              [h * 0.42, h * 0.36, h * 0.3],
              7,
            );
        },
        CLOTH,
      );
    });
    f.on('head', (m) => {
      m.part(
        c,
        (t) => hood(t, 1.24, 0.98, { y: 0.05, z: 0.08, high: 0.9, lip: 0.14, n: 20, rows: 8 }),
        CLOTH,
      );
      m.part(
        white,
        (t) => {
          // Its white cheeks, round the way in.
          for (const s of both) {
            const way = Array.from({ length: 8 }, (_, i) => {
              const a = -0.72 + (i / 7) * 1.62;
              return v(s * Math.cos(a) * 1.02, 0.05 + Math.sin(a) * 0.95, -0.62);
            });
            pipe(t, way, [0.06, 0.12, 0.15, 0.16, 0.16, 0.15, 0.12, 0.06], 7);
          }
        },
        CLOTH,
      );
      m.part(
        orange,
        (t) => pipe(t, [v(0, 0.98, -0.72), v(0, 0.96, -1.02), v(0, 0.86, -1.32)], [0.24, 0.2, 0.05], 9),
        SHINY,
      );
      m.part('#fdfaf3', (t) => both.forEach((s) => ball(t, s * 0.4, 1.12, -0.6, 0.17, 1.1, 9, 5)), SHINY);
      m.part('#2b2622', (t) => both.forEach((s) => ball(t, s * 0.4, 1.13, -0.74, 0.085, 1.2, 7, 4)), SHINY);
    });
    return { crown: [0.16, 1.16], deep: 0.07 };
  },

  banana: (f, _, hair) => {
    const { b, c } = f;
    brow(f, hair);
    const { y, r } = b.head;
    const low = b.leg.y * 0.62;
    const R = r * 1.2;
    // One peel from the knees to the neck; the hood and the tip are its other half.
    const rings: Ring[] = [
      [low, 0.05, 0.05],
      [low + 0.035, 0.125, 0.11],
      [low + 0.14, 0.205, 0.17],
      [b.chest[1]![0] + 0.03, 0.262, 0.212],
      [(b.chest[1]![0] + y) / 2, 0.285, 0.232],
      [y - r * 0.95, 0.272, 0.242],
      [y - r * 0.62, 0.256, 0.246],
    ];
    const peel = new Trunk(rings, 2.1, 0);
    f.on('body', (m) => {
      m.part(c, (t) => peel.shell(t, peel.low, peel.high), CLOTH);
      m.part(
        '#7a5a2c',
        (t) => lathe(t, [p(0, low - 0.03), p(0.045, low - 0.025), p(0.056, low + 0.012)], 10),
        CLOTH,
      );
      m.part(
        `${c}-`,
        (t) => {
          for (const a of [0.62, -0.62, 2.35, -2.35]) {
            const way = Array.from({ length: 8 }, (_, i) => peel.at(peel.up(0.06 + (i / 7) * 0.92), a, 0.0));
            pipe(t, way, [0.004, 0.012, 0.014, 0.014, 0.014, 0.014, 0.013, 0.01], 5);
          }
        },
        CLOTH,
      );
    });
    f.on('head', (m) => {
      m.part(
        c,
        (t) => {
          hood(t, R / r, 0.9, { y: 0.02, z: 0.03, high: 0.96, lip: 0.13, n: 20, rows: 8, tall: 1.04 });
          pipe(
            t,
            bend([0, 0.62, 0.12], [0, 1.9, 0.12], [0, 2.5, 0.75], 6),
            [1.02, 0.92, 0.77, 0.61, 0.47, 0.35, 0.27],
            14,
          );
        },
        CLOTH,
      );
      m.part(
        '#7a5a2c',
        (t) => pipe(t, [v(0, 2.43, 0.68), v(0, 2.66, 0.96), v(0, 2.76, 1.02)], [0.25, 0.2, 0.22], 9),
        CLOTH,
      );
      m.part(
        `${c}-`,
        (t) => {
          for (const s of both)
            pipe(
              t,
              bend([s * 0.62, 1.0, -0.42], [s * 0.4, 1.86, -0.32], [s * 0.16, 2.42, 0.42], 5),
              [0.03, 0.05, 0.05, 0.045, 0.035, 0.02],
              5,
            );
        },
        CLOTH,
      );
    });
    const tights = '#6b4a33';
    arms(f, { c: '#f4f4f0', to: 0.84, cuff: '#dfe3e6' });
    legs(f, { c: tights, to: 1, fat: 0.84 });
    feet(f, (m, x, s) => SHOE.trainers(m, { ...f, c: '#d8433b' }, x, s));
    return { crown: [1.72, 0.62], deep: 0.09 };
  },

  bee: (f, _, hair) => {
    const { c } = f;
    brow(f, hair);
    const black = c === '#353941' ? '#f2b632' : '#353941';
    const trunk = roomy(f, 0.022, 0.13, 0.04);
    const n = 7;
    f.on('body', (m) => {
      for (let i = 0; i < n; i++)
        m.part(i % 2 ? black : c, (t) => trunk.shell(t, trunk.up(i / n), trunk.up((i + 1) / n)), CLOTH);
      const z = trunk.size(trunk.up(0.14))[1];
      m.part(
        black,
        (t) =>
          pipe(
            t,
            [v(0, trunk.up(0.16), z - 0.03), v(0, trunk.up(0.09), z + 0.07), v(0, trunk.up(0.1), z + 0.16)],
            [0.075, 0.05, 0.006],
            8,
          ),
        CLOTH,
      );
    });
    const y = trunk.up(0.66);
    const z = trunk.size(y)[1];
    for (const s of both)
      f.on(s > 0 ? 'wingL' : 'wingR', (m) =>
        m.at({ at: [s * 0.03, y, z + 0.02] }, () => {
          for (const [deg, l, w] of [
            [38, 0.42, 0.15],
            [-14, 0.31, 0.11],
          ] as const) {
            const a = (deg * Math.PI) / 180;
            const line = (k: number) =>
              Array.from({ length: 14 }, (_, i): P2 => {
                const q = (i / 14) * TAU;
                const [x, h] = [
                  l / 2 + (Math.cos(q) * l * k) / 2,
                  Math.sin(q) * w * k * (0.62 + 0.38 * Math.cos(q)),
                ];
                return p((x * Math.cos(a) - h * Math.sin(a)) * s, x * Math.sin(a) + h * Math.cos(a));
              });
            m.part('#8fc6e4', (t) => board(t, line(1), -0.008, 0.016, 0.004), SHINY);
            m.part('#e4f6fd', (t) => board(t, line(0.78), -0.013, 0.026, 0.003), SHINY);
          }
        }),
      );
    arms(f, { c: black, to: 0.88, hand: black });
    legs(f, { c: black, to: 1 });
    feet(f, (m, x, s) => SHOE.boots(m, { ...f, c: black }, x, s));
    f.on('head', (m) => {
      m.part(
        c,
        (t) => hood(t, 1.2, 0.94, { y: 0.04, z: 0.07, high: 0.94, lip: 0.13, n: 20, rows: 8 }),
        CLOTH,
      );
      m.part(
        black,
        (t) => {
          for (const s of both) {
            pipe(t, bend([s * 0.36, 1.1, -0.3], [s * 0.4, 1.7, -0.34], [s * 0.74, 1.92, -0.62], 4), 0.055, 6);
            ball(t, s * 0.76, 1.94, -0.64, 0.16, 1, 9, 5);
          }
        },
        CLOTH,
      );
    });
    return { crown: [0.05, 1.18], deep: 0.05, wings: 'flutter' };
  },

  robot: (f, _, hair) => {
    const { b, c } = f;
    brow(f, hair);
    const { chest } = f;
    const [lo, hi] = [chest.low - 0.1, chest.high - 0.02];
    const [w, d] = [b.chest[1]![1] + 0.03, b.chest[1]![2] + 0.055];
    const [dark, red, teal] = ['#5d6873', '#e8573c', '#35b7ad'];
    f.on('body', (m) => {
      m.part(c, (t) => soft(t, -w, w, lo, hi, -d, d, 0.03), SHINY);
      m.part(
        dark,
        (t) => {
          soft(t, -w * 0.74, w * 0.74, lo + 0.17, hi - 0.06, -d - 0.012, -d + 0.02, 0.012);
          for (const x of both)
            for (const y of [lo + 0.045, hi - 0.045]) ball(t, x * (w - 0.04), y, -d, 0.015, 1, 6, 3);
          pipe(t, [v(0, hi - 0.03, 0), v(0, b.head.y - b.head.r, 0)], b.head.r * 0.5, 10);
          soft(t, -0.1, 0.1, lo + 0.05, hi - 0.1, d - 0.01, d + 0.05, 0.02);
        },
        SHINY,
      );
      m.part(
        '#fff4d6',
        (t) =>
          board(
            t,
            disc(0.055, 14).map(([x, y]) => p(x - w * 0.36, y + hi - 0.16)),
            -d - 0.022,
            0.02,
          ),
        SHINY,
      );
      m.part(
        red,
        (t) => {
          pipe(
            t,
            [v(-w * 0.36, hi - 0.16, -d - 0.026), v(-w * 0.36 + 0.032, hi - 0.128, -d - 0.026)],
            0.008,
            4,
          );
          ball(t, w * 0.2, hi - 0.13, -d - 0.016, 0.026, 1, 9, 5);
          for (const x of both)
            soft(
              t,
              x * 0.055 - 0.022,
              x * 0.055 + 0.022,
              d > 0 ? lo + 0.12 : 0,
              lo + 0.2,
              d + 0.04,
              d + 0.062,
              0.008,
            );
        },
        SHINY,
      );
      m.part('#f2b632', (t) => ball(t, w * 0.5, hi - 0.13, -d - 0.016, 0.026, 1, 9, 5), SHINY);
      m.part(
        teal,
        (t) => {
          for (const [i, h] of [0.05, 0.08, 0.035, 0.065].entries())
            soft(
              t,
              w * 0.1 + i * 0.03,
              w * 0.1 + i * 0.03 + 0.02,
              hi - 0.27,
              hi - 0.27 + h,
              -d - 0.024,
              -d,
              0.004,
            );
        },
        SHINY,
      );
    });
    arms(f, {
      c: dark,
      to: 0.86,
      fat: 0.94,
      bands: [
        [0.2, 0.28, c],
        [0.4, 0.48, c],
        [0.6, 0.68, c],
      ],
      cuff: c,
      hand: red,
      shiny: true,
    });
    legs(f, { c: dark, to: 1, fat: 0.92, bands: [dark, c, dark, c, dark, c, dark] });
    feet(f, (m, x) => {
      const { w: fw, h, toe, heel } = b.foot;
      m.part(c, (t) => soft(t, x - fw * 1.12, x + fw * 1.12, 0, h * 1.15, -toe, heel, 0.025), SHINY);
      m.part(
        dark,
        (t) => soft(t, x - fw * 1.15, x + fw * 1.15, 0, h * 0.28, -toe - 0.008, heel + 0.008, 0.01),
        SHINY,
      );
    });
    f.on('head', (m) => {
      // A box with a window cut in it: four sides, a lid, a sill and a lintel.
      m.part(
        c,
        (t) => {
          for (const s of both) soft(t, s > 0 ? 1.0 : -1.2, s > 0 ? 1.2 : -1.0, -0.98, 1.2, -1.1, 1.12, 0.08);
          soft(t, -1.2, 1.2, 1.02, 1.24, -1.1, 1.12, 0.08);
          soft(t, -1.18, 1.18, -0.98, 1.2, 0.94, 1.14, 0.08);
          soft(t, -1.18, 1.18, 0.62, 1.22, -1.14, -0.9, 0.07);
          soft(t, -1.18, 1.18, -1.0, -0.72, -1.14, -0.86, 0.07);
        },
        SHINY,
      );
      m.part(
        dark,
        (t) => {
          for (const s of both) pipe(t, [v(s * 1.16, 0.1, 0), v(s * 1.4, 0.1, 0)], [0.3, 0.24], 10);
          pipe(t, [v(0, 1.2, 0), v(0, 1.72, 0)], 0.055, 6);
          for (const s of both) for (const y of [0.92]) ball(t, s * 0.95, y, -1.14, 0.06, 1, 6, 3);
        },
        SHINY,
      );
      m.part(red, (t) => ball(t, 0, 1.82, 0, 0.2, 1, 11, 7), SHINY);
      m.part(teal, (t) => soft(t, -0.62, 0.62, 0.82, 1.02, -1.18, -1.1, 0.03), SHINY);
    });
    return { crown: [0.42, 1.14], deep: 0.09 };
  },
};

const disc = (r: number, n = 12): P2[] =>
  Array.from({ length: n }, (_, i) => p(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r));
