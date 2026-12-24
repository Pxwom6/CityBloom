import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  sin,
  soft,
  star,
  type Tris,
  v,
  type V3,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  asleep,
  bx,
  chip,
  disc,
  egg,
  eyes,
  flat,
  folk,
  glass,
  lit,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  someone,
  TAU,
  warp,
} from './_shed';

/** The telescope maker's: the latest one doesn't fit. Look in the thin end; then go round and look in the other. */

/** Where the long one runs: out of the door, end `k` (0 the eye, 1 the sky). */
const along = (k: number): V3 => v(1.95 - k * 0.45, 1.22 + k * 0.95, 2.2 - k * 5.3);

/** The long one. */
export const long = piece({
  id: 'in_i023_4_long',
  name: 'Telescope, too long for the room',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const tube = (c: string, a: number, b: number, r: number): void =>
      m.part(c, (t) => pipe(t, [along(a), along(b)], r, 20), { gloss: 0.9 });
    tube('gold', 0, 0.045, 0.13);
    tube('navy', 0.04, 0.24, 0.17);
    tube('teal', 0.24, 0.46, 0.215);
    tube('navy', 0.46, 0.7, 0.26);
    tube('teal', 0.7, 0.955, 0.31);
    for (const [k, r] of [
      [0.045, 0.19],
      [0.24, 0.235],
      [0.46, 0.28],
      [0.7, 0.33],
      [0.955, 0.36],
    ] as const)
      m.part('gold', (t) => pipe(t, [along(k - 0.012), along(k + 0.012)], r, 20), shiny);
    // A small one on its back, for finding the big one.
    m.part(
      'gold',
      (t) => {
        const up = (k: number, y: number): V3 => {
          const [x, h, z] = along(k);
          return v(x, h + y, z);
        };
        pipe(t, [up(0.1, 0.32), up(0.24, 0.36)], 0.06, 9);
        for (const k of [0.13, 0.21]) rod(t, up(k, 0.12), up(k, 0.34), 0.02, 5);
      },
      shiny,
    );
    // Trestles.
    for (const k of [0.13, 0.42, 0.72]) {
      const [x, y, z] = along(k);
      const r = k < 0.3 ? 0.18 : k < 0.6 ? 0.24 : 0.31;
      m.part(
        'larch',
        (t) => {
          for (const s of SIDES)
            for (const q of SIDES)
              rod(t, v(x + s * 0.16, y - r, z + q * 0.04), v(x + s * 0.5, 0, z + q * 0.22), 0.04, 6);
          rod(t, v(x - 0.4, y * 0.35, z), v(x + 0.4, y * 0.35, z), 0.028, 5);
        },
        satin,
      );
      m.part('tomato', (t) => bx(t, x, y - r - 0.06, z, 0.5, 0.1, 0.2, 0.03), satin);
      m.solid(x - 0.5, x + 0.5, z - 0.2, z + 0.2, y);
    }
    const [ex, ey, ez] = along(0);
    m.part('ink', (t) => ball(t, ex, ey, ez + 0.04, 0.1, 1, 10, 6), satin);
    // The thin end: the moon.
    m.toy(
      {
        name: 'thin end',
        kind: 'once',
        secs: 4.6,
        sound: 'chime',
        note: 12,
        says: [
          'It’s the MOON! She’s WAVING!',
          'Wave back! No, wave UP it.',
          'She says it’s nice to be looked at properly.',
        ],
      },
      () => {
        m.part('tomato', (t) => pipe(t, [v(ex, ey, ez - 0.03), v(ex, ey, ez + 0.02)], 0.155, 16), shiny);
        appears(m, [ex, ey, ez], () => {
          const [x, y, z] = [ex + 0.15, 2.55, 2.05];
          m.part('gold', (t) => loop(t, x, y, z, 0.86, 0.065, 30, 7), shiny);
          m.part('ink+', (t) => plate(t, x, y, z + 0.04, 0.85, 0.03, 30), { gloss: 0.6 });
          m.part(
            'snow',
            (t) => {
              for (const [a, b, r] of [
                [-0.6, 0.35, 0.04],
                [-0.3, 0.68, 0.03],
                [0.58, 0.42, 0.035],
                [0.62, -0.32, 0.03],
                [-0.66, -0.2, 0.025],
              ] as const)
                board(t, star(4, r * 1.8, r * 0.6, x + a, y + b), z - 0.02, 0.015);
            },
            lit,
          );
          m.part('butter', (t) => ball(t, x, y - 0.06, z, 0.46, 1, 20, 12), { glow: 0.45, gloss: 0.2 });
          m.part(
            'honey',
            (t) => {
              for (const [a, b, r] of [
                [0.24, 0.18, 0.08],
                [-0.25, -0.24, 0.07],
                [0.3, -0.14, 0.05],
              ] as const) {
                const d = Math.sqrt(Math.max(0, 0.46 * 0.46 - a * a - b * b));
                egg(t, x + a, y - 0.06 + b, z - d, r, r, 0.015, 9, 4);
              }
            },
            { glow: 0.3, casts: false },
          );
          eyes(m, x, y + 0.02, z - 0.43, 0.13, 0.055);
          smile(m, x, y - 0.13, z - 0.45, 0.22, 0.018);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x + 0.4, y - 0.02, z], by: 0.55, every: 0.5 }, () =>
            m.part(
              'butter',
              (t) => {
                pipe(
                  t,
                  bend(
                    [x + 0.4, y - 0.1, z - 0.05],
                    [x + 0.62, y - 0.05, z - 0.1],
                    [x + 0.62, y + 0.28, z - 0.12],
                    5,
                  ),
                  [0.055, 0.05, 0.045, 0.045, 0.04],
                  7,
                );
                ball(t, x + 0.62, y + 0.34, z - 0.12, 0.095, 1, 9, 6);
              },
              { glow: 0.45 },
            ),
          );
          m.lamp([x, y, z - 0.9], 'butter', 0.9, 3.6);
        });
      },
    );
    // The fat end: the maker, a very long way off.
    const [fx, fy, fz] = along(0.965);
    m.toy(
      {
        name: 'fat end',
        kind: 'once',
        secs: 4.6,
        sound: 'squeak',
        says: [
          'There’s a tiny man in there. He’s WAVING.',
          '“Hellooooo…” That’s the maker. He’s only at the other end.',
          'He looks smaller than he sounds.',
        ],
      },
      () => {
        m.part('gold', (t) => pipe(t, [along(0.955), along(0.985)], 0.385, 22), shiny);
        m.part('ice', (t) => ball(t, fx, fy, fz, 0.3, 0.9, 16, 8), glass);
        appears(m, [fx, fy, fz], () => {
          const [x, y, z] = [fx + 1.5, 2.25, -1.9];
          m.part('gold', (t) => loop(t, x, y, z, 0.74, 0.065, 30, 7), shiny);
          for (const [k, c] of (['ink', 'navy', 'ink', 'navy', 'butter'] as const).entries())
            m.part(c, (t) => plate(t, x, y, z + 0.05 - k * 0.012, 0.73 - k * 0.12, 0.014, 26), {
              gloss: 0.4,
              glow: k === 4 ? 0.7 : 0,
            });
          m.at({ at: [x, y - 0.17, z - 0.06], scale: 0.26 }, () => {
            m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () =>
              someone(
                m,
                {
                  face: { skin: 1, hair: 5, cut: 1, hat: 0, shirt: 0, glasses: true },
                  age: 70,
                  wear: 'coat',
                },
                { armL: [10, 150], armR: [0, -14] },
                true,
              ),
            );
          });
        });
      },
    );
    m.place([ex + 0.1, 0, 2.62], 'work', 'work', 0);
  },
});

