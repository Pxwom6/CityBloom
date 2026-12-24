import { piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  type P2,
  prismY,
  round,
  sin,
  star,
  type Tris,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bird,
  bx,
  disc,
  egg,
  facing2,
  flat,
  lit,
  loop,
  matt,
  mouse,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  TAU,
} from './_shed';

/** The watch lab: we work inside one. Mind the wheels, and take your tea when the hand says. */

/** The outline of a cog, `n` teeth. */
function teeth(r: number, n: number, deep = 0.13): P2[] {
  const q: P2[] = [];
  for (let i = 0; i < n; i++)
    for (const [k, d] of [
      [0.05, 0],
      [0.22, 1],
      [0.48, 1],
      [0.65, 0],
    ] as const) {
      const a = ((i + k) / n) * TAU;
      const e = r * (1 - deep + deep * d);
      q.push(p(cos(a) * e, sin(a) * e));
    }
  return q;
}
/** A cog lying down, turning; twice as fast again when it's hurried. */
function wheel(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
  c: string,
  rate: number,
  thick = 0.14,
  top?: () => void,
): void {
  m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, z], rate }, () => {
    m.part(
      c,
      (t) =>
        prismY(
          t,
          teeth(r, n).map(([a, b]) => p(x + a, z + b)),
          y,
          y + thick,
        ),
      { gloss: 0.9, crease: 30 },
    );
    m.part(
      `${c}-`,
      (t) => {
        around(5, (cc, s) => disc(t, x + cc * r * 0.52, y + thick + 0.004, z + s * r * 0.52, r * 0.19, 12));
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [
            p(r * 0.2, y + thick),
            p(r * 0.2, y + thick + 0.05),
            p(r * 0.12, y + thick + 0.07),
            p(0, y + thick + 0.07),
          ],
          12,
          x,
          z,
        );
      },
      shiny,
    );
    if (top) m.at({ at: [x, y + thick, z] }, top);
  });
}

/** The train: wheels across the floor, the spring in the middle, and the staff going round. */
export const train = piece({
  id: 'in_i022_3_train',
  name: 'The wheels, and the spring',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // These never stop.
    wheel(m, 0, 0.02, 0.2, 1.75, 26, 'brass', 0.045);
    wheel(m, 2.72, 0.02, 0.95, 1.05, 16, 'chrome', -0.073);
    wheel(m, -2.5, 0.02, 1.15, 0.98, 15, 'copper', -0.078);
    wheel(m, 2.45, 0.02, -1.3, 0.8, 12, 'steel', -0.098);
    // The spring.
    m.part(
      'navy',
      (t) => {
        drum(t, 0, 0.2, 0.22, 0.38, 1.05, 28, 0.03);
      },
      satin,
    );
    const coil = (r0: number, r1: number, turns: number): V3[] =>
      Array.from({ length: turns * 14 + 1 }, (_, i) => {
        const k = i / (turns * 14);
        return v(
          cos(k * TAU * turns) * (r0 + (r1 - r0) * k),
          0.52,
          0.2 + sin(k * TAU * turns) * (r0 + (r1 - r0) * k),
        );
      });
    const spring = coil(0.13, 0.92, 4);
    const strip3 = (t: Tris): void => pipe(t, spring, 0.05, 5);
    const says = [
      'Boing! …Everyone’s late! Everyone’s EARLY!',
      'Hurry hurry hurry hurry hurry. And rest.',
      'We did Tuesday in nine minutes.',
      'Who wound it? WHO WOUND IT?',
    ];
    m.toy({ name: 'spring', kind: 'once', secs: 5, sound: 'boing', says }, () => {
      m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.2], by: 0.9, every: 0.45 }, () => {
        m.part('tomato', strip3, shiny);
        m.part(
          'gold',
          (t) => {
            drum(t, 0, 0.2, 0.36, 0.85, 0.12, 12, 0.03);
            rod(t, v(0.92, 0.38, 0.2), v(0.92, 0.75, 0.2), 0.05, 7);
          },
          shiny,
        );
      });
      // The staff, who live on the rim: at rest until it goes.
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0.2], rate: 0.42 }, () => {
        const what = ['broom', 'tray', 'case', 'papers'];
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + 0.5;
          m.at({ at: [cos(a) * 1.4, 0.16, 0.2 + sin(a) * 1.4], deg: (-a * 360) / TAU + 180 }, () => {
            m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.2, phase: i / 4 }, () =>
              m.at({ scale: 1.75 }, () => {
                mouse(m, i % 2 ? 'mist' : 'tabby');
                m.part(
                  ['tomato', 'teal', 'sunflower', 'blue'][i]!,
                  (t) =>
                    lathe(t, [p(0.088, 0.06), p(0.098, 0.1), p(0.07, 0.16), p(0.05, 0.165)], 11, 0, 0.01),
                  matt,
                );
                if (what[i] === 'broom')
                  m.part('larch', (t) => {
                    rod(t, v(0.1, 0.03, -0.12), v(0.05, 0.34, -0.03), 0.01, 4);
                    bx(t, 0.105, 0, -0.13, 0.1, 0.05, 0.04, 0.01);
                  });
                else if (what[i] === 'tray')
                  m.part(
                    'snow',
                    (t) => {
                      drum(t, 0, -0.12, 0.13, 0.142, 0.09, 12, 0.003);
                      lathe(t, [p(0, 0.142), p(0.02, 0.142), p(0.032, 0.19), p(0, 0.185)], 9, 0, -0.12);
                    },
                    shiny,
                  );
                else if (what[i] === 'case')
                  m.part('cocoa', (t) => bx(t, 0.12, 0.02, 0, 0.05, 0.09, 0.13, 0.01));
                else
                  m.part('paper', (t) => {
                    for (let k = 0; k < 4; k++) bx(t, 0.0, 0.1 + k * 0.022, -0.12, 0.12, 0.018, 0.09, 0.002);
                  });
              }),
            );
          });
        }
      });
      // And everything goes twice as fast: the small wheels.
      for (const [x, z, r, n, c] of [
        [-1.55, -1.35, 0.56, 10, 'tomato'],
        [1.55, 2.25, 0.5, 9, 'sunflower'],
      ] as const)
        wheel(m, x, 0.2, z, r, n, c, 1.1, 0.12);
      appears(m, [0, 1, 0.2], () => {
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [cos(i) * 0.8, 0.8, sin(i) * 0.8], every: 0.6, phase: i / 6 }, () =>
            m.part(
              'neonyellow',
              (t) => board(t, star(4, 0.12, 0.04, cos(i) * 0.4, 1.0), 0.2 + sin(i) * 0.4, 0.03),
              lit,
            ),
          );
      });
    });
    m.solidRound(0, 0.2, 1.05, 0.7);
  },
});

