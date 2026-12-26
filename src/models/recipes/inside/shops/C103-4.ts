import { good, GOODS_NAMES } from '../../../kit/shelves/insideGoods';
import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { awningOn, flat, shiny, squiggle, TAU } from './_highstreet';

/** The round market hall: no corners, so nobody can be told to stand in one. Stalls in a ring, cheese in the middle. */

/** A stall under its own striped roof: three steps of whatever it sells, and somebody behind who grew it. */
export const stall = piece({
  id: 'in_c103_4_stall',
  name: 'Market stall',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 2.2, 1.4, 3.4, 0.1),
    of: pick('Goods', GOODS_NAMES, 'apples'),
    and: pick('And', GOODS_NAMES, 'none'),
    big: size('How big', 1.7, 1, 3, 0.1),
    skin: skin('pine'),
    a: skin('red', 'Awning'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    const x = o.w / 2;
    const d = 0.42;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(t, -x, x, 0, 0.5 + i * 0.22, -d * 1.5 + i * d, -d * 1.5 + (i + 1) * d, 0.015, true);
        for (const s of [-1, 1])
          for (const z of [d * 1.5 + 0.06, 1.36])
            pipe(t, [v(s * (x - 0.03), 0, z), v(s * (x - 0.03), z < 1 ? 2.2 : 2.46, z)], 0.04, 5);
      },
      { gloss: 0.3 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 1; i < 5; i++)
          box(
            t,
            -x + (i * o.w) / 5 - 0.012,
            -x + (i * o.w) / 5 + 0.012,
            0.03,
            0.46,
            -d * 1.5 - 0.008,
            -d * 1.5,
          );
      },
      flat,
    );
    // (Over whoever sells, not over what's sold: that is to be looked at.)
    m.at({ at: [0, 2.5, 1.42] }, () => awningOn(m, o.w + 0.24, 0.95, o.a, o.b, 7, 0.36));
    // A name nobody can read, on a board, as if it had been chalked in the dark.
    m.part('ink', (t) => soft(t, -0.42, 0.42, 0.12, 0.42, -d * 1.5 - 0.04, -d * 1.5, 0.015), { gloss: 0.1 });
    m.part('snow', (t) => squiggle(t, -0.3, 0.3, 0.27, -d * 1.5 - 0.05, 0.035, 3), flat);
    const n = Math.max(2, Math.floor(o.w / 0.44));
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < n; k++) {
        const what = o.and !== 'none' && (i === 1 || k >= n - 1) ? o.and : o.of;
        m.at(
          {
            at: [((k + 0.5) / n - 0.5) * (o.w - 0.12), 0.5 + i * 0.22, -d + i * d],
            scale: o.big,
            deg: ((k * 7 + i * 5) % 5) * 9 - 18,
          },
          () => good(m, what, k + i * 3),
        );
      }
    m.place([0, 0, d * 1.5 + 0.45], 'serve', 'serve');
    m.place([0.1, 0, -d * 1.5 - 0.5], 'shop', 'stand', 180);
  },
});

