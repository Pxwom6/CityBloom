import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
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
  sin,
  v,
} from '../../../../inside/shapes';
import { TAU, around, bx, critter, flat, half, lit, mat, matt, ring, rod, shiny, warp } from './_rest';

/** The keeper's lodge: the mill turns, and so does everything in it. Everything but the tea. */

/** A round mat that goes round, with whatever is on it: chair, table or cat. */
const round2 = (m: RoomMaker, r: number, c: string, c2: string) => {
  m.part(c, (t) => drum(t, 0, 0, 0.0, 0.05, r, 28, 0.02), matt);
  m.part(
    c2,
    (t) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        ring(t, 0, 0.055, 0, r * 0.72, r * 0.9, 3, a, a + 0.55);
      }
    },
    flat,
  );
};

/** His armchair, going round. He is quite used to it. */
export const chair = piece({
  id: 'in_wind_chair',
  name: 'Armchair that turns',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.toy(
      {
        name: 'armchair that turns',
        kind: 'once',
        secs: 6,
        sound: 'creak',
        says: [
          'He sees the whole room. Every six seconds.',
          'He says it’s the world that goes round. He’s right, too.',
          '“Evening.” …“Evening.” …“Evening.”',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.1667 }, () => {
          round2(m, 0.82, 'sunflower', 'snow');
          m.at({ at: [0, 0.05, 0], deg: 12 }, () => {
            m.part(
              o.skin,
              (t) => {
                bx(t, 0, 0.12, 0, 0.98, 0.3, 0.84, 0.1);
                bx(t, 0, 0.3, 0.36, 1.0, 0.98, 0.28, 0.13);
                for (const s of [-1, 1]) {
                  bx(t, s * 0.47, 0.14, -0.02, 0.22, 0.52, 0.84, 0.1);
                  bx(t, s * 0.4, 0.92, 0.2, 0.16, 0.36, 0.3, 0.07);
                }
              },
              { gloss: 0.1 },
            );
            m.part(
              'larch',
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.3, 0.36]) rod(t, v(s * 0.38, 0.14, z), v(s * 0.4, 0, z), 0.04, 6);
              },
              half,
            );
            // The keeper: an old goat in a cardigan, with his knitting going the other way.
            m.at({ at: [0, 0.32, -0.02], scale: 1.12 }, () =>
              critter(m, {
                c: 'ivory',
                muzzle: 'snow',
                belly: 'snow',
                inner: 'icing',
                ear: 'floppy',
                sit: true,
                arms: 'front',
                body: () => {
                  m.part(
                    'teal',
                    (t) => lathe(t, [p(0.222, 0.08), p(0.222, 0.18), p(0.198, 0.35), p(0.135, 0.51)], 14),
                    matt,
                  );
                  m.part(
                    'butter',
                    (t) => {
                      for (let i = 0; i < 3; i++)
                        ball(t, 0, 0.16 + i * 0.1, -0.215 + i * 0.024, 0.021, 1, 6, 4);
                    },
                    half,
                  );
                },
                head: () => {
                  m.part(
                    'snow',
                    (t) => lathe(t, [p(0.08, -0.13), p(0.06, -0.26), p(0, -0.36)], 9, 0, -0.15),
                    matt,
                  );
                  m.part(
                    'sand',
                    (t) => {
                      for (const s of [-1, 1])
                        pipe(
                          t,
                          [v(s * 0.08, 0.17, 0), v(s * 0.13, 0.32, 0.05), v(s * 0.2, 0.36, 0.16)],
                          [0.045, 0.035, 0.012],
                          7,
                        );
                    },
                    half,
                  );
                  m.part(
                    'gold',
                    (t) => {
                      for (const s of [-1, 1])
                        warp(
                          t,
                          (q) => hoop(q, 0, 0, 0, 0.056, 0.01, 12, 4),
                          (x, y, z) => [x + s * 0.082, z + 0.03, y - 0.21],
                        );
                    },
                    shiny,
                  );
                },
              }),
            );
          });
        }),
    );
    m.solidRound(0, 0, 0.8, 1.2);
  },
});

