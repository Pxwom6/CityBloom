import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import { ball, bend, board, box, cos, drum, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { shiny, matt, flat, lit, rod, laidOut, blot, cloth, lamp, eyes, bird, block } from './_terraces';

/** How much smaller a shell is, i steps along. */
const shrink = (i: number): number => {
  let k = 1;
  for (let j = 0; j < i; j++) k *= 0.9003;
  return k;
};

/** The shell one listens to, as big as an armchair. It is on the telephone network, and it is always the sea. */
export const shell = piece({
  id: 'in_r101_shell',
  name: 'Shell telephone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('butter') },
  build(o, m) {
    m.solidRound(0, 0, 0.45, 1.3);
    m.part('larch', (t) => {
      drum(t, 0, 0, 0, 0.1, 0.42, 14, 0.03);
      drum(t, 0, 0, 0.1, 0.42, 0.16, 10, 0.02, 0.2);
    });
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.13, 0.5, -0.24, 0.085, 0.9, 10, 5);
        rod(t, v(0, 0.44, -0.2), v(0, 0.56, -0.26), 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'shell telephone',
        kind: 'once',
        secs: 2.6,
        sound: 'ring',
        says: [
          'It’s for you. It’s the sea.',
          'Shhhhhhh. (It always says that.)',
          'Wrong number. It was a whelk.',
          'It says the tide’s out. It’ll ring back.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.42, 0], by: 0.08, every: 0.16 }, () =>
          m.at({ at: [0, 0.86, 0.02], deg: 24, lean: -12, tip: 62, scale: 1.1 }, () => {
            const n = 26;
            const way = Array.from({ length: n }, (_, i) => {
              const k = shrink(i);
              return v(cos(i * 0.62) * 0.3 * k, -0.18 + (1 - k) * 0.88, sin(i * 0.62) * 0.3 * k);
            });
            const thick = way.map((_, i) => 0.27 * shrink(i));
            m.part(o.skin, (t) => pipe(t, way, thick, 9), shiny);
            m.part(
              'coral',
              (t) => {
                for (let i = 3; i < 17; i += 2) {
                  const k = shrink(i);
                  const [c, s] = [cos(i * 0.62), sin(i * 0.62)];
                  const y = -0.18 + (1 - k) * 0.88;
                  pipe(
                    t,
                    [v(c * 0.54 * k, y + 0.05, s * 0.54 * k), v(c * 0.72 * k, y + 0.1, s * 0.72 * k)],
                    [0.07 * k, 0.01],
                    6,
                  );
                }
              },
              shiny,
            );
            // Its mouth, pink, to be spoken into.
            m.at({ at: [0.32, -0.2, -0.04], lean: -100, tip: 0 }, () => {
              m.part(
                o.skin,
                (t) => lathe(t, [p(0.25, -0.06), p(0.41, 0.16), p(0.38, 0.19), p(0.2, 0.0)], 14),
                shiny,
              );
              m.part('flamingo', (t) => lathe(t, [p(0.36, 0.17), p(0.2, 0.04), p(0, -0.02)], 14), shiny);
            });
          }),
        ),
    );
    // The curly wire, and where it goes: into the sand.
    m.part('tomato', (t) =>
      pipe(
        t,
        Array.from({ length: 40 }, (_, i) =>
          v(
            -0.12 - i * 0.022 + cos(i * 1.3) * 0.035,
            0.12 + sin(i * 1.3) * 0.035 + (i < 6 ? (6 - i) * 0.045 : 0),
            0.12 + i * 0.012,
          ),
        ),
        0.013,
        4,
      ),
    );
  },
});

