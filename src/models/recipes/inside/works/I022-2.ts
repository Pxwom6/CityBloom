import { count, piece, size, skin } from '../../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  lathe,
  p,
  type P2,
  pipe,
  prismY,
  round,
  sin,
  soft,
  type Tris,
  v,
} from '../../../../inside/shapes';
import {
  bx,
  chip,
  disc,
  egg,
  eyes,
  flat,
  lit,
  loop,
  mat,
  matt,
  patch,
  rod,
  satin,
  shiny,
  SIDES,
  TAU,
} from './_shed';

/** The house printer lab: it's doing the tea table. Four cups done, and half way through a cat. */

/** A printed thing is made of layers: this stacks them, from outlines at heights. */
function layers(
  m: RoomMaker,
  c: string,
  n: number,
  h: number,
  at: (k: number, i: number) => readonly P2[],
  opt: PartOptions = satin,
): void {
  for (let q = 0; q < 2; q++)
    m.part(
      q ? `${c}-` : c,
      (t) => {
        for (let i = q; i < n; i += 2)
          prismY(t, at((i + 0.5) / n, i), (i * h) / n, ((i + 1) * h) / n - 0.002);
      },
      opt,
    );
}
const ovalAt = (n: number, x: number, z: number, rx: number, rz: number): P2[] =>
  Array.from({ length: n }, (_, i) => p(x + cos((i / n) * TAU) * rx, z + sin((i / n) * TAU) * rz));

