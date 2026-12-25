import { piece, size } from '../../../../inside/furniture';
import { ball, cos, dome, drum, pipe, sin, soft, v } from '../../../../inside/shapes';
import { beast, den, HEAD, mane, SIDES } from './_zoo';
import { half, rod, shiny } from './_town';

/** Behind the lions: the hairdresser's. It takes all day, and then it takes one second. */
export const dryer = piece({
  id: 'in_zoo_lion_dryer',
  name: 'Lion, under the dryer',
  shelf: 'show',
  zero: 'middle',
  params: { s: size('How big he is', 1.5, 1, 2, 0.05) },
  build(o, m) {
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.42, 0.42, 0.3, 0.46, -0.36, 0.4, 0.07);
        soft(t, -0.42, 0.42, 0.4, 1.1, 0.26, 0.46, 0.08);
      },
      half,
    );
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0.02, 0, 0.05, 0.36, 18, 0.02);
        drum(t, 0, 0.02, 0.05, 0.32, 0.07, 10);
        pipe(t, [v(0.62, 0, 0.42), v(0.62, 2.3, 0.42), v(0.5, 2.62, 0.35), v(0.16, 2.72, 0.12)], 0.035, 7);
        drum(t, 0.62, 0.42, 0, 0.05, 0.24, 14, 0.02);
      },
      shiny,
    );
    const at = (make: () => void) => m.at({ at: [0, 0.46, 0], scale: o.s }, make);
    m.toy(
      {
        name: 'dryer',
        kind: 'once',
        secs: 8.4,
        sound: 'click',
        then: [
          ['whirr', 0.3],
          ['whirr', 1.6, 4],
          ['pop', 2.9, -4],
          ['roar', 3.3, 10],
          ['giggle', 4.4],
          ['cheer', 5.2],
        ],
        says: [
          'Just a little off the… oh.',
          'That’s called volume. We’ve found all of it.',
          'He’s got a wedding on Saturday. He’s bringing the hair.',
          'He’s very happy with it. You can tell: he’s roaring in tune.',
        ],
      },
      () => {
        at(() => beast(m, 'lion', { sit: true, bare: true, arms: 'down' }));
        const hair = (k: number) => at(() => m.at({ at: HEAD }, () => mane(m, k)));
        m.vanish([0, 1.5, 0], () => hair(1), { after: 2.9, lasts: 4.4, flat: true });
        m.appear([0, 1.5, 0.1], () => hair(2.7), { after: 2.9, lasts: 4.4 });
        // The hood: down it comes, up it goes in a hurry.
        m.cue({ after: 0, lasts: 2.9 }, () =>
          m.move({ k: 'open', way: [0, -0.34, 0], time: 0.3 }, () =>
            m.move({ k: 'bob', way: [0, 0.015, 0], every: 0.12 }, () => {
              m.part('mint', (t) => dome(t, 0, 2.28, 0.02, 0.46, 0.5, 18, 6), shiny);
              m.part(
                'snow',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.28, 2.62, -0.2, 0.05, 1, 8, 5);
                },
                shiny,
              );
            }),
          ),
        );
        m.far(() => {
          for (let i = 0; i < 9; i++)
            m.passes(
              [cos(i * 0.7) * 1.1, 0.5 * sin(i * 2), -0.5],
              () => m.part('rust', (t) => ball(t, 0, 1.55, 0, 0.05, 1, 6, 4)),
              { after: 2.92, lasts: 0.7, up: 0.3 },
            );
        });
      },
    );
    // What it cost: a comb with a tooth or two left in it.
    m.part(
      'pool',
      (t) => {
        soft(t, 0.72, 1.22, 0, 0.045, -0.5, -0.4, 0.012);
        for (const i of [0, 1, 3, 7, 8])
          rod(t, v(0.75 + i * 0.055, 0.02, -0.5), v(0.75 + i * 0.055, 0.02, -0.68), 0.012, 4);
      },
      shiny,
    );
    m.solid(-0.46, 0.72, -0.45, 0.5, 1.6);
  },
});

export default den({
  id: 'zoo_lion',
  name: 'The lions, at home',
  who: 'lion',
  paint: {
    floor: 'honey',
    floor2: 'butter',
    wall: 'apricot',
    wall2: 'terracotta',
    trim: 'snow',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  star: { p: 'in_zoo_lion_dryer', at: [-1.6, 0, 1.2], deg: 8 },
  says: ['Twenty hours asleep, three on the hair, one on the rock.', 'The box? That’s the good chair.'],
  more: [{ p: 'in_rug', at: [-1.5, 0, 0.8], o: { w: 2.6, d: 2.2, round: true, a: 'teal', b: 'snow' } }],
});