/** Cheese, round and round, on three floors, with music; the mouse has a season ticket. */
export const carousel = piece({
  id: 'in_c103_4_carousel',
  name: 'Cheese carousel',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.35, 0.8, 2.2, 0.05),
    h: size('Height', 2.7, 1.8, 4, 0.1),
    a: skin('red'),
    b: skin('butter', 'And'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.3, r, 28, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.29, 0, r, 0.035, 28, 5), shiny);
    for (const odd of [0, 1])
      m.part(
        odd ? o.b : o.a,
        (t) => {
          for (let i = odd; i < 14; i += 2) {
            const a = (i / 14) * TAU;
            const [c, s] = [cos(a), sin(a)];
            ball(t, c * (r + 0.005), 0.15, s * (r + 0.005), 0.075, 1, 7, 5);
          }
        },
        shiny,
      );
    const wheels = ['cheese', 'butter', 'lemon', 'tomato', 'cheese', 'snow', 'marigold', 'butter'];
    m.toy(
      {
        name: 'cheese carousel',
        on: true,
        sound: 'musicbox',
        says: [
          'Take one as it comes past. If you miss it, it’ll be back.',
          'The mouse has a season ticket.',
          'The blue one goes the other way. We’ve stopped asking.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () => {
          const R = r * 0.7;
          m.part('gold', (t) => pipe(t, [v(0, 0.3, 0), v(0, h, 0)], 0.09, 10), shiny);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + 0.26;
            const [x, z] = [cos(a) * R, sin(a) * R];
            m.part('gold', (t) => pipe(t, [v(x, 0.3, z), v(x, h - 0.3, z)], 0.022, 5), shiny);
            // What rides on each pole: a whole cheese, stood on its edge, with a wedge gone.
            m.move({ k: 'bob', way: [0, 0.34, 0], every: 2.6, phase: i % 2 ? 0.5 : 0 }, () =>
              m.at({ at: [x, 0.92, z], deg: -(a / TAU) * 360 - 90 }, () => {
                const rim = Array.from({ length: 13 }, (_, k) =>
                  p(cos(0.5 + (k / 12) * 5.3) * 0.34, sin(0.5 + (k / 12) * 5.3) * 0.34),
                );
                m.part(wheels[i]!, (t) => board(t, [p(0, 0), ...rim], -0.11, 0.22, 0.02), { gloss: 0.6 });
                m.part(
                  i % 2 ? 'butter' : 'marigold',
                  (t) => {
                    for (const [u, w] of [
                      [-0.17, 0.08],
                      [-0.02, -0.2],
                      [0.05, 0.19],
                    ] as const)
                      for (const q of [-0.118, 0.112]) board(t, round(8, 0.05, u, w), q, 0.006);
                  },
                  flat,
                );
              }),
            );
          }
          m.part('waffle', (t) => drum(t, 0, 0, 1.22, 1.28, r * 0.38, 18, 0.02), { gloss: 0.4 });
          // The top one has been bought already, by him.
          m.part('cheese', (t) => drum(t, 0, 0, 1.28, 1.5, r * 0.26, 16, 0.05), { gloss: 0.6 });
          m.at({ at: [0.05, 1.5, -r * 0.13], deg: -20 }, () => {
            m.part(
              'mist',
              (t) => {
                ball(t, 0, 0.13, 0.03, 0.13, 1, 10, 6);
                ball(t, 0, 0.3, -0.05, 0.095, 1, 9, 6);
                for (const s of [-1, 1]) ball(t, s * 0.09, 0.39, -0.02, 0.065, 1, 8, 5);
                pipe(t, [v(0, 0.06, 0.13), v(0.14, 0.03, 0.22), v(0.24, 0.05, 0.12)], [0.02, 0.016, 0.01], 5);
              },
              { gloss: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.036, 0.32, -0.132, 0.014, 1, 6, 4);
                ball(t, 0, 0.285, -0.148, 0.018, 1, 6, 4);
              },
              shiny,
            );
            m.part('tomato', (t) => drum(t, 0, -0.04, 0.38, 0.45, 0.05, 9, 0.01), { gloss: 0.4 });
          });
          // Its roof, in cheeses' colours.
          for (const odd of [0, 1])
            m.part(
              odd ? o.b : o.a,
              (t) => {
                for (let i = odd; i < 12; i += 2) {
                  const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
                  const q = [
                    v(cos(a) * R, h - 0.42, sin(a) * R),
                    v(cos(b) * R, h - 0.42, sin(b) * R),
                    v(cos(b) * 0.1, h, sin(b) * 0.1),
                    v(cos(a) * 0.1, h, sin(a) * 0.1),
                  ];
                  face(t, q, a, b);
                  const w = [
                    v(cos(a) * R, h - 0.58, sin(a) * R),
                    v(cos(b) * R, h - 0.58, sin(b) * R),
                    v(cos(b) * R, h - 0.42, sin(b) * R),
                    v(cos(a) * R, h - 0.42, sin(a) * R),
                  ];
                  face(t, w, a, b, 0);
                }
              },
              { gloss: 0.3 },
            );
          m.part('gold', (t) => ball(t, 0, h + 0.05, 0, 0.12, 1, 10, 6), shiny);
        });
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 12; i++)
              ball(
                t,
                cos((i / 12) * TAU) * r * 0.72,
                h - 0.42,
                sin((i / 12) * TAU) * r * 0.72,
                0.045,
                1,
                6,
                4,
              );
          },
          { glow: 1.2 },
        );
        m.lamp([0, h - 0.7, -r], 'bulb', 1.1, 4.5);
      },
    );
    m.solidRound(0, 0, r, 1.4);
    m.place([0.4, 0, -r - 0.55], 'shop', 'stand', 172);
  },
});
function face(t: number[], q: [number, number, number][], a: number, b: number, up = 0.8): void {
  facing(t, q, [cos((a + b) / 2), up, sin((a + b) / 2)]);
}

