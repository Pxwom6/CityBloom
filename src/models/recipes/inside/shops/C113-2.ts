import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { appears, flat, gores, shiny, someone, tagOn, TAU } from './_highstreet';

/** The three-arch emporium: this season's everything, on dummies who won't keep still, and one sock. */

/** One arm of a dummy, hung from its shoulder: down by its side, or up at `lift` once it is tapped. */
function arm(
  m: RoomMaker,
  s: number,
  lift: number,
  out: number,
  sleeve: string | null,
  make?: () => void,
): void {
  m.move({ k: 'open', axis: [0, 0, 1], at: [s * 0.19, 1.28, 0], by: s * lift, time: 0.18 }, () => {
    m.part(
      'ivory',
      (t) =>
        pipe(
          t,
          [v(s * 0.19, 1.28, 0), v(s * (0.27 + out), 1.02, -0.02), v(s * (0.24 + out * 1.6), 0.78, -0.12)],
          [0.062, 0.052, 0.045],
          7,
        ),
      { gloss: 0.7 },
    );
    if (sleeve)
      m.part(
        sleeve,
        (t) =>
          pipe(
            t,
            [v(s * 0.18, 1.3, 0), v(s * (0.27 + out), 1.02, -0.02), v(s * (0.255 + out * 1.3), 0.9, -0.07)],
            [0.1, 0.092, 0.1],
            8,
          ),
        { gloss: 0.15 },
      );
    if (make) m.at({ at: [s * (0.24 + out * 1.6), 0.76, -0.13] }, make);
  });
}

