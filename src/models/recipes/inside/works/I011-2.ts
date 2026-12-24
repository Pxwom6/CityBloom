import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, lathe, p, type P2, pipe, sin, v, type V3 } from '../../../../inside/shapes';
import {
  around,
  bx,
  egg,
  eyes,
  flat,
  lit,
  loop,
  matt,
  patch,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  TAU,
} from './_shed';

/** The bicycle maker's: one wheel as tall as the room, and a hamster who runs the lights. */

/** A wheel in the plane you look at: rim, tyre, spokes and hub. */
function wheel(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  tyre = 'ink',
  rim = 'chrome',
  spokes = 10,
): void {
  m.part(tyre, (t) => loop(t, x, y, z, r, Math.max(0.02, r * 0.075), r > 1 ? 40 : 20, 6), satin);
  m.part(
    rim,
    (t) => {
      loop(t, x, y, z, r * 0.9, Math.max(0.01, r * 0.03), r > 1 ? 40 : 20, 4);
      plate(t, x, y, z, r * 0.09, r * 0.2, 9);
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * TAU;
        rod(
          t,
          v(x + cos(a) * r * 0.06, y + sin(a) * r * 0.06, z),
          v(x + cos(a) * r * 0.9, y + sin(a) * r * 0.9, z),
          Math.max(0.006, r * 0.01),
          3,
        );
      }
    },
    shiny,
  );
}

/** A bicycle side on, its back wheel at x 0 and its front one at `l`. */
function bicycle(
  m: RoomMaker,
  c: string,
  l: number,
  r: number,
  seats: number,
  saddle = 'cocoa',
  turning = false,
): void {
  const rolls = (x: number) =>
    turning
      ? m.move({ k: 'spin', axis: [0, 0, 1], at: [x, r, 0], rate: -0.5 }, () =>
          wheel(m, x, r, 0, r, 'ink', 'chrome', 8),
        )
      : wheel(m, x, r, 0, r, 'ink', 'chrome', 8);
  rolls(0);
  rolls(l);
  const step = l / (seats + 0.35);
  const top = r * 2.25;
  m.part(
    c,
    (t) => {
      const k = r * 0.075;
      rod(t, v(0, r, 0), v(step * 0.75, r * 0.95, 0), k, 6);
      rod(t, v(0, r, 0), v(step * 0.52, top * 0.93, 0), k, 6);
      for (let i = 0; i < seats; i++) {
        const x = step * (0.75 + i);
        rod(t, v(x, r * 0.95, 0), v(x - step * 0.23, top, 0), k * 1.15, 6);
        if (i < seats - 1) {
          rod(t, v(x, r * 0.95, 0), v(x + step, r * 0.95, 0), k, 6);
          rod(t, v(x - step * 0.21, top * 0.93, 0), v(x + step * 0.79, top * 0.93, 0), k, 6);
          rod(t, v(x, r * 0.95, 0), v(x + step * 0.79, top * 0.93, 0), k, 6);
        }
      }
      const last = step * (0.75 + seats - 1);
      rod(t, v(last, r * 0.95, 0), v(l - r * 0.42, top * 0.9, 0), k * 1.15, 6);
      rod(t, v(last - step * 0.21, top * 0.93, 0), v(l - r * 0.45, top * 0.98, 0), k * 1.1, 6);
      rod(t, v(l, r, 0), v(l - r * 0.5, top * 1.12, 0), k * 1.1, 6);
    },
    shiny,
  );
  m.part(
    saddle,
    (t) => {
      for (let i = 0; i < seats; i++)
        egg(t, step * (0.52 + i), top * 1.05, 0, r * 0.36, r * 0.12, r * 0.22, 9, 4);
    },
    satin,
  );
  m.part(
    'chrome',
    (t) => {
      for (let i = 0; i < seats; i++) {
        const x = i === seats - 1 ? l - r * 0.52 : step * (1.28 + i);
        const y = i === seats - 1 ? top * 1.14 : top * 1.12;
        if (i < seats - 1) rod(t, v(step * (1.52 + i) - step * 0.14, top * 0.95, 0), v(x, y, 0), r * 0.05, 4);
        rod(t, v(x, y, -r * 0.55), v(x, y, r * 0.55), r * 0.055, 5);
        loop(t, step * (0.75 + i), r * 0.95, -r * 0.09, r * 0.24, r * 0.035, 12, 4);
        rod(
          t,
          v(step * (0.75 + i) - r * 0.3, r * 1.15, -r * 0.16),
          v(step * (0.75 + i) + r * 0.3, r * 0.75, -r * 0.16),
          r * 0.05,
          4,
        );
      }
    },
    shiny,
  );
}

