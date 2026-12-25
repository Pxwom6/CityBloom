import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  badge,
  bx,
  chip,
  critter,
  disc,
  flat,
  half,
  key,
  lit,
  matt,
  mouse,
  plate,
  ring,
  rod,
  shiny,
  warp,
} from './_toys';

/** Inside the drum: band practice, every day but one, with music that somebody has been eating. */

/** The drum's own side, from within: the lacing, and a gold hoop above and below. */
export const lacing = piece({
  id: 'in_antiair_lacing',
  name: 'Lacing of the drum',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 4, 0.1), h: size('Height', 3.2, 2, 5, 0.1), skin: skin('snow') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'gold',
      (t) => {
        for (const y of [0.16, o.h - 0.16]) pipe(t, [v(-x - 0.03, y, -0.03), v(x + 0.03, y, -0.03)], 0.15, 8);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        const n = 2;
        for (let i = 0; i < n; i++) {
          const [a, b] = [-x + (i * o.w) / n, -x + ((i + 0.5) * o.w) / n];
          rod(t, v(a, 0.3, -0.06), v(b, o.h - 0.32, -0.06), 0.042, 6);
          rod(t, v(b, o.h - 0.32, -0.06), v(-x + ((i + 1) * o.w) / n, 0.3, -0.06), 0.042, 6);
        }
      },
      half,
    );
    m.part(
      'chestnut',
      (t) => {
        for (const a of [-x + o.w / 4, -x + (o.w * 3) / 4])
          bx(t, a, o.h - 1.0, -0.08, 0.24, 0.26, 0.09, 0.03);
      },
      half,
    );
  },
});

/** Spots on the skin of the drum: walk on them and see. */
export const spots = piece({
  id: 'in_antiair_spots',
  name: 'The floor is a drum',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far apart', 1.35, 0.8, 2, 0.05) },
  build(o, m) {
    m.part('peach', (t) => ring(t, 0, 0.01, 0, o.r * 1.62, o.r * 1.72, 40), flat);
    const cs = ['poppy', 'blue', 'sunflower', 'leaf', 'plum', 'marigold'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5;
      m.at({ at: [cos(a) * o.r, 0, sin(a) * o.r * 0.82] }, () =>
        m.toy(
          {
            name: 'drum in the floor',
            kind: 'once',
            secs: 0.8,
            tread: true,
            note: [0, 2, 4, 7, 9, 12][i]!,
            sound: 'drum',
            says: ['Boom.', 'Bom.', 'Try it with both feet.'],
          },
          () => {
            m.part(
              cs[i]!,
              (t) => {
                disc(t, 0, 0.016, 0, 0.42, 20);
              },
              { ...flat, gloss: 0.4 },
            );
            m.part(
              'snow',
              (t) => {
                disc(t, 0, 0.024, 0, 0.3, 18);
              },
              { ...flat, gloss: 0.4 },
            );
            appears(m, [0, 0.03, 0], () => m.part('neonyellow', (t) => badge2(t), lit));
          },
        ),
      );
    }
  },
});
function badge2(t: number[]): void {
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * TAU, ((i + 0.5) / 8) * TAU];
    const c = ((i + 1) / 8) * TAU;
    facing(
      t,
      [
        v(cos(a) * 0.32, 0.034, sin(a) * 0.32),
        v(cos(b) * 0.55, 0.034, sin(b) * 0.55),
        v(cos(c) * 0.32, 0.034, sin(c) * 0.32),
        v(0, 0.034, 0),
      ],
      [0, 1, 0],
    );
  }
}

