import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  outward,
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
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  bx,
  warp,
  egg,
  rod,
  plate,
  loop,
  ring,
  someone,
  around,
  eyes,
  HEAD,
  folk,
  townie,
} from './_works-three';

/** The gyroscope lab: everything goes round but the tea. */

/** Rings in rings in rings, every one turning its own way; and somebody in the middle, who has noticed nothing. */
export const rings = piece({
  id: 'in_i223_3_rings',
  name: 'Rings in rings, and tea',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 1.62, 1, 1.75, 0.02),
    a: skin('tomato'),
    b: skin('sunflower'),
    c: skin('pool'),
  },
  build(o, m) {
    const R = o.r;
    const y = R + 0.28;
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 1.15, 30, 0.04);
        for (const s of SIDES)
          pipe(
            t,
            bend([s * 0.6, 0.1, 0], [s * (R + 0.55), 0.2, 0], [s * (R + 0.14), y, 0], 8),
            [0.15, 0.13, 0.12, 0.11, 0.1, 0.1, 0.1, 0.1, 0.1],
            9,
          );
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        lathe(t, [p(1.155, 0.04), p(1.17, 0.07), p(1.155, 0.1)], 30);
        for (const s of SIDES) ball(t, s * (R + 0.12), y, 0, 0.15, 1, 11, 7);
      },
      shiny,
    );
    m.solidRound(0, 0, 1.35, 3);
    const hoopUp = (t: Tris, r: number, k: number) => loop(t, 0, y, 0, r, k, 36, 6);
    m.toy(
      {
        name: 'gyroscope',
        on: true,
        sound: 'whirr',
        says: [
          'Not a drop. Forty years.',
          'He thinks it’s the room.',
          'Stop! …He spilt it. He only ever spills it when it stops.',
          'Same again tomorrow. And round. And round.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: 0.09 }, () => {
          m.part(o.a, (t) => hoopUp(t, R, 0.085), shiny);
          m.part(
            'brass',
            (t) => {
              for (const s of SIDES) ball(t, 0, y + s * (R - 0.1), 0, 0.11, 1, 10, 6);
            },
            shiny,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, y, 0], rate: 0.14 }, () => {
            m.part(o.b, (t) => hoopUp(t, R - 0.22, 0.075), shiny);
            m.part(
              'brass',
              (t) => {
                for (const s of SIDES) ball(t, s * (R - 0.32), y, 0, 0.1, 1, 10, 6);
              },
              shiny,
            );
            m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: 0.19 }, () =>
              m.part(o.c, (t) => hoopUp(t, R - 0.44, 0.065), shiny),
            );
          });
        });
        // Steam, straight up, as steam should.
        for (let i = 0; i < 3; i++)
          m.move({ k: 'ride', way: [0.03, 0.42, 0], every: 2.4, phase: i / 3 }, () =>
            m.part('paper', (t) => ball(t, 0.37, y + 0.12, -0.4, 0.035 + i * 0.008, 1.2, 7, 4), {
              ...matt,
              casts: false,
            }),
          );
      },
    );
    // Him: level, always.
    m.at({ at: [0, y - 0.72, 0.06], deg: -8 }, () => {
      m.part(
        'teal',
        (t) => {
          soft(t, -0.4, 0.4, 0.05, 0.34, -0.36, 0.36, 0.1);
          soft(t, -0.38, 0.38, 0.2, 1.06, 0.2, 0.42, 0.1);
          for (const s of SIDES) soft(t, s * 0.4 - 0.09, s * 0.4 + 0.09, 0.08, 0.56, -0.36, 0.34, 0.07);
        },
        matt,
      );
      m.at({ at: [0, -0.04, 0] }, () =>
        someone(
          m,
          townie(4, 'none', 62),
          { armL: [30, 8], armR: [74, -4], legL: [80, 5], legR: [80, -5] },
          true,
        ),
      );
      m.at({ at: [0.27, 0.74, -0.42], scale: 1.4 }, () => cup(m, 0, 0, 0, 'tomato'));
      m.part('walnut', (t) => rod(t, v(0, 0.06, 0), v(0, -0.06, 0), 0.3, 14), satin);
    });
    m.place([-1.75, 0, -0.9], 'work', 'work', 120);
  },
});

