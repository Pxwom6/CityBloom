import { piece } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { penguin } from '../../../kit/shelves/insideShop';
import { TAU, bx, disc, egg, half, rod, shiny } from './_town';
import { beast, SIDES } from './_zoo';

/** Where the ices come from. It is also the only bedroom in the building at a sensible temperature. */
export const freezer = piece({
  id: 'in_zoosnacks_freezer',
  name: 'Freezer, occupied',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) => {
        soft(t, -1.15, 1.15, 0.05, 0.92, -0.42, 0.42, 0.07);
        soft(t, -1.1, 1.1, 0, 0.1, -0.38, 0.38, 0.02);
      },
      shiny,
    );
    m.part('ice', (t) => soft(t, -1.02, 1.02, 0.86, 0.94, -0.3, 0.3, 0.02), { gloss: 1, glow: 0.5 });
    m.part(
      'pool',
      (t) => {
        soft(t, -1.0, -0.6, 0.55, 0.7, -0.435, -0.41, 0.01);
        for (const x of [0.7, 0.85]) ball(t, x, 0.62, -0.42, 0.045, 1, 8, 5);
      },
      shiny,
    );
    const SECS = 9;
    const HATS = ['tomato', 'sunflower', 'leaf', 'plum', 'marigold'];
    m.toy(
      {
        name: 'freezer',
        kind: 'once',
        secs: SECS,
        sound: 'creak',
        then: [
          ['quack', 0.9, -3],
          ['quack', 1.5, 0],
          ['quack', 2.1, 3],
          ['quack', 2.7, 5],
          ['quack', 4.6, 9],
          ['giggle', 5.4],
          ['thump', SECS - 1.3],
        ],
        says: [
          'Shut the DOOR! You’re letting the warm in!',
          'One vanilla, one strawberry, five penguins.',
          'There’s always one more at the back.',
          'We don’t know who’s eating the ices. No idea at all.',
        ],
      },
      () => {
        for (let i = 0; i < 5; i++) {
          const x = [-0.75, 0.25, 0.75, -0.25, 0][i]!;
          const after = i === 4 ? 4.4 : 0.7 + i * 0.6;
          m.cue({ after, lasts: SECS - 1.5 - after }, () =>
            m.move({ k: 'show', at: [x, 0.9, 0], flat: true }, () =>
              m.move({ k: 'open', way: [0, i === 4 ? 1.05 : 0.62, 0], time: 0.25 }, () =>
                m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.7 + i * 0.1 }, () =>
                  m.at({ at: [x, 0.2, i === 4 ? 0.12 : -0.02], scale: 1.9 }, () => {
                    penguin(m);
                    m.part(HATS[i]!, (t) => {
                      ball(t, 0, 0.36, 0, 0.1, 0.7, 9, 5);
                      ball(t, 0, 0.45, 0, 0.035, 1, 6, 4);
                    });
                  }),
                ),
              ),
            ),
          );
        }
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.94, 0.42], by: 1.35, time: 0.4 }, () => {
          m.part('snow', (t) => soft(t, -1.17, 1.17, 0.92, 1.04, -0.44, 0.44, 0.05), shiny);
          m.part(
            'chrome',
            (t) => {
              rod(t, v(-0.3, 0.98, -0.5), v(0.3, 0.98, -0.5), 0.028, 6);
              for (const s of SIDES) rod(t, v(s * 0.28, 0.98, -0.5), v(s * 0.28, 0.98, -0.42), 0.022, 5);
            },
            shiny,
          );
        });
        m.far(() => {
          for (let i = 0; i < 12; i++)
            m.passes(
              [1.1 * cos(i * 2.4), 0.5, 0.9 * sin(i * 2.4) - 0.5],
              () =>
                m.part('snow', (t) => ball(t, 0, 0.9, -0.1, 0.09, 0.8, 6, 4), { casts: false, gloss: 0.1 }),
              {
                after: 0.35 + i * 0.09,
                lasts: 1,
                up: 0.4,
              },
            );
        });
      },
    );
    // Somebody has skated here, and somebody has stopped.
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES)
          soft(t, 1.5 + s * 0.1, 1.62 + s * 0.1, 0.05, 0.22, -0.7 + s * 0.08, -0.4 + s * 0.08, 0.04);
      },
      half,
    );
    m.solid(-1.15, 1.15, -0.42, 0.42, 1);
    m.place([1.6, 0, -0.5], 'work', 'work', 60);
  },
});

