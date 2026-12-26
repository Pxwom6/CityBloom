import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { beast, disc, flat, lit, matt, satin, shiny, star5 } from './_tower';

/** A page of the front, folded: a tall gable painted on the wall, with what its room is for at the top. */
export const gable = piece({
  id: 'in_r212_2_gable',
  name: 'Gable for a room',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.9, 1, 5, 0.1),
    h: size('Eaves', 2.3, 1, 3, 0.1),
    top: size('Ridge', 3.5, 1.5, 5, 0.1),
    skin: skin('periwinkle'),
    of: pick('For', ['sleeping', 'eating', 'dancing'], 'sleeping'),
    hole: size('Window', 1.2, 0, 2, 0.1),
    tall: size('Its height', 1.2, 0, 2, 0.1),
    up: size('Its foot', 1, 0, 2, 0.05),
  },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        // (Round its window, if it has one.)
        const [q, y0, y1] = [o.hole / 2 + 0.02, o.up - 0.02, o.up + o.tall + 0.02];
        const at = (x: number) => o.h + (o.top - o.h) * (1 - Math.abs(x) / w);
        if (!o.hole) return board(t, [p(-w, 0), p(w, 0), p(w, o.h), p(0, o.top), p(-w, o.h)], -0.03, 0.03);
        for (const s of [-1, 1])
          board(t, [p(s * w, 0), p(s * w, o.h), p(s * q, at(q)), p(s * q, 0)], -0.03, 0.03);
        board(t, [p(-q, 0), p(q, 0), p(q, y0), p(-q, y0)], -0.03, 0.03);
        board(t, [p(-q, y1), p(q, y1), p(q, at(q)), p(0, o.top), p(-q, at(q))], -0.03, 0.03);
      },
      { ...matt, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [p(s * (w + 0.06), o.h - 0.03), p(s * (w + 0.06), o.h + 0.12), p(0, o.top + 0.16), p(0, o.top)],
            -0.1,
            0.1,
          );
      },
      satin,
    );
    const y = o.h + (o.top - o.h) * 0.28;
    if (o.of === 'sleeping')
      m.part(
        'sunflower',
        (t) => {
          const q: P2[] = [];
          for (let i = 0; i <= 10; i++) q.push(p(cos(0.9 + i * 0.45) * 0.24, y + sin(0.9 + i * 0.45) * 0.24));
          for (let i = 8; i >= 0; i--)
            q.push(p(cos(1.35 + i * 0.45) * 0.18 + 0.09, y + sin(1.35 + i * 0.45) * 0.18));
          board(t, q, -0.06, 0.035);
        },
        shiny,
      );
    if (o.of === 'eating') {
      m.part(
        'snow',
        (t) => {
          board(
            t,
            [p(0.2, y + 0.18), p(-0.18, y + 0.18), p(-0.13, y - 0.16), p(0.15, y - 0.16)],
            -0.06,
            0.035,
          );
          pipe(
            t,
            bend([-0.17, y + 0.11, -0.045], [-0.36, y + 0.06, -0.045], [-0.14, y - 0.08, -0.045], 5),
            0.025,
            5,
          );
        },
        shiny,
      );
    }
    if (o.of === 'dancing')
      m.part(
        'snow',
        (t) => {
          ball(t, 0.14, y - 0.14, -0.05, 0.085, 0.8, 9, 5);
          ball(t, -0.16, y - 0.09, -0.05, 0.085, 0.8, 9, 5);
          pipe(
            t,
            [
              v(0.07, y - 0.12, -0.05),
              v(0.07, y + 0.2, -0.05),
              v(-0.23, y + 0.26, -0.05),
              v(-0.23, y - 0.08, -0.05),
            ],
            0.028,
            5,
          );
        },
        shiny,
      );
  },
});

