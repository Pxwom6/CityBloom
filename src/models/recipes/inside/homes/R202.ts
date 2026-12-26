import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import { wallsOf } from '../../../../inside/plan';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { bird, cloth, disc, flat, lit, matt, satin, shiny, show, strip } from './_tower';
import { laid, mat } from './_pair';
import { duckling } from './_terraces';

/** A deckchair, its cloth in stripes, looking out to sea (there is no sea). */
export const deck = piece({
  id: 'in_r202_deckchair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  params: {
    skin: skin('two'),
    skin2: skin('snow', 'Stripes'),
    hat: { kind: 'yes', name: 'Hat over its face', def: false },
  },
  build(o, m) {
    const W = 0.33;
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * W, 0.03, -0.5), v(s * W, 1.02, 0.42)], 0.024, 6);
          pipe(t, [v(s * (W - 0.05), 0.03, 0.42), v(s * (W - 0.05), 0.42, -0.42)], 0.024, 6);
          pipe(t, [v(s * (W + 0.03), 0.46, -0.32), v(s * (W + 0.03), 0.5, 0.12)], 0.026, 6);
        }
        for (const [y, z] of [
          [0.42, -0.42],
          [1.02, 0.42],
          [0.04, 0.42],
          [0.04, -0.5],
        ] as const)
          pipe(t, [v(-W, y, z), v(W, y, z)], 0.024, 6);
      },
      { gloss: 0.4 },
    );
    const line: V3[] = bend([0, 0.42, -0.42], [0, 0.08, 0.02], [0, 1.02, 0.42], 7);
    const n = 5;
    for (const odd of [0, 1])
      m.part(
        odd ? o.skin2 : o.skin,
        (t) => {
          for (let i = odd; i < n; i += 2) {
            const [a, b] = [-0.29 + (i * 0.58) / n, -0.29 + ((i + 1) * 0.58) / n];
            cloth(
              t,
              line.map(([, y, z]) => [v(a, y, z), v(b, y, z)]),
            );
          }
        },
        matt,
      );
    if (o.hat)
      m.at({ at: [0, 0.86, 0.22], lean: 52 }, () => {
        m.part(
          'honey',
          (t) =>
            lathe(t, [p(0.12, 0), p(0.27, -0.03), p(0.27, 0), p(0.13, 0.03), p(0.11, 0.12), p(0, 0.13)], 14),
          matt,
        );
        m.part('tomato', (t) => lathe(t, [p(0.135, 0.02), p(0.128, 0.06), p(0.11, 0.06)], 14));
      });
    m.place([0, 0.34, -0.06], 'rest', 'sit');
  },
});

/** Ice creams in a rack by the door, one each, and a gull who has been counting them. */
export const cones = piece({
  id: 'in_r202_cones',
  name: 'Ice creams in a rack',
  shelf: 'kitchen',
  zero: 'middle',
  params: { skin: skin('pool') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.5, 0.5, 0.05, 0.62, -0.24, 0.24, 0.05);
        soft(t, -0.54, 0.54, 0.6, 0.68, -0.28, 0.28, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++) board(t, round(12, 0.085, -0.36 + i * 0.24, 0.33), -0.25, 0.012);
        soft(t, -0.54, 0.54, 0, 0.06, -0.26, 0.26, 0.02);
      },
      satin,
    );
    const ices = ['icing', 'mintice', 'choc+', 'butter', 'jam+'];
    const cone = (c: string, x: number, y: number, z: number) => {
      m.part('bread', (t) => lathe(t, [p(0, y - 0.2), p(0.075, y + 0.02), p(0, y + 0.02)], 9, x, z), matt);
      m.part(
        c,
        (t) => {
          ball(t, x, y + 0.08, z, 0.088, 0.95, 10, 6);
          ball(t, x + 0.01, y + 0.19, z, 0.062, 0.95, 9, 5);
        },
        satin,
      );
    };
    for (let i = 0; i < 4; i++) cone(ices[i]!, -0.38 + i * 0.22, 0.76, i % 2 ? 0.06 : -0.08);
    m.toy(
      {
        name: 'ice creams',
        sound: 'pop',
        says: [
          'One each. He says he is one each.',
          '“Mine,” says the gull. It is now.',
          'It was going to drip anyway.',
        ],
      },
      () => {
        // The last of them goes down, the gull goes up, and there it is again.
        m.move({ k: 'open', way: [0, -0.5, 0], time: 0.2 }, () => cone(ices[4]!, 0.38, 0.76, -0.06));
        m.at({ at: [0.32, 0.68, 0.14], deg: -32 }, () =>
          m.move({ k: 'open', way: [0, 0.16, 0] }, () => {
            bird(m, 'snow', { wing: 'steel', tail: 'steel-', s: 1.25 });
            show(m, [0, 0.42, -0.25], () =>
              m.at({ at: [0, 0.42, -0.28], tip: 90, scale: 0.9 }, () => {
                m.part('bread', (t) => lathe(t, [p(0, -0.18), p(0.07, 0.02), p(0, 0.02)], 8), matt);
                m.part(ices[4]!, (t) => ball(t, 0, 0.08, 0, 0.085, 0.95, 9, 5), satin);
              }),
            );
          }),
        );
      },
    );
  },
});

