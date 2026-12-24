import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  v,
  prismY,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { shiny, flat, rope, disc } from './_small';

/** The raised floor: a step up in your socks, eight mats of rush, and red posts at its corners. */
export const mats = piece({
  id: 'in_r023_3_mats',
  name: 'Raised floor of mats',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 6, 3, 10, 0.1),
    d: size('Depth', 3.6, 2, 8, 0.1),
    post: skin('tomato', 'Posts'),
  },
  build(o, m) {
    const [w, d, h] = [o.w / 2, o.d / 2, 0.24];
    m.part(
      'walnut',
      (t) => {
        soft(t, -w, w, 0.02, h - 0.004, -d, d, 0.02);
      },
      { gloss: 0.3 },
    );
    // Mats two by one, laid as they should be: never four corners together.
    const [nx, nz] = [3, 2];
    const [cw, cd] = [(o.w - 0.24) / nx, (o.d - 0.24) / nz];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const [x0, z0] = [-w + 0.12 + i * cw, -d + 0.12 + j * cd];
        const long = (i + j) % 2 === 0;
        for (let k = 0; k < 2; k++) {
          const [a, b, c, e] = long
            ? [x0, x0 + cw, z0 + (k * cd) / 2, z0 + ((k + 1) * cd) / 2]
            : [x0 + (k * cw) / 2, x0 + ((k + 1) * cw) / 2, z0, z0 + cd];
          m.part(
            (i + j + k) % 2 ? 'sage+' : 'sage',
            (t) => box(t, a + 0.01, b - 0.01, h - 0.004, h + 0.008, c + 0.01, e - 0.01, ['y-']),
            { gloss: 0, crease: 0, casts: false },
          );
          m.part(
            'moss-',
            (t) => {
              if (long)
                for (const z of [c + 0.03, e - 0.03])
                  box(t, a + 0.01, b - 0.01, h + 0.006, h + 0.012, z - 0.02, z + 0.02, ['y-']);
              else
                for (const x of [a + 0.03, b - 0.03])
                  box(t, x - 0.02, x + 0.02, h + 0.006, h + 0.012, c + 0.01, e - 0.01, ['y-']);
            },
            flat,
          );
        }
      }
    m.step(-w, w, -d, d, h);
    m.part('stone', (t) => soft(t, -0.5, 0.5, 0, 0.12, -d - 0.36, -d - 0.02, 0.05), { gloss: 0.1 });
    m.step(-0.5, 0.5, -d - 0.36, -d, 0.12);
    // The posts at the back, and the beam with turned-up ends they hold.
    m.part(
      o.post,
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * (w - 0.1), 0, d - 0.12), v(s * (w - 0.1), m.high - 0.3, d - 0.12)], 0.1, 12);
        pipe(
          t,
          [
            v(-w - 0.16, m.high - 0.08, d - 0.12),
            v(-w + 0.15, m.high - 0.32, d - 0.12),
            v(0, m.high - 0.36, d - 0.12),
            v(w - 0.15, m.high - 0.32, d - 0.12),
            v(w + 0.16, m.high - 0.08, d - 0.12),
          ],
          [0.05, 0.1, 0.1, 0.1, 0.05],
          8,
        );
        soft(t, -w + 0.05, w - 0.05, m.high - 0.72, m.high - 0.62, d - 0.17, d - 0.07, 0.015);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.32, m.high - 0.8])
            pipe(t, [v(s * (w - 0.1), y, d - 0.12), v(s * (w - 0.1), y + 0.07, d - 0.12)], 0.108, 12);
      },
      shiny,
    );
    for (const s of [-1, 1]) m.solidRound(s * (w - 0.1), d - 0.12, 0.12, 2.4);
  },
});

