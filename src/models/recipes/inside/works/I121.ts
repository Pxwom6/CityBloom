import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  HAIRS,
  lit,
  onWalls,
  rod,
  shiny,
  SIDES,
  SKINTONES,
  TAU,
  wave,
} from './_works-two';

/** The lamp works: a hundred lamps round the wall, one of which wants changing, and moths who come for the sun. */

const [W, D] = [11.6, 9];

/** A lamp's brass screw, the glass' middle at 0, screw down. */
function cap(m: RoomMaker, r: number, n = 6): void {
  m.part('brass', (t) => lathe(t, [p(0, -r * 2), p(r * 0.46, -r * 1.95), p(r * 0.6, -r * 0.8)], n), shiny);
}

/** Ninety-nine lamps, and the switch. */
export const ninetyNine = piece({
  id: 'in_i121_lamps',
  name: 'Ninety-nine lamps',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Handle') },
  build(o, m) {
    const walls = [3, 4, 5, 6, 7, 8, 9, 10, 11];
    // Where each of the eleven of a wall hangs: three rows, the middle one half a step along.
    const spots: [number, number][] = [];
    const up = [1.3, 1.98, 2.66];
    for (let k = 0; k < 4; k++)
      for (let row = 0; row < 3; row++)
        if (row !== 1 || k < 3) spots.push([k - 1.5 + (row === 1 ? 0.5 : 0), up[row]!]);
    const at: V3[] = [];
    onWalls(m, 'round', W, D, walls, (_, l) => {
      m.part(
        'gold',
        (t) => {
          for (const y of up) rod(t, v(-l / 2, y - 0.36, -0.06), v(l / 2, y - 0.36, -0.06), 0.022, 5);
        },
        shiny,
      );
      for (const [k, y] of spots) {
        const x = (k * l) / 4;
        at.push(m.spot([x, y, -0.16]));
        m.at({ at: [x, y, -0.16] }, () => cap(m, 0.15));
        m.part('cream2', (t) => ball(t, x, y, -0.16, 0.15, 1.08, 7, 4), { gloss: 1 });
      }
    });
    // (In the order they are walked past: along the wall, not up and down it.)
    m.toy(
      {
        name: 'big switch',
        dusk: true,
        sound: 'clunk',
        says: [
          'One, two, three, four… ninety-eight, ninety-nine. Ninety-nine?',
          'Please don’t. We’d only just got them all to bed.',
          'It’s one switch. The bill comes in a lorry.',
        ],
      },
      () => {
        const n = at.length;
        wave(
          m,
          n,
          0.17,
          (j) => at[j]!,
          (j) => {
            const [x, y, z] = at[j]!;
            const c = [
              'bulb',
              'neonyellow',
              'bulb',
              'flame',
              'bulb',
              'neonyellow',
              'neonpink',
              'bulb',
              'neonblue',
            ][j % 9]!;
            m.part(c, (t) => ball(t, x, y, z, 0.2, 1.06, 7, 4), lit);
          },
        );
        for (const [x, z] of [
          [-4.2, 1.6],
          [-1.6, 3.4],
          [1.6, 3.4],
          [4.2, 1.6],
        ] as const)
          m.lamp([x, 2, z], 'bulb', 0.9, 3.4);
        // The switch: taller than whoever pulls it.
        m.at({ at: [4.35, 0, -0.95], deg: -34 }, () => {
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.95, -0.16], by: 1.5 }, () => {
            m.part(
              'metal',
              (t) => {
                for (const s of SIDES) bx(t, s * 0.17, 0.95, -0.2, 0.07, 0.85, 0.05, 0.015);
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(-0.28, 1.82, -0.2), v(0.28, 1.82, -0.2)], 0.085, 10);
                for (const s of SIDES) ball(t, s * 0.29, 1.82, -0.2, 0.1, 1, 9, 5);
              },
              shiny,
            );
          });
        });
      },
    );
    m.at({ at: [4.35, 0, -0.95], deg: -34 }, () => {
      m.part('ivory', (t) => soft(t, -0.42, 0.42, 0.42, 1.9, -0.1, 0.06, 0.04), { gloss: 0.6 });
      m.part(
        'wood',
        (t) => {
          bx(t, 0, 0, 0, 0.9, 0.42, 0.5, 0.04);
        },
        { gloss: 0.4 },
      );
      m.part(
        'brass',
        (t) => {
          for (const s of SIDES) {
            bx(t, s * 0.17, 0.86, -0.15, 0.13, 0.16, 0.14, 0.02);
            bx(t, s * 0.17, 1.52, -0.13, 0.13, 0.13, 0.1, 0.02);
            pipe(t, bend([s * 0.17, 0.44, -0.1], [s * 0.17, 0.7, -0.2], [s * 0.17, 0.88, -0.14], 4), 0.02, 5);
          }
        },
        shiny,
      );
      m.solid(-0.45, 0.45, -0.25, 0.25, 1.9);
    });
  },
});