/** A bathing hut where other people have a wardrobe. It is engaged. */
export const hut = piece({
  id: 'in_r202_hut',
  name: 'Bathing hut',
  shelf: 'storage',
  zero: 'back',
  params: { skin: skin('one'), skin2: skin('snow', 'Stripes') },
  build(o, m) {
    const [w, h, d] = [0.62, 1.75, 0.95];
    const n = 7;
    m.part('floor-', (t) => box(t, -w, w, 0.16, h, -0.04, -0.01), matt);
    for (const odd of [0, 1])
      m.part(
        odd ? o.skin2 : o.skin,
        (t) => {
          for (const s of [-1, 1])
            for (let i = odd; i < 5; i += 2)
              box(t, s * w - 0.025, s * w + 0.025, 0.16, h, -(i + 1) * (d / 5), -i * (d / 5));
          for (let i = odd; i < n; i += 2) {
            const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
            const roofAt = (x: number) => h + (1 - Math.abs(x) / w) * 0.42;
            // (Beside the door, and over it.)
            const low = Math.abs((a + b) / 2) < 0.4 ? 1.52 : 0.16;
            board(
              t,
              [
                p(a, low),
                p(b, low),
                p(b, roofAt(b)),
                ...(a < 0 && b > 0 ? [p(0, h + 0.42)] : []),
                p(a, roofAt(a)),
              ],
              -d,
              0.05,
            );
          }
        },
        { gloss: 0.4 },
      );
    m.part(
      'trim',
      (t) => {
        for (const s of [-1, 1]) {
          facing(
            t,
            [
              v(0, h + 0.47, -d - 0.12),
              v(s * (w + 0.12), h - 0.06, -d - 0.12),
              v(s * (w + 0.12), h - 0.06, 0),
              v(0, h + 0.47, 0),
            ],
            [s, 1, 0],
          );
          facing(
            t,
            [
              v(0, h + 0.42, -d - 0.12),
              v(s * (w + 0.12), h - 0.11, -d - 0.12),
              v(s * (w + 0.12), h - 0.11, 0),
              v(0, h + 0.42, 0),
            ],
            [-s, -1, 0],
          );
          pipe(t, [v(0, h + 0.45, -d - 0.12), v(s * (w + 0.12), h - 0.08, -d - 0.12)], 0.035, 5);
          pipe(t, [v(s * 0.5, 0.08, -d + 0.1), v(s * 0.5, 0.08, -0.1)], 0.05, 6);
        }
        soft(t, -w, w, 0.1, 0.17, -d, 0, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'bathing hut',
        sound: 'creak',
        says: [
          'Do you mind? I’m changing.',
          'Engaged. Has been since June.',
          'He’ll be out when he’s found his other sock.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 1, 0], at: [0.44, 0, -d], by: -1.7 }, () => {
          m.part('three', (t) => soft(t, -0.44, 0.44, 0.18, 1.5, -d - 0.02, -d + 0.03, 0.02), satin);
          m.part('trim', (t) => board(t, round(12, 0.1, 0, 1.2), -d - 0.03, 0.01), flat);
        });
        // Whoever is in it: a crab in a rubber ring.
        m.at({ at: [0, 0.17, -0.5] }, () => {
          crab(m, 1.5);
          m.part('sunflower', (t) => hoop(t, 0, 0.17, 0, 0.27, 0.09, 14, 6), shiny);
        });
        m.part('bulb', (t) => ball(t, 0.4, 1.5, -0.2, 0.06, 1, 7, 4), lit);
        m.lamp([0, 1.4, -0.7], 'bulb', 0.6, 2.6);
      },
    );
  },
});

