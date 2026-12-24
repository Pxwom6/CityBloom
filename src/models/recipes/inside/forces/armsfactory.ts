import { count, pick, piece, size, skin } from '../../../../inside/furniture';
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
} from '../../../../inside/shapes';
import {
  around,
  bx,
  chip,
  critter,
  flat,
  half,
  key,
  matt,
  mouse,
  plate,
  rod,
  shiny,
  toyTank,
  warp,
} from './_toys';

/** The wind-up works: the whole place goes by one great brass key, and everything it makes would like a cuddle. */

/** The great key, its spring, and the box they go round in. */
export const bigKey = piece({
  id: 'in_armsfactory_key',
  name: 'The great key',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { s: size('How big', 2.3, 1.2, 3, 0.1), skin: skin('poppy') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -1.35, 1.35, 0, 1.0, -1.1, -0.02, 0.06, true), half);
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 6; i++) chip(t, -1.1 + i * 0.44, 0.1, -1.104, 0.16, 0.24);
        bx(t, 0, 0.94, -0.56, 2.78, 0.1, 1.16, 0.03);
      },
      half,
    );
    // The spring, wound round itself, in a glass-fronted drum.
    m.at({ at: [0, 2.0, 0] }, () => {
      m.part('ivory', (t) => plate(t, 0, 0, -0.05, 1.12, 0.3, 30), half);
      m.part('navy', (t) => plate(t, 0, 0, -0.34, 1.0, 0.03, 30), half);
      m.part(
        'chrome',
        (t) => {
          const way = Array.from({ length: 70 }, (_, i) => {
            const [a, r] = [i * 0.36, 0.22 + (i / 69) * 0.72];
            return v(cos(a) * r, sin(a) * r, -0.42);
          });
          pipe(t, way, 0.035, 4);
        },
        shiny,
      );
      m.part(
        'brass',
        (t) => {
          warp(
            t,
            (q) => hoop(q, 0, 0, 0, 1.08, 0.075, 32, 6),
            (x, y, z) => [x, z, -0.36 - y],
          );
          around(8, 1.08, (x, y) => ball(t, x, y, -0.42, 0.06, 1, 7, 4));
        },
        shiny,
      );
      m.toy(
        {
          name: 'great key',
          kind: 'once',
          secs: 6,
          sound: 'whirr',
          says: [
            'Eleven turns to the week. Twelve and it hiccups.',
            'Mind your sleeve.',
            'It goes the other way on Sundays, for a rest.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 1 / 6 }, () =>
            m.at({ at: [0, 0, -0.42], deg: 180 }, () => key(m, o.s)),
          ),
      );
    });
    m.lamp([0, 2.6, -2.2], 'bulb', 0.9, 4.5);
    m.solid(-1.35, 1.35, -1.12, 0, 2.6);
  },
});

const COATS: [string, string][] = [
  ['blue', 'sunflower'],
  ['flamingo', 'snow'],
  ['leaf', 'marigold'],
  ['sunflower', 'poppy'],
  ['teal', 'ivory'],
  ['plum', 'butter'],
];