/** The big wheel, and the engine. */
export const big = piece({
  id: 'in_i011_2_big',
  name: 'Big wheel, with hamster',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { r: size('How big', 1.72, 1, 2.4, 0.02), on: yes('Running already', false) },
  build(o, m) {
    const r = o.r;
    const z = -0.62;
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES)
          for (const q of SIDES)
            rod(t, v(0, r + 0.14, z + q * 0.32), v(s * r * 0.55, 0, z + q * 0.42), 0.075, 7);
        bx(t, 0, 0, z, r * 1.3, 0.1, 1.05, 0.03);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, r + 0.14, z - 0.42), v(0, r + 0.14, z + 0.42), 0.1, 9);
      },
      shiny,
    );
    m.toy(
      {
        name: 'hamster',
        on: o.on,
        dusk: true,
        sound: 'whirr',
        says: [
          'Go on, Gerald!',
          'If he stops for a nut, we all go to bed.',
          'He’s done four thousand miles. He’s still here.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, r + 0.14, z], rate: 0.35 }, () => {
          wheel(m, 0, r + 0.14, z, r, 'ink', 'chrome', 14);
          // Rungs, for his feet.
          m.part('larch', (t) => {
            for (let i = 0; i < 28; i++) {
              const a = (i / 28) * TAU;
              rod(
                t,
                v(cos(a) * r * 0.86, r + 0.14 + sin(a) * r * 0.86, z - 0.26),
                v(cos(a) * r * 0.86, r + 0.14 + sin(a) * r * 0.86, z + 0.26),
                0.03,
                4,
              );
            }
          });
          for (const s of SIDES)
            m.part('sunflower', (t) => loop(t, 0, r + 0.14, z + s * 0.26, r * 0.87, 0.028, 40, 4), satin);
        });
        // The engine.
        m.at({ at: [0.05, 0.14 + r * 0.155, z], deg: -90, scale: 1.25 }, () =>
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.22 }, () => {
            m.part(
              'ginger',
              (t) => {
                egg(t, 0, 0.27, 0.05, 0.21, 0.21, 0.28, 12, 7);
                ball(t, 0, 0.42, -0.2, 0.165, 0.95, 12, 7);
                for (const s of SIDES) ball(t, s * 0.12, 0.56, -0.17, 0.05, 1, 7, 4);
              },
              { gloss: 0.15 },
            );
            m.part(
              'snow',
              (t) => {
                egg(t, 0, 0.2, 0.0, 0.16, 0.14, 0.22, 10, 5);
                for (const s of SIDES) ball(t, s * 0.07, 0.37, -0.32, 0.06, 0.95, 8, 5);
              },
              { gloss: 0.15 },
            );
            m.part('icing', (t) => {
              ball(t, 0, 0.41, -0.365, 0.02, 1, 5, 3);
              ball(t, 0, 0.27, 0.33, 0.035, 1, 5, 3);
            });
            eyes(m, 0, 0.47, -0.33, 0.07, 0.034);
            m.part(
              'tomato',
              (t) => lathe(t, [p(0.165, 0.5), p(0.172, 0.53), p(0.155, 0.565)], 14, 0, -0.19),
              matt,
            );
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.16, 0], by: 0.7, every: 0.2 }, () =>
              m.part('icing', (t) => {
                for (const s of SIDES)
                  for (const q of [-0.14, 0.16])
                    pipe(t, [v(s * 0.1, 0.14, q), v(s * 0.11, 0.0, q - 0.04)], [0.045, 0.04], 5);
              }),
            );
          }),
        );
        // The wire, and what he's paying for.
        m.lamp([0, 2.3, z - 1.4], 'bulb', 1.6, 6);
      },
    );
    // His ladder.
    m.part('birch', (t) => {
      const [a, b] = [v(-r * 0.95 - 0.35, 0.02, z - 0.55), v(-0.35, 0.42, z - 0.42)];
      for (const s of SIDES) rod(t, v(a[0], a[1], a[2] + s * 0.1), v(b[0], b[1], b[2] + s * 0.1), 0.022, 4);
      for (let i = 1; i < 8; i++) {
        const k = i / 8;
        rod(
          t,
          v(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k - 0.11),
          v(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + 0.11),
          0.016,
          4,
        );
      }
    });
    m.solid(-r * 0.8, r * 0.8, z - 0.5, 0, 2);
  },
});

