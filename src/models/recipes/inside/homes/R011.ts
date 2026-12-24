import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { steam, dog } from '../../../kit/shelves/insideHome';
import { shiny, flat } from './_small';

/** Knitting: a round thing in rows of fat stitches, its colours by turns. `at` gives the row's radius and height. */
function knit(
  m: RoomMaker,
  x: number,
  z: number,
  rows: readonly (readonly [number, number])[],
  cs: readonly string[],
  n = 14,
  fat = 0.055,
): void {
  cs.forEach((c, q) =>
    m.part(
      c,
      (t) => {
        rows.forEach(([r, y], i) => {
          if (i % cs.length === q) hoop(t, x, y, z, r, fat, n, 5);
        });
      },
      { gloss: 0 },
    ),
  );
}
/** A pompom. */
const pompom = (m: RoomMaker, x: number, y: number, z: number, r: number, c: string): void =>
  m.part(
    c,
    (t) => {
      ball(t, x, y, z, r, 1, 9, 6);
      for (let i = 0; i < 9; i++) {
        const [a, k] = [i * 2.4, (i / 8) * 1.7 - 0.7];
        ball(
          t,
          x + cos(a) * cos(k) * r * 0.75,
          y + sin(k) * r * 0.75,
          z + sin(a) * cos(k) * r * 0.75,
          r * 0.42,
          1,
          6,
          4,
        );
      }
    },
    { gloss: 0 },
  );

/** The stove is a teapot as big as a pony, in a cosy; and the tea is always nearly ready. */
export const pot_ = piece({
  id: 'in_r011_teapot',
  name: 'Teapot stove',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { a: skin('sunflower', 'Cosy'), b: skin('coral', 'Its stripe') },
  build(o, m) {
    const z = -0.78;
    m.solidRound(0, z, 0.72, 1.4);
    m.part(
      'one',
      (t) => {
        lathe(
          t,
          [p(0, 0.02), p(0.36, 0.02), p(0.6, 0.2), p(0.71, 0.55), p(0.6, 0.95), p(0.3, 1.18), p(0, 1.22)],
          18,
          0,
          z,
        );
        pipe(
          t,
          bend([0.6, 0.45, z], [1.05, 0.5, z - 0.05], [1.12, 1.12, z - 0.05], 6),
          [0.17, 0.14, 0.11, 0.095, 0.085, 0.08, 0.1],
          9,
        );
        pipe(t, bend([-0.6, 0.95, z], [-1.2, 1, z], [-0.66, 0.35, z], 7), 0.065, 7);
      },
      shiny,
    );
    const rows = Array.from({ length: 11 }, (_, i) => {
      const y = 0.22 + i * 0.098;
      const s = (y - 0.6) / 0.72;
      return [0.735 * Math.sqrt(Math.max(0.05, 1 - s * s * 0.95)), y] as const;
    });
    knit(m, 0, z, rows, [o.a, o.a, o.b, 'cream2', o.b], 20, 0.062);
    m.toy(
      {
        name: 'teapot stove',
        on: true,
        sound: 'steam',
        says: [
          'It’s the stove. It’s the kettle. It’s very warm in its jumper.',
          'One lump or a hundredweight?',
          'Don’t lift it.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.7 }, () => {
          m.part('one+', (t) => drum(t, 0, z, 1.24, 1.32, 0.24, 14, 0.03), shiny);
          pompom(m, 0, 1.42, z, 0.13, o.b);
        });
        steam(m, 1.12, 1.24, z - 0.05, 3, 'snow', 2.3);
        // The fire, behind its little door.
        m.part('flame', (t) => box(t, -0.17, 0.17, 0.12, 0.34, z - 0.7, z - 0.685), {
          glow: 1,
          casts: false,
          crease: 0,
        });
        m.lamp([0, 0.35, z - 1], 'flame', 1.1, 3.6);
      },
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.1, 0, 0.1]) box(t, x - 0.014, x + 0.014, 0.1, 0.36, z - 0.73, z - 0.7);
        soft(t, -0.22, 0.22, 0.33, 0.39, z - 0.75, z - 0.62, 0.015);
        soft(t, -0.22, 0.22, 0.07, 0.13, z - 0.75, z - 0.62, 0.015);
      },
      { gloss: 0.7 },
    );
  },
});

