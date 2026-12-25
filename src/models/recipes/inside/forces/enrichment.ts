import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  badge,
  bobbleHat,
  egg,
  flat,
  gores,
  half,
  lit,
  matt,
  ring,
  rod,
  shiny,
  warp,
} from './_toys';

/** The spinning works: three humming tops, each a note, all three a chord, and nobody's hat keeps still. */

/** A humming top as tall as a door. */
export const top = piece({
  id: 'in_enrichment_top',
  name: 'Humming top',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 2.1, 1, 3, 0.1),
    a: skin('poppy'),
    b: skin('sunflower', 'And'),
    c: skin('teal', 'And'),
    note: count('Note', 0, 0, 14),
  },
  build(o, m) {
    const k = o.h / 2.1;
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.62 * k, 26, 0.04);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.12, 0, 0.56 * k, 0.035, 26, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'humming top',
        kind: 'once',
        secs: 6,
        note: o.note,
        sound: 'hum',
        says: [
          ['Mmmmmmm.', 'That’s a C. It used to be a D.'],
          ['MMMmmm.', 'It’s humming because it doesn’t know the words.'],
          ['Mmmmm-mm.', 'All three at once and the windows sing along.'],
        ][o.note % 3]!,
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.05, every: 1.5 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 }, () =>
            m.at({ at: [0, 0.1, 0], scale: k }, () => {
              const line: P2[] = [
                [0.06, 0.02],
                [0.2, 0.22],
                [0.55, 0.5],
                [0.8, 0.78],
                [0.84, 0.92],
                [0.76, 1.08],
                [0.5, 1.24],
                [0.22, 1.36],
                [0.08, 1.42],
              ];
              for (const [i, c] of [o.a, o.b, o.c].entries())
                m.part(c, (t) => gores(t, line, 12, i, 3), { gloss: 1, crease: 50 });
              m.part(
                'snow',
                (t) => {
                  hoop(t, 0, 0.9, 0, 0.835, 0.035, 28, 5);
                  for (let i = 0; i < 12; i++) {
                    const a = ((i + 0.5) / 12) * TAU;
                    ball(t, cos(a) * 0.68, 1.13, sin(a) * 0.68, 0.045, 0.7, 6, 4);
                  }
                },
                shiny,
              );
              m.part(
                'gold',
                (t) => {
                  lathe(t, [p(0, 0), p(0.06, 0.04), p(0.05, 0.1), p(0, 0.1)], 10);
                  rod(t, v(0, 1.4, 0), v(0, 1.82, 0), 0.04, 8);
                  ball(t, 0, 1.9, 0, 0.11, 1, 12, 7);
                  drum(t, 0, 0, 1.38, 1.44, 0.12, 14, 0.02);
                },
                shiny,
              );
            }),
          ),
        );
        // What it hums, going round it.
        for (let i = 0; i < 3; i++)
          appears(m, [0, o.h * 0.7, 0], () =>
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.33 }, () => {
              const a = (i / 3) * TAU;
              const [x, y, z] = [cos(a) * 1.15 * k, o.h * (0.62 + i * 0.14), sin(a) * 1.15 * k];
              m.part(
                'neonyellow',
                (t) => {
                  ball(t, x, y, z, 0.07, 0.8, 8, 5);
                  rod(t, v(x + 0.06, y, z), v(x + 0.06, y + 0.3, z), 0.016, 4);
                  pipe(
                    t,
                    [v(x + 0.06, y + 0.3, z), v(x + 0.17, y + 0.22, z), v(x + 0.16, y + 0.12, z)],
                    [0.03, 0.022, 0.008],
                    4,
                  );
                },
                lit,
              );
            }),
          );
      },
    );
    m.solidRound(0, 0, 0.82 * k, o.h);
  },
});

