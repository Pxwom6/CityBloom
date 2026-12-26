import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  heart,
  v,
  type Tris,
} from '../../../../inside/shapes';
import { laid, catSitting } from '../../../kit/shelves/insideHome';
import { shiny, satin, matt, flat, lit, show, rod, rope, blot, lamp, eyes, mouse, block } from './_terraces';

/** The bath, which is in the kitchen, with the board on it, which is the table. There is a system. */
export const bathTable = piece({
  id: 'in_r103_bath',
  name: 'Bath with dinner on it',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow') },
  build(o, m) {
    m.solid(-0.98, 0.98, -0.42, 0.42, 0.8);
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.68, 0.68])
          for (const z of [-0.26, 0.26]) {
            ball(t, x, 0.06, z * 1.12, 0.065, 0.9, 8, 4);
            rod(t, v(x, 0.06, z * 1.1), v(x * 0.94, 0.22, z * 0.9), 0.04, 6);
          }
      },
      shiny,
    );
    // Oval: a round tub, pulled out along x.
    const tub = (t: Tris, line: [number, number][], k = 1) => {
      const q: Tris = [];
      lathe(
        q,
        line.map(([r, y]) => p(r, y)),
        20,
      );
      for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 2.25 * k, q[i + 1]!, q[i + 2]! * k);
    };
    m.part(
      o.skin,
      (t) =>
        tub(t, [
          [0, 0.16],
          [0.27, 0.17],
          [0.37, 0.3],
          [0.41, 0.56],
          [0.45, 0.6],
          [0.44, 0.64],
          [0.38, 0.61],
          [0.33, 0.36],
          [0, 0.3],
        ]),
      shiny,
    );
    m.part(
      'tomato',
      (t) =>
        tub(
          t,
          [
            [0.375, 0.31],
            [0.41, 0.54],
          ],
          1.012,
        ),
      satin,
    );
    m.toy(
      {
        name: 'who’s in the bath',
        kind: 'once',
        secs: 2.8,
        sound: 'splash',
        says: [
          'Quack. Occupied.',
          'Mind the gravy, I’m rinsing.',
          'He’s not for dinner. He’s here for the bath.',
        ],
      },
      () => {
        m.part(
          'aqua',
          (t) =>
            tub(t, [
              [0.385, 0.565],
              [0, 0.57],
            ]),
          { gloss: 1, crease: 0, casts: false },
        );
        m.move({ k: 'open', way: [0, 0.26, 0], time: 0.3 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.68, 0.5, 0], by: 0.1, every: 0.7 }, () =>
            m.at({ at: [-0.68, 0.42, 0], deg: 20, scale: 1.2 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0, 0.1, 0.03, 0.14, 0.75, 10, 5);
                  ball(t, 0, 0.26, -0.06, 0.095, 1, 10, 6);
                },
                shiny,
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.25, -0.14), v(0, 0.24, -0.21)], [0.035, 0.024], 7),
                shiny,
              );
              m.part(
                'icing',
                (t) => {
                  ball(t, 0, 0.33, -0.05, 0.1, 0.55, 10, 4);
                  ball(t, 0, 0.39, -0.05, 0.03, 1, 6, 4);
                },
                matt,
              );
              eyes(m, 0, 0.285, -0.145, 0.04, 0.014, false);
            }),
          ),
        );
      },
    );
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < 4; i++)
          soft(t, -0.44 + i * 0.345, -0.105 + i * 0.345, 0.64, 0.69, -0.46, 0.46, 0.012);
      },
      satin,
    );
    m.at({ at: [0.24, 0, 0] }, () => laid(m, 'dinner', 1.3, 0.85, 0.69, 4, false));
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          [v(1.0, 0.5, 0), v(1.0, 0.98, 0), v(0.93, 1.06, 0), v(0.83, 1.04, 0), v(0.8, 0.95, 0)],
          0.034,
          7,
        );
        for (const s of [-1, 1]) {
          rod(t, v(1.0, 0.82, 0), v(1.0, 0.84, s * 0.13), 0.02, 6);
          ball(t, 1.0, 0.84, s * 0.15, 0.036, 1, 7, 4);
        }
      },
      shiny,
    );
  },
});

