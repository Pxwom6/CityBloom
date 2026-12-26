import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin, yes } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  sin,
  soft,
  star,
  v,
  prismZ,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { shiny, flat, rope, bedding, curled } from './_small';

/** The big one. It goes out through the roof, and so does most of the heating. */
export const bigScope = piece({
  id: 'in_r022_scope',
  name: 'Telescope through the roof',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow', 'Tube') },
  build(o, m) {
    m.solidRound(0, 0, 0.55, 1.5);
    m.part(
      'verdigris',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.62, 0),
            p(0.6, 0.12),
            p(0.42, 0.18),
            p(0.3, 0.7),
            p(0.24, 1.25),
            p(0.32, 1.32),
            p(0, 1.32),
          ],
          20,
        );
        for (const s of [-1, 1]) soft(t, s * 0.34 - 0.06, s * 0.34 + 0.06, 1.15, 1.9, -0.14, 0.14, 0.04);
        soft(t, -0.38, 0.38, 1.12, 1.24, -0.16, 0.16, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.28, 1.72, 0), v(s * 0.46, 1.72, 0)], 0.09, 12);
        for (let i = 0; i < 10; i++)
          ball(t, cos(i * 0.628) * 0.52, 0.15, sin(i * 0.628) * 0.52, 0.03, 0.8, 6, 3);
      },
      shiny,
    );
    m.toy(
      {
        name: 'telescope',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'Jupiter. No: next door’s bathroom. Sorry.',
          'Four billion stars and one moth, on the lens.',
          'It’s looking back.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.72, 0], by: 0.09, every: 4 }, () => {
          // From the eyepiece, down by the pillow, up to where the roof was.
          const at = (k: number): V3 => v(0, 1.72 + k * 0.84, k * 0.543);
          m.part(
            o.skin,
            (t) => {
              pipe(t, [at(-0.75), at(0.7)], 0.24, 20);
              pipe(t, [at(0.7), at(2.05)], [0.3, 0.3], 20);
            },
            shiny,
          );
          m.part(
            'brass',
            (t) => {
              for (const [k, r] of [
                [-0.75, 0.26],
                [-0.3, 0.255],
                [0.45, 0.255],
                [0.7, 0.325],
                [1.95, 0.325],
              ] as const)
                pipe(t, [at(k), at(k + 0.09)], r, 20);
              pipe(t, [at(-0.75), at(-0.98)], 0.12, 14);
              pipe(t, [at(-0.98), v(0, at(-1.02)[1], at(-1.02)[2] - 0.2)], [0.07, 0.055], 10);
            },
            shiny,
          );
          m.part(
            'navy',
            (t) => {
              pipe(t, [v(0.31, at(-0.5)[1], at(-0.5)[2]), v(0.31, at(0.35)[1], at(0.35)[2])], 0.06, 10);
            },
            { gloss: 0.7 },
          );
          m.part('sunflower', (t) => {
            for (const k of [1.05, 1.3, 1.55]) {
              const q = at(k);
              m.at({ at: [0, q[1] + 0.165, q[2] - 0.255], lean: 33 }, () =>
                m.part('sunflower', (u) => board(u, star(5, 0.09, 0.04), -0.012, 0.014), flat),
              );
            }
            void t;
          });
        }),
    );
    // The warm end belongs to somebody else.
    m.at({ at: [0, 1.93, -0.17], deg: 70 }, () => curled(m, 'steel', 0.95));
  },
});

/** The dome, or its ribs: the rest of it slides back. */
export const dome_ = piece({
  id: 'in_r022_dome',
  name: 'Ribs of the dome',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How wide', 2, 1, 5, 0.1) },
  build(o, m) {
    const y = m.high - 0.05;
    m.part(
      'verdigris',
      (t) => {
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) => v(cos(rad(i * 9)) * o.r, y, sin(rad(i * 9)) * o.r * 0.6)),
          0.07,
          7,
        );
        for (const a of [0, 60, 120, 180])
          pipe(
            t,
            bend(
              [cos(rad(a)) * o.r, y, sin(rad(a)) * o.r * 0.6],
              [cos(rad(a)) * o.r * 0.95, y + 0.75, sin(rad(a)) * o.r * 0.5],
              [cos(rad(a)) * o.r * 0.25, y + 1.0, 0.1],
              6,
            ),
            0.045,
            6,
          );
      },
      { gloss: 0.5, casts: false },
    );
  },
});