/** Paper screens, which slide, and behind them the pond, and in it the carp, who likes to be asked. */
export const screens = piece({
  id: 'in_r023_3_screens',
  name: 'Screens on the pond',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 3.8, 2, 6, 0.1), h: size('Height', 2.1, 1.5, 3, 0.1) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    const z = -0.24;
    m.solid(-w, w, z - 0.04, 0, h);
    // The view: hills, a moon or a sun, the water, reeds, a small red bridge.
    m.part('ice', (t) => box(t, -w, w, 0.02, h, -0.03, -0.02, ['z+']), { ...flat, gloss: 0 });
    m.part(
      'mint',
      (t) =>
        board(
          t,
          [
            p(-w, 0.7),
            p(w, 0.7),
            p(w, 1.02),
            p(w * 0.6, 1.3),
            p(w * 0.25, 1.05),
            p(-w * 0.1, 1.45),
            p(-w * 0.55, 1.1),
            p(-w, 1.28),
          ],
          -0.045,
          0.01,
        ),
      flat,
    );
    m.part(
      'sage',
      (t) =>
        board(
          t,
          [p(-w, 0.68), p(w, 0.68), p(w, 0.86), p(w * 0.5, 0.95), p(0, 0.82), p(-w * 0.5, 0.92), p(-w, 0.8)],
          -0.055,
          0.01,
        ),
      flat,
    );
    m.part('poppy', (t) => board(t, round(20, 0.2, w * 0.52, 1.62), -0.045, 0.008), { ...flat, glow: 0.35 });
    m.part('lagoon', (t) => box(t, -w, w, 0.02, 0.72, -0.07, -0.05, ['z+']), { ...flat, gloss: 1 });
    m.part(
      'lagoon+',
      (t) => {
        for (let i = 0; i < 9; i++)
          soft(
            t,
            -w + 0.2 + ((i * 0.618) % 1) * (o.w - 0.9),
            -w + 0.6 + ((i * 0.618) % 1) * (o.w - 0.9),
            0.12 + i * 0.06,
            0.135 + i * 0.06,
            -0.075,
            -0.07,
            0.004,
          );
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        pipe(
          t,
          bend([-w * 0.72, 0.62, -0.09], [-w * 0.42, 1.04, -0.09], [-w * 0.1, 0.62, -0.09], 8),
          0.03,
          6,
        );
        pipe(t, bend([-w * 0.72, 0.8, -0.09], [-w * 0.42, 1.22, -0.09], [-w * 0.1, 0.8, -0.09], 8), 0.018, 5);
        for (let i = 0; i < 5; i++) {
          const k = 0.1 + i * 0.2;
          const x = -w * 0.72 * (1 - k) * (1 - k) - w * 0.42 * 2 * k * (1 - k) - w * 0.1 * k * k;
          const y = 0.62 + 0.84 * k * (1 - k);
          pipe(t, [v(x, y, -0.09), v(x, y + 0.18, -0.09)], 0.012, 4);
        }
      },
      { gloss: 0.6 },
    );
    m.part(
      'leaf',
      (t) => {
        for (const [x, y, r] of [
          [w * 0.3, 0.3, 0.13],
          [w * 0.5, 0.2, 0.17],
          [w * 0.75, 0.36, 0.12],
        ] as const)
          lathe(t, [p(r, y), p(0, y + 0.015)], 11, x, -0.1);
        for (let i = 0; i < 7; i++)
          pipe(
            t,
            [v(-w + 0.12 + i * 0.05, 0.4, -0.09), v(-w + 0.1 + i * 0.065, 1.0 + (i % 3) * 0.15, -0.09)],
            [0.014, 0.004],
            4,
          );
      },
      { gloss: 0.4 },
    );
    m.part('icing', (t) => {
      for (let i = 0; i < 6; i++)
        ball(t, w * 0.5 + cos(i * 1.047) * 0.055, 0.25, -0.12 + sin(i * 1.047) * 0.04, 0.045, 1.2, 6, 4);
    });
    // The carp.
    m.toy(
      {
        name: 'carp',
        kind: 'once',
        secs: 3,
        sound: 'splash',
        says: [
          'He says good morning. It took him all morning.',
          'Good evening, Mr Carp.',
          'Glub. (It’s a haiku.)',
          'He would like a biscuit, if there is one going.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.42, -0.02], time: 0.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, 0.1, 0], by: 0.13, every: 1.5 }, () => {
            m.part(
              'marigold',
              (t) => {
                ball(t, 0.12, 0.3, -0.12, 0.145, 1.35, 12, 7);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(0.12 + s * 0.12, 0.24, -0.13), v(0.12 + s * 0.27, 0.14, -0.14)],
                    [0.03, 0.06],
                    6,
                  );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0.12, 0.25, -0.17, 0.115, 1.2, 10, 6);
                for (const s of [-1, 1]) ball(t, 0.12 + s * 0.09, 0.4, -0.22, 0.042, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                ball(t, 0.12, 0.45, -0.15, 0.075, 0.6, 9, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, 0.12 + s * 0.095, 0.405, -0.255, 0.02, 1, 6, 4);
                ball(t, 0.12, 0.29, -0.283, 0.028, 1.2, 7, 4);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [0.12 + s * 0.04, 0.31, -0.28],
                      [0.12 + s * 0.13, 0.31, -0.3],
                      [0.12 + s * 0.15, 0.22, -0.28],
                      4,
                    ),
                    0.006,
                    3,
                  );
              },
              { gloss: 0.8 },
            );
          }),
        ),
    );
    m.part(
      'walnut',
      (t) => {
        soft(t, -w - 0.06, w + 0.06, h - 0.02, h + 0.1, z - 0.06, 0, 0.012);
        soft(t, -w - 0.06, w + 0.06, 0, 0.05, z - 0.06, 0, 0.01);
        for (const s of [-1, 1]) soft(t, s * w - 0.06, s * w + 0.06, 0, h, z - 0.06, 0, 0.012);
      },
      { gloss: 0.3 },
    );
    // Four panels of paper: the outer ones stay, the inner ones go behind them.
    const panel_ = (x: number, zz: number) => {
      const k = w / 4;
      m.part(
        'walnut',
        (t) => {
          for (const s of [-1, 1]) {
            box(
              t,
              x + s * (k - 0.02) - 0.02,
              x + s * (k - 0.02) + 0.02,
              0.05,
              h - 0.02,
              zz - 0.016,
              zz + 0.016,
            );
            box(t, x - k, x + k, s > 0 ? h - 0.07 : 0.05, s > 0 ? h - 0.02 : 0.32, zz - 0.016, zz + 0.016);
          }
          for (const q of [-0.33, 0.33])
            box(t, x + q * k - 0.008, x + q * k + 0.008, 0.32, h - 0.07, zz - 0.014, zz + 0.014);
          for (let i = 1; i < 4; i++)
            box(
              t,
              x - k,
              x + k,
              0.32 + (i * (h - 0.39)) / 4 - 0.008,
              0.32 + (i * (h - 0.39)) / 4 + 0.008,
              zz - 0.014,
              zz + 0.014,
            );
        },
        { gloss: 0.2, crease: 0 },
      );
      m.part('milk', (t) => box(t, x - k + 0.03, x + k - 0.03, 0.32, h - 0.07, zz - 0.004, zz + 0.004), {
        ...flat,
        glow: 0.12,
      });
    };
    for (const s of [-1, 1]) panel_(s * w * 0.75, z + 0.03);
    m.toy(
      {
        name: 'paper screens',
        on: true,
        sound: 'slide',
        says: [
          'Shhhhhk. The pond.',
          'Shhhhhk. No pond.',
          'Mind your fingers. They’re paper. So are the walls.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * w * 0.46, 0, 0], time: 0.5 }, () => panel_(s * w * 0.25, z - 0.015));
      },
    );
  },
});