/** A ring of light as wide as the street's roundabout, hung on three wires. */
export const ring = piece({
  id: 'in_c103_4_ring',
  name: 'Ring of light',
  shelf: 'lights',
  zero: 'ceiling',
  params: { r: size('How big', 2.6, 1, 5, 0.1), drop: size('How far down', 0.35, 0.1, 2, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'ring of light',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['As the outside, so the inside: a ring, lit.'],
      },
      () => {
        m.part('bulb', (t) => hoop(t, 0, y - 0.05, 0, o.r, 0.05, 40, 5), { glow: 1.1, casts: false });
        for (let i = 0; i < 4; i++)
          m.lamp([cos(i * 1.57 + 0.78) * o.r, y - 0.3, sin(i * 1.57 + 0.78) * o.r], 'bulb', 0.9, 5.5);
      },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, y + 0.03, 0, o.r + 0.02, 0.05, 40, 4);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.09 + 0.5) * o.r, y, sin(i * 2.09 + 0.5) * o.r),
              v(cos(i * 2.09 + 0.5) * o.r * 0.9, 0.3, sin(i * 2.09 + 0.5) * o.r * 0.9),
            ],
            0.01,
            3,
          );
      },
      { gloss: 0.8, casts: false },
    );
  },
});

/** A pigeon who does his own shopping. */
export const pigeon = piece({
  id: 'in_c103_4_pigeon',
  name: 'Pigeon with a basket',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.7, 0.8, 3, 0.1), skin: skin('slate') },
  build(o, m) {
    m.toy(
      {
        name: 'pigeon',
        kind: 'once',
        secs: 2.2,
        sound: 'cluck',
        says: [
          'Half a pound of crumbs, please.',
          'He has his own bag. More than you can say for some.',
          'He gives the right money. In crumbs.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part('tomato', (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * 0.06, 0.16, 0), v(s * 0.06, 0.02, 0)], 0.014, 5);
              for (const k of [-1, 0, 1])
                pipe(t, [v(s * 0.06, 0.015, 0), v(s * 0.06 + k * 0.04, 0.01, -0.07)], 0.011, 4);
            }
          });
          m.part(
            o.skin,
            (t) => {
              ball(t, 0, 0.28, 0.02, 0.16, 0.95, 12, 7);
              pipe(t, [v(0, 0.28, 0.12), v(0, 0.22, 0.34)], [0.09, 0.045], 7);
            },
            { gloss: 0.4 },
          );
          m.part('verdigris', (t) => pipe(t, [v(0, 0.36, -0.07), v(0, 0.5, -0.09)], [0.1, 0.065], 9), {
            gloss: 0.9,
          });
          m.move({ k: 'bob', way: [0, 0, -0.06], every: 0.45 }, () => {
            m.part(o.skin, (t) => ball(t, 0, 0.55, -0.09, 0.08, 1, 10, 6), { gloss: 0.4 });
            m.part('marigold', (t) => pipe(t, [v(0, 0.54, -0.15), v(0, 0.52, -0.23)], [0.026, 0.005], 6));
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.57, -0.145, 0.015, 1, 6, 4);
              },
              shiny,
            );
            // His market hat.
            m.part(
              'leaf',
              (t) => {
                drum(t, 0, -0.09, 0.61, 0.63, 0.1, 12, 0.008);
                dome(t, 0, 0.63, -0.09, 0.06, 0.05, 9, 3);
              },
              { gloss: 0.2 },
            );
          });
          m.part(
            `${o.skin}-`,
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.13, 0.28, 0.05, 0.1, 1.05, 8, 5);
            },
            { gloss: 0.4 },
          );
          // On his wing: bread, a leek, and what he came in for.
          m.at({ at: [0.24, 0.12, -0.04] }, () => {
            m.part('waffle', (t) => {
              lathe(t, [p(0, 0), p(0.085, 0), p(0.12, 0.12), p(0.105, 0.12), p(0.07, 0.02), p(0, 0.02)], 10);
              const q = Array.from({ length: 7 }, (_, i) =>
                v(cos((i / 6) * 3.14159) * 0.11, 0.12 + sin((i / 6) * 3.14159) * 0.16, 0),
              );
              pipe(t, q, 0.012, 4);
            });
            m.part('crust', (t) => pipe(t, [v(0.02, 0.06, 0.02), v(0.08, 0.3, 0.05)], [0.03, 0.025], 6), {
              gloss: 0.2,
            });
            m.part('leaf', (t) =>
              pipe(
                t,
                [v(-0.04, 0.06, 0), v(-0.07, 0.24, 0.02), v(-0.13, 0.3, 0.02)],
                [0.02, 0.022, 0.006],
                5,
              ),
            );
          });
        }),
    );
  },
});

