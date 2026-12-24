import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, box, facing, lathe, p, pipe, soft, v } from '../../../../inside/shapes';

/** The piano shop is a grand piano; you come in on the keys. */

const shiny = { gloss: 1 };

/** How many semitones above the first each white key is; and which of them has a black one after it. */
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const AFTER = [true, true, false, true, true, true, false];

export const keys = piece({
  id: 'in_c022_keys',
  name: 'Keys to walk on',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('White keys', 16, 7, 24),
    w: size('Width of one', 0.66, 0.3, 1.2, 0.02),
    d: size('Length', 1.8, 0.6, 3, 0.1),
  },
  build(o, m) {
    const { n, w, d } = o;
    const x0 = (n * w) / 2;
    m.part('ink', (t) => box(t, -x0 - 0.02, x0 + 0.02, 0, 0.02, -d / 2, d / 2, ['y-']), { casts: false });
    const key = (x: number, note: number, black: boolean) =>
      m.toy(
        {
          name: 'key',
          kind: 'once',
          secs: 0.5,
          sound: 'piano',
          note: note - 12,
          tread: true,
          says: note === 12 ? ['Middle C. There’s a biscuit crumb in it.'] : [],
        },
        () =>
          m.move({ k: 'open', way: [0, black ? -0.07 : -0.06, 0], time: 0.08 }, () =>
            black
              ? m.part(
                  'ink',
                  (t) =>
                    soft(t, x - w * 0.27, x + w * 0.27, 0.02, 0.26, d / 2 - d * 0.58, d / 2 - 0.02, 0.03),
                  shiny,
                )
              : m.part(
                  'milk',
                  (t) =>
                    soft(
                      t,
                      x - w / 2 + 0.012,
                      x + w / 2 - 0.012,
                      0.01,
                      0.11,
                      -d / 2 + 0.01,
                      d / 2 - 0.02,
                      0.02,
                    ),
                  { gloss: 0.9 },
                ),
          ),
      );
    // (The low notes are on the left as you come in and look round: +x is the left of the picture.)
    for (let i = 0; i < n; i++) key(x0 - (i + 0.5) * w, WHITE[i % 7]! + 12 * Math.floor(i / 7), false);
    for (let i = 0; i + 1 < n; i++)
      if (AFTER[i % 7]) key(x0 - (i + 1) * w, WHITE[i % 7]! + 1 + 12 * Math.floor(i / 7), true);
    m.step(-x0, x0, -d / 2, d / 2, 0.11);
    m.place([x0 * 0.45, 0.11, -d * 0.2], 'play', 'dance', 160);
    m.place([-x0 * 0.5, 0.11, -d * 0.2], 'play', 'dance', 200);
  },
});

/** The iron frame and its strings, long ones to the left; a cat has found the warm end. */
export const harp = piece({
  id: 'in_c022_harp',
  name: 'Strings',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width', 6, 3, 9, 0.1), h: size('Height', 2.4, 1.4, 3.2, 0.1) },
  build(o, m) {
    const { w, h } = o;
    // Its top falls away to the right in one slow curve, as the lid outside does.
    const top = (k: number) => h * (1 - 0.62 * k * k * (3 - 2 * k));
    const x = (k: number) => w / 2 - k * w;
    m.part(
      'gold',
      (t) => {
        const line = Array.from({ length: 13 }, (_, i) => v(x(i / 12), top(i / 12), -0.12));
        pipe(t, line, 0.09, 8);
        pipe(t, [v(w / 2, 0.05, -0.12), v(-w / 2, 0.05, -0.12)], 0.1, 8);
        pipe(t, [v(w / 2, 0.05, -0.12), v(w / 2, h, -0.12)], 0.09, 8);
        pipe(t, [v(-w / 2, 0.05, -0.12), v(-w / 2, top(1), -0.12)], 0.09, 8);
        for (const k of [0.3, 0.62])
          pipe(t, [v(x(k), 0.05, -0.05), v(x(k - 0.08), top(k - 0.08), -0.05)], 0.05, 6);
      },
      shiny,
    );
    m.part('tomato', (t) => soft(t, -w / 2 + 0.1, w / 2 - 0.1, 0.14, 0.24, -0.1, -0.03, 0.02), {
      gloss: 0.1,
    });
    m.toy(
      {
        name: 'strings',
        kind: 'once',
        secs: 2.4,
        sound: 'musicbox',
        says: ['Plinggggg.', 'Every string has a name. The low one is Gordon.'],
      },
      () => {
        for (let i = 0; i < 26; i++) {
          const k = (i + 0.7) / 26.6;
          const r = 0.019 - k * 0.011;
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [0, 0.1, -0.16],
              by: 0.022,
              every: 0.09 + (1 - k) * 0.09,
              phase: k,
            },
            () =>
              m.part(
                i < 9 ? 'copper' : 'brass',
                (t) => pipe(t, [v(x(k), 0.1, -0.16), v(x(k) + 0.02, top(k), -0.16)], r, 4),
                { gloss: 1, crease: 80 },
              ),
          );
        }
      },
    );
    m.at({ at: [x(0.985), top(1) + 0.07, -0.12], deg: 25 }, () =>
      m.toy(
        { name: 'cat', kind: 'once', secs: 2, sound: 'meow', says: ['It tunes them. Nobody asked it to.'] },
        () => catSitting(m, 'black'),
      ),
    );
  },
});