/** Tick, and Tock: the escapement, worked by two of the staff. */
export const ticktock = piece({
  id: 'in_i022_3_ticktock',
  name: 'Tick and Tock',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'navy',
      (t) => {
        lathe(t, [p(0, 0), p(0.42, 0), p(0.34, 0.14), p(0.13, 0.3), p(0.11, 0.85), p(0, 0.86)], 16);
      },
      shiny,
    );
    m.part('gold', (t) => rod(t, v(0, 0.9, -0.16), v(0, 0.9, 0.16), 0.11, 12), shiny);
    m.toy(
      {
        name: 'Tick and Tock',
        on: true,
        sound: 'click',
        says: [
          '“Tick.” “Tock.” “Tick.” “Tock.” It’s a job for life.',
          'If they swap sides, it’s yesterday.',
          'Lunch is one tick. They eat very fast.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.9, 0], by: 0.26, every: 1 }, () => {
          m.part(
            'tomato',
            (t) => {
              bx(t, 0, 0.86, 0, 2.3, 0.1, 0.34, 0.04);
              for (const s of SIDES)
                board(t, [p(s * 1.02, 0.86), p(s * 1.18, 0.86), p(s * 1.14, 0.62)], -0.1, 0.2, 0.01);
            },
            shiny,
          );
          for (const s of SIDES)
            m.at({ at: [s * 0.85, 0.96, 0], scale: 1.85 }, () => {
              mouse(m, s > 0 ? 'mist' : 'crust');
              m.part(
                s > 0 ? 'blue' : 'sunflower',
                (t) => {
                  lathe(t, [p(0.072, 0.245), p(0.078, 0.26), p(0.05, 0.3), p(0, 0.31)], 11, 0, -0.025);
                },
                satin,
              );
            });
        }),
    );
    m.solid(-1.1, 1.1, -0.25, 0.25, 0.95);
  },
});