/** The radiator. It has had lessons. */
export const radiator = piece({
  id: 'in_r103_radiator',
  name: 'Radiator that drums',
  shelf: 'show',
  zero: 'back',
  params: { n: count('Fins', 8, 4, 14), skin: skin('cream2') },
  build(o, m) {
    const W = o.n * 0.16;
    const x = (i: number) => -W / 2 + 0.08 + i * 0.16;
    m.toy(
      {
        name: 'radiator',
        kind: 'once',
        secs: 3.6,
        sound: 'drum',
        says: [
          'Bang. Bang-bang. Hiss.',
          'It’s the heating. It’s getting quite good.',
          'Bonk tiddy bonk. Every morning, five o’clock.',
          'The mice have joined in.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.3, phase: i * 0.37 }, () => {
            m.part(
              i % 2 ? o.skin : `${o.skin}-`,
              (t) => soft(t, x(i) - 0.066, x(i) + 0.066, 0.1, 0.92, -0.32, -0.08, 0.06),
              satin,
            );
          });
        // Two pairs of sticks and the drummers, who come up behind it when it gets going.
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [0, 0.42, 0], time: 0.2 }, () => {
            m.at({ at: [s * W * 0.27, 0.5, -0.24], scale: 1.5 }, () =>
              mouse(m, s > 0 ? 'mist' : 'tabby', s > 0 ? 'tomato' : 'lagoon'),
            );
            m.move(
              {
                k: 'swing',
                axis: [1, 0, 0],
                at: [s * W * 0.27, 0.72, -0.1],
                by: 0.5,
                every: 0.3,
                phase: s > 0 ? 0 : 0.5,
              },
              () =>
                m.part(
                  'larch',
                  (t) => {
                    for (const q of [-1, 1]) {
                      const a = s * W * 0.27 + q * 0.09;
                      rod(t, v(a, 0.66, -0.14), v(a, 0.56, -0.3), 0.015, 5);
                      ball(t, a, 0.56, -0.31, 0.03, 1, 6, 4);
                    }
                  },
                  satin,
                ),
            );
          });
        m.part(
          'brass',
          (t) => {
            rod(t, v(W / 2, 0.2, -0.2), v(W / 2 + 0.1, 0.2, -0.2), 0.03, 7);
            drum(t, W / 2 + 0.12, -0.2, 0.16, 0.3, 0.05, 8, 0.01);
            rod(t, v(W / 2 + 0.12, 0, -0.2), v(W / 2 + 0.12, 0.2, -0.2), 0.024, 6);
          },
          shiny,
        );
      },
    );
    m.part(`${o.skin}-`, (t) => {
      for (const i of [0, o.n - 1]) rod(t, v(x(i), 0.1, -0.2), v(x(i), 0, -0.2), 0.035, 6);
    });
  },
});