/** He is the engine. Nobody has told him he is not getting anywhere. */
export const engine = piece({
  id: 'in_i223_3_engine',
  name: 'The engine',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The wheel', 0.95, 0.6, 1.3, 0.05), skin: skin('ginger') },
  build(o, m) {
    const r = o.r;
    const y = r + 0.22;
    m.part(
      'gunmetal',
      (t) => {
        for (const z of [-0.42, 0.42]) {
          rod(t, v(-0.55, 0, z), v(0, y, z), 0.05, 7);
          rod(t, v(0.55, 0, z), v(0, y, z), 0.05, 7);
        }
        rod(t, v(0, y, -0.5), v(0, y, 0.5), 0.04, 7);
      },
      satin,
    );
    m.solid(-0.75, 0.75, -0.5, 0.5, 1.6);
    m.place([-0.4, 0, -1.0], 'watch', 'stand', 170);
    m.toy(
      {
        name: 'the engine',
        on: true,
        sound: 'squeak',
        says: [
          'He’s the engine. Don’t tell him he’s not getting anywhere.',
          'Four seeds an hour. Very good on fuel.',
          'He’s stopped. Is it lunch? It’s lunch.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.42 }, () => {
          m.part(
            'chrome',
            (t) => {
              for (const z of [-0.34, 0.34])
                warp(
                  t,
                  (q) => loop(q, 0, y, 0, r, 0.03, 26, 5),
                  (a, b, c) => v(a, b, c + z),
                );
              for (let i = 0; i < 18; i++) {
                const a = (i / 18) * TAU;
                rod(t, v(cos(a) * r, y + sin(a) * r, -0.34), v(cos(a) * r, y + sin(a) * r, 0.34), 0.016, 4);
              }
              for (let i = 0; i < 3; i++) {
                const a = (i / 3) * TAU;
                rod(t, v(0, y, 0.34), v(cos(a) * r, y + sin(a) * r, 0.34), 0.02, 4);
              }
            },
            shiny,
          );
          m.part('tomato', (t) => ball(t, r * 0.98, y, 0.36, 0.06, 1, 8, 5), shiny);
        });
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.28 }, () =>
          m.at({ at: [0, 0.27, 0], deg: 90, scale: 1.15 }, () => {
            m.part(
              o.skin,
              (t) => {
                egg(t, 0, 0.32, 0.06, 0.24, 0.23, 0.33, 13, 8);
                egg(t, 0, 0.44, -0.24, 0.19, 0.18, 0.19, 12, 8);
                for (const s of SIDES) ball(t, s * 0.13, 0.6, -0.2, 0.065, 1, 8, 5);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                egg(t, 0, 0.27, -0.02, 0.18, 0.17, 0.27, 11, 6);
                for (const s of SIDES) egg(t, s * 0.1, 0.38, -0.33, 0.09, 0.08, 0.09, 9, 5);
              },
              matt,
            );
            m.part('icing', (t) => ball(t, 0, 0.42, -0.425, 0.03, 0.9, 7, 4), satin);
            eyes(m, 0, 0.51, -0.385, 0.085, 0.046);
            // A sweat band. It is a proper job.
            m.part('pool', (t) => hoop(t, 0, 0.555, -0.24, 0.165, 0.026, 14, 5), matt);
            for (const s of SIDES)
              for (const z of [-0.12, 0.2])
                m.move(
                  {
                    k: 'swing',
                    axis: [1, 0, 0],
                    at: [s * 0.12, 0.2, z],
                    by: s * (z > 0 ? 0.7 : -0.7),
                    every: 0.28,
                  },
                  () =>
                    m.part(
                      o.skin,
                      (t) => pipe(t, [v(s * 0.12, 0.18, z), v(s * 0.13, 0.02, z - 0.04)], [0.06, 0.055], 6),
                      matt,
                    ),
                );
          }),
        );
      },
    );
  },
});

