import { piece } from '../../../../inside/furniture';
import { ball, cos, drum, lathe, p, sin } from '../../../../inside/shapes';
import { beast, den } from './_zoo';
import { TAU, disc, egg, half, plate, shiny } from './_town';

/** The bath. Things are put on him. He has not noticed, or he has. */
export const bath = piece({
  id: 'in_zoo_capybara_bath',
  name: 'Bath, with a capybara in',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        const n = 22;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          drum(t, cos(a) * 1.02, sin(a) * 1.02, 0, 0.72 + (i % 2) * 0.025, 0.155, 7, 0.02);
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
          'Everybody likes him. Some of them are sitting on him.',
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

export default den({
  id: 'zoo_capybara',
  name: 'The capybaras, at home',
  who: 'capybara',
  paper: 'planks',
  paint: {
    floor: 'larch',
    floor2: 'birch',
    wall: 'pine',
    wall2: 'oak',
    trim: 'cream',
    one: 'leaf',
    two: 'marigold',
    three: 'tomato',
    wood: 'larch',
    metal: 'gunmetal',
  },
  star: { p: 'in_zoo_capybara_bath', at: [-1.9, 0, 0.9] },
  sofa: { at: [1.5, 0, 0.7], deg: 84 },
  window: 'round',
  says: ['No rush. There has never been a rush.', 'The water’s lovely. So is he.'],
  more: [
    { p: 'in_giant', at: [-3.2, 0, -1.7], deg: 24, o: { of: 'melons', s: 3, i: 0 } },
    { p: 'in_giant', at: [-0.4, 0, -1.3], deg: 0, o: { of: 'soap', s: 3.4, i: 0 } },
  ],
});