/** Somebody is still knitting. She began with her own wool, and has not needed to go out for any. */
export const knitter = piece({
  id: 'in_r011_knitter',
  name: 'Sheep, knitting',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.42, 1.1);
    m.toy(
      {
        name: 'sheep',
        on: true,
        sound: 'click',
        says: [
          'Knit one, baa one.',
          'It’s going to be a house. It was going to be a scarf.',
          'Does your dog need anything?',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.07, every: 2.4 }, () => {
          // Her rocking chair.
          m.part(
            'teal',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, bend([s * 0.3, 0.12, -0.5], [s * 0.3, -0.05, 0], [s * 0.3, 0.14, 0.5], 6), 0.028, 6);
                pipe(t, [v(s * 0.3, 0.06, -0.26), v(s * 0.3, 0.68, -0.26)], 0.025, 6);
                pipe(t, [v(s * 0.3, 0.06, 0.24), v(s * 0.3, 1.24, 0.38)], 0.028, 6);
                soft(t, s * 0.3 - 0.04, s * 0.3 + 0.04, 0.66, 0.71, -0.34, 0.32, 0.02);
              }
              soft(t, -0.32, 0.32, 0.38, 0.44, -0.3, 0.28, 0.02);
              for (const y of [0.75, 0.95, 1.15])
                soft(
                  t,
                  -0.3,
                  0.3,
                  y - 0.045,
                  y + 0.045,
                  0.28 + (y - 0.7) * 0.18,
                  0.32 + (y - 0.7) * 0.18,
                  0.015,
                );
            },
            { gloss: 0.5 },
          );
          m.part(
            'wool',
            (t) => {
              ball(t, 0, 0.66, 0.06, 0.24, 1.05, 11, 7);
              for (let i = 0; i < 12; i++) {
                const [a, k] = [i * 2.4, (i / 11) * 2 - 0.9];
                ball(
                  t,
                  cos(a) * cos(k) * 0.19,
                  0.67 + sin(k) * 0.2,
                  0.06 + sin(a) * cos(k) * 0.19,
                  0.105,
                  1,
                  7,
                  4,
                );
              }
              for (let i = 0; i < 5; i++)
                ball(t, (i - 2) * 0.05, 1.13 + (i % 2) * 0.03, -0.0 + (i % 2) * 0.03, 0.07, 1, 7, 4);
            },
            { gloss: 0 },
          );
          m.part(
            'coal',
            (t) => {
              ball(t, 0, 1.0, -0.08, 0.115, 1.15, 10, 6);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.09, 1.05, -0.03), v(s * 0.2, 1.0, 0)], [0.035, 0.02], 6);
                pipe(
                  t,
                  [v(s * 0.1, 0.5, -0.12), v(s * 0.12, 0.42, -0.36), v(s * 0.12, 0.2, -0.4)],
                  [0.055, 0.05, 0.04],
                  7,
                );
              }
            },
            { gloss: 0.3 },
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.045, 1.03, -0.18, 0.026, 1, 7, 4);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.043, 1.027, -0.202, 0.012, 1, 5, 3);
            },
            shiny,
          );
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) =>
                    v(s * 0.05 + cos(i * 0.628) * 0.04, 1.03 + sin(i * 0.628) * 0.04, -0.212),
                  ),
                  0.006,
                  3,
                );
            },
            shiny,
          );
          // The knitting, and two needles that don't stop.
          for (const s of [-1, 1])
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [s * 0.13, 0.72, -0.24],
                by: 0.28,
                every: 0.5,
                phase: s > 0 ? 0 : 0.5,
              },
              () => {
                m.part('coal', (t) =>
                  pipe(t, [v(s * 0.2, 0.74, 0), v(s * 0.13, 0.72, -0.24)], [0.05, 0.035], 6),
                );
                m.part(
                  'steel',
                  (t) => pipe(t, [v(s * 0.17, 0.68, -0.25), v(-s * 0.08, 0.86, -0.29)], 0.011, 5),
                  shiny,
                );
              },
            );
          for (const [i, c] of [
            'coral',
            'cream2',
            'lagoon',
            'cream2',
            'sunflower',
            'cream2',
            'plum',
          ].entries())
            m.part(
              c,
              (t) =>
                soft(
                  t,
                  -0.13,
                  0.13,
                  0.72 - (i + 1) * 0.085,
                  0.72 - i * 0.085,
                  -0.31 - i * 0.012,
                  -0.26 - i * 0.012,
                  0.02,
                ),
              { gloss: 0 },
            );
        }),
    );
  },
});