/** A dummy with ideas of its own. Look away and it's doing something else. */
export const poser = piece({
  id: 'in_c113_2_poser',
  name: 'Dummy that changes pose',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { wear: count('Wearing', 0, 0, 4), s: size('How big', 1.12, 0.8, 1.6, 0.02) },
  build(o, m) {
    const says = [
      ['It moved. It didn’t. It did.', 'Autumn. It’s a coat with a coat on.'],
      ['Evening wear. For a very good evening.', 'Don’t look at it. That’s when they do it.'],
      ['Beach. Or bath. Or a mistake.', 'It winked. It hasn’t got eyes.'],
      ['Office, with a chance of rain.', 'He used to work here. On the till. Nobody noticed.'],
      ['Sport! From a distance.', 'Strike a pose. No, a different — oh, very good.'],
    ];
    m.at({ scale: o.s }, () => {
      m.part('gold', (t) => drum(t, 0, 0, 0, 0.04, 0.27, 18, 0.012), shiny);
      m.toy(
        {
          name: [
            'dummy in a coat',
            'dummy in a gown',
            'dummy for the beach',
            'dummy for the office',
            'dummy for games',
          ][o.wear]!,
          sound: 'creak',
          says: says[o.wear]!,
        },
        () =>
          m.move(
            { k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: o.wear % 2 ? 0.75 : -0.7, time: 0.22 },
            () =>
              m.move(
                { k: 'open', axis: [0, 0, 1], at: [0, 0.75, 0], by: o.wear % 2 ? 0.12 : -0.12, time: 0.22 },
                () => {
                  const skinned = (f: (t: number[]) => void) => m.part('ivory', f, { gloss: 0.7 });
                  skinned((t) => {
                    ball(t, 0, 1.58, -0.01, 0.13, 1.25, 12, 8);
                    pipe(t, [v(0, 1.3, 0), v(0, 1.45, 0)], 0.05, 8);
                    lathe(
                      t,
                      [
                        p(0.13, 0.72),
                        p(0.17, 0.82),
                        p(0.12, 1.0),
                        p(0.18, 1.2),
                        p(0.16, 1.32),
                        p(0.05, 1.37),
                      ],
                      12,
                    );
                    for (const s of [-1, 1]) {
                      pipe(
                        t,
                        [v(s * 0.08, 0.76, 0), v(s * 0.1, 0.42, -0.03), v(s * 0.1, 0.1, 0.01)],
                        [0.085, 0.06, 0.045],
                        7,
                      );
                      ball(t, s * 0.1, 0.08, -0.04, 0.055, 0.7, 7, 4);
                    }
                  });
                  if (o.wear === 0) {
                    // A coat big enough for the autumn itself.
                    m.part(
                      'tomato',
                      (t) =>
                        lathe(
                          t,
                          [p(0.44, 0.34), p(0.36, 0.7), p(0.23, 1.02), p(0.24, 1.26), p(0.12, 1.4)],
                          14,
                        ),
                      { gloss: 0.1 },
                    );
                    m.part(
                      'butter',
                      (t) => {
                        hoop(t, 0, 0.36, 0, 0.43, 0.06, 16, 6);
                        hoop(t, 0, 1.38, 0, 0.13, 0.07, 12, 6);
                      },
                      { gloss: 0 },
                    );
                    m.part(
                      'ink',
                      (t) => {
                        for (let i = 0; i < 3; i++)
                          ball(t, 0, 0.68 + i * 0.2, -0.37 + i * 0.06, 0.035, 1, 7, 4);
                      },
                      shiny,
                    );
                    m.part('navy', (t) => drum(t, 0, 0, 1.68, 1.72, 0.3, 16, 0.01), { gloss: 0.2 });
                    m.part('navy', (t) => drum(t, 0, 0, 1.7, 1.86, 0.14, 14, 0.03), { gloss: 0.2 });
                    arm(m, 1, 1.9, 0.12, 'tomato');
                    arm(m, -1, 0.5, 0.16, 'tomato');
                  } else if (o.wear === 1) {
                    const line = [p(0.62, 0.05), p(0.5, 0.3), p(0.3, 0.72), p(0.15, 1.0)];
                    for (const odd of [0, 1])
                      m.part(odd ? 'teal' : 'verdigris', (t) => gores(t, line, 16, odd), { gloss: 0.6 });
                    m.part('teal', (t) => lathe(t, [p(0.15, 0.98), p(0.2, 1.2), p(0.17, 1.27)], 12), {
                      gloss: 0.6,
                    });
                    m.part(
                      'gold',
                      (t) => {
                        hoop(t, 0, 1.0, 0, 0.15, 0.025, 14, 5);
                        for (let i = 0; i < 7; i++)
                          ball(t, cos((i / 7) * TAU) * 0.13, 1.35, sin((i / 7) * TAU) * 0.13, 0.03, 1, 6, 4);
                      },
                      shiny,
                    );
                    // On her head: fruit. A swan was asked, and said no.
                    for (const [c, x, y, z, r] of [
                      ['tomato', 0.06, 1.77, -0.03, 0.09],
                      ['leaf', -0.08, 1.75, 0.03, 0.08],
                      ['marigold', 0.01, 1.76, 0.08, 0.085],
                      ['plum', 0.0, 1.87, 0.01, 0.075],
                    ] as const)
                      m.part(c, (t) => ball(t, x, y, z, r, 1, 9, 6), { gloss: 0.7 });
                    arm(m, 1, 0.7, 0.14, null);
                    arm(m, -1, 2.2, 0.1, null);
                  } else if (o.wear === 2) {
                    m.part(
                      'sunflower',
                      (t) =>
                        lathe(
                          t,
                          [p(0.15, 0.72), p(0.19, 0.82), p(0.14, 1.0), p(0.19, 1.2), p(0.17, 1.28)],
                          12,
                        ),
                      { gloss: 0.4 },
                    );
                    for (const odd of [0, 1])
                      m.part(
                        odd ? 'snow' : 'tomato',
                        (t) => {
                          for (let i = odd; i < 12; i += 2) {
                            const a = (k: number) =>
                              v(cos(((i + k) / 12) * TAU) * 0.33, 0.86, sin(((i + k) / 12) * TAU) * 0.33);
                            pipe(t, [a(0), a(0.5), a(1)], 0.12, 8);
                          }
                        },
                        shiny,
                      );
                    m.part(
                      'leaf',
                      (t) => {
                        for (const s of [-1, 1])
                          soft(t, s * 0.12 - 0.09, s * 0.12 + 0.09, 0.04, 0.09, -0.4, 0.03, 0.02);
                      },
                      { gloss: 0.7 },
                    );
                    m.part(
                      'pool',
                      (t) => {
                        for (const s of [-1, 1]) ball(t, s * 0.06, 1.62, -0.125, 0.055, 1, 8, 5);
                        pipe(t, [v(0.14, 1.5, -0.08), v(0.19, 1.62, -0.04), v(0.17, 1.95, 0)], 0.022, 6);
                      },
                      shiny,
                    );
                    arm(m, 1, 2.5, 0.08, null);
                    arm(m, -1, 1.3, 0.12, null);
                  } else if (o.wear === 3) {
                    m.part(
                      'navy',
                      (t) => {
                        lathe(
                          t,
                          [p(0.27, 0.66), p(0.22, 0.9), p(0.23, 1.2), p(0.19, 1.34), p(0.08, 1.4)],
                          12,
                        );
                        for (const s of [-1, 1])
                          pipe(t, [v(s * 0.09, 0.74, 0), v(s * 0.1, 0.12, 0)], [0.12, 0.1], 9);
                      },
                      { gloss: 0.2 },
                    );
                    m.part('snow', (t) =>
                      board(t, [p(-0.08, 1.36), p(0.08, 1.36), p(0, 0.98)], -0.235, 0.03),
                    );
                    m.part(
                      'tomato',
                      (t) =>
                        board(
                          t,
                          [p(-0.03, 1.32), p(0.03, 1.32), p(0.045, 1.08), p(0, 1.0), p(-0.045, 1.08)],
                          -0.255,
                          0.03,
                        ),
                      { gloss: 0.4 },
                    );
                    arm(m, 1, 1.5, 0.1, 'navy', () =>
                      m.part(
                        'waffle',
                        (t) => {
                          soft(t, -0.2, 0.2, -0.32, -0.05, -0.05, 0.05, 0.03);
                          pipe(t, bend([-0.06, -0.05, 0], [0, 0.03, 0], [0.06, -0.05, 0], 4), 0.015, 5);
                        },
                        { gloss: 0.5 },
                      ),
                    );
                    arm(m, -1, 0.35, 0.12, 'navy');
                  } else {
                    m.part(
                      'leaf',
                      (t) => {
                        lathe(
                          t,
                          [p(0.24, 0.74), p(0.21, 0.95), p(0.22, 1.2), p(0.18, 1.33), p(0.07, 1.39)],
                          12,
                        );
                      },
                      { gloss: 0.3 },
                    );
                    m.part(
                      'snow',
                      (t) => {
                        for (const y of [0.86, 1.02]) hoop(t, 0, y, 0, 0.222, 0.025, 14, 4);
                        for (const s of [-1, 1])
                          pipe(t, [v(s * 0.09, 0.78, 0), v(s * 0.1, 0.56, -0.01)], [0.12, 0.11], 9);
                      },
                      { gloss: 0.3 },
                    );
                    m.part('tomato', (t) => hoop(t, 0, 1.64, 0, 0.13, 0.03, 12, 5), { gloss: 0.2 });
                    arm(m, 1, 2.2, 0.1, null, () => {
                      m.part(
                        'marigold',
                        (t) => {
                          pipe(t, [v(0, 0.05, 0), v(0, -0.22, 0)], 0.022, 5);
                          const q = Array.from({ length: 13 }, (_, i) =>
                            v(cos((i / 12) * TAU) * 0.13, -0.38 + sin((i / 12) * TAU) * 0.17, 0),
                          );
                          pipe(t, q, 0.02, 5);
                        },
                        shiny,
                      );
                      m.part('snow', (t) => {
                        for (let i = -1; i < 2; i++) {
                          box(t, i * 0.06 - 0.005, i * 0.06 + 0.005, -0.53, -0.23, -0.004, 0.004);
                          box(t, -0.12, 0.12, -0.385 + i * 0.08, -0.375 + i * 0.08, -0.004, 0.004);
                        }
                      });
                    });
                    arm(m, -1, 0.9, 0.14, null);
                  }
                },
              ),
          ),
      );
      m.at({ at: [0.2, 0.05, -0.26], tip: 8 }, () => tagOn(m, 0.17, 3));
    });
  },
});