/** A top as tall as a child, which hums its own note and does not fall over. */
export const top = piece({
  id: 'in_i223_3_top',
  name: 'Humming top',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1, 0.5, 1.6, 0.05),
    a: skin('tomato'),
    b: skin('sunflower'),
    note: count('Its note', 0, 0, 12),
    lean: size('How far it leans', 9, 0, 20, 1),
  },
  build(o, m) {
    m.toy(
      {
        name: 'humming top',
        on: true,
        sound: 'hum',
        note: o.note,
        says: [
          'Hmmmmmm.',
          'It’s been going since Tuesday. Not this one. The other Tuesday.',
          'And… over it goes. Up again.',
          'They sing better in threes.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.23 }, () =>
          m.at({ tip: o.lean, scale: o.s }, () => {
            // (The leaning goes round slowly; the top itself goes round fast.)
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1.3 }, () => {
              const wedge = (t: Tris, k: number) => {
                const rows: P2[] = [
                  p(0.04, 0.05),
                  p(0.3, 0.36),
                  p(0.42, 0.52),
                  p(0.42, 0.6),
                  p(0.28, 0.76),
                  p(0.08, 0.86),
                ];
                for (let i = k; i < 12; i += 2) {
                  const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
                  for (let j = 0; j + 1 < rows.length; j++) {
                    const [[r0, y0], [r1, y1]] = [rows[j]!, rows[j + 1]!];
                    facing(
                      t,
                      [
                        v(cos(a) * r0, y0, sin(a) * r0),
                        v(cos(a) * r1, y1, sin(a) * r1),
                        v(cos(b) * r1, y1, sin(b) * r1),
                        v(cos(b) * r0, y0, sin(b) * r0),
                      ],
                      [cos(a), j > 2 ? 1 : -0.6, sin(a)],
                    );
                  }
                }
              };
              m.part(o.a, (t) => wedge(t, 0), { ...shiny, crease: 50 });
              m.part(o.b, (t) => wedge(t, 1), { ...shiny, crease: 50 });
            });
            m.part(
              'chrome',
              (t) => {
                pipe(t, [v(0, 0, 0), v(0, 0.08, 0)], [0.012, 0.05], 8);
                rod(t, v(0, 0.84, 0), v(0, 1.14, 0), 0.03, 7);
                hoop(t, 0, 0.56, 0, 0.425, 0.022, 24, 5);
              },
              shiny,
            );
            m.part('leaf', (t) => ball(t, 0, 1.17, 0, 0.075, 1, 10, 6), shiny);
          }),
        ),
    );
    m.place([0.85 * o.s, 0, -0.35], 'play', 'stand', 70);
  },
});

/** A bear on one wheel, going round and round the room with a tray. It has never crossed his mind to fall off. */
export const unicycle = piece({
  id: 'in_i223_3_unicycle',
  name: 'Bear, on one wheel',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big a round', 2.75, 1.5, 4, 0.05),
    every: size('Seconds a round', 22, 10, 60, 1),
    skin: skin('oak'),
  },
  build(o, m) {
    const W = 0.34;
    // The line he keeps to.
    m.part('sunflower', (t) => ring(t, 0, 0.024, 0, o.r - 0.04, o.r + 0.04, 60), flat);
    m.toy(
      {
        name: 'bear, on one wheel',
        on: true,
        sound: 'whee',
        says: [
          'Tea, coming round.',
          'He can stop. He can’t get OFF.',
          'Mind the bear. Mind the bear. Mind the bear.',
          'Two wheels is showing off, he says.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 / o.every }, () =>
          m.at({ at: [o.r, 0, 0], deg: 0 }, () => {
            m.move({ k: 'spin', axis: [1, 0, 0], at: [0, W + 0.03, 0], rate: -o.r / o.every / W }, () => {
              m.part(
                'ink',
                (t) =>
                  outward(t, (r) =>
                    warp(
                      r,
                      (q) => hoop(q, 0, 0, 0, W, 0.045, 22, 6),
                      (x, y, z) => v(y, W + 0.03 + x, z),
                    ),
                  ),
                satin,
              );
              m.part(
                'chrome',
                (t) => {
                  for (let i = 0; i < 8; i++)
                    rod(
                      t,
                      v(0, W + 0.03, 0),
                      v(0, W + 0.03 + cos((i / 8) * TAU) * W, sin((i / 8) * TAU) * W),
                      0.009,
                      3,
                    );
                },
                shiny,
              );
            });
            m.part(
              'tomato',
              (t) => {
                for (const s of SIDES) rod(t, v(s * 0.08, W + 0.03, 0), v(s * 0.07, 0.86, 0), 0.022, 5);
                soft(t, -0.1, 0.1, 0.85, 0.94, -0.13, 0.15, 0.035);
              },
              shiny,
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.05, every: 1.7 }, () => {
              m.at({ at: [0, 0.86, 0.02], scale: 0.98 }, () =>
                folk(m, {
                  c: o.skin,
                  belly: 'larch',
                  muzzle: 'larch',
                  ear: 'round',
                  inner: 'larch',
                  arms: 'none',
                  sit: true,
                  fat: 1.15,
                  head: () =>
                    m.at({ at: [0, 0.19, 0], tip: -8 }, () =>
                      m.part(
                        'tomato',
                        (t) => {
                          drum(t, 0, 0, 0, 0.14, 0.12, 14, 0.02);
                        },
                        matt,
                      ),
                    ),
                }),
              );
              m.part(
                o.skin,
                (t) => {
                  pipe(
                    t,
                    bend([0.2, 1.36, 0], [0.42, 1.36, -0.05], [0.44, 1.62, -0.1], 4),
                    [0.075, 0.07, 0.065, 0.07],
                    7,
                  );
                  pipe(
                    t,
                    bend([-0.2, 1.36, 0], [-0.4, 1.26, 0], [-0.62, 1.34, -0.05], 4),
                    [0.075, 0.07, 0.065, 0.07],
                    7,
                  );
                },
                { gloss: 0.3 },
              );
              // The tray. It stays where trays should.
              m.part('chrome', (t) => drum(t, 0.45, -0.1, 1.68, 1.71, 0.28, 20, 0.008), shiny);
              m.at({ at: [0.36, 1.71, -0.16], scale: 1.3 }, () => cup(m, 0, 0, 0, 'pool'));
              m.at({ at: [0.56, 1.71, -0.02], scale: 1.3 }, () => cup(m, 0, 0, 0, 'sunflower'));
            });
          }),
        ),
    );
  },
});

