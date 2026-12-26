import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  outward,
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  type P2,
  pipe,
  round,
  sin,
  soft,
  star,
  type Tris,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  bx,
  egg,
  eyes,
  flat,
  glass,
  lit,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  TAU,
  warp,
} from './_shed';

/** The spectacles lab: a wall you can't quite make out, till the lens comes by. */

const oval = (n: number, rx: number, ry: number, x = 0, y = 0): P2[] =>
  Array.from({ length: n }, (_, i) => p(x + cos((i / n) * TAU) * rx, y + sin((i / n) * TAU) * ry));
const sheet = (t: Tris, q: readonly P2[], z: number): void =>
  facing(
    t,
    q.map(([x, y]) => v(x, y, z)),
    [0, 0, -1],
  );

/** The seaside, out of focus; and the lens which puts that right. */
export const blur = piece({
  id: 'in_i021_blur',
  name: 'Blurred wall, and its lens',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 5.6, 3, 8, 0.1),
    h: size('Height', 2.4, 1.5, 3.5, 0.05),
    at: size('The lens stops at', -0.2, -3, 3, 0.1),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part('navy', (t) => soft(t, -w - 0.08, w + 0.08, -0.08, h + 0.08, -0.05, 0, 0.03), satin);
    // Out of focus: everything twice as big as it is, and none of it with an edge.
    const mix = (a: number[], b: number[], k: number): `#${string}` =>
      `#${a
        .map((q, i) =>
          Math.round(q + (b[i]! - q) * k)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    const [sky, haze, sea, sand] = [
      [143, 210, 250],
      [214, 236, 246],
      [58, 160, 222],
      [246, 220, 160],
    ];
    const shade = (k: number): `#${string}` =>
      k < 0.24
        ? mix(sand, sand, 0)
        : k < 0.4
          ? mix(sand, sea, (k - 0.24) / 0.16)
          : k < 0.5
            ? mix(sea, sea, 0)
            : k < 0.64
              ? mix(sea, haze, (k - 0.5) / 0.14)
              : mix(haze, sky, (k - 0.64) / 0.36);
    for (let i = 0; i < 18; i++)
      m.part(
        shade((i + 0.5) / 18),
        (t) =>
          sheet(
            t,
            [p(-w, (i * h) / 18), p(w, (i * h) / 18), p(w, ((i + 1) * h) / 18), p(-w, ((i + 1) * h) / 18)],
            -0.056,
          ),
        { gloss: 0, casts: false, crease: 0 },
      );
    const smear = (c: string, q: [number, number, number, number][], z: number): void => {
      for (let k = 0; k < 4; k++)
        m.part(
          c,
          (t) => {
            for (const [x, y, rx, ry] of q) {
              const pts = oval(16, rx * (1.15 - k * 0.24), ry * (1.15 - k * 0.24), x, y).map(([a, b]) =>
                p(Math.max(-w, Math.min(w, a)), Math.max(0, Math.min(h, b))),
              );
              sheet(t, pts, z - k * 0.002);
            }
          },
          { clear: true, gloss: 0, casts: false },
        );
    };
    smear(
      'snow',
      [
        [-1.7, h * 0.84, 0.8, 0.22],
        [1.0, h * 0.62, 0.45, 0.3],
      ],
      -0.06,
    );
    smear('sunflower', [[2.0, h * 0.78, 0.5, 0.42]], -0.07);
    smear(
      'tomato',
      [
        [-1.35, 0.5, 0.62, 0.4],
        [1.0, 1.02, 0.55, 0.2],
      ],
      -0.08,
    );
    smear('leaf', [[-2.4, 0.85, 0.35, 0.6]], -0.09);
    smear('plum', [[2.1, 0.42, 0.42, 0.26]], -0.1);
    // The rail the lens runs on.
    m.part(
      'chrome',
      (t) => {
        rod(t, v(-w - 0.1, h + 0.28, -0.32), v(w + 0.1, h + 0.28, -0.32), 0.035, 7);
        for (const s of SIDES) rod(t, v(s * w, h + 0.28, -0.32), v(s * w, h + 0.28, 0), 0.03, 5);
      },
      shiny,
    );
    const r = h * 0.42;
    const [cx, cy] = [o.at, h * 0.46];
    const from = w - r * 0.9 - cx;
    m.toy(
      {
        name: 'lens',
        kind: 'once',
        secs: 4.6,
        sound: 'slide',
        says: [
          'OH! It’s the SEASIDE!',
          'Is that a deckchair or a horse? …Deckchair.',
          'I’ve worked here nine years. I thought it was soup.',
          'Better like this… or like this?',
        ],
      },
      () => {
        m.move({ k: 'open', way: [-from, 0, 0], time: 0.9 }, () => {
          const x = cx + from;
          m.part(
            'tomato',
            (t) => {
              loop(t, x, cy, -0.3, r * 1.05, 0.075, 34, 7);
              rod(t, v(x, cy + r, -0.3), v(x, h + 0.28, -0.32), 0.045, 6);
              bx(t, x, h + 0.2, -0.32, 0.4, 0.16, 0.16, 0.03);
            },
            shiny,
          );
          m.part('ice', (t) => plate(t, x, cy, -0.3, r, 0.02, 30), glass);
        });
        appears(m, [cx, cy, -0.12], () => {
          const cutTo = (q: P2[]): P2[] =>
            q.map(([x, y]) => {
              const [dx, dy] = [x - cx, y - cy];
              const l = Math.sqrt(dx * dx + dy * dy);
              return l > r ? p(cx + (dx / l) * r, cy + (dy / l) * r) : p(x, y);
            });
          const band = (c: string, y0: number, y1: number, z: number): void =>
            m.part(
              c,
              (t) => {
                const q: P2[] = [];
                for (let i = 0; i <= 10; i++) {
                  const y = y0 + ((y1 - y0) * i) / 10;
                  q.push(p(cx + Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))), y));
                }
                for (let i = 10; i >= 0; i--) {
                  const y = y0 + ((y1 - y0) * i) / 10;
                  q.push(p(cx - Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))), y));
                }
                sheet(t, q, z);
              },
              { gloss: 0.3, casts: false, glow: 0.12 },
            );
          band('screen', cy - r, cy + r, -0.11);
          band('pool', cy - r, cy + r * 0.05, -0.115);
          band('sand', cy - r, cy - r * 0.35, -0.12);
          m.part('sunflower', (t) => sheet(t, oval(18, 0.18, 0.18, cx + r * 0.45, cy + r * 0.55), -0.125), {
            gloss: 0.3,
            casts: false,
            glow: 0.4,
          });
          m.part(
            'snow',
            (t) => {
              sheet(
                t,
                cutTo([p(cx - 0.36, cy + 0.1), p(cx - 0.08, cy + 0.1), p(cx - 0.08, cy + 0.62)]),
                -0.13,
              );
              sheet(t, [p(cx - 0.02, cy + 0.12), p(cx + 0.22, cy + 0.12), p(cx - 0.02, cy + 0.5)], -0.13);
              sheet(t, oval(10, 0.12, 0.05, cx - r * 0.5, cy + r * 0.5), -0.13);
            },
            { gloss: 0.3, casts: false },
          );
          m.part(
            'tomato',
            (t) => {
              sheet(
                t,
                [
                  p(cx - 0.42, cy + 0.07),
                  p(cx + 0.3, cy + 0.07),
                  p(cx + 0.18, cy - 0.07),
                  p(cx - 0.3, cy - 0.07),
                ],
                -0.13,
              );
              sheet(
                t,
                [
                  p(cx - 0.75, cy - 0.38),
                  p(cx - 0.12, cy - 0.38),
                  p(cx - 0.24, cy - 0.17),
                  p(cx - 0.43, cy - 0.1),
                  p(cx - 0.63, cy - 0.17),
                ],
                -0.135,
              );
            },
            { gloss: 0.3, casts: false },
          );
          m.part(
            'snow',
            (t) => {
              sheet(t, [p(cx - 0.52, cy - 0.38), p(cx - 0.35, cy - 0.38), p(cx - 0.43, cy - 0.1)], -0.138);
            },
            { gloss: 0.3, casts: false },
          );
          m.part(
            'walnut',
            (t) =>
              sheet(
                t,
                [
                  p(cx - 0.45, cy - 0.7),
                  p(cx - 0.42, cy - 0.7),
                  p(cx - 0.42, cy - 0.36),
                  p(cx - 0.45, cy - 0.36),
                ],
                -0.133,
              ),
            flat,
          );
          // A crab, waving. He's been waving for years.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [cx + 0.3, cy - 0.62, 0], by: 0.16, every: 0.5 }, () =>
            m.part(
              'coral',
              (t) => {
                sheet(t, oval(14, 0.17, 0.11, cx + 0.3, cy - 0.56), -0.14);
                for (const s of SIDES) {
                  sheet(t, oval(9, 0.06, 0.07, cx + 0.3 + s * 0.24, cy - 0.38), -0.14);
                  sheet(
                    t,
                    [
                      p(cx + 0.3 + s * 0.13, cy - 0.53),
                      p(cx + 0.3 + s * 0.25, cy - 0.44),
                      p(cx + 0.3 + s * 0.21, cy - 0.41),
                      p(cx + 0.3 + s * 0.1, cy - 0.49),
                    ],
                    -0.14,
                  );
                }
              },
              { gloss: 0.3, casts: false },
            ),
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) sheet(t, oval(7, 0.02, 0.025, cx + 0.3 + s * 0.05, cy - 0.54), -0.145);
            },
            flat,
          );
        });
      },
    );
  },
});

