import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomSound } from '../../../../inside/sounds';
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
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cup, catSitting } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  glass,
  TAU,
  SIDES,
  egg,
  plate,
  loop,
  mat,
  appears,
  someone,
  disc,
  eyes,
  townie,
} from './_works-three';

/** The soap works: the bath has run over, and the bubbles have got hold of things. */

const wet = { gloss: 1 };

/** Foam: a heap of white, `r` across, `n` handfuls. */
function foam(t: Tris, r: number, n: number, y = 0, seed = 0, flatness = 0.62): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const k = Math.sqrt((i + 0.4) / n);
    ball(
      t,
      cos(a) * k * r,
      y + r * 0.42 * (1 - k * k) + 0.02,
      sin(a) * k * r * 0.8,
      r * (0.4 - k * 0.14),
      flatness + 0.25,
      9,
      5,
    );
  }
}

/** A rubber duck with a bill, `s` across. */
function duck(m: RoomMaker, s: number, c = 'sunflower'): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        egg(t, 0, 0.24, 0.04, 0.27, 0.24, 0.36, 13, 8);
        ball(t, 0, 0.6, -0.13, 0.21, 0.98, 13, 8);
        pipe(t, [v(0, 0.3, 0.28), v(0, 0.44, 0.44), v(0, 0.52, 0.5)], [0.13, 0.08, 0.02], 7);
      },
      wet,
    );
    m.part('marigold', (t) => egg(t, 0, 0.55, -0.34, 0.11, 0.035, 0.11, 9, 4), wet);
    eyes(m, 0, 0.67, -0.285, 0.085, 0.045);
  });
}

