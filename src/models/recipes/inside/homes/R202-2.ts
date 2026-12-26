import { good } from '../../../kit/shelves/insideGoods';
import { pot as plantPot } from '../../../kit/shelves/insideHome';
import { piece, size } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, cloth, flat, matt, satin, shiny } from './_tower';

const BOW = ['tomato', 'marigold', 'sunflower', 'leaf', 'pool', 'plum'] as const;
const W = 1.26;
/** Where the slide begins and ends (its middle), and the bend it goes out by. */
const TOP: V3 = [3.35, 1.9, 2.15];
const FOOT: V3 = [0.35, 0.05, 2.05];

/** The way it goes: in high at the left wall, down, along the floor and out under the front one. */
const way = (): V3[] => {
  const down = bend([4.55, 2.45, 2.15], [3.9, 2.35, 2.15], TOP, 3);
  const slide = Array.from({ length: 9 }, (_, i): V3 => {
    const k = (i + 1) / 9;
    return [
      TOP[0] + (FOOT[0] - TOP[0]) * k,
      FOOT[1] + (TOP[1] - FOOT[1]) * (1 - k) * (1 - k * 0.32),
      TOP[2] + (FOOT[2] - TOP[2]) * k,
    ];
  });
  const on = bend(FOOT, [-1.75, 0.02, 1.9], [-1.9, 0.02, -3.02], 14)
    .slice(1)
    .map(([x, , z]): V3 => [x, 0.02, z]);
  return [...down, ...slide, ...on];
};

/** The rainbow: it comes in, it goes out, and in between it is a slide. */
export const ribbon = piece({
  id: 'in_r202_2_ribbon',
  name: 'Rainbow, used as a slide',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const line = way();
    const n = line.length;
    const edge = (i: number, k: number): V3 => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(n - 1, i + 1)]!];
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      const q = line[i]!;
      return [q[0] + (-dz / l) * k, q[1], q[2] + (dx / l) * k];
    };
    BOW.forEach((c, s) => {
      const [a, b] = [-W / 2 + (s * W) / 6, -W / 2 + ((s + 1) * W) / 6];
      m.part(
        c,
        (t) =>
          cloth(
            t,
            line.map((_, i) => [edge(i, a), edge(i, b)]),
          ),
        { gloss: 0.9 },
      );
    });
    // Its rims, for as long as it is a slide.
    for (const [c, k] of [
      ['tomato', -W / 2],
      ['plum', W / 2],
    ] as const)
      m.part(
        c,
        (t) =>
          pipe(
            t,
            line.slice(0, 15).map((_, i) => {
              const q = edge(i, k);
              return v(q[0], q[1] + 0.06, q[2]);
            }),
            0.055,
            7,
          ),
        shiny,
      );
    m.part(
      'trim',
      (t) => {
        for (const x of [2.5, 1.7]) {
          const y = FOOT[1] + (TOP[1] - FOOT[1]) * ((x - FOOT[0]) / 3) - 0.16;
          for (const s of [-1, 1]) pipe(t, [v(x, y, 2.1 + s * 0.5), v(x, 0, 2.1 + s * 0.56)], 0.035, 6);
        }
      },
      satin,
    );
    m.at({ at: [(TOP[0] + FOOT[0]) / 2, 0, 2.1], deg: 90 }, () => m.step(-0.5, 0.5, -1.5, 1.5, 0.05, 1.9));
    for (let i = 0; i < 6; i++) {
      const x = FOOT[0] + 0.5 + i * 0.5;
      const y = ((x - FOOT[0]) / 3) * 1.9;
      if (y < 1.35) m.solid(x - 0.25, x + 0.25, 1.5, 2.72, Math.max(0.08, y - 0.24));
    }
    // The cloud it comes in by: somewhere to queue.
    m.part(
      'snow',
      (t) => {
        soft(t, 3.1, 4.48, 1.62, 1.84, 1.35, 2.95, 0.1);
        for (const [x, z, r] of [
          [3.2, 1.35, 0.24],
          [3.65, 1.28, 0.3],
          [4.15, 1.36, 0.27],
          [3.15, 2.85, 0.2],
          [4.25, 2.7, 0.2],
          [3.08, 1.75, 0.18],
        ] as const)
          ball(t, x, 1.7, z, r, 0.72, 10, 6);
      },
      matt,
    );
    m.step(3.05, 4.48, 1.3, 2.95, 1.84);
    m.part(
      'trim',
      (t) => {
        for (const [x, z] of [
          [3.3, 1.5],
          [4.3, 1.5],
          [4.3, 2.8],
          [3.3, 2.8],
        ] as const)
          pipe(t, [v(x, 0, z), v(x, 1.65, z)], 0.045, 7);
      },
      satin,
    );
    for (const [x, z] of [
      [3.3, 1.5],
      [4.3, 1.5],
    ] as const)
      m.solidRound(x, z, 0.05, 1.6);
    // A ladder up to it.
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [v(3.75 + s * 0.24, 0, 0.5), v(3.75 + s * 0.24, 1.86, 1.2), v(3.75 + s * 0.24, 2.3, 1.28)],
            0.032,
            6,
          );
        for (let i = 1; i < 7; i++)
          pipe(
            t,
            [v(3.51, (i / 7) * 1.86, 0.5 + 0.7 * (i / 7)), v(3.99, (i / 7) * 1.86, 0.5 + 0.7 * (i / 7))],
            0.026,
            6,
          );
      },
      { gloss: 0.4 },
    );
    m.step(3.45, 4.05, 0.42, 1.32, 0.1, 1.86);
    m.toy(
      {
        name: 'rainbow',
        kind: 'once',
        secs: 2.6,
        sound: 'whee',
        says: ['Red’s the fast lane.', 'Next stop: the front door.', 'You come out a bit purple.'],
      },
      () =>
        m.move({ k: 'open', way: [-2.6, -1.62, -0.06], time: 0.9 }, () =>
          m.at({ at: [3.2, 1.86, 2.12], deg: 78, scale: 3.4 }, () => good(m, 'ducks', 0)),
        ),
    );
  },
});