/** A bed that is a lilo. In the morning somebody has to find the hole. */
export const lilo = piece({
  id: 'in_r202_lilo',
  name: 'Lilo for two',
  shelf: 'beds',
  zero: 'middle',
  params: { skin: skin('three'), skin2: skin('one', 'Other tubes') },
  build(o, m) {
    const [n, r] = [6, 0.15];
    // (Its water: a rug with a shore.)
    m.part('pool', (t) => disc(t, 0, 0.012, 0, 1.35, 22, 1), flat);
    m.part(
      'sky',
      (t) => {
        for (const k of [0.7, 1.02])
          strip(
            t,
            Array.from({ length: 25 }, (_, i) =>
              v(cos((i * 6.2832) / 24) * k * 1.22, 0.018, sin((i * 6.2832) / 24) * k * 1.22),
            ),
            0.05,
          );
      },
      flat,
    );
    for (const odd of [0, 1])
      m.part(
        odd ? o.skin2 : o.skin,
        (t) => {
          for (let i = odd; i < n; i += 2) {
            const x = (i - (n - 1) / 2) * 0.255;
            pipe(
              t,
              [v(x, 0.3, -1), v(x, 0.3, -0.95), v(x, 0.3, 0.6), v(x, 0.3, 0.66)],
              [0.09, r, r, 0.09],
              10,
            );
          }
        },
        shiny,
      );
    m.part(
      o.skin,
      (t) =>
        pipe(
          t,
          [v(-0.74, 0.44, 0.82), v(-0.7, 0.44, 0.82), v(0.7, 0.44, 0.82), v(0.74, 0.44, 0.82)],
          [0.1, 0.17, 0.17, 0.1],
          10,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.36 - 0.27, s * 0.36 + 0.27, 0.42, 0.56, 0.3, 0.62, 0.06);
      },
      matt,
    );
    m.part('two', (t) => soft(t, -0.8, 0.8, 0.3, 0.5, -1.06, 0.18, 0.08), matt);
    m.part(
      'trim',
      (t) => {
        for (let i = 0; i < 4; i++) box(t, -0.76, 0.76, 0.502, 0.504, -0.94 + i * 0.28, -0.84 + i * 0.28);
      },
      flat,
    );
    m.toy(
      {
        name: 'lilo',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: ['Pffffffff.', 'It’s your turn to blow it up.'],
      },
      () => {
        m.part('snow', (t) => drum(t, 0.82, 0.62, 0.3, 0.4, 0.045, 8, 0.01), shiny);
        m.move({ k: 'open', way: [0.06, 0.16, 0] }, () =>
          m.part('tomato', (t) => drum(t, 0.82, 0.62, 0.4, 0.45, 0.055, 8, 0.012), shiny),
        );
      },
    );
    for (const s of [-1, 1]) m.place([s * 0.36, 0.42, -0.2], 'sleep', 'lie');
  },
});

