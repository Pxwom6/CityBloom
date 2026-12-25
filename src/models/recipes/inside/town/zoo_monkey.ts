import { piece } from '../../../../inside/furniture';
import { ball, bend, cos, drum, facing, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, HEAD, SIDES } from './_zoo';
import { bx, half, rod, shiny } from './_town';

/** Three wise monkeys: see nothing, hear nothing, say nothing. It holds until lunch. */
export const wise = piece({
  id: 'in_zoo_monkey_wise',
  name: 'Three wise monkeys',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('oak', (t) => pipe(t, [v(-1.7, 0.3, 0), v(1.7, 0.3, 0)], 0.3, 12), { gloss: 0.15 });
    m.part('birch', (t) => {
      for (const s of SIDES) pipe(t, [v(s * 1.69, 0.3, 0), v(s * 1.72, 0.3, 0)], 0.27, 12);
    });
    const S = 1.35;
    const X = [-1.1, 0, 1.1] as const;
    /** Hands over: 0 the eyes, 1 the ears, 2 the mouth. */
    const hands = (what: number) =>
      m.part('walnut', (t) => {
        const y = HEAD[1] + [0.05, 0.02, -0.09][what]!;
        for (const s of SIDES) {
          const to = what === 1 ? v(s * 0.225, y, -0.03) : v(s * (what ? 0.045 : 0.09), y, -0.225);
          pipe(t, bend([s * 0.13, 0.44, 0], [s * 0.36, 0.42, -0.14], to, 5), 0.05, 7);
          ball(t, to[0], to[1], to[2], 0.075, 0.9, 9, 5);
        }
      });
    const banana = () => {
      m.part(
        'sunflower',
        (t) =>
          pipe(
            t,
            bend([-0.14, 0.05, 0], [0, -0.09, 0], [0.15, 0.06, 0], 6),
            [0.02, 0.045, 0.055, 0.055, 0.05, 0.035, 0.015],
            7,
          ),
        half,
      );
      m.part('bark', (t) => ball(t, 0.155, 0.065, 0, 0.018, 1, 5, 3));
    };
    const LUNCH = 1.5;
    const SHAME = 4.9;
    m.toy(
      {
        name: 'wise monkeys',
        kind: 'once',
        secs: 7.4,
        sound: 'gong',
        then: [
          ['pop', LUNCH - 0.2],
          ['squeak', LUNCH + 0.1, 4],
          ['squeak', LUNCH + 0.3, 7],
          ['squeak', LUNCH + 0.5, 9],
          ['cheer', LUNCH + 0.8],
          ['honk', SHAME - 0.35],
          ['gong', SHAME + 0.4],
        ],
        says: [
          'See nothing. Hear nothing. Say noth— BANANAS!',
          'You saw nothing.',
          'They’ve been wise for nearly four minutes. It’s a record.',
          'Who had the fourth banana? Nobody saw. Nobody heard.',
        ],
      },
      () => {
        X.forEach((x, i) => {
          const at = (make: () => void) => m.at({ at: [x, 0.52, -0.02], scale: S }, make);
          // Wise.
          m.vanish([x, 0.6, 0], () => at(() => (beast(m, 'monkey', { sit: true, arms: 'none' }), hands(i))), {
            after: LUNCH + i * 0.12,
            lasts: SHAME - LUNCH,
            flat: true,
          });
          // Not wise.
          m.cue({ after: LUNCH + i * 0.12, lasts: SHAME - LUNCH }, () =>
            m.move({ k: 'show', at: [x, 0.6, 0], flat: true }, () =>
              m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.42, phase: i * 0.3 }, () =>
                at(() => {
                  beast(m, 'monkey', { sit: true, arms: 'up' });
                  m.at({ at: [0.33, 0.8, -0.06], deg: 20 }, banana);
                }),
              ),
            ),
          );
          m.far(() =>
            m.passes([0, -1.9, 0], () => m.at({ at: [x + 0.45, 3.35, -0.1], deg: 20, scale: S }, banana), {
              after: LUNCH - 0.3 + i * 0.12,
              lasts: 0.3,
            }),
          );
        });
        // The skins. They were never here.
        m.far(() => {
          for (let i = 0; i < 6; i++) {
            const [px, pz] = [X[i % 3]! + 0.5 * cos(i * 2), -0.9 - 0.25 * (i % 2)];
            const peel = () =>
              m.part(
                'sunflower',
                (t) => {
                  for (let k = 0; k < 4; k++)
                    facing(
                      t,
                      [
                        v(-0.03, 0.05, 0),
                        v(0.03, 0.05, 0),
                        v(0.17 * cos(k * 1.57 + i), 0.02, 0.17 * sin(k * 1.57 + i)),
                      ],
                      [0, 1, 0],
                    );
                  ball(t, 0, 0.05, 0, 0.035, 1, 5, 3);
                },
                { gloss: 0.2 },
              );
            const after = LUNCH + 1 + i * 0.35;
            m.passes([px - X[i % 3]!, -1.5, pz], () => m.at({ at: [X[i % 3]!, 1.52, 0] }, peel), {
              after,
              lasts: 0.45,
              up: 0.5,
            });
            m.appear([px, 0.02, pz], () => m.at({ at: [px, 0.02, pz] }, peel), {
              after: after + 0.45,
              lasts: 7.3 - after - 0.45,
              flat: true,
            });
          }
        });
      },
    );
    // A sign with one banana on it, for the visitors.
    m.part('snow', (t) => bx(t, 0, 0.12, -0.335, 0.62, 0.32, 0.03, 0.01), half);
    m.at({ at: [0, 0.28, -0.37], scale: 1.2 }, banana);
    m.part(
      'gunmetal',
      (t) => {
        for (const s of SIDES) rod(t, v(s * 0.26, 0.4, -0.36), v(s * 0.26, 0.4, -0.3), 0.015, 5);
        drum(t, 0, 0, 0, 0.02, 0.1, 6);
      },
      shiny,
    );
    m.solid(-1.72, 1.72, -0.36, 0.36, 1.6);
  },
});

export default den({
  id: 'zoo_monkey',
  name: 'The monkeys, at home',
  who: 'monkey',
  paper: 'stripes',
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'mint',
    wall2: 'leaf',
    trim: 'snow',
    one: 'tomato',
    two: 'blue',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  star: { p: 'in_zoo_monkey_wise', at: [-1.9, 0, 1.1], deg: 6 },
  size: [9, 6, 3.4],
  sofa: { at: [1.7, 0, -0.1], deg: 100 },
  says: ['Count your hats on the way out.', 'We had a chandelier. They had a chandelier.'],
  more: [
    { p: 'in_giant', at: [-3.6, 0, -1.6], deg: 24, o: { of: 'hats', s: 3, i: 0 } },
    { p: 'in_giant', at: [-2.9, 0, -2.1], deg: -30, o: { of: 'hats', s: 2.6, i: 2 } },
    { p: 'in_giant', at: [-3.9, 0, -0.9], deg: 70, o: { of: 'phones', s: 3, i: 0 } },
  ],
});
