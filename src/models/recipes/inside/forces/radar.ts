import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  chip,
  disc,
  egg,
  flat,
  half,
  matt,
  mouse,
  plate,
  ring,
  rod,
  shiny,
  snail,
  TAU,
  warp,
} from './_toys';

/** Inside the giant ear: pink, round and very good at listening. A mouse is eating cheese in the next town. */

/** The folds of the ear, round a wall. */
export const fold = piece({
  id: 'in_radar_fold',
  name: 'Fold of the ear',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 4, 0.1), i: count('Which', 0, 0, 14), skin: skin('rose') },
  build(o, m) {
    const x = o.w / 2 + 0.03;
    // (Each goes up a little, and the next one begins where it ended: a spiral, if you follow it.)
    m.part(
      o.skin,
      (t) => {
        for (const [y, r] of [
          [0.55, 0.12],
          [1.45, 0.15],
          [2.35, 0.17],
        ] as const)
          pipe(t, [v(x, y + o.i * 0.075, -0.05), v(-x, y + o.i * 0.075 + 0.075, -0.05)], r, 8);
      },
      { gloss: 0.35 },
    );
  },
});

/** The eardrum: a real one, with laces. Boom. */
export const eardrum = piece({
  id: 'in_radar_drum',
  name: 'Ear drum',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { r: size('How big', 1.35, 0.8, 2, 0.05) },
  build(o, m) {
    const y = o.r + 0.25;
    m.part('poppy', (t) => plate(t, 0, y, -0.02, o.r + 0.14, 0.42, 34), half);
    m.part(
      'gold',
      (t) =>
        warp(
          t,
          (q) => hoop(q, 0, 0, 0, o.r + 0.1, 0.09, 34, 6),
          (a, b, c) => [a, y + c, -0.44 - b],
        ),
      shiny,
    );
    m.toy(
      {
        name: 'ear drum',
        kind: 'once',
        secs: 2.4,
        sound: 'drum',
        says: [
          'Boom. That was a butterfly.',
          'Everybody has two. This is the spare.',
          'It’s only loud if you’re small.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0, -0.07], every: 0.3 }, () =>
          m.part('ivory', (t) => plate(t, 0, y, -0.4, o.r, 0.07, 34), { gloss: 0.25 }),
        );
        for (let i = 0; i < 3; i++)
          appears(m, [0, y, -0.5], () =>
            m.part(
              'salmon',
              (t) => {
                for (let k = 0; k < 24; k++) {
                  const [a, b] = [(k / 24) * TAU, ((k + 1) / 24) * TAU];
                  const [r0, r1] = [o.r * (0.22 + i * 0.27), o.r * (0.29 + i * 0.27)];
                  facing(
                    t,
                    [
                      v(cos(a) * r0, y + sin(a) * r0, -0.55),
                      v(cos(b) * r0, y + sin(b) * r0, -0.55),
                      v(cos(b) * r1, y + sin(b) * r1, -0.55),
                      v(cos(a) * r1, y + sin(a) * r1, -0.55),
                    ],
                    [0, 0, -1],
                  );
                }
              },
              flat,
            ),
          );
      },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.2;
          ball(t, cos(a) * (o.r + 0.1), y + sin(a) * (o.r + 0.1), -0.55, 0.055, 1, 6, 4);
        }
      },
      shiny,
    );
    m.solid(-o.r, o.r, -0.5, 0, 2);
  },
});