/** What cannot be swept up. It has been here longer than they have, and somebody has built on it. */
export const dune = piece({
  id: 'in_r101_dune',
  name: 'Sand that won’t be swept up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.62, 0.9);
    m.part(
      'butter',
      (t) => lathe(t, [p(0.92, 0.0), p(0.72, 0.1), p(0.42, 0.24), p(0.2, 0.3), p(0, 0.31)], 18),
      matt,
    );
    m.part(
      'butter',
      (t) => {
        laidOut(t, blot(0.5, 0.95, -0.62, 1), 0.006);
        laidOut(t, blot(0.28, 1.75, -1.0, 3), 0.007);
        laidOut(t, blot(0.17, 2.35, -1.5, 5, 10), 0.006);
        laidOut(t, blot(0.34, -0.3, -1.05, 2, 12), 0.007);
      },
      { ...flat, gloss: 0 },
    );
    m.part(
      'waffle',
      (t) => {
        block(t, 0, 0.22, 0, 0.62, 0.3, 0.46, 0.03);
        for (const [x, z] of [
          [-0.32, -0.22],
          [0.32, -0.22],
          [-0.32, 0.22],
          [0.32, 0.22],
        ] as const) {
          drum(t, x, z, 0.14, 0.66, 0.13, 10, 0.015, 0.115);
          for (let i = 0; i < 4; i++)
            block(
              t,
              x + cos(i * 1.57 + 0.78) * 0.08,
              0.65,
              z + sin(i * 1.57 + 0.78) * 0.08,
              0.06,
              0.07,
              0.06,
              0.01,
            );
        }
        drum(t, 0, 0.04, 0.5, 0.86, 0.17, 12, 0.015, 0.15);
        for (let i = 0; i < 5; i++)
          block(t, cos(i * 1.257) * 0.11, 0.85, 0.04 + sin(i * 1.257) * 0.11, 0.07, 0.08, 0.07, 0.01);
      },
      matt,
    );
    m.part(
      'crust-',
      (t) =>
        board(t, [p(-0.09, 0.24), p(0.09, 0.24), p(0.09, 0.38), p(0, 0.45), p(-0.09, 0.38)], -0.238, 0.02),
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, y] of [
          [-0.22, 0.4],
          [0.22, 0.4],
        ] as const)
          lathe(t, [p(0.05, y), p(0.03, y + 0.02), p(0, y + 0.02)], 8, x, -0.24);
      },
      shiny,
    );
    m.part('oak', (t) => rod(t, v(0, 0.85, 0.04), v(0, 1.2, 0.04), 0.012, 5));
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 1, 0.04], by: 0.35, every: 1.7 }, () =>
      m.part('tomato', (t) => board(t, [p(0, 1.02), p(0, 1.2), p(-0.26, 1.11)], 0.03, 0.02), matt),
    );
    // Who lives there.
    m.toy(
      {
        name: 'sandcastle',
        kind: 'once',
        secs: 2.6,
        sound: 'scratch',
        says: [
          'Do you mind? This is private property.',
          'Three bedrooms, sea view, no sea.',
          'He says if you’re sweeping, start with your own shell.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.4, 0], time: 0.3 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0.04], by: 0.16, every: 0.5 }, () =>
            m.at({ at: [0, 0.6, 0.02], scale: 0.9 }, () => {
              m.part(
                'poppy',
                (t) => {
                  ball(t, 0, 0.08, 0, 0.13, 0.6, 11, 5);
                  for (const s of [-1, 1]) {
                    pipe(
                      t,
                      bend([s * 0.1, 0.09, 0], [s * 0.21, 0.1, -0.02], [s * 0.18, 0.22, -0.05], 3),
                      0.022,
                      5,
                    );
                    ball(t, s * 0.18, 0.26, -0.05, 0.062, 1, 8, 5);
                    rod(t, v(s * 0.05, 0.13, -0.04), v(s * 0.055, 0.21, -0.06), 0.011, 4);
                  }
                },
                shiny,
              );
              eyes(m, 0, 0.225, -0.07, 0.056, 0.026);
            }),
          ),
        ),
    );
  },
});

/** Paint, in stripes as thin as a stick of rock's, for between the windows. */
export const stripes = piece({
  id: 'in_r101_stripes',
  name: 'Thin stripes',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2, 0.2, 10, 0.02), h: size('Height', 3, 0.1, 4, 0.02), skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.24));
        const e = o.w / n;
        for (let i = 0; i < n; i++)
          box(t, -o.w / 2 + e * (i + 0.25), -o.w / 2 + e * (i + 0.75), 0, o.h, -0.004, 0, [
            'z+',
            'y-',
            'y+',
            'x-',
            'x+',
          ]);
      },
      { crease: 0, casts: false, gloss: 0.1 },
    );
  },
});