type Thing = 'duck' | 'hat' | 'fish' | 'manager' | 'sock';
/** A bubble with something in it. Tapped, it is gone, and what was in it comes down. */
export const bubble = piece({
  id: 'in_i212_3_bubble',
  name: 'Bubble with something in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 0.5, 0.2, 1.4, 0.05),
    up: size('How high', 1.8, 0.6, 3.2, 0.05),
    of: pick('In it', ['duck', 'hat', 'fish', 'manager', 'sock'], 'duck'),
    low: size('How far down it lands', 0, 0, 1.2, 0.05),
    late: size('Out of step', 0, 0, 1, 0.1),
  },
  build(o, m) {
    const { r, up } = o;
    const of = o.of as Thing;
    const says: Record<Thing, string[]> = {
      duck: ['Pop. Quack.', 'It had been in there since Easter.'],
      hat: ['Pop. Whose hat? Nobody’s hat.', 'It went up on a windy day in here. Don’t ask.'],
      fish: ['Pop. Back in the bucket. Splash.', 'She likes the view.'],
      manager: [
        'Pop. “Ah. Good morning, everybody.”',
        'He says he can see the whole floor from up there.',
        'He’s in a meeting. It’s a round one.',
      ],
      sock: ['Pop. So that’s where it was.', 'Every works has one. We float ours.'],
    };
    const sounds: Record<Thing, RoomSound> = {
      duck: 'quack',
      hat: 'pop',
      fish: 'splash',
      manager: 'pop',
      sock: 'pop',
    };
    m.move({ k: 'bob', way: [0.06, 0.16, 0], every: 4.6, phase: o.late }, () => {
      m.toy(
        {
          name: of === 'manager' ? 'the manager' : `bubble with a ${of}`,
          on: true,
          sound: sounds[of],
          says: says[of],
          note: of === 'manager' ? -7 : 0,
        },
        () => {
          appears(m, [0, up, 0], () => {
            m.part('ice', (t) => ball(t, 0, up, 0, r, 1, 20, 12), glass);
            m.part(
              'paper',
              (t) => {
                egg(t, r * 0.42, up + r * 0.5, -r * 0.72, r * 0.13, r * 0.18, r * 0.05, 8, 5);
                egg(t, r * 0.6, up + r * 0.22, -r * 0.76, r * 0.05, r * 0.07, r * 0.03, 6, 4);
              },
              lit,
            );
            m.part(
              'icing',
              (t) => {
                const way: V3[] = [];
                for (let i = 0; i <= 8; i++) {
                  const a = 3.5 + i * 0.16;
                  way.push(v(cos(a) * r * 0.86, up + sin(a) * r * 0.86, -r * 0.42));
                }
                pipe(t, way, r * 0.03, 4);
              },
              { ...lit, glow: 0.7 },
            );
          });
          m.move({ k: 'open', way: [0, up - r * 0.55 - o.low, 0] }, () =>
            m.at({ at: [0, o.low, 0] }, () => {
              if (of === 'duck') duck(m, r * 1.05);
              else if (of === 'hat') {
                m.part(
                  'ink',
                  (t) => {
                    drum(t, 0, 0, 0, 0.035, r * 0.62, 20, 0.01);
                    drum(t, 0, 0, 0.03, r * 0.78, r * 0.36, 18, 0.03, r * 0.4);
                  },
                  wet,
                );
                m.part('tomato', (t) => lathe(t, [p(r * 0.372, 0.05), p(r * 0.378, 0.17)], 18), flat);
              } else if (of === 'sock') {
                m.part(
                  'tomato',
                  (t) =>
                    pipe(
                      t,
                      [
                        v(0, r * 1.0, 0.05),
                        v(0, r * 0.45, 0.05),
                        v(0, r * 0.2, -0.02),
                        v(0, r * 0.14, -r * 0.5),
                      ],
                      [r * 0.2, r * 0.2, r * 0.21, r * 0.17],
                      9,
                    ),
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    pipe(t, [v(0, r * 1.02, 0.05), v(0, r * 0.86, 0.05)], r * 0.225, 9);
                    pipe(t, [v(0, r * 0.66, 0.05), v(0, r * 0.55, 0.05)], r * 0.212, 9);
                  },
                  matt,
                );
              } else if (of === 'fish') {
                m.at({ at: [0, r * 0.45, 0], deg: 25 }, () => {
                  m.part(
                    'marigold',
                    (t) => {
                      egg(t, 0, 0, 0, r * 0.45, r * 0.3, r * 0.2, 12, 7);
                      board(
                        t,
                        [p(-r * 0.36, 0), p(-r * 0.72, r * 0.3), p(-r * 0.62, 0), p(-r * 0.72, -r * 0.3)],
                        -0.02,
                        0.04,
                        0.008,
                      );
                      board(
                        t,
                        [p(-r * 0.1, r * 0.24), p(r * 0.14, r * 0.26), p(-r * 0.16, r * 0.46)],
                        -0.015,
                        0.03,
                      );
                    },
                    wet,
                  );
                  m.part('snow', (t) => ball(t, r * 0.26, r * 0.08, -r * 0.14, r * 0.09, 1, 8, 5), wet);
                  m.part('ink', (t) => ball(t, r * 0.28, r * 0.08, -r * 0.205, r * 0.05, 1, 6, 4), wet);
                });
              } else {
                // Seated, as he was when it came by: desk, tie, cup of tea and all.
                m.at({ at: [0, -0.36, 0.12] }, () => {
                  someone(m, townie(4, 'none', 52), {
                    armL: [66, 6],
                    armR: [66, -6],
                    legL: [82, 5],
                    legR: [82, -5],
                  });
                  m.part(
                    'tomato',
                    (t) =>
                      board(
                        t,
                        [p(-0.03, 0.97), p(0.03, 0.97), p(0.055, 0.68), p(0, 0.6), p(-0.055, 0.68)],
                        -0.236,
                        0.02,
                        0.004,
                      ),
                    satin,
                  );
                  m.part('oak', (t) => soft(t, -0.4, 0.4, 0.66, 0.71, -0.62, -0.26, 0.015), satin);
                  m.part(
                    'paper',
                    (t) => {
                      mat(t, -0.02, 0.24, -0.56, -0.34, 0.716);
                    },
                    flat,
                  );
                  m.at({ at: [-0.24, 0.71, -0.44], scale: 1.3 }, () => cup(m, 0, 0, 0, 'teal'));
                });
              }
            }),
          );
        },
      );
    });
  },
});

