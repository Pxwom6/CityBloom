import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, facing, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';

/** Under the slanting glass top: the roof slides down across the sky, so they thought they would too. */

const shiny = { gloss: 1 };
const H = 1.7;

/** The loft, its stairs made of drawers, and the slide that is the other way down. It fits the back left corner. */
export const loft = piece({
  id: 'in_r213_2_loft',
  name: 'Loft with a slide',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two'), wood: skin('larch', 'Wood'), stairs: skin('three', 'Stairs') },
  build(o, m) {
    // (From the corner itself, x to the right of the picture is minus, z to the street is minus.)
    const [X, Z] = [-2.1, -2.4];
    m.part(
      o.wood,
      (t) => {
        soft(t, X, 0, H - 0.12, H, Z, 0, 0.03);
        for (const [x, z] of [
          [X + 0.1, Z + 0.1],
          [X + 0.1, -0.12],
        ] as const)
          soft(t, x - 0.07, x + 0.07, 0, H - 0.1, z - 0.07, z + 0.07, 0.02);
      },
      { gloss: 0.4 },
    );
    m.step(X, 0, Z, 0, H);
    m.solidRound(X + 0.1, Z + 0.1, 0.09, H - 0.12);
    // Rails, but for the two ways down.
    m.part(
      'trim',
      (t) => {
        pipe(t, [v(X + 0.05, H + 0.62, Z + 0.05), v(-0.95, H + 0.62, Z + 0.05)], 0.03, 7);
        pipe(t, [v(X + 0.05, H + 0.62, Z + 0.05), v(X + 0.05, H + 0.62, -1.12)], 0.03, 7);
        for (const x of [X + 0.05, X + 0.42, X + 0.79, -0.95])
          pipe(t, [v(x, H, Z + 0.05), v(x, H + 0.62, Z + 0.05)], 0.02, 5);
        for (const z of [Z + 0.45, Z + 0.86, -1.12])
          pipe(t, [v(X + 0.05, H, z), v(X + 0.05, H + 0.62, z)], 0.02, 5);
      },
      { gloss: 0.7 },
    );
    // The stairs: seven drawers, one of them left open with a sock in it.
    const n = 7;
    const run = 0.3;
    for (let i = 0; i < n; i++) {
      const z1 = Z - (n - 1 - i) * run;
      const top = ((i + 1) * H) / n - 0.01;
      m.part(i % 2 ? o.stairs : `${o.stairs}+`, (t) => soft(t, -0.85, -0.02, 0, top, z1 - run, z1, 0.02), {
        gloss: 0.4,
      });
      if (i > 0)
        m.part(
          'trim',
          (t) => {
            for (let k = 0; k < Math.min(3, i); k++)
              ball(t, -0.87, top - 0.14 - k * 0.3, z1 - run / 2, 0.026, 1, 6, 4);
          },
          shiny,
        );
      if (i > 0) m.solid(-0.85, 0, z1 - run, z1, (i * H) / n);
    }
    m.part(`${o.stairs}-`, (t) => soft(t, -1.08, -0.85, 0.72, 0.9, Z - 0.88, Z - 0.63, 0.015), {
      gloss: 0.4,
    });
    m.part(
      'neongreen',
      (t) =>
        pipe(
          t,
          [
            v(-1.0, 0.86, Z - 0.75),
            v(-1.02, 0.95, Z - 0.75),
            v(-1.12, 0.9, Z - 0.74),
            v(-1.14, 0.7, Z - 0.73),
          ],
          0.045,
          6,
        ),
      { gloss: 0 },
    );
    m.step(-0.85, 0, Z - n * run, Z, 0, H);
    // The slide, under the windows.
    const L = 3.1;
    const way = (k: number): [number, number] => [X - k * L, H * (1 - k) * (1 - k * 0.25) + 0.14 * k + 0.02];
    const [z0, z1] = [-1.0, -0.16];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 9; i++) {
          const [a, b] = [way(i / 9), way((i + 1) / 9)];
          facing(
            t,
            [v(a[0], a[1], z0), v(b[0], b[1], z0), v(b[0], b[1], z1), v(a[0], a[1], z1)],
            [-0.4, 1, 0],
          );
          facing(
            t,
            [
              v(a[0], a[1] - 0.08, z0),
              v(b[0], b[1] - 0.08, z0),
              v(b[0], b[1] - 0.08, z1),
              v(a[0], a[1] - 0.08, z1),
            ],
            [0, -1, 0],
          );
        }
        for (const z of [z0, z1])
          pipe(
            t,
            Array.from({ length: 10 }, (_, i) => {
              const [x, y] = way(i / 9);
              return v(x, y + 0.08, z);
            }),
            0.055,
            7,
          );
      },
      { gloss: 1 },
    );
    m.part(
      'trim',
      (t) => {
        for (const k of [0.36, 0.68]) {
          const [x, y] = way(k);
          pipe(t, [v(x, y - 0.04, z0 + 0.1), v(x, 0, z0 + 0.02)], 0.035, 6);
          pipe(t, [v(x, y - 0.04, z1 - 0.1), v(x, 0, z1 - 0.02)], 0.035, 6);
        }
      },
      { gloss: 0.7 },
    );
    // (A box for each stretch of it that can't be ducked under, and the slope itself to walk up.)
    m.at({ at: [X - L / 2, 0, (z0 + z1) / 2], deg: 90 }, () => m.step(-0.42, 0.42, -L / 2, L / 2, 0.14, H));
    for (let i = 0; i < 6; i++) {
      const [a, b] = [way(i / 6), way((i + 1) / 6)];
      if (b[1] < 1.3) m.solid(b[0], a[0], z0, z1, Math.max(0.1, b[1] - 0.24));
    }
    // Whoever is first in the queue.
    m.toy(
      {
        name: 'slide',
        kind: 'once',
        secs: 2.6,
        sound: 'whee',
        says: [
          'He doesn’t say wheee. He only thinks it.',
          'Getting up takes two seconds. Going to bed takes ages.',
        ],
      },
      () => {
        const [a, b] = [way(0.08), way(0.95)];
        m.move({ k: 'open', way: [b[0] - a[0], b[1] - a[1], 0], time: 0.9 }, () =>
          m.at({ at: [a[0], a[1], (z0 + z1) / 2], deg: 70, scale: 1.2 }, () => catSitting(m, 'ginger')),
        );
      },
    );
    m.place([X + 0.35, H, Z + 0.4], 'watch', 'stand', 40);
  },
});