/** The customers: a spider (eight), a snail (on stalks), and a potato, who has never seen so well. */
export const customers = piece({
  id: 'in_i021_customers',
  name: 'Customer',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { who: pick('Who', ['spider', 'snail', 'potato'], 'spider'), c: skin('plum', 'Plinth') },
  build(o, m) {
    m.part(
      o.c,
      (t) => {
        drum(t, 0, 0, 0, 0.55, 0.42, 18, 0.05);
        drum(t, 0, 0, 0.52, 0.62, 0.52, 18, 0.03);
      },
      satin,
    );
    const specs = (list: [number, number, number, number][], c: string): void => {
      m.part(
        c,
        (t) => {
          for (const [x, y, z, r] of list) loop(t, x, y, z, r, r * 0.16, 14, 5);
        },
        shiny,
      );
      m.part(
        'ice',
        (t) => {
          for (const [x, y, z, r] of list) plate(t, x, y, z, r, 0.01, 12);
        },
        glass,
      );
    };
    if (o.who === 'spider')
      m.toy(
        {
          name: 'spider',
          kind: 'once',
          secs: 2.8,
          sound: 'squeak',
          says: [
            '“One or two? Three or four? Five or six…”',
            'Eight lenses. Buy four pairs, still pay for four pairs.',
            '“I can see my HOUSE from here. All of it.”',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.8 }, () => {
            m.part(
              'dusk',
              (t) => {
                ball(t, 0, 1.12, 0.28, 0.32, 0.92, 13, 8);
                ball(t, 0, 1.12, -0.1, 0.26, 0.95, 13, 8);
                for (const s of SIDES)
                  for (let i = 0; i < 4; i++) {
                    const a = -0.75 + i * 0.5;
                    pipe(
                      t,
                      [v(s * 0.2, 1.08, a * 0.2), v(s * 0.55, 1.36, a * 0.55), v(s * 0.66, 0.64, a * 0.75)],
                      [0.035, 0.03, 0.022],
                      5,
                    );
                  }
              },
              { gloss: 0.3 },
            );
            const at: [number, number, number, number][] = [];
            for (const s of SIDES)
              at.push(
                [s * 0.085, 1.13, -0.36, 0.08],
                [s * 0.225, 1.16, -0.28, 0.062],
                [s * 0.065, 1.27, -0.31, 0.055],
                [s * 0.18, 1.3, -0.23, 0.05],
              );
            m.part(
              'snow',
              (t) => {
                for (const [x, y, z, r] of at) ball(t, x, y, z + 0.035, r * 0.75, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const [x, y, z, r] of at) ball(t, x, y, z + 0.005, r * 0.36, 1, 6, 3);
              },
              shiny,
            );
            specs(
              at.map(([x, y, z, r]) => [x, y, z - 0.03, r]),
              'tomato',
            );
            smile(m, 0, 0.98, -0.34, 0.12, 0.012, 'snow');
          }),
      );
    else if (o.who === 'snail')
      m.toy(
        {
          name: 'snail',
          kind: 'once',
          secs: 3,
          sound: 'boing',
          says: [
            '“Long distance, please. I’m planning a trip.” (To there.)',
            'They stay on if he doesn’t rush. He doesn’t rush.',
            '“Oh! That’s what lettuce looks like.”',
          ],
        },
        () =>
          m.at({ at: [0, 0.62, 0], deg: -28 }, () => {
            m.part(
              'biscuit',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.04, 0.55), v(0, 0.09, 0.25), v(0, 0.1, -0.12), v(0, 0.14, -0.32), v(0, 0.42, -0.4)],
                  [0.02, 0.11, 0.13, 0.13, 0.12],
                  10,
                ),
              satin,
            );
            m.at({ at: [0, 0.4, 0.12], deg: 90 }, () => {
              m.part('rose', (t) => board(t, round(20, 0.33), -0.15, 0.3, 0.09), satin);
              m.part('snow', (t) => {
                for (const s of SIDES)
                  pipe(
                    t,
                    Array.from({ length: 20 }, (_, i) =>
                      v(cos(i * 0.7) * (0.03 + i * 0.0135), sin(i * 0.7) * (0.03 + i * 0.0135), s * 0.155),
                    ),
                    0.017,
                    4,
                  );
              });
            });
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, -0.4], by: 0.14, every: 0.7 }, () => {
              m.part(
                'biscuit',
                (t) => {
                  for (const s of SIDES) rod(t, v(s * 0.05, 0.48, -0.4), v(s * 0.13, 0.86, -0.42), 0.03, 6);
                },
                satin,
              );
              eyes(m, 0, 0.92, -0.42, 0.135, 0.085);
              specs(
                [
                  [-0.135, 0.92, -0.53, 0.115],
                  [0.135, 0.92, -0.53, 0.115],
                ],
                'teal',
              );
              m.part('teal', (t) => rod(t, v(-0.03, 0.93, -0.54), v(0.03, 0.93, -0.54), 0.014, 4), shiny);
            });
            smile(m, 0, 0.42, -0.515, 0.1, 0.012);
          }),
      );
    else
      m.toy(
        {
          name: 'potato',
          kind: 'once',
          secs: 2.6,
          sound: 'pop',
          says: [
            'It’s got eyes all over. It wanted one good pair.',
            '“I can see! I can see! I’m… oh. I’m a potato.”',
            'Very distinguished. It’s thinking of a hat.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.62, 0], by: 0.12, every: 0.6 }, () => {
            m.part(
              'crust',
              (t) =>
                warp(
                  t,
                  (q) => egg(q, 0, 0, 0, 0.36, 0.5, 0.32, 15, 9),
                  (x, y, z) => v(x * (1 + y * 0.18) + 0.05 * sin(y * 5), y + 1.1, z),
                ),
              { gloss: 0.15 },
            );
            m.part('toast', (t) => {
              for (const [x, y] of [
                [-0.2, 1.38],
                [0.18, 0.82],
                [-0.15, 0.78],
                [0.26, 1.3],
              ] as const)
                egg(t, x, y, -0.255, 0.035, 0.024, 0.02, 7, 4);
            });
            eyes(m, 0, 1.18, -0.31, 0.12, 0.05);
            smile(m, 0, 0.96, -0.32, 0.16, 0.015);
            specs(
              [
                [-0.125, 1.18, -0.38, 0.115],
                [0.125, 1.18, -0.38, 0.115],
              ],
              'navy',
            );
            m.part('navy', (t) => rod(t, v(-0.02, 1.2, -0.385), v(0.02, 1.2, -0.385), 0.018, 4), shiny);
            m.part('leaf', (t) => {
              for (const s of SIDES) egg(t, s * 0.06, 1.66, 0, 0.07, 0.03, 0.04, 7, 3);
              rod(t, v(0, 1.55, 0), v(0, 1.66, 0), 0.015, 4);
            });
          }),
      );
  },
});