/** The wool: it starts here, goes all round the room, and has been round most things in it. */
export const wool = piece({
  id: 'in_r011_wool',
  name: 'Ball of wool',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('coral'), r: size('How big', 0.42, 0.2, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'ball of wool',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: ['It’s holding up the shelf. Don’t pull.', 'The other end is somewhere warm.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.2, every: 0.8 }, () => {
          m.part(o.skin, (t) => ball(t, 0, r, 0, r, 1, 16, 9), { gloss: 0 });
          m.part(
            `${o.skin}-`,
            (t) => {
              for (let i = 0; i < 9; i++) {
                const k = (i - 4) * 0.2;
                const R = r * Math.sqrt(1 - k * k) + 0.004;
                const lean = i % 2 ? 0.5 : -0.3;
                pipe(
                  t,
                  Array.from({ length: 19 }, (_, j) => {
                    const a = (j / 18) * 6.2832;
                    const [x, y, z] = [cos(a) * R, k * r, sin(a) * R];
                    return v(x * cos(lean) - y * sin(lean), r + x * sin(lean) + y * cos(lean), z);
                  }),
                  0.013,
                  4,
                );
              }
            },
            { gloss: 0 },
          );
          m.part(
            'larch',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(-s * 0.2, r * 1.1, 0.05), v(s * 0.36, r * 2.35, -0.05 * s)], 0.018, 6);
                ball(t, s * 0.36, r * 2.35, -0.05 * s, 0.04, 1, 7, 4);
              }
            },
            { gloss: 0.5 },
          );
        }),
    );
  },
});