/** The printer, and what's on the plate. */
export const printer = piece({
  id: 'in_i022_2_printer',
  name: 'Printer, doing the tea table',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.7, 2.5, 6, 0.1), h: size('Height', 3, 2, 4, 0.1) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part('snow', (t) => bx(t, 0, 0, 0, o.w + 0.3, 0.16, 2.3, 0.06), satin);
    m.part('lagoon', (t) => bx(t, 0, 0.14, 0, o.w - 0.2, 0.05, 2.0, 0.02), satin);
    m.part(
      'mintice',
      (t) => {
        for (let i = 0; i < 9; i++)
          mat(
            t,
            -w + 0.3 + (i * (o.w - 0.6)) / 8 - 0.008,
            -w + 0.3 + (i * (o.w - 0.6)) / 8 + 0.008,
            -0.92,
            0.92,
            0.193,
          );
        for (let i = 0; i < 6; i++)
          mat(t, -w + 0.2, w - 0.2, -0.85 + i * 0.34 - 0.008, -0.85 + i * 0.34 + 0.008, 0.193);
      },
      flat,
    );
    m.part(
      'teal',
      (t) => {
        for (const s of SIDES) {
          bx(t, s * (w + 0.02), 0, 0.72, 0.22, h, 0.26, 0.05);
          bx(t, s * (w + 0.02), 0, 0.72, 0.34, 0.24, 0.8, 0.05);
        }
        bx(t, 0, h - 0.12, 0.72, o.w + 0.26, 0.24, 0.3, 0.06);
      },
      shiny,
    );
    // The table, printed, with its cloth on.
    m.at({ at: [0.35, 0.19, -0.1] }, () => {
      layers(m, 'icing', 5, 0.62, (k) =>
        ovalAt(12, 0, 0, 0.13 + (k - 0.5) * (k - 0.5) * 0.7, 0.13 + (k - 0.5) * (k - 0.5) * 0.7),
      );
      m.at({ at: [0, 0.62, 0] }, () => layers(m, 'icing', 2, 0.1, () => ovalAt(26, 0, 0, 1.05, 0.72)));
      m.part('snow', (t) => patch(t, ovalAt(22, 0, 0, 0.8, 0.52), 0.724), flat);
      // Four cups and a pot.
      for (const [i, c] of (['sunflower', 'tomato', 'lagoon', 'plum'] as const).entries()) {
        const [x, z] = [
          [-0.72, -0.05],
          [-0.3, -0.42],
          [0.35, -0.42],
          [0.75, -0.08],
        ][i]! as [number, number];
        m.toy(
          {
            name: 'printed cup',
            kind: 'once',
            secs: 1.6,
            sound: 'chime',
            note: [0, 4, 7, 12][i]!,
            says: [
              [
                'Ting. A cup. It took four hours.',
                'Hold it with both hands. It’s 0.3 % air.',
                'You can see the layers. That’s where the tea gets out.',
                'That one’s a first try. It’s inside out.',
              ][i]!,
            ],
          },
          () =>
            m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () =>
              m.at({ at: [x, 0.725, z] }, () => {
                layers(m, c, 5, 0.17, (k) => ovalAt(12, 0, 0, 0.075 + k * 0.045, 0.075 + k * 0.045));
                m.part(c, (t) => loop(t, 0.135, 0.09, 0, 0.05, 0.016, 10, 4), satin);
                m.part('coffee', (t) => disc(t, 0, 0.171, 0, 0.09, 10), shiny);
              }),
            ),
        );
      }
    });
    // The cat: front half done, and pleased with it. The rest is on the way.
    m.toy(
      {
        name: 'half a cat',
        kind: 'once',
        secs: 4,
        sound: 'meow',
        says: [
          '“Take your time.” (Purr, but only from the front.)',
          'He’s warm at one end. The other end’s Thursday.',
          'He asked for a longer tail. It’s two pounds extra.',
          'Bzzt. Bzzt. That’s his hips.',
        ],
      },
      () => {
        m.at({ at: [-1.2, 0.19, -0.1], deg: 48, scale: 1.55 }, () => {
          // (Sitting up, seen from the front, done as far as his collar? No: from the head back.)
          const body = (k: number): P2 => p(0.2 + 0.1 * sin(k * 3.0), 0.21 + 0.02 * sin(k * 3));
          for (let q = 0; q < 2; q++)
            m.part(
              q ? 'ginger' : 'marigold',
              (t) => {
                for (let i = q; i < 9; i += 2) {
                  const k = i / 9;
                  const [rx, ry] = body(k);
                  const x0 = -0.28 + i * 0.062;
                  prismZ2(
                    t,
                    ovalAt(14, 0, 0.24, rx * (i < 1 ? 0.75 : 1), ry * (i < 1 ? 0.85 : 1)),
                    x0,
                    x0 + 0.058,
                  );
                }
              },
              satin,
            );
          m.part(
            'neonblue',
            (t) => {
              for (let i = 10; i < 18; i += 2) {
                const k = i / 18;
                const r = 0.3 - (i - 10) * 0.016;
                const z = -0.28 + i * 0.062;
                const ringed = Array.from({ length: 17 }, (_, q) =>
                  v(cos((q / 16) * TAU) * r, 0.24 + sin((q / 16) * TAU) * r * 0.75, z),
                );
                pipe(t, ringed, 0.009, 3);
                void k;
              }
              pipe(t, bend([0, 0.3, 0.75], [0.1, 0.75, 1.05], [0.32, 0.62, 0.85], 7), 0.012, 4);
            },
            lit,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.35, -0.3], by: 0.1, every: 0.9 }, () => {
            m.at({ at: [0, 0.42, -0.34] }, () => {
              for (let q = 0; q < 2; q++)
                m.part(
                  q ? 'ginger' : 'marigold',
                  (t) => {
                    for (let i = q; i < 7; i += 2) {
                      const y = -0.16 + i * 0.05;
                      const r = Math.sqrt(Math.max(0.01, 1 - (y / 0.2) * (y / 0.2)));
                      prismY(t, ovalAt(14, 0, 0, 0.22 * r, 0.17 * r), y - 0.024, y + 0.023);
                    }
                    for (const s of SIDES)
                      if (!q) lathe(t, [p(0, 0.31), p(0.075, 0.13), p(0, 0.1)], 5, s * 0.13, 0.01);
                  },
                  satin,
                );
              eyes(m, 0, 0.04, -0.155, 0.08, 0.048);
              m.part('snow', (t) => egg(t, 0, -0.06, -0.155, 0.085, 0.05, 0.05, 9, 5));
              m.part('icing', (t) => ball(t, 0, -0.025, -0.205, 0.02, 0.8, 6, 3));
            });
            m.part('snow', (t) => {
              for (const s of SIDES) egg(t, s * 0.13, 0.05, -0.42, 0.07, 0.05, 0.1, 8, 4);
            });
          });
        });
      },
    );
    // The head, on its beam, bzzting to and fro over him.
    m.move({ k: 'bob', way: [0.32, 0, 0], every: 2.2 }, () => {
      m.part('sunflower', (t) => bx(t, -1.05, 1.62, 0.3, 0.52, 0.42, 0.5, 0.06), shiny);
      m.part(
        'ink',
        (t) => {
          bx(t, -1.05, 1.5, 0.3, 0.28, 0.14, 0.28, 0.03);
          for (const s of SIDES) ball(t, -1.05 + s * 0.11, 1.87, 0.04, 0.045, 1.1, 7, 4);
        },
        shiny,
      );
      m.part('gold', (t) => pipe(t, [v(-1.05, 1.52, 0.3), v(-1.05, 1.28, 0.3)], [0.1, 0.02], 9), shiny);
      m.part('flame', (t) => ball(t, -1.05, 1.24, 0.3, 0.03, 1, 6, 4), lit);
      m.lamp([-1.05, 1.15, 0.0], 'flame', 0.7, 2.6);
      m.part(
        'lagoon',
        (t) => pipe(t, bend([-1.05, 2.04, 0.3], [-0.9, h + 0.3, 0.3], [0.1, h + 0.05, 0.72], 7), 0.03, 5),
        satin,
      );
    });
    m.part(
      'chrome',
      (t) => {
        for (const y of [1.72, 1.92]) rod(t, v(-w, y, 0.52), v(w, y, 0.52), 0.03, 6);
      },
      shiny,
    );
    m.solid(-w - 0.15, w + 0.15, -1.15, 1.15, 1.4);
    m.place([0.6, 0, -1.55], 'work', 'work', 180);
    m.place([-1.1, 0, -1.55], 'watch', 'stand', 180);
  },
});
/** Like `prismY`, but along z: an outline in x and y, from z0 to z1. */
function prismZ2(t: Tris, q: readonly P2[], z0: number, z1: number): void {
  board(t, q, z0, z1 - z0, 0);
}