/** The big drum, the cymbals over it, and the bear who has waited all his life for bar nine. */
export const bigDrum = piece({
  id: 'in_antiair_bass',
  name: 'Big drum',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.92, 0.5, 1.2, 0.02), skin: skin('blue') },
  build(o, m) {
    const y = o.r + 0.12;
    const across = (z0: number, z1: number, r: number, c: string, q: object, n = 28) =>
      m.part(
        c,
        (t) =>
          warp(
            t,
            (u) => drum(u, 0, 0, z0, z1, r, n, 0.02),
            (a, b, c2) => [a, y + c2, -b],
          ),
        q,
      );
    across(-0.36, 0.36, o.r, o.skin, half);
    across(0.3, 0.42, o.r + 0.05, 'gold', shiny);
    across(-0.42, -0.3, o.r + 0.05, 'gold', shiny);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.3, 0.3]) rod(t, v(s * o.r * 0.7, 0.35, z), v(s * o.r * 0.95, 0, z), 0.04, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'big drum',
        kind: 'once',
        secs: 2.4,
        sound: 'drum',
        says: [
          'BOM. …Was that nine?',
          'Roll! Crash! Tidy up!',
          'It’s quieter with a pillow in. It’s got three in.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0, -0.06], every: 0.3 }, () => {
          across(0.36, 0.43, o.r - 0.03, 'ivory', { gloss: 0.4 });
          m.part('poppy', (t) => plate(t, 0, y, -0.43, o.r * 0.62, 0.012, 24), flat);
          m.part('sunflower', (t) => badge(t, 0, y, -0.445, o.r * 1.05, 0.02), shiny);
        });
        // Two cymbals on a stalk over it: up, down, tssh.
        m.part('chrome', (t) => rod(t, v(0, y + o.r, 0.1), v(0, y + o.r + 0.62, 0.1), 0.03, 6), shiny);
        for (const s of [-1, 1])
          m.move({ k: 'bob', way: [0, -s * 0.09, 0], every: 0.3 }, () =>
            m.part(
              'brass',
              (t) => {
                drum(
                  t,
                  0,
                  0.1,
                  y + o.r + 0.5 + s * 0.12 - 0.012,
                  y + o.r + 0.5 + s * 0.12 + 0.012,
                  0.46,
                  24,
                  0.004,
                );
                ball(t, 0, y + o.r + 0.5 + s * 0.12, 0.1, 0.12, 0.6, 10, 5);
              },
              shiny,
            ),
          );
      },
    );
    // The bear, with a beater in each paw.
    m.at({ at: [1.35, 0, -0.1], deg: -48, scale: 1.25 }, () => {
      m.move(
        { k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 1.4 },
        () => {
          critter(m, {
            c: 'umber',
            belly: 'waffle',
            muzzle: 'waffle',
            inner: 'waffle',
            arms: 'up',
            fat: 1.2,
            body: () => {
              m.part(
                'poppy',
                (t) => lathe(t, [p(0.262, 0.14), p(0.262, 0.2), p(0.245, 0.34), p(0.17, 0.5)], 14),
                half,
              );
              m.part(
                'gold',
                (t) => {
                  for (let i = 0; i < 3; i++)
                    for (const s of [-1, 1])
                      ball(t, s * 0.06, 0.2 + i * 0.09, -0.255 + i * 0.02, 0.02, 1, 6, 4);
                },
                shiny,
              );
              m.part(
                'larch',
                (t) => {
                  for (const s of [-1, 1]) rod(t, v(s * 0.4, 0.72, -0.06), v(s * 0.36, 1.05, -0.3), 0.024, 5);
                },
                half,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.36, 1.08, -0.33, 0.085, 1, 8, 5);
                },
                matt,
              );
            },
            head: () =>
              m.part(
                'blue',
                (t) => {
                  drum(t, 0, 0, 0.14, 0.34, 0.17, 16, 0.01, 0.19);
                  bx(t, 0, 0.13, -0.17, 0.26, 0.03, 0.14, 0.01);
                },
                half,
              ),
          });
        },
        false,
      );
    });
    m.solid(-o.r - 0.05, o.r + 0.05, -0.45, 0.45, 2);
    m.solidRound(1.35, -0.1, 0.4, 1.2);
  },
});

/** Music, on a stand, with holes in it. The mouse says they were rests. */
export const music = piece({
  id: 'in_antiair_music',
  name: 'Music with holes in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { i: count('Which', 0, 0, 5) },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        rod(t, v(0, 0.02, 0), v(0, 0.95, 0), 0.022, 6);
        around(3, 0.26, (x, z) => rod(t, v(0, 0.2, 0), v(x, 0.01, z), 0.018, 4), 0.5);
      },
      half,
    );
    m.at({ at: [0, 0.92, -0.02], lean: 22 }, () => {
      m.part(
        'ink',
        (t) => {
          bx(t, 0, 0, 0.03, 0.7, 0.5, 0.02, 0.01);
          bx(t, 0, -0.01, -0.03, 0.7, 0.03, 0.1, 0.01);
        },
        half,
      );
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) bx(t, s * 0.165, 0.03, 0.005, 0.32, 0.44, 0.012, 0.003);
        },
        flat,
      );
      m.part(
        'navy',
        (t) => {
          for (const s of [-1, 1])
            for (let k = 0; k < 3; k++) {
              chip(t, s * 0.165, 0.1 + k * 0.13, -0.005, 0.27, 0.008);
              chip(t, s * 0.165, 0.13 + k * 0.13, -0.005, 0.27, 0.008);
            }
          for (let k = 0; k < 5; k++) {
            const [a, b] = [-0.26 + ((k * 7) % 9) * 0.06, 0.1 + (k % 3) * 0.13];
            board(t, round(7, 0.024, a, b), -0.012, 0.004);
            chip(t, a + 0.018, b, -0.012, 0.01, 0.09);
          }
        },
        flat,
      );
      // Holes: the best bits.
      m.part(
        'ink',
        (t) => {
          for (const [a, b, r] of [
            [-0.2, 0.36, 0.055],
            [0.12, 0.2, 0.07],
            [0.26, 0.4, 0.045],
            [-0.1, 0.12, 0.04],
          ] as const)
            board(t, round(9, r, o.i % 2 ? -a : a, b), -0.018, 0.004);
        },
        flat,
      );
    });
  },
});

