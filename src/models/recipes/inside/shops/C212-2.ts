import { swivel } from '../../../kit/shelves/insideWork';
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
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { bird, disc, during, except, figure, flat, lit, matt, offside, satin, shiny, TAU } from './_towers';

/** The domino tower. They go all round the office, over the desk, and through the boss's hands. Don't. (Do.) */

const PIPS: readonly (readonly P2[])[] = [
  [],
  [p(0, 0)],
  [p(-1, 1), p(1, -1)],
  [p(-1, 1), p(0, 0), p(1, -1)],
  [p(-1, 1), p(1, 1), p(-1, -1), p(1, -1)],
  [p(-1, 1), p(1, 1), p(0, 0), p(-1, -1), p(1, -1)],
  [p(-1, 1), p(1, 1), p(-1, 0), p(1, 0), p(-1, -1), p(1, -1)],
];
const [W, H, D] = [0.5, 0.94, 0.15];
/** The white of the pips, on both faces: which two numbers comes from `i`. */
function pips(t: Tris, i: number): void {
  for (const s of [-1, 1]) {
    const at = (x: number, y: number) => v(x, y, (s * D) / 2 + s * 0.002);
    facing(
      t,
      [at(-W * 0.38, H * 0.49), at(W * 0.38, H * 0.49), at(W * 0.38, H * 0.51), at(-W * 0.38, H * 0.51)],
      [0, 0, s],
    );
    for (const [n, mid] of [
      [(i * 5 + 1) % 7, 0.74],
      [(i * 3 + 2) % 7, 0.26],
    ] as const)
      for (const [a, b] of PIPS[n]!)
        facing(
          t,
          round(6, 0.047, a * 0.13, H * mid + b * 0.13).map(([x, y]) => at(x, y)),
          [0, 0, s],
        );
  }
}
/** One, standing on its end, about to go over towards −z. */
function domino(m: RoomMaker, i: number, c: string): void {
  m.part(c, (t) => box(t, -W / 2, W / 2, 0.0, H, -D / 2, D / 2, ['y-']), { gloss: 0.9 });
  m.part(c === 'snow' ? 'ink' : 'snow', (t) => pips(t, i), flat);
}

/** Where the line goes: corners, with a height, joined up and marked off every half a metre. */
const LINE: readonly V3[] = [
  [-1.45, 0, -2.45],
  [-2.4, 0, -2.6],
  [-3.6, 0, -2.4],
  [-4.35, 0, -1.7],
  [-4.55, 0, -0.6],
  [-4.45, 0, 0.8],
  [-4.2, 0, 1.75],
  [-3.5, 0, 2.35],
  [-2.62, 0.0, 2.45],
  [-1.65, 0.76, 2.4],
  [-0.6, 0.76, 2.3],
  [0.6, 0.76, 2.3],
  [1.65, 0.76, 2.4],
  [2.62, 0, 2.45],
  [3.5, 0, 2.35],
  [4.2, 0, 1.75],
  [4.45, 0, 0.8],
  [4.55, 0, -0.6],
  [4.3, 0, -1.7],
  [3.55, 0, -2.4],
  [2.45, 0, -2.55],
];
function stand(every: number): { at: V3; deg: number }[] {
  const out: { at: V3; deg: number }[] = [];
  let left = 0;
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [a, b] = [LINE[i]!, LINE[i + 1]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz);
    for (; left < l; left += every) {
      const k = left / l;
      const y = a[1] + (b[1] - a[1]) * k;
      // On the way up they stand on steps, a step each.
      out.push({
        at: v(a[0] + dx * k, a[1] === b[1] ? y : Math.round(y / 0.19) * 0.19, a[2] + dz * k),
        deg: heading(dx, dz),
      });
    }
    left -= l;
  }
  return out;
}
/** Degrees that turn −z to (dx, dz), without asking an engine for an arctangent. */
function heading(dx: number, dz: number): number {
  let best = 0;
  let most = -9;
  for (let a = -180; a < 180; a += 5) {
    const r = (a / 360) * TAU;
    const d = -sin(r) * dx - cos(r) * dz;
    if (d > most) [most, best] = [d, a];
  }
  return best;
}