/** The three smallest bones there are, three hundred times too big: a hammer, an anvil and a stirrup. It is all true. */
export const bones = piece({
  id: 'in_radar_bones',
  name: 'Hammer, anvil, stirrup',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('gunmetal') },
  build(o, m) {
    // A stump with the anvil on it.
    m.part(
      'walnut',
      (t) => lathe(t, [p(0.4, 0), p(0.34, 0.1), p(0.34, 0.42), p(0.36, 0.46), p(0, 0.46)], 14),
      matt,
    );
    m.part(
      o.skin,
      (t) => {
        board(
          t,
          [
            p(-0.3, 0.46),
            p(0.3, 0.46),
            p(0.16, 0.6),
            p(0.16, 0.7),
            p(0.36, 0.78),
            p(0.36, 0.92),
            p(-0.28, 0.92),
            p(-0.62, 0.86),
            p(-0.24, 0.72),
            p(-0.16, 0.6),
          ],
          -0.17,
          0.34,
          0.03,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'hammer and anvil',
        kind: 'once',
        secs: 2.4,
        sound: 'gong',
        says: [
          'There’s one of these in your ear. Smaller.',
          'Hammer, anvil, stirrup. Nobody’s found the horse.',
          'Tink. The snail heard that.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [1.0, 1.0, 0], by: 0.32, every: 0.8, phase: 0.5 }, () => {
          m.part('crust', (t) => rod(t, v(1.02, 1.03, 0), v(0.12, 1.32, 0), 0.045, 8), half);
          m.part(
            'poppy',
            (t) => m.at({}, () => pipe(t, [v(0.18, 1.52, 0), v(0.06, 1.1, 0)], 0.14, 10)),
            shiny,
          );
          m.part(
            'mist',
            (t) => {
              rod(t, v(0.185, 1.54, 0), v(0.17, 1.49, 0), 0.146, 10);
              rod(t, v(0.075, 1.15, 0), v(0.055, 1.09, 0), 0.146, 10);
            },
            shiny,
          );
        });
        // The stirrup, on a strap, swinging because everything is connected.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-1.05, 1.95, 0], by: 0.24, every: 1.2 }, () => {
          m.part('chestnut', (t) => bx(t, -1.05, 1.15, 0, 0.1, 0.82, 0.03, 0.01), half);
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                [
                  v(-1.27, 0.76, 0),
                  v(-1.25, 0.95, 0),
                  v(-1.15, 1.13, 0),
                  v(-1.05, 1.18, 0),
                  v(-0.95, 1.13, 0),
                  v(-0.85, 0.95, 0),
                  v(-0.83, 0.76, 0),
                  v(-1.27, 0.76, 0),
                ],
                0.045,
                7,
              ),
            shiny,
          );
        });
      },
    );
    m.part(
      'walnut',
      (t) => {
        rod(t, v(-1.05, 0, 0.12), v(-1.05, 2.02, 0.12), 0.05, 7);
        rod(t, v(-1.05, 1.98, 0.16), v(-1.05, 1.98, -0.06), 0.045, 6);
        drum(t, -1.05, 0.12, 0, 0.07, 0.26, 14, 0.02);
        rod(t, v(1.02, 0, 0), v(1.02, 1.0, 0), 0.06, 7);
        drum(t, 1.02, 0, 0, 0.06, 0.24, 14, 0.02);
      },
      half,
    );
    m.solid(-1.25, 1.2, -0.3, 0.35, 1.6);
  },
});