/** What the slide ends in. */
export const cushions = piece({
  id: 'in_r213_2_cushions',
  name: 'A pile of cushions',
  shelf: 'seats',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 6, 2, 9), s: size('How big', 0.36, 0.2, 0.6, 0.02) },
  build(o, m) {
    m.toy({ name: 'cushions', kind: 'once', secs: 1, sound: 'boing', tread: true, says: ['Flump.'] }, () => {
      for (let i = 0; i < o.n; i++) {
        const a = i * 2.4;
        const k = i === 0 ? 0 : 0.42;
        const up = i >= 5 ? 0.17 : 0;
        const [x, z] = [cos(a) * k * (up ? 0.4 : 1), sin(a) * k * (up ? 0.4 : 1)];
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5, phase: i / 7 }, () =>
          m.at({ at: [x, up, z], deg: i * 40, tip: (i % 3) * 5 - 5 }, () =>
            m.part(
              (['one', 'three', 'two', 'icing', 'neonyellow', 'one', 'two', 'three', 'icing'] as const)[i]!,
              (t) => {
                soft(t, -o.s, o.s, 0.02, 0.2, -o.s, o.s, 0.09);
              },
              { gloss: 0.1 },
            ),
          ),
        );
      }
    });
  },
});

/** The frame of the great window, going down across the back wall with a string of lights along it. */
export const slope = piece({
  id: 'in_r213_2_slope',
  name: 'The slanting frame',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 9, 3, 12, 0.1), fall: size('How far it falls', 1.5, 0.3, 3, 0.1) },
  build(o, m) {
    const { w, fall } = o;
    const at = (k: number, z = -0.09): V3 => v(w / 2 - k * w, fall * (1 - k), z);
    m.part('trim', (t) => pipe(t, [at(0), at(1)], 0.085, 8), { gloss: 0.7 });
    m.toy({ name: 'lights', sound: 'click', dusk: true, says: ['Downhill all the way.'] }, () => {
      const line: V3[] = [];
      for (let i = 0; i <= 40; i++) {
        const f = (i % 5) / 5;
        const p = at(i / 40, -0.18);
        line.push(v(p[0], p[1] - 0.62 * f * (1 - f) - 0.04, p[2]));
      }
      m.part('moss', (t) => pipe(t, line, 0.007, 3), { casts: false });
      m.part(
        'bulb',
        (t) => {
          line.forEach((p, i) => {
            if (i % 2) ball(t, p[0], p[1] - 0.04, p[2], 0.034, 1.3, 6, 4);
          });
        },
        { glow: 1, casts: false },
      );
      m.lamp([w * 0.22, fall * 0.6, -0.5], 'bulb', 0.5, 3.4);
      m.lamp([-w * 0.25, fall * 0.15, -0.5], 'bulb', 0.5, 3.4);
    });
  },
});