/** Between two rooms: a leaf of wall, high at the back and low at the front, like a page half turned. */
export const page = piece({
  id: 'in_r212_2_page',
  name: 'Folded partition',
  shelf: 'walls',
  zero: 'back',
  solid: 'own',
  params: {
    d: size('How far out', 2.9, 1, 5, 0.1),
    h: size('Height at the back', 2.3, 1, 3, 0.1),
    a: skin('periwinkle', 'One side'),
    b: skin('salmon', 'Other side'),
  },
  build(o, m) {
    m.solid(-0.07, 0.07, -o.d, 0, 1.6);
    const line: P2[] = [p(0, 0), p(-o.d, 0), p(-o.d, 0.62), p(-o.d * 0.45, o.h * 0.62), p(0, o.h)];
    const side = (s: number, c: string) =>
      m.part(
        c,
        (t) =>
          facing(
            t,
            line.map(([z, y]) => v(s * 0.06, y, z)),
            [s, 0, 0],
          ),
        { ...matt, crease: 0 },
      );
    side(1, o.a);
    side(-1, o.b);
    m.part(
      'snow',
      (t) => {
        pipe(
          t,
          line.slice(1).map(([z, y]) => v(0, y, z)),
          0.075,
          7,
        );
        pipe(t, [v(0, 0, -o.d), v(0, 0.62, -o.d)], 0.075, 7);
      },
      satin,
    );
  },
});

/** The lamp that follows you. There is one in each room, and it is always the one you are in that is lit. */
export const follow = piece({
  id: 'in_r212_2_follow',
  name: 'Lamp that follows you',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Rug across', 2.2, 1, 4, 0.1),
    d: size('Rug deep', 1.6, 1, 4, 0.1),
    rug: skin('periwinkle', 'Rug'),
    note: count('Its note', 0, 0, 12),
    drop: size('Lamp’s height', 2.35, 1.5, 3.5, 0.05),
  },
  build(o, m) {
    // The lamp: a small round fellow on a line, with a face, who looks where you are.
    const y = o.drop;
    m.part('ink', (t) => pipe(t, [v(0, m.high, 0), v(0, y + 0.18, 0)], 0.01, 4));
    m.part(
      'sunflower',
      (t) => {
        lathe(
          t,
          [p(0.05, 0.2), p(0.06, 0.14), p(0.26, -0.06), p(0.27, -0.09)].map(([a, b]) => p(a, b + y)),
          16,
        );
      },
      shiny,
    );
    m.part('bulb', (t) => ball(t, 0, y - 0.1, 0, 0.12, 0.95, 12, 7), { glow: 0.55, casts: false });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.075, y + 0.04, -0.17, 0.02, 1, 7, 4);
        pipe(
          t,
          bend([0.05, y - 0.015, -0.225], [0, y - 0.05, -0.245], [-0.05, y - 0.015, -0.225], 4),
          0.008,
          4,
        );
      },
      shiny,
    );
    m.part(o.rug, (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.016, -o.d / 2, o.d / 2, 0.006), matt);
    // Its light: on for as long as you are about, and then it is in the next room, waiting.
    m.toy(
      {
        name: 'lamp that follows you',
        kind: 'once',
        secs: 7,
        sound: 'chime',
        tread: true,
        note: o.note,
        says: [
          'It was in the other room a minute ago.',
          'It just likes company.',
          'Go on, run. It’s quicker.',
        ],
      },
      () => {
        m.part(
          `${o.rug}+`,
          (t) => {
            soft(t, -o.w / 2 + 0.09, o.w / 2 - 0.09, 0.012, 0.02, -o.d / 2 + 0.09, o.d / 2 - 0.09, 0.004);
          },
          matt,
        );
        m.move({ k: 'flicker', at: [0, 0.02, 0], by: 0, rate: 0.2 }, () =>
          m.part(
            'neonyellow',
            (t) => {
              disc(t, 0, 0.026, 0, Math.min(o.w, o.d) * 0.4, 22);
            },
            { glow: 0.6, casts: false },
          ),
        );
        m.lamp([0, y - 0.35, 0], 'bulb', 1.7, 4.4);
      },
    );
  },
});