/** The map of the sky, with the good constellations. */
export const map = piece({
  id: 'in_i023_4_map',
  name: 'Star map: the Teapot, the Duck, the Trousers',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.6, 2, 6, 0.1), h: size('Height', 1.9, 1, 3, 0.1) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part('gold', (t) => soft(t, -w - 0.09, w + 0.09, -0.09, h + 0.09, -0.06, 0, 0.03), shiny);
    m.part('navy', (t) => soft(t, -w, w, 0, h, -0.075, -0.02, 0.005), { gloss: 0.4 });
    const all: Record<string, [number, number, readonly P2[], readonly (readonly [number, number])[]]> = {
      teapot: [
        w * 0.62,
        h * 0.5,
        [
          p(0.3, -0.3),
          p(-0.25, -0.3),
          p(-0.36, 0.1),
          p(0.36, 0.1),
          p(0.0, 0.32),
          p(-0.62, 0.24),
          p(0.6, -0.05),
        ],
        [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
          [2, 4],
          [4, 3],
          [2, 5],
          [5, 1],
          [3, 6],
          [6, 0],
        ],
      ],
      duck: [
        -w * 0.02,
        h * 0.52,
        [
          p(0.4, -0.15),
          p(0.18, -0.36),
          p(-0.22, -0.34),
          p(-0.34, -0.05),
          p(-0.16, 0.12),
          p(-0.24, 0.38),
          p(-0.5, 0.26),
          p(0.04, 0.0),
        ],
        [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 5],
          [5, 6],
          [6, 3],
          [4, 7],
          [7, 0],
        ],
      ],
      trousers: [
        -w * 0.64,
        h * 0.5,
        [
          p(0.3, 0.4),
          p(-0.28, 0.4),
          p(-0.4, -0.42),
          p(-0.12, -0.42),
          p(0.0, 0.06),
          p(0.14, -0.42),
          p(0.42, -0.42),
        ],
        [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 5],
          [5, 6],
          [6, 0],
        ],
      ],
    };
    const says: Record<string, string> = {
      teapot: 'The Teapot. Pours at midnight.',
      duck: 'The Great Duck. Follow her beak and you get to the chip shop.',
      trousers: 'The Trousers. Nobody knows whose.',
    };
    const notes: Record<string, number> = { teapot: 4, duck: 7, trousers: 12 };
    for (const [name, [x, y, pts, joins]] of Object.entries(all))
      m.toy(
        { name: `the ${name}`, dusk: true, sound: 'chime', note: notes[name]!, says: [says[name]!] },
        () => {
          m.part(
            'butter',
            (t) => {
              for (const [a, b] of pts) board(t, star(5, 0.075, 0.034, x + a, y + b), -0.1, 0.02);
            },
            { glow: 1, casts: false },
          );
          m.part(
            'powder',
            (t) => {
              for (const [a, b] of joins)
                rod(
                  t,
                  v(x + pts[a]![0], y + pts[a]![1], -0.083),
                  v(x + pts[b]![0], y + pts[b]![1], -0.083),
                  0.011,
                  3,
                );
            },
            { glow: 0.8, casts: false },
          );
          m.lamp([x, y, -0.9], 'powder', 0.35, 2.4);
        },
      );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 26; i++)
          chip(t, (speck(i, 3) - 0.5) * (o.w - 0.2), 0.08 + speck(i, 8) * (h - 0.16), -0.08, 0.018, 0.018);
      },
      lit,
    );
  },
});