/** Scales as tall as a person, with the arrow that has never once agreed with the lady. */
export const scales = piece({
  id: 'in_c103_4_scales',
  name: 'Big scales',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.1, 1.4, 3, 0.1), skin: skin('red') },
  build(o, m) {
    const y = o.h - 0.4;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.34, 18, 0.03);
        pipe(t, [v(0, 0.08, 0), v(0, y, 0)], [0.13, 0.08], 10);
      },
      shiny,
    );
    m.part(o.skin, (t) => board(t, round(24, 0.4, 0, y), -0.1, 0.2, 0.03), shiny);
    m.part('snow', (t) => board(t, round(24, 0.33, 0, y), -0.112, 0.015), { gloss: 0.6 });
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const [c, s] = [cos((i / 12) * TAU), sin((i / 12) * TAU)];
          pipe(t, [v(c * 0.27, y + s * 0.27, -0.115), v(c * 0.31, y + s * 0.31, -0.115)], 0.009, 3);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'scales',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: [
          'Just over. Shall I leave it? I’ll leave it.',
          'That’s one kilo of thumb.',
          'It says “nearly”. It always says nearly.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 1.5, every: 0.9 }, () => {
          m.part(
            'tomato',
            (t) => board(t, [p(-0.025, y - 0.06), p(0.025, y - 0.06), p(0, y + 0.26)], -0.13, 0.012),
            flat,
          );
        });
        m.move({ k: 'bob', way: [0, -0.1, 0], every: 0.45 }, () => {
          m.part(
            'chrome',
            (t) => {
              for (const s of [-1, 1]) pipe(t, [v(s * 0.24, y - 0.98, 0), v(s * 0.06, y - 0.4, 0)], 0.012, 4);
              for (const s of [-1, 1]) pipe(t, [v(0, y - 0.98, s * 0.24), v(0, y - 0.4, s * 0.06)], 0.012, 4);
              lathe(
                t,
                [
                  p(0, y - 1.06),
                  p(0.18, y - 1.05),
                  p(0.31, y - 0.96),
                  p(0.29, y - 0.96),
                  p(0.17, y - 1.03),
                  p(0, y - 1.04),
                ],
                16,
              );
            },
            shiny,
          );
          m.at({ at: [0, y - 1.03, -0.02], scale: 1.8 }, () => good(m, 'melons', 1));
        });
      },
    );
  },
});