/** One triangle, one mouse, one spotlight. Bar ninety-four. */
export const triangle = piece({
  id: 'in_antiair_triangle',
  name: 'The triangle',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.5, 0.42, 24, 0.03);
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [0.05, 0.46]) hoop(t, 0, y, 0, 0.425, 0.03, 24, 5);
        badge(t, 0, 0.26, -0.42, 0.26, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'triangle',
        kind: 'once',
        secs: 2.4,
        sound: 'ring',
        says: [
          'Ting. That was it. That was the whole of it.',
          'He has one note, and he has been practising since March.',
          'Shh. Ninety-one. Ninety-two. Ninety-three…',
        ],
      },
      () => {
        m.at({ at: [-0.12, 0.5, 0], deg: -14, scale: 1.7 }, () => {
          mouse(m, 'mist');
          m.part(
            'poppy',
            (t) => {
              for (const s of [-1, 1])
                facing(t, [v(0, 0.135, -0.1), v(s * 0.05, 0.16, -0.1), v(s * 0.05, 0.11, -0.1)], [0, 0, -1]);
            },
            flat,
          );
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.24, 1.38, 0], by: 0.16, every: 0.6 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(0.1, 0.78, 0), v(0.44, 0.78, 0), v(0.25, 1.14, 0), v(0.08, 0.84, 0)], 0.022, 6),
            shiny,
          );
          m.part('snow', (t) => rod(t, v(0.25, 1.14, 0), v(0.24, 1.38, 0), 0.007, 3), flat);
        });
        m.part(
          'chrome',
          (t) => {
            pipe(t, bend([0.38, 0.48, 0.2], [0.5, 1.5, 0.2], [0.24, 1.38, 0], 6), 0.018, 5);
          },
          shiny,
        );
      },
    );
    m.toy(
      { name: 'spotlight', on: true, dusk: true, sound: 'click', says: ['That’s for him. All of it.'] },
      () => {
        m.part('poppy', (t) => pipe(t, [v(0.48, 1.62, 0.2), v(0.3, 1.5, 0.06)], [0.07, 0.13], 12), half);
        m.part('bulb', (t) => ball(t, 0.3, 1.5, 0.06, 0.09, 1, 8, 5), lit);
        m.lamp([0, 1.95, -0.35], 'bulb', 2.2, 3.6);
      },
    );
    m.place([1.15, 0, -0.25], 'watch', 'stand', 90);
  },
});