/** The biggest ball on the beach, and it had to come up in the lift by itself. */
export const beachball = piece({
  id: 'in_r202_ball',
  name: 'Beach ball',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.42, 0.2, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'beach ball',
        kind: 'once',
        secs: 1.5,
        sound: 'boing',
        says: ['It came up in the lift by itself.', 'Not near the ice creams.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.7, 0], every: 0.75 }, () =>
          m.move({ k: 'spin', axis: [0.3, 1, 0.2], at: [0, r, 0], rate: 0.6 }, () => {
            const skins = ['tomato', 'snow', 'sunflower', 'snow', 'lagoon', 'snow'];
            skins.forEach((c, k) =>
              m.part(
                c,
                (t) => {
                  const at = (i: number, j: number): V3 => {
                    const [a, b] = [((k + i / 2) / 6) * 6.28319, (j / 6 - 0.5) * 3.14159];
                    return [cos(a) * cos(b) * r, r + sin(b) * r, sin(a) * cos(b) * r];
                  };
                  for (let i = 0; i < 2; i++)
                    for (let j = 0; j < 6; j++) {
                      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
                      const [x, y, z] = [
                        q[0]![0] + q[2]![0],
                        q[0]![1] + q[2]![1] - 2 * r,
                        q[0]![2] + q[2]![2],
                      ];
                      facing(t, q, [x, y, z]);
                    }
                },
                { gloss: 0.8, crease: 80 },
              ),
            );
          }),
        ),
    );
  },
});

/** The tower's own fin, a lamp: three pale ribs and a ball on top. */
export const fin = piece({
  id: 'in_r202_fin',
  name: 'Fin lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('one'), h: size('Height', 1.9, 1, 2.6, 0.1) },
  build(o, m) {
    m.part(
      'trim',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.26, 16, 0.03);
        drum(t, 0, 0, 0.12, 0.2, 0.19, 16, 0.03);
      },
      satin,
    );
    m.part(o.skin, (t) => soft(t, -0.05, 0.05, 0.18, o.h, -0.17, 0.17, 0.03), satin);
    m.part(
      'trim',
      (t) => {
        for (let i = 0; i < 6; i++) hoop(t, 0, 0.45 + i * ((o.h - 0.7) / 5), 0, 0.17, 0.022, 14, 5);
      },
      satin,
    );
    m.toy(
      { name: 'fin lamp', sound: 'click', dusk: true, says: ['Ships steer by it. Pigeons, anyway.'] },
      () => {
        m.part('bulb', (t) => ball(t, 0, o.h + 0.17, 0, 0.19, 1, 14, 8), { glow: 0.9, casts: false });
        m.lamp([0, o.h + 0.17, 0], 'bulb', 1.1, 5);
      },
    );
  },
});

