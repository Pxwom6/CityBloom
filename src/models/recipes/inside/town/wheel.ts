import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  arc,
  around,
  bird,
  bx,
  chip,
  egg,
  facing2,
  glasses,
  lit,
  matt,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** One cabin of the big wheel. It is always the top. Bring a cardigan. */

/** The bench that goes round the wall, buttoned, with the lockers under it where the biscuits are. */
export const seat = piece({
  id: 'in_wheel_seat',
  name: 'Cabin bench',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('How long', 1.9, 1, 4, 0.1),
    skin: skin('tomato'),
    sits: { kind: 'count', name: 'People', min: 0, max: 3, def: 1 },
  },
  build(o, m) {
    const k = o.w / 2;
    m.part('ivory', (t) => bx(t, 0, 0, -0.27, o.w, 0.34, 0.5, 0.02), satin);
    m.part(
      o.skin,
      (t) => {
        soft(t, -k, k, 0.33, 0.47, -0.58, -0.02, 0.06);
        soft(t, -k, k, 0.5, 0.86, -0.17, -0.01, 0.06);
      },
      { gloss: 0.4 },
    );
    m.part(
      'sunflower',
      (t) => {
        const n = Math.round(o.w / 0.4);
        for (let i = 0; i < n; i++) ball(t, -k + ((i + 0.5) * o.w) / n, 0.68, -0.18, 0.03, 0.8, 6, 4);
        bx(t, 0, 0.16, -0.53, 0.22, 0.03, 0.03, 0.01);
      },
      shiny,
    );
    m.solid(-k, k, -0.58, 0, 0.9);
    for (let i = 0; i < o.sits; i++)
      m.place(
        [o.sits > 1 ? -k + 0.4 + (i * (o.w - 0.8)) / (o.sits - 1) : 0, 0, -0.34],
        i % 2 ? 'watch' : 'rest',
        'sit',
        0,
      );
  },
});