/** The tea table. The table turns; the tea does not. Nobody knows. */
export const table = piece({
  id: 'in_wind_table',
  name: 'Table that turns, tea that doesn’t',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('larch') },
  build(o, m) {
    m.toy(
      {
        name: 'tea',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'The table turns. The tea doesn’t. We’ve asked it.',
          'Round go the biscuits. Pass one as it passes.',
          'It’s the only thing here that knows where it is.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => {
          m.part(
            o.skin,
            (t) => {
              drum(t, 0, 0, 0.66, 0.73, 0.72, 30, 0.02);
              lathe(t, [p(0.4, 0), p(0.36, 0.07), p(0.09, 0.16), p(0.08, 0.66)], 16);
            },
            { gloss: 0.6 },
          );
          for (const [i, c] of ['poppy', 'snow'].entries())
            m.part(
              c,
              (t) => {
                for (let k = i; k < 12; k += 2) {
                  const [a, b] = [(k / 12) * TAU, ((k + 1) / 12) * TAU];
                  ring(t, 0, 0.735, 0, 0.3, 0.68, 2, a, b);
                }
              },
              flat,
            );
          m.part(
            'waffle',
            (t) => {
              for (let i = 0; i < 5; i++) {
                const a = (i / 5) * TAU;
                drum(t, cos(a) * 0.5, sin(a) * 0.5, 0.735, 0.775, 0.085, 12, 0.012);
              }
            },
            matt,
          );
          m.part(
            'choc',
            (t) => {
              for (let i = 0; i < 5; i++) {
                const a = (i / 5) * TAU;
                for (let k = 0; k < 3; k++)
                  ball(
                    t,
                    cos(a) * 0.5 + cos(k * 2.1) * 0.04,
                    0.778,
                    sin(a) * 0.5 + sin(k * 2.1) * 0.04,
                    0.014,
                    0.8,
                    5,
                    3,
                  );
              }
            },
            matt,
          );
        });
        m.part(
          'blue',
          (t) => {
            lathe(
              t,
              [p(0, 0.75), p(0.1, 0.75), p(0.17, 0.84), p(0.165, 0.95), p(0.09, 1.04), p(0, 1.05)],
              16,
            );
            pipe(t, [v(0.13, 0.87, 0), v(0.25, 0.92, 0), v(0.31, 1.03, 0)], [0.042, 0.032, 0.024], 7);
            pipe(t, bend([-0.13, 0.98, 0], [-0.34, 0.96, 0], [-0.14, 0.82, 0], 5), 0.018, 5);
            ball(t, 0, 1.09, 0, 0.032, 1, 8, 5);
          },
          shiny,
        );
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [0.32, 1.06 + i * 0.02, 0], by: 0.3, rate: 0.5, rise: 0.35 },
            () =>
              m.part('snow', (t) => ball(t, 0.33 + (i - 1) * 0.03, 1.1, 0, 0.032, 1.4, 6, 4), {
                casts: false,
              }),
            false,
          );
      },
    );
    m.solidRound(0, 0, 0.72, 1);
    m.place([0.35, 0, -1.1], 'rest', 'stand', 180);
  },
});

/** A cat, on a cushion, going round. She has stopped minding which way the fire is. */
export const cat = piece({
  id: 'in_wind_cat',
  name: 'Cat that turns',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.toy(
      {
        name: 'cat that turns',
        kind: 'once',
        secs: 4,
        sound: 'meow',
        says: [
          'Me— —eow. (Half of it was over there.)',
          'She chases her tail by sitting still.',
          'Evenly toasted.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => {
          round2(m, 0.62, 'violet', 'butter');
          m.part('flamingo', (t) => drum(t, 0, 0, 0.05, 0.2, 0.44, 22, 0.07), matt);
          m.at({ at: [0, 0.18, 0.02], deg: 25, scale: 1.0 }, () =>
            critter(m, {
              c: o.skin,
              belly: 'snow',
              muzzle: 'snow',
              ear: 'cat',
              sit: true,
              arms: 'front',
              tail: 'long',
              asleep: true,
            }),
          );
        }),
    );
  },
});