/** The sweep: round it goes, and round, and there is a mouse on it. */
export const scope = piece({
  id: 'in_radar_scope',
  name: 'Green sweep',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.05, 0.6, 1.6, 0.05), skin: skin('ivory') },
  build(o, m) {
    const { r } = o;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(r * 0.75, 0),
            p(r * 0.62, 0.12),
            p(r * 0.7, 0.42),
            p(r * 1.12, 0.62),
            p(r * 1.14, 0.74),
            p(r, 0.76),
          ],
          26,
        ),
      { gloss: 0.7 },
    );
    m.part('navy', (t) => drum(t, 0, 0, 0.68, 0.745, r, 30, 0.004), shiny);
    m.part(
      'poppy',
      (t) =>
        around(10, r * 1.06, (x, z, _, i) => {
          if (i % 3) ball(t, x, 0.74, z, 0.05, 0.7, 7, 4);
        }),
      shiny,
    );
    m.toy(
      {
        name: 'green sweep',
        on: true,
        sound: 'beep',
        says: [
          'Bip. That’s the mouse. Bip. That’s the cheese.',
          'All quiet. Crunch, crunch. All quiet.',
          'It’s Tuesday’s cheese. I’d know it anywhere.',
        ],
      },
      () => {
        m.part(
          'neongreen',
          (t) => {
            for (const k of [0.34, 0.66, 0.96]) ring(t, 0, 0.75, 0, r * k - 0.012, r * k + 0.012, 30);
            mat2(t, r);
          },
          { glow: 0.75, casts: false },
        );
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.22 }, () => {
          for (let k = 0; k < 4; k++)
            m.part(
              ['neongreen', 'neongreen-', 'neongreen--', 'pine'][k]!,
              (t) => {
                const [a, b] = [k * 0.3, (k + 1) * 0.3];
                facing(
                  t,
                  [
                    v(0, 0.756 - k * 0.0004, 0),
                    v(cos(a) * r * 0.95, 0.756, sin(a) * r * 0.95),
                    v(cos(b) * r * 0.95, 0.756, sin(b) * r * 0.95),
                  ],
                  [0, 1, 0],
                );
              },
              { glow: 0.8 - k * 0.2, casts: false },
            );
        });
        // Blips: a cheese, and beside it somebody small.
        m.part(
          'neonyellow',
          (t) => {
            facing(
              t,
              [v(r * 0.36, 0.764, r * 0.2), v(r * 0.62, 0.764, r * 0.3), v(r * 0.4, 0.764, r * 0.44)],
              [0, 1, 0],
            );
          },
          { glow: 1, casts: false },
        );
        m.move({ k: 'bob', way: [0.05, 0, 0.03], every: 0.5 }, () =>
          m.part(
            'snow',
            (t) => {
              disc(t, r * 0.26, 0.766, r * 0.3, 0.07, 10);
              disc(t, r * 0.32, 0.767, r * 0.24, 0.035, 8);
              disc(t, r * 0.34, 0.767, r * 0.33, 0.035, 8);
            },
            { glow: 0.8, casts: false },
          ),
        );
        m.lamp([0, 1.15, 0], 'neongreen', 1.5, 4);
      },
    );
    m.solidRound(0, 0, r * 1.1, 0.8);
    m.place([-0.35, 0, -r - 0.42], 'work', 'work', 170);
    m.place([r + 0.5, 0, 0.1], 'work', 'work', 95);
  },
});
function mat2(t: number[], r: number): void {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    facing(
      t,
      [
        v(cos(a) * 0.05 - sin(a) * 0.008, 0.751, sin(a) * 0.05 + cos(a) * 0.008),
        v(cos(a) * r * 0.95 - sin(a) * 0.008, 0.751, sin(a) * r * 0.95 + cos(a) * 0.008),
        v(cos(a) * r * 0.95 + sin(a) * 0.008, 0.751, sin(a) * r * 0.95 - cos(a) * 0.008),
        v(cos(a) * 0.05 + sin(a) * 0.008, 0.751, sin(a) * 0.05 - cos(a) * 0.008),
      ],
      [0, 1, 0],
    );
  }
}

/** An ear trumpet as long as a boat, with a chair at the thin end. Listen: munch, munch. */
export const trumpet = piece({
  id: 'in_radar_trumpet',
  name: 'Ear trumpet',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('brass') },
  build(o, m) {
    const way: V3[] = [
      v(0, 1.18, -0.1),
      v(0, 1.18, 0.25),
      v(0, 1.3, 0.8),
      v(0, 1.5, 1.3),
      v(0, 1.72, 1.65),
      v(0, 1.85, 1.85),
    ];
    m.toy(
      {
        name: 'ear trumpet',
        kind: 'once',
        secs: 4,
        sound: 'scratch',
        says: [
          'Listen: munch, munch, munch. It’s the crusty bit.',
          'He’s stopped. …He’s started again.',
          'Ooh, he’s got company.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.04, 0], every: 0.4 }, () => {
          m.part(o.skin, (t) => pipe(t, way, [0.05, 0.09, 0.16, 0.3, 0.52, 0.8], 18), shiny);
          m.part(
            'soot',
            (t) => {
              const [a, b] = [way[4]!, way[5]!];
              const d = [b[1] - a[1], b[2] - a[2]];
              const l = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]!);
              const n = [d[0]! / l, d[1]! / l];
              facing(
                t,
                Array.from({ length: 20 }, (_, i) => {
                  const q = (i / 20) * TAU;
                  return v(
                    cos(q) * 0.7,
                    b[1] + sin(q) * 0.7 * n[1]! + n[0]! * 0.012,
                    b[2] - sin(q) * 0.7 * n[0]! + n[1]! * 0.012,
                  );
                }),
                [0, n[0]!, n[1]!],
              );
            },
            flat,
          );
        });
        // What it hears, in a thought.
        appears(m, [0, 2.2, -0.1], () => {
          m.part(
            'snow',
            (t) => {
              egg(t, [0, 2.72, 0], 0.62, 0.42, 0.06, 14, 6);
              ball(t, -0.1, 2.24, 0, 0.07, 1, 7, 4);
              ball(t, -0.04, 2.06, 0, 0.045, 1, 6, 4);
            },
            { gloss: 0, glow: 0.25, casts: false },
          );
          m.at({ at: [-0.16, 2.48, -0.13], scale: 1.2 }, () => mouse(m, 'mist'));
          m.part(
            'cheese',
            (t) => board(t, [p(0.08, 2.5), p(0.46, 2.5), p(0.46, 2.76)], -0.18, 0.12, 0.01),
            half,
          );
        });
      },
    );
    m.part(
      'walnut',
      (t) => {
        rod(t, v(0, 0, 0.95), v(0, 1.18, 0.95), 0.05, 7);
        drum(t, 0, 0.95, 0, 0.07, 0.34, 16, 0.02);
        rod(t, v(-0.18, 1.12, 0.95), v(0.18, 1.12, 0.95), 0.04, 6);
      },
      half,
    );
    // The chair: a cushion of cotton wool.
    m.part(
      'teal',
      (t) => {
        bx(t, 0, 0.3, -0.62, 0.62, 0.16, 0.56, 0.06);
        bx(t, 0, 0.42, -0.92, 0.6, 0.62, 0.12, 0.05);
      },
      matt,
    );
    m.part(
      'walnut',
      (t) => {
        for (const a of [-0.24, 0.24])
          for (const b of [-0.84, -0.42]) rod(t, v(a, 0, b), v(a, 0.32, b), 0.035, 5);
      },
      half,
    );
    m.solid(-0.3, 0.3, -0.98, -0.3, 1);
    m.solidRound(0, 0.95, 0.34, 1.3);
    m.solidRound(0, 1.5, 0.5, 2.4, 1);
    m.place([0, 0, -0.6], 'work', 'sit', 180);
  },
});