/** The grandmother. She is knitting a scarf, out of herself, and she is nearly up to the elbows. */
export const gran = piece({
  id: 'in_wheel_gran',
  name: 'Grandmother, knitting herself',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const s = 1.65;
    m.toy(
      {
        name: 'grandmother',
        sound: 'click',
        says: [
          'Knit one, purl one, baa.',
          '“It’s for you. It’s all for somebody.”',
          '“I’ve only got my left side to go.”',
          '“Get down from there, Malcolm.” There’s nobody there.',
          '“It’s my own wool. You can’t buy it. I’ve tried to stop them.”',
        ],
      },
      () => {
        m.at({ at: [0, 0.42, 0], scale: s }, () => {
          // As far as the scarf has got, she is pink and a bit chilly.
          m.part('blush', (t) => egg(t, -0.02, 0.17, 0, 0.17, 0.2, 0.15, 13, 8), matt);
          m.part(
            'snow',
            (t) => {
              for (const [x, y, z, r] of [
                [0.1, 0.1, -0.06, 0.12],
                [0.14, 0.22, 0.0, 0.12],
                [0.08, 0.3, 0.06, 0.12],
                [0.05, 0.12, 0.1, 0.13],
                [0.0, 0.35, 0.02, 0.1],
                [0, 0.6, 0.02, 0.09],
                [-0.06, 0.58, 0.02, 0.07],
                [0.06, 0.58, 0.0, 0.07],
              ] as const)
                ball(t, x, y, z, r, 1, 9, 6);
            },
            matt,
          );
          m.part(
            'black',
            (t) => {
              egg(t, 0, 0.46, -0.05, 0.105, 0.12, 0.11, 12, 8);
              for (const k of [-1, 1]) {
                egg(t, k * 0.145, 0.5, -0.01, 0.065, 0.026, 0.035, 8, 5);
                pipe(
                  t,
                  [v(k * 0.09, 0.08, -0.08), v(k * 0.1, 0.05, -0.26), v(k * 0.1, -0.12, -0.29)],
                  [0.04, 0.034, 0.032],
                  7,
                );
              }
            },
            matt,
          );
          m.at({ at: [0, 0.445, 0.055], scale: 0.86 }, () => {
            m.part(
              'snow',
              (t) => {
                for (const k of [-1, 1]) ball(t, k * 0.082, 0.045, -0.178, 0.036, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const k of [-1, 1]) ball(t, k * 0.078, 0.03, -0.207, 0.016, 1, 6, 4);
              },
              shiny,
            );
            glasses(m, 'gold');
          });
          m.part(
            'lilac',
            (t) => lathe(t, [p(0.2, 0.2), p(0.205, 0.25), p(0.15, 0.36), p(0.12, 0.35)], 14, 0.0, 0.015),
            matt,
          );
          // Arms and needles, going like anything.
          for (const k of [-1, 1])
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [k * 0.14, 0.27, -0.05],
                by: 0.16,
                every: 0.42,
                phase: k > 0 ? 0.5 : 0,
              },
              () => {
                m.part(
                  'black',
                  (t) => {
                    pipe(
                      t,
                      [v(k * 0.14, 0.28, -0.04), v(k * 0.2, 0.19, -0.14), v(k * 0.07, 0.22, -0.26)],
                      [0.035, 0.032, 0.03],
                      7,
                    );
                  },
                  matt,
                );
                m.part(
                  'sunflower',
                  (t) => {
                    rod(t, v(k * 0.12, 0.17, -0.25), v(-k * 0.07, 0.37, -0.29), 0.009, 5);
                    ball(t, k * 0.125, 0.165, -0.25, 0.022, 1, 7, 4);
                  },
                  satin,
                );
              },
            );
        });
      },
    );
    // The scarf, off her lap and round the floor, in every colour she has washed with.
    const way: V3[] = [v(0, 0.78, -0.45), v(0, 0.55, -0.62), v(0.02, 0.2, -0.68), v(0.05, 0.02, -0.76)];
    for (let i = 1; i < 26; i++) {
      const u = i / 25;
      way.push(
        v(0.05 + 0.55 * sin(u * 9.2) * (0.5 + u * 0.5), 0.02 + (i % 5 === 0 ? 0.02 : 0), -0.76 - u * 1.25),
      );
    }
    for (const [q, c] of ['tomato', 'snow', 'lagoon', 'sunflower'].entries())
      m.part(
        c,
        (t) => {
          for (let i = 0; i + 1 < way.length; i++) {
            if (Math.floor(i / 2) % 4 !== q) continue;
            const [a, b] = [way[i]!, way[i + 1]!];
            const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
            const l = Math.sqrt(dx * dx + dz * dz) || 1;
            const [nx, nz] = i < 3 ? [0.17, 0] : [(-dz / l) * 0.17, (dx / l) * 0.17];
            facing2(t, [
              v(a[0] - nx, a[1], a[2] - nz),
              v(b[0] - nx, b[1], b[2] - nz),
              v(b[0] + nx, b[1], b[2] + nz),
              v(a[0] + nx, a[1], a[2] + nz),
            ]);
          }
        },
        { gloss: 0, crease: 0 },
      );
    m.solidRound(0, 0, 0.34, 1.2);
  },
});