/** Hats on a merry-go-round of pegs: bowler, bobble, boater, crown. They go round when anything does. */
export const hats = piece({
  id: 'in_enrichment_hats',
  name: 'Hats, going round',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.36, 0), p(0.34, 0.08), p(0.08, 0.14), p(0.06, 1.75), p(0, 1.78)], 16);
      },
      half,
    );
    m.toy(
      {
        name: 'hats',
        on: true,
        sound: 'whirr',
        says: [
          'That one’s mine. No. That one. No. That one.',
          'Everybody goes home in somebody else’s.',
          'It started as an ordinary hat stand.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU;
                pipe(
                  t,
                  bend(
                    [0, 1.5, 0],
                    [cos(a) * 0.3, 1.3, sin(a) * 0.3],
                    [cos(a) * 0.52, 1.52 + (i % 2) * 0.16, sin(a) * 0.52],
                    4,
                  ),
                  0.028,
                  5,
                );
              }
            },
            half,
          );
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            m.at({ at: [cos(a) * 0.52, 1.42 + (i % 2) * 0.16, sin(a) * 0.52] }, () => {
              if (i === 0)
                m.part(
                  'ink',
                  (t) => {
                    dome(t, 0, 0.03, 0, 0.16, 0.17, 14, 5);
                    drum(t, 0, 0, 0, 0.03, 0.25, 16, 0.01);
                  },
                  half,
                );
              if (i === 1) bobbleHat(m, 0.17, 'flamingo', 'snow');
              if (i === 2) {
                m.part(
                  'honey',
                  (t) => {
                    drum(t, 0, 0, 0.02, 0.15, 0.15, 16, 0.01);
                    drum(t, 0, 0, 0, 0.025, 0.27, 18, 0.008);
                  },
                  matt,
                );
                m.part('poppy', (t) => drum(t, 0, 0, 0.025, 0.07, 0.156, 16, 0.002), matt);
              }
              if (i === 3)
                m.part(
                  'gold',
                  (t) => {
                    lathe(t, [p(0.16, 0), p(0.18, 0.12), p(0.165, 0.12), p(0.145, 0)], 14);
                    for (let q = 0; q < 6; q++) {
                      const b = (q / 6) * TAU;
                      lathe(t, [p(0.045, 0.1), p(0, 0.24)], 4, cos(b) * 0.172, sin(b) * 0.172);
                      ball(t, cos(b) * 0.172, 0.25, sin(b) * 0.172, 0.022, 1, 5, 3);
                    }
                  },
                  { gloss: 1, crease: 30 },
                );
              if (i === 4) bobbleHat(m, 0.17, 'blue', 'sunflower');
              if (i === 5)
                m.part(
                  'leaf',
                  (t) => {
                    lathe(t, [p(0.17, 0), p(0.09, 0.22), p(0, 0.4)], 12);
                    ball(t, 0, 0.41, 0, 0.05, 1, 7, 4);
                    drum(t, 0, 0, 0, 0.03, 0.2, 14, 0.01);
                  },
                  matt,
                );
            });
          }
        }),
    );
  },
});

/** The dizzy corner: sit down, it will stop. An owl is here most afternoons. */
export const dizzy = piece({
  id: 'in_enrichment_dizzy',
  name: 'Dizzy corner',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('periwinkle') },
  build(o, m) {
    const pad = (x: number, z: number, r: number, c: string, h = 0.26) => {
      m.part(c, (t) => drum(t, x, z, 0.02, h, r, 20, 0.1), matt);
      m.part(`${c}-`, (t) => ball(t, x, h, z, 0.05, 0.6, 7, 4), matt);
    };
    pad(-0.95, 0.35, 0.56, 'marigold');
    pad(0.3, 0.75, 0.6, o.skin);
    pad(1.15, -0.15, 0.5, 'flamingo');
    m.toy(
      {
        name: 'dizzy owl',
        kind: 'once',
        secs: 4,
        sound: 'cuckoo',
        says: [
          '“Who?” asked the owl. “Which one of you?”',
          'Her head goes all the way round. It’s the rest that can’t keep up.',
          'She only came in to ask the time.',
        ],
      },
      () => {
        m.at({ at: [0.3, 0.22, 0.72], scale: 1.05 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every: 1.33 }, () => {
            m.part(
              'umber',
              (t) => {
                egg(t, [0, 0.33, 0], 0.27, 0.34, 0.24, 14, 8);
                for (const s of [-1, 1]) egg(t, [s * 0.26, 0.32, 0.02], 0.07, 0.24, 0.17, 9, 5);
              },
              { gloss: 0.15 },
            );
            m.part(
              'waffle',
              (t) => {
                egg(t, [0, 0.27, -0.09], 0.2, 0.24, 0.18, 12, 6);
              },
              matt,
            );
            m.part(
              'marigold',
              (t) => {
                for (const s of [-1, 1]) egg(t, [s * 0.1, 0.04, -0.2], 0.08, 0.035, 0.1, 8, 4);
              },
              half,
            );
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
              m.part(
                'umber',
                (t) => {
                  egg(t, [0, 0.72, 0], 0.27, 0.22, 0.23, 14, 8);
                  for (const s of [-1, 1]) lathe(t, [p(0.07, 0.84), p(0, 1.05)], 6, s * 0.18, 0);
                },
                { gloss: 0.15 },
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) board(t, round(16, 0.12, s * 0.12, 0.74), -0.245, 0.05, 0.015);
                },
                half,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) {
                    const way = Array.from({ length: 13 }, (_, i) =>
                      v(
                        s * 0.12 + cos(i * 0.85) * (0.012 + i * 0.0065),
                        0.74 + sin(i * 0.85) * (0.012 + i * 0.0065),
                        -0.252,
                      ),
                    );
                    pipe(t, way, 0.011, 3);
                  }
                },
                flat,
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.7, -0.2), v(0, 0.63, -0.29)], [0.045, 0.01], 6),
                half,
              );
            });
          });
          appears(m, [0, 1.2, 0], () =>
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.75 }, () =>
              m.part(
                'neonyellow',
                (t) => {
                  for (let i = 0; i < 5; i++) {
                    const a = (i / 5) * TAU;
                    badge(t, cos(a) * 0.38, 1.18 + (i % 2) * 0.06, sin(a) * 0.38, 0.16, 0.03);
                  }
                },
                lit,
              ),
            ),
          );
        });
      },
    );
    m.solidRound(0.3, 0.78, 0.5, 0.9);
    m.place([-0.95, 0, 0.15], 'rest', 'sit', 20);
    m.place([1.15, 0, -0.35], 'rest', 'sit', 10);
    m.lamp([0.1, 1.9, -0.2], 'bulb', 1.1, 3.8);
  },
});