/** The mill's own axle, down through the ceiling, and the big wooden wheel it turns. */
export const axle = piece({
  id: 'in_wind_axle',
  name: 'Axle of the mill',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 3.3, 2, 5, 0.1), skin: skin('chestnut') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.16, 0.42, 22, 0.03);
      },
      half,
    );
    const cog = (y: number, r: number, n: number, c: string) => {
      m.part(
        c,
        (t) => {
          drum(t, 0, 0, y, y + 0.14, r, 30, 0.02);
          around(n, r + 0.04, (x, z) => {
            ball(t, x, y + 0.07, z, 0.062, 1, 6, 4);
          });
        },
        { gloss: 0.5 },
      );
    };
    m.toy(
      {
        name: 'mill wheel',
        on: true,
        sound: 'creak',
        says: [
          'That goes all the way up to the sails.',
          'Stop that and the whole hill goes quiet.',
          'Creeeak. That’s it saying hello.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
          m.part(
            o.skin,
            (t) => {
              rod(t, v(0, 0.14, 0), v(0, o.h, 0), 0.14, 10);
            },
            half,
          );
          cog(1.95, 0.82, 20, 'larch');
          cog(1.45, 0.42, 11, 'sunflower');
          m.part(
            'poppy',
            (t) => {
              for (const y of [0.5, 0.95, 2.6, 3.0]) drum(t, 0, 0, y, y + 0.1, 0.152, 12, 0.01);
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * TAU;
                bx(t, cos(a) * 0.45, 2.09, sin(a) * 0.45, 0.12, 0.03, 0.12, 0.01);
              }
            },
            half,
          );
        });
        m.at({ at: [-1.06, 0, -0.62] }, () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.24 }, () => {
            cog(1.95, 0.36, 10, 'teal');
            m.part(o.skin, (t) => rod(t, v(0, 1.5, 0), v(0, o.h, 0), 0.06, 7), half);
          });
        });
      },
    );
    m.solidRound(0, 0, 0.42, 1.4);
  },
});

/** A row of pinwheels, for the window; every one of them round. */
export const pinwheels = piece({
  id: 'in_wind_pinwheels',
  name: 'Pinwheels for the window',
  shelf: 'show',
  zero: 'back',
  params: { n: count('How many', 5, 2, 8), skin: skin('leaf') },
  build(o, m) {
    const w = o.n * 0.52 + 0.1;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.24, w, 0.42, 0.4, 0.04);
      },
      half,
    );
    m.part('soot', (t) => mat(t, -w / 2 + 0.05, w / 2 - 0.05, -0.4, -0.08, 0.424), flat);
    const cs = [
      ['poppy', 'butter'],
      ['blue', 'snow'],
      ['sunflower', 'flamingo'],
      ['teal', 'butter'],
      ['violet', 'snow'],
    ];
    m.toy(
      {
        name: 'pinwheels',
        on: true,
        sound: 'whirr',
        says: [
          'We planted them in March. Look at them go.',
          'That’s the small one. It does the doorbell.',
          'Blow. They like it.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [x, y] = [(i - (o.n - 1) / 2) * 0.52, 1.0 + ((i * 2) % 3) * 0.17];
          m.part('larch', (t) => rod(t, v(x, 0.42, -0.22), v(x, y, -0.22), 0.018, 5), half);
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, -0.28], rate: 0.35 + (i % 3) * 0.15 }, () => {
            for (const [q, c] of cs[i % 5]!.entries())
              m.part(
                c,
                (t) => {
                  for (let k = 0; k < 4; k++) {
                    const a = (k / 4) * TAU + (q ? 0.42 : 0);
                    const b = a + (q ? 0.5 : 0.62);
                    for (const f of [-1, 1])
                      facing(
                        t,
                        [
                          v(x, y, -0.28),
                          v(x + cos(a) * 0.27, y + sin(a) * 0.27, -0.28 - q * 0.02),
                          v(x + cos(b) * 0.19, y + sin(b) * 0.19, -0.33 + q * 0.03),
                        ],
                        [0, 0, f],
                      );
                  }
                },
                { gloss: 0.4, crease: 0 },
              );
            m.part('snow', (t) => ball(t, x, y, -0.33, 0.035, 1, 7, 4), shiny);
          });
        }
      },
    );
    m.solid(-w / 2, w / 2, -0.44, 0, 0.8);
  },
});