/** The town, under glass, on the table in the middle; the wheel is in it, and so, if you look hard, are you. */
export const town = piece({
  id: 'in_wheel_town',
  name: 'Table with the town in it',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.78, 0.5, 1.2, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0, 0.07, r * 0.55, 22, 0.02);
        drum(t, 0, 0, 0.06, 0.56, 0.13, 14, 0.02);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) =>
        lathe(t, [p(r * 0.3, 0.5), p(r, 0.58), p(r + 0.05, 0.62), p(r + 0.05, 0.7), p(r - 0.02, 0.7)], 32),
      shiny,
    );
    m.part('meadow', (t) => ring(t, 0, 0.645, 0, 0, r - 0.01, 30), { crease: 0, gloss: 0 });
    m.part(
      'snow',
      (t) => {
        facing(
          t,
          [
            v(-r * 0.98, 0.65, -0.05),
            v(r * 0.98, 0.65, -0.05),
            v(r * 0.98, 0.65, 0.05),
            v(-r * 0.98, 0.65, 0.05),
          ],
          [0, 1, 0],
        );
        facing(
          t,
          [
            v(-0.2, 0.65, -r * 0.94),
            v(-0.1, 0.65, -r * 0.94),
            v(-0.1, 0.65, r * 0.94),
            v(-0.2, 0.65, r * 0.94),
          ],
          [0, 1, 0],
        );
      },
      { crease: 0, gloss: 0 },
    );
    m.part(
      'pool',
      (t) => {
        const q = Array.from({ length: 12 }, (_, i) =>
          v(0.42 + cos((i / 12) * TAU) * 0.18, 0.65, 0.34 + sin((i / 12) * TAU) * 0.12),
        );
        facing(t, q, [0, 1, 0]);
      },
      { gloss: 1 },
    );
    // Houses, a tower or two, and trees.
    const spots: [number, number, number, number, string][] = [
      [-0.38, -0.3, 0.12, 0.12, 'snow'],
      [-0.55, -0.16, 0.1, 0.09, 'blush'],
      [-0.36, 0.2, 0.13, 0.26, 'periwinkle'],
      [-0.55, 0.26, 0.1, 0.16, 'ivory'],
      [-0.3, 0.46, 0.11, 0.11, 'butter'],
      [0.06, -0.22, 0.12, 0.34, 'coral'],
      [0.26, -0.18, 0.1, 0.18, 'ivory'],
      [0.1, -0.5, 0.12, 0.1, 'snow'],
      [0.36, -0.42, 0.1, 0.13, 'lagoon'],
      [0.06, 0.22, 0.11, 0.2, 'sunflower'],
      [0.12, 0.52, 0.1, 0.1, 'snow'],
    ];
    for (const [x, z, w, h, c] of spots) {
      m.part(c, (t) => bx(t, x, 0.645, z, w, h, w, 0.008), matt);
      if (h < 0.17)
        m.part('tomato', (t) => lathe(t, [p(w * 0.8, 0.64 + h), p(0, 0.64 + h + 0.08)], 4, x, z), matt);
    }
    m.part(
      'leaf',
      (t) => {
        for (const [x, z] of [
          [-0.5, 0.05],
          [0.55, -0.1],
          [0.3, 0.14],
          [-0.05, 0.62],
          [0.55, 0.12],
          [-0.26, -0.58],
          [0.6, 0.3],
        ] as const)
          ball(t, x, 0.68, z, 0.045, 1.1, 7, 4);
      },
      matt,
    );
    m.toy(
      {
        name: 'little wheel',
        sound: 'musicbox',
        on: true,
        says: [
          'That’s us. No, the one at the top.',
          'There’s a tiny you, waving. Wave back.',
          'It’s Tuesday down there. It’s always a bit later up here.',
        ],
      },
      () => {
        m.at({ at: [0.5, 0.9, 0.5] }, () => {
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) rod(t, v(0, 0, 0.03), v(s * 0.1, -0.25, 0.04), 0.01, 4);
            },
            satin,
          );
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.09 }, () => {
            m.part(
              'snow',
              (t) => {
                arc(t, 0, 0, -0.01, 0.17, 0.19, 0, TAU, 0.02, 22);
                around(8, (c, s) => rod(t, v(0, 0, 0), v(c * 0.18, s * 0.18, 0), 0.004, 3));
              },
              satin,
            );
            for (const [q, c] of ['tomato', 'sunflower', 'lagoon', 'coral'].entries())
              m.part(
                c,
                (t) => around(8, (a, b, i) => i % 4 === q && ball(t, a * 0.195, b * 0.195, 0, 0.03, 1, 7, 4)),
                satin,
              );
          });
        });
      },
    );
    m.part(
      'ice',
      (t) => {
        const dome: P2[] = Array.from({ length: 6 }, (_, i) =>
          p(cos((i / 5) * 1.571) * (r - 0.02), 0.7 + sin((i / 5) * 1.571) * 0.42),
        );
        lathe(t, dome, 26);
      },
      { clear: true, gloss: 1, casts: false, crease: 80 },
    );
    m.toy(
      { name: 'town lights', sound: 'click', dusk: true, says: ['Everybody’s putting the kettle on.'] },
      () => {
        m.part(
          'neonyellow',
          (t) => {
            for (const [x, z, w, h] of spots)
              for (let j = 0; j < Math.max(1, Math.round(h / 0.08)); j++)
                chip(t, x, 0.665 + j * 0.075, z - w / 2 - 0.004, w * 0.5, 0.035);
          },
          lit,
        );
        m.lamp([0, 1.15, -0.2], 'bulb', 1.2, 3);
      },
    );
    m.solidRound(0, 0, r + 0.03, 1);
    m.place([0.15, 0, -r - 0.42], 'watch', 'stand', 175);
  },
});