/** The way out: tanks along a belt, wound and wondering. One of them is a duck. */
export const line = piece({
  id: 'in_armsfactory_line',
  name: 'Tanks along a belt',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Length', 6.4, 3, 9, 0.1),
    n: count('How many', 4, 2, 6),
    duck: count('Which is the duck', 2, 0, 6),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, 0.5];
    m.part(
      'gunmetal',
      (t) => {
        soft(t, -x, x, h - 0.16, h, -0.55, 0.55, 0.08);
      },
      half,
    );
    m.part('coal', (t) => bx(t, 0, h - 0.01, 0, o.w - 0.1, 0.03, 0.98, 0.01), matt);
    m.part(
      'poppy',
      (t) => {
        for (const a of [-1, 0, 1])
          for (const z of [-0.42, 0.42])
            rod(t, v(a * (x - 0.5), 0, z), v(a * (x - 0.5), h - 0.1, z), 0.055, 7);
      },
      half,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const z of [-0.56, 0.56]) rod(t, v(-x, h + 0.02, z), v(x, h + 0.02, z), 0.035, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'belt',
        on: true,
        sound: 'belt',
        says: ['One of these is a duck. Quality control says leave him.', 'Next stop, the big wide floor.'],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'ride', way: [-o.w + 1, 0, 0], every: 5 * o.n, phase: i / o.n }, () =>
            m.at({ at: [x - 0.5, h + 0.02, 0], deg: 90, scale: 0.62 }, () => {
              if (i === o.duck) {
                m.at({ scale: 1.5 }, () => {
                  m.part(
                    'lemon',
                    (t) => {
                      ball(t, 0, 0.32, 0.05, 0.32, 0.85, 12, 7);
                      ball(t, 0, 0.72, -0.16, 0.2, 1, 11, 7);
                      pipe(t, [v(0, 0.4, 0.28), v(0, 0.55, 0.44)], [0.12, 0.03], 6);
                    },
                    shiny,
                  );
                  m.part(
                    'marigold',
                    (t) => {
                      bx(t, 0, 0.66, -0.4, 0.15, 0.05, 0.16, 0.02);
                    },
                    shiny,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.09, 0.78, -0.33, 0.025, 1.2, 6, 4);
                    },
                    shiny,
                  );
                  m.part(
                    'poppy',
                    (t) => {
                      for (const s of [-1, 1])
                        for (const z of [-0.12, 0.2])
                          warp(
                            t,
                            (q) => drum(q, 0, 0, 0, 0.06, 0.12, 10, 0.01),
                            (a, b, c) => [s * (0.24 + b), 0.12 + a * s, z + c],
                          );
                    },
                    half,
                  );
                  m.at({ at: [0.1, 0.5, 0.4], deg: 0 }, () =>
                    m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.5 }, () => key(m, 0.32)),
                  );
                });
                return;
              }
              const [c, c2] = COATS[i % COATS.length]!;
              toyTank(m, { c, c2, daisies: i % 2 === 0, end: i % 2 ? 'cork' : 'flower', key: true });
            }),
          );
      },
    );
    // Out of one cupboard and into the other.
    for (const s of [-1, 1]) {
      m.part(
        'blue',
        (t) => {
          for (const z of [-0.72, 0.72]) bx(t, s * (x - 0.1), 0, z, 1.0, 1.55, 0.1, 0.03);
          bx(t, s * (x - 0.1), 1.5, 0, 1.06, 0.14, 1.6, 0.04);
          bx(t, s * (x + 0.37), 0, 0, 0.08, 1.5, 1.44, 0.02);
        },
        half,
      );
      m.part(
        'poppy',
        (t) => {
          for (let i = 0; i < 5; i++) bx(t, s * (x - 0.6), 1.02, -0.52 + i * 0.26, 0.03, 0.48, 0.22, 0.01);
        },
        matt,
      );
    }
    m.solid(-x - 0.45, x + 0.45, -0.75, 0.75, 1.4);
    m.place([-1, 0, -1.15], 'work', 'work', 180);
  },
});

/** Three who are wound up already: across the floor to the wall, bump, and back. The wall has a pillow on it. */
export const march = piece({
  id: 'in_armsfactory_march',
  name: 'Test track',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How far', 3, 1.5, 5, 0.1) },
  build(o, m) {
    m.part(
      'sunflower',
      (t) => {
        for (const x of [-1.55, 1.55]) bx(t, x, 0, 0.2, 0.07, 0.02, o.l + 2.0, 0.005);
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        for (const x of [-0.52, 0.52])
          for (let i = 0; i < 7; i++)
            bx(t, x, 0, -o.l / 2 - 0.5 + i * ((o.l + 1.4) / 6), 0.05, 0.015, 0.28, 0.004);
      },
      flat,
    );
    m.toy(
      {
        name: 'wind-up tanks',
        kind: 'once',
        secs: 5,
        sound: 'whirr',
        says: [
          'Forward! Bump. Backward! That’s the whole plan.',
          'They’ve never got past the pillow. They’ve never wanted to.',
        ],
      },
      () => {
        for (const [i, x] of [-1.03, 0, 1.03].entries())
          m.move({ k: 'bob', way: [0, 0, o.l], every: 5, phase: 0 }, () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [x, 0, 0], by: 0.05, every: 0.36, phase: i * 0.3 },
              () =>
                m.at({ at: [x, 0, -o.l / 2], deg: 180, scale: 0.8 }, () =>
                  toyTank(m, {
                    c: ['poppy', 'sunflower', 'pool'][i]!,
                    c2: ['butter', 'blue', 'coral'][i]!,
                    daisies: true,
                    end: 'cork',
                    key: true,
                  }),
                ),
            ),
          );
      },
    );
    // The wall they bump into, and the kindest thing in the works.
    m.part('brick', (t) => bx(t, 0, 0, o.l / 2 + 1.05, 3.1, 0.84, 0.24, 0.03), matt);
    m.part(
      'oat',
      (t) => {
        for (let j = 0; j < 4; j++) {
          if (j) chip(t, 0, j * 0.21 - 0.012, o.l / 2 + 0.925, 3.06, 0.024);
          for (let i = 0; i < 7; i++)
            chip(t, -1.32 + i * 0.4 + (j % 2) * 0.2, j * 0.21, o.l / 2 + 0.925, 0.024, 0.21);
        }
      },
      flat,
    );
    m.part(
      'icing',
      (t) => {
        for (const x of [-1.03, 0, 1.03]) bx(t, x, 0.12, o.l / 2 + 0.84, 0.86, 0.62, 0.24, 0.12);
      },
      matt,
    );
    m.part(
      'flamingo',
      (t) => {
        for (const x of [-1.03, 0, 1.03]) ball(t, x, 0.43, o.l / 2 + 0.72, 0.045, 1, 7, 4);
      },
      matt,
    );
    m.solid(-1.55, 1.55, o.l / 2 + 0.7, o.l / 2 + 1.2, 0.8);
    m.solid(-1.4, 1.4, -o.l / 2 - 0.55, -o.l / 2 + 0.6, 0.8);
  },
});

