import { piece } from '../../../../inside/furniture';
import { ball, cos, sin, soft, v } from '../../../../inside/shapes';
import { penguin } from '../../../kit/shelves/insideShop';
import { den, SIDES } from './_zoo';
import { half, rod, shiny } from './_town';

/** The freezer. It is the only bedroom in the building at a sensible temperature. */
export const freezer = piece({
  id: 'in_zoo_penguin_freezer',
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
          'There’s always one more at the back.',
          'It’s got four drawers and a sea view. Of peas.',
          'Who’s had the last fish finger? …All right. Who’s had the first?',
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
  },
});

export default den({
  id: 'zoo_penguin',
  name: 'The penguins, at home',
  who: 'penguin',
  floor: 'tiles',
  paint: {
    floor: 'ice',
    floor2: 'snow',
    wall: 'sky',
    wall2: 'pool',
    trim: 'snow',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
    wood: 'birch',
    metal: 'chrome',
  },
  star: { p: 'in_zoo_penguin_freezer', at: [-1.7, 0, 1.4], deg: 8 },
  says: [
    'One of them’s in charge. They won’t say which.',
    'We’re out of pebbles. There’s been a lot of weddings.',
  ],
  more: [
    { p: 'in_giant', at: [-3.4, 0, -1.4], deg: 30, o: { of: 'fish', s: 3.6, i: 0 } },
    { p: 'in_pallet', at: [-1.2, 0, -1.9], deg: 12, o: { n: 4, of: 'ice' } },
  ],
});