/** The runway: white, lit along its edges, with a round end to turn on. */
export const runway = piece({
  id: 'in_c113_2_runway',
  name: 'Runway',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Length', 6.6, 2, 12, 0.1),
    d: size('Width', 1.5, 0.9, 3, 0.1),
    h: size('Height', 0.28, 0.1, 0.3, 0.02),
    skin: skin('snow'),
  },
  build(o, m) {
    const [x, r, h] = [o.w / 2, o.d / 2, o.h];
    m.part(
      o.skin,
      (t) => {
        const q = [
          p(-x, -r),
          p(x - r, -r),
          ...Array.from({ length: 13 }, (_, i) =>
            p(x - r + sin((i / 12) * 3.14159) * r * 1.0, -cos((i / 12) * 3.14159) * r),
          ),
          p(-x, r),
        ];
        const n = q.length;
        for (let i = 1; i + 1 < n; i++)
          t.push(q[0]![0], h, q[0]![1], q[i + 1]![0], h, q[i + 1]![1], q[i]![0], h, q[i]![1]);
        for (let i = 0; i < n; i++) {
          const [a, b] = [q[i]!, q[(i + 1) % n]!];
          t.push(a[0], 0, a[1], b[0], h, b[1], b[0], 0, b[1], a[0], 0, a[1], a[0], h, a[1], b[0], h, b[1]);
        }
      },
      { gloss: 0.9, crease: 20 },
    );
    m.toy(
      {
        name: 'runway lights',
        on: true,
        sound: 'click',
        says: ['Walk as if you’d left the oven on. That’s it.', 'Shoulders back. No, yours.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            const n = Math.floor((o.w - r) / 0.34);
            for (let i = 0; i < n; i++)
              for (const s of [-1, 1]) ball(t, -x + 0.2 + i * 0.34, h, s * (r - 0.09), 0.045, 0.7, 6, 3);
            for (let i = 1; i < 8; i++)
              ball(
                t,
                x - r + sin((i / 8) * 3.14159) * (r - 0.09),
                h,
                -cos((i / 8) * 3.14159) * (r - 0.09),
                0.045,
                0.7,
                6,
                3,
              );
          },
          { glow: 1.4, casts: false },
        );
        m.lamp([0, 1.6, -0.6], 'bulb', 0.9, 4.5);
      },
    );
    m.step(-x, x - r * 0.4, -r, r, h);
  },
});

