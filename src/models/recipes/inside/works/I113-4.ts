import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';

/** The biscuit works: dough in at one end, biscuits out at the other, and a glass of milk big enough to be sure. */

const shiny = { gloss: 1 };

/** A biscuit lying down: crust, a paler top, chips; `bite` takes a mouthful out of its edge. */
function biscuit(
  m: Parameters<Parameters<typeof piece>[0]['build']>[1],
  r: number,
  h: number,
  seed = 0,
  chips = 11,
): void {
  m.part(
    'crust',
    (t) =>
      lathe(t, [p(0, 0), p(r * 0.94, 0), p(r, h * 0.3), p(r * 0.985, h * 0.68), p(r * 0.88, h), p(0, h)], 26),
    { gloss: 0.15 },
  );
  m.part('bread', (t) => lathe(t, [p(r * 0.86, h * 0.99), p(r * 0.8, h * 1.05), p(0, h * 1.08)], 26), {
    gloss: 0.1,
  });
  m.part(
    'choc',
    (t) => {
      for (let i = 0; i < chips; i++) {
        const a = i * 2.399 + seed;
        const k = r * 0.78 * Math.sqrt((i + 0.6) / chips);
        ball(
          t,
          cos(a) * k,
          h * 1.05,
          sin(a) * k,
          Math.min(0.13, r * 0.095) * (0.8 + ((i * 3) % 4) * 0.12),
          0.62,
          7,
          3,
        );
      }
    },
    { gloss: 0.6 },
  );
}

/** Biscuits to climb: a pile of them, each a step back from the last. */
export const pile = piece({
  id: 'in_i113_4_pile',
  name: 'Biscuits to climb',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.15, 0.6, 1.8, 0.05),
    n: count('How many', 5, 1, 7),
    back: size('Each further back', 0.42, 0, 0.8, 0.02),
  },
  build(o, m) {
    const h = 0.27;
    for (let i = 0; i < o.n; i++) {
      const r = o.r * (1 - i * 0.03);
      const x = ((i * 7) % 3) * 0.05 - 0.05;
      const z = i * o.back;
      const make = () => m.at({ at: [x, i * h, z], deg: i * 50 }, () => biscuit(m, r, h - 0.02, i, 12));
      if (i === 0)
        m.toy(
          {
            name: 'biscuit',
            kind: 'once',
            secs: 0.6,
            sound: 'thump',
            tread: true,
            says: ['Crunch.', 'This one failed the test. It was too good.'],
          },
          () => m.move({ k: 'bob', way: [0, -0.03, 0], every: 0.6 }, make),
        );
      else make();
      // (Round, so three plates turned: near enough for feet.)
      for (const deg of [0, 45, 90]) {
        const s = r * 0.92;
        m.at({ at: [x, 0, z], deg }, () => m.step(-s, s, -s * 0.41, s * 0.41, (i + 1) * h));
      }
      if (i > 1) m.solidRound(x, z, r * 0.93, (i + 1) * h - 0.02, 0);
    }
    m.place([0, o.n * h, (o.n - 1) * o.back], 'watch', 'stand', 0);
  },
});

/** The dunking tank: a glass of milk with a crane over it, and a biscuit on the crane. */
export const milk = piece({
  id: 'in_i113_4_milk',
  name: 'Dunking tank',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How wide', 0.85, 0.4, 1.4, 0.05), h: size('How tall', 1.7, 0.8, 2.6, 0.1) },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'milk',
      (t) => lathe(t, [p(0, 0.1), p(r * 0.86, 0.1), p(r * 0.95, h * 0.72), p(0, h * 0.72)], 26),
      { gloss: 0.7 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++)
          ball(
            t,
            cos(i * 0.7) * r * (0.82 - (i % 3) * 0.08),
            h * 0.72,
            sin(i * 0.7) * r * (0.82 - (i % 3) * 0.08),
            0.05 + (i % 3) * 0.02,
            0.6,
            7,
            3,
          );
      },
      { gloss: 0.5 },
    );
    m.part(
      'ice',
      (t) => lathe(t, [p(r * 0.95, h * 0.74), p(r * 1.0, h), p(r * 1.05, h), p(r * 0.93, 0.02), p(0, 0)], 26),
      { clear: true, gloss: 1, casts: false },
    );
    m.part('one', (t) => hoop(t, 0, h, 0, r * 1.03, 0.045, 26, 6), shiny);
    // The crane, and what it is for.
    m.part(
      'sunflower',
      (t) => {
        soft(t, r * 1.08, r * 1.28, 0, h + 1.35, -0.1, 0.1, 0.03);
        soft(t, -0.16, r * 1.28, h + 1.15, h + 1.35, -0.1, 0.1, 0.03);
        pipe(t, [v(r * 1.14, h + 0.6, 0), v(r * 0.55, h + 1.2, 0)], 0.045, 6);
      },
      { gloss: 0.7 },
    );
    m.part('iron', (t) => {
      pipe(t, [v(0, h + 1.12, -0.09), v(0, h + 1.12, 0.09)], 0.1, 10);
    });
    m.toy(
      {
        name: 'dunking crane',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        says: [
          'Down… two, three… and up. Perfect.',
          'Science.',
          'They have only ever lost one. It’s still in there.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -h * 0.42, 0], every: 4 }, () => {
          m.part('iron', (t) => pipe(t, [v(0, h * 1.46, 0), v(0, h + 1.12, 0)], 0.014, 5), { casts: false });
          m.part(
            'gold',
            (t) => pipe(t, bend([0, h * 1.5, 0], [0.12, h * 1.42, 0], [0, h * 1.38, 0], 4), 0.02, 5),
            shiny,
          );
          m.at({ at: [0, h * 1.38 - r * 0.62, -0.07], lean: -90 }, () => biscuit(m, r * 0.62, 0.14, 2, 9));
        }),
    );
  },
});