/** The spare moon. It wears a nightcap. */
export const moon = piece({
  id: 'in_i023_4_moon',
  name: 'Spare moon',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.3, 1.2, 0.02) },
  build(o, m) {
    const r = o.r;
    const y = 0.42 + r;
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < 3; i++)
          rod(
            t,
            v(cos(i * 2.09 + 0.5) * r * 0.75, 0, sin(i * 2.09 + 0.5) * r * 0.75),
            v(cos(i * 2.09 + 0.5) * r * 0.5, 0.5, sin(i * 2.09 + 0.5) * r * 0.5),
            0.045,
            6,
          );
      },
      satin,
    );
    m.part(
      'gold',
      (t) => lathe(t, [p(r * 0.66, 0.44), p(r * 0.76, 0.44), p(r * 0.78, 0.52), p(r * 0.68, 0.52)], 22),
      shiny,
    );
    m.toy(
      {
        name: 'spare moon',
        dusk: true,
        sound: 'chime',
        note: 5,
        says: [
          'In case the other one goes out.',
          'Shh. She works nights.',
          'Real cheese. We’ve checked. Twice. …Three times.',
        ],
      },
      () => {
        m.part('butter', (t) => ball(t, 0, y, 0, r, 1, 24, 15), { glow: 0.62, gloss: 0.15 });
        m.part('honey', (t) => {
          for (const [a, b, q] of [
            [0.45, 0.25, 0.17],
            [-0.5, -0.35, 0.14],
            [0.5, -0.4, 0.1],
            [-0.1, -0.68, 0.12],
            [-0.66, 0.15, 0.09],
          ] as const) {
            const d = Math.sqrt(Math.max(0.02, 1 - a * a - b * b));
            m.part(
              'honey',
              (tt) =>
                warp(
                  tt,
                  (u) => egg(u, 0, 0, 0, q * r, q * r, 0.02, 10, 4),
                  (px, py, pz) =>
                    v(
                      a * r + px * d,
                      y + b * r + py,
                      -d * r + pz + (px * a) / Math.max(0.3, d) + (py * b) / Math.max(0.3, d),
                    ),
                ),
              { glow: 0.4, casts: false },
            );
          }
          void t;
        });
        m.lamp([0, y, -r - 0.5], 'butter', 1.3, 4.6);
      },
    );
    asleep(m, y + r * 0.08, -r * 0.97, r * 0.26, r * 0.11);
    smile(m, 0, y - r * 0.2, -r * 0.985, r * 0.3, 0.014);
    m.part(
      'blue',
      (t) => {
        warp(
          t,
          (q) =>
            lathe(
              q,
              [
                p(r * 0.8, 0),
                p(r * 0.76, r * 0.14),
                p(r * 0.5, r * 0.55),
                p(r * 0.2, r * 1.0),
                p(0, r * 1.25),
              ],
              18,
            ),
          (x, h, z) => v(x - (h * h * 0.35) / r, y + r * 0.62 + h * 0.8, z),
        );
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        loop3(t, 0, y + r * 0.63, 0, r * 0.8, r * 0.09);
        ball(t, -r * 0.55, y + r * 1.62, 0, r * 0.15, 1, 9, 6);
      },
      matt,
    );
    m.solidRound(0, 0, r * 0.8, y + r);
  },
});
/** A fat ring lying flat. */
function loop3(t: Tris, x: number, y: number, z: number, R: number, r: number): void {
  lathe(
    t,
    Array.from({ length: 7 }, (_, i) => p(R + sin((i / 6) * TAU) * r, y - cos((i / 6) * TAU) * r)),
    20,
    x,
    z,
  );
}