/** The cabin's lamp, its bunting, and the two mugs on hooks. They all go when the cabin goes. */
export const rocker = piece({
  id: 'in_wheel_rocker',
  name: 'What rocks when the cabin rocks',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.55, 0.3, 1.2, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'cabin',
        sound: 'creak',
        kind: 'once',
        secs: 5.2,
        says: [
          'Whoa-oh-oh!',
          'That’s the wind. Or that’s Malcolm.',
          'Sit down, you’ll have us all in the pond.',
          'Don’t look down. Look at the sandwiches.',
        ],
      },
      () => {
        for (const [x, z, c, h, ph] of [
          [-0.95, 0.35, 'tomato', 0.5, 0.0],
          [0.95, 0.35, 'lagoon', 0.42, 0.06],
          [-0.55, 1.15, 'sunflower', 0.36, 0.1],
        ] as const)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, z], by: 0.42, every: 1.7, phase: ph }, () => {
            m.part('birch', (t) => rod(t, v(x, 0, z), v(x, -h, z), 0.009, 3), matt);
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [
                    p(0, -h - 0.2),
                    p(0.085, -h - 0.2),
                    p(0.095, -h - 0.02),
                    p(0.08, -h - 0.02),
                    p(0.075, -h - 0.17),
                  ],
                  14,
                  x,
                  z,
                );
                pipe(
                  t,
                  Array.from({ length: 8 }, (_, i) =>
                    v(x + 0.09 + sin((i / 7) * Math.PI) * 0.065, -h - 0.17 + (i / 7) * 0.13, z),
                  ),
                  0.014,
                  5,
                );
              },
              shiny,
            );
          });
        m.move({ k: 'swing', axis: [0.35, 0, 1], at: [0, 0, 0], by: 0.36, every: 1.9 }, () => {
          m.part(
            'gold',
            (t) => {
              rod(t, v(0, 0, 0), v(0, y + 0.16, 0), 0.015, 5);
              lathe(t, [p(0.3, y - 0.06), p(0.22, y + 0.06), p(0.05, y + 0.16), p(0, y + 0.17)], 18);
            },
            satin,
          );
          m.part(
            'tomato',
            (t) => lathe(t, [p(0.305, y - 0.075), p(0.315, y - 0.055), p(0.3, y - 0.035)], 18),
            satin,
          );
        });
      },
    );
    m.toy({ name: 'cabin lamp', sound: 'click', dusk: true, says: ['They can see us from the bus.'] }, () => {
      m.part('bulb', (t) => ball(t, 0, y - 0.06, 0, 0.13, 1, 12, 7), lit);
      m.lamp([0, y - 0.25, 0], 'bulb', 1.9, 4.6);
    });
  },
});

