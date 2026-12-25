import { piece } from '../../../../inside/furniture';
import { ball, cos, drum, pipe, sin, v } from '../../../../inside/shapes';
import { den, flamingo, SIDES } from './_zoo';
import { rod, shiny } from './_town';

/** Ballet practice. They are very good at the first half of it. */
export const barre = piece({
  id: 'in_zoo_flamingo_barre',
  name: 'Ballet, on one leg',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('oak', (t) => pipe(t, [v(-1.75, 0.78, 0.5), v(1.75, 0.78, 0.5)], 0.045, 8), shiny);
    m.part(
      'gold',
      (t) => {
        for (const x of [-1.7, 0, 1.7]) {
          rod(t, v(x, 0, 0.5), v(x, 0.78, 0.5), 0.035, 6);
          drum(t, x, 0.5, 0, 0.04, 0.16, 12, 0.012);
        }
      },
      shiny,
    );
    const N = 5;
    const x = (i: number) => (i - (N - 1) / 2) * 0.7;
    const DOWN = 3.9;
    m.toy(
      {
        name: 'corps de ballet',
        kind: 'once',
        secs: 8.4,
        sound: 'musicbox',
        then: [
          ...[1, 2, 3, 4].map((i): ['musicbox', number, number] => [
            'musicbox',
            i * 0.5,
            [0, 4, 7, 11, 12][i]!,
          ]),
          ['squeak', 3.0, 6],
          ...[0, 1, 2, 3, 4].map((i): ['thump', number, number] => [
            'thump',
            DOWN + 0.2 + i * 0.17,
            8 - i * 2,
          ]),
          ['honk', DOWN + 1.5, 6],
          ['giggle', DOWN + 2.4],
        ],
        says: [
          'And change legs! …One at a time! ONE AT A TIME!',
          'Lovely. Next week: the other foot.',
          'It’s called “Swan Lake”. We don’t talk about why.',
          'Nobody wobbled. The floor wobbled.',
        ],
      },
      () => {
        for (let i = 0; i < N; i++) {
          const change = 0.35 + i * 0.5;
          const c = i === 2 ? 'flamingo-' : 'flamingo';
          // (One after another, from the left, like a row of books.)
          m.cue({ after: DOWN + i * 0.17, lasts: 2.6 + i * 0.1 }, () =>
            m.move(
              {
                k: 'open',
                axis: [0, 0, 1],
                at: [x(i), 0, 0],
                by: -1.22 - (i === N - 1 ? 0.25 : 0),
                time: 0.22,
              },
              () =>
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [x(i), 0, 0], by: 0.03, every: 1.6, phase: i / N },
                  () => {
                    m.vanish(
                      [x(i), 0, 0],
                      () => m.at({ at: [x(i), 0, 0], scale: 1.18 }, () => flamingo(m, 1, c)),
                      { after: change, lasts: 6.5 - change, flat: true },
                    );
                    m.appear(
                      [x(i), 0, 0],
                      () => m.at({ at: [x(i), 0, 0], scale: 1.18 }, () => flamingo(m, -1, c)),
                      { after: change, lasts: 6.5 - change, flat: true },
                    );
                  },
                ),
            ),
          );
        }
        m.far(() => {
          for (let i = 0; i < 8; i++)
            m.passes(
              [0.9 * cos(i * 0.8), 0.3, 0.7 * sin(i * 0.8) - 0.3],
              () => m.part('flamingo', (t) => ball(t, 0.6, 0.6, 0, 0.05, 0.4, 6, 3), { casts: false }),
              { after: DOWN + 0.4 + i * 0.08, lasts: 1.3, up: 0.6 },
            );
        });
      },
    );
    for (const s of SIDES) m.solid(s * 0.9 - 0.85, s * 0.9 + 0.85, -0.3, 0.55, 1.2);
  },
});

export default den({
  id: 'zoo_flamingo',
  name: 'The flamingos, at home',
  who: 'flamingo',
  floor: 'parquet',
  paper: 'stripes',
  paint: {
    floor: 'honey',
    floor2: 'birch',
    wall: 'icing',
    wall2: 'blush',
    trim: 'snow',
    one: 'teal',
    two: 'plum',
    three: 'flamingo',
    wood: 'oak',
    metal: 'gold',
  },
  star: { p: 'in_zoo_flamingo_barre', at: [-1.9, 0, 1.2], deg: 6 },
  says: [
    'One leg’s for standing on. The other’s for best.',
    'We had a pelican in the chorus. Lovely voice. Terrible lifts.',
  ],
  more: [
    { p: 'in_drawers', wall: ['back', -2.9], o: { on: 'mirror', w: 1 } },
    { p: 'in_giant', at: [-3.3, 0, -1.6], deg: 20, o: { of: 'shoes', s: 2.6, i: 0 } },
  ],
});