/** The escalator. It goes up. Everything else is a matter of opinion. */
export const escalator = piece({
  id: 'in_c113_2_escalator',
  name: 'Escalator',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Goes up', 2, 1, 3, 0.1), d: size('Width', 1, 0.8, 1.6, 0.1), skin: skin('teal') },
  build(o, m) {
    const n = Math.round(o.h / 0.25);
    const [rise, run, z] = [o.h / n, 0.36, o.d / 2];
    const L = n * run;
    const X = (i: number) => -L / 2 + i * run;
    const rail = (y: number) => [
      v(X(0) - 0.5, y + 0.02, 0),
      v(X(0), y + 0.05, 0),
      v(X(n), o.h + y, 0),
      v(X(n) + 0.45, o.h + y, 0),
    ];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          const q = [
            p(X(0) - 0.45, 0),
            p(X(n) + 0.4, 0),
            p(X(n) + 0.4, o.h + 0.28),
            p(X(n), o.h + 0.28),
            p(X(0), 0.3),
            p(X(0) - 0.45, 0.3),
          ];
          board(t, q, s * (z + 0.05) - 0.05, 0.1, 0.01);
        }
      },
      { gloss: 0.5, crease: 20 },
    );
    m.part(
      'ice',
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [
              p(X(0) - 0.45, 0.3),
              p(X(0), 0.3),
              p(X(n), o.h + 0.28),
              p(X(n) + 0.4, o.h + 0.28),
              p(X(n) + 0.4, o.h + 0.85),
              p(X(n), o.h + 0.85),
              p(X(0), 0.88),
              p(X(0) - 0.45, 0.85),
            ],
            s * (z + 0.05) - 0.008,
            0.016,
          );
      },
      { clear: true, gloss: 1 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            rail(0.86).map(([a, b]) => v(a, b, s * (z + 0.05))),
            0.05,
            6,
          );
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'escalator',
        on: true,
        sound: 'belt',
        says: [
          'It’s only the up one. The down one is stairs. The stairs are the up one, stopped.',
          'Stand on the right. Shop on the left.',
          'He’s been on it since we opened. He can’t find the end.',
        ],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            box(t, X(0) - 0.45, X(0), 0, 0.02, -z, z);
            box(t, X(n), X(n) + 0.4, o.h - 0.02, o.h, -z, z);
          },
          shiny,
        );
        for (let i = 0; i < n; i++)
          m.move({ k: 'ride', way: [run, rise, 0], every: 0.7, phase: 0 }, () => {
            m.part(
              'gunmetal',
              (t) => box(t, X(i), X(i) + run, Math.max(0, i * rise - 0.02), (i + 1) * rise - 0.01, -z, z),
              { gloss: 0.5, crease: 0 },
            );
            m.part(
              'sunflower',
              (t) =>
                box(t, X(i) - 0.004, X(i) + 0.035, (i + 1) * rise - 0.035, (i + 1) * rise - 0.004, -z, z),
              flat,
            );
          });
      },
    );
    for (let i = 0; i < n; i++) m.step(X(i), X(i) + run + 0.02, -z, z, (i + 1) * rise);
    m.step(X(n), X(n) + 0.5, -z, z, o.h);
    for (const s of [-1, 1])
      m.solid(X(0) - 0.45, X(n) + 0.4, s * (z + 0.05) - 0.05, s * (z + 0.05) + 0.05, o.h + 0.8);
  },
});