/** The hundredth: one to hold it, three to turn the table he stands on. */
export const hundredth = piece({
  id: 'in_i121_hundredth',
  name: 'How many it takes',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower', 'Table') },
  build(o, m) {
    // The socket, from the ceiling.
    m.part('ink', (t) => pipe(t, [v(0, 3.7, 0), v(0, 3.3, 0)], 0.02, 5), { casts: false });
    m.part(
      'brass',
      (t) => lathe(t, [p(0.13, 2.98), p(0.16, 3.0), p(0.15, 3.24), p(0.06, 3.32), p(0, 3.32)], 12),
      shiny,
    );
    m.toy(
      {
        name: 'light-bulb changers',
        kind: 'once',
        secs: 6,
        sound: 'squeak',
        says: [
          'Four. One to hold it and three to turn the room.',
          'Other way! OTHER WAY!',
          'Nearly in. We started on Monday.',
          'Has anybody turned it off first?',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.17 }, () => {
          m.part(
            o.skin,
            (t) => {
              drum(t, 0, 0, 0.72, 0.84, 0.72, 20, 0.03);
            },
            { gloss: 0.7 },
          );
          m.part(
            'wood',
            (t) => {
              drum(t, 0, 0, 0.1, 0.74, 0.12, 10, 0.02);
              drum(t, 0, 0, 0, 0.12, 0.42, 14, 0.04);
            },
            { gloss: 0.4 },
          );
          m.at({ at: [0, 0.84, 0] }, () =>
            bod(m, {
              shirt: 'lagoon',
              skin: SKINTONES[1],
              hair: HAIRS[1],
              wear: 'overalls',
              left: [176, 8],
              right: [176, 8],
              nod: -22,
            }),
          );
          // The bulb he holds, over his head.
          m.at({ at: [0, 2.52, -0.06], lean: 180 }, () => cap(m, 0.21, 10));
          m.part('cream2', (t) => ball(t, 0, 2.52, -0.06, 0.21, 1.06, 12, 7), shiny);
          appears(m, [0, 2.52, -0.06], () =>
            m.part('bulb', (t) => ball(t, 0, 2.52, -0.06, 0.24, 1.06, 12, 7), lit),
          );
          around(3, (c, s, i, a) =>
            m.at({ at: [c * 0.98, 0, s * 0.98], deg: 90 - (a * 360) / TAU - 62 }, () =>
              m.at({ lean: -10 }, () =>
                bod(m, {
                  shirt: ['tomato', 'marigold', 'plum'][i],
                  skin: SKINTONES[(i * 2 + 2) % 6],
                  hair: HAIRS[(i * 2 + 1) % 6],
                  cut: (['bun', 'short', 'curls'] as const)[i],
                  wear: i === 1 ? 'overalls' : 'none',
                  left: [84, -4],
                  right: [84, 14],
                }),
              ),
            ),
          );
        });
        m.lamp([0, 2.5, -0.1], 'bulb', 1.2, 4);
      },
    );
    m.solidRound(0, 0, 1.15, 2.2);
    m.place([-1.85, 0, -1.0], 'watch', 'stand', 235);
  },
});