/** A low table with a hole for one's feet, a quilt round it and a heater under it. Nobody has ever left it willingly. */
export const kotatsu = piece({
  id: 'in_r023_3_table',
  name: 'Low table with a quilt',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('one', 'Quilt'), w: size('Width', 1.5, 1, 2.4, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    const d = 0.5;
    m.solid(-w, w, -d, d, 0.42);
    m.part(
      o.quilt,
      (t) => {
        const ring = (k: number, y: number, f: number): V3[] =>
          Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * 6.28319;
            const [c, s] = [cos(a), sin(a)];
            const q = 1 / Math.max(Math.abs(c), Math.abs(s));
            const g = Math.min(q, 1.22) * k * (i % 2 ? f : 1);
            return v(c * g * w, y, s * g * d);
          });
        const rows = [
          ring(0.98, 0.37, 1),
          ring(1.12, 0.3, 0.97),
          ring(1.32, 0.09, 0.94),
          ring(1.48, 0.015, 0.95),
        ];
        for (let j = 0; j + 1 < rows.length; j++)
          for (let i = 0; i < 28; i++) {
            const a = ((i + 0.5) / 28) * 6.28319;
            facing(
              t,
              [rows[j]![i]!, rows[j]![(i + 1) % 28]!, rows[j + 1]![(i + 1) % 28]!, rows[j + 1]![i]!],
              [cos(a), 0.9, sin(a)],
            );
          }
      },
      { gloss: 0 },
    );
    m.part('larch', (t) => soft(t, -w, w, 0.36, 0.42, -d, d, 0.02), { gloss: 0.6 });
    m.toy(
      {
        name: 'iron teapot',
        on: true,
        sound: 'steam',
        says: [
          'Green. Or roasted. Or the other green.',
          'Three hundred years old and it still drips.',
          'Warm your hands. No, your toes. Under there.',
        ],
      },
      () => {
        m.part(
          'ink',
          (t) => {
            lathe(t, [p(0, 0.43), p(0.1, 0.43), p(0.155, 0.5), p(0.15, 0.56), p(0.07, 0.6), p(0, 0.61)], 16);
            ball(t, 0, 0.625, 0, 0.022, 1, 7, 4);
            pipe(t, [v(0.13, 0.5, 0), v(0.21, 0.54, 0), v(0.24, 0.6, 0)], [0.032, 0.024, 0.02], 7);
            pipe(t, bend([-0.13, 0.56, 0], [0, 0.88, 0], [0.13, 0.56, 0], 8), 0.013, 5);
          },
          { gloss: 0.5 },
        );
        steam(m, 0.24, 0.62, 0, 3, 'snow', 1.2);
      },
    );
    for (const [x, z, c] of [
      [-0.45, -0.25, 'verdigris'],
      [0.45, -0.25, 'snow'],
      [-0.45, 0.25, 'tomato'],
      [0.45, 0.25, 'lagoon'],
    ] as const)
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [p(0, 0.425), p(0.03, 0.425), p(0.045, 0.5), p(0.04, 0.5), p(0.026, 0.44), p(0, 0.44)],
            11,
            x,
            z,
          ),
        shiny,
      );
    m.part(
      'sage+',
      (t) => {
        for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) disc(t, x, 0.485, z, 0.038, 10);
      },
      flat,
    );
    // Three rice cakes on a stick, twice.
    for (const [q, x] of [
      [0, -0.12],
      [1, -0.02],
    ] as const) {
      m.part('larch', (t) => pipe(t, [v(x, 0.445, -0.4), v(x, 0.445, -0.18)], 0.006, 4));
      ['icing', 'milk', 'lettuce'].forEach((c, i) =>
        m.part(c, (t) => ball(t, x, 0.45, -0.36 + i * 0.05 + q * 0.01, 0.027, 0.9, 8, 5), { gloss: 0.5 }),
      );
    }
  },
});