const SAND = Array.from({ length: 30 }, (_, i): P2 => {
  const a = (i / 30) * 6.28319;
  const k = 1 + 0.07 * sin(a * 3 + 1) + 0.05 * sin(a * 5);
  return [cos(a) * 3.75 * k, 0.55 + sin(a) * 2.05 * k];
});
/** A blob of sand with a wet edge, and the sea all round it; twice a day, and whenever anybody rings, over it. */
export const tide = piece({
  id: 'in_r202_tide',
  name: 'Beach with a tide',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 9.6, 5, 14, 0.1),
    d: size('Depth', 6.2, 4, 9, 0.1),
    x: size('The buoy, across', -1.9, -6, 6, 0.1),
  },
  build(o, m) {
    const big = (k: number) => SAND.map(([a, b]): P2 => [a * k, 0.55 + (b - 0.55) * k]);
    m.part('snow', (t) => laid(t, big(1.06), 0.006), flat);
    m.part('oat', (t) => laid(t, big(1.025), 0.009), flat);
    m.part('butter', (t) => laid(t, SAND, 0.012), flat);
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4;
          const [x, z] = [cos(a) * (0.6 + (i % 5) * 0.62), 0.55 + sin(a) * (0.3 + (i % 4) * 0.42)];
          laid(t, round(8, 0.05 + (i % 3) * 0.02, x, z, 0.5), 0.015);
        }
      },
      flat,
    );
    m.at({ at: [o.x, 0, -o.d / 2 + 0.65] }, () => {
      m.solidRound(0, 0, 0.3, 1.5);
      m.part(
        'tomato',
        (t) => {
          lathe(t, [p(0, 0), p(0.22, 0), p(0.32, 0.12), p(0.3, 0.3), p(0.24, 0.42), p(0, 0.44)], 16);
          for (const q of [0, 1, 2]) {
            const a = q * 2.0944;
            pipe(t, [v(cos(a) * 0.2, 0.42, sin(a) * 0.2), v(cos(a) * 0.09, 1.12, sin(a) * 0.09)], 0.026, 6);
          }
          drum(t, 0, 0, 1.1, 1.16, 0.13, 12, 0.02);
        },
        satin,
      );
      m.part('snow', (t) => drum(t, 0, 0, 0.17, 0.29, 0.325, 16, 0.02), satin);
    });
    m.toy(
      {
        name: 'the tide bell',
        kind: 'once',
        secs: 9,
        sound: 'bell',
        then: [
          ['bell', 0.6, 3],
          ['splash', 1],
          ['water', 1.6],
          ['quack', 4.4],
          ['glug', 8],
        ],
        says: [
          'The tide’s in. It’s never on time.',
          'A fin! …It’s the duck. It’s always the duck.',
          'Mind your socks.',
          'Thirty floors up. Nobody knows how it does it.',
        ],
      },
      () => {
        m.at({ at: [o.x, 0, -o.d / 2 + 0.65] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.08, 0], by: 0.45, every: 0.7 }, () =>
            m.part(
              'gold',
              (t) => lathe(t, [p(0.16, 0.66), p(0.13, 0.74), p(0.1, 0.94), p(0.04, 1.02), p(0, 1.04)], 14),
              shiny,
            ),
          ),
        );
        m.far(() => {
          m.cue({ after: 0.7, lasts: 7.4 }, () => {
            m.move({ k: 'open', way: [0, 0.27, 0], time: 0.9 }, () => {
              const edge = wallsOf('cut', o.w, o.d).map((q) => q.a);
              m.part('pool', (t) => laid(t, edge, -0.02), { clear: true, casts: false, gloss: 1, crease: 0 });
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 14; i++) {
                    const a = i * 2.4;
                    const [x, z] = [cos(a) * (1 + (i % 4) * 0.85), sin(a) * (0.6 + (i % 5) * 0.42)];
                    laid(t, [p(x - 0.2, z), p(x - 0.05, z - 0.05), p(x + 0.22, z), p(x, z + 0.025)], -0.012);
                  }
                },
                flat,
              );
            });
            // Who comes in with it.
            for (let i = 0; i < 5; i++)
              m.move({ k: 'ride', way: [i % 2 ? 6.4 : -6.4, 0, 0], every: 3.2 + i * 0.4, phase: i / 5 }, () =>
                m.move({ k: 'show', at: [0, 0.1, 0] }, () =>
                  m.at({ at: [i % 2 ? -3.2 : 3.2, 0.16, -1.9 + i * 0.75], deg: i % 2 ? 90 : -90 }, () => {
                    m.part(
                      ['tomato', 'sunflower', 'plum', 'coral', 'icing'][i]!,
                      (t) => {
                        pipe(
                          t,
                          [v(0, 0, -0.17), v(0, 0, -0.06), v(0, 0, 0.1), v(0, 0, 0.17)],
                          [0.02, 0.075, 0.05, 0.015],
                          8,
                        );
                        facing(t, [v(0, 0, 0.13), v(0, 0.09, 0.28), v(0, -0.07, 0.28)], [1, 0, 0]);
                        facing(t, [v(0, 0, 0.13), v(0, 0.09, 0.28), v(0, -0.07, 0.28)], [-1, 0, 0]);
                      },
                      shiny,
                    );
                  }),
                ),
              );
            m.move({ k: 'show', at: [0, 0, 0] }, () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.3], rate: 0.14 }, () =>
                m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.1 }, () =>
                  m.at({ at: [1.9, 0.17, -0.3], deg: 0 }, () => {
                    duckling(m, 'sunflower', 1.6);
                    m.part(
                      'steel',
                      (t) => {
                        const q = [v(0.0, 0.3, 0.02), v(0, 0.74, 0.24), v(0, 0.32, 0.34)];
                        const at = (s: number) => q.map(([, y, z]) => v(s * 0.02, y, z));
                        facing(t, at(1), [1, 0, 0]);
                        facing(t, at(-1), [-1, 0, 0]);
                      },
                      { crease: 0 },
                    );
                  }),
                ),
              ),
            );
          });
        });
      },
    );
  },
});