export const line = piece({
  id: 'in_c212_2_line',
  name: 'Dominoes, all the way round',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { every: size('How close', 0.5, 0.42, 0.7, 0.02), seed: count('Another', 0, 0, 9) },
  build(o, m) {
    const all = stand(o.every);
    const step = 0.085;
    const last = 0.25 + all.length * step;
    const up = last + 1.9;
    // The stairs up to the desk and down from it, out of ledgers.
    all.forEach(({ at, deg }, i) => {
      if (at[1] > 0.02 && at[1] < 0.75)
        m.at({ at: [at[0], 0, at[2]], deg }, () => {
          for (let k = 0; k * 0.19 < at[1] - 0.05; k++)
            m.part(
              ['tomato', 'sunflower', 'navy', 'snow'][(i + k) % 4]!,
              (t) => soft(t, -0.36, 0.36, k * 0.19, k * 0.19 + 0.18, -0.24 - (k % 2) * 0.02, 0.24, 0.02),
              satin,
            );
        });
    });
    m.toy(
      {
        name: 'the first domino',
        kind: 'once',
        secs: up + 1.2,
        sound: 'type',
        says: [
          'Don’t.',
          'Oh, he’s done it.',
          'Four days that took. FOUR DAYS.',
          'Tickatickatickaticka… ting.',
          'Everybody up. Up! Same places!',
        ],
      },
      () => {
        const one = (i: number) => {
          const { at, deg } = all[i]!;
          const t0 = 0.25 + i * step;
          const t1 = up + ((i * 7) % 11) * 0.07;
          const c = i % 2 ? 'coal' : 'snow';
          const lean = (by: number, make: () => void) =>
            m.at({ at, deg }, () =>
              m.at({ at: [0, 0, -D / 2], lean: -by }, () => m.at({ at: [0, 0, D / 2] }, make)),
            );
          except(m, t0, t1, () => lean(0, () => domino(m, i, c)));
          during(m, t0, t0 + 0.09, () => lean(18, () => domino(m, i, c)));
          during(m, t0 + 0.09, t0 + 0.2, () => lean(42, () => domino(m, i, c)));
          during(m, t0 + 0.2, t1, () => lean(i === all.length - 1 ? 90 : 64, () => domino(m, i, c)));
        };
        // The first is what a finger has to find; the rest go because it did.
        one(0);
        offside(m, () => {
          for (let i = 1; i < all.length; i++) one(i);
          // The last one lands on the bell, and the bell sets off everything else.
          const e = all[all.length - 1]!.at;
          m.at({ at: [e[0] - 0.85, 0, e[2] + 0.02] }, () => {
            m.part(
              'tomato',
              (t) => {
                drum(t, 0, 0, 0, 0.07, 0.26, 18, 0.02);
              },
              satin,
            );
            m.part(
              'gold',
              (t) => {
                lathe(t, [p(0.21, 0.07), p(0.2, 0.15), p(0.12, 0.25), p(0, 0.28)], 16);
                ball(t, 0, 0.3, 0, 0.04, 1, 7, 4);
              },
              shiny,
            );
            during(m, last, last + 1.7, () => {
              for (let i = 0; i < 14; i++) {
                const a = i * 2.4;
                m.move(
                  {
                    k: 'ride',
                    way: [cos(a) * 0.9, 1.5 + (i % 3) * 0.3, sin(a) * 0.7],
                    every: 0.85,
                    phase: (i % 5) / 5,
                  },
                  () =>
                    m.part(
                      ['tomato', 'sunflower', 'lagoon', 'flamingo', 'neongreen'][i % 5]!,
                      (t) =>
                        i % 2
                          ? board(t, star(5, 0.07, 0.03, 0, 0.3), 0, 0.02)
                          : box(t, -0.05, 0.05, 0.27, 0.33, -0.01, 0.01),
                      lit,
                    ),
                );
              }
            });
          });
          // And the board on the wall goes back to nought.
          m.at({ at: [0, 2.75, 4.12] }, () => {
            m.part('ink', (t) => soft(t, -1.05, 1.05, -0.48, 0.48, -0.08, 0, 0.04), satin);
            m.part(
              'snow',
              (t) => {
                soft(t, -0.92, 0.02, -0.38, 0.38, -0.1, -0.06, 0.03);
              },
              matt,
            );
            // A domino, still standing.
            m.part(
              'coal+',
              (t) => {
                board(t, [p(0.42, -0.3), p(0.72, -0.3), p(0.72, 0.3), p(0.42, 0.3)], -0.11, 0.03, 0.01);
              },
              { gloss: 0.9 },
            );
            m.part(
              'snow',
              (t) => {
                for (const [a, b] of [
                  [0.5, 0.2],
                  [0.64, 0.08],
                  [0.57, -0.15],
                ] as const)
                  board(t, round(8, 0.032, a, b), -0.12, 0.01);
                board(t, [p(0.46, -0.008), p(0.68, -0.008), p(0.68, 0.008), p(0.46, 0.008)], -0.12, 0.01);
                board(t, [p(0.2, 0.05), p(0.32, 0.05), p(0.32, 0.09), p(0.2, 0.09)], -0.1, 0.02);
                board(t, [p(0.2, -0.05), p(0.32, -0.05), p(0.32, -0.09), p(0.2, -0.09)], -0.1, 0.02);
              },
              flat,
            );
            const n = (k: number, c: string) =>
              m.part(c, (t) => figure(t, k, 0.6, (r, u) => v(-0.45 - r, u, -0.104), [0, 0, -1]), flat);
            except(m, last, up + 1.1, () => n(4, 'navy'));
            during(m, last, up + 1.1, () => n(0, 'tomato'));
          });
        });
      },
    );
  },
});