/** The broom, worn down to a hand's breadth, and the heap it has just made. */
export const broom = piece({
  id: 'in_r101_broom',
  name: 'Worn-out broom',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'broom',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: ['There. All gone.', 'It’s back.', 'That’s Tuesday’s. This is Wednesday’s.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.35, 0], by: 0.22, every: 0.6 }, () => {
          m.part('larch', (t) => rod(t, v(0, 0.2, -0.12), v(0, 1.42, 0.16), 0.022, 7), { gloss: 0.4 });
          m.part('lagoon', (t) => soft(t, -0.2, 0.2, 0.13, 0.22, -0.18, -0.08, 0.02), { gloss: 0.6 });
          m.part('honey', (t) => {
            for (let i = 0; i < 8; i++)
              box(t, -0.19 + i * 0.049, -0.155 + i * 0.049, 0.02 + (i % 3) * 0.03, 0.14, -0.17, -0.09);
          });
        }),
    );
    m.part('butter', (t) => lathe(t, [p(0.2, 0), p(0.1, 0.06), p(0, 0.09)], 10, 0.02, -0.38), matt);
  },
});

/** A deckchair, the only one, in the best stripes. */
export const deckchair = piece({
  id: 'in_r101_deckchair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('one', 'Stripe'), b: skin('snow', 'And stripe') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.36, 0.0, -0.55), v(s * 0.36, 1.12, 0.52), 0.028);
          rod(t, v(s * 0.31, 0.0, 0.42), v(s * 0.31, 0.5, -0.5), 0.028);
        }
        rod(t, v(-0.38, 1.1, 0.5), v(0.38, 1.1, 0.5), 0.028);
        rod(t, v(-0.38, 0.46, -0.44), v(0.38, 0.46, -0.44), 0.028);
        rod(t, v(-0.36, 0.05, 0.38), v(0.36, 0.05, 0.38), 0.022);
      },
      { gloss: 0.4 },
    );
    const line = [
      v(0, 1.1, 0.48),
      v(0, 0.72, 0.36),
      v(0, 0.42, 0.18),
      v(0, 0.33, -0.05),
      v(0, 0.36, -0.26),
      v(0, 0.47, -0.45),
    ];
    const n = 7;
    for (const [c, odd] of [
      [o.a, 0],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = odd; i < n; i += 2) {
            const [x0, x1] = [-0.3 + (i * 0.6) / n, -0.3 + ((i + 1) * 0.6) / n];
            cloth(t, [line.map((q) => v(x0, q[1], q[2])), line.map((q) => v(x1, q[1], q[2]))]);
          }
        },
        matt,
      );
    m.place([0, 0.34, 0.02], 'rest', 'sit');
  },
});

/** A bed out of the wind: a striped windbreak for a headboard, hammered straight into the floor. */
export const windbreak = piece({
  id: 'in_r101_windbreak',
  name: 'Windbreak',
  shelf: 'beds',
  zero: 'back',
  solid: 'none',
  params: { w: size('Width', 3.2, 1.4, 5, 0.1) },
  build(o, m) {
    const n = Math.round(o.w / 0.52);
    const at = (i: number) => v(-o.w / 2 + (i * o.w) / n, 0, i % 2 ? -0.06 : -0.17);
    m.part('larch', (t) => {
      for (let i = 0; i <= n; i++) {
        const [x, , z] = at(i);
        rod(t, v(x, 0, z), v(x, 1.24 + (i % 2) * 0.05, z), 0.022, 6);
      }
    });
    const cs = ['one', 'snow', 'two', 'sunflower', 'snow'];
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let k = q; k < n * 3; k += cs.length) {
            const [i, f] = [Math.floor(k / 3), (k % 3) / 3];
            const [a, b] = [at(i), at(i + 1)];
            const pt = (g: number, y: number) => v(a[0] + (b[0] - a[0]) * g, y, a[2] + (b[2] - a[2]) * g);
            cloth(t, [
              [pt(f, 0.3), pt(f, 1.14)],
              [pt(f + 1 / 3, 0.3), pt(f + 1 / 3, 1.14)],
            ]);
          }
        },
        { crease: 0, gloss: 0 },
      ),
    );
  },
});