/** The sock. */
export const sock = piece({
  id: 'in_c113_2_sock',
  name: 'The sock',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.1, 0.6, 2, 0.1), skin: skin('red') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'ivory',
        (t) => {
          drum(t, 0, 0, 0, 0.12, 0.6, 26, 0.03);
          drum(t, 0, 0, 0.12, 0.24, 0.48, 24, 0.03);
          lathe(t, [p(0.3, 0.24), p(0.2, 0.34), p(0.17, 0.72), p(0.28, 0.82), p(0.3, 0.9), p(0, 0.9)], 16);
        },
        { gloss: 0.6 },
      );
      m.part(
        'gold',
        (t) => {
          hoop(t, 0, 0.12, 0, 0.59, 0.025, 26, 5);
          hoop(t, 0, 0.86, 0, 0.3, 0.025, 18, 5);
          for (let i = 0; i < 12; i++) {
            // Rays, as round anything holy or on offer.
            const a = (i / 12) * TAU;
            const r = i % 2 ? 0.62 : 0.76;
            pipe(
              t,
              [v(cos(a) * 0.42, 1.42 + sin(a) * 0.42, 0.2), v(cos(a) * r, 1.42 + sin(a) * r, 0.2)],
              [0.028, 0.006],
              5,
            );
          }
          const q = Array.from({ length: 25 }, (_, i) =>
            v(cos((i / 24) * TAU) * 0.4, 1.42 + sin((i / 24) * TAU) * 0.4, 0.2),
          );
          pipe(t, q, 0.025, 5);
        },
        shiny,
      );
      m.part('wine', (t) => soft(t, -0.22, 0.22, 0.88, 0.99, -0.22, 0.22, 0.05), { gloss: 0.1 });
      m.toy(
        {
          name: 'sock',
          kind: 'once',
          secs: 4,
          sound: 'gong',
          says: [
            'The sock.',
            'We don’t have the other one. Nobody does. That’s the price.',
            'People have proposed in front of it.',
            'You may look at it with one eye.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => {
            const body = (t: number[]) =>
              pipe(
                t,
                [
                  v(0.03, 1.75, 0),
                  v(0.03, 1.4, 0),
                  v(0.02, 1.24, -0.02),
                  v(-0.03, 1.13, -0.08),
                  v(-0.1, 1.1, -0.2),
                  v(-0.12, 1.1, -0.28),
                ],
                [0.105, 0.1, 0.105, 0.11, 0.1, 0.07],
                10,
              );
            m.part(o.skin, body, { gloss: 0.1 });
            m.part(
              'snow',
              (t) => {
                drum(t, 0.03, 0, 1.66, 1.78, 0.118, 12, 0.02);
                for (const y of [1.38, 1.52]) drum(t, 0.03, 0, y, y + 0.05, 0.108, 12, 0);
              },
              { gloss: 0.1 },
            );
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0.03, 1.17, 0.045, 0.085, 1, 9, 5);
                ball(t, -0.12, 1.1, -0.29, 0.07, 1, 9, 5);
              },
              { gloss: 0.1 },
            );
          });
          m.lamp([0, 2, -0.8], 'bulb', 1.8, 3.4);
        },
      );
      for (const s of [-1, 1])
        m.at({ at: [s * 0.72, 0, -0.42] }, () => {
          m.part(
            'gold',
            (t) => {
              drum(t, 0, 0, 0, 0.05, 0.13, 12, 0.015);
              pipe(t, [v(0, 0.04, 0), v(0, 0.75, 0)], 0.028, 7);
              ball(t, 0, 0.8, 0, 0.06, 1, 8, 5);
            },
            shiny,
          );
        });
      m.part(
        'red',
        (t) => pipe(t, bend([-0.72, 0.72, -0.42], [0, 0.32, -0.62], [0.72, 0.72, -0.42], 7), 0.035, 6),
        { gloss: 0.1 },
      );
    });
  },
});