/** The boss. He hasn't moved since Thursday. He's a panda, so nobody's quite sure where he stops and the dominoes start. */
export const boss = piece({
  id: 'in_c212_2_boss',
  name: 'Panda, holding still',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('His desk', 3.5, 2, 4.5, 0.1), skin: skin('tomato') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0.66, 0.76, -0.5, 0.5, 0.04);
        for (const s of [-1, 1])
          soft(t, s * (x - 0.35) - 0.28, s * (x - 0.35) + 0.28, 0, 0.68, -0.42, 0.42, 0.04);
      },
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.2, 0.46])
            soft(t, s * (x - 0.35) - 0.2, s * (x - 0.35) + 0.2, y, y + 0.17, -0.44, -0.4, 0.015);
      },
      satin,
    );
    m.toy(
      {
        name: 'the boss',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Nobody. Sneeze.',
          'I’ve had an itch since Thursday.',
          'Is it lunchtime? Don’t nod.',
          'Mmmf. Tell my wife I’ll be late.',
        ],
      },
      () => {
        m.at({ at: [0, 0.12, 0.82], scale: 1.65 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0.05), p(0.2, 0.06), p(0.27, 0.2), p(0.24, 0.36), p(0.15, 0.5), p(0, 0.54)], 14);
            },
            { gloss: 0.12 },
          );
          m.part(
            'black',
            (t) => {
              lathe(t, [p(0.247, 0.33), p(0.235, 0.4), p(0.16, 0.51)], 14);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  bend([s * 0.19, 0.44, 0], [s * 0.42, 0.46, -0.1], [s * 0.26, 0.5, -0.42], 5),
                  [0.07, 0.068, 0.062, 0.066],
                  8,
                );
                ball(t, s * 0.25, 0.5, -0.46, 0.075, 1, 8, 5);
              }
            },
            { gloss: 0.12 },
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.05, every: 0.12 }, () =>
            m.at({ at: [0, 0.76, -0.02] }, () => {
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0, 0, 0.25, 0.9, 15, 9);
                  ball(t, 0, -0.07, -0.17, 0.11, 0.75, 10, 6);
                },
                { gloss: 0.12 },
              );
              m.part(
                'black',
                (t) => {
                  for (const s of [-1, 1]) {
                    ball(t, s * 0.18, 0.19, 0.02, 0.09, 1, 9, 5);
                    ball(t, s * 0.1, 0.035, -0.19, 0.068, 1.2, 9, 5);
                  }
                  ball(t, 0, -0.03, -0.275, 0.035, 0.75, 7, 4);
                },
                { gloss: 0.3 },
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.095, 0.045, -0.235, 0.042, 1.1, 8, 5);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.088, 0.045, -0.27, 0.02, 1.1, 6, 4);
                  pipe(t, [v(-0.045, -0.12, -0.262), v(0.045, -0.12, -0.262)], 0.007, 4);
                },
                shiny,
              );
              m.part(
                'pool',
                (t) => {
                  lathe(t, [p(0, -0.02), p(0.024, 0.0), p(0.018, 0.03), p(0, 0.07)], 8, 0.2, -0.13);
                },
                { gloss: 1 },
              );
            }),
          );
          m.part(
            'sunflower',
            (t) =>
              board(
                t,
                [p(-0.03, 0.47), p(0.03, 0.47), p(0.05, 0.22), p(0, 0.15), p(-0.05, 0.22)],
                -0.3,
                0.04,
                0.01,
              ),
            satin,
          );
        });
      },
    );
    m.solid(-x, x, -0.5, 0.5, 0.76);
    m.solidRound(0, 0.85, 0.4, 1.5);
  },
});