/** A seaside bucket the wrong way up, with a lamp in it. */
export const bucketLamp = piece({
  id: 'in_r101_bucket',
  name: 'Bucket lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { skin: skin('two'), drop: size('How far down', 1.2, 0.3, 2.4, 0.1) },
  build(o, m) {
    const y = -o.drop;
    lamp(
      m,
      {
        at: [0, y - 0.18, 0],
        power: 1.25,
        reach: 5,
        says: ['It used to be for crabs.', 'Click. (One grain of sand falls out.)'],
      },
      () => {
        m.part('linen-', (t) => rod(t, v(0, 0, 0), v(0, y + 0.2, 0), 0.012, 4), flat);
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0.27, y - 0.12), p(0.26, y - 0.08), p(0.175, y + 0.2), p(0, y + 0.2)], 16);
          },
          { gloss: 0.8 },
        );
        m.part(
          'snow',
          (t) => {
            lathe(t, [p(0.285, y - 0.13), p(0.285, y - 0.08), p(0.255, y - 0.08)], 16);
            pipe(t, bend([-0.27, y - 0.1, 0], [0, y - 0.52, -0.16], [0.27, y - 0.1, 0], 8), 0.014, 5);
          },
          shiny,
        );
        m.part('butter', (t) => lathe(t, [p(0, y + 0.18), p(0.165, y + 0.17), p(0.255, y - 0.11)], 16), {
          glow: 0.7,
          casts: false,
        });
        m.part('bulb', (t) => ball(t, 0, y + 0.02, 0, 0.075, 1.1, 8, 5), lit);
      },
    );
  },
});

/** A lighthouse for a night light: it goes round, slowly, so as not to wake anybody. */
export const lighthouse = piece({
  id: 'in_r101_lighthouse',
  name: 'Lighthouse lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 2, 0.1) },
  build(o, m) {
    m.solidRound(0, 0, 0.2 * o.s, 1.2 * o.s);
    m.at({ scale: o.s }, () => {
      const r = (y: number) => 0.2 - y * 0.1;
      for (let i = 0; i < 5; i++)
        m.part(
          i % 2 ? 'snow' : 'tomato',
          (t) => lathe(t, [p(r(i * 0.16), i * 0.16), p(r(i * 0.16 + 0.16), i * 0.16 + 0.16)], 14),
          { gloss: 0.7 },
        );
      m.part(
        'snow',
        (t) => {
          drum(t, 0, 0, 0.8, 0.84, 0.17, 14, 0.01);
          lathe(t, [p(0.16, 1.05), p(0, 1.05)], 12);
        },
        { gloss: 0.7 },
      );
      m.part('tomato', (t) => lathe(t, [p(0.165, 1.04), p(0.03, 1.17), p(0, 1.22)], 12), shiny);
      lamp(
        m,
        {
          name: 'lighthouse',
          at: [0, 0.96, -0.24],
          power: 1.1,
          reach: 4.2,
          says: ['Rocks to the left: that’s Dad’s shoes.', 'Round it goes. Zzz.'],
        },
        () => {
          m.part('bulb', (t) => drum(t, 0, 0, 0.84, 1.04, 0.1, 12, 0.01), lit);
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0.94, 0], rate: 0.16 }, () =>
            m.part(
              'bulb',
              (t) => {
                for (const s of [-1, 1]) pipe(t, [v(s * 0.1, 0.94, 0), v(s * 0.6, 0.94, 0)], [0.05, 0.16], 9);
              },
              { clear: true, glow: 0.35, casts: false, gloss: 0 },
            ),
          );
        },
      );
    });
  },
});

/** A gull with a chip that isn't his. */
export const gull = piece({
  id: 'in_r101_gull',
  name: 'Gull with a chip',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 1.6,
        sound: 'honk',
        says: ['What chip?', 'He found it. In your hand.', 'He’s had four breakfasts.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.4 }, () => {
          bird(m, 'snow', { wing: 'steel', tail: 'coal', s: 1.15 });
          m.part('sunflower', (t) => soft(t, -0.12, 0.12, 0.345, 0.38, -0.225, -0.19, 0.01));
        }),
    );
  },
});

/** A surfboard, stood up to dry since the summer before last. */
export const surfboard = piece({
  id: 'in_r101_surfboard',
  name: 'Surfboard',
  shelf: 'walls',
  zero: 'back',
  solid: 'none',
  params: { skin: skin('two') },
  build(o, m) {
    m.at({ at: [0, 0, -0.14], lean: 3, tip: -5 }, () => {
      const half = (y: number) =>
        0.31 * Math.sqrt(Math.max(0, 1 - ((y - 1.05) / 1.06) * ((y - 1.05) / 1.06)));
      const line = (k: number) => {
        const q = Array.from({ length: 13 }, (_, i) => 0.02 + (i * 2.06) / 12);
        return [...q.map((y) => p(half(y) * k, y)), ...q.reverse().map((y) => p(-half(y) * k, y))];
      };
      m.part(o.skin, (t) => board(t, line(1), -0.04, 0.07, 0.02), shiny);
      m.part('snow', (t) => board(t, line(0.34), -0.05, 0.02), flat);
      m.part('sunflower', (t) => board(t, line(0.14), -0.056, 0.01), flat);
    });
  },
});