/** The pop guns, retired, with flowers in. */
export const vases = piece({
  id: 'in_antiair_vases',
  name: 'Pop guns with flowers in',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.5, 0.8, 2.4, 0.1), skin: skin('navy') },
  build(o, m) {
    const cs = [
      ['flamingo', 'sunflower'],
      ['snow', 'marigold'],
      ['poppy', 'sunflower'],
    ];
    m.part('olive', (t) => drum(t, 0, 0, 0, 0.12, 0.85, 26, 0.03), half);
    for (const [i, [x, z, k]] of (
      [
        [-0.4, 0.06, 1],
        [0.4, 0.1, 0.86],
      ] as const
    ).entries()) {
      const h = o.h * k;
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(0.24, 0.1),
              p(0.27, 0.3),
              p(0.24, h * 0.9),
              p(0.3, h),
              p(0.24, h),
              p(0.21, h - 0.12),
              p(0, h - 0.14),
            ],
            16,
            x,
            z,
          ),
        shiny,
      );
      m.part(
        'sunflower',
        (t) => {
          for (const y of [0.3, h * 0.6]) drum(t, x, z, y, y + 0.1, 0.275, 16, 0.02);
        },
        shiny,
      );
      m.toy(
        {
          name: 'flowers in a pop gun',
          kind: 'once',
          secs: 2,
          sound: 'pop',
          says: ['Pop. Petunias.', 'They only ever fired tulips.'],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.3, 0], every: 1 }, () => {
            for (let k2 = 0; k2 < 3; k2++) {
              const a = k2 * 2.1 + i;
              const [tx, tz, ty] = [x + cos(a) * 0.34, z + sin(a) * 0.26, h + 0.62 + (k2 % 2) * 0.24];
              m.part(
                'leaf',
                (t) => pipe(t, bend([x, h - 0.4, z], [x, h + 0.35, z], [tx, ty, tz], 4), 0.028, 5),
                half,
              );
              m.part(
                cs[(k2 + i) % 3]![0]!,
                (t) => {
                  for (let q = 0; q < 7; q++) {
                    const b = (q / 7) * TAU;
                    m.at({}, () =>
                      ball(t, tx + cos(b) * 0.13, ty + sin(b) * 0.13, tz - 0.05, 0.085, 1, 6, 4),
                    );
                  }
                },
                half,
              );
              m.part(cs[(k2 + i) % 3]![1]!, (t) => ball(t, tx, ty, tz - 0.09, 0.09, 1, 8, 5), half);
            }
          });
        },
      );
    }
    m.solidRound(0, 0, 0.85, 1.6);
  },
});

/** Two drumsticks, as tall as the wall, resting. Tapped, they have a go. */
export const sticks = piece({
  id: 'in_antiair_sticks',
  name: 'Drumsticks',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 3, 1.5, 4, 0.1), skin: skin('larch') },
  build(o, m) {
    m.part(
      'poppy',
      (t) => {
        drum(t, 0, 0, 0, 0.46, 0.72, 28, 0.02);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.05, 0, 0.73, 0.045, 28, 5);
        hoop(t, 0, 0.42, 0, 0.73, 0.045, 28, 5);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const [a, b] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
          rod(
            t,
            v(cos(a) * 0.735, i % 2 ? 0.09 : 0.39, sin(a) * 0.735),
            v(cos(b) * 0.735, i % 2 ? 0.39 : 0.09, sin(b) * 0.735),
            0.014,
            4,
          );
        }
      },
      half,
    );
    m.part('ivory', (t) => drum(t, 0, 0, 0.44, 0.475, 0.68, 28, 0.008), { gloss: 0.4 });
    m.toy(
      {
        name: 'drumsticks',
        kind: 'once',
        secs: 2.4,
        sound: 'drum',
        says: ['Trrrrrrrrrrrr…', '…and everybody takes a biscuit.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [s * 0.3, 0.9, 1.15],
              by: 0.12,
              every: 0.24,
              phase: s > 0 ? 0.5 : 0,
            },
            () =>
              m.part(
                o.skin,
                (t) => {
                  pipe(
                    t,
                    [v(s * 0.52, 0.95 + o.l * 0.2, 1.0 + o.l * 0.18), v(s * 0.2, 0.66, 0.24)],
                    [0.085, 0.055],
                    8,
                  );
                  ball(t, s * 0.17, 0.62, 0.14, 0.1, 1, 9, 6);
                },
                half,
              ),
          );
      },
    );
    // A pair of hooks to rest them on.
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.36, 0, 0.95), v(s * 0.36, 0.96, 0.8), 0.03, 6);
        }
        rod(t, v(-0.42, 0.93, 0.8), v(0.42, 0.93, 0.8), 0.028, 6);
      },
      shiny,
    );
    m.solidRound(0, 0, 0.74, 0.5);
    m.place([-1.1, 0, -0.3], 'work', 'work', -95);
  },
});