/** What whoever is popped comes down on. */
export const heap = piece({
  id: 'in_i212_3_heap',
  name: 'A heap of foam',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1, 0.4, 2, 0.05), n: count('Handfuls', 16, 5, 30) },
  build(o, m) {
    m.toy(
      {
        name: 'foam',
        kind: 'once',
        secs: 1.4,
        sound: 'bubbles',
        says: ['Pfff.', 'It’s very clean in here. It’s mostly here.'],
      },
      () =>
        m.move(
          { k: 'flicker', at: [0, 0, 0], by: 0.05, rate: 1.4 },
          () => m.part('paper', (t) => foam(t, o.r, o.n), satin),
          false,
        ),
    );
  },
});

/** The bath: gold feet, a tap that nobody has turned off, and foam over the side. */
export const bath = piece({
  id: 'in_i212_3_bath',
  name: 'The bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 4, 2.4, 6, 0.1), skin: skin('snow') },
  build(o, m) {
    const [a, b, h] = [o.l / 2, o.l * 0.235, 1.15];
    const N = 26;
    const at = (k: number, y: number, i: number): V3 => {
      const q = (i / N) * TAU;
      const [c, s] = [cos(q), sin(q)];
      const f = (u: number) => (u < 0 ? -1 : 1) * (Math.sqrt(Math.abs(u)) * 0.76 + Math.abs(u) * 0.24);
      return v(f(c) * a * k, y + (k > 0.9 ? c * c * 0.14 : 0), f(s) * b * k);
    };
    const rows: [number, number][] = [
      [0.6, 0.24],
      [0.8, 0.3],
      [0.9, 0.55],
      [0.97, h - 0.08],
      [1.05, h],
      [1.05, h + 0.07],
      [0.95, h + 0.05],
      [0.9, h - 0.2],
    ];
    m.part(
      o.skin,
      (t) => {
        for (let j = 0; j + 1 < rows.length; j++)
          for (let i = 0; i < N; i++) {
            const q = [
              at(...rows[j]!, i),
              at(...rows[j + 1]!, i),
              at(...rows[j + 1]!, i + 1),
              at(...rows[j]!, i + 1),
            ];
            const z = (i + 0.5) / N;
            const out = j < 5 ? 1 : -1;
            facing(t, q, [cos(z * TAU) * out, j === 0 ? -2 : j === 5 ? 2 : 0.05, sin(z * TAU) * out]);
          }
      },
      wet,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of SIDES)
          for (const z of SIDES) {
            pipe(
              t,
              bend(
                [x * a * 0.62, 0.34, z * b * 0.62],
                [x * a * 0.8, 0.3, z * b * 0.9],
                [x * a * 0.72, 0.05, z * b * 0.84],
                4,
              ),
              [0.13, 0.11, 0.07, 0.08, 0.1],
              7,
            );
            ball(t, x * a * 0.73, 0.07, z * b * 0.88, 0.12, 0.6, 8, 4);
          }
        // The tap, at the end.
        pipe(
          t,
          [
            v(-a * 0.86, h, 0),
            v(-a * 0.86, h + 0.62, 0),
            v(-a * 0.8, h + 0.75, 0),
            v(-a * 0.62, h + 0.75, 0),
            v(-a * 0.58, h + 0.6, 0),
          ],
          0.075,
          8,
        );
        for (const z of SIDES) {
          pipe(t, [v(-a * 0.88, h, z * 0.32), v(-a * 0.88, h + 0.3, z * 0.32)], 0.05, 7);
          for (const d of [0, 1])
            pipe(
              t,
              d
                ? [v(-a * 0.88 - 0.12, h + 0.32, z * 0.32), v(-a * 0.88 + 0.12, h + 0.32, z * 0.32)]
                : [v(-a * 0.88, h + 0.32, z * 0.32 - 0.12), v(-a * 0.88, h + 0.32, z * 0.32 + 0.12)],
              0.034,
              6,
            );
        }
      },
      shiny,
    );
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const q = i * 2.4;
          const k = Math.sqrt((i + 0.5) / 26);
          ball(
            t,
            cos(q) * k * a * 0.8,
            h - 0.04 + (1 - k) * 0.2 + (i % 3) * 0.05,
            sin(q) * k * b * 0.78,
            0.24 + (i % 4) * 0.045,
            0.85,
            9,
            5,
          );
        }
        // Over the side it goes.
        for (const [x, y, z, r] of [
          [0.5, h, -b * 1.0, 0.26],
          [0.62, 0.82, -b * 1.12, 0.22],
          [0.42, 0.62, -b * 1.1, 0.18],
          [0.58, 0.36, -b * 1.12, 0.2],
          [0.4, 0.1, -b * 1.25, 0.26],
          [0.85, 0.08, -b * 1.3, 0.22],
          [0.1, 0.07, -b * 1.36, 0.19],
        ] as const)
          ball(t, x, y, z, r, 0.8, 9, 5);
      },
      satin,
    );
    m.solid(-a, a, -b, b, h + 0.3);
    m.toy(
      {
        name: 'bath tap',
        on: true,
        sound: 'water',
        says: ['It has been running since March.', 'Leave it. The bath gets lonely.'],
      },
      () => {
        m.part(
          'pool',
          (t) => pipe(t, [v(-a * 0.58, h + 0.6, 0), v(-a * 0.57, h + 0.05, 0)], [0.055, 0.045], 7),
          { ...wet, casts: false },
        );
        for (let i = 0; i < 4; i++)
          m.move(
            {
              k: 'flicker',
              at: [-a * 0.2 + i * 0.5, h + 0.3, (i % 2) * 0.4 - 0.2],
              by: 0,
              rate: 0.16 + i * 0.03,
              rise: 1.5,
            },
            () =>
              m.part(
                'ice',
                (t) =>
                  ball(t, -a * 0.2 + i * 0.5, h + 0.3, (i % 2) * 0.4 - 0.2, 0.13 + (i % 3) * 0.04, 1, 10, 6),
                glass,
              ),
          );
      },
    );
    m.at({ at: [a * 0.38, h + 0.16, -0.05], deg: 25 }, () =>
      m.toy(
        {
          name: 'big duck',
          kind: 'once',
          secs: 2,
          sound: 'quack',
          note: -8,
          says: ['QUACK.', 'He’s in charge of the temperature.'],
        },
        () => m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 1 }, () => duck(m, 1.25)),
      ),
    );
    m.place([a * 0.4, 0, -b - 0.95], 'watch', 'stand', 180);
  },
});

