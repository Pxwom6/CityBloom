import { piece } from '../../../../inside/furniture';
import { ball, bend, cos, facing, pipe, sin, v } from '../../../../inside/shapes';
import { beast, den, HEAD, SIDES } from './_zoo';
import { bx, egg, flat, half, lit, rod, shiny } from './_town';

/** The start line. He has been practising the start. */
export const race = piece({
  id: 'in_zoo_turtle_race',
  name: 'On your marks',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const L = 1.9;
    m.part(
      'tomato',
      (t) => facing(t, [v(-L, 0.02, -0.5), v(L, 0.02, -0.5), v(L, 0.02, 0.5), v(-L, 0.02, 0.5)], [0, 1, 0]),
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (const z of [-0.46, 0.46])
          facing(
            t,
            [
              v(-L, 0.026, z - 0.025),
              v(L, 0.026, z - 0.025),
              v(L, 0.026, z + 0.025),
              v(-L, 0.026, z + 0.025),
            ],
            [0, 1, 0],
          );
        for (let i = 0; i < 10; i++) {
          const [a, z] = [i % 2, -0.5 + Math.floor(i / 2) * 0.2];
          facing(
            t,
            [
              v(-L + 0.25 + a * 0.12, 0.028, z + a * 0.1),
              v(-L + 0.37 + a * 0.12, 0.028, z + a * 0.1),
              v(-L + 0.37 + a * 0.12, 0.028, z + 0.1 + a * 0.1),
              v(-L + 0.25 + a * 0.12, 0.028, z + 0.1 + a * 0.1),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        for (const s of SIDES) rod(t, v(-L + 0.4, 0, s * 0.62), v(-L + 0.4, 1.75, s * 0.62), 0.045, 7);
        bx(t, -L + 0.4, 1.55, 0, 0.08, 0.32, 1.4, 0.02);
      },
      half,
    );
    // The lights, at the start.
    m.part(
      'ink',
      (t) => {
        rod(t, v(L - 0.4, 0, 0.72), v(L - 0.4, 0.9, 0.72), 0.03, 6);
        bx(t, L - 0.4, 0.85, 0.72, 0.24, 0.66, 0.16, 0.03);
      },
      shiny,
    );
    const lamp = (i: number) => (t: Parameters<typeof ball>[0]) =>
      ball(t, L - 0.4, 1.37 - i * 0.2, 0.63, 0.075, 1, 9, 6);
    ['tomato', 'marigold', 'leaf'].forEach((c, i) => m.part(`${c}-`, lamp(i), shiny));
    const START = L - 0.55;
    const END = -L + 0.1;
    const go = 5.2;
    const racer = () =>
      m.at({ deg: 90, scale: 1.25 }, () => {
        beast(m, 'turtle', { arms: 'front' });
        m.at({ at: HEAD }, () => {
          m.part('tomato', (t) => egg(t, 0, 0.09, 0.02, 0.23, 0.17, 0.23, 14, 7), shiny);
          m.part('snow', (t) => bx(t, 0, 0.1, 0.0, 0.07, 0.17, 0.44, 0.02), shiny);
        });
        m.part(
          'gold',
          (t) => {
            for (const s of SIDES)
              pipe(t, [v(s * 0.16, 0.24, 0.24), v(s * 0.16, 0.24, 0.52)], [0.06, 0.09], 8);
          },
          shiny,
        );
      });
    m.toy(
      {
        name: 'starting lights',
        kind: 'once',
        secs: 12,
        sound: 'click',
        then: [
          ['beep', 0.5, -5],
          ['beep', 1.3, -5],
          ['beep', 2.1, 7],
          ['snore', 2.9, 6],
          ['roar', go - 0.1, 5],
          ['whee', go],
          ['thump', go + 0.45],
          ['cheer', go + 0.9],
          ['musicbox', go + 1.8],
        ],
        says: [
          'And they’re off! …And he’s… off! …Any minute.',
          'He was never slow. He was being polite.',
          'New record! Beat the hare. The hare’s having a sit down.',
          'It’s all in the wax.',
        ],
      },
      () => {
        for (const [i, at] of [0.5, 1.3, 2.1].entries())
          m.cue({ after: at, lasts: i === 2 ? 4 : 0.8 }, () =>
            m.move({ k: 'show', at: [L - 0.4, 1.37 - i * 0.2, 0.63], flat: true }, () =>
              m.part(
                ['tomato', 'marigold', 'leaf'][i]!,
                (t) => ball(t, L - 0.4, 1.37 - i * 0.2, 0.625, 0.088, 1, 9, 6),
                lit,
              ),
            ),
          );
        m.vanish([START, 0, 0], () => m.at({ at: [START, 0, 0] }, racer), {
          after: go,
          lasts: 5.9,
          flat: true,
        });
        m.far(() => {
          m.passes([END - START, 0, 0], () => m.at({ at: [START, 0, 0] }, racer), { after: go, lasts: 0.4 });
          m.appear([END, 0, 0], () => m.at({ at: [END, 0, 0] }, racer), {
            after: go + 0.4,
            lasts: 3.2,
            flat: true,
          });
          // And back, at his own pace.
          m.passes([START - END, 0, 0], () => m.at({ at: [END, 0, 0], deg: 180 }, racer), {
            after: go + 3.6,
            lasts: 2.3,
          });
          for (let i = 0; i < 12; i++) {
            const x = START + 0.3 - i * 0.24;
            m.passes(
              [0.35, 0.3, 0.3 * sin(i * 2)],
              () =>
                m.part(
                  i < 4 ? 'marigold' : 'snow',
                  (t) => ball(t, x, 0.25, 0, 0.13 + 0.03 * (i % 3), 0.9, 7, 5),
                  { casts: false, glow: i < 4 ? 0.6 : 0.1 },
                ),
              { after: go + i * 0.03, lasts: 0.9 },
            );
          }
          for (let i = 0; i < 14; i++)
            m.passes(
              [0.8 * cos(i * 2.4), -1.4, 0.8 * sin(i * 2.4)],
              () =>
                m.part(
                  ['sunflower', 'pool', 'flamingo', 'leaf'][i % 4]!,
                  (t) => bx(t, END + 0.2, 1.7, 0, 0.07, 0.02, 0.05, 0.004),
                  { casts: false },
                ),
              { after: go + 0.7 + (i % 5) * 0.12, lasts: 1.5, up: 0.7 },
            );
        });
      },
    );
    m.part(
      'gold',
      (t) =>
        pipe(t, bend([-L - 0.05, 0.35, 0.95], [-L - 0.05, 0.02, 0.95], [-L + 0.02, 0.35, 0.95], 3), 0.02, 5),
      shiny,
    );
    m.solid(START - 0.35, START + 0.4, -0.35, 0.35, 1.2);
    m.solid(L - 0.55, L - 0.25, 0.6, 0.84, 1.5);
  },
});

export default den({
  id: 'zoo_turtle',
  name: 'The turtles, at home',
  who: 'turtle',
  floor: 'concrete',
  paint: {
    floor: 'sand',
    floor2: 'oat',
    wall: 'aqua',
    wall2: 'teal',
    trim: 'snow',
    one: 'marigold',
    two: 'leaf',
    three: 'tomato',
    wood: 'larch',
    metal: 'chrome',
  },
  star: { p: 'in_zoo_turtle_race', at: [-1.9, 0, 1.3], deg: 4 },
  says: ['The judges are still looking at the photograph.', 'Every room in the house is his house.'],
  more: [
    { p: 'in_giant', at: [-3.5, 0, -1.6], deg: 24, o: { of: 'greens', s: 3.4, i: 0 } },
    { p: 'in_drawers', wall: ['back', -3.4], o: {} },
  ],
});