/** The dial, from behind; so it says when it's tea. It is always tea. */
export const dial = piece({
  id: 'in_i022_3_dial',
  name: 'The tea dial',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.15, 0.5, 2, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('steel', (t) => board(t, round(36, r * 1.12), -0.09, 0.09, 0.03), shiny);
    m.part('snow', (t) => board(t, round(36, r), -0.1, 0.02), { gloss: 0.6, glow: 0.12 });
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 12; i++) {
          if (i === 0 || i === 3 || i === 6 || i === 9) continue;
          const a = (i / 12) * TAU;
          rod(
            t,
            v(cos(a) * r * 0.8, sin(a) * r * 0.8, -0.115),
            v(cos(a) * r * 0.92, sin(a) * r * 0.92, -0.115),
            0.025,
            4,
          );
        }
      },
      flat,
    );
    // Tea at twelve, cake at three, tea at six, and a nap at nine.
    const cup = (x: number, y: number): void => {
      m.part(
        'tomato',
        (t) => {
          board(
            t,
            [p(x - 0.13, y + 0.08), p(x + 0.13, y + 0.08), p(x + 0.09, y - 0.1), p(x - 0.09, y - 0.1)],
            -0.13,
            0.03,
          );
          loop(t, x + 0.15, y, -0.115, 0.05, 0.014, 10, 4);
        },
        satin,
      );
    };
    cup(0, r * 0.76);
    cup(0, -r * 0.76);
    m.part(
      'icing',
      (t) =>
        board(t, [p(r * 0.66, -0.1), p(r * 0.92, -0.1), p(r * 0.92, 0.04), p(r * 0.66, 0.04)], -0.13, 0.03),
      satin,
    );
    m.part('poppy', (t) => board(t, round(9, 0.05, r * 0.79, 0.09), -0.13, 0.03), shiny);
    m.part('blue', (t) => {
      const [x, y] = [-r * 0.78, 0];
      for (const [k, dx, dy] of [
        [0.09, 0.02, -0.03],
        [0.055, -0.1, 0.1],
      ] as const) {
        rod(t, v(x + dx - k, y + dy + k, -0.115), v(x + dx + k, y + dy + k, -0.115), 0.016, 4);
        rod(t, v(x + dx - k, y + dy + k, -0.115), v(x + dx + k, y + dy - k, -0.115), 0.016, 4);
        rod(t, v(x + dx - k, y + dy - k, -0.115), v(x + dx + k, y + dy - k, -0.115), 0.016, 4);
      }
    });
    m.toy(
      {
        name: 'tea dial',
        kind: 'once',
        secs: 4,
        sound: 'cuckoo',
        says: [
          'TEA! Oh. It’s always tea.',
          'Quarter past cake.',
          'Half past tea. Hurry, there’s tea at tea.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.5 }, () =>
          m.part(
            'ink',
            (t) =>
              board(
                t,
                [
                  p(-0.045, -0.18),
                  p(0.045, -0.18),
                  p(0.03, r * 0.52),
                  p(0.1, r * 0.52),
                  p(0, r * 0.68),
                  p(-0.1, r * 0.52),
                  p(-0.03, r * 0.52),
                ],
                -0.16,
                0.03,
                0.005,
              ),
            satin,
          ),
        );
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: -0.12 }, () =>
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                [
                  p(0.02, -0.06),
                  p(0.02, 0.06),
                  p(r * 0.4, 0.035),
                  p(r * 0.4, 0.09),
                  p(r * 0.54, 0),
                  p(r * 0.4, -0.09),
                  p(r * 0.4, -0.035),
                ],
                -0.2,
                0.03,
                0.005,
              ),
            satin,
          ),
        );
      },
    );
    m.part('gold', (t) => plate(t, 0, 0, -0.19, 0.1, 0.09, 14), shiny);
    m.lamp([0, 0, -1.0], 'butter', 0.8, 4);
  },
});

/** A ruby. They're the bearings; they're also the best seats. */
export const ruby = piece({
  id: 'in_i022_3_ruby',
  name: 'Ruby',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 0.42, 0.2, 0.8, 0.02),
    c: skin('poppy', 'Stone'),
    sit: yes('To sit on', true),
  },
  build(o, m) {
    const r = o.r;
    m.part(
      'gold',
      (t) => lathe(t, [p(0, 0), p(r * 1.15, 0), p(r * 1.2, 0.08), p(r * 1.0, 0.14), p(0, 0.1)], 16),
      shiny,
    );
    m.toy(
      {
        name: 'ruby',
        dusk: true,
        sound: 'chime',
        note: 16,
        says: ['Seventeen jewels. That’s number nine.', 'It’s real. It’s also a stool.'],
      },
      () => {
        m.part(
          o.c,
          (t) =>
            lathe(
              t,
              [p(0, 0.08), p(r * 0.72, 0.1), p(r * 1.02, r * 0.7), p(r * 0.66, r * 1.05), p(0, r * 1.05)],
              8,
            ),
          { gloss: 1, glow: 0.55, crease: 5 },
        );
        m.lamp([0, r * 1.4, 0], o.c, 0.9, 3);
      },
    );
    m.part(
      'snow',
      (t) => {
        facing(
          t,
          [
            v(-r * 0.3, r * 1.055, -r * 0.35),
            v(r * 0.1, r * 1.055, -r * 0.45),
            v(r * 0.15, r * 1.055, -r * 0.1),
            v(-r * 0.2, r * 1.055, 0),
          ],
          [0, 1, 0],
        );
      },
      { clear: true, casts: false },
    );
    if (o.sit) m.place([0, r * 1.05, 0], 'rest', 'sit', 0);
    m.solidRound(0, 0, r * 1.1, r * 1.05);
  },
});