/** Sand turned out of a bucket: a tower with a door, a crown of teeth and somebody's flag. */
function tower(m: RoomMaker, s: number, flag: string): void {
  const h = 1.05;
  m.part(
    'honey',
    (t) => {
      drum(t, 0, 0, 0, h, 0.36, 18, 0.03, 0.3);
      drum(t, 0, 0, h - 0.02, h + 0.1, 0.35, 18, 0.01);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.0472 + 0.3;
        soft(
          t,
          cos(a) * 0.28 - 0.07,
          cos(a) * 0.28 + 0.07,
          h + 0.08,
          h + 0.22,
          sin(a) * 0.28 - 0.07,
          sin(a) * 0.28 + 0.07,
          0.015,
        );
      }
    },
    matt,
  );
  m.part(
    'oak-',
    (t) => {
      board(
        t,
        [
          p(-0.1, 0),
          p(0.1, 0),
          p(0.1, 0.26),
          ...bend([0.1, 0.26, 0], [0, 0.44, 0], [-0.1, 0.26, 0], 5).map(([a, b]) => p(a, b)),
        ],
        -0.375,
        0.02,
      );
      board(t, round(9, 0.06, 0, 0.72), -0.345, 0.02);
    },
    flat,
  );
  m.part(
    'icing',
    (t) => {
      for (let i = 0; i < 5; i++)
        ball(t, cos(i * 0.7 + 3.3) * 0.34, 0.5, sin(i * 0.7 + 3.3) * 0.34, 0.04, 0.7, 6, 3);
    },
    satin,
  );
  m.part('snow', (t) => pipe(t, [v(0, h, 0), v(0, h + 0.75, 0)], 0.014, 5), satin);
  m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.3, every: 1.3 }, () =>
    m.part(
      flag,
      (t) => {
        const q = [v(0, h + 0.74, 0), v(s * 0.4, h + 0.6, 0), v(0, h + 0.46, 0)];
        facing(t, q, [0, 0, -1]);
        facing(t, q, [0, 0, 1]);
      },
      { crease: 0 },
    ),
  );
}

/** A crab, standing up, with a claw out each side. */
function crab(m: RoomMaker, s: number): void {
  m.at({ scale: s }, () => {
    m.part(
      'tomato',
      (t) => {
        ball(t, 0, 0.2, 0, 0.17, 0.72, 12, 6);
        for (const q of [-1, 1]) {
          pipe(
            t,
            bend([q * 0.13, 0.22, -0.03], [q * 0.27, 0.28, -0.08], [q * 0.22, 0.42, -0.08], 3),
            [0.03, 0.03, 0.035],
            6,
          );
          ball(t, q * 0.21, 0.46, -0.08, 0.065, 0.8, 8, 4);
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              [
                v(q * 0.1, 0.14, -0.06 + i * 0.06),
                v(q * 0.2, 0.1, -0.08 + i * 0.08),
                v(q * 0.19, 0, -0.09 + i * 0.09),
              ],
              0.018,
              4,
            );
          pipe(t, [v(q * 0.05, 0.28, -0.08), v(q * 0.06, 0.38, -0.1)], 0.012, 4);
        }
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const q of [-1, 1]) ball(t, q * 0.06, 0.4, -0.11, 0.035, 1, 7, 5);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const q of [-1, 1]) ball(t, q * 0.06, 0.4, -0.138, 0.017, 1, 6, 4);
      },
      shiny,
    );
  });
}