/** The iron stair, going by outside the window, with next door's cat on the landing. */
export const escape = piece({
  id: 'in_r103_escape',
  name: 'Iron stair past the window',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width', 2.4, 1.2, 4, 0.1), h: size('Height', 1.55, 0.8, 3, 0.05) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part(
      'gunmetal-',
      (t) => {
        const z = 0.08;
        // The landing, and its rail.
        box(t, -w, w, 0.14, 0.21, 0.02, 0.1);
        for (let x = -w + 0.06; x < w; x += 0.2) rod(t, v(x, 0.2, z), v(x, 0.62, z), 0.014, 4);
        rod(t, v(-w, 0.63, z), v(w, 0.63, z), 0.024, 5);
        // The next flight, up and away.
        const [a, b] = [v(-w * 0.75, 0.2, z), v(w * 0.95, h - 0.02, z)];
        rod(t, a, b, 0.036, 4);
        rod(t, v(a[0], 0.62, z), v(w * 0.55, h - 0.02, z), 0.018, 4);
        for (let i = 1; i < 9; i++) {
          const k = i / 9;
          const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
          box(t, x - 0.09, x + 0.09, y, y + 0.035, 0.03, 0.1);
        }
      },
      { gloss: 0.5 },
    );
    // Across the road there is a sign, which goes on and off, and has been about to be mended since spring.
    m.toy(
      {
        name: 'sign across the road',
        dusk: true,
        sound: 'buzz',
        says: [
          'Buzz. Pink. Not pink. Pink.',
          'It’s a hotel. Or a shop for hearts.',
          'You get used to it. The cat hasn’t.',
        ],
      },
      () => {
        m.move({ k: 'flicker', at: [-w * 0.5, h * 0.7, 0.05], by: 0.03, rate: 2 }, () => {
          m.part(
            'neonpink',
            (t) => {
              const q = heart(0.5, -w * 0.5, h * 0.72);
              pipe(
                t,
                [...q, q[0]!].map(([x, y]) => v(x, y, 0.05)),
                0.026,
                5,
              );
            },
            lit,
          );
          m.part(
            'neonblue',
            (t) => rod(t, v(-w * 0.8, h * 0.88 - 0.62, 0.05), v(-w * 0.2, h * 0.88 - 0.62, 0.05), 0.022, 5),
            lit,
          );
        });
        m.lamp([-w * 0.4, h * 0.6, -0.55], 'neonpink', 1.1, 3.8);
      },
    );
    m.toy(
      {
        name: 'next door’s cat',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: [
          'He’s not ours. He has his own spoon here, though.',
          'He’s been told. Mew.',
          'He’s waiting for the fish shop to shut.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.5 }, () =>
          m.at({ at: [w * 0.45, 0.01, -0.06], deg: 12, scale: 1.45 }, () => catSitting(m, 'ginger')),
        ),
    );
  },
});

/** Upstairs. They are very sorry about it, and they have been meaning to pop down. */
export const foot = piece({
  id: 'in_r103_foot',
  name: 'Upstairs’ foot',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { c: skin('tomato', 'Sock'), c2: skin('snow', 'Stripes') },
  build(o, m) {
    m.part(
      'milk',
      (t) => {
        const n = 15;
        const [a, b] = [blot(0.6, 0, 0, 2, n), blot(0.27, 0, 0, 4, n)];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const at = (l: typeof a, k: number, y: number) => v(l[k]![0], y, l[k]![1]);
          for (const [y, up] of [
            [-0.02, 1],
            [-0.09, -1],
          ] as const)
            facing(t, [at(a, i, y), at(a, j, y), at(b, j, y), at(b, i, y)], [0, up, 0]);
          facing(
            t,
            [at(a, i, -0.02), at(a, j, -0.02), at(a, j, -0.09), at(a, i, -0.09)],
            [a[i]![0], 0, a[i]![1]],
          );
        }
      },
      { crease: 0, gloss: 0 },
    );
    m.part('larch', (t) => {
      for (const s of [-0.34, 0.3]) soft(t, -0.62, 0.55, -0.02, 0.05, s - 0.05, s + 0.05, 0.01);
    });
    m.toy(
      {
        name: 'foot from upstairs',
        kind: 'once',
        secs: 2.6,
        sound: 'creak',
        says: [
          '“Sorry! Sorry. Nearly got it.”',
          'That’s Mr Alder. We’ve never seen the rest of him.',
          '“Is that toast I can smell?”',
          'He’s ticklish. We don’t. We could.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.2, every: 0.7 }, () => {
          m.part('denim', (t) => pipe(t, [v(0, 0.15, 0), v(0, -0.3, 0.01)], [0.17, 0.2], 11), matt);
          for (let i = 0; i < 4; i++)
            m.part(
              i % 2 ? o.c2 : o.c,
              (t) => pipe(t, [v(0, -0.28 - i * 0.085, 0), v(0, -0.37 - i * 0.085, 0)], 0.125, 10),
              matt,
            );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, -0.62, 0], by: 0.3, every: 0.45 }, () => {
            m.part(
              o.c,
              (t) =>
                pipe(
                  t,
                  [v(0, -0.6, 0.03), v(0, -0.69, -0.02), v(0, -0.72, -0.2), v(0, -0.71, -0.36)],
                  [0.115, 0.14, 0.125, 0.1],
                  10,
                ),
              matt,
            );
            m.part('shell', (t) => ball(t, 0.03, -0.7, -0.43, 0.07, 0.9, 8, 5), satin);
          });
        }),
    );
  },
});

