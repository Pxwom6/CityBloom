import { piece } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, disc, egg, flat, half, lit, plate, rod, shiny } from './_town';
import { beast, SIDES } from './_zoo';

/** The keeper's bath. He has not had one since March. */
export const bath = piece({
  id: 'in_zookeeper_bath',
  name: 'Bath, with a capybara in',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        const n = 18;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          drum(t, cos(a) * 1.02, sin(a) * 1.02, 0, 0.72 + (i % 2) * 0.025, 0.185, 7, 0.02);
        }
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const y of [0.16, 0.54])
          lathe(
            t,
            [
              p(1.17, y),
              p(1.2, y + 0.02),
              p(1.2, y + 0.07),
              p(1.17, y + 0.09),
              p(1.1, y + 0.045),
              p(1.17, y),
            ],
            26,
          );
      },
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, 0.6, 0, 0.96, 26), { gloss: 1, casts: false });
    m.part(
      'marigold',
      (t) => {
        for (const [x, z] of [
          [0.62, -0.3],
          [-0.55, -0.5],
          [-0.7, 0.2],
        ] as const)
          ball(t, x, 0.63, z, 0.1, 1, 9, 6);
      },
      half,
    );
    for (let i = 0; i < 3; i++)
      m.move({ k: 'ride', way: [0.05, 0.9, 0.05], every: 3, phase: i / 3 }, () =>
        m.part('snow', (t) => ball(t, -0.5 + i * 0.5, 0.75, 0.35, 0.12, 0.8, 8, 5), {
          gloss: 0,
          glow: 0.25,
          casts: false,
        }),
      );
    // What goes on his head, from the bottom up: how tall each is, and how to make it.
    const orange = () => {
      m.part('marigold', (t) => ball(t, 0, 0.13, 0, 0.14, 0.95, 11, 7), half);
      m.part('leaf', (t) => egg(t, 0.03, 0.27, 0, 0.05, 0.015, 0.03, 6, 3));
    };
    const PILE: [number, () => void][] = [
      [0.25, orange],
      [
        0.13,
        () =>
          m.part(
            'snow',
            (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.26, 0.05), p(0.2, 0.04), p(0, 0.03)], 16),
            shiny,
          ),
      ],
      [
        0.24,
        () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0), p(0.1, 0), p(0.15, 0.2), p(0.125, 0.2), p(0, 0.15)], 14);
              for (let i = 0; i < 5; i++)
                ball(t, 0.17 + 0.03 * sin(i * 0.8), 0.06 + i * 0.025, 0, 0.022, 1, 5, 3);
            },
            shiny,
          );
          m.part('oak', (t) => disc(t, 0, 0.165, 0, 0.12, 12), shiny);
        },
      ],
      [
        0.36,
        () => {
          m.part(
            'sunflower',
            (t) => {
              egg(t, 0, 0.12, 0.03, 0.15, 0.12, 0.2, 11, 6);
              ball(t, 0, 0.29, -0.08, 0.1, 1, 10, 6);
            },
            half,
          );
          m.part('marigold', (t) => egg(t, 0, 0.275, -0.19, 0.05, 0.02, 0.055, 7, 4), half);
          m.part('ink', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.045, 0.32, -0.155, 0.014, 1.2, 5, 3);
          });
        },
      ],
      [0.62, () => m.at({ scale: 0.62 }, () => beast(m, 'capybara', { asleep: true, sit: true }))],
      [0.25, orange],
    ];
    const EACH = 0.75;
    const base = 0.3 + 0.9 * 1.55;
    const DOWN = 7.6;
    m.toy(
      {
        name: 'capybara',
        kind: 'once',
        secs: 9.4,
        sound: 'pop',
        note: -5,
        then: [
          ...PILE.slice(1).map((_, i): ['pop', number, number] => ['pop', 0.45 + (i + 1) * EACH, i * 2 - 3]),
          ['quack', 0.5 + 3 * EACH],
          ['snore', 5.4],
          ['bubbles', DOWN - 0.1],
          ['splash', DOWN + 0.25],
        ],
        says: [
          'He hasn’t noticed.',
          'He has noticed. He doesn’t mind.',
          'Six! The record’s nine. That was before lunch.',
          'I only wanted a bath. That was in March.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.02, 0], every: 2.8 }, () =>
          m.at({ at: [0, 0.3, 0], scale: 1.55 }, () => beast(m, 'capybara', { asleep: true, arms: 'none' })),
        );
        let y = base;
        PILE.forEach(([h, make], i) => {
          const at = (up = 0) => m.at({ at: [0, y + up, -0.05] }, make);
          const lands = 0.45 + i * EACH;
          m.far(() => {
            m.passes([0, -1.5, 0], () => at(1.5), { after: lands - 0.3, lasts: 0.3 });
            m.cue({ after: lands, lasts: DOWN - lands }, () =>
              m.move({ k: 'show', at: [0, y, 0], flat: true }, () =>
                m.move({ k: 'swing', axis: [0, 0, 1], at: [0, base, 0], by: 0.035, every: 1.7 }, () => at()),
              ),
            );
            // Under he goes; off it all comes.
            const a = i * 1.05 + 0.4;
            m.passes([cos(a) * 0.75, 0.62 - y, -0.2 + sin(a) * 0.6], () => at(), {
              after: DOWN,
              lasts: 0.55,
              up: 0.35,
            });
          });
          y += h;
        });
        m.far(() => {
          for (let i = 0; i < 8; i++)
            m.passes(
              [cos(i * 0.785) * 0.8, 0, sin(i * 0.785) * 0.8],
              () => m.part('pool', (t) => ball(t, 0, 0.62, 0, 0.07, 1, 6, 4), shiny),
              { after: DOWN + 0.4, lasts: 0.5, up: 0.6 },
            );
        });
      },
    );
    m.part('butter', (t) => plate(t, 0, 0.36, -1.19, 0.12, 0.03, 14), half);
    m.solidRound(0, 0, 1.18, 1.6);
  },
});

