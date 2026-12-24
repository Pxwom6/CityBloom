import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  box,
  facing,
  lathe,
  pipe,
  p,
  soft,
  v,
  prismZ,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { shiny, flat, show } from './_small';

/** The frame. What is in it is only the back garden, but it has been very well hung. */
export const frame = piece({
  id: 'in_r022_3_frame',
  name: 'Picture frame',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width inside', 2.6, 1, 5, 0.1),
    h: size('Height inside', 1.7, 0.8, 3, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h / 2];
    for (const [k, z, c] of [
      [0.34, 0.16, o.skin],
      [0.22, 0.24, `${o.skin}+`],
      [0.09, 0.3, o.skin],
    ] as const)
      m.part(
        c,
        (t) => {
          for (const s of [-1, 1]) {
            soft(t, s > 0 ? w : -w - k, s > 0 ? w + k : -w, -h - k, h + k, -z, 0, 0.025);
            soft(t, -w - k, w + k, s > 0 ? h : -h - k, s > 0 ? h + k : -h, -z, 0, 0.025);
          }
        },
        { gloss: 0.7 },
      );
    // The little light over it, as they have.
    m.toy(
      {
        name: 'picture light',
        dusk: true,
        sound: 'click',
        says: [
          '“Garden, with Washing.” Not for sale.',
          'It changes. That’s how you know it’s modern.',
          'Please don’t lean on the view.',
        ],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            pipe(t, bend([0, h + 0.36, -0.05], [0, h + 0.62, -0.2], [0, h + 0.5, -0.5], 5), 0.018, 5);
            pipe(t, [v(-0.5, h + 0.49, -0.52), v(0.5, h + 0.49, -0.52)], 0.05, 8);
          },
          shiny,
        );
        m.part('bulb', (t) => soft(t, -0.46, 0.46, h + 0.43, h + 0.455, -0.55, -0.49, 0.008), {
          glow: 1,
          casts: false,
        });
        m.lamp([0, h * 0.7, -0.7], 'bulb', 1.2, 5);
      },
    );
    // And its label.
    m.part('snow', (t) => soft(t, w + 0.52, w + 0.78, -h - 0.02, -h + 0.16, -0.02, 0, 0.005), flat);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(
            t,
            w + 0.56,
            w + 0.74 - (i % 3) * 0.03,
            -h + 0.115 - i * 0.032,
            -h + 0.127 - i * 0.032,
            -0.024,
            -0.02,
          );
      },
      flat,
    );
  },
});

/** A cat, sitting exactly square. It took years. */
export const squareCat = piece({
  id: 'in_r022_3_cat',
  name: 'Square cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('coal', 'Fur') },
  build(o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: ['He’s a minimalist.', 'Meow. (Untitled, 2019.)', 'One must not disturb the corners.'],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.16, 0.16, 0, 0.3, -0.12, 0.2, 0.02);
            for (const s of [-1, 1]) soft(t, s * 0.09 - 0.05, s * 0.09 + 0.05, 0, 0.07, -0.21, -0.08, 0.012);
            soft(t, 0.16, 0.22, 0, 0.06, -0.12, 0.2, 0.012);
          },
          { gloss: 0.3 },
        );
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: 1.5708, time: 0.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.13, 0.13, 0.31, 0.53, -0.16, 0.08, 0.02);
              for (const s of [-1, 1])
                prismZ(t, [p(s * 0.13, 0.52), p(s * 0.04, 0.52), p(s * 0.13, 0.62)], -0.07, -0.01);
            },
            { gloss: 0.3 },
          );
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1])
                box(t, s * 0.062 - 0.026, s * 0.062 + 0.026, 0.42, 0.462, -0.166, -0.158);
            },
            { gloss: 1, crease: 0 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                box(t, s * 0.062 - 0.009, s * 0.062 + 0.009, 0.42, 0.462, -0.17, -0.165);
            },
            flat,
          );
          m.part('icing', (t) => box(t, -0.016, 0.016, 0.385, 0.405, -0.168, -0.158));
        });
      },
    );
  },
});