/** The camera at the end of it all. */
export const camera = piece({
  id: 'in_c113_2_camera',
  name: 'Camera with a flash',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ink') },
  build(o, m) {
    m.part(
      'birch',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(t, [v(0, 1.1, 0), v(cos(i * 2.09 + 0.5) * 0.36, 0, sin(i * 2.09 + 0.5) * 0.36)], 0.03, 5);
      },
      { gloss: 0.4 },
    );
    m.part(o.skin, (t) => soft(t, -0.17, 0.17, 1.08, 1.4, -0.02, 0.26, 0.03), { gloss: 0.5 });
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(
            t,
            -0.15 + i * 0.015,
            0.15 - i * 0.015,
            1.1 + i * 0.012,
            1.38 - i * 0.012,
            -0.1 - i * 0.07,
            -0.04 - i * 0.07,
            0.01,
          );
      },
      { gloss: 0.3 },
    );
    m.at({ at: [0, 1.24, -0.3], lean: -90 }, () =>
      m.part('gold', (t) => drum(t, 0, 0, 0, 0.12, 0.09, 14, 0.015), shiny),
    );
    m.toy(
      {
        name: 'camera',
        kind: 'once',
        secs: 0.9,
        sound: 'click',
        says: [
          'Hold it! … You weren’t holding it.',
          'Lovely. Now one where you’re awake.',
          'That one’s all thumb. It’s our best yet.',
        ],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            pipe(t, [v(0.24, 1.3, 0.1), v(0.24, 1.6, 0.05)], 0.018, 5);
            pipe(t, [v(0.24, 1.62, 0.05), v(0.24, 1.66, -0.06)], [0.06, 0.16], 12);
          },
          shiny,
        );
        m.move({ k: 'flicker', at: [0.24, 1.68, -0.08], by: 0, rate: 3 }, () =>
          appears(m, [0.24, 1.68, -0.08], () =>
            m.part('snow', (t) => ball(t, 0.24, 1.68, -0.1, 0.2, 1, 10, 6), { glow: 2, casts: false }),
          ),
        );
        m.lamp([0.2, 1.7, -0.6], 'snow', 4, 7);
      },
    );
    m.place([0, 0, 0.62], 'work', 'work');
  },
});