/** A printer, printing a printer, printing a printer. */
export const nest = piece({
  id: 'in_i022_2_nest',
  name: 'Printer printing a printer',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { deep: count('How deep', 4, 1, 5) },
  build(o, m) {
    const one = (k: number): void => {
      const c = ['tomato', 'sunflower', 'teal', 'plum', 'blue'][k % 5]!;
      m.part(
        c,
        (t) => {
          bx(t, 0, 0, 0, 1.5, 0.2, 1.1, 0.05);
          for (const s of SIDES) bx(t, s * 0.66, 0.15, 0.3, 0.14, 1.35, 0.2, 0.04);
          bx(t, 0, 1.42, 0.3, 1.46, 0.18, 0.24, 0.05);
        },
        shiny,
      );
      m.part('snow', (t) => bx(t, 0, 0.19, -0.05, 1.2, 0.04, 0.85, 0.01), satin);
      m.move({ k: 'bob', way: [0.2, 0, 0], every: 1.4 + k * 0.2 }, () => {
        m.part('ink', (t) => bx(t, 0, 1.12, 0.12, 0.26, 0.24, 0.26, 0.04), satin);
        m.part('gold', (t) => pipe(t, [v(0, 1.13, 0.1), v(0, 1.0, 0.1)], [0.06, 0.012], 7), shiny);
      });
      if (k + 1 < o.deep) m.at({ at: [0, 0.23, -0.08], scale: 0.48 }, () => one(k + 1));
      else m.part('gold', (t) => bx(t, 0, 0.23, -0.05, 0.14, 0.1, 0.14, 0.02), shiny);
    };
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.52, 0, 1.75, 0.08, 1.25, 0.03);
        for (const s of SIDES) for (const z of SIDES) bx(t, s * 0.74, 0, z * 0.48, 0.12, 0.53, 0.12, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'printer printing a printer',
        kind: 'once',
        secs: 3,
        sound: 'whirr',
        says: [
          'It’s printing a printer. That’s printing a printer.',
          'The smallest one’s printing a full stop.',
          'Nobody turn it off. We don’t know which one’s real.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.03, every: 0.14 }, () =>
          m.at({ at: [0, 0.6, 0] }, () => one(0)),
        ),
    );
    m.solid(-0.87, 0.87, -0.62, 0.62, 2.1);
  },
});