/** She waits at table. The order is in there somewhere. */
export const pouch = piece({
  id: 'in_zoosnacks_pouch',
  name: 'Kangaroo, looking for something',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const S = 1.75;
    const things: [x: number, z: number, make: () => void][] = [
      [
        -1.35,
        -0.5,
        () => {
          // An umbrella, up.
          m.part(
            'teal',
            (t) =>
              lathe(
                t,
                [
                  p(0.46, 0.62),
                  p(0.34, 0.8),
                  p(0.14, 0.9),
                  p(0, 0.92),
                  p(0.1, 0.86),
                  p(0.32, 0.76),
                  p(0.46, 0.62),
                ],
                8,
              ),
            half,
          );
          m.part('oak', (t) =>
            pipe(t, [v(0, 0.95, 0), v(0, 0.08, 0), v(0.05, 0.02, 0), v(0.1, 0.08, 0)], 0.02, 5),
          );
        },
      ],
      [
        1.2,
        -0.75,
        () => {
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0, 0), p(0.24, 0), p(0.26, 0.24), p(0.23, 0.24), p(0.21, 0.04), p(0, 0.04)], 16);
              rod(t, v(0.24, 0.2, 0), v(0.62, 0.24, 0), 0.035, 6);
            },
            shiny,
          );
        },
      ],
      [
        -0.75,
        -1.15,
        () => {
          m.part(
            'gold',
            (t) => {
              pipe(t, bend([-0.3, 0.12, 0], [0.3, 0.12, 0], [0.42, 0.14, 0], 5), 0.035, 7);
              pipe(t, [v(0.4, 0.14, 0), v(0.62, 0.17, 0), v(0.72, 0.18, 0)], [0.04, 0.09, 0.2], 14);
              for (const x of [0, 0.1, 0.2]) rod(t, v(x, 0.1, 0), v(x, 0.26, 0), 0.02, 5);
            },
            shiny,
          );
        },
      ],
      [
        1.55,
        0.15,
        () => {
          m.part(
            'sunflower',
            (t) => lathe(t, [p(0.1, 0.95), p(0.24, 0.66), p(0.22, 0.66), p(0.08, 0.93)], 14),
            { gloss: 0.3, glow: 0.4 },
          );
          m.part(
            'walnut',
            (t) => {
              rod(t, v(0, 0, 0), v(0, 0.9, 0), 0.025, 6);
              drum(t, 0, 0, 0, 0.05, 0.16, 14, 0.015);
            },
            shiny,
          );
        },
      ],
      [
        0.5,
        -1.4,
        () => {
          m.part(
            'pool',
            (t) => {
              egg(t, 0, 0.16, 0, 0.17, 0.15, 0.34, 12, 6);
              egg(t, 0, 0.18, 0.36, 0.03, 0.17, 0.09, 6, 4);
            },
            shiny,
          );
          m.part('ink', (t) => {
            for (const q of SIDES) ball(t, q * 0.12, 0.2, -0.2, 0.022, 1, 5, 3);
          });
        },
      ],
    ];
    const EACH = 0.8;
    const JOEY = 0.5 + things.length * EACH + 0.5;
    const END = JOEY + 3.6;
    m.toy(
      {
        name: 'kangaroo',
        kind: 'once',
        secs: END + 0.6,
        sound: 'boing',
        then: [
          ...things.map((_, i): ['pop' | 'clunk' | 'toot' | 'click' | 'splash', number, number] => [
            (['pop', 'clunk', 'toot', 'click', 'splash'] as const)[i]!,
            0.5 + i * EACH + 0.45,
            0,
          ]),
          ['boing', JOEY, 7],
          ['cheer', JOEY + 0.8],
          ['slide', END],
        ],
        says: [
          'One cheese sandwich, coming up! It’s in here somewhere.',
          'Found it! It was under the trombone. So was he.',
          'Hold this. And this. And this.',
          'We used to have a tray.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.8 }, () =>
          m.at({ scale: S }, () => beast(m, 'kangaroo', { arms: 'front' })),
        );
        const out: [number, number, number] = [0, 0.42, -0.36];
        m.far(() => {
          things.forEach(([x, z, make], i) => {
            const after = 0.5 + i * EACH;
            const spin = () =>
              m.move(
                { k: 'spin', axis: [0, 0, 1], at: [out[0], out[1] + 0.3, out[2]], rate: i % 2 ? 1.6 : -1.6 },
                () => m.at({ at: out, scale: 0.8 }, make),
              );
            m.passes([x - out[0], -out[1], z - out[2]], spin, { after, lasts: 0.5, up: 1.1 });
            m.appear([x, 0, z], () => m.at({ at: [x, 0, z], deg: i * 40 }, make), {
              after: after + 0.5,
              lasts: END - after - 0.5 + i * 0.06,
              flat: true,
            });
          });
          // And him, with a sandwich.
          const joey = () => {
            beast(m, 'kangaroo', { arms: 'up' });
            m.part('crust', (t) => bx(t, 0.33, 0.78, -0.05, 0.2, 0.1, 0.16, 0.02));
          };
          m.passes([-0.05, -out[1], -1.1], () => m.at({ at: out, scale: 0.7 }, joey), {
            after: JOEY,
            lasts: 0.6,
            up: 1.3,
          });
          m.cue({ after: JOEY + 0.6, lasts: END - JOEY - 0.4 }, () =>
            m.move({ k: 'show', at: [0, 0, -1.4], flat: true }, () =>
              m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.5 }, () =>
                m.at({ at: [-0.05, 0, out[2] - 1.1], scale: 0.7 }, joey),
              ),
            ),
          );
          for (let i = 0; i < 5; i++)
            m.passes(
              [0.3 * cos(i), 0.6, -0.3 + 0.2 * sin(i)],
              () => m.part('snow', (t) => ball(t, 0, 0.5, -0.4, 0.05, 1, 6, 4), { casts: false }),
              { after: END + 0.05, lasts: 0.5 },
            );
        });
      },
    );
    m.solidRound(0, 0.1, 0.45, 1.6);
  },
});