/** The bed, on rails. One rolls to the window for the sunrise and back under the eyepiece for everything else. */
export const railBed = piece({
  id: 'in_r022_bed',
  name: 'Bed on rails',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Rails, how long', 3.6, 2.4, 6, 0.1), quilt: skin('navy', 'Quilt') },
  build(o, m) {
    m.part(
      'iron',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -o.l / 2, o.l / 2, 0.02, 0.06, s * 0.52 - 0.025, s * 0.52 + 0.025, 0.008);
          for (const e of [-1, 1])
            soft(
              t,
              e * (o.l / 2) - 0.03,
              e * (o.l / 2) + 0.03,
              0,
              0.17,
              s * 0.52 - 0.06,
              s * 0.52 + 0.06,
              0.015,
            );
        }
      },
      shiny,
    );
    m.part(
      'walnut',
      (t) => {
        const n = Math.round(o.l / 0.42);
        for (let i = 0; i < n; i++)
          box(
            t,
            -o.l / 2 + 0.12 + (i * (o.l - 0.24)) / (n - 1) - 0.06,
            -o.l / 2 + 0.12 + (i * (o.l - 0.24)) / (n - 1) + 0.06,
            0,
            0.022,
            -0.66,
            0.66,
          );
      },
      { gloss: 0.1 },
    );
    const x0 = -o.l / 2 + 0.14;
    m.part(
      'verdigris',
      (t) => {
        soft(t, x0, x0 + 2.05, 0.2, 0.3, -0.58, 0.58, 0.02);
        soft(t, x0, x0 + 0.07, 0.2, 0.86, -0.58, 0.58, 0.03);
        soft(t, x0 + 1.98, x0 + 2.05, 0.2, 0.58, -0.58, 0.58, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part(
      'brass',
      (t) => {
        for (const x of [x0 + 0.3, x0 + 1.75])
          for (const s of [-1, 1]) {
            pipe(t, [v(x, 0.16, s * 0.52 - 0.03), v(x, 0.16, s * 0.52 + 0.03)], 0.105, 14);
            ball(t, x, 0.16, s * 0.56, 0.035, 1, 7, 4);
          }
        for (const s of [-1, 1]) ball(t, x0 + 0.035, 0.92, s * 0.5, 0.06, 1, 8, 5);
      },
      shiny,
    );
    m.at({ at: [x0 + 0.09, 0.3, 0], deg: -90 }, () =>
      bedding(m, 1.06, 1.88, 0, o.quilt, { c2: 'sunflower', kind: 'dots', two: false }),
    );
    m.toy(
      {
        name: 'bed bell',
        kind: 'once',
        secs: 1.4,
        sound: 'bell',
        says: ['All aboard for the night.', 'Next stop: breakfast.', 'Mind the gap.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [x0 + 2.02, 0.78, -0.42], by: 0.4, every: 0.3 }, () =>
          m.part(
            'gold',
            (t) => {
              lathe(
                t,
                [p(0, 0.63), p(0.075, 0.62), p(0.05, 0.7), p(0.03, 0.75), p(0, 0.76)],
                12,
                x0 + 2.02,
                -0.42,
              );
            },
            shiny,
          ),
        ),
    );
    m.solid(x0, x0 + 2.05, -0.6, 0.6, 0.6);
  },
});

/** The solar system, to scale, out of the fruit bowl. Saturn's ring is a biscuit. */
export const orrery = piece({
  id: 'in_r022_orrery',
  name: 'Fruit orrery',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.42, 1.2);
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            bend(
              [0, 0.5, 0],
              [cos(i * 2.094) * 0.15, 0.2, sin(i * 2.094) * 0.15],
              [cos(i * 2.094) * 0.4, 0.01, sin(i * 2.094) * 0.4],
              5,
            ),
            0.035,
            6,
          );
      },
      { gloss: 0.5 },
    );
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(0, 0.45, 0), v(0, 1.0, 0)], 0.028, 7);
        lathe(t, [p(0, 0.72), p(0.09, 0.72), p(0.09, 0.76), p(0, 0.78)], 14);
      },
      shiny,
    );
    m.toy(
      {
        name: 'orrery',
        on: true,
        sound: 'whirr',
        says: [
          'That’s Jupiter. It’s a grapefruit.',
          'Pluto was a raisin. Somebody ate it.',
          'Mercury’s a pea. You are here: cherry.',
          'Saturn’s going off a bit.',
        ],
      },
      () => {
        m.part('marigold', (t) => ball(t, 0, 1.16, 0, 0.19, 1, 14, 8), {
          glow: 0.75,
          gloss: 0.4,
          casts: false,
        });
        m.lamp([0, 1.2, -0.3], 'bulb', 1.1, 4.5);
        const go = (
          r: number,
          y: number,
          rate: number,
          a: number,
          make: (x: number, z: number, Y: number) => void,
        ) =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate }, () => {
            const [x, z] = [cos(a) * r, sin(a) * r];
            m.part('brass', (t) => pipe(t, [v(0, y, 0), v(x, y, z), v(x, y + 0.2, z)], 0.011, 4), shiny);
            make(x, z, y + 0.2);
          });
        go(0.32, 0.92, 0.22, 0.4, (x, z, y) =>
          m.part('lettuce', (t) => ball(t, x, y + 0.03, z, 0.035, 1, 8, 5), shiny),
        );
        go(0.46, 0.89, 0.15, 2.3, (x, z, y) => {
          m.part('poppy', (t) => ball(t, x, y + 0.05, z, 0.062, 1, 9, 6), shiny);
          m.part('leaf', (t) =>
            pipe(t, bend([x, y + 0.1, z], [x + 0.02, y + 0.18, z], [x + 0.07, y + 0.2, z], 3), 0.007, 4),
          );
        });
        go(0.66, 0.85, 0.09, 4.4, (x, z, y) => {
          m.part('salmon', (t) => ball(t, x, y + 0.11, z, 0.135, 0.94, 12, 7), { gloss: 0.6 });
          m.part('butter', (t) => {
            for (const q of [-0.05, 0.02, 0.07])
              hoop(t, x, y + 0.11 + q, z, 0.131 - Math.abs(q) * 0.4, 0.008, 14, 4);
          });
        });
        go(0.88, 0.81, 0.055, 0.9, (x, z, y) => {
          m.part('leaf', (t) => ball(t, x, y + 0.09, z, 0.11, 1, 11, 7), { gloss: 0.6 });
          m.part(
            'toast',
            (t) =>
              lathe(t, [p(0.13, y + 0.085), p(0.2, y + 0.08), p(0.2, y + 0.1), p(0.13, y + 0.1)], 18, x, z),
            { gloss: 0.1 },
          );
        });
        go(1.02, 0.77, 0.035, 3.2, (x, z, y) =>
          m.part('plum', (t) => ball(t, x, y + 0.05, z, 0.055, 1.15, 9, 5), shiny),
        );
      },
    );
  },
});