/** The beach-hut terrace: as narrow as a hut, as striped as a stick of rock, and full of sand. */
const room: RoomRecipe = {
  v: 1,
  id: 'R101',
  name: 'Beach-hut terrace',
  w: 7.4,
  d: 5.8,
  h: 3.1,
  yaw: -0.22,
  floor: 'boards',
  dim: 0.35,
  paint: { floor: 'larch', floor2: 'crust', wood: 'larch', trim: 'snow', wall: 'rose' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.8, w: 1.15, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -0.8, w: 1.25, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: 0.55, w: 1.7, h: 1.25, up: 1.15, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -2.7, w: 0.85, h: 0.85, up: 1.6, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'right', along: 0.1, w: 1.2, h: 1.05, up: 1.25 },
  ],
  pieces: [
    { p: 'in_r101_stripes', wall: ['back', 2.58, 0.13], o: { w: 2.2, h: 2.95 } },
    { p: 'in_r101_stripes', wall: ['back', -1.23, 0.13], o: { w: 1.7, h: 2.95 } },
    { p: 'in_r101_stripes', wall: ['back', -3.43, 0.13], o: { w: 0.48, h: 2.95 } },
    { p: 'in_r101_stripes', wall: ['back', 0.55, 0.13], o: { w: 1.7, h: 0.9 } },
    { p: 'in_r101_stripes', wall: ['back', 0.55, 2.5], o: { w: 1.7, h: 0.58 } },
    { p: 'in_r101_stripes', wall: ['back', -2.65, 0.13], o: { w: 0.96, h: 1.4 } },
    { p: 'in_r101_stripes', wall: ['back', -2.65, 2.52], o: { w: 0.96, h: 0.56 } },
    { p: 'in_r101_stripes', wall: ['right', 1.85, 0.13], o: { w: 2.0, h: 2.95 } },
    { p: 'in_r101_stripes', wall: ['right', -1.75, 0.13], o: { w: 2.2, h: 2.95 } },
    { p: 'in_r101_stripes', wall: ['right', 0.1, 2.4], o: { w: 1.4, h: 0.68 } },
    { p: 'in_r101_dune', at: [-2.75, 0, 2.0] },
    { p: 'in_r101_broom', at: [-1.55, 0, 2.5], deg: -12 },
    { p: 'in_r101_shell', at: [-0.2, 0, 1.75], deg: -8 },
    { p: 'in_r101_gull', wall: ['back', 0.95, 1.15] },
    { p: 'in_r101_surfboard', wall: ['back', -1.35] },
    { p: 'in_r101_deckchair', at: [0.75, 0, 0.75], deg: 22, o: { a: 'tomato', b: 'snow' } },
    { p: 'in_counter', wall: ['right', 0.25], o: { w: 1.9, skin: 'one', has: 'both' } },
    { nook: 'table', at: [-1.6, 0, -1.35] },
    { p: 'in_r101_windbreak', wall: ['left', 0.55], o: { w: 3.2 } },
    {
      p: 'in_bed',
      at: [3.48, 0, 1.45],
      deg: 90,
      o: { w: 1.5, l: 1.9, quilt: 'three', pattern: 'stripes', head: 'square', skin: 'larch' },
    },
    { p: 'in_r101_lighthouse', at: [3.05, 0, 0.42], o: { s: 1 } },
    { nook: 'bed', at: [3.48, 0, -0.75], deg: 90 },
    { nook: 'fond', at: [2.6, 0, -2.15], deg: 90 },
    { p: 'in_r101_bucket', at: [-1.25, 0, 0.9], o: { skin: 'tomato', drop: 0.95 } },
    { p: 'in_r101_bucket', at: [1.9, 0, 1.9], o: { skin: 'lagoon', drop: 0.75 } },
    { p: 'in_flag', wall: ['back', 0, 2.95], o: { w: 7, kind: 'bunting' } },
    { nook: 'pet', at: [-0.45, 0, 0.55], deg: 20 },
    { p: 'in_doormat', at: [0.8, 0, -2.5], o: { skin: 'sunflower' } },
    { nook: 'two', at: [0.3, 0, -1.0] },
  ],
};
export default room;
