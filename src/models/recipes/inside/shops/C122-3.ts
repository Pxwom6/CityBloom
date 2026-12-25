import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  facing,
  hoop,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { flat, scribble, shiny, someone, TAU } from './_highstreet';

/** Under the swept roof: a design firm that surfs. Meetings are held in the barrel of the wave. */

/** The outline of a surfboard, `l` long, its nose at +x. */
const outline = (l: number, w: number, n = 18): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const c = cos(a);
    return p((c * l) / 2, sin(a) * (w / 2) * (1 - 0.2 * c * c * c));
  });
/** One, flat, its top at y. */
function deck(m: RoomMaker, l: number, w: number, y: number, c: string, stripe: string): void {
  const q = outline(l, w);
  m.part(
    c,
    (t) => {
      for (let i = 1; i + 1 < q.length; i++) {
        t.push(q[0]![0], y, q[0]![1], q[i + 1]![0], y, q[i + 1]![1], q[i]![0], y, q[i]![1]);
        t.push(
          q[0]![0] * 0.94,
          y - 0.09,
          q[0]![1],
          q[i]![0] * 0.94,
          y - 0.09,
          q[i]![1] * 0.86,
          q[i + 1]![0] * 0.94,
          y - 0.09,
          q[i + 1]![1] * 0.86,
        );
      }
      for (let i = 0; i < q.length; i++) {
        const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
        facing(
          t,
          [
            v(a[0] * 0.94, y - 0.09, a[1] * 0.86),
            v(b[0] * 0.94, y - 0.09, b[1] * 0.86),
            v(b[0], y, b[1]),
            v(a[0], y, a[1]),
          ],
          [a[0] + b[0], -0.4, (a[1] + b[1]) * 4],
        );
      }
    },
    { gloss: 0.9, crease: 40 },
  );
  m.part(
    stripe,
    (t) => {
      box(t, -l * 0.47, l * 0.47, y, y + 0.006, -0.02, 0.02, ['y-']);
      box(t, l * 0.16, l * 0.2, y, y + 0.006, -w * 0.45, w * 0.45, ['y-']);
      box(t, l * 0.23, l * 0.26, y, y + 0.006, -w * 0.42, w * 0.42, ['y-']);
    },
    flat,
  );
}