/**
 * Two buckets of sand. Whoever stands by one turns it out: a tower. One each, and there is a bridge between them, for
 * the king to come over.
 */
export const castles = piece({
  id: 'in_r202_castles',
  name: 'Sandcastle for two',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('How far apart', 1.9, 1.4, 4, 0.1),
    a: skin('tomato', 'One bucket'),
    b: skin('blue', 'The other'),
  },
  build(o, m) {
    const X = o.w / 2;
    m.part(
      'honey',
      (t) => {
        soft(t, -X, X, 0, 0.34, -0.12, 0.16, 0.05);
        for (let i = 0; i < 5; i++)
          soft(
            t,
            -X + 0.42 + i * ((o.w - 1) / 4),
            -X + 0.6 + i * ((o.w - 1) / 4),
            0.32,
            0.44,
            -0.11,
            0.15,
            0.02,
          );
        laid(t, round(28, X + 0.95, 0, -0.1, 0.62), 0.018);
      },
      matt,
    );
    m.solid(-X - 0.36, X + 0.36, -0.36, 0.36, 1.1);
    const [one, other] = ([1, -1] as const).map((s) =>
      m.toy(
        {
          name: s > 0 ? 'one bucket' : 'the other bucket',
          kind: 'once',
          secs: 6,
          sound: 'thump',
          tread: true,
          note: s > 0 ? 0 : 4,
          then: [
            ['pop', 0.45, s > 0 ? 0 : 5],
            ['clunk', 5.7],
          ],
          says: [
            'Pat, pat, pat. Tower!',
            'A bucket each, and the king’ll come over.',
            'It’s all in the wrist, and the spade.',
          ],
        },
        () => {
          const c = s > 0 ? o.a : o.b;
          mat(m, s * (X + 0.12), -1.0, c);
          m.at({ at: [s * X, 0, 0] }, () => {
            m.cue({ after: 0.3, lasts: 5.4 }, () =>
              m.move({ k: 'open', way: [s * 0.74, 0.12, 0.1], time: 0.3 }, () =>
                m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.3, 0], by: -s * 1.9, time: 0.3 }, () => {
                  m.part(
                    c,
                    (t) => {
                      lathe(t, [p(0.41, 0), p(0.38, 0.02), p(0.29, 0.62), p(0, 0.64)], 18);
                      drum(t, 0, 0, 0, 0.06, 0.42, 18, 0.015, 0.415);
                    },
                    shiny,
                  );
                  m.part(
                    'snow',
                    (t) => {
                      board(t, star(5, 0.13, 0.06, 0, 0.32), -0.375, 0.02);
                      pipe(t, bend([-0.36, 0.1, -0.02], [0, -0.12, -0.7], [0.36, 0.1, -0.02], 6), 0.016, 5);
                    },
                    satin,
                  );
                }),
              ),
            );
            m.appear([0, 0, 0], () => tower(m, s, s > 0 ? 'tomato' : 'blue'), { after: 0.45, lasts: 5.2 });
          });
        },
      ),
    ) as [number, number];
    m.pair(
      one,
      other,
      {
        after: 0.6,
        then: [
          ['creak', 0.6],
          ['brass', 1],
          ['cheer', 1.3],
        ],
        says: [
          'One tower each, and a bridge. Here comes the king!',
          'His Majesty walks sideways. It’s tradition.',
          'He’ll want that in stone by Friday.',
        ],
      },
      () => {
        m.part(
          'oak',
          (t) => {
            for (let i = 0; i < 9; i++) {
              const x = -X + 0.32 + (i + 0.5) * ((o.w - 0.64) / 9);
              const y = 0.98 + 0.16 * (1 - (x / X) * (x / X));
              soft(t, x - 0.055, x + 0.055, y - 0.03, y, -0.17, 0.17, 0.01);
            }
            for (const z of [-0.17, 0.17])
              pipe(t, bend([-X + 0.3, 1.28, z], [0, 1.6, z], [X - 0.3, 1.28, z], 6), 0.016, 5);
          },
          matt,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.28, every: 2.4 }, () =>
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.3 }, () =>
            m.at({ at: [0, 1.14, -0.02] }, () => {
              crab(m, 1.45);
              m.part(
                'gold',
                (t) => {
                  drum(t, 0, 0, 0.45, 0.55, 0.11, 10, 0.008);
                  for (let i = 0; i < 5; i++)
                    ball(t, cos(i * 1.257) * 0.1, 0.59, sin(i * 1.257) * 0.1, 0.028, 1.4, 5, 3);
                },
                shiny,
              );
            }),
          ),
        );
      },
    );
  },
});