/** One pot of gold. They keep a fern in it. */
export const gold = piece({
  id: 'in_r202_2_pot',
  name: 'Pot of gold',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'slate',
        (t) => {
          lathe(
            t,
            [
              p(0, 0.08),
              p(0.22, 0.08),
              p(0.42, 0.3),
              p(0.4, 0.55),
              p(0.3, 0.64),
              p(0.36, 0.7),
              p(0.33, 0.73),
              p(0.26, 0.66),
              p(0, 0.6),
            ],
            18,
          );
          around(
            3,
            (c, s) => pipe(t, [v(c * 0.24, 0.16, s * 0.24), v(c * 0.3, 0, s * 0.3)], [0.05, 0.035], 6),
            0.5,
          );
        },
        shiny,
      );
      m.toy(
        {
          name: 'pot of gold',
          kind: 'once',
          secs: 1.8,
          sound: 'till',
          says: ['Gold’s very good for drainage.', 'It’s the fern that’s worth something.'],
        },
        () => {
          m.part(
            'gold',
            (t) =>
              around(11, (c, s, i) => {
                const k = 0.13 + 0.12 * (i % 2);
                drum(t, c * k, s * k, 0.63 + 0.03 * (i % 3), 0.67 + 0.03 * (i % 3), 0.075, 9, 0.01);
              }),
            shiny,
          );
          around(5, (c, s, i) =>
            m.move({ k: 'bob', way: [c * 0.2, 0.5 + 0.1 * i, s * 0.2], every: 0.9, phase: i / 5 }, () =>
              m.part('gold', (t) => drum(t, c * 0.14, s * 0.14, 0.62, 0.65, 0.06, 9, 0.008), shiny),
            ),
          );
          m.part(
            'gold',
            (t) => {
              for (const [x, z] of [
                [0.5, -0.2],
                [0.58, 0.12],
                [-0.48, -0.32],
              ] as const)
                drum(t, x, z, 0, 0.03, 0.075, 9, 0.008);
            },
            shiny,
          );
        },
      );
      m.at({ at: [0, 0.62, 0.02] }, () => plantPot(m, 2, 0.72));
    });
  },
});