/** The wave. It's been about to break since the lease was signed. */
export const wave = piece({
  id: 'in_c122_3_wave',
  name: 'Wave to hold meetings in',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 6, 3, 10, 0.1), h: size('Height', 3, 1.8, 4.4, 0.1), skin: skin('teal') },
  build(o, m) {
    const n = 16;
    // Its section, from the floor behind, up the back, over and down to the lip.
    const line = (k: number): V3[] => {
      const s = 0.62 + 0.38 * sin(0.35 + k * 2.6);
      const h = o.h * s;
      return (
        [
          [-0.06, 0],
          [-0.1, 0.45],
          [-0.26, 0.78],
          [-0.62, 0.97],
          [-1.05, 0.98],
          [-1.42, 0.86],
          [-1.62, 0.7],
          [-1.64, 0.6],
        ] as const
      ).map(([z, y]) => v((0.5 - k) * o.w, y * h, z * (0.6 + s * 0.5)));
    };
    const rows = Array.from({ length: n + 1 }, (_, i) => line(i / n));
    const cs = [`${o.skin}-`, o.skin, 'lagoon', 'pool', 'ice'];
    for (let band = 0; band < 5; band++)
      m.part(
        cs[band]!,
        (t) => {
          for (let i = 0; i < n; i++)
            for (let k = 0; k < 7; k++) {
              if (Math.floor((k * 5) / 7) !== band) continue;
              const [a, b, c, d] = [rows[i]![k]!, rows[i + 1]![k]!, rows[i + 1]![k + 1]!, rows[i]![k + 1]!];
              // (Seen from both sides: from above, and from in it.)
              t.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a);
            }
        },
        { gloss: 0.9, crease: 50 },
      );
    m.toy(
      {
        name: 'wave',
        on: true,
        sound: 'splash',
        says: [
          'It’s been about to break since we moved in.',
          'We meet in the barrel. It keeps meetings short.',
          'Everybody’s on board. On a board. Same thing.',
        ],
      },
      () => {
        for (let i = 0; i <= n; i++) {
          const q = rows[i]!;
          const e = q[7]!;
          m.move({ k: 'bob', way: [0, 0.07, -0.04], every: 1.8, phase: (i * 0.13) % 1 }, () => {
            m.part(
              'snow',
              (t) => {
                ball(t, e[0], e[1] + 0.02, e[2] - 0.02, 0.17 + (i % 3) * 0.035, 0.85, 7, 5);
                if (i % 2) ball(t, e[0] + 0.1, e[1] - 0.16, e[2] - 0.08, 0.09, 1, 6, 4);
              },
              { gloss: 0.4 },
            );
          });
        }
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < n; i += 1)
              ball(t, rows[i]![0]![0] - 0.15, 0.04, -0.2 - (i % 3) * 0.08, 0.16, 0.6, 6, 3);
          },
          { gloss: 0.4 },
        );
        // Somebody small is always on top of it.
        const [a, l, r] = [rows[7]![4]!, rows[3]![4]!, rows[11]![4]!];
        m.move({ k: 'bob', way: [(r[0] - l[0]) / 2, (r[1] - l[1]) / 2, (r[2] - l[2]) / 2], every: 5 }, () =>
          m.at({ at: [a[0], a[1] + 0.02, a[2]], tip: 3 }, () => {
            m.at({ scale: 0.55 }, () => deck(m, 1.5, 0.42, 0.05, 'tomato', 'snow'));
            m.part(
              'crust',
              (t) => {
                for (const s of [-1, 1]) pipe(t, [v(s * 0.12, 0.03, 0), v(s * 0.05, 0.19, 0)], 0.035, 5);
                ball(t, 0, 0.27, 0, 0.09, 1.1, 8, 5);
                ball(t, 0, 0.43, -0.02, 0.085, 1, 8, 5);
                for (const s of [-1, 1]) pipe(t, [v(s * 0.07, 0.31, 0), v(s * 0.24, 0.36, 0)], 0.026, 5);
              },
              { gloss: 0.3 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.03, 0.45, -0.1, 0.012, 1, 5, 3);
                ball(t, 0, 0.42, -0.105, 0.016, 1, 5, 3);
                for (const s of [-1, 1]) ball(t, s * 0.075, 0.49, 0, 0.035, 1, 6, 4);
              },
              shiny,
            );
          }),
        );
      },
    );
    m.solid(-o.w / 2, o.w / 2, -0.3, 0, 2);
  },
});