/** The keeper's hat stand, and who sleeps in it. And the loudest alarm clock that can be bought. */
export const alarm = piece({
  id: 'in_zookeeper_alarm',
  name: 'Four asleep, and the alarm',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'birch',
      (t) => {
        pipe(t, [v(0, 0, 0.3), v(0.05, 1, 0.3), v(-0.04, 2, 0.3), v(0, 2.9, 0.3)], [0.3, 0.2, 0.17, 0.1], 11);
        for (const [x, y] of [
          [-0.95, 0.95],
          [0.95, 1.15],
          [-0.85, 2.0],
          [0.8, 2.2],
        ] as const)
          pipe(
            t,
            [v(0, y - 0.35, 0.3), v(x * 0.6, y - 0.12, 0.27), v(x * 1.15, y + 0.12, 0.25)],
            [0.11, 0.09, 0.05],
            8,
          );
      },
      half,
    );
    m.part('leaf', (t) => {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        egg(
          t,
          cos(a) * (0.45 + (i % 4) * 0.2),
          2.75 + (i % 3) * 0.14,
          0.3 + sin(a) * 0.4,
          0.2,
          0.09,
          0.2,
          8,
          4,
        );
      }
    });
    const KOALAS = [
      [-0.8, 0.92, 0.9],
      [0.8, 1.12, 1],
      [-0.7, 1.97, 0.75],
      [0.66, 2.16, 0.7],
    ] as const;
    const RING = 0.7;
    const AWAKE = 5.6;
    const LAST = 12;
    const koala = (i: number, asleep: boolean) =>
      m.at(
        { at: [KOALAS[i]![0], KOALAS[i]![1], 0.12], scale: KOALAS[i]![2], lean: KOALAS[i]![0] < 0 ? 7 : -7 },
        () => beast(m, 'koala', { sit: true, asleep, arms: 'front' }),
      );
    m.toy(
      {
        name: 'alarm clock',
        kind: 'once',
        secs: LAST,
        sound: 'click',
        then: [
          ['alarm', RING],
          ['siren', 1.9],
          ['horn', 3.1],
          ['gong', 4.3],
          ['tweet', AWAKE + 0.2, 5],
          ['snore', AWAKE + 2.8],
          ['snore', AWAKE + 4.4, -2],
        ],
        says: [
          'Seven o’clock! …Eight o’clock! …Tuesday!',
          'One of them opened an eye. Put it in the book.',
          'It’s the loudest one they make. It wakes the lions.',
          'Shh. Oh, never mind. As you were.',
        ],
      },
      () => {
        for (let i = 0; i < 4; i++)
          if (i !== 1) m.move({ k: 'bob', way: [0, 0.018, 0], every: 2.6 + i * 0.2 }, () => koala(i, true));
        // This one. Just the once.
        m.vanish([0.8, 1.2, 0], () => koala(1, true), { after: AWAKE, lasts: 2.1, flat: true });
        m.appear([0.8, 1.2, 0], () => koala(1, false), { after: AWAKE, lasts: 2.1, flat: true });
        // The clock, which gives it all it has got.
        const clock = () => {
          m.part(
            'tomato',
            (t) => {
              pipe(t, [v(0, 0.5, -0.62), v(0, 0.5, -0.88)], 0.42, 22);
              for (const s of SIDES) rod(t, v(s * 0.2, 0.2, -0.75), v(s * 0.3, 0, -0.75), 0.05, 6);
            },
            shiny,
          );
          m.part('snow', (t) => pipe(t, [v(0, 0.5, -0.885), v(0, 0.5, -0.895)], 0.35, 22), {
            gloss: 0.6,
            glow: 0.2,
          });
          m.part(
            'gold',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.27, 0.95, -0.75, 0.17, 0.8, 12, 7);
              rod(t, v(0, 0.9, -0.75), v(0, 1.1, -0.75), 0.03, 6);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 12; i++)
                ball(t, cos((i / 12) * TAU) * 0.29, 0.5 + sin((i / 12) * TAU) * 0.29, -0.9, 0.02, 1, 5, 3);
              rod(t, v(0, 0.5, -0.905), v(0.02, 0.74, -0.905), 0.016, 4);
              rod(t, v(0, 0.5, -0.905), v(-0.16, 0.42, -0.905), 0.02, 4);
            },
            flat,
          );
        };
        m.cue({ after: RING, lasts: 4.4 }, () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.16 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, -0.75], by: 0.16, every: 0.21 }, clock),
          ),
        );
        m.far(() => {
          for (let i = 0; i < 9; i++)
            m.passes(
              [cos(0.35 + i * 0.3) * 1.3, sin(0.35 + i * 0.3) * 1.1, -0.2],
              () =>
                m.part(
                  'sunflower',
                  (t) =>
                    facing(
                      t,
                      [v(-0.05, 0.9, -0.8), v(0.05, 0.9, -0.8), v(0.05, 1.1, -0.8), v(-0.05, 1.1, -0.8)],
                      [0, 0, -1],
                    ),
                  lit,
                ),
              { after: RING + (i % 3) * 0.4 + Math.floor(i / 3) * 1.3, lasts: 0.6 },
            );
        });
      },
    );
    m.part('oat', (t) => drum(t, 0, 0.3, 0, 0.04, 0.6, 18, 0.02));
    m.solidRound(0, 0.3, 0.32, 2);
    m.solidRound(0, -0.75, 0.4, 1);
  },
});