/** The cat, doing the testing. One eye's much bigger. */
export const tester = piece({
  id: 'in_i023_4_tester',
  name: 'Cat, testing a lens',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { c: skin('ginger', 'Cat') },
  build(o, m) {
    m.part('teal', (t) => drum(t, 0, 0, 0, 0.36, 0.42, 18, 0.05), satin);
    m.at({ at: [0, 0.36, 0], scale: 1.12 }, () => {
      folk(m, {
        c: o.c,
        belly: 'snow',
        ear: 'cat',
        muzzle: 'snow',
        nose: 'icing',
        sit: true,
        tail: 'long',
        arms: 'none',
        body: () =>
          m.part('sunflower', (t) => lathe(t, [p(0.13, 0.49), p(0.16, 0.51), p(0.13, 0.54)], 14), satin),
      });
      m.toy(
        {
          name: 'cat, testing',
          kind: 'once',
          secs: 3.4,
          sound: 'meow',
          says: [
            'Mrow. (It’s a very good lens.)',
            'He can see tomorrow’s fish.',
            'BIG eye. Little eye. BIG eye. Little eye.',
          ],
        },
        () =>
          m.move({ k: 'open', way: [0, 0.03, -0.13], time: 0.5 }, () => {
            const [x, y, z] = [-0.12, 0.74, -0.42];
            m.part(
              'gold',
              (t) => {
                loop(t, x, y, z, 0.2, 0.028, 22, 6);
                rod(t, v(x - 0.03, y - 0.2, z), v(x - 0.08, y - 0.46, z + 0.06), 0.03, 6);
              },
              shiny,
            );
            m.part(o.c, (t) =>
              pipe(
                t,
                bend([-0.13, 0.42, 0], [-0.34, 0.36, -0.2], [x - 0.07, y - 0.4, z + 0.04], 4),
                [0.055, 0.052, 0.05, 0.06],
                7,
              ),
            );
            m.part('snow', (t) => plate(t, x, y, z + 0.02, 0.19, 0.012, 20), shiny);
            m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, z], by: 0.9, every: 1.1 }, () => {
              m.part('green', (t) => plate(t, x + 0.015, y, z + 0.008, 0.135, 0.012, 18), shiny);
              m.part('ink', (t) => egg(t, x + 0.015, y, z, 0.05, 0.11, 0.012, 10, 6), shiny);
              m.part('snow', (t) => plate(t, x + 0.05, y + 0.06, z - 0.012, 0.028, 0.006, 8), flat);
            });
          }),
      );
    });
    m.solidRound(0, 0, 0.42, 1.3);
  },
});