/** Bulbs on a wire, which wait for the hamster. */
export const bulbs = piece({
  id: 'in_i011_2_bulbs',
  name: 'Bulbs on a wire',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 5, 1, 9, 0.1), sag: size('How far it sags', 0.35, 0, 1, 0.05) },
  build(o, m) {
    const n = Math.round(o.w / 0.6);
    const at = (i: number): V3 => {
      const k = (i / n) * 2 - 1;
      return v((k * o.w) / 2, -o.sag * (1 - k * k), -0.22);
    };
    m.part('ink', (t) =>
      pipe(
        t,
        Array.from({ length: n + 1 }, (_, i) => at(i)),
        0.014,
        4,
      ),
    );
    m.toy({ name: 'bulbs', dusk: true, on: true, sound: 'click', says: ['Thank you, Gerald.'] }, () => {
      const cs = ['bulb', 'neonyellow', 'flame', 'neonpink', 'screen'];
      for (let c = 0; c < 5; c++)
        m.part(
          cs[c]!,
          (t) => {
            for (let i = 0; i < n; i++)
              if (i % 5 === c) {
                const q = at(i + 0.5);
                ball(t, q[0], q[1] - 0.12, q[2], 0.085, 1.15, 9, 5);
              }
          },
          lit,
        );
      m.lamp([0, -o.sag - 0.2, -0.9], 'bulb', 1.1, 5);
    });
    m.part('ink', (t) => {
      for (let i = 0; i < n; i++) {
        const q = at(i + 0.5);
        drum(t, q[0], q[2], q[1] - 0.05, q[1] + 0.02, 0.035, 6, 0.005);
      }
    });
  },
});

/** One for the whole family. */
export const seven = piece({
  id: 'in_i011_2_seven',
  name: 'Bicycle for seven',
  shelf: 'show',
  zero: 'middle',
  params: { l: size('Length', 4.8, 2, 7, 0.1), seats: count('Seats', 7, 2, 9), c: skin('tomato', 'Frame') },
  build(o, m) {
    m.at({ at: [-o.l / 2, 0, 0] }, () => {
      bicycle(m, o.c, o.l, 0.42, o.seats, 'navy');
      const step = o.l / (o.seats + 0.35);
      const cs = ['tomato', 'marigold', 'sunflower', 'leaf', 'blue', 'plum', 'icing'];
      const notes = [0, 2, 4, 5, 7, 9, 11];
      const says = [
        'Ding!',
        'Ting!',
        'He does the steering.',
        'She does the ringing.',
        'This one’s for feet up.',
        'This one’s for sandwiches.',
        'Are we there yet?',
      ];
      for (let i = 0; i < o.seats; i++)
        m.toy(
          {
            name: 'bell',
            kind: 'once',
            secs: 0.8,
            sound: 'chime',
            note: notes[i % 7]!,
            says: [says[i % 7]!],
          },
          () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.2 }, () => {
              const x = i === o.seats - 1 ? o.l - 0.24 : step * (1.28 + i);
              m.part(
                cs[i % 7]!,
                (t) => {
                  ball(t, x, 1.13, -0.16, 0.075, 0.8, 10, 5);
                  egg(t, step * (0.52 + i), 1.035, 0, 0.16, 0.045, 0.1, 9, 4);
                },
                shiny,
              );
            }),
        );
      // Stand.
      m.part('steel', (t) => {
        for (const x of [o.l * 0.28, o.l * 0.72])
          for (const s of SIDES) rod(t, v(x, 0.42, 0), v(x, 0, s * 0.3), 0.025, 5);
      });
    });
    m.solid(-o.l / 2 - 0.35, o.l / 2 + 0.35, -0.22, 0.22, 1.1);
  },
});