/** A row of felt hammers, never quite still. */
export const hammers = piece({
  id: 'in_c022_hammers',
  name: 'Hammers',
  shelf: 'show',
  zero: 'back',
  params: { w: size('Width', 5.4, 2, 8, 0.1), n: count('How many', 15, 5, 24) },
  build(o, m) {
    const { w, n } = o;
    m.part('walnut', (t) => soft(t, -w / 2, w / 2, 0, 0.16, -0.62, -0.3, 0.03), { gloss: 0.6 });
    m.toy(
      {
        name: 'hammers',
        on: true,
        sound: 'thump',
        says: ['They like to be asked.', 'Felt. They felt. They have felt.'],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const x = w / 2 - ((i + 0.5) * w) / n;
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [x, 0.14, -0.46],
              by: 0.2,
              every: 2.4,
              phase: ((i * 5) % n) / n,
            },
            () => {
              m.part('birch', (t) => soft(t, x - 0.03, x + 0.03, 0.12, 0.74, -0.49, -0.43, 0.012), {
                gloss: 0.4,
              });
              m.part('snow', (t) => ball(t, x, 0.8, -0.42, 0.115, 1.25, 8, 5), { gloss: 0 });
              m.part('one', (t) => soft(t, x - 0.055, x + 0.055, 0.7, 0.79, -0.54, -0.42, 0.02), {
                gloss: 0.1,
              });
            },
          );
        }
      },
    );
  },
});

/** A metronome taller than anybody in here, and slower. */
export const metronome = piece({
  id: 'in_c022_metronome',
  name: 'Metronome',
  shelf: 'show',
  zero: 'middle',
  params: { h: size('Height', 2.1, 1, 3, 0.1), skin: skin('mahogany') },
  build(o, m) {
    const { h } = o;
    const r = h * 0.3;
    m.part(
      o.skin,
      (t) => {
        soft(t, -r * 1.12, r * 1.12, 0, h * 0.06, -r * 1.12, r * 1.12, 0.02);
        const [a, b] = [r, r * 0.42];
        const [y0, y1] = [h * 0.06, h];
        for (const [i, j] of [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ] as const) {
          const [u, w] = [-j, i];
          facing(
            t,
            [
              v(i * a + u * a, y0, j * a + w * a),
              v(i * a - u * a, y0, j * a - w * a),
              v(i * b - u * b, y1, j * b - w * b),
              v(i * b + u * b, y1, j * b + w * b),
            ],
            [i, 0, j],
          );
        }
        soft(t, -b * 1.15, b * 1.15, h - 0.01, h + 0.05, -b * 1.15, b * 1.15, 0.02);
      },
      shiny,
    );
    m.part(
      'butter',
      (t) =>
        facing(
          t,
          [
            v(-r * 0.62, h * 0.16, -r * 0.955),
            v(r * 0.62, h * 0.16, -r * 0.955),
            v(b2(r) * 0.7, h * 0.9, -r * 0.497),
            v(-b2(r) * 0.7, h * 0.9, -r * 0.497),
          ],
          [0, 0.2, -1],
        ),
      { crease: 0 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const k = 0.3 + i * 0.075;
          const z = -r * (0.955 - (k - 0.16) * 0.62) - 0.012;
          box(t, -0.09, 0.09, h * k, h * k + 0.012, z, z + 0.01);
        }
      },
      { crease: 0, casts: false },
    );
    m.toy(
      { name: 'metronome', on: true, sound: 'click', says: ['Tock. And… tock.', 'It’s right twice a bar.'] },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h * 0.12, -r * 1.12], by: 0.34, every: 1.7 }, () => {
          m.part(
            'chrome',
            (t) => soft(t, -0.022, 0.022, h * 0.12, h * 1.02, -r * 1.14, -r * 1.1, 0.008),
            shiny,
          );
          m.part('gold', (t) => soft(t, -0.11, 0.11, h * 0.62, h * 0.74, -r * 1.2, -r * 1.06, 0.03), shiny);
        }),
    );
    m.part(
      'gold',
      (t) => {
        ball(t, 0, h * 0.12, -r * 1.12, 0.06, 1, 8, 5);
      },
      shiny,
    );
  },
});
const b2 = (r: number) => r * 0.42;