/** The stove, that has a pinwheel in its pipe, and hot milk on. */
export const stove = piece({
  id: 'in_wind_stove',
  name: 'Stove',
  shelf: 'kitchen',
  zero: 'back',
  solid: 'own',
  params: { h: size('Height', 3.3, 2, 5, 0.1), skin: skin('teal') },
  build(o, m) {
    m.part('brick', (t) => bx(t, 0, 0, -0.5, 1.3, 0.1, 1.0, 0.02), matt);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [p(0, 0.2), p(0.4, 0.2), p(0.46, 0.34), p(0.46, 0.92), p(0.5, 0.98), p(0.5, 1.04), p(0, 1.04)],
          20,
          0,
          -0.52,
        );
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        rod(t, v(0, 1.02, -0.4), v(0, o.h, -0.4), 0.095, 9);
        for (const [a, b] of [
          [-0.26, -0.24],
          [0.26, -0.24],
          [-0.26, 0.22],
          [0.26, 0.22],
        ] as const)
          rod(t, v(a, 0.24, -0.52 + b), v(a * 1.1, 0.1, -0.52 + b * 1.1), 0.045, 6);
      },
      half,
    );
    m.toy(
      {
        name: 'stove',
        on: true,
        sound: 'fire',
        says: ['Warm on whichever side you’re on at the time.', 'It draws beautifully. Mostly windmills.'],
      },
      () => {
        m.part(
          'ink',
          (t) => {
            board(
              t,
              [p(-0.24, 0.42), p(0.24, 0.42), p(0.24, 0.72), p(0.12, 0.82), p(-0.12, 0.82), p(-0.24, 0.72)],
              -1.0,
              0.06,
              0.01,
            );
          },
          half,
        );
        m.move({ k: 'flicker', at: [0, 0.45, -1.02], by: 0.2, rate: 1.5 }, () => {
          m.part(
            'flame',
            (t) => {
              for (const [x, h] of [
                [-0.11, 0.2],
                [0.02, 0.3],
                [0.13, 0.18],
              ] as const)
                board(
                  t,
                  [
                    p(x - 0.075, 0.45),
                    p(x + 0.075, 0.45),
                    p(x + 0.06, 0.45 + h * 0.5),
                    p(x, 0.45 + h),
                    p(x - 0.06, 0.45 + h * 0.5),
                  ],
                  -1.03,
                  0.02,
                  0,
                );
            },
            lit,
          );
        });
        m.lamp([0, 0.7, -1.4], 'flame', 1.9, 4.2);
      },
    );
    m.part(
      'snow',
      (t) => {
        drum(t, -0.12, -0.72, 1.04, 1.24, 0.14, 14, 0.015);
        rod(t, v(-0.25, 1.18, -0.76), v(-0.5, 1.2, -0.86), 0.02, 5);
      },
      shiny,
    );
    m.solidRound(0, -0.5, 0.56, 1.2);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'wind',
  name: 'Keeper’s lodge',
  w: 10,
  d: 8.6,
  h: 3.3,
  shape: 'round',
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'cream',
    wall2: 'verdigris',
    floor: 'crust',
    floor2: 'waffle',
    trim: 'poppy',
    wood: 'larch',
  },
  says: [
    'You get off when it’s going slowly.',
    'Bit breezy. Lovely. Bit breezy.',
    'I had soup once. Once.',
    'If the cat’s facing you, it’s twenty past.',
    'It never stops. I went on holiday and I fell over.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 7, along: 0, w: 1.5, h: 1.4, up: 1.4, bars: 'cross' },
    { kind: 'window', wall: 5, along: 0, w: 1.2, h: 1.4, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 10, along: 0, w: 1.0, h: 1.3, up: 1.2, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_wind_axle', at: [0.35, 0, 1.75] },
    { p: 'in_wind_pinwheels', wall: [5, 0], o: { n: 4 } },
    { p: 'in_wind_stove', wall: [9, 0] },
    { p: 'in_wind_chair', at: [2.6, 0, -0.35], deg: -24 },
    { p: 'in_wind_table', at: [-0.2, 0, -0.9] },
    { p: 'in_wind_cat', at: [-2.9, 0, -0.5] },
    { p: 'in_rest_lantern', at: [1.4, 0, -0.5], o: { drop: 0, skin: 'poppy', power: 2, s: 1.5 } },
    { p: 'in_rest_lantern', at: [-1.8, 0, 0.3], o: { drop: 0, skin: 'poppy', power: 1.8, s: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -3.75], o: { w: 1.3, skin: 'leaf' } },
  ],
};
export default room;