/** Houses, hot off the plate. */
export const street = piece({
  id: 'in_i022_2_street',
  name: 'Street of samples',
  shelf: 'show',
  zero: 'back',
  params: { n: count('Houses', 5, 2, 8) },
  build(o, m) {
    const w = o.n * 0.66 + 0.2;
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.62, -0.42, w, 0.1, 0.84, 0.03);
        for (const s of SIDES) bx(t, s * (w / 2 - 0.25), 0, -0.42, 0.4, 0.63, 0.6, 0.03);
      },
      satin,
    );
    m.part('meadow', (t) => soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.715, 0.735, -0.8, -0.05, 0.005), matt);
    const cs = ['coral', 'sunflower', 'lagoon', 'periwinkle', 'mauve', 'pistachio', 'rose', 'honey'];
    const says = [
      '“Ding dong.” Who lives there? An ant.',
      'Three beds. Very small beds.',
      'That one came out as a hat. We sold it.',
      'Semi-detached. We dropped it.',
      'Mind the doorstep. It’s still warm.',
    ];
    for (let i = 0; i < o.n; i++) {
      const x = w / 2 - 0.43 - i * 0.66;
      const tall = 0.42 + (i % 3) * 0.14;
      m.toy({ name: 'house', dusk: true, sound: 'click', says: [says[i % 5]!] }, () => {
        m.part(
          'bulb',
          (t) => {
            for (const s of SIDES) chip(t, x + s * 0.12, 0.735 + tall * 0.55, -0.675, 0.1, 0.12);
          },
          { glow: 0.95, casts: false, crease: 0 },
        );
        m.lamp([x, 1.0, -0.85], 'bulb', 0.28, 1.6);
      });
      m.at({ at: [x, 0.735, -0.45] }, () => {
        layers(m, cs[i % 8]!, 6, tall, () => [
          p(-0.24, -0.22),
          p(0.24, -0.22),
          p(0.24, 0.22),
          p(-0.24, 0.22),
        ]);
        m.at({ at: [0, tall, 0] }, () => {
          if (i % 3 === 2)
            layers(m, 'tomato', 6, 0.3, (k) => ovalAt(12, 0, 0, 0.33 * (1 - k), 0.33 * (1 - k)));
          else
            layers(m, i % 2 ? 'navy' : 'tomato', 6, 0.28, (k) => [
              p(-0.29 * (1 - k), -0.27),
              p(0.29 * (1 - k), -0.27),
              p(0.29 * (1 - k), 0.27),
              p(-0.29 * (1 - k), 0.27),
            ]);
        });
        m.part('navy', (t) => chip(t, 0, 0, -0.226, 0.12, 0.2), flat);
      });
    }
  },
});

/** Reels of house. */
export const reel = piece({
  id: 'in_i022_2_reel',
  name: 'Reel of wall',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { c: skin('coral', 'What’s on it'), r: size('How big', 0.72, 0.4, 1.2, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'snow',
      (t) => {
        for (const s of SIDES) board(t, round(24, r, 0, r + 0.12), s * 0.24 - 0.03, 0.06, 0.015);
      },
      satin,
    );
    m.toy(
      {
        name: 'reel',
        kind: 'once',
        secs: 2.6,
        sound: 'whirr',
        says: ['Forty kilometres of kitchen.', 'You just need a kettle and a permit.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, r + 0.12, 0], rate: 0.4 }, () => {
          m.part(
            o.c,
            (t) => {
              for (let i = 0; i < 6; i++)
                board(t, round(22, r * (0.8 + (i % 2) * 0.03), 0, r + 0.12), -0.2 + i * 0.068, 0.062);
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES)
                for (let i = 0; i < 3; i++)
                  board(
                    t,
                    round(9, r * 0.16, cos(i * 2.09) * r * 0.48, r + 0.12 + sin(i * 2.09) * r * 0.48),
                    s * 0.275 - 0.003,
                    0.006,
                  );
            },
            flat,
          );
        }),
    );
    m.part(
      'teal',
      (t) => {
        for (const s of SIDES)
          for (const q of SIDES) rod(t, v(0, r + 0.12, s * 0.34), v(q * r * 0.6, 0, s * 0.36), 0.045, 6);
        rod(t, v(0, r + 0.12, -0.36), v(0, r + 0.12, 0.36), 0.06, 8);
      },
      satin,
    );
    m.solidRound(0, 0, r * 0.75, 1.5);
  },
});