/** A cloud with a switch: it is a lamp, and it does the watering. */
export const cloud = piece({
  id: 'in_r202_2_cloud',
  name: 'Cloud that waters',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    drop: size('How far down', 1.1, 0.4, 2.2, 0.1),
    rain: size('How far it rains', 1.1, 0.2, 2.4, 0.1),
  },
  build(o, m) {
    const y = -o.drop;
    m.part('trim', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * 0.2, 0, 0), v(s * 0.2, y + 0.1, 0)], 0.008, 4);
    });
    m.toy(
      { name: 'cloud', sound: 'click', dusk: true, says: ['Light showers.', 'It’s a lamp with a job.'] },
      () => {
        m.part(
          'milk',
          (t) => {
            for (const [x, dy, z, r] of [
              [0, 0.04, 0, 0.27],
              [-0.29, -0.03, 0.02, 0.2],
              [0.3, -0.02, 0, 0.21],
              [0.13, 0.02, -0.17, 0.18],
              [-0.14, 0, -0.16, 0.17],
              [-0.47, -0.07, 0, 0.11],
              [0.5, -0.06, 0.01, 0.12],
            ] as const)
              ball(t, x, y + dy, z, r, 0.8, 11, 6);
          },
          { glow: 0.55, casts: false, gloss: 0 },
        );
        for (let i = 0; i < 9; i++) {
          const [x, z] = [((i * 0.37) % 1) * 0.76 - 0.38, ((i * 0.61) % 1) * 0.3 - 0.2];
          m.move({ k: 'ride', way: [0, -o.rain, 0], every: 0.8, phase: i / 9 }, () =>
            m.part('pool', (t) => pipe(t, [v(x, y - 0.14, z), v(x, y - 0.24, z)], [0.006, 0.022], 5), {
              gloss: 1,
              casts: false,
            }),
          );
        }
        m.lamp([0, y - 0.16, -0.12], 'bulb', 1, 4.6);
      },
    );
  },
});

/** Seven chairs, in order. If somebody sits in the wrong one there is a talk about it. */
const seven = ['red', 'marigold', 'sunflower', 'leaf', 'pool', 'periwinkle', 'plum'] as const;
const [TX, TZ] = [2.35, -1.2];

/** A sun that is a clock: lunch is when it is over the fridge. */
export const sun = piece({
  id: 'in_r202_2_sun',
  name: 'Sun on the wall',
  shelf: 'lights',
  zero: 'wall',
  params: { r: size('How big', 0.42, 0.2, 0.8, 0.02) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'sun',
        sound: 'chime',
        dusk: true,
        says: ['There’s no rainbow without me, you know.', 'It sets when you tap it. You feel awful.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.05 }, () =>
          m.part(
            'marigold',
            (t) =>
              around(12, (c, s, i) =>
                pipe(
                  t,
                  [
                    v(c * r * 1.1, s * r * 1.1, -0.06),
                    v(c * r * (i % 2 ? 1.5 : 1.7), s * r * (i % 2 ? 1.5 : 1.7), -0.06),
                  ],
                  [r * 0.13, r * 0.03],
                  6,
                ),
              ),
            { glow: 0.6, casts: false },
          ),
        );
        m.part(
          'sunflower',
          (t) => pipe(t, [v(0, 0, 0), v(0, 0, -0.08), v(0, 0, -0.13)], [r, r, r * 0.8], 20),
          { glow: 0.7, casts: false },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * r * 0.32, r * 0.14, -0.135, r * 0.07, 1.3, 7, 4);
            pipe(
              t,
              bend([-r * 0.34, -r * 0.14, -0.14], [0, -r * 0.5, -0.15], [r * 0.34, -r * 0.14, -0.14], 6),
              r * 0.035,
              5,
            );
          },
          flat,
        );
        m.part(
          'coral',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * r * 0.55, -r * 0.1, -0.125, r * 0.12, 0.7, 7, 4);
          },
          flat,
        );
        m.lamp([0, 0, -0.5], 'bulb', 0.9, 4.4);
      },
    );
  },
});