/** Cotton wool, behind glass, with a very small hammer. In emergency. */
export const wool = piece({
  id: 'in_radar_wool',
  name: 'In emergency',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, -0.45, -0.03, 1.1, 0.9, 0.05, 0.02);
        for (const s of [-1, 1]) {
          bx(t, s * 0.52, -0.45, -0.15, 0.08, 0.9, 0.26, 0.02);
          bx(t, 0, s > 0 ? 0.38 : -0.46, -0.15, 1.1, 0.08, 0.26, 0.02);
        }
      },
      half,
    );
    m.toy(
      {
        name: 'cotton wool',
        kind: 'once',
        secs: 2.5,
        sound: 'pop',
        says: [
          'In emergency, break glass. Then put it in your ears.',
          'Pardon?',
          'That’s for when the brass band visits.',
        ],
      },
      () => {
        for (const [i, [x, y, r]] of (
          [
            [-0.25, -0.22, 0.17],
            [0.05, -0.25, 0.15],
            [0.29, -0.2, 0.17],
            [-0.12, 0.03, 0.17],
            [0.18, 0.04, 0.15],
          ] as const
        ).entries())
          m.move({ k: 'bob', way: [0, 0.06, -0.04], every: 0.5, phase: i * 0.2 }, () =>
            m.part(
              'snow',
              (t) => {
                ball(t, x, y, -0.15, r, 0.9, 8, 5);
                ball(t, x + r * 0.4, y + r * 0.3, -0.18, r * 0.6, 1, 7, 4);
              },
              { gloss: 0 },
            ),
          );
      },
    );
    m.part('ice', (t) => chip(t, 0, -0.38, -0.27, 0.98, 0.76), { clear: true, gloss: 1 });
    m.part(
      'gold',
      (t) => {
        rod(t, v(0.72, -0.35, -0.08), v(0.72, 0.12, -0.08), 0.02, 5);
        bx(t, 0.72, 0.1, -0.08, 0.2, 0.09, 0.09, 0.02);
      },
      shiny,
    );
  },
});

/** A cotton bud, for the cleaner. */
export const bud = piece({
  id: 'in_radar_bud',
  name: 'Cotton bud',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2, 1, 3, 0.1), skin: skin('pool') },
  build(o, m) {
    m.part('ivory', (t) => drum(t, 0, 0, 0, 0.1, 0.3, 18, 0.03), half);
    m.part(o.skin, (t) => rod(t, v(0, 0.08, 0), v(0, o.h - 0.3, 0), 0.05, 8), half);
    m.toy(
      {
        name: 'cotton bud',
        on: true,
        dusk: true,
        sound: 'click',
        says: [
          'Never put one in your ear. Put it beside the sofa.',
          'Soft light. Very soft. Cotton, in fact.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            egg(t, [0, o.h - 0.12, 0], 0.17, 0.32, 0.17, 12, 7);
          },
          { glow: 0.85, casts: false },
        );
        m.lamp([0, o.h - 0.1, -0.2], 'bulb', 1.5, 4.8);
      },
    );
  },
});