/** The sweeper's cushion, the broom, and the sweeper. */
export const sweeper = piece({
  id: 'in_i022_3_sweeper',
  name: 'Sweeper, off till five past',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'plum',
      (t) => {
        egg(t, 0, 0.18, 0, 0.62, 0.18, 0.5, 16, 6);
        for (const s of SIDES) for (const z of SIDES) ball(t, s * 0.5, 0.18, z * 0.38, 0.07, 1, 7, 4);
      },
      matt,
    );
    m.toy(
      {
        name: 'sweeper',
        kind: 'once',
        secs: 2.6,
        sound: 'tweet',
        says: ['Cuck— zzz.', 'He’s between hours.', 'He used to be in a clock. He gave up the shift work.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.4 }, () =>
          m.at({ at: [0, 0.22, 0], scale: 2 }, () => {
            bird(m, {
              c: 'blue',
              belly: 'butter',
              wing: 'navy',
              beak: 'marigold',
              tail: 0.16,
              legs: 0.02,
              crest: 'tomato',
            });
          }),
        ),
    );
    m.part(
      'larch',
      (t) => {
        rod(t, v(0.75, 0.32, 0.1), v(0.62, 1.65, 0.25), 0.03, 6);
        bx(t, 0.77, 0.24, 0.1, 0.42, 0.1, 0.14, 0.02);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 8; i++)
          rod(t, v(0.6 + i * 0.05, 0.26, 0.1), v(0.57 + i * 0.058, 0.02, 0.08), 0.022, 4);
      },
      matt,
    );
    m.solidRound(0, 0, 0.6, 0.7);
  },
});

/** The winder: the knob on the side, from in here. */
export const crown = piece({
  id: 'in_i022_3_crown',
  name: 'The winder',
  shelf: 'work',
  zero: 'wall',
  params: { r: size('How big', 0.62, 0.3, 1, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part('steel', (t) => board(t, round(24, r * 1.25), -0.06, 0.06, 0.02), shiny);
    m.toy(
      {
        name: 'winder',
        kind: 'once',
        secs: 2.6,
        sound: 'claw',
        says: ['Tickatickatick. That’ll do till Thursday.', 'Not too tight! She goes all sharp.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.6 }, () => {
          m.part('gold', (t) => board(t, teeth(r, 18, 0.09), -0.42, 0.36, 0.02), { gloss: 1, crease: 30 });
          m.part('brass', (t) => board(t, round(18, r * 0.6), -0.46, 0.05, 0.02), shiny);
          m.part('tomato', (t) => board(t, star(5, r * 0.36, r * 0.17), -0.48, 0.03), satin);
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I022-3',
  name: 'Watch lab',
  w: 10,
  d: 7.6,
  h: 3.5,
  shape: 'round',
  floor: 'concrete',
  paper: 'half',
  dim: 0.3,
  paint: {
    floor: 'mist',
    floor2: 'steel',
    wall: 'navy',
    wall2: 'steel',
    trim: 'gold',
    wood: 'larch',
    one: 'tomato',
    two: 'teal',
    three: 'sunflower',
  },
  says: [
    'Is it break yet? It’s always break.',
    'I’m not late. The room’s fast.',
    'Mind your laces. The big one eats laces.',
    'We don’t have a clock. We’re IN the clock.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 13, along: 0, w: 1.3, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i022_3_train', at: [0, 0, 0] },
    { p: 'in_i022_3_dial', wall: [8, 0, 2.05], o: { r: 0.98 } },
    { p: 'in_i022_3_crown', wall: [5, 0, 1.9], o: { r: 0.55 } },
    { p: 'in_i022_3_ticktock', at: [0.1, 0, 2.95], deg: 0 },
    { p: 'in_i022_3_ruby', at: [3.75, 0, 0.9], o: { r: 0.42 } },
    { p: 'in_i022_3_ruby', at: [-3.7, 0, 1.0], o: { r: 0.42, c: 'poppy' } },
    { p: 'in_i022_3_ruby', at: [1.15, 0, -2.35], o: { r: 0.36, c: 'poppy' } },
    { p: 'in_i022_3_sweeper', at: [-3.1, 0, -1.3], deg: -28 },
    { p: 'in_pendant', at: [-1.6, 0, 0.2], o: { skin: 'sunflower', drop: 0.75, kind: 'ball', power: 1.3 } },
    { p: 'in_doormat', at: [0, 0, -3.15], o: { w: 1.5 } },
  ],
};
export default room;