/** Where they get their daisies: a rabbit, a pot of white, a pot of yellow, and all the time in the world. */
export const painter = piece({
  id: 'in_armsfactory_painter',
  name: 'Daisies, by hand',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lilac') },
  build(o, m) {
    m.part(
      'wood',
      (t) => {
        drum(t, 0, 0, 0.32, 0.42, 0.72, 24, 0.03);
        drum(t, 0, 0, 0, 0.32, 0.16, 12, 0.02);
      },
      half,
    );
    m.toy(
      {
        name: 'half-painted tank',
        kind: 'once',
        secs: 4,
        sound: 'swish',
        says: [
          'Hold still. This one’s going on your nose.',
          'Nobody asked for daisies. Nobody has asked for them to stop.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () =>
          m.at({ at: [0, 0.42, 0], deg: 35, scale: 0.74 }, () =>
            toyTank(m, { c: 'snow', c2: 'mist', daisies: true, end: 'flower' }),
          ),
        ),
    );
    m.at({ at: [1.15, 0, -0.35], deg: -70 }, () => {
      m.part('poppy', (t) => drum(t, 0, 0.05, 0, 0.3, 0.26, 14, 0.04), half);
      m.at({ at: [0, 0.24, 0] }, () =>
        critter(m, {
          c: o.skin,
          belly: 'snow',
          ear: 'rabbit',
          arms: 'front',
          sit: true,
          muzzle: 'snow',
          body: () => {
            m.part('denim', (t) => lathe(t, [p(0.2, 0.12), p(0.225, 0.18), p(0.2, 0.34)], 12), matt);
            m.part('larch', (t) => rod(t, v(0.12, 0.3, -0.26), v(0.1, 0.42, -0.62), 0.022, 6), half);
            m.part('snow', (t) => ball(t, 0.1, 0.44, -0.66, 0.045, 1.2, 7, 4), matt);
          },
          head: () => {
            m.part(
              'blue',
              (t) => {
                lathe(t, [p(0.23, 0.12), p(0.25, 0.17), p(0.14, 0.24), p(0, 0.26)], 12);
              },
              matt,
            );
          },
        }),
      );
    });
    for (const [x, z, c] of [
      [1.0, 0.55, 'snow'],
      [1.35, 0.4, 'sunflower'],
    ] as const) {
      m.part('steel', (t) => drum(t, x, z, 0, 0.3, 0.15, 14, 0.02), shiny);
      m.part(
        c,
        (t) => {
          drum(t, x, z, 0.28, 0.315, 0.13, 14, 0.01);
          pipe(t, [v(x + 0.05, 0.3, z - 0.13), v(x + 0.05, 0.14, z - 0.16)], 0.025, 5);
        },
        shiny,
      );
    }
    m.solidRound(0, 0, 0.74, 1.1);
    m.solidRound(1.15, -0.35, 0.3, 1);
    m.solidRound(1.15, 0.48, 0.34, 0.4);
    m.place([-0.95, 0, -0.55], 'work', 'work', -120);
  },
});

/** A cat, off duty, with a clockwork mouse doing circles round it. It is letting the mouse win. */
export const catAndMouse = piece({
  id: 'in_armsfactory_mouse',
  name: 'Clockwork mouse',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('gunmetal') },
  build(o, m) {
    m.part('coral', (t) => drum(t, 0, 0, 0, 0.12, 0.42, 20, 0.05), matt);
    m.at({ at: [0, 0.08, 0], scale: 0.9 }, () =>
      critter(m, {
        c: o.skin,
        belly: 'snow',
        ear: 'cat',
        sit: true,
        arms: 'front',
        asleep: true,
        tail: 'long',
        muzzle: 'snow',
      }),
    );
    m.toy(
      {
        name: 'clockwork mouse',
        kind: 'once',
        secs: 5,
        sound: 'squeak',
        says: ['Nine laps. The cat has counted, with one eye.', 'He only chases the ones that don’t tick.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () =>
          m.at({ at: [0.72, 0, 0], deg: 0 }, () => {
            mouse(m, 'chrome');
            m.at({ at: [0, 0.12, 0.1] }, () => key(m, 0.2));
          }),
        ),
    );
  },
});

/** Keys on the wall in every size, and the ladder of sizes going the wrong way half way along. */
export const spares = piece({
  id: 'in_armsfactory_spares',
  name: 'Spare parts',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 2.4, 1.4, 4, 0.1), of: pick('What', ['wheels', 'corks'], 'wheels') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (x - 0.03), 0, -0.24, 0.06, 1.95, 0.46, 0.01);
        for (const y of [0.08, 0.72, 1.34, 1.93]) bx(t, 0, y, -0.24, o.w, 0.05, 0.48, 0.01);
      },
      half,
    );
    const cs = ['poppy', 'sunflower', 'pool', 'leaf', 'flamingo'];
    for (let j = 0; j < 3; j++) {
      const n = Math.floor((o.w - 0.2) / 0.42);
      for (let i = 0; i < n; i++) {
        const [a, y] = [(i + 0.5 - n / 2) * 0.42, 0.13 + j * 0.62 + (j === 2 ? 0.03 : 0)];
        if ((i + j) % 3 === 2 || o.of === 'corks') {
          m.part(
            'waffle',
            (t) => {
              drum(t, a, -0.26, y, y + 0.3, 0.13, 10, 0.02, 0.16);
            },
            matt,
          );
          m.part('waffle-', (t) => drum(t, a, -0.26, y + 0.29, y + 0.31, 0.12, 10, 0.004), matt);
        } else {
          m.part('coal', (t) => board(t, round(16, 0.19, a, y + 0.19), -0.42, 0.16, 0.03), half);
          m.part(cs[(i * 2 + j) % 5]!, (t) => board(t, round(12, 0.1, a, y + 0.19), -0.44, 0.1, 0.02), shiny);
        }
      }
    }
    m.part(
      'poppy',
      (t) => pipe(t, bend([-0.3, 2.0, -0.2], [0, 2.7, -0.2], [0.3, 2.0, -0.2], 6), 0.05, 6),
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'armsfactory',
  name: 'Wind-up works',
  w: 13,
  d: 8,
  h: 3.8,
  floor: 'concrete',
  paper: 'half',
  paint: { wall: 'ivory', wall2: 'blue', floor: 'sage', floor2: 'sage', trim: 'sunflower', wood: 'larch' },
  says: [
    'We don’t test them on anybody. We test them on a pillow.',
    'Wind it, let go, stand back, and say “aah”.',
    'I’m the third fastest daisy in the building.',
    'If it squeaks, it’s a mouse. If it quacks, tell nobody.',
    'Somebody has to wind the lunch bell. It’s always me.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.4, w: 1.6, h: 2.4, c: 'poppy' },
    { kind: 'window', wall: 'back', along: -4.4, w: 1.6, h: 1.7, up: 1.6, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: -1, w: 1.6, h: 1.7, up: 1.6, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.9, w: 1.6, h: 1.7, up: 1.6, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_armsfactory_key', wall: ['back', 2.9], o: { s: 2.4 } },
    { p: 'in_armsfactory_line', at: [2.6, 0, 2.6], o: { w: 5.2, n: 4, duck: 2 } },
    { p: 'in_armsfactory_march', at: [3.35, 0, -1.55], deg: -90, o: { l: 2.4 } },
    { p: 'in_armsfactory_painter', at: [-1.35, 0, -0.4] },
    { p: 'in_armsfactory_mouse', at: [-4.7, 0, 0.6] },
    { p: 'in_armsfactory_spares', wall: ['back', 5.4], o: { w: 1.6 } },
    { p: 'in_workbench', wall: ['right', 1.7], o: { w: 2.4, of: 'gears', tools: false } },
    { p: 'in_clock', wall: ['left', 1.6, 2.6], o: { r: 0.45, skin: 'poppy' } },
    { p: 'in_pendant', at: [-1.35, 0, -0.2], o: { drop: 0.6, skin: 'poppy', power: 1.6 } },
    { p: 'in_pendant', at: [3.35, 0, -0.9], o: { drop: 0.6, skin: 'poppy', power: 1.6 } },
    { p: 'in_doormat', at: [-2.4, 0, -3.6], o: { w: 1.2 } },
  ],
};
export default room;