/** The washing-up. It is everybody's washing-up. */
export const shower = piece({
  id: 'in_zoosnacks_washing',
  name: 'Elephant, doing the washing-up',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const TUB = [0, -1.25] as const;
    m.part(
      'steel',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.42, 0), p(0.5, 0.42), p(0.53, 0.46), p(0.48, 0.46), p(0.4, 0.05), p(0, 0.05)],
          20,
          TUB[0],
          TUB[1],
        );
        for (const s of SIDES)
          pipe(
            t,
            bend([s * 0.5, 0.36, TUB[1] - 0.1], [s * 0.66, 0.34, TUB[1]], [s * 0.5, 0.36, TUB[1] + 0.1], 4),
            0.025,
            5,
          );
      },
      shiny,
    );
    const S = 1.7;
    const BLOW = 3.4;
    const ele = (k: number) =>
      m.at({ at: [0, 0, 0.35], scale: S }, () =>
        m.at({ scale: k }, () => beast(m, 'elephant', { arms: 'down' })),
      );
    m.toy(
      {
        name: 'elephant',
        kind: 'once',
        secs: 11,
        sound: 'bubbles',
        then: [
          ['bubbles', 0.9, -3],
          ['bubbles', 1.8, -6],
          ['creak', 2.6, 5],
          ['toot', BLOW, -5],
          ['splash', BLOW + 0.3],
          ['water', BLOW + 0.7],
          ['splash', BLOW + 1.5, 4],
          ['squeak', 6.6, 8],
          ['toot', 7.3, 7],
          ['thump', 7.9, -3],
        ],
        says: [
          'That’s the plates done. And the floor. And you.',
          'Umbrellas are by the door. They’ve always been by the door.',
          'She isn’t scared of the mouse. She’s giving it room.',
          'She does it all in one go. So do we, now.',
        ],
      },
      () => {
        m.vanish(
          [0, 0.4, TUB[1]],
          () => m.part('pool', (t) => disc(t, TUB[0], 0.4, TUB[1], 0.46, 20), { gloss: 1, casts: false }),
          { after: 2.4, lasts: 6.5 },
        );
        // Fuller and fuller; then empty.
        const EYEUP = 7.2;
        // (And up on the stool with her, later on. It was built for tea.)
        m.cue({ after: EYEUP, lasts: 3 }, () =>
          m.move({ k: 'open', way: [0, 0.47, 0.58], time: 0.18 }, () =>
            m.vanish([0, 0, 0.35], () => ele(1), { after: 0.8, lasts: BLOW - 0.8, flat: true }),
          ),
        );
        m.appear([0, 0, 0.35], () => ele(1.09), { after: 0.8, lasts: 1, flat: true });
        m.appear([0, 0, 0.35], () => ele(1.2), { after: 1.8, lasts: BLOW - 1.8, flat: true });
        m.far(() => {
          for (let i = 0; i < 34; i++) {
            const a = i * 2.4;
            const r = 0.7 + (i % 7) * 0.33;
            const to: [number, number] = [cos(a) * r, -0.9 + sin(a) * r * 0.75];
            const after = BLOW + i * 0.045;
            m.passes(
              [to[0], -1.3, to[1] + 0.55],
              () =>
                m.part('pool', (t) => ball(t, 0, 1.35, -0.55, 0.07 + 0.025 * (i % 3), 1.1, 6, 4), {
                  gloss: 1,
                  casts: false,
                }),
              { after, lasts: 0.8, up: 1.3 },
            );
            if (i % 3 === 0)
              m.appear(
                [to[0], 0.02, to[1]],
                () =>
                  m.part(
                    'pool',
                    (t) => disc(t, to[0], 0.02 + (i % 4) * 0.004, to[1], 0.3 + 0.06 * (i % 4), 14, 0.8),
                    { gloss: 1, casts: false },
                  ),
                { after: after + 0.75, lasts: 10.6 - after - 0.75 },
              );
          }
          // A visitor, properly dressed for it.
          const mouse = () => {
            m.part(
              'mist',
              (t) => {
                ball(t, 0, 0.13, 0.01, 0.12, 1.05, 9, 5);
                ball(t, 0, 0.29, -0.04, 0.1, 0.95, 9, 5);
                for (const s of SIDES) ball(t, s * 0.09, 0.39, -0.01, 0.06, 1, 7, 4);
              },
              half,
            );
            m.part('ink', (t) => {
              for (const s of SIDES) ball(t, s * 0.04, 0.31, -0.13, 0.014, 1.2, 5, 3);
              rod(t, v(0.14, 0.15, -0.05), v(0.14, 0.62, -0.05), 0.012, 4);
            });
            m.part(
              'tomato',
              (t) =>
                lathe(
                  t,
                  [p(0.36, 0.55), p(0.24, 0.68), p(0, 0.75), p(0.2, 0.65), p(0.36, 0.55)],
                  8,
                  0.1,
                  -0.05,
                ),
              half,
            );
          };
          m.passes([-1.35, 0, 0.1], () => m.at({ at: [2.1, 0, -1.2], deg: 90 }, mouse), {
            after: 5.4,
            lasts: 1.5,
          });
          m.appear([0.75, 0, -1.1], () => m.at({ at: [0.75, 0, -1.1], deg: 50 }, mouse), {
            after: 6.9,
            lasts: 3.4,
            flat: true,
          });
        });
      },
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, 0, 0.95, 0.38, 0.48, 0.42, 18, 0.03);
        for (let i = 0; i < 4; i++)
          rod(
            t,
            v(cos((i / 4) * TAU + 0.78) * 0.3, 0.4, 0.95 + sin((i / 4) * TAU + 0.78) * 0.3),
            v(cos((i / 4) * TAU + 0.78) * 0.4, 0, 0.95 + sin((i / 4) * TAU + 0.78) * 0.4),
            0.04,
            6,
          );
      },
      half,
    );
    m.part('larch', (t) => bx(t, 1.15, 0, 0.7, 0.3, 0.05, 0.16, 0.015));
    m.solidRound(0, 0.35, 0.5, 1.8);
    m.solidRound(TUB[0], TUB[1], 0.5, 0.46);
    m.place([1.35, 0, -0.9], 'work', 'work', 80);
    m.place([-1.3, 0, -1.9], 'shop', 'stand', 215);
  },
});