/** Cushions, square, for kneeling on until one's feet go to sleep. */
export const zabuton = piece({
  id: 'in_r023_3_cushion',
  name: 'Floor cushion',
  shelf: 'seats',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.3, 0.3, 0, 0.13, -0.3, 0.3, 0.06), { gloss: 0 });
    m.part(`${o.skin}-`, (t) => {
      ball(t, 0, 0.128, 0, 0.022, 0.6, 7, 3);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ball(t, sx * 0.29, 0.05, sz * 0.29, 0.03, 1, 6, 3);
    });
    m.place([0, 0.13, 0], 'eat', 'sit');
  },
});

/** Shoes by the step, toes to the door, as is polite; and one pair that would do for two cats. */
export const shoes = piece({
  id: 'in_r023_3_shoes',
  name: 'Shoes in a row',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    const pair = (x: number, s: number, c: string, sole: string) => {
      m.part(
        c,
        (t) => {
          for (const k of [-1, 1]) {
            const X = x + k * 0.075 * s;
            pipe(
              t,
              [v(X, 0.045 * s, 0.13 * s), v(X, 0.055 * s, 0), v(X, 0.045 * s, -0.12 * s)],
              [0.052 * s, 0.056 * s, 0.058 * s],
              9,
            );
          }
        },
        { gloss: 0.6 },
      );
      m.part(
        'ink',
        (t) => {
          for (const k of [-1, 1])
            lathe(t, [p(0.04 * s, 0.1 * s), p(0, 0.09 * s)], 9, x + k * 0.075 * s, 0.09 * s);
        },
        flat,
      );
      m.part(sole, (t) => {
        for (const k of [-1, 1])
          soft(
            t,
            x + k * 0.075 * s - 0.055 * s,
            x + k * 0.075 * s + 0.055 * s,
            0,
            0.022 * s,
            -0.18 * s,
            0.18 * s,
            0.008,
          );
      });
    };
    pair(-0.72, 1, 'tomato', 'snow');
    pair(-0.4, 0.85, 'teal', 'crema');
    pair(-0.12, 0.62, 'sunflower', 'snow');
    m.toy(
      {
        name: 'enormous shoes',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'Whose ARE those?',
          'He came to tea in 1998. We think he’s in the bath.',
          'There’s a cat in the left one.',
        ],
      },
      () => {
        pair(0.62, 2.7, 'walnut', 'ink');
        m.move({ k: 'open', way: [0, 0.2, 0], time: 0.35 }, () =>
          m.at({ at: [0.42, 0.08, 0.22], scale: 0.85 }, () => catSitting(m, 'snow')),
        );
      },
    );
  },
});