/** A desk that has been to the beach more than the person at it. */
export const desk = piece({
  id: 'in_c122_3_desk',
  name: 'Surfboard desk',
  shelf: 'work',
  zero: 'middle',
  params: {
    l: size('Length', 2.3, 1.4, 4, 0.1),
    skin: skin('snow'),
    stripe: skin('tomato', 'Stripe'),
    on: pick('On it', ['computer', 'shells', 'plans'], 'computer'),
    work: count('People at it', 1, 0, 3),
  },
  build(o, m) {
    const y = 0.76;
    m.part(
      'birch',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-1, 1])
            pipe(
              t,
              [v(s * o.l * 0.28 + z * 0.12, 0, z * 0.24), v(s * o.l * 0.28 - z * 0.05, y - 0.06, z * 0.1)],
              0.032,
              6,
            );
      },
      { gloss: 0.3 },
    );
    deck(m, o.l, 0.72, y, o.skin, o.stripe);
    m.part(
      o.stripe,
      (t) =>
        board(
          t,
          [p(-0.16, -0.3), p(0.1, -0.3), p(0.02, 0), p(-0.1, 0)].map(([a, b]) =>
            p(a - o.l * 0.36, b + y - 0.08),
          ),
          -0.012,
          0.024,
        ),
      { gloss: 0.7 },
    );
    const paper = (x: number, z: number, d: number) =>
      m.at({ at: [x, y + 0.008, z], deg: d }, () => {
        m.part('snow', (t) => box(t, -0.13, 0.13, 0, 0.008, -0.17, 0.17, ['y-']), flat);
        m.part(
          'teal',
          (t) => {
            for (let i = 0; i < 3; i++) scribble(t, -0.09, 0.09, 0.08 - i * 0.08, 0.012, 0.02, i);
          },
          flat,
        );
        // Each with a shell on, or it would be in the next street.
        m.part(
          'salmon',
          (t) => {
            for (let i = 0; i < 5; i++)
              pipe(t, [v(0.05, 0.02, 0.1), v(0.05 + (i - 2) * 0.026, 0.055, 0.03)], [0.012, 0.02], 5);
          },
          { gloss: 0.6 },
        );
      });
    if (o.on === 'computer') {
      m.part(
        'chrome',
        (t) => {
          soft(t, -0.2, 0.2, y, y + 0.02, -0.02, 0.24, 0.008);
        },
        { gloss: 0.6 },
      );
      m.at({ at: [0, y + 0.02, -0.02], lean: -14 }, () => {
        m.part('chrome', (t) => soft(t, -0.21, 0.21, 0, 0.3, -0.012, 0.006, 0.006), { gloss: 0.6 });
        m.part('sunflower', (t) => board(t, round(10, 0.035, 0, 0.15), -0.018, 0.006), flat);
        m.part('screen', (t) => box(t, -0.19, 0.19, 0.02, 0.28, 0.006, 0.01, ['z-']), { glow: 0.7 });
      });
      paper(0.5, 0.02, 14);
      paper(-0.52, -0.04, -20);
    } else {
      paper(0.36, 0, 10);
      paper(-0.05, 0.04, -12);
      paper(-0.46, -0.02, 22);
    }
    if (o.work)
      for (let i = 0; i < o.work; i++) m.place([(i - (o.work - 1) / 2) * 0.8, 0, 0.72], 'desk', 'work');
  },
});

/** For the wind. You can't design anything without wind. */
export const fan = piece({
  id: 'in_c122_3_fan',
  name: 'Wind machine',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.3, 1.1, 0.02), skin: skin('sunflower') },
  build(o, m) {
    const { r } = o;
    const y = r + 0.62;
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.3, 0.3]) pipe(t, [v(s * 0.36, 0.03, z), v(0, y - r * 0.4, 0.12)], 0.035, 6);
      },
      { gloss: 0.5 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const z of [-0.14, 0.14]) hoopZ(t, 0, y, z, r, 0.04, 26);
        pipe(t, [v(0, y, 0.02), v(0, y, 0.34)], [0.16, 0.1], 11);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < 6; i++)
          pipe(t, [v(0, y, -0.18), v(cos((i / 6) * TAU) * r, y + sin((i / 6) * TAU) * r, -0.14)], 0.01, 4);
        hoopZ(t, 0, y, -0.17, r * 0.5, 0.01, 18);
      },
      shiny,
    );
    m.toy(
      {
        name: 'wind machine',
        on: true,
        sound: 'whirr',
        says: [
          'More wind! We’re doing a letterhead.',
          'It’s set to “fresh”. There’s a “fetch my hat”.',
          'Hold your lunch.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 1.8 }, () => {
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * TAU;
                const [c, s] = [cos(a), sin(a)];
                const q: V3[] = [
                  v(c * 0.08 - s * 0.05, y + s * 0.08 + c * 0.05, -0.03),
                  v(c * r * 0.86 - s * 0.16, y + s * r * 0.86 + c * 0.16, -0.07),
                  v(c * r * 0.88 + s * 0.12, y + s * r * 0.88 - c * 0.12, 0.06),
                  v(c * 0.08 + s * 0.05, y + s * 0.08 - c * 0.05, 0.03),
                ];
                t.push(
                  ...q[0]!,
                  ...q[1]!,
                  ...q[2]!,
                  ...q[0]!,
                  ...q[2]!,
                  ...q[3]!,
                  ...q[2]!,
                  ...q[1]!,
                  ...q[0]!,
                  ...q[3]!,
                  ...q[2]!,
                  ...q[0]!,
                );
              }
              ball(t, 0, y, -0.05, 0.09, 1, 9, 5);
            },
            { gloss: 0.6 },
          );
        });
        // This week's work, on its way.
        for (let i = 0; i < 5; i++)
          m.move(
            {
              k: 'ride',
              way: [((i % 3) - 1) * 0.5, 0.7 - (i % 2) * 0.6, -3.4],
              every: 2.6 + (i % 3) * 0.5,
              phase: i * 0.2,
            },
            () =>
              m.move({ k: 'swing', axis: [1, 0, 0.4], at: [0, y, -0.4], by: 0.9, every: 0.8 + i * 0.1 }, () =>
                m.at(
                  {
                    at: [((i * 3) % 5) * 0.16 - 0.32, y + ((i * 2) % 3) * 0.12, -0.4],
                    tip: i * 40,
                    lean: 30,
                  },
                  () => {
                    m.part(
                      i % 2 ? 'snow' : 'butter',
                      (t) => box(t, -0.12, 0.12, -0.16, 0.16, -0.004, 0.004),
                      { gloss: 0.1, casts: false },
                    );
                  },
                ),
              ),
          );
      },
    );
  },
});
function hoopZ(t: number[], x: number, y: number, z: number, R: number, r: number, n: number): void {
  pipe(
    t,
    Array.from({ length: n + 1 }, (_, i) => v(x + cos((i / n) * TAU) * R, y + sin((i / n) * TAU) * R, z)),
    r,
    5,
  );
}