/** A rope along the cleanest floor in the city. You will want it. */
export const rope = piece({
  id: 'in_i212_3_rope',
  name: 'A rope to hold on to',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('Posts', 4, 2, 8),
    apart: size('How far apart', 1.3, 0.8, 2, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const x = (i: number) => (i - (o.n - 1) / 2) * o.apart;
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          lathe(
            t,
            [
              p(0, 0),
              p(0.17, 0),
              p(0.15, 0.05),
              p(0.035, 0.08),
              p(0.035, 0.86),
              p(0.065, 0.9),
              p(0.05, 0.98),
              p(0, 1.0),
            ],
            12,
            x(i),
            0,
          );
          m.solidRound(x(i), 0, 0.12, 1);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < o.n; i++)
          pipe(t, bend([x(i), 0.88, 0], [(x(i) + x(i + 1)) / 2, 0.52, 0], [x(i + 1), 0.88, 0], 7), 0.05, 7);
      },
      matt,
    );
  },
});

/** The works' own sport: a bar of soap, a very clean floor, and a cat who did not ask. */
export const curling = piece({
  id: 'in_i212_3_curling',
  name: 'Soap curling',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far', 4.2, 2, 7, 0.1), skin: skin('flamingo'), cat: skin('dalmatian', 'The cat') },
  build(o, m) {
    const l = o.l;
    m.part(
      'paper',
      (t) => {
        mat(t, -l / 2 - 0.3, l / 2 + 0.3, -0.42, 0.42, 0.012);
      },
      { ...flat, gloss: 1 },
    );
    for (const [r, c, y] of [
      [0.4, 'pool', 0.03],
      [0.27, 'paper', 0.048],
      [0.14, 'tomato', 0.066],
    ] as const)
      m.part(c, (t) => disc(t, l / 2 - 0.15, y, 0, r, 22), { ...flat, gloss: 1 });
    m.toy(
      {
        name: 'soap, with a cat on',
        kind: 'once',
        secs: 4,
        sound: 'slide',
        says: ['Wheeeeee.', 'She has never once missed.', 'Again. She says again. She’d never admit it.'],
      },
      () =>
        m.move({ k: 'bob', way: [l - 0.7, 0, 0], every: 4 }, () =>
          m.at({ at: [-l / 2 + 0.55, 0, 0] }, () => {
            m.part(o.skin, (t) => soft(t, -0.44, 0.44, 0.02, 0.3, -0.29, 0.29, 0.13), wet);
            m.part(
              `${o.skin}-`,
              (t) => {
                const q: Tris = [];
                board(q, star(6, 0.13, 0.05, 0, 0.16), -0.298, 0.01);
                t.push(...q);
              },
              flat,
            );
            m.at({ at: [0, 0.29, 0.03], scale: 1.6, deg: 0 }, () => catSitting(m, o.cat));
          }),
        ),
    );
  },
});