/** Six hats' worth of brass pipe with bells on: what the tops sing into. */
export const horns = piece({
  id: 'in_enrichment_horns',
  name: 'Brass horns',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 3, 1, 6), skin: skin('gold') },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const [x, k] = [(i - (o.n - 1) / 2) * 1.05, 0.75 + ((i * 2) % 3) * 0.2];
      m.at({ at: [x, -0.05 + (i % 2) * 0.28, 0], scale: k }, () => {
        m.part(
          o.skin,
          (t) => {
            pipe(
              t,
              [v(0, -1.95, -0.06), v(0, -0.35, -0.07), v(0, -0.05, -0.16), v(0, 0.02, -0.3)],
              [0.05, 0.055, 0.07, 0.11],
              9,
            );
            warp(
              t,
              (q) =>
                lathe(
                  q,
                  [
                    p(0.1, 0),
                    p(0.16, 0.12),
                    p(0.3, 0.24),
                    p(0.36, 0.28),
                    p(0.3, 0.27),
                    p(0.12, 0.1),
                    p(0, 0.06),
                  ],
                  18,
                ),
              (a, b, c) => [a, 0.02 + c, -0.28 - b],
            );
          },
          { gloss: 1, crease: 40 },
        );
      });
    }
  },
});

/** A big dial of three words: hum, HUM, and lunch. */
export const dial = piece({
  id: 'in_enrichment_dial',
  name: 'Lever with three settings',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        board(
          t,
          [p(-0.55, 0), p(0.55, 0), p(0.55, 0.85), p(0.4, 1.15), p(-0.4, 1.15), p(-0.55, 0.85)],
          -0.24,
          0.48,
          0.05,
        );
      },
      half,
    );
    m.part(
      'ivory',
      (t) => {
        board(
          t,
          [...round(24, 0.34, 0, 0.72)].filter(([, y]) => y >= 0.72),
          -0.262,
          0.03,
          0.006,
        );
      },
      half,
    );
    for (const [i, c] of ['leaf', 'sunflower', 'flamingo'].entries())
      m.part(
        c,
        (t) => {
          const a = 0.55 + i * 1.02;
          board(t, round(10, 0.055, cos(a) * 0.24, 0.72 + sin(a) * 0.24), -0.275, 0.015, 0);
        },
        flat,
      );
    m.toy({ name: 'lever', sound: 'clunk', says: ['Hum. HUM. Lunch.', 'We leave it on “lunch”.'] }, () =>
      m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.72, -0.3], by: 1.1, time: 0.6 }, () => {
        m.part('chrome', (t) => rod(t, v(0, 0.72, -0.3), v(-0.24, 1.12, -0.32), 0.026, 7), shiny);
        m.part(
          'poppy',
          (t) => {
            ball(t, -0.26, 1.16, -0.32, 0.08, 1, 10, 6);
            ball(t, 0, 0.72, -0.3, 0.05, 1, 8, 5);
          },
          shiny,
        );
      }),
    );
    m.place([0, 0, 0.62], 'work', 'work', 0);
  },
});