/** One orange. */
export const orange = piece({
  id: 'in_r022_3_orange',
  name: 'Bowl with one orange',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.24, 0.24, -0.24, 0.24, 1);
    m.part('snow', (t) => soft(t, -0.24, 0.24, 0, 0.95, -0.24, 0.24, 0.01), { gloss: 0.5 });
    m.part(
      'ink',
      (t) => {
        lathe(t, [p(0, 0.955), p(0.08, 0.955), p(0.2, 1.03), p(0.21, 1.035), p(0.19, 1.04), p(0, 0.985)], 20);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'the orange',
        kind: 'once',
        secs: 2.8,
        sound: 'pop',
        says: [
          'It’s the only one. Please don’t.',
          'It’s fruit. It’s also Art. It’s mostly fruit.',
          'PUT IT BACK.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.3, 0], time: 0.4 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () => {
            m.part('marigold', (t) => ball(t, 0, 1.075, 0, 0.1, 0.97, 14, 8), { gloss: 0.5 });
            m.part('leaf', (t) => {
              pipe(t, [v(0, 1.16, 0), v(0.01, 1.19, 0)], 0.01, 5);
              facing(
                t,
                [v(0.01, 1.185, 0), v(0.05, 1.205, 0.025), v(0.11, 1.19, 0), v(0.05, 1.2, -0.025)],
                [0, 1, 0],
              );
            });
          }),
        );
      },
    );
    m.toy(
      { name: 'spotlight', dusk: true, sound: 'click', says: ['On the orange. Always on the orange.'] },
      () => {
        m.part(
          'ink',
          (t) => {
            pipe(t, [v(0, m.high, 0), v(0, 2.55, 0)], 0.01, 4);
            pipe(t, [v(0, 2.36, 0), v(0, 2.56, 0)], [0.09, 0.06], 12);
          },
          { gloss: 0.6 },
        );
        m.part('bulb', (t) => pipe(t, [v(0, 2.35, 0), v(0, 2.37, 0)], 0.075, 12), { glow: 1, casts: false });
        show(m, [0, 2.35, 0], () =>
          m.part('bulb', (t) => lathe(t, [p(0.36, 0.96), p(0.075, 2.35)], 18), {
            clear: true,
            glow: 0.3,
            casts: false,
            gloss: 0,
          }),
        );
        m.lamp([0, 1.7, -0.2], 'bulb', 1, 3);
      },
    );
  },
});

/** Behind the white doors: absolutely everything else. */
export const cupboard = piece({
  id: 'in_r022_3_cupboard',
  name: 'Cupboard with everything in',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 2.7, 1.8, 4, 0.1) },
  build(o, m) {
    const [w, h, d] = [o.w / 2, 2.45, 0.72];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * w - 0.04, s * w + 0.04, 0, h, -d, 0, 0.01);
        soft(t, -w - 0.04, w + 0.04, h - 0.03, h + 0.05, -d, 0, 0.01);
        box(t, -w, w, 0, 0.05, -d + 0.03, 0, ['z+', 'y-']);
      },
      { gloss: 0.5 },
    );
    m.part(
      'butter',
      (t) => box(t, -w + 0.03, w - 0.03, 0.03, h - 0.03, -0.03, -0.01, ['z+', 'y-', 'y+', 'x-', 'x+']),
      { crease: 0 },
    );
    m.part(
      'larch',
      (t) => {
        for (const y of [0.52, 0.98, 1.44, 1.9])
          box(t, -w + 0.03, w - 0.03, y - 0.03, y, -d + 0.14, -0.02, ['z+']);
      },
      { gloss: 0.3 },
    );
    const of = [
      ['shoes', 'balls', 'parcels', 'drums', 'suitcases'],
      ['books', 'teddies', 'jumpers', 'records', 'robots'],
      ['cups', 'clocks', 'teapots', 'cameras', 'wool'],
      ['hats', 'radios', 'plants', 'paint', 'rockets'],
      ['umbrellas', 'balloons', 'crowns', 'lamps', 'ducks'],
    ] as const;
    const n = Math.round(o.w / 0.33);
    of.forEach((row, j) => {
      for (let i = 0; i < n; i++) {
        const x = -w + 0.2 + (i * (o.w - 0.4)) / (n - 1);
        const k = (i * 3 + j) % row.length;
        m.at(
          {
            at: [x, [0.05, 0.52, 0.98, 1.44, 1.9][j]!, -0.3 - ((i * 5 + j) % 3) * 0.05],
            deg: ((i * 47 + j * 31) % 50) - 25,
            scale: 1.05 + ((i + j) % 3) * 0.12,
          },
          () => good(m, row[k]!, i),
        );
      }
    });
    // Two doors as plain as a wall. They were never meant to be opened with guests.
    m.toy(
      {
        name: 'cupboard',
        kind: 'once',
        secs: 5,
        sound: 'slide',
        says: [
          'Oh no. Oh no no no.',
          'We don’t open that one.',
          'It’s all in there. ALL of it.',
          'Quick, shut it before the photographer comes back.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * w, 0, -d], by: s * 1.85, time: 0.3 }, () => {
            m.part(
              'snow',
              (t) =>
                soft(
                  t,
                  s > 0 ? 0.004 : -w,
                  s > 0 ? w : -0.004,
                  0.02,
                  h - 0.02,
                  -d - 0.035,
                  -d + 0.005,
                  0.008,
                ),
              { gloss: 0.6 },
            );
            m.part(
              'steel',
              (t) => soft(t, s * 0.1 - 0.012, s * 0.1 + 0.012, 1.0, 1.35, -d - 0.05, -d - 0.03, 0.004),
              shiny,
            );
          });
        // What had been leaning on them.
        const out: [string, number, number, number][] = [
          ['teddies', -0.55, -1.15, 2.1],
          ['balls', 0.35, -1.45, 1.7],
          ['ducks', 0.0, -1.15, 1.9],
          ['jumpers', 0.75, -1.1, 1.8],
          ['hats', -0.95, -1.3, 1.7],
          ['umbrellas', -0.15, -1.6, 1.6],
          ['shoes', 0.62, -1.7, 1.5],
        ];
        for (const [q, x, z, s] of out)
          show(m, [x * 0.8, 0.6, -d], () =>
            m.at({ at: [x * 1.25, 0.02, z], deg: x * 90, scale: s * 1.55 }, () => good(m, q, 1)),
          );
      },
    );
    m.solid(-w, w, -d, 0, h);
  },
});