/** The conductor: wound up, and always half a bar ahead. */
export const conductor = piece({
  id: 'in_antiair_conductor',
  name: 'Conductor',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ink') },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, 0, 0, 0.9, 0.24, 0.8, 0.03);
      },
      half,
    );
    m.toy(
      {
        name: 'conductor',
        kind: 'once',
        secs: 3,
        sound: 'brass',
        says: [
          'And one, and two, and who is eating?',
          'Louder! No, the other louder.',
          'She’s clockwork. It’s why we’re all in time. Nearly.',
        ],
      },
      () =>
        m.at({ at: [0, 0.24, 0], scale: 1.1 }, () => {
          critter(m, {
            c: 'snow',
            ear: 'none',
            arms: 'none',
            muzzle: undefined,
            belly: 'snow',
            body: () => {
              m.part(
                o.skin,
                (t) => {
                  lathe(t, [p(0.17, 0.05), p(0.235, 0.16), p(0.21, 0.35), p(0.14, 0.52)], 14);
                },
                half,
              );
              m.part('snow', (t) => ball(t, 0, 0.27, -0.12, 0.13, 1.3, 9, 6), half);
              m.part(
                'poppy',
                (t) => {
                  for (const s of [-1, 1])
                    facing(
                      t,
                      [v(0, 0.46, -0.2), v(s * 0.1, 0.51, -0.19), v(s * 0.1, 0.41, -0.19)],
                      [0, 0, -1],
                    );
                },
                flat,
              );
            },
            head: () => {
              m.part(
                'marigold',
                (t) => {
                  pipe(t, [v(0, -0.04, -0.18), v(0, -0.07, -0.36)], [0.06, 0.012], 7);
                },
                half,
              );
              m.part(
                'poppy',
                (t) => {
                  for (const a of [-0.07, 0, 0.07]) ball(t, 0, 0.22 - Math.abs(a), a, 0.055, 1.2, 7, 4);
                },
                half,
              );
            },
          });
          for (const s of [-1, 1])
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [s * 0.16, 0.42, 0],
                by: 0.45,
                every: 1,
                phase: s > 0 ? 0 : 0.5,
              },
              () => {
                m.part(
                  o.skin,
                  (t) =>
                    pipe(
                      t,
                      [v(s * 0.16, 0.42, 0), v(s * 0.34, 0.5, -0.12), v(s * 0.4, 0.68, -0.22)],
                      [0.06, 0.055, 0.045],
                      7,
                    ),
                  half,
                );
                if (s < 0)
                  m.part(
                    'snow',
                    (t) => rod(t, v(s * 0.4, 0.68, -0.22), v(s * 0.36, 1.0, -0.42), 0.014, 5),
                    flat,
                  );
              },
            );
          m.at({ at: [0, 0.3, 0.2] }, () =>
            m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.5 }, () => key(m, 0.34)),
          );
        }),
    );
  },
});

const at = (deg: number, r: number, k = 0.88): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * k * 100) / 100,
];

const room: RoomRecipe = {
  v: 1,
  id: 'antiair',
  name: 'Drum battery',
  w: 10.6,
  d: 9,
  h: 3.2,
  shape: 'round',
  floor: 'carpet',
  paint: { wall: 'poppy', wall2: 'red', floor: 'apricot', trim: 'ivory', wood: 'walnut' },
  says: [
    'From the top! No, the top of the page.',
    'We can stop an aeroplane with this. It comes down to listen.',
    'I play the big one. I’m told I play it very big.',
    'Nobody has ever fired a tulip at us twice.',
    'Bar nine is where the mouse had lunch.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, top: 'arch', c: 'navy' },
    { kind: 'window', wall: 10, along: 0, w: 1.1, h: 1.1, up: 1.2, top: 'round', bars: 'none', c: 'gold' },
    { kind: 'window', wall: 4, along: 0, w: 1.1, h: 1.1, up: 1.2, top: 'round', bars: 'none', c: 'gold' },
  ],
  pieces: [
    ...[3, 5, 6, 7, 8, 9, 11].map((n) => ({
      p: 'in_antiair_lacing',
      wall: [n, 0] as [number, number],
      o: { w: n === 3 || n === 11 ? 1.9 : 2.25, h: 3.15 },
    })),
    { p: 'in_antiair_spots', at: [0.2, 0, -1.2], o: { r: 1.4 } },
    { p: 'in_antiair_bass', at: [0.3, 0, 2.6], deg: -4 },
    { p: 'in_antiair_vases', at: at(54, 4.1), deg: 30 },
    { p: 'in_antiair_music', at: [-0.95, 0, 1.4], deg: 8 },
    { p: 'in_antiair_music', at: [2.7, 0, 0.9], deg: 210, o: { i: 1 } },
    { p: 'in_antiair_conductor', at: [-3.1, 0, 1.55], deg: -40 },
    { p: 'in_antiair_triangle', at: [-3.35, 0, -1.2], deg: 20 },
    { p: 'in_antiair_sticks', at: [3.5, 0, -0.85], deg: -30, o: { l: 2.6 } },
    { p: 'in_toys_lantern', at: [1.4, 0, 0.9], o: { drop: 0, skin: 'gold', power: 2, s: 1.4 } },
    { p: 'in_doormat', at: [0, 0, -3.95], o: { w: 1.2, skin: 'navy' } },
  ],
};
export default room;