/** The one who tells you which is better. He has very good eyes; it's showing off, really. */
export const owl = piece({
  id: 'in_i021_owl',
  name: 'The optician',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'optician',
        kind: 'once',
        secs: 2.8,
        sound: 'click',
        says: [
          '“Better with… or without? With… or without?”',
          '“Read me the bottom line.” “It’s a fish.” “It IS a fish.”',
          '“Who?” said the owl. He always says that.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part(
            'chestnut',
            (t) => {
              egg(t, 0, 0.62, 0.02, 0.42, 0.58, 0.36, 15, 9);
              egg(t, 0, 1.25, -0.02, 0.4, 0.34, 0.33, 14, 8);
              for (const s of SIDES) lathe(t, [p(0, 1.74), p(0.09, 1.5), p(0, 1.42)], 5, s * 0.26, 0);
            },
            { gloss: 0.2 },
          );
          // A white coat, a pen in it.
          m.part(
            'snow',
            (t) => {
              warp(
                t,
                (q) => egg(q, 0, 0.55, 0.02, 0.45, 0.5, 0.39, 15, 8),
                (x, y, z) =>
                  v(
                    z < -0.1 && x > -0.13 && x < 0.13 ? x * 1.0 : x,
                    y,
                    z < -0.25 && x > -0.13 && x < 0.13 ? z + 0.1 : z,
                  ),
              );
              for (const s of SIDES) egg(t, s * 0.43, 0.66, -0.04, 0.1, 0.32, 0.17, 9, 6);
            },
            matt,
          );
          m.part('shell', (t) => egg(t, 0, 0.7, -0.26, 0.17, 0.4, 0.12, 11, 6), matt);
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES)
                board(t, [p(0, 0.92), p(s * 0.13, 0.99), p(s * 0.13, 0.85)], -0.4, 0.05, 0.01);
            },
            satin,
          );
          m.part(
            'shell',
            (t) => {
              for (const s of SIDES) plate(t, s * 0.165, 1.28, -0.29, 0.17, 0.06, 18);
            },
            matt,
          );
          eyes(m, 0, 1.28, -0.33, 0.165, 0.105);
          m.part(
            'gold',
            (t) => {
              for (const s of SIDES) loop(t, s * 0.165, 1.28, -0.4, 0.17, 0.018, 20, 5);
              rod(t, v(-0.02, 1.3, -0.41), v(0.02, 1.3, -0.41), 0.016, 4);
            },
            shiny,
          );
          m.part(
            'marigold',
            (t) => {
              pipe(t, [v(0, 1.2, -0.33), v(0, 1.08, -0.42)], [0.055, 0.005], 6);
              for (const s of SIDES)
                for (const x of [-0.06, 0, 0.06])
                  pipe(t, [v(s * 0.16 + x * 0.5, 0.06, -0.18), v(s * 0.16 + x, 0.02, -0.36)], 0.028, 5);
            },
            satin,
          );
          // A paddle, up and down in front of nobody's eye.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.48, 0.75, -0.2], by: 0.5, every: 0.55 }, () => {
            m.part(
              'larch',
              (t) => {
                rod(t, v(0.48, 0.72, -0.24), v(0.62, 1.12, -0.3), 0.025, 5);
              },
              satin,
            );
            m.part('ink', (t) => plate(t, 0.67, 1.26, -0.31, 0.16, 0.03, 16), satin);
          });
        }),
    );
  },
});