/** The commission: for a snake. */
export const snake = piece({
  id: 'in_i011_2_snake',
  name: 'Bicycle for a snake',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('sunflower', (t) => bx(t, 0, 0, 0, 1.75, 0.24, 0.62, 0.05));
    m.part(
      'blue',
      (t) => {
        const way = Array.from({ length: 15 }, (_, i) =>
          v(-0.68 + (i / 14) * 1.3, 0.62 + sin(i * 1.12) * 0.1, 0),
        );
        pipe(t, way, 0.03, 6);
        rod(t, way[0]!, v(-0.68, 0.44, 0), 0.03, 5);
        rod(t, way[14]!, v(0.68, 0.44, 0), 0.03, 5);
        rod(t, way[14]!, v(0.56, 0.95, 0), 0.03, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'snake',
        kind: 'once',
        secs: 3,
        sound: 'bell',
        says: [
          '“Wheeee,” but with more s’s.',
          'No pedals. We asked. He was quite short about it.',
          '“Ssseat’s a bit narrow.”',
        ],
      },
      () => {
        for (const x of [-0.68, 0.68])
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, 0.42, 0], rate: -1.1 }, () =>
            wheel(m, x, 0.42, 0, 0.18, 'ink', 'chrome', 6),
          );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: 0.05, every: 0.6 }, () => {
          const way: V3[] = [];
          for (let i = 0; i <= 30; i++) {
            const k = i / 30;
            way.push(
              v(
                -0.62 + k * 1.1,
                0.72 + sin(i * 0.56 + 0.4) * 0.1 + (k > 0.85 ? (k - 0.85) * 2.2 : 0),
                cos(i * 1.25) * 0.09,
              ),
            );
          }
          m.part(
            'meadow',
            (t) =>
              pipe(
                t,
                way,
                way.map((_, i) => (i < 4 ? 0.02 + i * 0.013 : 0.066)),
                8,
              ),
            { gloss: 0.6 },
          );
          m.part(
            'sunflower',
            (t) => {
              for (let i = 6; i < 28; i += 4)
                ball(t, way[i]![0], way[i]![1] + 0.03, way[i]![2], 0.066, 0.95, 7, 4);
            },
            { gloss: 0.6 },
          );
          m.at({ at: [0.52, 1.17, 0], deg: -38 }, () => {
            m.part(
              'meadow',
              (t) => {
                ball(t, 0, 0, 0, 0.15, 0.85, 12, 7);
                egg(t, 0, -0.03, -0.1, 0.11, 0.075, 0.12, 9, 5);
              },
              { gloss: 0.6 },
            );
            eyes(m, 0, 0.055, -0.115, 0.075, 0.042);
            m.part('tomato', (t) => {
              rod(t, v(0, -0.05, -0.2), v(0, -0.07, -0.32), 0.009, 4);
              for (const s of SIDES) rod(t, v(0, -0.07, -0.32), v(s * 0.035, -0.07, -0.38), 0.008, 4);
            });
            m.part(
              'coral',
              (t) => lathe(t, [p(0.165, 0.05), p(0.165, 0.09), p(0.12, 0.17), p(0, 0.2)], 14),
              shiny,
            );
            m.part('snow', (t) =>
              around(5, (c, s) =>
                pipe(t, [v(c * 0.13, 0.1, s * 0.13), v(c * 0.06, 0.2, s * 0.06)], 0.022, 5),
              ),
            );
          });
        });
      },
    );
  },
});

/** A half-made one, up on the stand, wheel turning. */
export const stand = piece({
  id: 'in_i011_2_stand',
  name: 'On the stand',
  shelf: 'work',
  zero: 'middle',
  params: { c: skin('lagoon', 'Frame') },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        rod(t, v(0, 0, 0.12), v(0, 1.35, 0.12), 0.045, 7);
        around(3, (c, s) => rod(t, v(0, 0.1, 0.12), v(c * 0.45, 0.02, 0.12 + s * 0.45), 0.035, 5));
      },
      shiny,
    );
    m.toy(
      {
        name: 'bicycle',
        kind: 'once',
        secs: 3,
        sound: 'whirr',
        says: [
          'Tickatickatickaticka.',
          'It goes! It just doesn’t go anywhere.',
          'Brakes? Those are Thursday.',
        ],
      },
      () => m.at({ at: [-0.52, 0.62, 0], tip: 4 }, () => bicycle(m, o.c, 1.05, 0.33, 1, 'cocoa', true)),
    );
    m.place([-0.1, 0, -0.62], 'work', 'work', 180);
    m.solid(-0.6, 0.6, -0.25, 0.5, 1.5);
  },
});