/** What was the ceiling. */
export const plaster = piece({
  id: 'in_r103_plaster',
  name: 'Bits of ceiling',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'milk',
      (t) => {
        for (const [x, z, s] of [
          [0, 0, 1],
          [0.24, 0.12, 0.7],
          [-0.2, 0.17, 0.6],
          [0.07, -0.24, 0.55],
          [-0.3, -0.12, 0.4],
          [0.36, -0.2, 0.35],
        ] as const)
          block(t, x, 0, z, 0.2 * s, 0.07 * s, 0.15 * s, 0.015);
      },
      matt,
    );
  },
});

/** A bare bulb on a long wire that was put in somewhere else. */
export const bulb = piece({
  id: 'in_r103_bulb',
  name: 'Bare bulb on a hook',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { x: size('Hooked over to', 1, -3, 3, 0.1), drop: size('How far down', 1, 0.3, 2, 0.1) },
  build(o, m) {
    rope(
      m,
      [
        v(0, 0, 0),
        ...Array.from({ length: 6 }, (_, i) =>
          v((o.x * (i + 1)) / 6, -0.05 - 0.32 * sin(((i + 1) / 6) * 3.1416), 0),
        ),
        v(o.x, -o.drop + 0.18, 0),
      ],
      'ink',
      0.01,
    );
    lamp(
      m,
      {
        at: [o.x, -o.drop, -0.05],
        power: 1.35,
        reach: 5.2,
        says: ['Click.', 'It’s not a style. It’s just a bulb.'],
      },
      () => {
        m.part('brass', (t) => drum(t, o.x, 0, -o.drop + 0.08, -o.drop + 0.2, 0.045, 9, 0.01), shiny);
        m.part('bulb', (t) => ball(t, o.x, -o.drop, 0, 0.095, 1.12, 11, 7), lit);
      },
    );
  },
});

/** The dumb waiter: a hatch, a rope, and somebody else's supper going by. */
export const hatch = piece({
  id: 'in_r103_hatch',
  name: 'Dumb waiter',
  shelf: 'kitchen',
  zero: 'wall',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part('soot', (t) => box(t, -0.36, 0.36, -0.4, 0.4, -0.015, 0), flat);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * 0.4 - 0.06, s * 0.4 + 0.06, -0.48, 0.48, -0.08, 0, 0.015);
          soft(t, -0.46, 0.46, s * 0.44 - 0.06, s * 0.44 + 0.06, -0.09, 0, 0.015);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'dumb waiter',
        kind: 'once',
        secs: 3,
        sound: 'bell',
        says: [
          'Ding! Third floor’s spaghetti.',
          'Somebody’s ordered the whole menu.',
          'It’s going up. Wave.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.66, 0], time: 0.4 }, () =>
          m.part(`${o.skin}+`, (t) => soft(t, -0.35, 0.35, -0.38, 0.38, -0.06, -0.03, 0.012), satin),
        );
        show(m, [0, -0.32, -0.12], () => {
          m.part('snow', (t) => drum(t, 0, -0.17, -0.36, -0.33, 0.24, 14, 0.01), shiny);
          m.part(
            'sunflower',
            (t) => {
              for (let i = 0; i < 7; i++)
                pipe(
                  t,
                  bend(
                    [cos(i) * 0.15, -0.31, -0.17 + sin(i) * 0.13],
                    [0, -0.02, -0.17],
                    [cos(i + 2.4) * 0.15, -0.31, -0.17 + sin(i + 2.4) * 0.13],
                    4,
                  ),
                  0.025,
                  4,
                );
            },
            satin,
          );
          m.part('tomato', (t) => ball(t, 0, -0.14, -0.17, 0.1, 0.6, 8, 4), shiny);
          m.part('chrome', (t) => rod(t, v(0.05, -0.16, -0.17), v(0.18, 0.16, -0.2), 0.014, 4), shiny);
        });
      },
    );
    m.part(
      'larch',
      (t) => board(t, [p(-0.5, -0.56), p(0.5, -0.56), p(0.5, -0.5), p(-0.5, -0.5)], -0.4, 0.4, 0.01),
      satin,
    );
  },
});