/** The big one, for the roof next year: it is on, and it is as good as a summer. */
export const big = piece({
  id: 'in_i121_big',
  name: 'Biggest lamp',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1.15, 0.6, 1.5, 0.05) },
  build(o, m) {
    const { r } = o;
    const y = 0.75 + r * 0.98;
    m.part('navy', (t) => drum(t, 0, 0, 0, 0.16, r * 0.92, 24, 0.03), { gloss: 0.6 });
    m.part(
      'brass',
      (t) => {
        drum(t, 0, 0, 0.14, 0.75, r * 0.44, 18, 0.03);
        for (let i = 0; i < 4; i++) hoop(t, 0, 0.24 + i * 0.13, 0, r * 0.45, 0.045, 18, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'biggest lamp',
        on: true,
        sound: 'hum',
        says: [
          'Factor thirty, please, and turn over at half past.',
          'It’s for the roof. We’ll need a longer ladder. And a longer Tuesday.',
        ],
      },
      () => {
        m.part(
          'flame',
          (t) => {
            // The wire: up, a row of loops, and down.
            for (const s of SIDES)
              pipe(t, [v(s * r * 0.16, 0.76, 0), v(s * r * 0.42, y + r * 0.1, 0)], 0.03, 5);
            pipe(
              t,
              Array.from({ length: 41 }, (_, i) => {
                const a = (i / 40) * TAU * 5;
                return v(
                  (i / 20 - 1) * r * 0.42,
                  y + r * 0.1 + sin(a) * r * 0.13,
                  cos(a) * r * 0.13 - r * 0.13,
                );
              }),
              0.042,
              5,
            );
          },
          lit,
        );
        m.move({ k: 'flicker', at: [0, y, 0], by: 0.012, rate: 1.1 }, () =>
          m.part('neonyellow', (t) => ball(t, 0, y + r * 0.05, 0, r * 0.62, 1, 14, 8), {
            clear: true,
            glow: 0.35,
            casts: false,
          }),
        );
        m.lamp([0, y, -r * 1.05], 'bulb', 2.6, 7);
      },
    );
    m.part(
      'bulb',
      (t) =>
        lathe(
          t,
          [
            p(r * 0.42, 0.74),
            p(r * 0.5, 0.74 + r * 0.16),
            ...Array.from({ length: 9 }, (_, i) => {
              const a = -0.85 + (i / 8) * 2.42;
              return p(Math.max(0, cos(a) * r), y + sin(a) * r);
            }),
          ],
          24,
        ),
      { clear: true, gloss: 1, casts: false },
    );
  },
});