/** The wand: what they are all blown with. */
export const wand = piece({
  id: 'in_i212_3_wand',
  name: 'Bubble wand',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.9, 1.6, 3.6, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const R = o.h * 0.25;
    const y = o.h - R;
    m.part(
      'one',
      (t) => lathe(t, [p(0, 0), p(0.55, 0), p(0.6, 0.62), p(0.52, 0.62), p(0.5, 0.46), p(0, 0.46)], 20),
      shiny,
    );
    m.part('ice', (t) => disc(t, 0, 0.5, 0, 0.51, 18), { ...wet, casts: false });
    m.toy(
      {
        name: 'bubble wand',
        on: true,
        sound: 'bubbles',
        says: ['Dip. Blow. Duck.', 'Biggest so far: the canteen.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.09, every: 3.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0, 0.4, 0), v(0, y - R, 0)], 0.06, 8);
              loop(t, 0, y, 0, R, 0.075, 24, 6);
            },
            shiny,
          );
          m.part('ice', (t) => plate(t, 0, y, 0.01, R, 0.015, 22), glass);
        });
        for (let i = 0; i < 6; i++)
          m.move(
            { k: 'ride', way: [1.5 + (i % 3) * 0.5, 1.2 + (i % 2) * 0.5, -0.7], every: 6.5, phase: i / 6 },
            () =>
              m.move({ k: 'bob', way: [0, 0.14, 0], every: 1.7, phase: i * 0.2 }, () =>
                m.part('ice', (t) => ball(t, 0.1, y - 0.1, -0.2, 0.12 + (i % 3) * 0.05, 1, 10, 6), glass),
              ),
          );
      },
    );
  },
});