/** The chart: fish, getting smaller. The last one's a boot. */
export const chart = piece({
  id: 'in_i021_chart',
  name: 'Eye chart, of fish',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('snow', (t) => soft(t, -0.62, 0.62, 0, 1.75, -0.07, 0, 0.03), { gloss: 0.3, glow: 0.15 });
      m.part(
        'navy',
        (t) => {
          const shape = (x: number, y: number, k: number, way: number) => {
            sheet(t, oval(12, 0.2 * k, 0.12 * k, x, y), -0.076);
            sheet(
              t,
              [
                p(x + way * 0.17 * k, y),
                p(x + way * 0.32 * k, y + 0.12 * k),
                p(x + way * 0.32 * k, y - 0.12 * k),
              ],
              -0.076,
            );
          };
          shape(-0.05, 1.45, 1.35, 1);
          for (const [i, x] of [-0.28, 0.24].entries()) shape(x, 1.1, 0.8, i ? -1 : 1);
          for (const [i, x] of [-0.36, 0, 0.34].entries()) shape(x, 0.83, 0.55, i === 1 ? -1 : 1);
          for (const [i, x] of [-0.4, -0.14, 0.12, 0.38].entries()) shape(x, 0.6, 0.38, i % 2 ? -1 : 1);
          for (const x of [-0.42, -0.25, -0.08, 0.26, 0.43]) shape(x, 0.42, 0.24, 1);
        },
        flat,
      );
      m.toy(
        {
          name: 'eye chart',
          kind: 'once',
          secs: 2.2,
          sound: 'splash',
          says: [
            'Third row, middle: he’s swimming the wrong way.',
            'Bottom row: fish, fish, fish, BOOT, fish, fish.',
            'I can read it from here. I can read it from HOME.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.09, 0.42, 0], by: 0.4, every: 0.3 }, () =>
            m.part(
              'tomato',
              (t) =>
                sheet(
                  t,
                  [p(0.05, 0.5), p(0.1, 0.5), p(0.1, 0.42), p(0.17, 0.4), p(0.17, 0.36), p(0.05, 0.36)],
                  -0.079,
                ),
              flat,
            ),
          ),
      );
      m.part('snow', (t) => soft(t, -0.5, 0.5, 1.82, 1.9, -0.2, 0, 0.02));
      m.lamp([0, 1.7, -0.6], 'bulb', 0.8, 3.4);
      m.part('bulb', (t) => bx(t, 0, 1.8, -0.12, 0.9, 0.025, 0.08, 0.005), lit);
    });
  },
});