const CHAIRS = [
  [1.5, -1.3, 176, 'tomato'],
  [2.1, -1.26, 176, 'teal'],
  [1.5, 0.22, -4, 'sunflower'],
  [2.1, 0.26, -4, 'tomato'],
] as const;
/** The zigzag-stair tenement: one room, one bath, one radiator, and at least one foot. */
const room: RoomRecipe = {
  v: 1,
  id: 'R103',
  name: 'Zigzag-stair tenement',
  w: 8.4,
  d: 5.6,
  h: 3.2,
  floor: 'check',
  paper: 'brick',
  dim: 0.45,
  paint: { floor: 'cream2', floor2: 'sage', wood: 'oak', trim: 'snow', wall: 'brick' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.6, w: 1.2, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.4, w: 1.5, h: 1.5, up: 0.85, top: 'arch' },
    { kind: 'window', wall: 'back', along: -0.3, w: 2.4, h: 1.6, up: 1.1, bars: 'none' },
    { kind: 'window', wall: 'left', along: -0.75, w: 1.1, h: 1.35, up: 1.15, top: 'arch' },
  ],
  pieces: [
    { p: 'in_r103_escape', wall: ['back', -0.3, 1.1], o: { w: 2.4, h: 1.6 } },
    { p: 'in_r103_radiator', wall: ['back', -0.3], o: { n: 9 } },
    { p: 'in_r103_hatch', wall: ['back', 2.15, 1.5] },
    { p: 'in_r103_foot', at: [-1.25, 0, -0.75], deg: -20 },
    { p: 'in_r103_plaster', at: [-1.35, 0, -0.95] },
    { p: 'in_r103_bath', at: [1.55, 0, -0.55], deg: -4 },
    ...CHAIRS.map(([x, z, deg, seat], i) => ({
      p: 'in_chair',
      at: [x, 0, z] as [number, number, number],
      deg,
      o: { back: ['slats', 'round', 'heart', 'plain'][i]!, seat },
    })),
    { p: 'in_counter', wall: ['left', -0.2], o: { w: 2, skin: 'teal', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 1.75], o: { skin: 'sunflower', who: 'cat' } },
    { p: 'in_wardrobe', wall: ['back', 3.35], o: {} },
    { p: 'in_rug', at: [-1.2, 0, 1.1], o: { w: 2, d: 1.2, kind: 'stripes', a: 'tomato', b: 'cream2' } },
    { p: 'in_pegs', wall: ['back', -2.4, 1.7], o: { n: 4, of: 'coats' } },
    { p: 'in_r103_bulb', at: [0.2, 0, -0.1], o: { x: 0.45, drop: 0.95 } },
    {
      p: 'in_bed',
      wall: ['right', -1.15],
      o: { w: 1.5, l: 1.9, quilt: 'two', pattern: 'patch', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: ['right', 0.65] },
    { nook: 'fond', at: [-3.0, 0, -2.05], deg: -80 },
    { nook: 'pet', at: [-0.2, 0, -1.2], deg: 15 },
    { p: 'in_doormat', at: [-1.6, 0, -2.4], o: { skin: 'crust' } },
    { nook: 'two', at: [-0.85, 0.02, 1.05] },
  ],
};
export default room;