/** Pull it, and there's the sky: painted on the wall in the sort of paint that waits for dark. */
export const starry = piece({
  id: 'in_r022_sky',
  name: 'Cord for the stars',
  shelf: 'lights',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width', 6, 2, 12, 0.1),
    h: size('Height', 1.5, 0.6, 3, 0.1),
    cord: yes('The cord hangs here', true),
    of: { kind: 'pick', name: 'What the stars make', of: ['teapot', 'whale', 'nothing'], def: 'teapot' },
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h / 2];
    const draw: Record<string, [number, number][]> = {
      teapot: [
        [-0.5, -0.28],
        [0.3, -0.28],
        [0.44, 0.02],
        [0.28, 0.3],
        [-0.42, 0.3],
        [-0.6, 0.02],
        [-0.5, -0.28],
        [-0.6, 0.02],
        [-1.0, 0.24],
        [-0.6, 0.02],
        [-0.42, 0.3],
        [-0.07, 0.44],
        [0.28, 0.3],
        [0.44, 0.02],
        [0.72, 0.02],
        [0.66, 0.24],
        [0.28, 0.3],
      ],
      whale: [
        [-0.8, 0],
        [-0.5, 0.26],
        [0.1, 0.3],
        [0.5, 0.08],
        [0.78, 0.12],
        [0.95, 0.34],
        [0.78, 0.12],
        [1.0, 0],
        [0.78, 0.12],
        [0.5, 0.08],
        [0.2, -0.2],
        [-0.45, -0.26],
        [-0.8, 0],
      ],
      nothing: [],
    };
    const path = draw[o.of]!;
    const pull = () => {
      m.part(
        'sunflower',
        (t) => {
          for (let i = 0; i < Math.round(o.w * 5); i++) {
            const [x, y] = [(((i * 0.618) % 1) - 0.5) * o.w, (((i * 0.381 + 0.11) % 1) - 0.5) * o.h];
            const r = 0.018 + ((i * 7) % 5) * 0.008;
            board(t, star(4, r * 1.7, r * 0.55, x, y), -0.012, 0.01);
          }
        },
        { glow: 1, casts: false, crease: 0 },
      );
      if (!path.length) return;
      m.part(
        'ice',
        (t) => {
          const seen = new Set<string>();
          path.forEach((q, i) => {
            if (i) pipe(t, [v(path[i - 1]![0], path[i - 1]![1], -0.016), v(q[0], q[1], -0.016)], 0.009, 3);
            if (seen.has(q.join())) return;
            seen.add(q.join());
            board(t, star(5, 0.075, 0.032, q[0], q[1]), -0.024, 0.012);
          });
        },
        { glow: 1, casts: false, crease: 0 },
      );
    };
    m.toy(
      {
        name: 'stars',
        dusk: true,
        sound: 'chime',
        says:
          o.of === 'whale'
            ? ['The Great Whale. You can tell by the whale.']
            : ['The Great Teapot, pouring north.', 'Click. There’s the sky.', 'Click. There’s the ceiling.'],
      },
      () => {
        pull();
        m.lamp([0, 0, -0.8], 'neonblue', 0.7, 4.5);
        if (o.cord) {
          m.part('cream2', (t) => pipe(t, [v(w - 0.25, h, -0.12), v(w - 0.25, -h - 0.35, -0.12)], 0.008, 4));
          m.part(
            'gold',
            (t) => board(t, star(5, 0.08, 0.036, w - 0.25, -h - 0.42), -0.135, 0.03, 0.006),
            shiny,
          );
        }
      },
    );
  },
});