/** A moth on its holidays, in a deckchair, with its glasses on. */
export const moth = piece({
  id: 'in_i121_moth',
  name: 'Moth on holiday',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('tomato', 'Chair'), wing: skin('butter', 'Wings'), spot: skin('tomato', 'Spots') },
  build(o, m) {
    m.at({ scale: 1.35 }, () => basking(o, m));
  },
});
function basking(o: { skin: string; wing: string; spot: string }, m: RoomMaker): void {
  // The chair: canvas over a frame, leant well back.
  m.part(
    'wood',
    (t) => {
      for (const s of SIDES) {
        rod(t, v(s * 0.36, 0, 0.42), v(s * 0.36, 0.52, -0.5), 0.028, 5);
        rod(t, v(s * 0.33, 0, -0.42), v(s * 0.33, 1.02, 0.52), 0.028, 5);
      }
      rod(t, v(-0.36, 0.52, -0.5), v(0.36, 0.52, -0.5), 0.028, 5);
      rod(t, v(-0.33, 1.02, 0.52), v(0.33, 1.02, 0.52), 0.028, 5);
    },
    { gloss: 0.4 },
  );
  const sag = bend([0, 0.54, -0.5], [0, 0.0, -0.05], [0, 1.04, 0.52], 6);
  for (const k of [0, 1])
    m.part(
      k ? 'snow' : o.skin,
      (t) => {
        for (let q = k; q < 5; q += 2)
          for (let i = 0; i + 1 < sag.length; i++) {
            const [a, b] = [sag[i]!, sag[i + 1]!];
            const [x0, x1] = [-0.31 + q * 0.124, -0.31 + (q + 1) * 0.124];
            facing(
              t,
              [v(x0, a[1], a[2]), v(x1, a[1], a[2]), v(x1, b[1], b[2]), v(x0, b[1], b[2])],
              [0, 1, -0.4],
            );
          }
      },
      { gloss: 0.1 },
    );
  m.toy(
    {
      name: 'moth',
      kind: 'once',
      secs: 2.5,
      sound: 'swish',
      says: [
        'We come every year. Same bulb.',
        'Season ticket. You’re in my light, love.',
        'I know. I KNOW it’s a lamp. Let me have this.',
      ],
    },
    () =>
      m.at({ at: [0, 0.44, 0.02], lean: 42 }, () => {
        for (const s of SIDES)
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.05], by: 0.35, every: 0.42 }, () => {
            m.part(
              o.wing,
              (t) => {
                const q: V3[] = [
                  v(s * 0.06, 0.05, 0.06),
                  v(s * 0.5, -0.1, 0.09),
                  v(s * 0.62, 0.3, 0.09),
                  v(s * 0.5, 0.52, 0.08),
                  v(s * 0.08, 0.36, 0.06),
                ];
                facing(t, q, [0, 0, -1]);
                facing(t, q, [0, 0, 1]);
              },
              { gloss: 0.1 },
            );
            m.part(
              o.spot,
              (t) => {
                for (const [x, y, r] of [
                  [0.4, 0.28, 0.1],
                  [0.3, 0.05, 0.055],
                ] as const)
                  facing(
                    t,
                    Array.from({ length: 9 }, (_, i) =>
                      v(s * x + cos(i * 0.698) * r, y + sin(i * 0.698) * r, 0.055),
                    ),
                    [0, 0, -1],
                  );
              },
              { casts: false },
            );
          });
        m.part(
          'oat',
          (t) => {
            lathe(t, [p(0, -0.05), p(0.13, 0), p(0.16, 0.16), p(0.12, 0.34), p(0, 0.38)], 9);
            for (const s of SIDES)
              pipe(
                t,
                [v(s * 0.08, 0.03, -0.05), v(s * 0.12, -0.12, -0.24), v(s * 0.12, -0.3, -0.22)],
                0.035,
                5,
              );
            for (const s of SIDES)
              pipe(t, [v(s * 0.12, 0.26, -0.05), v(s * 0.24, 0.34, -0.06), v(s * 0.17, 0.5, 0.02)], 0.03, 5);
          },
          { gloss: 0 },
        );
        m.part('sand--', (t) => {
          for (const y of [0.09, 0.2]) hoop(t, 0, y, 0, 0.145, 0.018, 9, 4);
        });
        m.part(
          'oat+',
          (t) => {
            ball(t, 0, 0.46, -0.01, 0.145, 0.95, 10, 6);
            hoop(t, 0, 0.345, 0, 0.1, 0.05, 9, 5);
          },
          { gloss: 0 },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of SIDES) ball(t, s * 0.062, 0.48, -0.12, 0.052, 1, 8, 4);
            rod(t, v(-0.14, 0.5, -0.08), v(0.14, 0.5, -0.08), 0.012, 4);
          },
          shiny,
        );
        m.part('sand--', (t) => {
          for (const s of SIDES) {
            const q = bend([s * 0.04, 0.58, -0.02], [s * 0.08, 0.74, -0.06], [s * 0.24, 0.78, -0.06], 5);
            pipe(t, q, 0.01, 4);
            for (let i = 2; i < q.length; i++)
              rod(t, q[i]!, v(q[i]![0] + s * 0.03, q[i]![1] - 0.07, q[i]![2]), 0.008, 3);
          }
        });
      }),
  );
  // Something cold.
  m.part('ice', (t) => drum(t, 0.52, -0.18, 0, 0.17, 0.055, 9, 0.01, 0.07), { clear: true, gloss: 1 });
  m.part('jam', (t) => drum(t, 0.52, -0.18, 0.01, 0.12, 0.05, 9, 0.005), shiny);
  m.part('neonyellow', (t) => rod(t, v(0.52, 0.05, -0.18), v(0.57, 0.27, -0.15), 0.01, 4));
}