/** Somebody leaning on the first one, looking the other way. */
export const goose = piece({
  id: 'in_c212_2_goose',
  name: 'Goose, near the first one',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 2.1, 1, 3, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'the goose',
        kind: 'once',
        secs: 2.6,
        sound: 'honk',
        says: [
          'Honk.',
          'He’s only looking. With his whole head.',
          'We’ve asked him to stand somewhere else. He honked.',
          'It’s always the goose.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: -0.2, every: 0.65 }, () =>
            bird(m, {
              c: 'snow',
              wing: 'mist',
              neck: 0.26,
              beak: 'marigold',
              flat: true,
              legs: 0.13,
              tail: 0.12,
              head: () =>
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(t, [v(s * 0.02, 0.085, -0.062), v(s * 0.075, 0.06, -0.055)], 0.009, 4);
                  },
                  flat,
                ),
            }),
          ),
        ),
    );
  },
});

/** Please don't: a hand, on a stand. */
export const dont = piece({
  id: 'in_c212_2_dont',
  name: 'Please don’t',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.22, 14, 0.015);
        pipe(t, [v(0, 0.04, 0), v(0, 1.0, 0)], 0.026, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'the sign',
        kind: 'once',
        secs: 1.6,
        sound: 'clunk',
        says: [
          'It says don’t. It doesn’t say why not.',
          'The more you read it, the more you want to.',
          'Do NOT. Unless you’re going to.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.0, 0], by: 0.2, every: 0.3 }, () => {
          m.part(
            o.skin,
            (t) =>
              board(
                t,
                Array.from({ length: 8 }, (_, i) =>
                  p(cos(((i + 0.5) / 8) * TAU) * 0.34, 1.3 + sin(((i + 0.5) / 8) * TAU) * 0.34),
                ),
                -0.03,
                0.06,
                0.012,
              ),
            satin,
          );
          m.part(
            'snow',
            (t) => {
              soft(t, -0.1, 0.1, 1.12, 1.3, -0.07, -0.03, 0.03);
              for (let i = 0; i < 4; i++)
                pipe(
                  t,
                  [v(0.075 - i * 0.05, 1.28, -0.05), v(0.09 - i * 0.06, 1.44 + (i % 3 ? 0.03 : 0), -0.05)],
                  0.024,
                  6,
                );
              pipe(t, [v(0.09, 1.18, -0.05), v(0.17, 1.27, -0.05)], 0.026, 6);
            },
            satin,
          );
        }),
    );
  },
});