/** A very old, very small tree, which is watered with a thimble. */
export const bonsai = piece({
  id: 'in_r023_3_bonsai',
  name: 'Small old tree',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.solid(-0.34, 0.34, -0.2, 0.2, 0.5);
    m.part(
      'walnut',
      (t) => {
        soft(t, -0.4, 0.4, 0.36, 0.41, -0.22, 0.22, 0.015);
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            pipe(t, [v(sx * 0.33, 0.37, sz * 0.16), v(sx * 0.37, 0, sz * 0.18)], 0.025, 6);
      },
      { gloss: 0.5 },
    );
    m.at({ at: [0, 0.41, 0], scale: o.s }, () => {
      m.part(
        'lagoon',
        (t) => {
          prismY(t, [p(-0.24, -0.13), p(0.24, -0.13), p(0.24, 0.13), p(-0.24, 0.13)], 0.02, 0.12);
          for (const sx of [-1, 1]) box(t, sx * 0.17 - 0.03, sx * 0.17 + 0.03, 0, 0.03, -0.1, 0.1);
        },
        { gloss: 0.9 },
      );
      m.part('moss', (t) => dome(t, 0, 0.118, 0, 0.17, 0.04, 12, 2), { gloss: 0 });
      m.toy(
        {
          name: 'small tree',
          kind: 'once',
          secs: 2.6,
          sound: 'swish',
          says: [
            'Older than the house. Older than the street. Doing very well.',
            'It dropped a leaf in March. We framed it.',
            'Shh. It’s thinking about spring.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.12, 0], by: 0.05, every: 0.9 }, () => {
            m.part('cocoa', (t) => {
              pipe(
                t,
                [v(0.02, 0.12, 0), v(0.09, 0.24, 0), v(-0.03, 0.36, 0.01), v(0.04, 0.5, 0)],
                [0.05, 0.038, 0.03, 0.016],
                7,
              );
              pipe(t, [v(0.07, 0.26, 0), v(0.24, 0.32, -0.02)], [0.022, 0.012], 5);
              pipe(t, [v(-0.02, 0.36, 0.01), v(-0.2, 0.4, 0.02)], [0.02, 0.012], 5);
            });
            m.part(
              'leaf',
              (t) => {
                for (const [x, y, z, r] of [
                  [0.05, 0.54, 0, 0.13],
                  [0.26, 0.35, -0.02, 0.105],
                  [-0.22, 0.43, 0.02, 0.115],
                  [-0.05, 0.52, 0.04, 0.09],
                ] as const)
                  ball(t, x, y, z, r, 0.55, 9, 5);
              },
              { gloss: 0.1 },
            );
            m.part('icing', (t) => {
              for (let i = 0; i < 9; i++)
                ball(
                  t,
                  [0.05, 0.26, -0.22][i % 3]! + cos(i * 2.4) * 0.08,
                  [0.59, 0.39, 0.475][i % 3]!,
                  sin(i * 2.4) * 0.07,
                  0.022,
                  1,
                  6,
                  3,
                );
            });
          }),
      );
    });
  },
});