/** The arch behind each stall, with its keystone. A whole wall of them is what holds the ring up. */
export const arch = piece({
  id: 'in_c103_4_arch',
  name: 'Arch and what grows in it',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 2.4, 1.2, 4, 0.1),
    h: size('Height', 2.9, 1.8, 4, 0.1),
    skin: skin('cream'),
    back: skin('terracotta', 'Behind'),
  },
  build(o, m) {
    const r = o.w / 2;
    const up = o.h - r;
    const q = Array.from({ length: 13 }, (_, i) =>
      p(cos((i / 12) * 3.14159) * r, up + sin((i / 12) * 3.14159) * r),
    );
    m.part(o.back, (t) => board(t, [p(-r, 0), p(r, 0), ...q], -0.03, 0.03), { gloss: 0.05 });
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(r, 0, -0.06), ...q.map(([x, y]) => v(x, y, -0.06)), v(-r, 0, -0.06)], 0.1, 6);
        soft(t, -0.12, 0.12, o.h - 0.12, o.h + 0.2, -0.2, 0, 0.03);
      },
      { gloss: 0.3 },
    );
    m.part('tomato', (t) => board(t, heart(0.13, 0, o.h + 0.03), -0.215, 0.02), { gloss: 0.6 });
  },
});

const at = (deg: number, r: number): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * 100) / 100,
];

const room: RoomRecipe = {
  v: 1,
  id: 'C103-4',
  name: 'Round market hall',
  w: 11,
  d: 10,
  h: 3.9,
  shape: 'round',
  floor: 'stone',
  paper: 'plain',
  paint: {
    floor: 'oat',
    floor2: 'peach',
    wall: 'honey',
    trim: 'cream',
    wood: 'pine',
    one: 'red',
    two: 'leaf',
    three: 'sunflower',
  },
  says: [
    'Lovely ripe ones! Ripe-ish ones! Ones!',
    'Go round once to look and once to buy. Then once for the walk.',
    'I’d give you a corner table, but.',
    'Sniff it. Go on. No, that’s my hand.',
    'Two for one! Or one for one, if you’re not greedy.',
    'If you get lost, stand still. You’ll come round again.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.6, top: 'arch', glass: true, c: 'pine' }],
  pieces: [
    { p: 'in_c103_4_carousel', at: [0, 0, -0.35], o: { r: 1.4, h: 2.9 } },
    { p: 'in_c103_4_ring', at: [0, 0, 0.1], o: { r: 2.7, drop: 0.25 } },
    { p: 'in_c103_4_arch', at: at(0, 4.72), deg: 0, o: { w: 2.5, back: 'terracotta' } },
    { p: 'in_c103_4_arch', at: at(45, 4.85), deg: 45, o: { w: 2.5, back: 'terracotta' } },
    { p: 'in_c103_4_arch', at: at(90, 5.2), deg: 90, o: { w: 2.5, back: 'terracotta' } },
    { p: 'in_c103_4_arch', at: at(-45, 4.85), deg: -45, o: { w: 2.5, back: 'terracotta' } },
    {
      p: 'in_c103_4_stall',
      at: at(0, 3.2),
      deg: 0,
      o: { of: 'fish', and: 'milk', a: 'pool', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(48, 3.45),
      deg: 48,
      o: { of: 'melons', and: 'carrots', a: 'leaf', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(94, 3.75),
      deg: 94,
      o: { of: 'bread', and: 'honey', a: 'sunflower', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(-48, 3.45),
      deg: -48,
      o: { of: 'plants', and: 'flowers', a: 'flamingo', b: 'snow', big: 1.5, w: 1.9 },
    },
    { p: 'in_c103_4_scales', at: [2.35, 0, -2.5], deg: 20 },
    { p: 'in_c103_4_pigeon', at: [-1.9, 0, -2.2], deg: 35 },
    {
      p: 'in_table',
      at: [-3.55, 0, -0.75],
      o: { w: 1.1, d: 1.1, round: true, laid: 'cake', places: 2, cloth: true, skin: 'tomato' },
    },
    { p: 'in_stool', at: [-3.1, 0, -1.65], o: { h: 0.45, kind: 'wood' } },
    { p: 'in_stool', at: [-4.2, 0, 0.1], o: { h: 0.45, kind: 'wood' } },
  ],
};
export default room;