/** The hopper: chocolate chips by the ton, let down a few at a time. */
export const hopper = piece({
  id: 'in_i113_4_hopper',
  name: 'Chip dropper',
  shelf: 'work',
  zero: 'middle',
  solid: 'none',
  params: { over: size('Over a belt', 0.72, 0.3, 1.6, 0.02), skin: skin('tomato') },
  build(o, m) {
    const y = o.over + 0.62;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0.13, y),
            p(0.17, y),
            p(0.2, y + 0.2),
            p(0.72, y + 0.85),
            p(0.74, y + 1.12),
            p(0.66, y + 1.12),
            p(0.62, y + 0.9),
            p(0, y + 0.86),
          ],
          20,
        ),
      { gloss: 0.8 },
    );
    m.part('snow', (t) => hoop(t, 0, y + 1.12, 0, 0.7, 0.045, 20, 6), shiny);
    m.part(
      'metal',
      (t) => {
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const)
          pipe(t, [v(x * 0.56, 0, z * 0.5), v(x * 0.46, y + 0.75, z * 0.42)], 0.045, 6);
      },
      { gloss: 0.8 },
    );
    m.part(
      'choc',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const a = i * 2.4;
          const k = 0.6 * Math.sqrt(i / 22);
          ball(t, cos(a) * k, y + 0.98 + (0.6 - k) * 0.3, sin(a) * k, 0.1, 0.8, 7, 4);
        }
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'chip dropper',
        on: true,
        sound: 'pop',
        says: [
          'Four each. Five on a Friday.',
          'Somebody has been counting them. Somebody has been eating them.',
        ],
      },
      () => {
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [0, -0.58, 0], every: 0.9, phase: i / 6 }, () =>
            m.part(
              'choc',
              (t) => ball(t, ((i % 3) - 1) * 0.055, y + 0.02, (i % 2) * 0.08 - 0.04, 0.042, 1, 6, 4),
              { gloss: 0.6 },
            ),
          );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.5, y + 0.3, -0.48], by: 0.5, every: 1.8 }, () =>
          m.part(
            'sunflower',
            (t) => {
              pipe(t, [v(0.5, y + 0.3, -0.48), v(0.5, y + 0.62, -0.52)], 0.025, 6);
              ball(t, 0.5, y + 0.66, -0.52, 0.065, 1, 8, 5);
            },
            shiny,
          ),
        );
      },
    );
    m.solid(-0.6, -0.4, -0.55, 0.55, y);
    m.solid(0.4, 0.6, -0.55, 0.55, y);
  },
});

