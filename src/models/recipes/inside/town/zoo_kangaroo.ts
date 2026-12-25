import { piece } from '../../../../inside/furniture';
import { ball, bend, cos, drum, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, SIDES } from './_zoo';
import { bx, egg, half, rod, shiny } from './_town';

/** What is in there. She has been looking for it since Thursday. */
export const pouch = piece({
  id: 'in_zoo_kangaroo_pouch',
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
          'It’s in here somewhere. Hold this. And this. And this.',
          'Found him! He was under the trombone.',
          'It’s bigger on the inside. So is she, after lunch.',
          'Keys, keys, keys… no, that’s a fish.',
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

export default den({
  id: 'zoo_kangaroo',
  name: 'The kangaroos, at home',
  who: 'kangaroo',
  paint: {
    floor: 'terracotta',
    floor2: 'apricot',
    wall: 'butter',
    wall2: 'marigold',
    trim: 'snow',
    one: 'pool',
    two: 'leaf',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'chrome',
  },
  star: { p: 'in_zoo_kangaroo_pouch', at: [-1.9, 0, 0.9], deg: 6 },
  says: [
    'We took the ceiling light down. And the ceiling fan. Twice.',
    'She’s never lost anything. She just hasn’t found it yet.',
  ],
  more: [{ p: 'in_giant', at: [-3.4, 0, 2.2], deg: 24, o: { of: 'balls', s: 4, i: 1 } }],
});