/** A paper lantern, round, with a character on it that says “lamp”. */
export const lantern_ = piece({
  id: 'in_r023_3_lantern',
  name: 'Paper lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.8, 0.3, 2, 0.05),
    skin: skin('tomato'),
    r: size('How big', 0.24, 0.12, 0.45, 0.02),
  },
  build(o, m) {
    const y = -o.drop;
    rope(m, [v(0, 0, 0), v(0, y + o.r * 1.2, 0)], 'ink', 0.008);
    m.toy(
      {
        name: 'lantern',
        dusk: true,
        sound: 'click',
        says: ['It says “lamp”.', 'It might say “soup”.', 'Fwip.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.03, every: 4 + o.r }, () => {
          m.part(
            o.skin,
            (t) => {
              const n = 7;
              const line: P2[] = [];
              for (let i = 0; i <= n * 2; i++) {
                const a = rad(-78 + (i * 156) / (n * 2));
                line.push(p(cos(a) * o.r * (i % 2 ? 0.95 : 1.03), y + sin(a) * o.r * 1.12));
              }
              lathe(t, line, 18);
            },
            { glow: 0.7, casts: false, gloss: 0.1 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                drum(t, 0, 0, y + s * o.r * 1.12 - 0.025, y + s * o.r * 1.12 + 0.025, o.r * 0.32, 12, 0.008);
              for (const [a, b, c, d] of [
                [-0.35, 0.35, 0.35, 0.35],
                [0, 0.5, 0, -0.45],
                [-0.3, 0.0, 0.3, 0.0],
                [-0.05, -0.1, -0.35, -0.4],
                [0.05, -0.1, 0.35, -0.4],
              ] as const)
                pipe(
                  t,
                  [v(a * o.r, y + b * o.r, -o.r * 1.0), v(c * o.r, y + d * o.r, -o.r * 0.98)],
                  o.r * 0.045,
                  4,
                );
            },
            flat,
          );
          m.part('sunflower', (t) => {
            for (let i = 0; i < 5; i++)
              pipe(
                t,
                [v((i - 2) * 0.012, y - o.r * 1.14, 0), v((i - 2) * 0.018, y - o.r * 1.14 - 0.16, 0)],
                0.006,
                3,
              );
          });
          m.lamp([0, y - 0.05, -0.1], 'bulb', 1.1, 5);
        }),
    );
  },
});

/** The swept-roof tea house: shoes off, please, however many you have. */
const room: RoomRecipe = {
  v: 1,
  id: 'R023-3',
  name: 'Swept-roof tea house',
  w: 8,
  d: 6,
  h: 3,
  floor: 'stone',
  paper: 'plain',
  paint: { floor: 'mist', wood: 'walnut', wall: 'oat', trim: 'walnut', two: 'tomato' },
  openings: [
    { kind: 'door', wall: 'front', along: -2.2, w: 1.4, h: 2.25, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 1.3, w: 2.9, h: 1.5, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.5, h: 1.2, up: 1.05, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 1.1, w: 1.2, h: 1.2, up: 1.2, top: 'round', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r023_3_mats', at: [0.2, 0, 1.05], o: { w: 7.2, d: 3.7 } },
    { p: 'in_r023_3_screens', at: [0.55, 0.24, 2.95], o: { w: 3.8, h: 2.05 } },
    { p: 'in_r023_3_table', at: [0.75, 0.25, 0.75], o: { quilt: 'one', w: 1.5 } },
    { p: 'in_r023_3_cushion', at: [0.35, 0.25, -0.25], deg: 180, o: { skin: 'lagoon' } },
    { p: 'in_r023_3_cushion', at: [1.15, 0.25, -0.25], deg: 180, o: { skin: 'sunflower' } },
    { p: 'in_r023_3_cushion', at: [0.35, 0.25, 1.78], o: { skin: 'plum' } },
    { p: 'in_r023_3_cushion', at: [1.15, 0.25, 1.78], o: { skin: 'tomato' } },
    { p: 'in_r023_3_lantern', at: [0.75, 0, 0.75], o: { r: 0.26, drop: 0.4, skin: 'milk' } },
    { p: 'in_r023_3_lantern', at: [2.95, 0, 2.2], o: { r: 0.2, drop: 0.55, skin: 'tomato' } },
    { p: 'in_r023_3_lantern', at: [3.35, 0, 1.7], o: { r: 0.16, drop: 0.95, skin: 'tomato' } },
    { p: 'in_r023_3_lantern', at: [-0.9, 0, -1.9], o: { r: 0.2, drop: 0.7, skin: 'marigold' } },
    { p: 'in_r023_3_bonsai', at: [3.1, 0.25, 2.35], deg: 10, o: { s: 1.2 } },
    { p: 'in_counter', wall: ['left', -1.95], o: { w: 1.9, skin: 'walnut', top: 'larch', has: 'both' } },
    { p: 'in_r023_3_shoes', at: [-0.75, 0, -1.25], deg: 0 },
    {
      p: 'in_bed',
      at: [-2.35, 0.25, 2.75],
      o: { w: 1.4, l: 1.8, quilt: 'lagoon', pattern: 'dots', head: 'cushion', skin: 'larch' },
    },
    { nook: 'bed', wall: ['right', 1.85] },
    { nook: 'fond', at: [1.35, 0, -1.75] },
    { p: 'in_doormat', at: [-2.2, 0, -2.65], o: { skin: 'moss' } },
  ],
};
export default room;