/** The biscuit tester's chair: high up, like a tennis umpire's, with a tray, a small lamp and a serious face. */
export const tester = piece({
  id: 'in_i113_4_tester',
  name: 'Biscuit tester’s chair',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('sunflower') },
  build(o, m) {
    const y = 1.0;
    m.part(
      'wood',
      (t) => {
        for (const x of [-1, 1]) {
          pipe(t, [v(x * 0.42, 0, -0.34), v(x * 0.3, y, -0.2)], 0.045, 6);
          pipe(t, [v(x * 0.42, 0, 0.4), v(x * 0.3, y, 0.22)], 0.045, 6);
        }
        for (let i = 1; i < 4; i++)
          soft(
            t,
            -0.38 + i * 0.03,
            0.38 - i * 0.03,
            i * 0.25 - 0.025,
            i * 0.25 + 0.025,
            -0.36 + i * 0.035,
            -0.29 + i * 0.035,
            0.015,
          );
      },
      { gloss: 0.4 },
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.36, 0.36, y, y + 0.12, -0.28, 0.3, 0.05);
        soft(t, -0.36, 0.36, y + 0.1, y + 0.85, 0.2, 0.33, 0.06);
      },
      { gloss: 0.2 },
    );
    m.part('snow', (t) => soft(t, -0.46, 0.46, y + 0.42, y + 0.47, -0.66, -0.36, 0.02), shiny);
    m.at({ at: [-0.2, y + 0.47, -0.52] }, () => biscuit(m, 0.13, 0.04, 1, 4));
    m.part('milk', (t) => drum(t, 0.28, -0.52, y + 0.47, y + 0.66, 0.065, 10, 0.01), { gloss: 0.8 });
    m.toy(
      {
        name: 'tester’s lamp',
        sound: 'ring',
        says: [
          'Passed! Send another, to be sure.',
          'Hmm. Better have one more.',
          'Eleven years. Never full.',
        ],
      },
      () => {
        m.part('neongreen', (t) => ball(t, 0.3, y + 1.0, 0.27, 0.1, 1, 9, 6), { glow: 1 });
        m.lamp([0.3, y + 1.05, 0.1], 'neongreen', 0.6, 2.5);
      },
    );
    m.part('iron', (t) => pipe(t, [v(0.3, y + 0.8, 0.27), v(0.3, y + 0.94, 0.27)], 0.03, 6));
    m.place([0, y + 0.12, 0.02], 'work', 'sit', 0);
  },
});

/** One that got away. */
export const runaway = piece({
  id: 'in_i113_4_runaway',
  name: 'One that got away',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 0.62, 0.2, 1.4, 0.02), bow: yes('A bow tie', true) },
  build(o, m) {
    const s = o.s;
    const flatMan = (t: Tris, grow: number, z: number, thick: number) => {
      board(t, round(14, s * 0.2 + grow, 0, s * 0.82), z, thick, 0.01);
      soft(t, -s * 0.15 - grow, s * 0.15 + grow, s * 0.28, s * 0.68, z, z + thick, 0.02);
      for (const x of [-1, 1]) {
        pipe(
          t,
          [v(x * s * 0.1, s * 0.58, z + thick / 2), v(x * s * 0.34, s * (x > 0 ? 0.7 : 0.46), z + thick / 2)],
          s * 0.075 + grow,
          6,
        );
        pipe(
          t,
          [
            v(x * s * 0.08, s * 0.34, z + thick / 2),
            v(x * s * (x > 0 ? 0.3 : 0.12), s * (x > 0 ? 0.14 : 0.04), z + thick / 2),
          ],
          s * 0.085 + grow,
          6,
        );
      }
    };
    m.toy(
      {
        name: 'one that got away',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: ['Run, run!', 'You haven’t seen me.', 'Don’t dunk me. I can’t swim.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.2, every: 0.45 }, () => {
          m.part('crust-', (t) => flatMan(t, 0, -s * 0.06, s * 0.12), { gloss: 0.15 });
          m.part(
            'icing',
            (t) => {
              pipe(
                t,
                bend(
                  [-s * 0.08, s * 0.78, -s * 0.07],
                  [0, s * 0.68, -s * 0.07],
                  [s * 0.08, s * 0.78, -s * 0.07],
                  4,
                ),
                s * 0.014,
                4,
              );
              for (const y of [0.4, 0.52]) ball(t, 0, s * y, -s * 0.07, s * 0.035, 1, 6, 4);
            },
            { gloss: 0.4, casts: false },
          );
          m.part(
            'ink',
            (t) => {
              for (const x of [-1, 1]) ball(t, x * s * 0.07, s * 0.86, -s * 0.065, s * 0.028, 1, 6, 4);
            },
            shiny,
          );
          if (o.bow)
            m.part(
              'tomato',
              (t) => {
                for (const x of [-1, 1]) ball(t, x * s * 0.06, s * 0.645, -s * 0.09, s * 0.05, 0.8, 6, 4);
                ball(t, 0, s * 0.645, -s * 0.1, s * 0.03, 1, 6, 4);
              },
              { gloss: 0.6 },
            );
        }),
    );
  },
});