/** Somebody who had a go. The stars will go in a minute. */
export const dizzy = piece({
  id: 'in_i223_3_dizzy',
  name: 'Somebody who had a go',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('mist') },
  build(o, m) {
    m.part('plum', (t) => drum(t, 0, 0, 0, 0.12, 0.6, 22, 0.05), matt);
    m.solidRound(0, 0, 0.5, 0.9);
    m.toy(
      {
        name: 'cat, dizzy',
        on: true,
        sound: 'meow',
        says: [
          'Meeeeooooooowwww.',
          'She’s seeing four of you. She likes two of them.',
          'She landed on her feet. All nine of them.',
          'Give her a minute. Give the room a minute.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.12, 0], by: 0.09, every: 1.9 }, () =>
          m.at({ at: [0, 0.1, 0.05], deg: -10, scale: 1.2 }, () => {
            folk(m, {
              c: o.skin,
              belly: 'snow',
              muzzle: 'snow',
              ear: 'cat',
              sit: true,
              tail: 'long',
              arms: 'down',
              nods: { k: 'swing', axis: [0, 0, 1], at: HEAD, by: 0.2, every: 1.9 },
              head: () => {
                // Eyes like two snails.
                m.part(
                  'paper',
                  (t) => {
                    for (const s of SIDES) plate(t, s * 0.085, 0.045, -0.2, 0.075, 0.02, 14);
                  },
                  flat,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of SIDES) {
                      const way: V3[] = [];
                      for (let i = 0; i <= 14; i++)
                        way.push(
                          v(
                            s * 0.085 + cos(i * 0.8) * (0.006 + i * 0.004),
                            0.045 + sin(i * 0.8) * (0.006 + i * 0.004),
                            -0.226,
                          ),
                        );
                      pipe(t, way, 0.007, 3);
                    }
                  },
                  flat,
                );
              },
            });
          }),
        );
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
          around(5, (c, s, i) =>
            m.part(
              i % 2 ? 'neonpink' : 'neonyellow',
              (t) => {
                const q: Tris = [];
                board(q, star(5, 0.095, 0.042), -0.012, 0.024);
                for (let k = 0; k < q.length; k += 3)
                  t.push(c * 0.42 + q[k]!, 1.3 + q[k + 1]!, s * 0.42 + q[k + 2]!);
              },
              lit,
            ),
          );
        });
      },
    );
  },
});

