import { cog } from '../../../kit/shelves/insideWork';
import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, lathe, p, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';
import { around, disc, flat, lit, matt, satin, shiny } from './_tower';

/** The clock from behind: its hands go round the wrong way in here, and everybody is used to it. */
export const face = piece({
  id: 'in_r203_4_face',
  name: 'Clock’s face from behind',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.55, 0.6, 2, 0.05) },
  build(o, m) {
    const r = o.r;
    const ring = (q: number, z: number): V3[] =>
      Array.from({ length: 33 }, (_, i) => v(cos((i / 32) * 6.28319) * q, sin((i / 32) * 6.28319) * q, z));
    m.part('verdigris', (t) => pipe(t, ring(r + 0.04, -0.06), 0.1, 7), satin);
    m.part('gold', (t) => pipe(t, ring(r - 0.1, -0.07), 0.028, 5), shiny);
    m.part(
      'navy',
      (t) =>
        around(12, (c, s, i) =>
          pipe(
            t,
            [
              v(c * (r - 0.14), s * (r - 0.14), -0.05),
              v(c * (r - (i % 3 ? 0.27 : 0.42)), s * (r - (i % 3 ? 0.27 : 0.42)), -0.05),
            ],
            i % 3 ? 0.028 : 0.05,
            5,
          ),
        ),
      satin,
    );
    // The hands, seen from behind, tell the city's time to the city.
    m.move(
      { k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'hour' },
      () =>
        m.part(
          'navy',
          (t) => {
            pipe(t, [v(0, -0.2, -0.1), v(0, r * 0.3, -0.1), v(0, r * 0.52, -0.1)], [0.035, 0.055, 0.012], 7);
            hoop2(t, 0, r * 0.36, -0.1, 0.1, 0.03);
          },
          satin,
        ),
      false,
    );
    m.move(
      { k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'minute' },
      () =>
        m.part(
          'navy',
          (t) => {
            pipe(t, [v(0, -0.3, -0.15), v(0, r * 0.5, -0.15), v(0, r * 0.8, -0.15)], [0.03, 0.045, 0.01], 7);
            hoop2(t, 0, r * 0.62, -0.15, 0.075, 0.024);
          },
          satin,
        ),
      false,
    );
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, 0, -0.22)], 0.09, 12);
      },
      shiny,
    );
    // What turns them.
    m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, -0.19], rate: 0.02 }, () =>
      m.at({ at: [0, 0, -0.19] }, () => cog(m, 'brass', 0.24, 10, 0.05)),
    );
  },
});
/** A ring standing up, facing −z. */
const hoop2 = (t: number[], x: number, y: number, z: number, R: number, r: number) =>
  pipe(
    t,
    Array.from({ length: 13 }, (_, i) =>
      v(x + cos((i / 12) * 6.28319) * R, y + sin((i / 12) * 6.28319) * R, z),
    ),
    r,
    5,
  );

/** Cogs on the wall, each turning the next. */
export const cogs = piece({
  id: 'in_r203_4_cogs',
  name: 'Clockwork on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.5, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'clockwork',
        on: true,
        sound: 'whirr',
        says: ['Oil it on Mondays, dust it on Fridays.', 'The small one does all the work.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          const all: [number, number, number, number, string, number][] = [
            [0, 0, 0.42, 16, 'brass', 0.05],
            [0.55, 0.32, 0.22, 8, 'coral', -0.1],
            [-0.5, 0.42, 0.23, 8, 'verdigris', -0.1],
            [-0.18, -0.6, 0.22, 8, 'steel', -0.1],
          ];
          for (const [x, y, r, n, c, rate] of all) {
            m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, -0.08], rate }, () =>
              m.at({ at: [x, y, -0.08] }, () => cog(m, c, r, n, 0.07)),
            );
            m.part('gunmetal', (t) => pipe(t, [v(x, y, 0), v(x, y, -0.15)], r * 0.16, 8), satin);
          }
        }),
    );
  },
});