/** Rolling pin and cutters, hung up, each the size of a person. */
export const tools = piece({
  id: 'in_i113_4_tools',
  name: 'Rolling pin and cutters',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.6, 1.6, 4, 0.1), n: count('Cutters', 3, 0, 4) },
  build(o, m) {
    m.toy(
      {
        name: 'rolling pin',
        kind: 'once',
        secs: 2.5,
        sound: 'thump',
        says: ['Forty kilos. Nobody has dared.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.05, every: 1.2 }, () => {
          m.part(
            'birch',
            (t) => pipe(t, [v(-o.w * 0.36, 0.16, -0.17), v(o.w * 0.36, 0.16, -0.17)], 0.15, 12),
            { gloss: 0.4 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(s * o.w * 0.36, 0.16, -0.17),
                    v(s * o.w * 0.4, 0.16, -0.17),
                    v(s * o.w * 0.49, 0.16, -0.17),
                  ],
                  [0.05, 0.065, 0.055],
                  8,
                );
            },
            shiny,
          );
        }),
    );
    m.part(
      'metal',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * o.w * 0.2 - 0.05, s * o.w * 0.2 + 0.05, 0, 0.32, -0.2, 0, 0.02);
      },
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I113-4',
  name: 'Biscuit works',
  w: 12.6,
  d: 7.2,
  h: 3.6,
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'mintice',
    floor2: 'ivory',
    wall2: 'ivory',
    two: 'tomato',
    three: 'sunflower',
    one: 'teal',
    wood: 'crust',
  },
  says: [
    'Every tenth one’s for testing. Every ninth one, really.',
    'It was round when it left me.',
    'I used to like cake. I’ve changed.',
    'That one’s not broken. It’s two biscuits.',
    'Lunch? No, thank you. I couldn’t.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'back', along: 4.6, w: 1.7, h: 1.4, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -1.6, w: 1.7, h: 1.4, up: 1.95, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 1.6, w: 1.7, h: 1.4, up: 1.95, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.7, h: 1.4, up: 1.5, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i113_4_tester', at: [4.85, 0, 1.75], deg: 38 },
    // The line, right to left: mixed, dropped upon, baked, tested.
    { p: 'in_machine', at: [-5.3, 0, 1.75], o: { kind: 'mixer', w: 1.4, h: 1.5, skin: 'three' } },
    { p: 'in_belt', at: [-2.85, 0, 1.75], o: { w: 3.4, of: 'dough', n: 6, skin: 'one', big: 2.4 } },
    { p: 'in_i113_4_hopper', at: [-3.1, 0, 1.75] },
    {
      p: 'in_machine',
      at: [-0.4, 0, 1.75],
      o: { kind: 'oven', w: 1.7, h: 1.9, over: 0.72, of: 'biscuits', skin: 'two' },
    },
    { p: 'in_belt', at: [2.15, 0, 1.75], o: { w: 3.6, of: 'biscuits', n: 7, skin: 'one', big: 2.4 } },
    { p: 'in_i113_4_tools', wall: ['back', -4.6, 2.35] },
    { p: 'in_pipes', wall: ['back', 0.2, 2.75], o: { w: 5, a: 'one', b: 'three', cogs: true } },
    // The tank, and what to climb to look into it.
    { p: 'in_i113_4_milk', at: [4.9, 0, -0.75], o: { r: 0.85, h: 1.6 } },
    { p: 'in_i113_4_pile', at: [2.05, 0, -1.7], deg: 74, o: { r: 1, n: 4, back: 0.4 } },
    // What goes home in boxes; what goes home in pockets.
    {
      p: 'in_island',
      at: [-3.6, 0, -1.3],
      deg: -8,
      o: { w: 1.7, d: 0.9, of: 'biscuits', and: 'milk', kind: 'crates', big: 1.7 },
    },
    { p: 'in_pallet', at: [-5.6, 0, -0.6], deg: 10, o: { n: 5, of: 'biscuits' } },
    { p: 'in_i113_4_runaway', at: [-1.75, 0, -1.9], deg: -30, o: { s: 0.95 } },
    { p: 'in_dog', at: [0.55, 0, 0.35], deg: 24, o: { basket: true } },
    { p: 'in_pegs', wall: ['left', 1.6, 1.5], o: { n: 4, of: 'aprons', boots: false } },
    { p: 'in_pendant', at: [-3, 0, 0.3], o: { skin: 'three', drop: 0.9 } },
    { p: 'in_pendant', at: [0, 0, 0.3], o: { skin: 'three', drop: 0.9 } },
    { p: 'in_pendant', at: [3, 0, 0.3], o: { skin: 'three', drop: 0.9 } },
    { p: 'in_doormat', at: [0, 0, -3.25], o: { w: 1.4 } },
  ],
};
export default room;