/** The stand of frames: round, square, hearts, stars, and one that's a bicycle. */
export const rack = piece({
  id: 'in_i021_rack',
  name: 'Stand of frames',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'navy',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.45, 18, 0.03);
        rod(t, v(0, 0.08, 0), v(0, 1.75, 0), 0.04, 7);
      },
      satin,
    );
    m.toy(
      {
        name: 'frames',
        kind: 'once',
        secs: 2.6,
        sound: 'whirr',
        says: [
          'Hearts suit you. Hearts suit nobody. You, though.',
          'Those are for looking at cake.',
          'Those? Those are a bicycle.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
          const cs = ['tomato', 'sunflower', 'teal', 'flamingo', 'blue', 'marigold'];
          for (let j = 0; j < 3; j++) {
            m.part(
              'snow',
              (t) =>
                lathe(
                  t,
                  [
                    p(0.1, 0.5 + j * 0.42),
                    p(0.34, 0.5 + j * 0.42),
                    p(0.34, 0.55 + j * 0.42),
                    p(0.1, 0.55 + j * 0.42),
                  ],
                  16,
                ),
              satin,
            );
            for (let i = 0; i < 4; i++)
              m.at({ deg: i * 90 + j * 30 }, () => {
                const y = 0.66 + j * 0.42;
                m.part(
                  cs[(i + j * 2) % 6]!,
                  (t) => {
                    for (const s of SIDES) {
                      const kind = (i + j) % 3;
                      const q = kind === 0 ? round(14, 0.1) : kind === 1 ? heart(0.24) : star(5, 0.13, 0.075);
                      const ringed = [...q, q[0]!].map(([a, b]) => v(s * 0.125 + a, y + b, -0.37));
                      pipe(t, ringed, 0.018, 4);
                      rod(t, v(s * 0.23, y + 0.03, -0.37), v(s * 0.24, y + 0.03, -0.12), 0.013, 4);
                    }
                    rod(t, v(-0.03, y + 0.02, -0.375), v(0.03, y + 0.02, -0.375), 0.015, 4);
                  },
                  shiny,
                );
              });
          }
        }),
    );
    m.part('gold', (t) => ball(t, 0, 1.8, 0, 0.09, 1, 9, 5), shiny);
    m.solidRound(0, 0, 0.45, 1.8);
  },
});

