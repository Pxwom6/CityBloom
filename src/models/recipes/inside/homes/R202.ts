import { catSitting } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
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
  v,
  type V3,
} from '../../../../inside/shapes';
import { bird, cloth, disc, flat, lit, matt, satin, shiny, show, strip } from './_tower';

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

/** The horn off a ship, for when dinner is ready; the whole tower comes to the window. */
export const horn = piece({
  id: 'in_r202_horn',
  name: 'Ship’s horn',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.5, 1.6, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'ship’s horn',
        kind: 'once',
        secs: 1.8,
        sound: 'horn',
        says: ['Dinner!', 'All ashore that’s going ashore.', 'The whole tower waves.'],
      },
      () => {
        m.at({ scale: o.s }, () => {
          m.part('wood', (t) => soft(t, -0.17, 0.17, -0.22, 0.22, -0.06, 0, 0.03), { gloss: 0.4 });
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.05, every: 0.09 }, () => {
            m.part(
              'brass',
              (t) => {
                pipe(
                  t,
                  bend([0, -0.13, -0.05], [0, -0.1, -0.24], [0, 0.04, -0.34], 4),
                  [0.05, 0.045, 0.05],
                  8,
                );
                pipe(
                  t,
                  [v(0, 0.02, -0.32), v(0, 0.09, -0.5), v(0, 0.13, -0.66), v(0, 0.15, -0.74)],
                  [0.055, 0.09, 0.17, 0.27],
                  16,
                );
              },
              shiny,
            );
            m.part('tomato', (t) => pipe(t, [v(0, 0.148, -0.735), v(0, 0.152, -0.755)], 0.235, 16), satin);
          });
          show(m, [0, 0.2, -0.9], () =>
            m.part(
              'snow',
              (t) => {
                for (const [x, y, z, r] of [
                  [0, 0.18, -0.92, 0.13],
                  [-0.16, 0.26, -1.05, 0.1],
                  [0.15, 0.3, -1.04, 0.09],
                ] as const)
                  ball(t, x, y, z, r, 1, 8, 5);
              },
              { gloss: 0, casts: false },
            ),
          );
        });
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
        m.at({ at: [0, 0.17, -0.5], scale: 1.5 }, () => {
          m.part(
            'tomato',
            (t) => {
              ball(t, 0, 0.34, 0, 0.17, 0.72, 12, 6);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  bend([s * 0.13, 0.36, -0.03], [s * 0.27, 0.42, -0.08], [s * 0.22, 0.56, -0.08], 3),
                  [0.03, 0.03, 0.035],
                  6,
                );
                ball(t, s * 0.21, 0.6, -0.08, 0.065, 0.8, 8, 4);
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [
                      v(s * 0.1, 0.26, -0.06 + i * 0.06),
                      v(s * 0.2, 0.16, -0.08 + i * 0.08),
                      v(s * 0.19, 0, -0.09 + i * 0.09),
                    ],
                    0.018,
                    5,
                  );
                pipe(t, [v(s * 0.05, 0.42, -0.08), v(s * 0.06, 0.52, -0.1)], 0.012, 5);
              }
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.06, 0.54, -0.11, 0.035, 1, 7, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.06, 0.54, -0.138, 0.017, 1, 6, 4);
            },
            shiny,
          );
          m.part('sunflower', (t) => hoop(t, 0, 0.25, 0, 0.18, 0.065, 14, 6), shiny);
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

/** The cat has seen a fish go by. It was a gull. */
export const lookout = piece({
  id: 'in_r202_cat',
  name: 'Cat on a sandcastle',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.part(
      'honey',
      (t) => {
        drum(t, 0, 0, 0, 0.3, 0.36, 14, 0.03, 0.3);
        for (const [x, z] of [
          [-0.27, -0.2],
          [0.27, -0.2],
        ] as const) {
          drum(t, x, z, 0, 0.36, 0.13, 10, 0.02, 0.11);
          lathe(t, [p(0.13, 0.36), p(0, 0.52)], 10, x, z);
        }
        disc(t, 0, 0.012, -0.05, 0.62, 16);
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => facing(t, [v(-0.27, 0.66, -0.2), v(-0.27, 0.56, -0.2), v(-0.1, 0.61, -0.2)], [0, 0, -1]),
      { crease: 0 },
    );
    m.part('snow', (t) => pipe(t, [v(-0.27, 0.5, -0.2), v(-0.27, 0.68, -0.2)], 0.008, 4));
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: ['King of the castle.', 'He has seen a fish go by. It was a gull.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.2, every: 1 }, () =>
          m.at({ at: [0, 0.3, 0.02] }, () => catSitting(m, o.skin)),
        ),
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
  floor: 'boards',
  paper: 'half',
  paint: { floor: 'linen', floor2: 'birch', trim: 'snow', wood: 'larch' },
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
    { p: 'in_r202_deckchair', at: [2.05, 0, 1.75], deg: 196, o: { skin: 'tomato' } },
    { p: 'in_r202_deckchair', at: [0.95, 0, 1.95], deg: 180, o: { skin: 'lagoon', hat: true } },
    { p: 'in_r202_deckchair', at: [-0.15, 0, 1.75], deg: 164, o: { skin: 'sunflower' } },
    { p: 'in_telescope', at: [-1.35, 0, 2.2], deg: 170, o: { s: 1.05, skin: 'brass' } },
    { p: 'in_r202_hut', wall: [2, 0.05] },
    { p: 'in_r202_fin', at: [3.3, 0, 2.25], o: { skin: 'one' } },
    { p: 'in_r202_horn', wall: [5, 0.75, 1.85], o: { s: 1.3 } },
    { p: 'in_flag', wall: [3, 0, 3.05], o: { w: 6.3, kind: 'bunting' } },
    { p: 'in_counter', wall: [5, -0.9], o: { w: 1.8, skin: 'two', has: 'both' } },
    { p: 'in_r202_lilo', at: [-2.6, 0, -0.15], deg: 0 },
    { p: 'in_pendant', at: [-2.6, 0, 0.1], o: { kind: 'star', drop: 1.25, skin: 'three', power: 1.2 } },
    { p: 'in_r202_ball', at: [-0.65, 0, 0.35] },
    { p: 'in_r202_cones', at: [-0.75, 0, -2.25], deg: 12 },
    { p: 'in_r202_cat', at: [3.9, 0, 0.95], deg: 40 },
    { nook: 'table', at: [2.15, 0, -1.1] },
    { p: 'in_pendant', at: [2.15, 0, -1.1], o: { kind: 'ball', drop: 1.35, skin: 'bulb' } },
    { nook: 'bed', wall: [1, 1.35] },
    { nook: 'fond', at: [1.1, 0, 0.3], deg: 20 },
    { p: 'in_doormat', at: [0.9, 0, -2.75] },
  ],
};
export default room;