/** An umbrella stand that has given up: every colour but the one you want. */
export const boots = piece({
  id: 'in_r202_2_wellies',
  name: 'Rainbow wellies',
  shelf: 'storage',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('trim', (t) => soft(t, -0.62, 0.62, 0, 0.05, -0.16, 0.16, 0.02));
    m.toy(
      {
        name: 'wellies',
        kind: 'once',
        secs: 1.4,
        sound: 'squeak',
        says: ['Seven pairs. Six lefts.', 'Squelch.'],
      },
      () =>
        BOW.forEach((c, i) =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.45, phase: i / 6 }, () =>
            m.part(
              c,
              (t) => {
                const x = -0.5 + i * 0.2;
                pipe(t, [v(x, 0.08, 0.05), v(x, 0.36, 0.06)], [0.06, 0.068], 8);
                soft(t, x - 0.06, x + 0.06, 0.05, 0.16, -0.16, 0.1, 0.045);
                hoop(t, x, 0.36, 0.06, 0.062, 0.012, 9, 4);
              },
              shiny,
            ),
          ),
        ),
    );
  },
});

/** A ribbon over the roof, and through the sitting room: it was here first. */
const room: RoomRecipe = {
  v: 1,
  id: 'R202-2',
  name: 'Ribbon over the roof',
  w: 9.2,
  d: 6.2,
  h: 3.5,
  floor: 'boards',
  paper: 'plain',
  paint: { wall: 'powder', floor: 'linen', floor2: 'birch', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.5, w: 1.1, h: 2.2, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3, w: 1.7, h: 1.2 },
    { kind: 'window', wall: 'back', along: -1.6, w: 1.5, h: 1.5, up: 1.4, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 0.6, w: 1.5, h: 1.5, up: 1.4, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.4, w: 1.4, h: 1.2, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r202_2_ribbon', at: [0, 0, 0] },
    { p: 'in_r202_2_pot', at: [-0.68, 0, -1.7] },
    { p: 'in_r202_2_cloud', at: [-0.68, 0, -1.6], o: { drop: 1.35, rain: 0.8 } },
    { p: 'in_r202_2_sun', wall: ['back', 2.7, 2.45] },
    { p: 'in_pendant', at: [TX, 0, TZ], o: { kind: 'paper', drop: 1.35, skin: 'bulb', power: 1.1 } },
    {
      p: 'in_table',
      at: [TX, 0, TZ],
      o: { w: 1.5, d: 1.5, round: true, places: 7, laid: 'cake', skin: 'snow' },
    },
    ...seven.map((c, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      return {
        p: 'in_chair',
        at: [TX + cos(a) * 1.08, 0, TZ + sin(a) * 1.08] as [number, number, number],
        deg: Math.round(90 - (a * 180) / Math.PI),
        o: { skin: c, seat: `${c}`, back: 'round' },
      };
    }),
    { p: 'in_counter', wall: ['left', -0.95], o: { w: 1.7, skin: 'three', has: 'both' } },
    {
      p: 'in_bed',
      wall: ['back', 3.55],
      o: { w: 1.5, l: 1.9, quilt: 'coral', pattern: 'stripes', head: 'round', skin: 'snow' },
    },
    { p: 'in_side_table', at: [-2.45, 0, 2.7], o: { on: 'lamp' } },
    { nook: 'bed', wall: ['right', 0.3] },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [0.35, 0, 0.35], deg: 20 },
    { nook: 'pet', at: [1.75, 0, 0.75], deg: 40 },
    { p: 'in_r202_2_wellies', at: [-0.56, 0, -2.78] },
    { p: 'in_doormat', at: [0.5, 0, -2.7] },
  ],
};
export default room;