/** Head of accounts. */
export const gull = piece({
  id: 'in_c122_3_gull',
  name: 'Gull in a tie',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.7, 0.8, 3, 0.1), tie: skin('tomato', 'Tie') },
  build(o, m) {
    m.toy(
      {
        name: 'gull in a tie',
        kind: 'once',
        secs: 2.2,
        sound: 'quack',
        says: [
          'Head of accounts. He ate the accounts.',
          'He’s seen your sandwich. He’s putting it in the minutes.',
          'MINE. — he means the idea. And the chip.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part('marigold', (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * 0.05, 0.16, 0.02), v(s * 0.05, 0.015, 0)], 0.014, 5);
              for (const k of [-1, 0, 1])
                pipe(t, [v(s * 0.05, 0.012, 0), v(s * 0.05 + k * 0.035, 0.01, -0.07)], 0.01, 4);
            }
          });
          m.part(
            'snow',
            (t) => {
              ball(t, 0, 0.27, 0.03, 0.14, 0.95, 12, 7);
              pipe(t, [v(0, 0.32, -0.05), v(0, 0.46, -0.07)], [0.09, 0.065], 9);
            },
            { gloss: 0.3 },
          );
          for (const s of [-1, 1])
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [s * 0.1, 0.32, 0.03], by: s * 0.5, every: 0.36 },
              () => {
                m.part('mist', (t) => ball(t, s * 0.125, 0.27, 0.06, 0.095, 1.15, 8, 5), { gloss: 0.3 });
                m.part('coal', (t) =>
                  pipe(t, [v(s * 0.13, 0.24, 0.12), v(s * 0.08, 0.2, 0.32)], [0.05, 0.012], 6),
                );
              },
            );
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.4 }, () => {
            m.part('snow', (t) => ball(t, 0, 0.53, -0.08, 0.09, 1, 11, 7), { gloss: 0.3 });
            m.part(
              'marigold',
              (t) =>
                pipe(t, [v(0, 0.52, -0.15), v(0, 0.51, -0.26), v(0, 0.475, -0.3)], [0.032, 0.024, 0.006], 6),
              { gloss: 0.6 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.055, 0.555, -0.145, 0.016, 1, 6, 4);
                  hoopZ(t, s * 0.05, 0.555, -0.165, 0.032, 0.006, 10);
                }
              },
              shiny,
            );
          });
          m.part(
            o.tie,
            (t) => {
              hoop(t, 0, 0.42, -0.065, 0.077, 0.014, 12, 4);
              board(
                t,
                [p(-0.02, 0.42), p(0.02, 0.42), p(0.034, 0.22), p(0, 0.17), p(-0.034, 0.22)],
                -0.16,
                0.02,
              );
            },
            { gloss: 0.4 },
          );
        }),
    );
  },
});