/** A stand of finished ones, down to the flea's. */
export const stand = piece({
  id: 'in_i023_4_stand',
  name: 'Telescopes, large to flea',
  shelf: 'show',
  zero: 'back',
  params: { n: count('How many', 5, 2, 7) },
  build(o, m) {
    const w = 0.4 + o.n * 0.52;
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, 0, -0.32, w, 0.62, 0.6, 0.03);
        bx(t, 0, 0.62, -0.33, w + 0.12, 0.07, 0.68, 0.02);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++) ball(t, -w / 3 + (i * w) / 3, 0.36, -0.64, 0.035, 1, 7, 4);
      },
      shiny,
    );
    const cs = ['tomato', 'teal', 'sunflower', 'plum', 'blue', 'flamingo', 'leaf'];
    const who = [
      'For sailors.',
      'For pirates. (Same one, dearer.)',
      'For mice.',
      'For ants, who already think everything’s big.',
      'That’s for a flea. Don’t breathe in.',
      'For a flea’s aunt.',
      'We’re nearly sure there’s one there.',
    ];
    for (let i = 0; i < o.n; i++) {
      const s = 1.75 - i * (1.55 / Math.max(3, o.n - 1));
      const x = w / 2 - 0.42 - i * 0.52;
      m.toy({ name: 'telescope', kind: 'once', secs: 2, sound: 'slide', says: [who[i]!] }, () =>
        m.at({ at: [x, 0.69, -0.33], scale: s }, () => {
          m.part(
            'larch',
            (t) => {
              for (let k = 0; k < 3; k++)
                rod(t, v(0, 0.34, 0), v(cos(k * 2.09 + 0.5) * 0.17, 0, sin(k * 2.09 + 0.5) * 0.17), 0.018, 5);
            },
            satin,
          );
          m.at({ at: [0, 0.38, 0], deg: 20, lean: 28 }, () => {
            m.part(cs[i % 7]!, (t) => pipe(t, [v(0, 0, 0.12), v(0, 0, -0.2)], 0.075, 12), shiny);
            m.part(
              'gold',
              (t) => {
                for (const z of [0.12, -0.2]) pipe(t, [v(0, 0, z - 0.015), v(0, 0, z + 0.015)], 0.087, 12);
              },
              shiny,
            );
            m.move({ k: 'open', way: [0, 0, -0.22], time: 0.35 }, () => {
              m.part('gold', (t) => pipe(t, [v(0, 0, -0.05), v(0, 0, -0.26)], 0.06, 11), shiny);
              m.part('ice', (t) => plate(t, 0, 0, -0.262, 0.05, 0.01, 11), { gloss: 1, glow: 0.2 });
            });
          });
        }),
      );
    }
    m.solid(-w / 2, w / 2, -0.66, 0, 0.7);
  },
});