/** Where people have been trying them out, indoors, though it says not to. */
export const tracks = piece({
  id: 'in_i011_2_tracks',
  name: 'Tyre tracks',
  shelf: 'rugs',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 6, 2, 10, 0.5), d: size('Depth', 1.6, 0.4, 4, 0.1) },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        for (const [k, off] of [
          [1, 0],
          [0.8, 0.25],
        ] as const)
          for (let i = 0; i < 60; i++) {
            const at = (q: number): P2 =>
              p((q / 60 - 0.5) * o.w, sin((q / 60) * TAU * 1.5 * k + off * 4) * o.d * 0.42 * k + off);
            const [a, b] = [at(i), at(i + 0.62)];
            const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
            const l = Math.sqrt(dx * dx + dz * dz) || 1;
            const [nx, nz] = [(-dz / l) * 0.035, (dx / l) * 0.035];
            patch(
              t,
              [
                p(a[0] + nx, a[1] + nz),
                p(b[0] + nx, b[1] + nz),
                p(b[0] - nx, b[1] - nz),
                p(a[0] - nx, a[1] - nz),
              ],
              0.006,
            );
          }
      },
      flat,
    );
  },
});

/** Wheels on the wall, small to large. */
export const wheels = piece({
  id: 'in_i011_2_wheels',
  name: 'Wheels, small to large',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 5, 2, 8), w: size('Width', 3, 1, 6, 0.1) },
  build(o, m) {
    let x = -o.w / 2;
    const total = Array.from({ length: o.n }, (_, i) => 0.16 + i * 0.075).reduce((a, b) => a + b * 2, 0);
    const cs = ['tomato', 'sunflower', 'lagoon', 'plum', 'ink', 'coral', 'blue', 'leaf'];
    for (let i = 0; i < o.n; i++) {
      const r = ((0.16 + i * 0.075) * o.w) / total;
      const cx = x + r;
      x += r * 2;
      m.toy(
        {
          name: 'wheel',
          kind: 'once',
          secs: 2.2,
          sound: 'whirr',
          says: [
            ['For a mouse.', 'For a cat. He won’t use it.', 'For a scooter.', 'Wheeeee.', 'For a big lad.'][
              i % 5
            ]!,
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [cx, 0, 0], rate: 0.9 }, () =>
            wheel(m, cx, 0, -0.1, r * 0.9, cs[i % 8]!, 'chrome', 8),
          ),
      );
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I011-2',
  name: 'Bicycle maker',
  w: 10.6,
  d: 6.5,
  h: 4,
  floor: 'concrete',
  paper: 'half',
  dim: 0.22,
  paint: {
    floor: 'mist',
    floor2: 'cream',
    wall: 'periwinkle',
    wall2: 'navy',
    trim: 'sunflower',
    wood: 'larch',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'Nobody feed Gerald. He gets heavy.',
    'Two wheels good. Seven saddles, better.',
    'The bill’s small. So’s his pay. It’s nuts.',
    'Who’s had my left pedal?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.6, w: 2.4, h: 2.7, style: 'roll', c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.4, w: 2, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'back', along: -3.9, w: 1.3, h: 1.4, up: 1.4 },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.5, h: 1.4, up: 1.3 },
  ],
  pieces: [
    { p: 'in_i011_2_big', wall: ['back', -1.75], o: { r: 1.75 } },
    { p: 'in_i011_2_tracks', at: [-0.4, 0, -1.7], deg: -4, o: { w: 7.5, d: 1.8 } },
    { p: 'in_i011_2_seven', at: [0.35, 0, -0.75], deg: 5, o: { l: 5.4 } },
    { p: 'in_i011_2_snake', at: [-3.7, 0, 0.75], deg: -14 },
    { p: 'in_i011_2_stand', at: [-1.35, 0, 1.75], deg: 6 },
    { p: 'in_i011_2_wheels', wall: ['back', 2.0, 2.45], o: { w: 4, n: 5 } },
    { p: 'in_i011_2_bulbs', wall: ['back', 1.6, 3.75], o: { w: 6.6 } },
    { p: 'in_i011_2_bulbs', wall: ['left', 0, 3.75], o: { w: 5.6, sag: 0.4 } },
    { p: 'in_workbench', wall: ['left', 0.4], o: { w: 1.9, skin: 'larch' } },
    { p: 'in_drawers', wall: ['back', 2.9], o: { w: 1.4, h: 0.85, skin: 'tomato', on: 'things' } },
    { p: 'in_pallet', at: [4.4, 0, -2.4], deg: 12, o: { n: 4, skin: 'larch' } },
    { p: 'in_doormat', at: [-2.6, 0, -2.85], o: { w: 1.6 } },
  ],
};
export default room;