/** A double six to have meetings on. */
export const table = piece({
  id: 'in_c212_2_table',
  name: 'Double six, for meetings',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 2.9, 1.6, 4, 0.1) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.w / 4];
    m.part(
      'snow',
      (t) => {
        soft(t, -x, x, 0.56, 0.76, -z, z, 0.07);
      },
      shiny,
    );
    m.part(
      'coal',
      (t) => {
        for (const [a, b] of [
          [-0.66, 0],
          [0.66, 0],
        ] as const)
          drum(t, a * x, b, 0, 0.57, 0.22, 14, 0.03, 0.17);
        soft(t, -0.016, 0.016, 0.755, 0.766, -z * 0.8, z * 0.8, 0.004);
      },
      satin,
    );
    m.part(
      'coal',
      (t) => {
        for (const s of [-1, 1])
          for (const [a, b] of PIPS[6]!) disc(t, s * x * 0.5 + b * x * 0.27, 0.764, a * z * 0.5, 0.1, 14);
      },
      { ...flat, gloss: 1 },
    );
    // A round of cups, and one set of doubles made of shortbread.
    m.part(
      'tomato',
      (t) => {
        for (const [a, b] of [
          [-0.86, 0.1],
          [0.12, -0.8],
          [0.9, 0.55],
        ] as const)
          drum(t, a * x * 0.9, b * z * 0.9, 0.76, 0.86, 0.05, 9, 0.004, 0.058);
      },
      shiny,
    );
    m.part(
      'biscuit',
      (t) => {
        for (let i = 0; i < 5; i++) box(t, -0.2 + i * 0.1, -0.165 + i * 0.1, 0.76, 0.93, 0.02, 0.11);
      },
      matt,
    );
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        m.at({ at: [k * x * 0.5, 0, s * (z + 0.42)], deg: s > 0 ? 0 : 180 }, () =>
          swivel(m, s > 0 ? 'tomato' : 'sunflower'),
        );
        m.place([k * x * 0.5, 0.47, s * (z + 0.38)], k > 0 ? 'work' : 'desk', 'sit', s > 0 ? 0 : 180);
      }
    m.solid(-x, x, -z, z, 0.76);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C212-2',
  name: 'Domino tower',
  w: 11,
  d: 8.4,
  h: 3.8,
  dim: 0.2,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'sunflower',
    wall2: 'honey',
    floor: 'navy',
    floor2: 'navy',
    trim: 'snow',
    wood: 'oak',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Walk like you’re not here.',
    'I sneezed in here once. ONCE.',
    'We’re on day four. It’s always day four.',
    'Who opened a window?',
    'It’s for charity. We’ve forgotten which.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 0.2, w: 2.4, h: 1.4, up: 1.4, bars: 'cross', c: 'snow' },
    { kind: 'window', wall: 'back', along: 3.3, w: 1.9, h: 1.4, up: 1.6, bars: 'cross', c: 'snow' },
    { kind: 'window', wall: 'back', along: -3.3, w: 1.9, h: 1.4, up: 1.6, bars: 'cross', c: 'snow' },
  ],
  pieces: [
    { p: 'in_rug', at: [0, 0, -0.35], o: { w: 5.6, d: 3.3, kind: 'border', a: 'tomato', b: 'snow' } },
    { p: 'in_c212_2_boss', at: [0, 0, 2.35], o: { w: 3.6, skin: 'tomato' } },
    { p: 'in_c212_2_line', at: [0, 0, 0] },
    { p: 'in_c212_2_table', at: [0, 0, -0.4], o: { w: 2.9 } },
    { p: 'in_c212_2_goose', at: [-1.05, 0, -3.05], deg: 122 },
    { p: 'in_c212_2_dont', at: [-2.35, 0, -3.35], deg: 6 },
    { p: 'in_tower_lamp', at: [1.9, 0, 0.3], o: { drop: 0.6, skin: 'snow', power: 2.2 } },
    { p: 'in_tower_lamp', at: [-1.9, 0, 0.3], o: { drop: 0.6, skin: 'snow', power: 2.2 } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.4, skin: 'tomato' } },
  ],
};
export default room;