/** Planets on strings, going round. One's an orange. */
export const planets = piece({
  id: 'in_i023_4_planets',
  name: 'Planets, and an orange',
  shelf: 'lights',
  zero: 'ceiling',
  params: { drop: size('Drop', 0.8, 0.4, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'planets',
        kind: 'once',
        secs: 4,
        sound: 'musicbox',
        says: [
          'One of those is an orange. It’s been up there a while.',
          'That’s us! That one! With the bite out.',
          'Round they go. Nobody’s ever late.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
          m.part(
            'gold',
            (t) => {
              rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.015, 5);
              for (let i = 0; i < 3; i++)
                rod(
                  t,
                  v(cos(i * 1.05) * -(0.5 + i * 0.13), -0.25, sin(i * 1.05) * -(0.5 + i * 0.13)),
                  v(cos(i * 1.05) * (0.5 + i * 0.13), -0.25, sin(i * 1.05) * (0.5 + i * 0.13)),
                  0.014,
                  4,
                );
            },
            shiny,
          );
          const list: [string, number, number, number][] = [
            ['tomato', 0.11, 0.5, 0.1],
            ['lagoon', 0.15, 0.63, 0.28],
            ['marigold', 0.12, 0.76, 0.05],
            ['mauve', 0.13, -0.5, 0.25],
            ['sunflower', 0.17, -0.63, 0.12],
            ['blue', 0.13, -0.76, 0.2],
          ];
          list.forEach(([c, r, far, low], i) => {
            const [x, z] = [cos((i % 3) * 1.05) * far, sin((i % 3) * 1.05) * far];
            const y = -0.25 - o.drop * 0.6 - low;
            m.part('snow', (t) => rod(t, v(x, -0.25, z), v(x, y, z), 0.005, 3), flat);
            m.part(c, (t) => ball(t, x, y, z, r, 1, 13, 8), { gloss: 0.6, glow: 0.2 });
            if (i === 4)
              m.part(
                'peach',
                (t) =>
                  lathe(
                    t,
                    [p(r * 1.3, y), p(r * 1.75, y + 0.012), p(r * 1.75, y - 0.012), p(r * 1.3, y)],
                    20,
                    x,
                    z,
                  ),
                satin,
              );
            if (i === 2)
              m.part('leaf', (t) => {
                rod(t, v(x, y + r, z), v(x, y + r + 0.04, z), 0.01, 4);
                egg(t, x + 0.05, y + r + 0.035, z, 0.055, 0.01, 0.028, 7, 3);
              });
          });
          m.part('butter', (t) => ball(t, 0, -o.drop - 0.12, 0, 0.21, 1, 14, 9), { glow: 0.85 });
        }),
    );
    m.lamp([0, -o.drop - 0.2, 0], 'butter', 1.1, 4.6);
  },
});