/** The picnic. The gull is only looking. */
export const picnic = piece({
  id: 'in_wheel_picnic',
  name: 'Picnic, watched by a gull',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // A hamper, open, and what came out of it.
    m.part(
      'crust',
      (t) => {
        bx(t, 0, 0, 0, 0.86, 0.36, 0.56, 0.04);
      },
      matt,
    );
    m.at({ at: [0, 0.36, 0.28], lean: 22 }, () => {
      m.part('crust+', (t) => bx(t, 0, 0, 0, 0.86, 0.5, 0.06, 0.02), matt);
      m.part(
        'tomato',
        (t) => {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++)
              if ((i + j) % 2 === 0) chip(t, -0.3 + i * 0.2, 0.03 + j * 0.15, -0.036, 0.2, 0.15);
        },
        matt,
      );
    });
    m.part(
      'crust-',
      (t) => {
        for (let i = 0; i < 6; i++) chip(t, -0.35 + i * 0.14, 0.05, -0.285, 0.02, 0.26);
        for (const y of [0.1, 0.2, 0.29]) chip(t, 0, y, -0.287, 0.8, 0.02);
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.35, -0.02, 0.94, 0.03, 0.62, 0.01);
        chip(t, 0.2, 0.18, -0.332, 0.4, 0.2);
      },
      matt,
    );
    // The sandwich: jam, cheese, jam, crisps, jam.
    const by = 0.38;
    const wedge = (w: number): P2[] => [p(-0.3 * w, -0.2 * w), p(0.3 * w, -0.2 * w), p(0, 0.22 * w)];
    const flatWedge = (c: string, y: number, h: number, w: number) =>
      m.part(
        c,
        (t) => {
          const q = wedge(w);
          const n = q.length;
          facing(
            t,
            q.map(([x, z]) => v(x - 0.12, y + h, z)),
            [0, 1, 0],
          );
          for (let i = 0; i < n; i++) {
            const [a, b] = [q[i]!, q[(i + 1) % n]!];
            facing(
              t,
              [
                v(a[0] - 0.12, y, a[1]),
                v(b[0] - 0.12, y, b[1]),
                v(b[0] - 0.12, y + h, b[1]),
                v(a[0] - 0.12, y + h, a[1]),
              ],
              [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2 - 0.02],
            );
          }
        },
        matt,
      );
    (['bread', 'jam', 'cheese', 'lettuce', 'bread', 'jam', 'cheese', 'bread'] as const).forEach((c, i) =>
      flatWedge(c, by + i * 0.055, 0.056, c === 'bread' ? 1 : 1.07),
    );
    m.part('leaf', (t) => ball(t, -0.12, by + 0.5, 0, 0.035, 1.2, 7, 4), shiny);
    m.part('larch', (t) => rod(t, v(-0.12, by + 0.42, 0), v(-0.12, by + 0.62, 0), 0.007, 3), matt);
    m.part(
      'verdigris',
      (t) => {
        drum(t, 0.29, 0.02, by, by + 0.34, 0.07, 12, 0.02);
      },
      satin,
    );
    m.part('tomato', (t) => drum(t, 0.29, 0.02, by + 0.33, by + 0.42, 0.062, 12, 0.015), satin);
    // The gull.
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: [
          'MINE?',
          'He isn’t looking at the sandwich. He’s looking near it.',
          'Mine mine mine. …Is that jam?',
          'He got in at the bottom. He’s paid.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-0.14, 0.03, -0.05] }, () =>
          m.at({ at: [0.78, 0, -0.05], deg: 82, scale: 1.7 }, () => {
            bird(m, { c: 'snow', wing: 'steel', legs: 0.13, neck: 0.06, tailC: 'ink', beak: 'marigold' });
            m.part(
              'sunflower',
              (t) => {
                for (const s of [-1, 1])
                  facing2(t, [v(0, 0.32, -0.21), v(s * 0.03, 0.37, -0.2), v(s * 0.06, 0.32, -0.2)]);
              },
              matt,
            );
          }),
        ),
    );
    m.solid(-0.45, 0.45, -0.32, 0.4, 0.7);
    m.solidRound(0.78, -0.05, 0.22, 0.7);
    m.place([-0.1, 0, -0.85], 'eat', 'stand', 180);
  },
});

