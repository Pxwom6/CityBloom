import { piece } from '../../../../inside/furniture';
import { ball, bend, cos, drum, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, SIDES } from './_zoo';
import { TAU, bx, disc, half, rod, shiny } from './_town';

/** Bath night. It is everybody's bath night. */
export const shower = piece({
  id: 'in_zoo_elephant_shower',
  name: 'Elephant, and a tub of water',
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
          'Umbrellas are by the door. They’ve always been by the door.',
          'Behind the ears! …Not ours!',
          'She isn’t scared of the mouse. She’s giving it room.',
          'He never forgets. He never forgets to do that.',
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
  },
});

export default den({
  id: 'zoo_elephant',
  name: 'The elephants, at home',
  who: 'elephant',
  floor: 'tiles',
  paint: {
    floor: 'snow',
    floor2: 'ice',
    wall: 'aqua',
    wall2: 'pool',
    trim: 'snow',
    one: 'marigold',
    two: 'navy',
    three: 'tomato',
    wood: 'oak',
    metal: 'chrome',
  },
  paper: 'tiles',
  star: { p: 'in_zoo_elephant_shower', at: [-1.8, 0, 0.9], deg: 6 },
  size: [9, 6.4, 3.4],
  says: ['It’s an ordinary sofa. It’s been very brave.', 'The mouse pays rent.'],
  more: [
    { p: 'in_giant', at: [-3.6, 0, -1.9], deg: 24, o: { of: 'umbrellas', s: 2.4, i: 0 } },
    { p: 'in_giant', at: [-3.7, 0, 2.2], deg: 24, o: { of: 'buns', s: 4, i: 0 } },
  ],
});