/** Street lamps are grown from small ones. Water twice a week. */
export const nursery = piece({
  id: 'in_i121_nursery',
  name: 'Bed of street lamps',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('terracotta') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          soft(t, -1.05, 1.05, 0, 0.34, s * 0.3 - 0.05, s * 0.3 + 0.05, 0.03);
          soft(t, s * 1.0 - 0.05, s * 1.0 + 0.05, 0, 0.34, -0.3, 0.3, 0.03);
        }
      },
      { gloss: 0.2 },
    );
    m.part('choc', (t) => soft(t, -0.98, 0.98, 0.05, 0.28, -0.28, 0.28, 0.02, true), { gloss: 0 });
    m.toy(
      {
        name: 'bed of street lamps',
        dusk: true,
        sound: 'pop',
        says: [
          'This one will be a lighthouse.',
          'Up they come. Always at tea time.',
          'Not too much water. We lost a traffic light.',
        ],
      },
      () => {
        [0.28, 0.5, 0.78, 1.12].forEach((h, i) => {
          const x = -0.78 + i * 0.52;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, 0.28, 0], by: 0.05, every: 3 + i * 0.4, phase: i * 0.2 },
            () => {
              m.part(
                'moss',
                (t) => {
                  pipe(t, [v(x, 0.24, 0), v(x, 0.28 + h, 0)], [0.05 - i * 0.004, 0.03], 6);
                  for (const s of SIDES)
                    facing(
                      t,
                      [
                        v(x, 0.34 + h * 0.2, 0),
                        v(x + s * 0.1, 0.38 + h * 0.2, -0.05),
                        v(x + s * 0.19, 0.42 + h * 0.2, 0),
                        v(x + s * 0.1, 0.38 + h * 0.2, 0.05),
                      ],
                      [0, 1, 0],
                    );
                },
                { gloss: 0.5 },
              );
              const [y, r] = [0.28 + h, 0.055 + i * 0.022];
              m.part(
                'bulb',
                (t) => lathe(t, [p(0, y), p(r * 0.7, y), p(r, y + r * 2), p(0, y + r * 2)], 6, x),
                lit,
              );
              m.part(
                'moss-',
                (t) => lathe(t, [p(r * 1.15, y + r * 2), p(r * 0.4, y + r * 2.9), p(0, y + r * 3.4)], 6, x),
                { gloss: 0.6 },
              );
            },
          );
        });
        m.lamp([0.5, 1.3, -0.2], 'bulb', 0.9, 3);
      },
    );
    // The can that waters them.
    m.at({ at: [-1.45, 0, 0.05], deg: 20 }, () =>
      m.part(
        'teal',
        (t) => {
          drum(t, 0, 0, 0, 0.26, 0.15, 12, 0.02, 0.13);
          pipe(t, [v(0.12, 0.08, 0), v(0.33, 0.28, 0), v(0.36, 0.29, 0)], [0.03, 0.022, 0.05], 6);
          pipe(t, bend([-0.1, 0.24, 0], [-0.34, 0.36, 0], [-0.13, 0.05, 0], 5), 0.016, 5);
        },
        shiny,
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I121',
  name: 'Lamp works',
  w: W,
  d: D,
  h: 3.7,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'navy',
    wall2: 'navy',
    trim: 'gold',
    floor: 'dusk',
    floor2: 'dusk',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
    wood: 'crust',
  },
  dim: 0.25,
  says: [
    'We leave the light on. All of them.',
    'It isn’t broken. It’s having a dark moment.',
    'I had a bright idea once. It’s on shelf nine.',
    'Who’s got the hundredth?',
    'Don’t look straight at my lunch, it glows.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'sunflower' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.4, up: 1 },
    { kind: 'window', wall: 13, along: 0, w: 1.3, h: 1.4, up: 1 },
  ],
  pieces: [
    { p: 'in_i121_lamps', at: [0, 0, 0] },
    { p: 'in_i121_big', at: [-1.5, 0, 2.55], o: { r: 1.15 } },
    { p: 'in_i121_moth', at: [-3.35, 0, 0.75], deg: -52, o: { skin: 'tomato' } },
    {
      p: 'in_i121_moth',
      at: [-0.25, 0, 0.6],
      deg: 48,
      o: { skin: 'lagoon', wing: 'flamingo', spot: 'plum' },
    },
    { p: 'in_i121_nursery', at: [1.7, 0, -2.55], deg: -12 },
    { p: 'in_i121_hundredth', at: [2.3, 0, 0.15] },
    { p: 'in_belt', at: [2.4, 0, 2.9], deg: -28, o: { w: 2.8, of: 'lamps', n: 6, skin: 'three', big: 2.4 } },
    { p: 'in_pallet', at: [-4.35, 0, -0.95], deg: 24, o: { n: 4, of: 'lamps' } },
    { p: 'in_w2_lunch', at: [-2.6, 0, -2.5], deg: 30 },
    {
      p: 'in_rug',
      at: [-1.9, 0.02, 0.9],
      deg: 10,
      o: { w: 4.6, d: 3.4, kind: 'border', a: 'sunflower', b: 'butter', round: true },
    },
    { p: 'in_doormat', at: [0, 0, -4.05], o: { w: 1.4 } },
  ],
};
export default room;
