import { piece } from '../../../../inside/furniture';
import { ball, cos, drum, facing, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, SIDES } from './_zoo';
import { TAU, egg, flat, half, lit, rod, shiny } from './_town';

/** The bedroom: one tree, four forks. And the loudest alarm clock that can be bought. */
export const alarm = piece({
  id: 'in_zoo_koala_tree',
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

export default den({
  id: 'zoo_koala',
  name: 'The koalas, at home',
  who: 'koala',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'sage',
    floor2: 'mint',
    wall: 'lilac',
    wall2: 'mauve',
    trim: 'snow',
    one: 'plum',
    two: 'teal',
    three: 'leaf',
    wood: 'birch',
    metal: 'gold',
  },
  star: { p: 'in_zoo_koala_tree', at: [-1.9, 0, 1.1] },
  size: [8.4, 6, 3.6],
  says: [
    'Shh.',
    'They’re not lazy. They’re charging.',
    'If two of them wake up at once we have to ring somebody.',
  ],
  more: [
    { p: 'in_giant', at: [-3.1, 0, -1.6], deg: 24, o: { of: 'greens', s: 3.2, i: 0 } },
    { p: 'in_rug', at: [1.1, 0, -0.2], o: { w: 3, d: 2.6, round: true, a: 'plum', b: 'lilac' } },
  ],
});