/** The dancing page: nobody watches it, and it knows. */
export const dancer = piece({
  id: 'in_r212_2_dancers',
  name: 'Rabbits dancing',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { a: skin('icing', 'One'), b: skin('mist', 'The other') },
  build(o, m) {
    m.solidRound(0, 0, 0.45, 1);
    m.part('gold', (t) => disc(t, 0, 0.01, 0, 0.66, 20), flat);
    m.part('snow', (t) => disc(t, 0, 0.014, 0, 0.56, 20), flat);
    m.toy(
      {
        name: 'rabbits',
        sound: 'musicbox',
        says: [
          'Slow, slow, quick, quick, hop.',
          'He leads. She lets him think so.',
          'They came with the flat.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () => {
          for (const s of [-1, 1])
            m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.8, phase: 0 }, () =>
              m.at({ at: [0, 0, s * 0.24], deg: s > 0 ? 0 : 180, scale: 1.25 }, () => {
                beast(m, {
                  c: s > 0 ? o.a : o.b,
                  belly: 'snow',
                  ears: 'long',
                  inner: s > 0 ? 'snow' : 'icing',
                  nose: 'coral',
                  tail: 'puff',
                  arms: 'out',
                });
                if (s > 0)
                  m.part(
                    'tomato',
                    (t) => {
                      lathe(
                        t,
                        [p(0.13, 0.28), p(0.2, 0.2), p(0.33, 0.06), p(0.31, 0.055), p(0.12, 0.24)],
                        14,
                      );
                    },
                    satin,
                  );
                else
                  m.part(
                    'ink',
                    (t) => {
                      for (const q of [-1, 1])
                        board(t, [p(0, 0.375), p(q * 0.075, 0.41), p(q * 0.075, 0.34)], -0.2, 0.03);
                    },
                    satin,
                  );
              }),
            );
        }),
    );
  },
});

/** Stars in a box over the bed, like the ones under the ridge outside. */
export const sky = piece({
  id: 'in_r212_2_stars',
  name: 'Stars on strings',
  shelf: 'lights',
  zero: 'ceiling',
  params: { n: count('Stars', 7, 3, 12), w: size('Across', 1.9, 0.6, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'stars',
        sound: 'chime',
        dusk: true,
        says: ['Seven. Six if you’re asleep.', 'The one on the left is a biscuit.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = -o.w / 2 + (i * o.w) / (o.n - 1);
          const y = -0.55 - (0.32 * ((i * 5) % 4)) / 3;
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 3 + (i % 3) * 0.6, phase: i / 5 }, () => {
            m.part('ink', (t) => pipe(t, [v(x, 0, 0), v(x, y + 0.1, 0)], 0.004, 3), { casts: false });
            m.at({ at: [x, y, 0] }, () =>
              m.part('sunflower', (t) => board(t, star5(0.12), -0.02, 0.04), { glow: 0.8, casts: false }),
            );
          });
        }
        m.lamp([0, -0.9, -0.2], 'sunflower', 0.9, 3.6);
      },
    );
  },
});

/** Where the lamp goes when nobody is looking: its footprints, small and yellow, from room to room. */
export const steps = piece({
  id: 'in_r212_2_steps',
  name: 'Lamp’s footprints',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('How far', 6.9, 1, 12, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const n = Math.round(o.w / 0.3);
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i <= n; i++) {
          const x = o.w / 2 - (i * o.w) / n;
          const z = 0.22 * sin(i * 0.55) + (i % 2 ? 0.08 : -0.08);
          disc(t, x, 0.012, z, 0.07, 9, 0.62);
          for (let k = -1; k < 2; k++) disc(t, x - 0.09, 0.012, z + k * 0.035, 0.017, 6);
        }
      },
      flat,
    );
  },
});

/** A strip of small dance lights under the eaves. */
export const glow = piece({
  id: 'in_r212_2_pots',
  name: 'Party lights',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'party lights',
        sound: 'disco',
        dusk: true,
        says: ['Dancing room. Mind the rabbits.', 'It’s always Saturday in the third gable.'],
      },
      () => {
        const cs = ['neonpink', 'neonyellow', 'neonblue', 'neongreen'];
        for (let i = 0; i < 9; i++) {
          const x = -o.w / 2 + (i * o.w) / 8;
          m.move({ k: 'flicker', at: [x, 0, -0.08], by: 0.18, rate: 0.9 + (i % 3) * 0.2 }, () =>
            m.part(cs[i % 4]!, (t) => ball(t, x, -0.09 * sin((i / 8) * 3.14159), -0.08, 0.06, 1, 8, 5), lit),
          );
        }
        m.lamp([0, -0.1, -0.4], 'neonpink', 1, 3.8);
      },
    );
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          Array.from({ length: 9 }, (_, i) =>
            v(-o.w / 2 + (i * o.w) / 8, 0.05 - 0.09 * sin((i / 8) * 3.14159), -0.05),
          ),
          0.008,
          3,
        ),
      { casts: false },
    );
  },
});

