import { teddy } from '../../../kit/shelves/insideCivic';
import { fire } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, cos, drum, lathe, p, pipe, sin, star, v } from '../../../../inside/shapes';
import { TAU, bx, chip, egg, flat, half, lit, mat, plate, rod, shiny } from './_town';

/** The incinerator: inside the giant claw machine. It is meant to be after rubbish. It wants the teddy. */

/** The pit, the claw over it, and what is down there. */
export const pit = piece({
  id: 'in_incinerator_pit',
  name: 'The claw and its pit',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 4.6, 3, 6, 0.1),
    d: size('Depth', 2.4, 1.8, 3.6, 0.1),
    h: size('Height', 3.3, 2.6, 4.5, 0.1),
    skin: skin('one'),
  },
  build(o, m) {
    const [w, d, h] = [o.w, o.d, o.h];
    // A padded rim, striped like the front of the machine.
    for (const [k, c] of [o.skin, 'snow'].entries())
      m.part(
        c,
        (t) => {
          const n = Math.round(w / 0.4);
          for (let i = k; i < n; i += 2)
            for (const s of [-1, 1])
              bx(t, -w / 2 + ((i + 0.5) * w) / n, 0, s * (d / 2), w / n, 0.62, 0.2, 0.04);
          const q = Math.round(d / 0.4);
          for (let i = k; i < q; i += 2)
            for (const s of [-1, 1])
              bx(t, s * (w / 2), 0, -d / 2 + ((i + 0.5) * d) / q, 0.2, 0.62, d / q, 0.04);
        },
        half,
      );
    m.part(
      'sunflower',
      (t) => {
        const c = [
          v(-w / 2, 0.66, -d / 2),
          v(w / 2, 0.66, -d / 2),
          v(w / 2, 0.66, d / 2),
          v(-w / 2, 0.66, d / 2),
          v(-w / 2, 0.66, -d / 2),
        ];
        for (let i = 0; i < 4; i++) rod(t, c[i]!, c[i + 1]!, 0.075, 8);
        for (let i = 0; i < 4; i++) ball(t, c[i]![0], 0.68, c[i]![2], 0.13, 1, 11, 7);
      },
      shiny,
    );
    // The posts and the rails overhead.
    m.part(
      'steel',
      (t) => {
        for (const x of [-1, 1]) {
          for (const z of [-1, 1])
            rod(t, v((x * w) / 2, 0.6, (z * d) / 2), v((x * w) / 2, h, (z * d) / 2), 0.06, 8);
          rod(t, v((x * w) / 2, h, -d / 2), v((x * w) / 2, h, d / 2), 0.06, 8);
        }
        for (const z of [-0.2, 0.2]) rod(t, v(-w / 2, h, z), v(w / 2, h, z), 0.05, 8);
      },
      shiny,
    );
    m.part(
      'bulb',
      (t) => {
        for (let i = 0; i < 9; i++)
          for (const s of [-1, 1])
            ball(t, -w / 2 + ((i + 0.5) * w) / 9, h + 0.02, (s * d) / 2, 0.055, 1, 7, 4);
      },
      { glow: 0.8, casts: false },
    );
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) rod(t, v(-w / 2, h, (s * d) / 2), v(w / 2, h, (s * d) / 2), 0.045, 7);
      },
      shiny,
    );
    // What there is down there: soft things nobody wanted. (A few are only pretending to be rubbish.)
    m.part('soot', (t) => mat(t, -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1, 0.06), flat);
    const heap = (x: number, z: number): number =>
      0.2 + 0.22 * (1 - Math.abs(x) / w) + speck(Math.round(x * 9), Math.round(z * 9)) * 0.1;
    const cs = ['pool', 'marigold', 'coral', 'leaf', 'plum', 'cream2'];
    for (const [k, c] of cs.entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < 46; i += cs.length) {
            const [x, z] = [(speck(i, 1) - 0.5) * (w - 0.7), (speck(i, 2) - 0.5) * (d - 0.7)];
            const y = heap(x, z);
            const r = 0.17 + speck(i, 3) * 0.08;
            if (i % 3) egg(t, x, y, z, r, r * 0.85, r, 8, 5);
            else bx(t, x, y - r * 0.6, z, r * 1.7, r * 1.4, r * 1.5, 0.05);
          }
        },
        { gloss: 0.3 },
      );
    for (const [i, x, z, of, k] of [
      [0, -1.5, -0.55, 'ducks', 3],
      [1, 1.45, -0.6, 'cars', 2.4],
      [2, 0.75, 0.55, 'teapots', 2.2],
      [3, -1.35, 0.55, 'robots', 2.2],
      [4, 0.95, -0.15, 'balls', 2.4],
    ] as const)
      if (Math.abs(x) < w / 2 - 0.4)
        m.at({ at: [x, heap(x, z) + 0.06, z], deg: 40 * i - 60, tip: 14 - i * 6, scale: k }, () =>
          good(m, of, i),
        );
    // The claw. Three fingers, no grip. It goes down, it comes up, it has him; it hasn't.
    const top = h - 0.35;
    const drop = top - 1.28;
    const claw = (open: number): void => {
      m.part(
        'steel',
        (t) => {
          rod(t, v(0, top, 0), v(0, top + 0.2, 0), 0.03, 6);
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * TAU + 0.52;
            const [c, s] = [cos(a), sin(a)];
            pipe(
              t,
              [
                v(c * 0.1, top - 0.12, s * 0.1),
                v(c * (0.3 + open), top - 0.3, s * (0.3 + open)),
                v(c * (0.3 + open), top - 0.52, s * (0.3 + open)),
                v(c * (0.14 + open), top - 0.72, s * (0.14 + open)),
              ],
              [0.045, 0.045, 0.04, 0.022],
              6,
            );
          }
        },
        shiny,
      );
      m.part(
        'poppy',
        (t) => {
          lathe(
            t,
            [
              p(0, top - 0.18),
              p(0.17, top - 0.16),
              p(0.2, top - 0.04),
              p(0.12, top + 0.05),
              p(0, top + 0.07),
            ],
            16,
          );
        },
        shiny,
      );
    };
    m.part('blue', (t) => bx(t, 0, h - 0.06, 0, 0.5, 0.2, 0.62, 0.05), shiny);
    m.toy(
      {
        name: 'claw',
        kind: 'once',
        secs: 6,
        sound: 'claw',
        says: [
          'Got him! Got him. Got… no.',
          'So close. It’s always so close.',
          'Nineteen years I’ve been after that bear.',
          'He’s smiling. He knows.',
        ],
      },
      () => {
        // The long cable goes in and out of the trolley with it.
        m.move({ k: 'bob', way: [0, -drop, 0], every: 3 }, () => {
          m.part('gunmetal', (t) => rod(t, v(0, top + 0.1, 0), v(0, top + drop + 0.1, 0), 0.016, 5), half);
          claw(0);
        });
        m.move({ k: 'bob', way: [0, 0.62, 0], every: 6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.1, 0], by: 0.12, every: 1.5 }, () =>
            m.at({ at: [0, 0.46, 0], scale: 1.5 }, () => teddy(m)),
          ),
        );
      },
    );
    m.solid(-w / 2 - 0.12, w / 2 + 0.12, -d / 2 - 0.12, d / 2 + 0.12, 0.7);
  },
});