/** A marble that has been going downhill along the wall for as long as anybody has lived here. */
export const run = piece({
  id: 'in_r213_2_marble',
  name: 'Marble run',
  shelf: 'fun',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 4, 0.1), h: size('Height', 1.1, 0.5, 2, 0.1) },
  build(o, m) {
    const { w, h } = o;
    const rows = 4;
    m.toy(
      {
        name: 'marble run',
        on: true,
        sound: 'click',
        says: ['Third bend’s the tricky one.', 'It started in the flat upstairs.'],
      },
      () => {
        for (let i = 0; i < rows; i++) {
          const s = i % 2 ? -1 : 1;
          const y = h - (i / rows) * h;
          const [a, b] = [v((s * w) / 2, y, -0.14), v((-s * w) / 2, y - (h / rows) * 0.62, -0.14)];
          m.part(
            ['one', 'three', 'two', 'one'][i]!,
            (t) => {
              for (const z of [-0.2, -0.08]) pipe(t, [v(a[0], a[1], z), v(b[0], b[1], z)], 0.022, 6);
              drum(t, b[0] * 1.02, -0.14, b[1] - 0.12, b[1] - 0.02, 0.09, 10, 0.02);
            },
            { gloss: 0.8 },
          );
          for (let k = 0; k < 2; k++)
            m.move(
              { k: 'ride', way: [b[0] - a[0], b[1] - a[1], 0], every: 2.4, phase: (i * 0.31 + k * 0.5) % 1 },
              () =>
                m.part(
                  k ? 'neonyellow' : 'neonpink',
                  (t) => ball(t, a[0], a[1] + 0.07, -0.14, 0.06, 1, 8, 5),
                  shiny,
                ),
            );
        }
      },
    );
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * w * 0.32 - 0.03, s * w * 0.32 + 0.03, 0, h, -0.06, 0, 0.01);
      },
      { gloss: 0.4 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'R213-2',
  name: 'Slanting glass top',
  w: 9.4,
  d: 6.2,
  h: 3.8,
  floor: 'boards',
  paper: 'plain',
  paint: { floor: 'birch', floor2: 'larch' },
  openings: [
    { kind: 'door', wall: 'front', along: -0.2, w: 1.1, h: 2.2, c: 'marigold' },
    // Each lower than the last, as the roof is.
    { kind: 'window', wall: 'back', along: -3.45, w: 1.75, h: 1.15, up: 2.05, bars: 'none' },
    { kind: 'window', wall: 'back', along: -1.35, w: 1.95, h: 1.95, up: 0.95, bars: 'none' },
    { kind: 'window', wall: 'back', along: 0.9, w: 1.95, h: 1.75, up: 0.75, bars: 'none' },
    { kind: 'window', wall: 'back', along: 3.15, w: 1.95, h: 1.35, up: 0.75, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r213_2_loft', at: [4.7, 0, 3.1] },
    { p: 'in_r213_2_slope', wall: ['back', 0, 2.2], o: { w: 9, fall: 1.42 } },
    { p: 'in_r213_2_cushions', at: [-1.15, 0, 2.45] },
    // Up in the loft: the bed. Under it: breakfast.
    {
      p: 'in_bed',
      at: [3.75, 1.7, 3.05],
      o: { w: 1.35, l: 1.75, head: 'cushion', pattern: 'stripes', quilt: 'one' },
    },
    { p: 'in_counter', at: [3.65, 0, 3.02], o: { w: 1.9, has: 'both', skin: 'three' } },
    { p: 'in_pendant', at: [3.5, 1.58, 1.6], o: { kind: 'ball', drop: 0.25, skin: 'bulb' } },
    { p: 'in_fridge', at: [4.65, 0, 1.45], deg: 90, o: { who: 'penguin', skin: 'one' } },
    // Down here.
    {
      p: 'in_rug',
      at: [0.35, 0, 0.3],
      o: { w: 2.7, d: 1.8, kind: 'rings', round: true, a: 'two', b: 'trim' },
    },
    { p: 'in_sofa', at: [0.9, 0, 1.6], deg: 8, o: { w: 1.9 } },
    { p: 'in_side_table', at: [2.2, 0, 1.25], o: { on: 'tea' } },
    { nook: 'pet', at: [-0.2, 0, 0.35], deg: 30 },
    { nook: 'table', at: [1.75, 0, -2] },
    { nook: 'bed', wall: ['right', 1.9] },
    { nook: 'bed', wall: ['right', 0] },
    // By the lowest window, whatever there is to see: tonight, the neighbours' cat.
    { p: 'in_telescope', at: [-2.6, 0, 2.1], deg: 160, o: { s: 1.15, skin: 'two' } },
    {
      p: 'in_rug',
      at: [-2.7, 0, -1.75],
      deg: 12,
      o: { w: 2.1, d: 2.1, kind: 'star', round: true, a: 'one', b: 'three' },
    },
    { nook: 'fond', at: [-2.7, 0, -1.6], deg: 0 },
    { nook: 'fond', at: [-1.75, 0, 0.35], deg: 20, when: ['!many'] },
    { p: 'in_r213_2_marble', wall: ['left', -1.9, 1.75], o: { w: 1.9 } },
    { p: 'in_pendant', at: [-1.3, 0, 0.2], o: { kind: 'star', drop: 1.1, skin: 'three' } },
    { p: 'in_pegs', wall: ['right', -1.35, 1.2], o: { n: 2 } },
    { p: 'in_doormat', at: [-0.2, 0, -2.75] },
  ],
};
export default room;