/** Notes, let out: they hang about under the ceiling. */
export const notes = piece({
  id: 'in_c022_notes',
  name: 'Notes in the air',
  shelf: 'show',
  zero: 'ceiling',
  params: { skin: skin('two'), w: size('Across', 2.4, 1, 6, 0.1) },
  build(o, m) {
    for (const [i, x, y, z] of [
      [0, -0.5, -0.5, 0],
      [1, 0.05, -0.85, 0.3],
      [2, 0.5, -0.42, -0.2],
    ] as const)
      m.move({ k: 'bob', way: [0, 0.16, 0], every: 3 + i * 0.7, phase: i * 0.3 }, () => {
        m.part('iron', (t) => pipe(t, [v(x * o.w, 0, z), v(x * o.w, y, z)], 0.005, 3), { casts: false });
        m.part(
          ['one', o.skin, 'three'][i]!,
          (t) => {
            const q = x * o.w;
            pipe(t, [v(q, y - 0.42, z), v(q, y, z)], 0.024, 6);
            ball(t, q + 0.075, y - 0.43, z, 0.1, 0.78, 9, 5);
            if (i !== 1) {
              pipe(
                t,
                [v(q, y, z), v(q - 0.12, y - 0.1, z), v(q - 0.14, y - 0.22, z)],
                [0.035, 0.03, 0.012],
                6,
              );
            } else {
              pipe(t, [v(q, y, z), v(q - 0.34, y - 0.06, z)], 0.036, 6);
              pipe(t, [v(q - 0.34, y - 0.06, z), v(q - 0.34, y - 0.48, z)], 0.024, 6);
              ball(t, q - 0.265, y - 0.49, z, 0.1, 0.78, 9, 5);
            }
          },
          shiny,
        );
      });
  },
});

/** A cushioned stool that winds up and down, for a player with long legs. */
export const bigStool = piece({
  id: 'in_c022_stool',
  name: 'Piano stool',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two') },
  build(o, m) {
    m.toy(
      {
        name: 'stool',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: ['Round and round, and up.', 'Someone left it on “giraffe”.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.8 }, () => {
          m.part(
            o.skin,
            (t) => lathe(t, [p(0, 0.36), p(0.4, 0.36), p(0.46, 0.42), p(0.44, 0.52), p(0, 0.5)], 18),
            { gloss: 0.2 },
          );
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const [a, b] = [
                  [0.2, 0.2],
                  [-0.2, 0.2],
                  [-0.2, -0.2],
                  [0.2, -0.2],
                ][i]!;
                pipe(t, [v(a! * 0.7, 0.36, b! * 0.7), v(a! * 1.5, 0.02, b! * 1.5)], [0.05, 0.035], 7);
              }
            },
            shiny,
          );
        }),
    );
    m.place([0, 0.5, 0], 'rest', 'sit');
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C022',
  name: 'Piano shop',
  w: 11,
  d: 7.4,
  h: 3.5,
  floor: 'boards',
  paper: 'plain',
  paint: {
    floor: 'mahogany',
    floor2: 'mahogany',
    wall: 'butter',
    wall2: 'honey',
    trim: 'gold',
    one: 'tomato',
    two: 'lagoon',
    three: 'plum',
    wood: 'mahogany',
  },
  says: [
    'Shoes off for Chopin, please.',
    'Try the low end. Everybody runs up the high end.',
    'This one belonged to a composer. He never paid.',
    'No, the shop isn’t for sale. It’s holding the roof up.',
    'If you hear a wrong note, that was the cat.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.5, top: 'arch', c: 'gold', glass: true },
    { kind: 'window', wall: 'back', along: 4.35, w: 1.4, h: 2, up: 0.8, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.2, w: 1.5, h: 1.9, up: 0.85, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c022_keys', at: [0, 0, -2.78], o: { n: 16, w: 0.68, d: 1.8 } },
    { p: 'in_c022_harp', wall: ['back', -1.45, 0.75], o: { w: 6.4, h: 2.35 } },
    { p: 'in_c022_hammers', wall: ['back', -1.45], o: { w: 6, n: 16 } },
    { p: 'in_rug', at: [0.7, 0, 0.2], o: { w: 6.6, d: 3, kind: 'border', a: 'one', b: 'gold' } },
    { p: 'in_c022_metronome', at: [-3.1, 0, 2.6], deg: 18 },
    { p: 'in_c022_notes', at: [0.6, 0, -0.2] },
    // For sale.
    { p: 'in_piano', at: [2.75, 0, 0.55], deg: 28, o: { skin: 'tomato', s: 1.15 } },
    { p: 'in_piano', at: [-0.35, 0, 0.75], deg: -12, o: { skin: 'sunflower', s: 0.6 } },
    { p: 'in_piano', wall: ['right', 0.35], o: { kind: 'upright', skin: 'verdigris' } },
    { p: 'in_c022_stool', at: [4.45, 0, -1.2] },
    { p: 'in_till', at: [-2.75, 0, 0.55], deg: -20, o: { w: 1.4, skin: 'plum', front: 'star' } },
    { p: 'in_plant', at: [-4.8, 0, 3], o: { h: 1.1, kind: 0 } },
    { p: 'in_floor_lamp', at: [4.75, 0, 2.6], o: { kind: 'arc', skin: 'one' } },
    { p: 'in_pendant', at: [-1.4, 0, 0.3], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
    { p: 'in_pendant', at: [2.6, 0, -0.4], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
  ],
};
export default room;