/** Where the driver sits: a stick, a big button, and a coin slot nobody has ever got anything back from. */
export const stick = piece({
  id: 'in_incinerator_stick',
  name: 'The joystick',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.7, 1.2, 2.6, 0.1), skin: skin('two') },
  build(o, m) {
    const w = o.w;
    m.part('blue', (t) => bx(t, 0, 0, 0, w, 0.7, 0.5, 0.05), shiny);
    m.part(
      o.skin,
      (t) => {
        board(
          t,
          [p(-w / 2 - 0.05, 0.68), p(w / 2 + 0.05, 0.68), p(w / 2 + 0.05, 0.78), p(-w / 2 - 0.05, 0.78)],
          -0.34,
          0.66,
          0.03,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'joystick',
        kind: 'once',
        secs: 2,
        sound: 'arcade',
        says: ['Left. Left. LEFT. My left!', 'It isn’t plugged in. It helps him feel included.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [w * 0.22, 0.78, 0], by: 0.4, every: 1 }, () => {
          m.part('chrome', (t) => rod(t, v(w * 0.22, 0.76, 0), v(w * 0.22, 1.16, 0), 0.032, 7), shiny);
          m.part('poppy', (t) => ball(t, w * 0.22, 1.2, 0, 0.12, 1, 13, 8), shiny);
        });
        m.part('neonyellow', (t) => drum(t, -w * 0.24, -0.02, 0.785, 0.85, 0.15, 16, 0.02), lit);
      },
    );
    m.part('leaf', (t) => drum(t, -w * 0.24, -0.02, 0.78, 0.84, 0.145, 16, 0.02), shiny);
    m.part('ink', (t) => drum(t, w * 0.22, 0, 0.775, 0.8, 0.16, 16, 0.01), flat);
    m.part('sunflower', (t) => board(t, star(5, 0.15, 0.07, 0, 0.35), -0.27, 0.03, 0.01), half);
    m.solid(-w / 2, w / 2, -0.34, 0.3, 0.8);
    m.place([0, 0, 0.78], 'work', 'work');
  },
});