/** Out the back of the stall. A staff of three, and none of them is any use with a tray. */
const room: RoomRecipe = {
  v: 1,
  id: 'zoosnacks',
  name: 'Out the back of the stall',
  w: 10.6,
  d: 6.8,
  h: 3.4,
  floor: 'tiles',
  paper: 'tiles',
  paint: {
    ...{ floor: 'snow', floor2: 'ice', wall: 'apricot', wall2: 'marigold', trim: 'snow' },
    ...{ one: 'marigold', two: 'navy', three: 'tomato', wood: 'oak', metal: 'chrome' },
  },
  says: [
    'Chips are off. The flamingo sat on them.',
    'Two ices, please. …No, not the one with a beak.',
    'All our staff wash their hands. And feet. And ears.',
    'Mind the puddle. Mind the other puddle.',
    'Everything’s fresh. Ask the lady with the pocket.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.6, h: 2.3, c: 'three' },
    { kind: 'window', wall: 'back', along: 0.3, w: 2.8, h: 1.3, up: 1.3, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.6, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.4, h: 1.3, up: 1.4, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_zoosnacks_freezer', at: [3.5, 0, 2.2], deg: -10 },
    { p: 'in_zoosnacks_washing', at: [-0.1, 0, 1.7] },
    { p: 'in_zoosnacks_pouch', at: [-3.4, 0, 1.5], deg: 10 },
    { p: 'in_giant', at: [4.4, 0, -1.6], deg: 20, o: { of: 'buns', s: 3, i: 0 } },
    { p: 'in_giant', at: [-4.5, 0, -2.1], deg: 24, o: { of: 'umbrellas', s: 2.2, i: 0 } },
    { p: 'in_pendant', at: [2.2, 0, -0.7], o: { skin: 'three', drop: 0.6 } },
    { p: 'in_pendant', at: [-1.9, 0, -0.9], o: { skin: 'three', drop: 0.6 } },
    { p: 'in_doormat', at: [0.2, 0, -3.0], o: { w: 1.4 } },
  ],
};
export default room;