/** Where the glass is ground: a wheel, a rainbow, and no fingers. */
export const grinder = piece({
  id: 'in_i023_4_grinder',
  name: 'Lens bench',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2, 1.2, 3, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.78, 0, w, 0.09, 0.85, 0.03);
        for (const s of SIDES) bx(t, s * (w / 2 - 0.2), 0, 0, 0.3, 0.79, 0.7, 0.02);
      },
      satin,
    );
    // Three lenses, on edge, and what they do to a sunbeam.
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const [x, r] = [w / 2 - 0.36 - i * 0.42, 0.24 - i * 0.05];
          loop(t, x, 0.9 + r, 0.1, r, 0.025, 20, 5);
          bx(t, x, 0.82, 0.1, 0.16, 0.06, 0.16, 0.02);
        }
      },
      shiny,
    );
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 3; i++)
          egg(
            t,
            w / 2 - 0.36 - i * 0.42,
            0.9 + 0.24 - i * 0.05,
            0.1,
            0.235 - i * 0.05,
            0.235 - i * 0.05,
            0.05,
            16,
            6,
          );
      },
      glass,
    );
    m.toy(
      {
        name: 'lens bench',
        kind: 'once',
        secs: 3.4,
        sound: 'whirr',
        says: [
          'Whirrrr. That’s one rainbow off the end.',
          'Sweep that up, would you? Mind the violet.',
          'Finer! Finer! …Too fine. Where’s it gone?',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [-w / 2 + 0.45, 0, 0], rate: 1.6 }, () => {
          m.part('steel', (t) => drum(t, -w / 2 + 0.45, 0, 0.88, 0.96, 0.28, 20, 0.02), shiny);
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 3; i++)
                disc(t, -w / 2 + 0.45 + cos(i * 2.09) * 0.17, 0.965, sin(i * 2.09) * 0.17, 0.05, 9);
            },
            flat,
          );
        });
        m.part('ice', (t) => egg(t, -w / 2 + 0.45, 1.0, 0, 0.12, 0.05, 0.12, 12, 5), { gloss: 1 });
        appears(m, [w / 2 - 0.3, 0.9, -0.2], () => {
          const cs = ['poppy', 'marigold', 'sunflower', 'neongreen', 'neonblue', 'plum'];
          cs.forEach((c, i) =>
            m.part(
              c,
              (t) =>
                facing(
                  t,
                  [
                    v(w / 2 - 0.36 + (i - 3) * 0.02, 0.885 + i * 0.001, -0.02),
                    v(w / 2 - 0.36 + (i - 2) * 0.02, 0.885 + i * 0.001, -0.02),
                    v(w / 2 - 0.62 + (i + 1) * 0.12, 0.885 + i * 0.001, -0.41),
                    v(w / 2 - 0.62 + i * 0.12, 0.885 + i * 0.001, -0.41),
                  ],
                  [0, 1, 0],
                ),
              lit,
            ),
          );
        });
      },
    );
    m.solid(-w / 2, w / 2, -0.43, 0.43, 0.9);
    m.place([-0.1, 0, -0.8], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I023-4',
  name: 'Telescope maker',
  w: 10.2,
  d: 6.6,
  h: 3.7,
  floor: 'parquet',
  paper: 'plain',
  dim: 0.35,
  paint: {
    floor: 'walnut',
    floor2: 'cocoa',
    wall: 'periwinkle',
    wall2: 'blue',
    trim: 'gold',
    wood: 'walnut',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Measure twice, cut once, open the door.',
    'It’s not too long. The room’s too short.',
    'Next door say it’s in their kitchen.',
    'Don’t look at the sun. He doesn’t like it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.5, w: 2.2, h: 2.7, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.6, w: 2, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.6, h: 1.6, up: 1.1, top: 'round' },
  ],
  pieces: [
    { p: 'in_i023_4_long', at: [0, 0, 0] },
    { p: 'in_i023_4_map', wall: ['back', 1.9, 1.6], o: { w: 4.6, h: 1.75 } },
    { p: 'in_i023_4_stand', wall: ['back', 1.9], o: { n: 5 } },
    { p: 'in_i023_4_moon', at: [-4.0, 0, 1.15], o: { r: 0.62 } },
    { p: 'in_i023_4_tester', at: [-2.35, 0, 0.05], deg: -14, o: { c: 'ginger' } },
    { p: 'in_i023_4_grinder', at: [3.95, 0, 0.35], deg: 62, o: { w: 2 } },
    { p: 'in_i023_4_planets', at: [3.75, 0, 2.0], o: { drop: 0.7 } },
    {
      p: 'in_rug',
      at: [-2.3, 0, -0.5],
      o: { w: 2.6, d: 2.2, round: true, kind: 'stars', a: 'navy', b: 'sunflower' },
    },
    { p: 'in_armchair', at: [-3.9, 0, -1.3], deg: -40, o: { skin: 'tomato' } },
    { p: 'in_pendant', at: [3.6, 0, -1.3], o: { skin: 'sunflower', drop: 0.9, kind: 'ball' } },
    { p: 'in_doormat', at: [1.5, 0, -2.9], o: { w: 1.6 } },
  ],
};
export default room;