/** The sign. The duck on it knows. */
export const sign = piece({
  id: 'in_i212_3_sign',
  name: 'Mind the floor',
  shelf: 'work',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      for (const d of [0, 180])
        m.at({ deg: d }, () =>
          m.at({ at: [0, 0, -0.26], lean: 16 }, () => {
            m.part(
              'sunflower',
              (t) => board(t, [p(-0.3, 0), p(0.3, 0), p(0.2, 0.84), p(-0.2, 0.84)], -0.02, 0.03, 0.006),
              satin,
            );
            if (!d)
              m.at({ at: [0.02, 0.44, -0.026], tip: 42 }, () => {
                m.part(
                  'ink',
                  (t) => {
                    board(t, round(14, 0.13, 0, 0, 0.7), -0.008, 0.008);
                    board(t, round(12, 0.08, 0.1, 0.12), -0.008, 0.008);
                    board(t, [p(0.17, 0.14), p(0.26, 0.11), p(0.17, 0.08)], -0.008, 0.008);
                    for (const x of [-0.05, 0.03])
                      board(
                        t,
                        [p(x, -0.07), p(x + 0.02, -0.07), p(x + 0.1, -0.2), p(x + 0.07, -0.21)],
                        -0.008,
                        0.008,
                      );
                  },
                  flat,
                );
              });
          }),
        );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I212-3',
  name: 'Soap works',
  w: 12.4,
  d: 7.6,
  h: 4,
  shape: 'cut',
  floor: 'tiles',
  paper: 'half',
  paint: { floor: 'pool', floor2: 'powder', wall2: 'ivory', trim: 'snow', one: 'plum', two: 'marigold' },
  says: [
    'Hold the rope. I’m serious. Hold the rope.',
    'You could eat your dinner off it. It’d taste of lavender.',
    'I dropped the soap in 2009. It’s still going.',
    'He’s upstairs. Well. He’s up.',
    'Behind the ears? We invented behind the ears.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -3.4, w: 1.5, h: 2.3, c: 'navy' },
    {
      kind: 'window',
      wall: 'back',
      along: 2,
      w: 1.2,
      h: 1.2,
      up: 2.0,
      top: 'round',
      bars: 'none',
      c: 'marigold',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -2,
      w: 1.2,
      h: 1.2,
      up: 2.0,
      top: 'round',
      bars: 'none',
      c: 'marigold',
    },
    {
      kind: 'window',
      wall: 'left',
      along: 0,
      w: 1.2,
      h: 1.2,
      up: 1.8,
      top: 'round',
      bars: 'none',
      c: 'marigold',
    },
    { kind: 'window', wall: 'front', along: 0.6, w: 1.9, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: 4, w: 1.9, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i212_3_bath', at: [2.2, 0, 0.9], deg: -10, o: { l: 4.2 } },
    { p: 'in_i212_3_heap', at: [-2.0, 0, 2.3], o: { r: 1.15, n: 18 } },
    { p: 'in_i212_3_bubble', at: [-2.0, 0, 2.3], o: { r: 0.95, up: 2.35, of: 'manager', low: 0.75 } },
    { p: 'in_i212_3_bubble', at: [4.9, 0, -0.7], o: { r: 0.5, up: 1.7, of: 'hat', late: 0.3 } },
    { p: 'in_i212_3_bubble', at: [-0.6, 0, 0.3], o: { r: 0.48, up: 1.5, of: 'duck', late: 0.6 } },
    { p: 'in_i212_3_bubble', at: [-4.6, 0, 1.0], o: { r: 0.48, up: 1.8, of: 'fish', late: 0.8 } },
    { p: 'in_i212_3_bubble', at: [-0.1, 0, 2.9], o: { r: 0.42, up: 2.3, of: 'sock', late: 0.1 } },
    { p: 'in_i212_3_curling', at: [2.0, 0, -2.5], o: { l: 5 } },
    { p: 'in_i212_3_rope', at: [-2.9, 0, -0.95], deg: 0, o: { n: 4, apart: 1.25 } },
    { p: 'in_i212_3_wand', at: [-4.3, 0, 2.4], o: { h: 2.6 } },
    { p: 'in_i212_3_sign', at: [-1.7, 0, -2.6], deg: 12, o: { s: 1.05 } },
    { p: 'in_belt', at: [-5.6, 0, -1.7], deg: 90, o: { w: 2.6, of: 'soap', n: 4, skin: 'plum', big: 2 } },
    { p: 'in_w3_lamp', at: [2.2, 0, 1.6], o: { drop: 0.4, skin: 'marigold', power: 2, reach: 6 } },
    { p: 'in_w3_lamp', at: [-1.4, 0, 1.3], o: { drop: 0.35, skin: 'marigold', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-4.4, 0, 1.0], o: { drop: 0.5, skin: 'marigold', power: 1.4, reach: 5 } },
    { p: 'in_doormat', at: [-3.4, 0, -3.45], o: { w: 1.4 } },
  ],
};
export default room;
