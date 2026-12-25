import { piece } from '../../../../inside/furniture';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { den, giraffeBody, giraffeNeck, SIDES } from './_zoo';
import { bx, half, rod, shiny } from './_town';

/** The tall one, in the low room. He can see your house from here. */
export const tall = piece({
  id: 'in_zoo_giraffe_tall',
  name: 'Giraffe, having a look',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const S = 1.5;
    m.part(
      'leaf',
      (t) => {
        soft(t, -0.5, 0.5, 0.1, 0.42, -0.42, 0.42, 0.08);
        soft(t, -0.5, 0.5, 0.3, 1.02, 0.28, 0.5, 0.09);
        for (const s of SIDES) soft(t, s * 0.52 - 0.1, s * 0.52 + 0.1, 0.1, 0.64, -0.44, 0.42, 0.07);
      },
      { gloss: 0.08 },
    );
    const at = (make: () => void) => m.at({ at: [0, 0.4, 0.02], scale: S }, make);
    at(() => giraffeBody(m, true));
    const TOP = 2.5;
    const DOWN = 6.2;
    m.toy(
      {
        name: 'giraffe',
        kind: 'once',
        secs: 10.4,
        sound: 'creak',
        note: 4,
        then: [
          ['whirr', 0.4, 3],
          ['pop', 1.5, 5],
          ['tweet', TOP + 0.4],
          ['tweet', TOP + 1.4, 3],
          ['whirr', DOWN, -3],
          ['thump', DOWN + 0.9],
          ['tweet', DOWN + 1.6, 5],
          ['giggle', DOWN + 2.4],
        ],
        says: [
          '“What can you see?” “Wednesday.”',
          'It’s raining on the top half. It’s lovely down here.',
          'He says the neighbours are having pancakes.',
          'He’s brought somebody back. Budge up.',
        ],
      },
      () => {
        // Up in three goes, out at the top, and down with a lodger.
        const goes: [number, number][] = [
          [0.3, 0.5],
          [1.4, 0.8],
          [2.2, 1.3],
        ];
        let head = () => {
          at(() => giraffeNeck(m, 1.75));
          // A scarf, which was supposed to be long enough.
          m.part('tomato', (t) => {
            for (const y of [1.55, 1.68, 1.81])
              lathe(
                t,
                [p(0.15, y), p(0.19, y + 0.06), p(0.15, y + 0.12), p(0.09, y + 0.06), p(0.15, y)],
                12,
                0,
                0.03,
              );
            bx(t, 0.16, 1.02, -0.08, 0.15, 0.55, 0.05, 0.02);
          });
        };
        for (const [after, up] of goes) {
          const inner = head;
          head = () =>
            m.cue({ after, lasts: DOWN + (2.2 - after) * 0.25 - after }, () =>
              m.move({ k: 'open', way: [0, up, 0], time: 0.35 }, inner),
            );
        }
        m.far(head);
        m.part('sunflower', (t) => pipe(t, [v(0, 1.0, 0.05), v(0, 1.3, 0.05)], [0.16, 0.13], 10), {
          gloss: 0.15,
        });
        // The nest, and who is in it.
        const nest = () => {
          m.part('crust', (t) => {
            lathe(t, [p(0, 2.86), p(0.2, 2.88), p(0.3, 3.04), p(0.22, 3.05), p(0, 2.95)], 13, 0, 0.0);
            for (let i = 0; i < 14; i++)
              rod(
                t,
                v(cos(i) * 0.26, 2.95 + (i % 3) * 0.03, sin(i) * 0.26),
                v(cos(i + 0.9) * 0.36, 3.0 + (i % 2) * 0.05, sin(i + 0.9) * 0.36),
                0.012,
                3,
              );
          });
          m.part(
            'pool',
            (t) => {
              ball(t, 0, 3.12, 0, 0.13, 0.95, 10, 6);
              ball(t, 0, 3.27, -0.06, 0.09, 1, 9, 6);
            },
            half,
          );
          m.part('marigold', (t) => lathe(t, [p(0.03, 0), p(0, 0.08)], 5, 0, 0));
          m.part('ink', (t) => {
            for (const s of SIDES) ball(t, s * 0.04, 3.3, -0.135, 0.014, 1.1, 5, 3);
          });
        };
        m.far(() => {
          m.cue({ after: DOWN + 0.35, lasts: 3.6 }, () =>
            m.move({ k: 'show', at: [0, 2.9, 0], flat: true }, () =>
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.6 }, nest),
            ),
          );
          // What it is like up there.
          for (let i = 0; i < 6; i++)
            m.passes(
              [0.5 * cos(i * 1.05), -0.9, 0.4 * sin(i * 1.05)],
              () =>
                m.part('snow', (t) => ball(t, 0.5 * cos(i * 2), 3.7, 0.3 * sin(i * 2), 0.09, 0.7, 6, 4), {
                  gloss: 0,
                  casts: false,
                }),
              { after: 2.5 + i * 0.35, lasts: 1.4 },
            );
        });
      },
    );
    // The door to the garden is a hatch, for him. Here is the long pole for it.
    m.part(
      'oak',
      (t) => {
        rod(t, v(0.95, 0, 0.4), v(1.02, 2.4, 0.62), 0.025, 6);
        drum(t, 1.02, 0.62, 2.36, 2.44, 0.06, 8, 0.01);
      },
      shiny,
    );
    m.solid(-0.62, 0.62, -0.45, 0.52, 1.6);
  },
});

export default den({
  id: 'zoo_giraffe',
  name: 'The giraffes, at home',
  who: 'giraffe',
  paint: {
    floor: 'birch',
    floor2: 'honey',
    wall: 'periwinkle',
    wall2: 'blue',
    trim: 'snow',
    one: 'flamingo',
    two: 'marigold',
    three: 'tomato',
    wood: 'walnut',
    metal: 'gold',
  },
  star: { p: 'in_zoo_giraffe_tall', at: [-1.9, 0, 1.0], deg: 6 },
  size: [8.6, 6, 3.2],
  window: 'flat',
  says: ['The ceiling’s on order.', 'He’s got a sore throat. We’re on the ninth lozenge.'],
  more: [
    { p: 'in_giant', at: [-3.3, 0, -1.6], deg: 24, o: { of: 'jumpers', s: 3, i: 0 } },
    { p: 'in_plant', at: [-3.8, 0, 2.5] },
  ],
});