/** The end of the line: who the ear is really for. */
export const listener = piece({
  id: 'in_radar_snail',
  name: 'Snail at the end of the ear',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 2.6, 1, 4, 0.1), skin: skin('fuchsia') },
  build(o, m) {
    m.toy(
      {
        name: 'snail',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Every ear has a snail in it. Look it up.',
          'He writes it all down. Slowly. We’re up to March.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.12], every: 1.5 }, () =>
          m.at({ scale: o.s }, () => {
            snail(m, o.skin, 'butter');
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) dome(t, s * 0.06, 0.375, -0.28, 0.024, 0.02, 6, 2);
              },
              half,
            );
          }),
        ),
    );
  },
});

const at = (deg: number, r: number, k = 0.88): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * k * 100) / 100,
];

/** What the ear has been hearing all morning. It is getting nearer. It is getting MUCH nearer. */
export const steps = piece({
  id: 'in_radar_steps',
  name: 'A glass of water, and what is coming',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { x: size('The table, along', 1.55, -4, 4, 0.05), z: size('The table, out', -1.7, -4, 4, 0.05) },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, o.x, o.z, 0, 0.05, 0.24, 16, 0.02);
        drum(t, o.x, o.z, 0.05, 0.62, 0.05, 8);
        drum(t, o.x, o.z, 0.62, 0.68, 0.34, 20, 0.02);
      },
      shiny,
    );
    m.solidRound(o.x, o.z, 0.32, 1.1);
    // From the door, all the way round, to here.
    const WAY = [
      [0.15, -3.3],
      [-0.55, -3.0],
      [-1.25, -2.75],
      [-1.75, -2.25],
      [-1.45, -1.75],
      [-0.8, -1.75],
      [-0.15, -1.95],
      [0.5, -2.1],
    ] as const;
    const STEP = 0.72;
    const last = 0.5 + (WAY.length - 1) * STEP;
    m.toy(
      {
        name: 'glass of water',
        kind: 'once',
        secs: last + 5,
        sound: 'chime',
        note: 7,
        hush: 0.93,
        then: [
          ...WAY.map((_, i): ['thump', number, number] => ['thump', 0.5 + i * STEP, 6 - i * 2]),
          ['squeak', last + 1.1, 9],
          ['giggle', last + 2],
        ],
        says: [
          '“Sorry. They’re my dad’s.”',
          'It’s coming. It’s BIG. It’s… oh. Hello, Pip.',
          'Size forty-four. He’s a size nought.',
          'You can hear him in the next town. Can’t you, Ear?',
        ],
      },
      () => {
        // It shivers at every step, and more each time.
        const glassful = () => {
          m.part(
            'ice',
            (t) => {
              const n = 14;
              for (let i = 0; i < n; i++) {
                const q = (k: number, y: number, r: number): V3 => [
                  o.x + cos((k / n) * TAU) * r,
                  y,
                  o.z + sin((k / n) * TAU) * r,
                ];
                facing(
                  t,
                  [q(i, 0.68, 0.1), q(i + 1, 0.68, 0.1), q(i + 1, 1.02, 0.135), q(i, 1.02, 0.135)],
                  [cos(((i + 0.5) / n) * TAU), 0, sin(((i + 0.5) / n) * TAU)],
                );
              }
            },
            { clear: true, gloss: 1 },
          );
          m.part('aqua', (t) => drum(t, o.x, o.z, 0.69, 0.92, 0.112, 14, 0.01), { gloss: 1, glow: 0.35 });
        };
        m.move({ k: 'bob', way: [0, 0.035, 0], every: STEP }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [o.x, 0.68, o.z], by: 0.06, every: STEP / 3 }, glassful),
        );
        m.far(() => {
          for (const [i, [x, z]] of WAY.entries()) {
            const [nx, nz] = WAY[Math.min(WAY.length - 1, i + 1)]!;
            const [px, pz] = WAY[Math.max(0, i - 1)]!;
            const l = Math.sqrt((nx - px) * (nx - px) + (nz - pz) * (nz - pz));
            const [dx, dz] = [(nx - px) / l, (nz - pz) / l];
            const s = i % 2 ? 0.17 : -0.17;
            const y = 0.05;
            m.appear(
              [x, y, z],
              () =>
                m.part(
                  'plum',
                  (t) => {
                    const blob = (a: number, r: number, k: number) => {
                      const n = 14;
                      facing(
                        t,
                        Array.from({ length: n }, (_, q) => {
                          const [c, e] = [cos((q / n) * TAU) * r * k + a, sin((q / n) * TAU) * r];
                          return v(x + dx * c - dz * (e + s), y, z + dz * c + dx * (e + s));
                        }),
                        [0, 1, 0],
                      );
                    };
                    blob(0.1, 0.15, 1.35);
                    blob(-0.2, 0.115, 1);
                  },
                  flat,
                ),
              { after: 0.5 + i * STEP, flat: true },
            );
          }
          const [x, z] = WAY[WAY.length - 1]!;
          // And here he is.
          m.appear(
            [x, 0.04, z],
            () =>
              m.at({ at: [x, 0.04, z], deg: -8 }, () => {
                m.part(
                  'sunflower',
                  (t) => {
                    for (const q of [-1, 1]) {
                      pipe(
                        t,
                        [v(q * 0.17, 0.02, 0.02), v(q * 0.17, 0.12, 0.02), v(q * 0.16, 0.52, 0.03)],
                        [0.16, 0.15, 0.17],
                        12,
                      );
                      egg(t, [q * 0.17, 0.09, -0.16], 0.155, 0.1, 0.2, 12, 6);
                    }
                  },
                  shiny,
                );
                m.part('ink', (t) => {
                  for (const q of [-1, 1]) bx(t, q * 0.17, 0, -0.08, 0.31, 0.04, 0.5, 0.015);
                });
                m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.45 }, () =>
                  m.at({ at: [0, 0.46, 0.02], scale: 1.9 }, () => mouse(m)),
                );
              }),
            { after: last + 0.75, flat: false },
          );
          for (let i = 0; i < 8; i++)
            m.passes(
              [cos(i * 0.785) * 0.8, 0.15, sin(i * 0.785) * 0.8],
              () => m.part('snow', (t) => ball(t, x, 0.1, z, 0.09, 0.8, 6, 4), { casts: false }),
              {
                after: last + 0.7,
                lasts: 0.5,
              },
            );
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'radar',
  name: 'Giant ear',
  w: 9.8,
  d: 8.6,
  h: 3.4,
  shape: 'round',
  floor: 'carpet',
  paint: { wall: 'salmon', wall2: 'rose', floor: 'mauve', trim: 'shell', wood: 'walnut' },
  dim: 0.2,
  says: [
    'Shh. Crunch, crunch. Cheddar.',
    'You needn’t shout. You needn’t even whisper.',
    'I heard you thinking of coming in.',
    'Somebody dropped a pin. In Tuesday.',
    'We can hear trouble coming. Mostly it’s the ice-cream van.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 11, along: 0, w: 1.2, h: 1.3, up: 1.2, top: 'round', bars: 'none' },
  ],
  pieces: [
    ...[3, 4, 5, 6, 8, 9, 10].map((n, i) => ({
      p: 'in_radar_fold',
      wall: [n, 0] as [number, number],
      o: { w: 2.15, i },
    })),
    { p: 'in_radar_drum', at: [0, 0, 4.2], o: { r: 1.3 } },
    { p: 'in_radar_bones', at: [-2.5, 0, 1.75], deg: -28 },
    { p: 'in_radar_scope', at: [-0.4, 0, -0.45] },
    { p: 'in_radar_trumpet', at: [2.45, 0, 0.2], deg: 38 },
    { p: 'in_radar_steps', at: [0, 0, 0] },
    { p: 'in_radar_wool', wall: [9, 0, 1.75] },
    { p: 'in_radar_snail', at: [-3.35, 0, -1.0], deg: 65 },
    { p: 'in_radar_bud', at: at(-52, 4.15), o: { h: 2.2 } },
    { p: 'in_radar_bud', at: [2.9, 0, -1.95], o: { h: 1.9, skin: 'sunflower' } },
    { p: 'in_toys_rug', at: [0, 0, -0.5], o: { r: 3, a: 'mauve', b: 'flamingo', kind: 'spiral' } },
    { p: 'in_doormat', at: [0, 0, -3.75], o: { w: 1.2, skin: 'poppy' } },
  ],
};
export default room;