/** The strand itself, along the floor. */
export const strand = piece({
  id: 'in_r011_strand',
  name: 'Strand of wool',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('coral') },
  build(o, m) {
    // (From the ball, round the front, past the table, looped twice for luck, and up to the knitter.)
    const way: V3[] = [
      v(-1.1, 0.02, -1.7),
      v(-0.3, 0.02, -2.15),
      v(0.7, 0.02, -2.2),
      v(1.55, 0.02, -2.3),
      v(2.75, 0.02, -2.05),
      v(2.6, 0.02, -1.1),
      v(2.55, 0.02, -0.2),
      v(2.05, 0.02, 0.35),
      v(1.55, 0.02, 0.05),
      v(1.7, 0.03, -0.3),
      v(2.1, 0.02, 0.1),
      v(1.6, 0.02, 0.75),
      v(0.55, 0.02, 0.5),
      v(-0.15, 0.02, 0.45),
      v(-0.45, 0.02, 0.95),
      v(-0.75, 0.25, 1.15),
      v(-0.8, 0.55, 1.12),
    ];
    const fine: V3[] = [];
    for (let i = 0; i + 1 < way.length; i++) {
      const [a, b, c, d] = [
        way[Math.max(0, i - 1)]!,
        way[i]!,
        way[i + 1]!,
        way[Math.min(way.length - 1, i + 2)]!,
      ];
      for (let j = 0; j < 4; j++) {
        const k = j / 4;
        fine.push(
          [0, 1, 2].map(
            (q) =>
              0.5 *
              (2 * b[q]! +
                (c[q]! - a[q]!) * k +
                (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * k * k +
                (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * k * k * k),
          ) as V3,
        );
      }
    }
    fine.push(way[way.length - 1]!);
    m.part(o.skin, (t) => pipe(t, fine, 0.024, 5), { gloss: 0 });
  },
});

/** The television, in a cover with a hole for the programme. Even the aerial has socks on. */
export const telly = piece({
  id: 'in_r011_telly',
  name: 'Television in a jumper',
  shelf: 'fun',
  zero: 'back',
  params: { a: skin('plum'), b: skin('sunflower', 'Its stripe') },
  build(o, m) {
    m.part(
      'wood',
      (t) => {
        soft(t, -0.5, 0.5, 0.3, 0.38, -0.5, -0.04, 0.02);
        for (const x of [-0.42, 0.42])
          for (const z of [-0.44, -0.1]) pipe(t, [v(x, 0.32, z), v(x * 1.08, 0, z)], 0.028, 6);
      },
      { gloss: 0.4 },
    );
    // The cover: stripes of it over the top and down both sides.
    for (let i = 0; i < 6; i++)
      m.part(
        i % 2 ? o.b : o.a,
        (t) => soft(t, -0.44, 0.44, 0.38, 1.02, -0.45 + i * 0.066, -0.45 + (i + 1) * 0.066 + 0.008, 0.05),
        { gloss: 0 },
      );
    m.toy(
      {
        name: 'television',
        sound: 'hum',
        on: true,
        says: ['It’s the weather. It’s woolly.', 'Channel two is the other sheep.', 'Snug as a rerun.'],
      },
      () => {
        m.part('ink', (t) => soft(t, -0.31, 0.31, 0.48, 0.92, -0.47, -0.4, 0.03), shiny);
        m.part('screen', (t) => board(t, round(18, 0.27, 0, 0.7, 0.72), -0.478, 0.01, 0.003), {
          glow: 0.8,
          casts: false,
        });
        m.move({ k: 'bob', way: [-0.12, 0.02, 0], every: 2.2 }, () => {
          m.part(
            'snow',
            (t) => {
              for (const [x, y, r] of [
                [0, 0.7, 0.09],
                [0.08, 0.68, 0.07],
                [-0.07, 0.68, 0.06],
                [0.03, 0.76, 0.07],
              ] as const)
                board(t, round(9, r, x + 0.06, y), -0.488, 0.008);
            },
            { ...flat, glow: 0.6 },
          );
          m.part('ink', (t) => board(t, round(8, 0.035, 0.18, 0.7), -0.494, 0.006), flat);
        });
        m.lamp([0, 0.7, -0.75], 'screen', 0.6, 2.8);
      },
    );
    for (const s of [-1, 1]) {
      m.part('steel', (t) => pipe(t, [v(0, 1.0, -0.24), v(s * 0.28, 1.42, -0.2)], 0.012, 5), shiny);
      m.part(
        s > 0 ? o.b : 'coral',
        (t) => {
          for (let i = 0; i < 4; i++)
            ball(t, s * (0.13 + i * 0.045), 1.19 + i * 0.068, -0.215, 0.042, 1, 7, 4);
        },
        { gloss: 0 },
      );
    }
  },
});

/** The dog, who was measured while asleep. */
export const jumperDog = piece({
  id: 'in_r011_dog',
  name: 'Dog in a jumper',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    dog.build({ skin: 'larch', spots: false, pose: 'sitting', basket: false }, m);
    knit(
      m,
      0,
      0,
      [
        [0.145, 0.07],
        [0.152, 0.12],
        [0.142, 0.17],
        [0.13, 0.22],
        [0.118, 0.27],
        [0.105, 0.32],
        [0.09, 0.365],
      ],
      ['tomato', 'cream2'],
      12,
      0.034,
    );
    m.at({ at: [0, 0.62, -0.03] }, () => {
      knit(
        m,
        0,
        0,
        [
          [0.09, 0],
          [0.075, 0.045],
          [0.045, 0.085],
        ],
        ['tomato', 'cream2', 'tomato'],
        10,
        0.034,
      );
      pompom(m, 0, 0.14, 0, 0.045, 'cream2');
    });
  },
});

/** A round rug crocheted from the middle outwards until somebody said stop. */
export const crochet = piece({
  id: 'in_r011_rug',
  name: 'Crocheted rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.35, 0.5, 2.2, 0.05) },
  build(o, m) {
    const cs = ['coral', 'cream2', 'lagoon', 'cream2', 'sunflower', 'cream2', 'plum'];
    const n = Math.round(o.r / 0.115);
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let i = q; i < n; i += cs.length) hoop(t, 0, 0.012, 0, 0.06 + i * 0.115, 0.058, 12 + i * 2, 4);
        },
        { gloss: 0, casts: false },
      ),
    );
  },
});