/** Tops for beginners: walk through them. */
export const small = piece({
  id: 'in_enrichment_small',
  name: 'Tops for beginners',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 4, 1, 7) },
  build(o, m) {
    const cs = ['poppy', 'teal', 'sunflower', 'blue', 'marigold', 'leaf', 'plum'];
    for (let i = 0; i < o.n; i++) {
      const [x, z] = [(i - (o.n - 1) / 2) * 0.85, (i % 2) * 0.42 - 0.2];
      m.at({ at: [x, 0, z] }, () =>
        m.toy(
          {
            name: 'little top',
            kind: 'once',
            secs: 3,
            tread: true,
            note: 12 + i * 2,
            sound: 'hum',
            says: ['mmm', 'Mmm?', 'It’s only little. It’s doing its best.'],
          },
          () => {
            m.part('snow', (t) => ring(t, 0, 0.012, 0, 0.28, 0.33, 22), flat);
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1 }, () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 2 }, () => {
                const line: P2[] = [
                  [0.02, 0.02],
                  [0.2, 0.17],
                  [0.22, 0.23],
                  [0.1, 0.32],
                  [0.03, 0.34],
                ];
                for (const odd of [0, 1])
                  m.part(odd ? 'ivory' : cs[i % 7]!, (t) => gores(t, line, 8, odd), shiny);
                m.part(
                  'gold',
                  (t) => {
                    rod(t, v(0, 0.33, 0), v(0, 0.46, 0), 0.018, 6);
                    ball(t, 0, 0.48, 0, 0.035, 1, 7, 4);
                  },
                  shiny,
                );
              }),
            );
          },
        ),
      );
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'enrichment',
  name: 'Humming-top works',
  w: 13,
  d: 8.2,
  h: 3.3,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    wall: 'plum',
    wall2: 'lavender',
    floor: 'icing',
    floor2: 'mauve',
    trim: 'sunflower',
    wood: 'walnut',
  },
  says: [
    'Hold on to your hat. No, that’s somebody else’s.',
    'You get used to it. Then you get used to it the other way round.',
    'All three at once is a chord. Four would be a choir.',
    'I’m not dizzy. The room is.',
    'They run on one good flick.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.6, w: 1.6, h: 2.3, top: 'arch', c: 'teal' },
    {
      kind: 'window',
      wall: 'left',
      along: 0,
      w: 1.7,
      h: 1.5,
      up: 1.2,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
    {
      kind: 'window',
      wall: 2,
      along: 0,
      w: 1.4,
      h: 1.4,
      up: 1.2,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
  ],
  pieces: [
    { p: 'in_enrichment_top', at: [4.0, 0, 1.75], o: { h: 2.3, note: 0 } },
    {
      p: 'in_enrichment_top',
      at: [1.35, 0, 2.3],
      o: { h: 2.0, note: 4, a: 'blue', b: 'snow', c: 'marigold' },
    },
    {
      p: 'in_enrichment_top',
      at: [-1.05, 0, 2.55],
      o: { h: 1.7, note: 7, a: 'leaf', b: 'flamingo', c: 'butter' },
    },
    { p: 'in_enrichment_horns', wall: ['back', 0.3, 2.35], o: { n: 5 } },
    { p: 'in_toys_rug', at: [-3.85, 0, -0.2], o: { r: 2.0, a: 'violet', b: 'butter', kind: 'spiral' } },
    { p: 'in_enrichment_dizzy', at: [-4.1, 0, 0.1], deg: 24 },
    { p: 'in_enrichment_hats', at: [4.7, 0, -1.2] },
    { p: 'in_enrichment_small', at: [1.9, 0, -2.5], o: { n: 4 } },
    { p: 'in_enrichment_dial', at: [1.3, 0, -0.35], deg: 8 },
    { p: 'in_toys_lantern', at: [2.6, 0, 0.3], o: { drop: 0, skin: 'teal', power: 2.2, s: 1.6 } },
    { p: 'in_toys_lantern', at: [-1.2, 0, 0.6], o: { drop: 0.1, skin: 'teal', power: 1.9, s: 1.6 } },
    { p: 'in_doormat', at: [-1.6, 0, -3.7], o: { w: 1.3, skin: 'teal' } },
  ],
};
export default room;