/** A sofa of layers, and a chair that came out sideways. */
export const sofa = piece({
  id: 'in_i022_2_sofa',
  name: 'Printed sofa',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('sunflower', 'Colour') },
  build(o, m) {
    layers(m, o.c, 5, 0.42, (k) =>
      ovalAt(20, 0, 0, 0.92 - (k < 0.2 ? 0.08 : 0), 0.46 - (k < 0.2 ? 0.05 : 0)),
    );
    m.at({ at: [0, 0.42, 0] }, () =>
      layers(m, o.c, 6, 0.55, (k) => {
        const [a, b] = [
          ovalAt(24, 0, 0, 0.92, 0.46).filter(([, z]) => z >= -0.05),
          ovalAt(24, 0, 0, 0.68, 0.24)
            .filter(([, z]) => z >= -0.05)
            .reverse(),
        ];
        return k > 0.55 ? [...a, ...b].map(([x, z]) => p(x * (1 - (k - 0.55) * 0.3), z)) : [...a, ...b];
      }),
    );
    m.solid(-0.9, 0.9, -0.42, 0.46, 0.45);
    for (const s of SIDES) m.place([s * 0.36, 0.43, -0.08], 'rest', 'sit', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I022-2',
  name: 'House printer lab',
  w: 10.4,
  d: 6.5,
  h: 3.6,
  floor: 'concrete',
  paper: 'plain',
  dim: 0.4,
  paint: {
    floor: 'mist',
    floor2: 'snow',
    wall: 'lagoon',
    wall2: 'teal',
    trim: 'snow',
    wood: 'larch',
    one: 'teal',
    two: 'coral',
    three: 'sunflower',
  },
  says: [
    'It’ll be a street by Friday.',
    'Everything’s lovely if you don’t lean on it.',
    'We printed the coffee once. Never again.',
    'The cat’s at 52 per cent.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: -0.4, w: 2.2, h: 1.7, up: 1.0 },
    { kind: 'window', wall: 'back', along: 3.2, w: 2.2, h: 1.3, up: 1.75 },
  ],
  pieces: [
    { p: 'in_i022_2_printer', at: [0.65, 0, 1.05], deg: 5, o: { w: 3.8, h: 3.05 } },
    { p: 'in_i022_2_nest', at: [-2.95, 0, -0.75], deg: -20, o: { deep: 4 } },
    { p: 'in_i022_2_street', wall: ['back', 3.25], o: { n: 5 } },
    { p: 'in_i022_2_sofa', at: [3.45, 0, -1.2], deg: 34, o: { c: 'sunflower' } },
    { p: 'in_i022_2_reel', at: [4.0, 0, 1.0], deg: 58, o: { c: 'coral', r: 0.7 } },
    { p: 'in_i022_2_reel', at: [4.1, 0, 2.45], deg: 20, o: { c: 'periwinkle', r: 0.6 } },
    { p: 'in_pallet', at: [-4.3, 0, -2.4], deg: 12, o: { n: 4, skin: 'larch' } },
    { p: 'in_pendant', at: [2.6, 0, -1.0], o: { skin: 'sunflower', drop: 0.9, kind: 'ball' } },
    { p: 'in_pendant', at: [-2.9, 0, -1.4], o: { skin: 'sunflower', drop: 0.75, kind: 'ball' } },
    { p: 'in_pendant', at: [0.5, 0, -0.6], o: { skin: 'sunflower', drop: 0.65, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.9], o: { w: 1.6 } },
  ],
};
export default room;