/** Three gables, three rooms, one lamp. */
const room: RoomRecipe = {
  v: 1,
  id: 'R212-2',
  name: 'Folded front with three gables',
  w: 9.8,
  d: 6.4,
  h: 3.6,
  floor: 'parquet',
  paper: 'plain',
  paint: {
    wall: 'cream',
    floor: 'cream',
    floor2: 'linen',
    trim: 'snow',
    wood: 'oak',
    one: 'periwinkle',
    two: 'salmon',
    three: 'verdigris',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.1, h: 2.3, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.1, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'back', along: -3.25, w: 1.2, h: 1.2, up: 1.0, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 0, w: 1.2, h: 1.0, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.3, w: 1.3, h: 1.2, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    {
      p: 'in_r212_2_gable',
      wall: ['back', -3.25, 0],
      o: { w: 3, h: 2.35, top: 3.4, skin: 'periwinkle', of: 'sleeping' },
    },
    {
      p: 'in_r212_2_gable',
      wall: ['back', 0, 0],
      o: { w: 3, h: 2.35, top: 3.4, skin: 'butter', of: 'eating', tall: 1, up: 1.3 },
    },
    {
      p: 'in_r212_2_gable',
      wall: ['back', 3.25, 0],
      o: { w: 3, h: 2.35, top: 3.4, skin: 'flamingo', of: 'dancing', hole: 0 },
    },
    { p: 'in_r212_2_page', wall: ['back', -1.62], o: { d: 3, a: 'periwinkle', b: 'butter' } },
    { p: 'in_r212_2_page', wall: ['back', 1.62], o: { d: 3, a: 'butter', b: 'flamingo' } },
    // Asleep.
    {
      p: 'in_bed',
      wall: ['back', -3.3],
      o: { w: 1.7, l: 1.9, quilt: 'navy', pattern: 'dots', head: 'round', skin: 'oak' },
    },
    { p: 'in_r212_2_stars', at: [3.3, 0, 1.9], o: { n: 7, w: 2.1 } },
    { p: 'in_r212_2_follow', at: [3.27, 0, 1.45], o: { w: 2.98, d: 3.2, rug: 'periwinkle', note: 0 } },
    // At table.
    { p: 'in_counter', wall: ['back', 0], o: { w: 2, skin: 'three', has: 'both' } },
    { p: 'in_r212_2_follow', at: [0, 0, 1.45], o: { w: 2.98, d: 3.2, rug: 'sunflower', note: 4 } },
    { nook: 'table', at: [0, 0, 0.95] },
    { p: 'in_sofa', wall: ['left', -1.15], o: { w: 1.9, skin: 'two', pillow: 'three' } },
    { p: 'in_rug', at: [3.0, 0, -1.65], o: { w: 1.9, d: 1.5, kind: 'heart', a: 'two', b: 'cream' } },
    { p: 'in_floor_lamp', at: [4.35, 0, -2.6], o: { skin: 'three', kind: 'shade' } },
    // At a dance.
    { p: 'in_jukebox', wall: ['back', 4.2], o: { skin: 'tomato' } },
    { p: 'in_r212_2_pots', wall: ['back', 3.25, 2.3], o: { w: 2.4 } },
    { p: 'in_r212_2_dancers', at: [-2.85, 0, 1.55] },
    { p: 'in_r212_2_follow', at: [-3.27, 0, 1.45], o: { w: 2.98, d: 3.2, rug: 'flamingo', note: 7 } },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [-1.0, 0, -1.3], deg: 10 },
    { nook: 'pet', at: [0.9, 0, -0.7], deg: 20 },
    { p: 'in_r212_2_steps', at: [0, 0, -0.75], o: { w: 6.9 } },
    { p: 'in_doormat', at: [0, 0, -2.8] },
  ],
};
export default room;