/** Little flags along the top of the windows. */
export const flags = piece({
  id: 'in_wheel_flags',
  name: 'Flags over the window',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How long', 1.9, 1, 4, 0.1) },
  build(o, m) {
    const way = sag([-o.w / 2, 0, -0.05], [o.w / 2, 0, -0.05], 0.12, 10);
    m.part('snow', (t) => pipe(t, way, 0.01, 4), matt);
    m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, -0.05], by: 0.12, every: 1.9 }, () => {
      for (const [q, c] of ['tomato', 'sunflower', 'lagoon'].entries())
        m.part(
          c,
          (t) => {
            for (let i = q; i < 10; i += 3) {
              const [a, b] = [way[i]!, way[i + 1]!];
              facing2(t, [a, b, v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.19, -0.06)]);
            }
          },
          matt,
        );
    });
  },
});

/** A coin telescope, and somebody small on a box to look through it. */
export const scope = piece({
  id: 'in_wheel_scope',
  name: 'Coin telescope',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.24, 16, 0.02);
        rod(t, v(0, 0, 0), v(0, 1.0, 0), 0.05, 8);
      },
      shiny,
    );
    m.toy(
      {
        name: 'telescope',
        kind: 'once',
        secs: 2.4,
        sound: 'slide',
        says: [
          'You can see your house. You left the light on.',
          'You can see a duck. It can see you.',
          'Twenty pence more, and you’ll find out what he’s doing in that bin.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 2.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              egg(t, 0, 1.12, 0, 0.17, 0.17, 0.2, 13, 8);
              pipe(t, [v(0, 1.13, 0.1), v(0, 1.18, 0.38)], [0.12, 0.15], 13);
              for (const s of [-1, 1]) rod(t, v(s * 0.06, 1.12, -0.12), v(s * 0.06, 1.1, -0.27), 0.04, 8);
            },
            shiny,
          );
          m.part('gold', (t) => pipe(t, [v(0, 1.18, 0.36), v(0, 1.187, 0.42)], [0.165, 0.165], 14), shiny);
        }),
    );
    m.place([0, 0, -0.6], 'watch', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'wheel',
  name: 'Cabin at the top',
  w: 6.8,
  d: 6,
  h: 2.9,
  shape: 'eight',
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'ivory',
    wall2: 'teal',
    trim: 'sunflower',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.22,
  says: [
    'Oh! It’s stopped. It always stops here.',
    'Look, that’s our roof. We need to do our roof.',
    'Is it meant to creak? It’s meant to creak.',
    'If you wave, somebody always waves.',
    'We’ll be down by four. Four or Thursday.',
    'Everything’s so small. Except Malcolm.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.4, h: 2.2, top: 'round', glass: true, c: 'tomato' },
    ...[2, 3, 4, 5, 6].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 1.75,
      h: 1.35,
      up: 1.05,
      top: 'round' as const,
    })),
  ],
  pieces: [
    { p: 'in_wheel_town', at: [0, 0, -0.1] },
    { p: 'in_wheel_rocker', at: [0, 0, 0.5] },
    { p: 'in_wheel_seat', wall: [4, 0], o: { w: 2.2, sits: 2 } },
    { p: 'in_wheel_seat', wall: [3, 0], o: { w: 1.9, sits: 1, skin: 'lagoon' } },
    { p: 'in_wheel_seat', wall: [5, 0], o: { w: 1.9, sits: 0, skin: 'lagoon' } },
    { p: 'in_wheel_gran', at: [1.85, 0, 1.45], deg: 12 },
    { p: 'in_wheel_picnic', at: [-2.05, 0, -0.55], deg: 52 },
    { p: 'in_wheel_scope', at: [2.55, 0, -0.35], deg: -90 },
    ...[3, 4, 5].map((wall) => ({ p: 'in_wheel_flags', wall: [wall, 0, 2.72] as [number, number, number] })),
  ],
};
export default room;