/** A desk of charts and cocoa, both spilt. */
export const moonLamp = piece({
  id: 'in_r022_moon',
  name: 'Moon on a hook',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.95, 0.4, 2, 0.05) },
  build(o, m) {
    rope(m, [v(0, 0, 0), v(0, -o.drop + 0.22, 0)], 'cream2', 0.008);
    m.toy(
      {
        name: 'moon',
        dusk: true,
        sound: 'click',
        says: ['Waxing. Definitely waxing. It’s a candle.', 'Half price: it was the last quarter.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.3, every: 7 }, () => {
          m.part(
            'butter',
            (t) => {
              const out: P2[] = [];
              for (let i = 0; i <= 14; i++)
                out.push(p(sin(rad(20 + i * 22.86)) * 0.24 * -1, -o.drop + cos(rad(20 + i * 22.86)) * 0.24));
              for (let i = 14; i >= 0; i--)
                out.push(
                  p(
                    sin(rad(20 + i * 22.86)) * 0.185 * -1 + 0.075,
                    -o.drop + cos(rad(20 + i * 22.86)) * 0.185 + 0.02,
                  ),
                );
              const n = 15;
              for (let i = 0; i + 1 < n; i++)
                prismZ(t, [out[i]!, out[i + 1]!, out[n * 2 - 2 - i]!, out[n * 2 - 1 - i]!], -0.05, 0.05);
            },
            { glow: 0.95, casts: false, gloss: 0.2 },
          );
          m.lamp([0, -o.drop - 0.1, -0.15], 'bulb', 1.2, 5);
        }),
    );
  },
});

/** The stargazer's house: up all night, and it isn't even a job. */
const room: RoomRecipe = {
  v: 1,
  id: 'R022',
  name: 'Stargazer’s house',
  w: 8.4,
  d: 6.4,
  h: 3,
  shape: 'cut',
  floor: 'boards',
  paper: 'plain',
  paint: { floor: 'larch', floor2: 'crust', wood: 'walnut', wall: 'navy', trim: 'verdigris' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.6, h: 2.4, glass: true, c: 'navy' },
    { kind: 'window', wall: 0, along: 2.7, w: 1.25, h: 1.6 },
    { kind: 'window', wall: 0, along: -2.7, w: 1.25, h: 1.6 },
    { kind: 'window', wall: 5, along: -0.9, w: 1.15, h: 1.6, up: 1, top: 'arch', c: 'snow' },
    { kind: 'window', wall: 4, along: 0.05, w: 1, h: 1.7, up: 0.95, top: 'arch', c: 'snow' },
  ],
  pieces: [
    { p: 'in_r022_scope', at: [0.35, 0, 1.75] },
    { p: 'in_r022_dome', at: [0.35, 0, 2] },
    { p: 'in_r022_bed', at: [0.75, 0, 0.35], o: { l: 3.4 } },
    { p: 'in_r022_sky', wall: [3, -0.1, 2.0], o: { w: 4.4, h: 1.5, of: 'nothing', cord: false } },
    { p: 'in_r022_sky', wall: [2, 0, 2.05], o: { w: 2, h: 1.3, of: 'whale', cord: true } },
    { p: 'in_counter', wall: [5, -1], o: { w: 1.9, skin: 'snow', has: 'both' } },
    { p: 'in_fridge', wall: [5, 0.35], o: { skin: 'verdigris' } },
    { p: 'in_r022_orrery', at: [-1.95, 0, 0.75] },
    { p: 'in_desk', at: [-1.35, 0, 2.55], deg: 180, o: { on: 'plans', w: 1.4, seat: 'two' } },
    { p: 'in_bookcase', wall: [4, -0.05], o: { w: 1.1, h: 0.9 } },
    { p: 'in_globe', at: [-0.2, 0, -0.85], o: { r: 0.28 } },
    { nook: 'table', at: [1.75, 0, -1.7] },
    { p: 'in_r022_moon', at: [1.75, 0, -1.7], o: { drop: 1 } },
    { nook: 'bed', wall: [1, 1] },
    { nook: 'fond', at: [-1.35, 0, -1.7], deg: 10 },
  ],
};
export default room;