/** The good chair. One may look. */
export const chair_ = piece({
  id: 'in_r022_3_chair',
  name: 'The good chair',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        // A single ribbon of it, folded into a seat.
        const line: P2[] = [
          p(-0.38, 0.03),
          p(0.34, 0.03),
          p(0.42, 0.1),
          p(0.2, 0.42),
          p(-0.3, 0.46),
          p(-0.36, 0.5),
          p(-0.34, 0.54),
          p(0.18, 0.5),
          p(0.36, 0.98),
          p(0.42, 1.0),
          p(0.46, 0.96),
          p(0.3, 0.46),
          p(0.5, 0.12),
          p(0.46, 0.0),
          p(0.36, -0.0),
          p(-0.38, 0.0),
        ].map(([z, y]) => p(z, y + 0.005));
        const W = 0.34;
        for (let i = 0; i < line.length; i++) {
          const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
          facing(
            t,
            [v(-W, a[1], a[0]), v(W, a[1], a[0]), v(W, b[1], b[0]), v(-W, b[1], b[0])],
            [0, b[0] - a[0], -(b[1] - a[1])].map(
              (q) => q * (i < 12 && i > 3 ? (i < 10 && i > 5 ? -1 : -1) : -1),
            ) as V3,
          );
          facing(
            t,
            [v(W, a[1], a[0]), v(-W, a[1], a[0]), v(-W, b[1] + 0.0001, b[0]), v(W, b[1] + 0.0001, b[0])],
            [0, b[0] - a[0], -(b[1] - a[1])] as V3,
          );
        }
      },
      { gloss: 1 },
    );
    m.place([0, 0.53, -0.08], 'rest', 'sit');
  },
});

/** The picture-frame house: a chair, a lamp, a cat, an orange. And a cupboard. */
const room: RoomRecipe = {
  v: 1,
  id: 'R022-3',
  name: 'Picture-frame house',
  w: 8.2,
  d: 5.8,
  h: 3,
  floor: 'concrete',
  paper: 'plain',
  paint: { floor: 'stone', floor2: 'stone', wood: 'larch', wall: 'linen', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.25, h: 2.4, glass: true, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 1.55, w: 2.4, h: 1.9, up: 0.5, bars: 'none' },
    { kind: 'window', wall: 'back', along: -1.55, w: 2.5, h: 1.6, up: 0.85, bars: 'none' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.9, h: 0.6, up: 1.6, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r022_3_frame', wall: ['back', -1.55, 1.65], o: { w: 2.5, h: 1.6, skin: 'tomato' } },
    { p: 'in_r022_3_cupboard', wall: ['back', 2.05], o: { w: 2.7 } },
    { p: 'in_counter', wall: ['left', -1.2], o: { w: 2.2, skin: 'snow', top: 'snow', has: 'both' } },
    { p: 'in_r022_3_orange', at: [-0.35, 0, 0.55] },
    { p: 'in_r022_3_chair', at: [1.95, 0, 0.85], deg: 25 },
    { p: 'in_r022_3_cat', at: [2.95, 0, 0.55], deg: 0 },
    { p: 'in_floor_lamp', at: [3.4, 0, 2.1], o: { kind: 'arc', skin: 'tomato' } },
    { nook: 'table', at: [1.75, 0, -1.4] },
    {
      p: 'in_bed',
      wall: ['right', 1.35],
      o: { w: 1.5, l: 1.9, quilt: 'snow', pattern: 'plain', head: 'square', skin: 'snow' },
    },
    { nook: 'bed', wall: ['right', -0.35] },
    { nook: 'fond', at: [-0.05, 0, -1.05] },
    { p: 'in_doormat', at: [-1.4, 0, -2.55], o: { skin: 'coal' } },
  ],
};
export default room;