/** Glasses to sit in. */
export const seat = piece({
  id: 'in_i021_seat',
  name: 'Glasses to sit in',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('tomato', 'Frame'), pad: skin('lagoon', 'Lens') },
  build(o, m) {
    for (const s of SIDES) {
      m.part(
        o.pad,
        (t) =>
          warp(
            t,
            (q) => lathe(q, [p(0, 0.18), p(0.56, 0.2), p(0.56, 0.36), p(0.42, 0.45), p(0, 0.47)], 22),
            (x, y, z) => v(s * 0.72 + x, y, z * 0.9),
          ),
        matt,
      );
      m.part(
        o.c,
        (t) => {
          outward(t, (r) =>
            warp(
              r,
              (q) => loop(q, 0, 0, 0, 0.6, 0.1, 26, 8),
              (x, y, z) => v(s * 0.72 + x, 0.34 + z, y * 0.9),
            ),
          );
          pipe(
            t,
            bend([s * 1.32, 0.38, 0.05], [s * 1.5, 0.5, 0.75], [s * 1.36, 0.42, 1.15], 7),
            [0.1, 0.1, 0.09, 0.08, 0.075, 0.08, 0.1],
            8,
          );
          rod(t, v(s * 0.72, 0.28, -0.35), v(s * 0.72, 0, -0.4), 0.05, 6);
          rod(t, v(s * 0.72, 0.28, 0.35), v(s * 0.72, 0, 0.4), 0.05, 6);
        },
        shiny,
      );
      m.solidRound(s * 0.72, 0, 0.6, 0.45);
      m.place([s * 0.72, 0.46, -0.05], 'rest', 'sit', 0);
    }
    m.part(
      o.c,
      (t) => pipe(t, bend([-0.16, 0.38, -0.05], [0, 0.62, -0.05], [0.16, 0.38, -0.05], 6), 0.085, 8),
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I021',
  name: 'Spectacles lab',
  w: 10.2,
  d: 6.4,
  h: 3.4,
  floor: 'check',
  paper: 'plain',
  dim: 0.4,
  paint: {
    floor: 'snow',
    floor2: 'powder',
    wall: 'lagoon',
    wall2: 'lagoon',
    trim: 'navy',
    wood: 'larch',
    one: 'plum',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'It’s either the seaside or it’s soup.',
    'They’re on your head. They’re always on your head.',
    'We fitted a bat last week. Lovely chap. Ears.',
    'Better with? Or without? Or with?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.3, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.3, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: 0.3, w: 1.8, h: 1.5, up: 1.15 },
  ],
  pieces: [
    { p: 'in_i021_blur', wall: ['back', 0.35, 0.55], o: { w: 5.8, h: 2.3, at: 0.2 } },
    { p: 'in_i021_customers', at: [2.6, 0, 1.55], deg: 16, o: { who: 'spider', c: 'plum' } },
    { p: 'in_i021_customers', at: [3.75, 0, 0.25], deg: 30, o: { who: 'potato', c: 'sunflower' } },
    { p: 'in_i021_customers', at: [-3.9, 0, 0.55], deg: -20, o: { who: 'snail', c: 'plum' } },
    { p: 'in_i021_owl', at: [0.95, 0, 0.2], deg: 10, o: { s: 1.0 } },
    { p: 'in_i021_chart', wall: ['back', -4.1, 1.0], o: { s: 1.05 } },
    { p: 'in_i021_seat', at: [-1.75, 0, -0.35], deg: -14 },
    { p: 'in_i021_rack', at: [3.65, 0, -1.95], deg: 24 },
    {
      p: 'in_rug',
      at: [0.9, 0, -0.15],
      o: { w: 2.0, d: 1.7, round: true, kind: 'rings', a: 'sunflower', b: 'snow' },
    },
    { p: 'in_pendant', at: [-3.0, 0, -0.9], o: { skin: 'sunflower', drop: 0.85, kind: 'ball' } },
    { p: 'in_pendant', at: [2.4, 0, -0.9], o: { skin: 'sunflower', drop: 0.75, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.85], o: { w: 1.6 } },
  ],
};
export default room;