/** Where you find out. The jumper is winning. */
export const cubicle = piece({
  id: 'in_c113_2_cubicle',
  name: 'Changing room',
  shelf: 'shop',
  zero: 'back',
  params: {
    w: size('Width', 1.3, 1, 2, 0.1),
    skin: skin('honey'),
    curtain: skin('teal', 'Curtain'),
    jumper: skin('tomato', 'Jumper'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * x - 0.04, s * x + 0.04, 0, 2.2, -1, 0, 0.015);
        const q = [
          p(-x - 0.08, 2.1),
          p(x + 0.08, 2.1),
          ...Array.from({ length: 9 }, (_, i) =>
            p(cos((i / 8) * 3.14159) * (x + 0.08), 2.3 + sin((i / 8) * 3.14159) * 0.3),
          ),
        ];
        board(t, q, -1.06, 0.1, 0.01);
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(-x, 2.02, -0.92), v(x, 2.02, -0.92)], 0.025, 6);
        board(t, star(5, 0.12, 0.05, 0, 2.36), -1.09, 0.04);
      },
      shiny,
    );
    m.toy(
      {
        name: 'changing room',
        sound: 'swish',
        says: [
          'Occupied. It’s — is it on? Is it on?',
          'The jumper’s winning.',
          'One moment! Two. Bring sandwiches.',
        ],
      },
      () => {
        m.at({ at: [0, 0, -0.42] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.12, every: 0.5 }, () => {
            someone(
              m,
              { face: { skin: 1, hair: 2, cut: 0, hat: 0, shirt: 0, glasses: false }, age: 30, wear: 'none' },
              { armL: [-172, -14], armR: [-172, 14] },
              true,
            );
            m.part(
              o.jumper,
              (t) => {
                lathe(
                  t,
                  [p(0.28, 0.78), p(0.31, 1.0), p(0.3, 1.32), p(0.18, 1.55), p(0.1, 1.62), p(0, 1.6)],
                  12,
                );
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.2, 1.3, 0), v(s * 0.36, 1.62, -0.04), v(s * 0.24, 1.9, -0.05)],
                    [0.13, 0.11, 0.1],
                    8,
                  );
              },
              { gloss: 0 },
            );
            m.part(
              'snow',
              (t) => {
                for (const y of [0.92, 1.08]) hoop(t, 0, y, 0, 0.305, 0.022, 14, 4);
              },
              { gloss: 0 },
            );
          }),
        );
        for (let i = 0; i < 6; i++) {
          const u = -x + 0.1 + (i + 0.5) * ((o.w - 0.2) / 6);
          m.move({ k: 'open', way: [x - 0.12 - i * 0.02 - u, 0, 0], time: 0.3 }, () =>
            m.part(
              o.curtain,
              (t) =>
                pipe(t, [v(u, 2.02, -0.92), v(u, 1.2, -0.94), v(u, 0.3, -0.92)], [0.09, 0.105, 0.115], 7),
              { gloss: 0.1 },
            ),
          );
        }
      },
    );
    m.solid(-x, x, -1, 0, 2.2);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C113-2',
  name: 'Three-arch emporium',
  w: 11.6,
  d: 7,
  h: 4.4,
  floor: 'tiles',
  paper: 'plain',
  paint: {
    floor: 'icing',
    floor2: 'flamingo',
    wall: 'honey',
    trim: 'cream',
    wood: 'birch',
    one: 'teal',
    two: 'red',
    three: 'gold',
  },
  says: [
    'It’s you. It’s so you. It’s got your arms and everything.',
    'That one was facing the other way. I’m nearly sure.',
    'Have you seen the sock? Shh. Have you, though?',
    'We don’t do sizes. We do hopes.',
    'This season it’s hats. Next season it’s also hats.',
    'Up for shoes. Down for the same shoes.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3, w: 1.8, h: 2.8, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2, w: 4.4, h: 2, up: 0.7, bars: 'none' },
    { kind: 'window', wall: 'back', along: -3.6, w: 2.2, h: 2.2, up: 1.75, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0, w: 2.2, h: 3.2, up: 0.75, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 3.6, w: 2.2, h: 3.2, up: 0.75, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    // Up the escalator, to it.
    {
      p: 'in_platform',
      at: [4.55, 0, 3.45],
      o: { w: 2.4, d: 1.8, h: 2, up: 'nothing', gate: 'right', skin: 'teal', fence: 'gold' },
    },
    { p: 'in_c113_2_sock', at: [4.55, 2, 2.65], deg: 16, o: { s: 1 } },
    { p: 'in_c113_2_escalator', at: [1.45, 0, 2.55], o: { h: 2, d: 0.9, skin: 'teal' } },
    // The show.
    { p: 'in_c113_2_runway', at: [-0.6, 0, -0.35], o: { w: 7, d: 1.5 } },
    { p: 'in_c113_2_poser', at: [2.2, 0.28, -0.35], deg: -10, o: { wear: 1 } },
    { p: 'in_c113_2_poser', at: [0.6, 0.28, -0.25], deg: 14, o: { wear: 2 } },
    { p: 'in_c113_2_poser', at: [-1.0, 0.28, -0.35], deg: -14, o: { wear: 0 } },
    { p: 'in_c113_2_poser', at: [-2.6, 0.28, -0.25], deg: 16, o: { wear: 3 } },
    { p: 'in_c113_2_camera', at: [4.1, 0, -0.9], deg: 78 },
    { p: 'in_chair', at: [1.3, 0, -2.2], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_chair', at: [0.4, 0, -2.2], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_chair', at: [-0.5, 0, -2.2], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    // Shopping.
    { p: 'in_c113_2_cubicle', wall: ['back', 4.6], o: { w: 1.4, jumper: 'plum' } },
    { p: 'in_rail', at: [-2.9, 0, 2.6], deg: 10, o: { w: 1.8, of: 'dresses' } },
    { p: 'in_rail', at: [-1.05, 0, 2.75], deg: -4, o: { w: 1.5, of: 'coats' } },
    { p: 'in_till', at: [-4.25, 0, -1.75], deg: -30, o: { w: 1.5, skin: 'teal', front: 'dots' } },
    { p: 'in_pendant', at: [-3.6, 0, 1], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
    { p: 'in_pendant', at: [0, 0, 1], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
  ],
};
export default room;