/** The pendulum, straight through the sitting room. The cat rides on it: it is warm, and it goes places. */
export const pendulum = piece({
  id: 'in_r203_4_pendulum',
  name: 'Pendulum with a passenger',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { l: size('How long', 3.3, 1.5, 4.5, 0.1), cat: skin('ginger', 'Cat') },
  build(o, m) {
    const L = o.l;
    m.part(
      'verdigris',
      (t) => {
        soft(t, -0.26, 0.26, -0.16, 0.02, -0.12, 0.12, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'pendulum',
        on: true,
        sound: 'clunk',
        says: [
          'The whole town stops. Nobody minds.',
          'Duck. (Every two seconds.)',
          'It has the right of way.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.08, 0], by: 0.34, every: 4 }, () => {
          m.part(
            'brass',
            (t) => {
              pipe(t, [v(0, -0.08, 0), v(0, -L + 0.3, 0)], 0.035, 8);
              for (const s of [-1, 1]) pipe(t, [v(s * 0.1, -0.4, 0), v(s * 0.1, -L + 0.5, 0)], 0.014, 5);
              for (const y of [-0.4, -L * 0.5, -L + 0.5]) pipe(t, [v(-0.12, y, 0), v(0.12, y, 0)], 0.022, 5);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) =>
              pipe(
                t,
                [v(0, -L, 0.07), v(0, -L, 0.045), v(0, -L, -0.045), v(0, -L, -0.07)],
                [0.34, 0.4, 0.4, 0.34],
                26,
              ),
            shiny,
          );
          m.part(
            'coral',
            (t) => {
              pipe(t, [v(0, -L, -0.07), v(0, -L, -0.085)], 0.24, 20);
            },
            satin,
          );
          m.part(
            'gold',
            (t) =>
              around(8, (c, s) =>
                pipe(
                  t,
                  [v(c * 0.06, -L + s * 0.06, -0.09), v(c * 0.2, -L + s * 0.2, -0.09)],
                  [0.03, 0.008],
                  5,
                ),
              ),
            shiny,
          );
          // A cushion on top of it, tied on, and on the cushion…
          m.part('two', (t) => soft(t, -0.24, 0.24, -L + 0.36, -L + 0.46, -0.16, 0.16, 0.045), matt);
          m.at({ at: [0.02, -L + 0.45, -0.03], deg: -18, scale: 1.1 }, () => catSitting(m, o.cat));
        }),
    );
  },
});

/** Its way, marked on the floor, so that nobody stands a lamp there twice. */
export const track = piece({
  id: 'in_r203_4_track',
  name: 'Mind the pendulum',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('How long', 3.2, 1, 6, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'sunflower',
      (t) => {
        disc(t, 0, 0.01, 0, w, 26, 0.3);
      },
      flat,
    );
    m.part('floor', (t) => disc(t, 0, 0.014, 0, w - 0.12, 26, 0.25), flat);
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 9; i++)
          disc(t, -w * 0.72 + (i * w * 1.44) / 8, 0.018, 0, i % 4 === 0 ? 0.075 : 0.04, 9);
      },
      flat,
    );
  },
});

/** Earmuffs for noon, by size; the smallest are for the mouse. */
export const muffs = piece({
  id: 'in_r203_4_muffs',
  name: 'Earmuffs for noon',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 4, 2, 6), s: size('How big', 1.35, 0.8, 1.8, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      const w = o.n * 0.36;
      m.part('wood', (t) => soft(t, -w / 2, w / 2, -0.05, 0.06, -0.05, 0, 0.015), { gloss: 0.4 });
      m.toy(
        {
          name: 'noon',
          kind: 'once',
          secs: 2.4,
          sound: 'gong',
          says: ['BONG. (It’s a rehearsal.)', 'Everybody ready? No? Bong.', 'What? No, I said BONG.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, 0], by: 0.09, every: 0.24 }, () => {
            for (let i = 0; i < o.n; i++) {
              const x = w / 2 - 0.18 - i * 0.36;
              const k = i === o.n - 1 ? 0.42 : 1 - i * 0.12;
              m.part('brass', (t) => ball(t, x, 0.0, -0.08, 0.03, 1, 7, 4), shiny);
              m.part(
                'chrome',
                (t) =>
                  pipe(
                    t,
                    bend(
                      [x - 0.12 * k, -0.24 * k, -0.09],
                      [x, 0.17 * k, -0.09],
                      [x + 0.12 * k, -0.24 * k, -0.09],
                      7,
                    ),
                    0.016,
                    5,
                  ),
                shiny,
              );
              m.part(
                ['tomato', 'lagoon', 'sunflower', 'plum', 'leaf', 'coral'][i]!,
                (t) => {
                  for (const s of [-1, 1]) ball(t, x + s * 0.125 * k, -0.27 * k, -0.09, 0.085 * k, 1.1, 9, 6);
                },
                matt,
              );
            }
          }),
      );
    }),
});

/** A cog off something, with a glass top. The something still goes. */
export const table = piece({
  id: 'in_r203_4_table',
  name: 'Cog for a table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('coral') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.3, 0.12, 10, 0.02);
        drum(t, 0, 0, 0, 0.05, 0.3, 16, 0.02);
      },
      satin,
    );
    m.at({ at: [0, 0.33, 0], lean: 90 }, () => cog(m, o.skin, 0.5, 14, 0.1));
    m.at({ at: [0.16, 0.39, 0.05] }, () => {
      m.part(
        'snow',
        (t) => lathe(t, [p(0, 0), p(0.05, 0), p(0.065, 0.1), p(0.055, 0.1), p(0, 0.08)], 10),
        shiny,
      );
      m.part('coffee', (t) => disc(t, 0, 0.09, 0, 0.05, 8), shiny);
    });
    m.part(
      'snow',
      (t) => {
        soft(t, -0.3, -0.05, 0.385, 0.41, -0.18, 0.16, 0.006);
      },
      matt,
    );
  },
});