/** Everything the claw did get. Not one of them was ever burnt. They have names. */
export const saved = piece({
  id: 'in_incinerator_saved',
  name: 'The ones it got',
  shelf: 'show',
  zero: 'back',
  params: { w: size('Width', 3, 1.6, 4.4, 0.1), skin: skin('wood') },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.04), 0, -0.24, 0.08, 1.98, 0.46, 0.02);
        for (const y of [0.06, 0.68, 1.3, 1.94]) bx(t, 0, y, -0.24, w - 0.06, 0.06, 0.46, 0.015);
      },
      half,
    );
    m.part('sky', (t) => bx(t, 0, 0.08, -0.03, w - 0.1, 1.88, 0.03, 0.005), flat);
    const n = Math.max(3, Math.round(w / 0.62));
    const of = [
      'teddies',
      'robots',
      'ducks',
      'teapots',
      'cars',
      'umbrellas',
      'hats',
      'balls',
      'clocks',
      'radios',
      'boats',
      'rockets',
      'shoes',
      'drums',
      'horns',
    ];
    for (const [j, y] of [0.13, 0.75, 1.37].entries())
      for (let i = 0; i < n; i++) {
        const x = ((n - 1) / 2 - i) * ((w - 0.3) / n);
        const k = (j * n + i) % of.length;
        const it = (): void =>
          m.at({ at: [x, y, -0.26], deg: (speck(i, j) - 0.5) * 40, scale: 1.7 }, () =>
            good(m, of[k]!, i + j),
          );
        if (j === 1 && i === Math.floor(n / 2))
          m.toy(
            {
              name: 'the ones it got',
              kind: 'once',
              secs: 1.5,
              sound: 'cheer',
              says: [
                'That’s Brenda, that’s Kevin, and that’s Kevin.',
                'Throw them out? They’ve only just got in.',
                'Nothing with a face goes in the fire. It’s rule one.',
              ],
            },
            () => m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.5 }, it),
          );
        else it();
        m.part('paper', (t) => chip(t, x, y - 0.065, -0.478, 0.24, 0.05), flat);
      }
    m.part(
      'ink',
      (t) => {
        for (const y of [0.13, 0.75, 1.37])
          for (let i = 0; i < n; i++)
            chip(t, ((n - 1) / 2 - i) * ((w - 0.3) / n), y - 0.047, -0.48, 0.16, 0.013);
      },
      flat,
    );
    m.place([0.4, 0, -1.05], 'work', 'work', 180);
  },
});

/** The furnace: a fire with a grin, and crusts to eat. */
export const mouth = piece({
  id: 'in_incinerator_mouth',
  name: 'Furnace with a grin',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.9, 1.3, 2.8, 0.1), skin: skin('wall') },
  build(o, m) {
    const w = o.w;
    m.part('stone', (t) => bx(t, 0, 0, -0.45, w + 0.3, 0.14, 1.0, 0.03), half);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.16), 0.12, -0.36, 0.34, 1.16, 0.72, 0.05);
        bx(t, 0, 1.22, -0.36, w + 0.06, 0.72, 0.74, 0.07);
        bx(t, 0, 1.9, -0.32, w * 0.5, 1.7, 0.56, 0.05);
      },
      { gloss: 0.15 },
    );
    m.part('soot', (t) => bx(t, 0, 0.12, -0.06, w - 0.5, 1.14, 0.1, 0.01), flat);
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < 6; i++)
          lathe(t, [p(0.06, 1.24), p(0, 1.04)], 5, (i - 2.5) * ((w - 0.6) / 6), -0.7);
        bx(t, 0, 1.22, -0.72, w - 0.5, 0.06, 0.07, 0.02);
      },
      shiny,
    );
    m.at({ at: [0, 0.13, -0.32], scale: 1.7 }, () => fire(m, 0, 0, 0, true));
    // Two hatches for eyes.
    m.toy(
      {
        name: 'furnace',
        kind: 'once',
        secs: 1.6,
        sound: 'roar',
        says: ['Only crusts and old homework. It’s on a diet.', 'It said please. It’s coming on.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.4 }, () => {
            m.part('marigold', (t) => plate(t, s * w * 0.24, 1.62, -0.74, 0.17, 0.04, 16), { glow: 0.7 });
            m.part('ink', (t) => plate(t, s * w * 0.24 + 0.03, 1.6, -0.78, 0.07, 0.02, 12), shiny);
          });
        m.lamp([0, 0.8, -0.2], 'flame', 1.6, 5);
      },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) plate(t, s * w * 0.24, 1.62, -0.72, 0.21, 0.03, 16);
      },
      half,
    );
    m.solid(-w / 2 - 0.15, w / 2 + 0.15, -0.95, 0, 2);
  },
});