/** The boards, standing up to dry; one has been in a disagreement with a biscuit tin. */
export const rack = piece({
  id: 'in_c122_3_rack',
  name: 'Boards on the wall',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('Boards', 5, 1, 10), gap: size('Apart', 0.62, 0.5, 1.2, 0.02) },
  build(o, m) {
    const w = o.n * o.gap;
    m.part(
      'birch',
      (t) => {
        for (const y of [0.4, 1.5]) soft(t, -w / 2, w / 2, y, y + 0.09, -0.12, -0.04, 0.015);
        soft(t, -w / 2, w / 2, 0, 0.09, -0.4, 0, 0.015);
      },
      { gloss: 0.3 },
    );
    const cs = [
      ['tomato', 'snow'],
      ['sunflower', 'teal'],
      ['snow', 'navy'],
      ['pool', 'tomato'],
      ['flamingo', 'sunflower'],
      ['leaf', 'snow'],
    ] as const;
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.gap;
      const l = 2.1 + ((i * 3) % 4) * 0.16;
      const [a, b] = cs[i % 6]!;
      m.at({ at: [x, 0.08 + l / 2, -0.2], lean: 4, tip: (i % 3) - 1 }, () => {
        const q = outline(l, 0.5, 18).map(([u, z]) => p(z, u));
        const bitten =
          i === 2
            ? [
                ...q.slice(0, 2),
                p(0.12, l * 0.36),
                p(0.07, l * 0.3),
                p(0.12, l * 0.24),
                p(0.08, l * 0.18),
                ...q.slice(4),
              ]
            : q;
        m.part(a, (t) => board(t, bitten.slice().reverse(), -0.045, 0.07, 0), { gloss: 0.9 });
        m.part(
          b,
          (t) => {
            box(t, -0.02, 0.02, -l * 0.42, l * (i === 2 ? 0.2 : 0.42), -0.052, -0.045);
            if (i % 2)
              for (let k = 0; k < 3; k++)
                box(t, -0.2, 0.2, -l * 0.1 + k * 0.12, -l * 0.1 + k * 0.12 + 0.05, -0.052, -0.045);
            else if (i !== 2) board(t, round(14, 0.14, 0, l * 0.12), -0.056, 0.01);
          },
          flat,
        );
      });
    }
    m.place([0, 0, -1], 'shop', 'stand', 180);
  },
});