/** The bell, and a rope for it with a knot that has been tied by an expert. */
export const lampBell = piece({
  id: 'in_r203_4_lamp',
  name: 'Clock-weight lamps',
  shelf: 'lights',
  zero: 'ceiling',
  params: { drop: size('How far down', 1.5, 0.5, 3, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'weights',
        sound: 'click',
        dusk: true,
        says: [
          'One goes up as the other comes down. That’s why it’s never quite dark.',
          'Wound every Sunday, by somebody tall.',
        ],
      },
      () => {
        for (const s of [-1, 1]) {
          const y = -o.drop - (s > 0 ? 0.35 : 0);
          const x = s * 0.22;
          m.move({ k: 'bob', way: [0, s * -0.3, 0], every: 24 }, () => {
            m.part(
              'brass',
              (t) => {
                for (let i = 0; i < 9; i++)
                  pipe(t, [v(x, (y * i) / 9, 0), v(x, (y * (i + 0.7)) / 9, 0)], 0.012, 4);
                drum(t, x, 0, y - 0.08, y, 0.1, 12, 0.02);
                drum(t, x, 0, y - 0.52, y - 0.44, 0.1, 12, 0.02);
              },
              shiny,
            );
            m.part('bulb', (t) => drum(t, x, 0, y - 0.44, y - 0.08, 0.085, 12, 0.02), lit);
          });
        }
        m.lamp([0, -o.drop - 0.4, -0.12], 'bulb', 1.25, 5.2);
      },
    );
  },
});

/** The clock crown: they live behind six o'clock, and are never late, only backwards. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-4',
  name: 'Clock crown',
  w: 9.4,
  d: 6.4,
  h: 4,
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'butter',
    wall2: 'verdigris',
    floor: 'larch',
    floor2: 'pinewood',
    trim: 'cream',
    wood: 'walnut',
    metal: 'brass',
  },
  openings: [
    { kind: 'door', wall: 'front', along: -1.9, w: 1.1, h: 2.3, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.8, h: 1.3 },
    {
      kind: 'window',
      wall: 'back',
      along: 0.15,
      w: 3,
      h: 3,
      up: 0.72,
      top: 'round',
      bars: 'none',
      c: 'verdigris',
    },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.2, h: 1.4, up: 1.4, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r203_4_face', wall: ['back', 0.15, 2.22], o: { r: 1.55 } },
    { p: 'in_r203_4_cogs', wall: ['back', -2.85, 2.35], o: { s: 1.15 } },
    { p: 'in_r203_4_cogs', wall: ['left', 1.6, 2.7], o: { s: 0.8 } },
    { p: 'in_r203_4_pendulum', at: [0.15, 0, 0.2], o: { l: 3.25 } },
    { p: 'in_r203_4_track', at: [0.15, 0, 0.2], o: { w: 3.4 } },
    { p: 'in_sofa', wall: ['back', -3.1], o: { w: 2, skin: 'coral', pillow: 'three' } },
    { p: 'in_r203_4_table', at: [2.95, 0, 1.25] },
    { p: 'in_r203_4_lamp', at: [3.9, 0, 2.6], o: { drop: 1.5 } },
    { p: 'in_r203_4_lamp', at: [-3.1, 0, 0.9], o: { drop: 1.9 } },
    { p: 'in_r203_4_muffs', wall: ['back', 3.35, 2.1], o: { n: 4 } },
    {
      p: 'in_bed',
      wall: ['back', 3.45],
      o: { w: 1.6, l: 1.9, quilt: 'navy', pattern: 'dots', head: 'round', skin: 'larch' },
    },
    { p: 'in_bell', at: [-2.2, 0, 2.6], o: { r: 0.42, drop: 0.5, rope: 1.4, skin: 'gold' } },
    { p: 'in_counter', wall: ['left', -0.75], o: { w: 1.8, skin: 'two', has: 'both' } },
    { p: 'in_clock', wall: ['left', -2.2, 1.7], o: { kind: 'cuckoo', r: 0.3, skin: 'tomato' } },
    { nook: 'table', at: [2.3, 0, -1.75] },
    { p: 'in_pendant', at: [2.3, 0, -1.75], o: { kind: 'ball', drop: 1.9, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.55] },
    { nook: 'bed', wall: ['right', 2.05] },
    { nook: 'fond', at: [0.35, 0, -1.9], deg: 10 },
    { p: 'in_doormat', at: [-1.9, 0, -2.8] },
  ],
};
export default room;
