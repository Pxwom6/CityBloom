import { piece } from '../../../../inside/furniture';
import { cos, facing, hoop, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, SIDES } from './_zoo';
import { TAU, half, rod, shiny } from './_town';

/** The tyre. It is for sitting in. It has never once been sat in for long. */
export const tyre = piece({
  id: 'in_zoo_panda_tyre',
  name: 'Tyre, and who falls out of it',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES) {
          rod(t, v(s * 1.05, 0, -0.45), v(s * 0.95, 2.5, 0), 0.06, 7);
          rod(t, v(s * 1.05, 0, 0.45), v(s * 0.95, 2.5, 0), 0.06, 7);
        }
        rod(t, v(-1.1, 2.5, 0), v(1.1, 2.5, 0), 0.065, 7);
      },
      shiny,
    );
    const Y = 0.85;
    const swung = (make: () => void) => m.at({ at: [0, Y, 0] }, make);
    const panda = (more = {}) =>
      m.at({ at: [0, -0.32, -0.02], scale: 1.2 }, () =>
        beast(m, 'panda', { sit: true, arms: 'up', ...more }),
      );
    const OFF = 3.15;
    m.toy(
      {
        name: 'tyre',
        kind: 'once',
        secs: 9.8,
        sound: 'creak',
        then: [
          ['whee', 0.5, -3],
          ['whee', 1.9, 2],
          ['boing', OFF],
          ['thump', OFF + 0.65, 2],
          ['thump', OFF + 1.1, -2],
          ['crash', OFF + 1.75],
          ['giggle', OFF + 3],
          ['boing', 8.2, 4],
        ],
        says: [
          'He’s fine. He does that.',
          'Nine out of ten. He lost a point for the vase.',
          'It’s not falling. It’s “arriving”.',
          'We’ve tried a softer floor. He likes this one.',
        ],
      },
      () => {
        m.cue({ after: 0.1, lasts: 5 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 2.5, 0], by: 0.42, every: 1.4 }, () => {
            m.part(
              'gunmetal',
              (t) => {
                const n = 20;
                pipe(
                  t,
                  Array.from({ length: n + 1 }, (_, i) =>
                    v(cos((i / n) * TAU) * 0.52, Y + 0.18 + sin((i / n) * TAU) * 0.52, 0),
                  ),
                  0.15,
                  9,
                );
              },
              { gloss: 0.05 },
            );
            m.part('oat', (t) => {
              rod(t, v(0, Y + 0.8, 0), v(0, 2.5, 0), 0.035, 6);
              hoop(t, 0, 2.42, 0, 0.08, 0.03, 10, 5);
            });
            m.vanish([0, Y, 0], () => swung(() => panda()), { after: OFF - 0.1, lasts: 5.2, flat: true });
          }),
        );
        m.far(() => {
          // Out he goes, over and over, right across the carpet.
          const roll = (
            from: readonly [number, number, number],
            way: [number, number, number],
            after: number,
            lasts: number,
            up: number,
          ) =>
            m.passes(
              way,
              () =>
                m.move(
                  { k: 'spin', axis: [1, 0, 0], at: [from[0], from[1] + 0.35, from[2]], rate: -1.3 },
                  () =>
                    m.at({ at: [...from], scale: 1.2 }, () => beast(m, 'panda', { sit: true, arms: 'up' })),
                ),
              { after, lasts, up },
            );
          roll([0, 0.75, -0.6], [0.1, -0.7, -0.85], OFF, 0.65, 0.5);
          roll([0.1, 0.05, -1.45], [0.35, 0, -0.75], OFF + 0.65, 0.5, 0.3);
          m.appear(
            [0.45, 0, -2.2],
            () =>
              m.at({ at: [0.45, 0.2, -2.35], tip: 84, deg: 24, scale: 1.2 }, () =>
                beast(m, 'panda', { arms: 'up' }),
              ),
            { after: OFF + 1.15, lasts: 3.4, flat: true },
          );
          m.passes(
            [-0.45, 0.55, 2.3],
            () => m.at({ at: [0.45, 0, -2.3], scale: 1.2 }, () => beast(m, 'panda', { arms: 'up' })),
            { after: OFF + 4.55, lasts: 0.55, up: 1.1 },
          );
        });
      },
    );
    m.part(
      'leaf',
      (t) => {
        // Lunch, all over the place.
        for (let i = 0; i < 9; i++) {
          const [x, z] = [1.35 + 0.35 * cos(i * 2.4), -0.3 + 0.4 * sin(i * 2.4)];
          rod(t, v(x, 0.03, z), v(x + 0.35 * cos(i), 0.05, z + 0.35 * sin(i)), 0.025, 5);
          facing(t, [v(x, 0.06, z), v(x + 0.1, 0.07, z + 0.05), v(x + 0.05, 0.06, z + 0.14)], [0, 1, 0]);
        }
      },
      half,
    );
    for (const s of SIDES) m.solid(s * 1.05 - 0.12, s * 1.05 + 0.12, -0.5, 0.5, 2.4);
  },
});

export default den({
  id: 'zoo_panda',
  name: 'The pandas, at home',
  who: 'panda',
  paint: {
    floor: 'oat',
    floor2: 'birch',
    wall: 'mint',
    wall2: 'leaf',
    trim: 'snow',
    one: 'tomato',
    two: 'poppy',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  star: { p: 'in_zoo_panda_tyre', at: [-1.9, 0, 1.3], deg: 4 },
  size: [8.8, 6.6, 3.2],
  window: 'round',
  says: ['Fourteen hours of lunch. Then supper.', 'We’ve stopped mending the vase.'],
  more: [
    { p: 'in_plant', at: [-3.7, 0, 2.6] },
    { p: 'in_plant', at: [0.2, 0, 2.7] },
  ],
});