/** Not colleagues. Though it has been known. */
export const suits = piece({
  id: 'in_c122_3_suits',
  name: 'Wetsuits, drying',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('Suits', 3, 1, 6), gap: size('Apart', 0.75, 0.5, 1.2, 0.05) },
  build(o, m) {
    const w = o.n * o.gap;
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(-w / 2, 1.95, -0.25), v(w / 2, 1.95, -0.25)], 0.022, 6);
        for (const s of [-1, 1]) pipe(t, [v((s * w) / 2, 1.95, 0), v((s * w) / 2, 1.95, -0.25)], 0.022, 6);
      },
      shiny,
    );
    const cs = [
      ['ink', 'pool'],
      ['navy', 'sunflower'],
      ['ink', 'flamingo'],
    ] as const;
    m.toy(
      {
        name: 'wetsuit',
        kind: 'once',
        secs: 2.2,
        sound: 'squeak',
        says: [
          'That’s not Dave. That’s Dave’s wetsuit.',
          'It’s been in three meetings. It got a rise.',
          'Dave’s the one that’s dry.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * o.gap;
          const [a, b] = cs[i % 3]!;
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x, 1.95, -0.25],
              by: i % 2 ? 0.13 : -0.1,
              every: 0.9 + i * 0.1,
            },
            () => {
              m.part(
                a,
                (t) => {
                  pipe(t, [v(x, 1.72, -0.25), v(x, 1.35, -0.25), v(x, 1.0, -0.25)], [0.15, 0.17, 0.16], 9);
                  for (const s of [-1, 1]) {
                    pipe(
                      t,
                      [
                        v(x + s * 0.1, 1.02, -0.25),
                        v(x + s * 0.12, 0.6, -0.25),
                        v(x + s * 0.13, 0.32, -0.25),
                      ],
                      [0.1, 0.085, 0.07],
                      8,
                    );
                    pipe(
                      t,
                      [
                        v(x + s * 0.13, 1.68, -0.25),
                        v(x + s * 0.27, 1.4, -0.25),
                        v(x + s * 0.31, 1.12, -0.28),
                      ],
                      [0.07, 0.062, 0.055],
                      7,
                    );
                  }
                },
                { gloss: 0.7 },
              );
              m.part(
                b,
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [
                        v(x + s * 0.16, 1.62, -0.33),
                        v(x + s * 0.12, 1.2, -0.38),
                        v(x + s * 0.15, 0.7, -0.33),
                      ],
                      0.018,
                      4,
                    );
                  pipe(t, [v(x, 1.95, -0.25), v(x, 1.82, -0.25), v(x - 0.12, 1.75, -0.25)], 0.014, 4);
                },
                { gloss: 0.6 },
              );
              if (i === 1) {
                m.part('tomato', (t) =>
                  pipe(t, [v(x - 0.08, 1.74, -0.36), v(x, 1.4, -0.44), v(x + 0.08, 1.74, -0.36)], 0.012, 4),
                );
                m.part('snow', (t) => soft(t, x - 0.07, x + 0.07, 1.22, 1.42, -0.46, -0.44, 0.005));
                m.part('crust', (t) => ball(t, x, 1.34, -0.462, 0.035, 1, 7, 4), flat);
              }
            },
          );
        }
      },
    );
  },
});