/** A chair with a cover on, and a cover on the cover. */
export const woolly = piece({
  id: 'in_r011_armchair',
  name: 'Knitted armchair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('lagoon'), b: skin('cream2', 'Its stripe') },
  build(o, m) {
    for (let i = 0; i < 7; i++)
      m.part(
        i % 2 ? o.b : o.a,
        (t) => {
          const y = 0.04 + i * 0.075;
          soft(t, -0.47, 0.47, y, y + 0.085, -0.42 + (i > 4 ? 0.03 : 0), 0.44, 0.04);
        },
        { gloss: 0 },
      );
    for (let i = 0; i < 7; i++)
      m.part(
        i % 2 ? o.b : o.a,
        (t) => {
          const y = 0.52 + i * 0.08;
          soft(t, -0.38 + i * i * 0.004, 0.38 - i * i * 0.004, y, y + 0.09, 0.2, 0.46, 0.042);
          if (i < 2)
            for (const s of [-1, 1]) soft(t, s * 0.39 - 0.09, s * 0.39 + 0.09, y, y + 0.09, -0.4, 0.4, 0.042);
        },
        { gloss: 0 },
      );
    for (const s of [-1, 1]) pompom(m, s * 0.33, 1.1, 0.33, 0.07, 'coral');
    m.place([0, 0.55, -0.08], 'rest', 'sit');
  },
});

/** The tea-cosy cottage: if it stands still for a morning, it has a jumper on by the evening. */
const room: RoomRecipe = {
  v: 1,
  id: 'R011',
  name: 'Tea-cosy cottage',
  w: 7.4,
  d: 5.4,
  h: 2.8,
  floor: 'boards',
  paper: 'stripes',
  paint: { floor: 'powder', floor2: 'powder', wood: 'larch', wall: 'butter' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.25, top: 'arch', c: 'plum' },
    { kind: 'window', wall: 'front', along: 2, w: 1.25, h: 1.2 },
    { kind: 'window', wall: 'front', along: -2, w: 1.25, h: 1.2 },
    { kind: 'window', wall: 'left', along: -1.05, w: 1.25, h: 1.2, up: 1.05 },
    { kind: 'window', wall: 'back', along: 0.4, w: 1.3, h: 1.2, up: 1.1 },
  ],
  pieces: [
    { p: 'in_r011_teapot', wall: ['back', -2.05], o: { a: 'sunflower', b: 'coral' } },
    { p: 'in_curtains', wall: ['back', 0.4, 2.45], o: { w: 1.5, h: 1.35, skin: 'coral', kind: 'half' } },
    { p: 'in_r011_knitter', at: [-0.65, 0, 1.4], deg: 12 },
    { p: 'in_r011_rug', at: [0.4, 0, 0.65], o: { r: 1.2 } },
    { p: 'in_r011_armchair', at: [-0.05, 0, -0.35], deg: 190 },
    { p: 'in_r011_dog', at: [0.7, 0.05, 0.75], deg: 40 },
    { p: 'in_r011_strand', at: [0, 0.02, 0] },
    { p: 'in_r011_wool', at: [-1.35, 0, -1.75] },
    { p: 'in_counter', wall: ['left', -1.05], o: { w: 1.9, skin: 'one', has: 'both' } },
    { p: 'in_r011_telly', at: [0.62, 0, 2.05], deg: 0 },
    { nook: 'table', at: [1.55, 0, -1.3] },
    { p: 'in_pendant', at: [1.55, 0, -1.3], o: { kind: 'teacup', drop: 0.95, skin: 'three' } },
    {
      p: 'in_bed',
      wall: ['back', 2.5],
      o: { w: 1.5, l: 1.8, pattern: 'patch', quilt: 'lagoon', head: 'cushion' },
    },
    { nook: 'bed', wall: ['right', 1.05] },
    { nook: 'fond', at: [-2.35, 0, 0.1] },
  ],
};
export default room;
