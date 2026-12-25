import { piece } from '../../../../inside/furniture';
import { ball, bend, cos, drum, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, HEAD } from './_zoo';
import { bx, disc, egg, half, rod, shiny } from './_town';

/** His birthday. Everybody brought him a balloon. It was a kind thought. */
export const balloons = piece({
  id: 'in_zoo_echidna_balloons',
  name: 'Birthday, with balloons',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const N = 9;
    const at = (i: number): [number, number, number] => {
      const a = i * 2.4;
      const r = i ? 0.42 + (i % 3) * 0.2 : 0;
      return [cos(a) * r, 2.05 + ((i * 7) % 5) * 0.14, 0.25 + sin(a) * r * 0.6];
    };
    const COLOURS = ['tomato', 'sunflower', 'pool', 'leaf', 'flamingo', 'plum', 'marigold'];
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < N; i++) {
          const [x, y, z] = at(i);
          rod(t, v(0.5, 0.62, -0.05), v(x, y - 0.3, z), 0.006, 3);
        }
      },
      { casts: false },
    );
    const HUG = 1.0;
    m.toy(
      {
        name: 'birthday boy',
        kind: 'once',
        secs: 9,
        sound: 'giggle',
        then: [
          ...Array.from({ length: N }, (_, i): ['pop', number, number] => [
            'pop',
            HUG + 0.1 + i * 0.27,
            i * 1.5 - 4,
          ]),
          ['squeak', HUG + N * 0.27 + 0.7, 7],
          ['steam', 6.6, 6],
          ['cheer', 7.6],
        ],
        says: [
          'Thank you! I’ll hug them forev— oh. Oh. Oh. Oh.',
          'Sorry. Sorry. Sorry. Sorry. …Sorry.',
          'Next year: a jumper. No. Next year: a card.',
          'He does this with the bouncy castle as well.',
        ],
      },
      () => {
        for (let i = 0; i < N; i++) {
          const q = at(i);
          const balloon = () => {
            m.part(
              COLOURS[i % 7]!,
              (t) => {
                egg(t, q[0], q[1], q[2], 0.25, 0.3, 0.25, 12, 8);
                lathe(t, [p(0.05, q[1] - 0.34), p(0, q[1] - 0.27)], 5, q[0], q[2]);
              },
              shiny,
            );
          };
          m.vanish(
            [q[0], q[1] - 0.3, q[2]],
            () => m.move({ k: 'bob', way: [0, 0.05, 0], every: 2.2 + (i % 3) * 0.3 }, balloon),
            { after: HUG + 0.1 + i * 0.27, lasts: 6.4 - HUG - i * 0.2 },
          );
          m.far(() => {
            for (let k = 0; k < 4; k++)
              m.passes(
                [cos(k * 1.57 + i) * 0.55, -0.5 - 0.2 * (k % 2), sin(k * 1.57 + i) * 0.4],
                () =>
                  m.part(COLOURS[i % 7]!, (t) => bx(t, q[0], q[1], q[2], 0.1, 0.02, 0.07, 0.005), {
                    casts: false,
                  }),
                { after: HUG + 0.1 + i * 0.27, lasts: 0.55, up: 0.35 },
              );
          });
        }
        // Up he jumps at them, arms wide.
        m.cue({ after: 0.4, lasts: 3.2 }, () =>
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 0.54 }, () =>
            m.at({ at: [0, 0, 0.05], scale: 1.65 }, () => {
              m.vanish([0, 0.5, 0], () => beast(m, 'echidna', { arms: 'front' }), {
                after: 0.4,
                lasts: 3.2,
                flat: true,
              });
              m.appear([0, 0.5, 0], () => beast(m, 'echidna', { arms: 'up' }), {
                after: 0.4,
                lasts: 3.2,
                flat: true,
              });
              m.at({ at: [HEAD[0], HEAD[1] + 0.17, HEAD[2]] }, () => {
                m.part('tomato', (t) => lathe(t, [p(0.11, 0), p(0, 0.3)], 9), half);
                m.part('snow', (t) => ball(t, 0, 0.31, 0, 0.04, 1, 7, 4));
              });
            }),
          ),
        );
      },
    );
    // The cake. It has been hugged.
    m.at({ at: [1.35, 0, -0.55] }, () => {
      m.part(
        'oak',
        (t) => {
          drum(t, 0, 0, 0.5, 0.56, 0.42, 18, 0.02);
          rod(t, v(0, 0, 0), v(0, 0.5, 0), 0.05, 7);
          drum(t, 0, 0, 0, 0.04, 0.24, 14, 0.012);
        },
        half,
      );
      m.part(
        'cream',
        (t) => lathe(t, [p(0, 0.56), p(0.3, 0.56), p(0.3, 0.8), p(0.26, 0.84), p(0, 0.84)], 18),
        half,
      );
      m.part(
        'jam',
        (t) => {
          disc(t, 0, 0.845, 0, 0.22, 16);
          pipe(t, bend([-0.3, 0.7, -0.03], [0, 0.66, -0.36], [0.3, 0.7, -0.03], 8), 0.025, 5);
        },
        shiny,
      );
      m.part('bark', (t) => {
        for (let i = 0; i < 12; i++)
          ball(
            t,
            0.31 * cos(i * 0.5 + 3.3),
            0.62 + (i % 3) * 0.07,
            0.31 * sin(i * 0.5 + 3.3),
            0.018,
            1,
            5,
            3,
          );
      });
      m.part('tomato', (t) => rod(t, v(0, 0.84, 0), v(0, 1.02, 0), 0.02, 5), half);
      m.part('flame', (t) => ball(t, 0, 1.06, 0, 0.03, 1.5, 6, 4), { glow: 1, casts: false });
    });
    m.solidRound(0, 0, 0.42, 1.6);
    m.solidRound(1.35, -0.55, 0.42, 1);
  },
});

export default den({
  id: 'zoo_echidna',
  name: 'The echidnas, at home',
  who: 'echidna',
  paint: {
    floor: 'moss',
    floor2: 'sage',
    wall: 'pool',
    wall2: 'blue',
    trim: 'snow',
    one: 'sunflower',
    two: 'plum',
    three: 'tomato',
    wood: 'oak',
    metal: 'gold',
  },
  paper: 'dots',
  star: { p: 'in_zoo_echidna_balloons', at: [-2.1, 0, 0.9], deg: 4 },
  size: [8.6, 6, 3.4],
  says: ['The sofa’s his third. The first two went pssss.', 'He gives very good hugs. From over there.'],
  more: [
    { p: 'in_giant', at: [-3.5, 0, 2.1], deg: 24, o: { of: 'gifts', s: 3.4, i: 0 } },
    { p: 'in_giant', at: [-3.2, 0, -1.5], deg: -10, o: { of: 'gifts', s: 2.6, i: 2 } },
  ],
});