/** The managing director, managing. */
export const hammock = piece({
  id: 'in_c122_3_hammock',
  name: 'Hammock with the boss in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 2.6, 2, 4, 0.1), a: skin('tomato'), b: skin('butter', 'And') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'birch',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * x, 0, 0), v(s * (x + 0.12), 1.3, 0)], 0.055, 8);
        pipe(t, [v(-x, 0.05, 0), v(x, 0.05, 0)], 0.05, 7);
        for (const s of [-1, 1]) pipe(t, [v(s * x, 0.05, -0.4), v(s * x, 0.05, 0.4)], 0.05, 7);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'boss',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'He’s in a strategy session.',
          'Zzz… synergy… zzz…',
          'He asked not to be disturbed until the tide.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.25, 0], by: 0.24, every: 2 }, () => {
          const low = (u: number) => 1.16 - 0.72 * (1 - u * u);
          for (const odd of [0, 1])
            m.part(
              odd ? o.b : o.a,
              (t) => {
                for (let i = odd; i < 12; i += 2) {
                  const [u0, u1] = [-0.86 + (i / 12) * 1.72, -0.86 + ((i + 1) / 12) * 1.72];
                  for (let k = 0; k < 4; k++) {
                    const f = (u: number, j: number): V3 => {
                      const z = (j / 4 - 0.5) * 0.95;
                      return v(u * x, low(u) + z * z * 0.55, z);
                    };
                    const q = [f(u0, k), f(u1, k), f(u1, k + 1), f(u0, k + 1)];
                    t.push(
                      ...q[0]!,
                      ...q[2]!,
                      ...q[1]!,
                      ...q[0]!,
                      ...q[3]!,
                      ...q[2]!,
                      ...q[1]!,
                      ...q[2]!,
                      ...q[0]!,
                      ...q[2]!,
                      ...q[3]!,
                      ...q[0]!,
                    );
                  }
                }
              },
              { gloss: 0.05, crease: 60 },
            );
          m.part('crust', (t) => {
            for (const s of [-1, 1])
              for (const z of [-0.36, 0, 0.36])
                pipe(t, [v(s * x * 0.86, low(0.86) + z * z * 0.5, z), v(s * (x + 0.1), 1.24, 0)], 0.012, 3);
          });
          // He lies along it, hat over his face, laptop closed on his front.
          m.at({ at: [0.62, 0.66, 0], tip: 78 }, () =>
            m.at({ deg: 90 }, () => {
              someone(
                m,
                {
                  face: { skin: 1, hair: 4, cut: 1, hat: 0, shirt: 3, glasses: false },
                  age: 55,
                  wear: 'none',
                },
                { armL: [-30, -20], armR: [-30, 20], legL: [8, 0], legR: [-6, 0] },
                true,
              );
            }),
          );
        }),
    );
    m.solid(-x - 0.1, x + 0.1, -0.35, 0.35, 0.9);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C122-3',
  name: 'Swept-roof office',
  w: 11,
  d: 7,
  h: 3.9,
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'linen',
    floor2: 'sand',
    wall: 'mintice',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Let’s take this offline. Let’s take this offshore.',
    'The deadline’s Friday. The swell’s Thursday.',
    'Love it. Could it be more… wet?',
    'I’ve put a shell on it. That means it’s urgent.',
    'We think outside the box. Mostly outside.',
    'Who’s for a meeting? Bring a towel.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.2, w: 1.6, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.6, w: 3.4, h: 1.6, up: 0.8, bars: 'none' },
    { kind: 'window', wall: 'left', along: 2.0, w: 1.6, h: 1.4, up: 1.4, top: 'round', bars: 'none' },
  ],
  pieces: [
    { p: 'in_c122_3_wave', wall: ['back', 0.2], o: { w: 6.4, h: 3.2 } },
    {
      p: 'in_c122_3_desk',
      at: [-0.1, 0, 2.0],
      o: { l: 3.4, skin: 'snow', stripe: 'tomato', on: 'plans', work: 0 },
    },
    { p: 'in_beanbag', at: [1.0, 0, 1.15], deg: 160, o: { skin: 'sunflower' } },
    { p: 'in_beanbag', at: [-1.2, 0, 1.15], deg: 200, o: { skin: 'flamingo' } },
    { p: 'in_c122_3_gull', at: [0.95, 0, -2.45], deg: -16, o: { s: 2.1 } },
    { p: 'in_c122_3_rack', wall: ['left', -0.9], o: { n: 5, gap: 0.66 } },
    {
      p: 'in_c122_3_desk',
      at: [2.35, 0, -0.75],
      deg: 22,
      o: { l: 2.4, skin: 'sunflower', stripe: 'navy', on: 'computer', work: 1 },
    },
    {
      p: 'in_c122_3_desk',
      at: [-0.75, 0, -1.55],
      deg: -14,
      o: { l: 2.4, skin: 'pool', stripe: 'snow', on: 'computer', work: 1 },
    },
    { p: 'in_c122_3_hammock', at: [-3.65, 0, -1.55], deg: 28, o: { w: 2.5 } },
    { p: 'in_c122_3_fan', at: [-4.55, 0, 1.55], deg: -52, o: { r: 0.62 } },
    { p: 'in_c122_3_suits', wall: ['back', 4.3, 0.45], o: { n: 2, gap: 0.8 } },
    { p: 'in_plant', at: [4.55, 0, 2.6], o: { h: 1.4, kind: 5 } },
    { p: 'in_pendant', at: [2.6, 0, -0.3], o: { kind: 'paper', drop: 0.7, skin: 'snow' } },
    { p: 'in_pendant', at: [-2.4, 0, -0.5], o: { kind: 'paper', drop: 0.7, skin: 'snow' } },
  ],
};
export default room;