/** The chute, with the arrow pointing down it, and the prize drawer that has been empty since they built it. */
export const prize = piece({
  id: 'in_incinerator_prize',
  name: 'Prize drawer',
  shelf: 'fun',
  zero: 'middle',
  params: { n: count('Tickets', 7, 3, 12) },
  build(o, m) {
    m.part('tomato', (t) => bx(t, 0, 0, 0, 1.1, 1.05, 0.7, 0.07), shiny);
    m.part('ink', (t) => bx(t, 0, 0.18, -0.33, 0.8, 0.42, 0.06, 0.02), half);
    m.part(
      'sunflower',
      (t) => {
        board(
          t,
          [
            p(-0.16, 0.92),
            p(0.16, 0.92),
            p(0.16, 0.82),
            p(0.27, 0.82),
            p(0, 0.66),
            p(-0.27, 0.82),
            p(-0.16, 0.82),
          ],
          -0.38,
          0.03,
          0.01,
        );
        bx(t, 0, 1.02, 0, 1.16, 0.07, 0.76, 0.03);
      },
      half,
    );
    m.toy(
      {
        name: 'prize drawer',
        kind: 'once',
        secs: 3,
        sound: 'till',
        says: [
          'Seven tickets! Forty more and you get a pencil.',
          'Empty. It’s always empty. It’s part of the game.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.58, -0.36], by: 0.8 }, () =>
          m.part('ice', (t) => bx(t, 0, 0.2, -0.37, 0.76, 0.38, 0.03, 0.01), { clear: true, gloss: 1 }),
        );
        m.move({ k: 'open', way: [0, 0, -0.42] }, () => {
          for (const [k, c] of ['apricot', 'pool'].entries())
            m.part(
              c,
              (t) => {
                for (let i = k; i < o.n; i += 2)
                  bx(t, 0.36 - i * 0.035, 0.12, 0.05 - i * 0.075, 0.2, 0.012, 0.1, 0.003);
              },
              flat,
            );
        });
      },
    );
    m.solid(-0.55, 0.55, -0.38, 0.35, 1.1);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'incinerator',
  name: 'Giant claw machine',
  w: 11.4,
  d: 7.4,
  h: 4,
  floor: 'check',
  paper: 'stripes',
  paint: {
    floor: 'cream',
    floor2: 'sky',
    wall: 'coral',
    wall2: 'peach',
    trim: 'snow',
    one: 'tomato',
    two: 'sunflower',
    three: 'blue',
    wood: 'larch',
    metal: 'steel',
  },
  says: [
    'One more go. Just one more go.',
    'It’s in the wrist. It’s not in my wrist.',
    'We’ve had complaints from the bear.',
    'Officially we burn rubbish. Unofficially, look at that shelf.',
    'It gave me a sock once. I’ve still got it.',
  ],
  openings: [
    { kind: 'double', wall: 'front', along: 0.4, w: 2, h: 2.6, top: 'arch', c: 'leaf' },
    { kind: 'window', wall: 'left', along: -0.75, w: 1.8, h: 1.7, up: 1.2, bars: 'none' },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_incinerator_pit', at: [0.55, 0, 1.55], o: { w: 4.6, d: 2.4, h: 3.35 } },
    { p: 'in_incinerator_stick', at: [0.55, 0, -0.75], deg: 180 },
    { p: 'in_incinerator_saved', wall: ['back', 4.05], o: { w: 2.9 } },
    { p: 'in_incinerator_mouth', wall: ['left', 1.55], o: { w: 1.6 } },
    { p: 'in_incinerator_prize', at: [-4.55, 0, 0.3], deg: -62, o: { n: 9 } },
    { p: 'in_neon', wall: ['back', -4.35, 2.8], o: { of: 'star', s: 1.3, c: 'neonyellow', c2: 'neonpink' } },
    { p: 'in_beanbag', at: [-4.1, 0, -1.6], deg: -30, o: { skin: 'three' } },
    { p: 'in_arcade', wall: ['left', -2.6], o: { skin: 'three', game: 'bricks' } },
    { p: 'in_giant', at: [-2.6, 0, -1.3], deg: -30, o: { of: 'teddies', s: 3.6, i: 1 } },
    { p: 'in_pendant', at: [-2.9, 0, 0], o: { skin: 'two', drop: 0.6 } },
    { p: 'in_pendant', at: [3.9, 0, -0.3], o: { skin: 'two', drop: 0.6 } },
  ],
};
export default room;