/** The keeper's house. He said they could pop in. He said it once, and they were listening. */
const room: RoomRecipe = {
  v: 1,
  id: 'zookeeper',
  name: 'The keeper’s sitting room',
  w: 11,
  d: 7,
  h: 3.6,
  floor: 'boards',
  paper: 'stripes',
  paint: {
    ...{ floor: 'honey', floor2: 'larch', wall: 'butter', wall2: 'marigold', trim: 'snow' },
    ...{ one: 'teal', two: 'tomato', three: 'sunflower', wood: 'walnut', metal: 'gold' },
  },
  says: [
    'I said “pop in any time”. I said it ONCE.',
    'Mind the tail. Both tails.',
    'They’re off till ten. I’m never off.',
    'That’s my chair. That was my chair.',
    'We don’t tell the visitors about the telly.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.3, c: 'two' },
    { kind: 'window', wall: 'back', along: 0.5, w: 2.4, h: 1.5, up: 1.4, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'left', along: -2.2, w: 1.3, h: 1.3, up: 1.4, bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.6, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_zoo_telly', wall: ['left', 0.8] },
    { p: 'in_rug', at: [3.2, 0, -0.1], o: { w: 3.2, d: 2.8, round: true, a: 'teal', b: 'snow' } },
    { p: 'in_zoo_sofa', at: [2.5, 0, -0.2], deg: 100, o: { who: 'lion', with: 'panda' } },
    { p: 'in_zookeeper_bath', at: [-0.7, 0, 1.8] },
    { p: 'in_zookeeper_alarm', at: [-3.9, 0, 1.7], deg: 12 },
    { p: 'in_giant', at: [-4.4, 0, -1.9], deg: 24, o: { of: 'melons', s: 2.8, i: 0 } },
    { p: 'in_pendant', at: [1.1, 0, -1.6], o: { skin: 'three', drop: 0.7 } },
    { p: 'in_pendant', at: [-2.3, 0, -1.2], o: { skin: 'three', drop: 0.7 } },
    { p: 'in_doormat', at: [0.4, 0, -3.1], o: { w: 1.4 } },
  ],
};
export default room;