/** A rail right along the wall, with straps. On your first day you go home by it. */
export const straps = piece({
  id: 'in_i223_3_straps',
  name: 'Rail with straps',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 6, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'brass',
      (t) => {
        rod(t, v(-w, 0, -0.2), v(w, 0, -0.2), 0.04, 8);
        for (const s of SIDES) rod(t, v(s * (w - 0.1), 0, 0), v(s * (w - 0.1), 0, -0.2), 0.035, 7);
      },
      shiny,
    );
    const n = Math.max(2, Math.round(o.w / 0.6));
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (o.w / n);
      m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, -0.2], by: 0.16, every: 2.2, phase: i / n }, () => {
        m.part('walnut', (t) => bx(t, x, -0.42, -0.2, 0.05, 0.42, 0.025, 0.006), matt);
        m.part(o.skin, (t) => loop(t, x, -0.52, -0.2, 0.1, 0.024, 14, 5), shiny);
      });
    }
  },
});

/** Rounds on the floor, for the look of the thing. */
export const rounds = piece({
  id: 'in_i223_3_rounds',
  name: 'Rounds on the floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.3, 1, 4, 0.1), a: skin('plum'), b: skin('mauve') },
  build(o, m) {
    m.part(
      o.a,
      (t) => {
        ring(t, 0, 0.012, 0, o.r * 0.86, o.r, 48);
        ring(t, 0, 0.012, 0, o.r * 0.5, o.r * 0.68, 40);
      },
      flat,
    );
    m.part(o.b, (t) => ring(t, 0, 0.012, 0, o.r * 0.68, o.r * 0.86, 48), flat);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I223-3',
  name: 'Gyroscope lab',
  w: 11.6,
  d: 8.8,
  h: 4,
  shape: 'eight',
  floor: 'parquet',
  paper: 'half',
  paint: { wall: 'shell', wall2: 'teal', trim: 'snow', floor: 'crema', floor2: 'larch', wood: 'walnut' },
  says: [
    'Is it me or is it… no, it’s it.',
    'I’m fine standing still. It’s everything else.',
    'You get your sea legs. Then you go home and fall over.',
    'Which one’s spinning, us or it? Good question. Sit down.',
    'Tea’s at ten past. It comes round.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0, w: 1.6, h: 1.6, up: 1.7, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: 0, w: 1.4, h: 1.4, up: 1.7, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 3, along: 0, w: 1.4, h: 1.4, up: 1.7, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 5, along: 0, w: 1.4, h: 1.4, up: 1.7, top: 'round', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_i223_3_rounds', at: [0, 0, 0.6], o: { r: 2.2 } },
    { p: 'in_i223_3_rings', at: [0, 0, 0.6], o: { r: 1.6 } },
    { p: 'in_i223_3_unicycle', at: [0, 0, 0.6], o: { r: 2.85, every: 24 } },
    { p: 'in_i223_3_engine', at: [3.6, 0, 3.0], deg: 32, o: { r: 0.95 } },
    { p: 'in_i223_3_top', at: [-4.3, 0, 0.9], o: { s: 1.25, a: 'tomato', b: 'sunflower', note: 0 } },
    { p: 'in_i223_3_top', at: [-3.6, 0, 2.6], o: { s: 1.5, a: 'blue', b: 'pool', note: 4, lean: 7 } },
    { p: 'in_i223_3_top', at: [-4.5, 0, -0.7], o: { s: 0.95, a: 'plum', b: 'flamingo', note: 7, lean: 12 } },
    { p: 'in_i223_3_dizzy', at: [4.3, 0, -0.4], deg: 20 },
    { p: 'in_i223_3_straps', wall: ['back', 1.7, 2.0], o: { w: 1.4 } },
    { p: 'in_i223_3_straps', wall: ['back', -1.7, 2.0], o: { w: 1.4 } },
    { p: 'in_w3_lamp', at: [3.4, 0, 0.9], o: { drop: 0.3, skin: 'tomato', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-3.4, 0, 0.9], o: { drop: 0.3, skin: 'tomato', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-1.9, 0, -2.6], o: { drop: 0.3, skin: 'tomato', power: 1.7, reach: 5 } },
    { p: 'in_doormat', at: [0, 0, -4.0], o: { w: 1.4 } },
  ],
};
export default room;