/** Three archways, and the seaside front: a sunroom, thirty floors above any sand but its own. */
const room: RoomRecipe = {
  v: 1,
  id: 'R202',
  also: ['R212'],
  name: 'Sunroom behind the arches',
  w: 9.6,
  d: 6.2,
  h: 3.4,
  shape: 'cut',
  floor: 'carpet',
  paper: 'half',
  dim: 0.25,
  paint: {
    wall: 'coral',
    wall2: 'snow',
    floor: 'lagoon',
    floor2: 'teal',
    trim: 'snow',
    wood: 'larch',
    one: 'tomato',
    two: 'blue',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.9, w: 1.3, h: 2.4, top: 'arch', c: 'one' },
    { kind: 'window', wall: 'front', along: 3.3, w: 1.6, h: 1.4, top: 'arch' },
    ...[-2.15, 0, 2.15].map((along) => ({
      kind: 'window' as const,
      wall: 3,
      along,
      w: 1.75,
      h: 2.45,
      up: 0.45,
      top: 'arch' as const,
      bars: 'middle' as const,
    })),
  ],
  pieces: [
    { p: 'in_r202_tide', at: [0, 0, 0], o: { w: 9.6, d: 6.2, x: -1.5 } },
    { p: 'in_r202_castles', at: [0.35, 0, 0.55] },
    { p: 'in_r202_deckchair', at: [2.6, 0, 1.95], deg: 205, o: { skin: 'tomato' } },
    { p: 'in_r202_deckchair', at: [1.15, 0, 2.3], deg: 180, o: { skin: 'blue', hat: true } },
    { p: 'in_r202_deckchair', at: [-0.45, 0, 2.3], deg: 175, o: { skin: 'sunflower' } },
    { p: 'in_r202_hut', wall: [2, 0.05] },
    { p: 'in_r202_fin', at: [3.6, 0, 2.05], o: { skin: 'tomato' } },
    { p: 'in_flag', wall: [3, 0, 3.05], o: { w: 6.3, kind: 'bunting' } },
    { p: 'in_counter', wall: [5, -0.6], o: { w: 1.8, skin: 'two', has: 'both' } },
    { p: 'in_r202_lilo', at: [-3.2, 0, 0], deg: 0 },
    { p: 'in_pendant', at: [-3.2, 0, 0.1], o: { kind: 'star', drop: 1.25, skin: 'three', power: 1.2 } },
    { p: 'in_r202_ball', at: [-1.95, 0, 1.55] },
    { p: 'in_r202_cones', at: [-0.35, 0, -2.45], deg: 8 },
    { nook: 'table', at: [2.45, 0, -1.7] },
    { p: 'in_pendant', at: [2.45, 0, -1.7], o: { kind: 'ball', drop: 1.35, skin: 'bulb' } },
    { nook: 'bed', wall: [1, 1.5] },
    { p: 'in_doormat', at: [0.9, 0, -2.75], o: { skin: 'coral' } },
  ],
};
export default room;
