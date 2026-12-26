import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  rod,
  rope,
  around,
  laidOut,
  mat,
  cloth,
  lamp,
  bird,
  garment,
  type Garment,
} from './_terraces';

/** The line: in at one window, out at the other, and round by the lady opposite. Everything on it goes by. */
export const line = piece({
  id: 'in_r103_2_line',
  name: 'Washing line, in and out',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Wall to wall', 8.8, 5, 14, 0.1), y: size('How high', 3, 2, 4, 0.05) },
  build(o, m) {
    const [w, y] = [o.w / 2, o.y];
    m.toy(
      {
        name: 'washing line',
        kind: 'once',
        secs: 9,
        sound: 'squeak',
        says: [
          'Pull. Squeak. Pull. Squeak.',
          'Ooh, who’s got eight arms?',
          'There’s a note on the shirt. It’s for the lady opposite.',
          'Those? Grandpa’s. They used to be a tent.',
          'Number four’s socks again. All left ones.',
        ],
      },
      () => {
        // (Two lines, one there and one back, and the wheels they run on.)
        m.part(
          'snow',
          (t) => {
            rod(t, v(-w, y, 0), v(w, y, 0), 0.012, 4);
            rod(t, v(-w, y + 0.2, 0), v(w, y + 0.2, 0), 0.012, 4);
          },
          flat,
        );
        const of: [Garment | 'octopus' | 'note', string, string, number][] = [
          ['sock', 'tomato', 'snow', 1.15],
          ['bloomers', 'snow', 'tomato', 1.15],
          ['sock', 'lagoon', 'butter', 1.1],
          ['note', 'periwinkle', 'snow', 0.95],
          ['octopus', 'plum', 'sunflower', 1],
          ['sock', 'sunflower', 'plum', 1.15],
          ['trousers', 'denim', 'navy', 0.95],
          ['dress', 'coral', 'snow', 0.95],
          ['sock', 'leaf', 'snow', 1.1],
          ['vest', 'snow', 'lagoon', 1],
        ];
        const x0 = w - 0.72;
        of.forEach(([kind, c, c2, s], i) =>
          m.move({ k: 'ride', way: [-2 * x0, 0, 0], every: 14, phase: (i + 0.4) / of.length }, () =>
            m.move(
              { k: 'swing', axis: [1, 0, 0], at: [x0, y, 0], by: 0.09, every: 1.5, phase: i * 0.27 },
              () =>
                m.at({ at: [x0, y, 0] }, () => {
                  if (kind === 'octopus') jumper(m, c, c2);
                  else garment(m, kind === 'note' ? 'shirt' : kind, c, c2, s);
                  if (kind === 'note') {
                    m.at({ at: [0.02, -0.34, -0.04], tip: -8 }, () => {
                      m.part('cream2', (t) => soft(t, -0.15, 0.15, -0.11, 0.11, -0.014, 0, 0.004), flat);
                      m.part(
                        'poppy',
                        (t) => {
                          board(
                            t,
                            [
                              p(0, -0.05),
                              p(0.055, 0.01),
                              p(0.05, 0.05),
                              p(0.025, 0.055),
                              p(0, 0.03),
                              p(-0.025, 0.055),
                              p(-0.05, 0.05),
                              p(-0.055, 0.01),
                            ],
                            -0.02,
                            0.006,
                          );
                          ball(t, 0, 0.11, -0.02, 0.022, 1, 6, 4);
                        },
                        flat,
                      );
                    });
                  }
                }),
              false,
            ),
          ),
        );
      },
    );
    for (const s of [-1, 1]) {
      const x = s * (w - 0.24);
      m.part(
        'brass',
        (t) => {
          pipe(t, [v(s * w, y + 0.1, 0), v(x, y + 0.1, 0)], 0.025, 6);
        },
        shiny,
      );
      m.part(
        'tomato',
        (t) => {
          around(12, (_, c, q) => {
            rod(t, v(x, y + 0.1, 0), v(x + c * 0.1, y + 0.1 + q * 0.1, 0), 0.03, 4);
          });
        },
        shiny,
      );
    }
    // The handle to pull, down where it can be reached.
    rope(m, [v(w - 0.5, y, 0), v(w - 0.5, y - 1.45, -0.05)], 'linen', 0.013);
    m.part(
      'sunflower',
      (t) =>
        lathe(
          t,
          [p(0, y - 1.66), p(0.05, y - 1.64), p(0.06, y - 1.56), p(0.025, y - 1.45), p(0, y - 1.44)],
          9,
          w - 0.5,
          -0.05,
        ),
      shiny,
    );
  },
});

/** A jumper for whoever lives at number eight. */
function jumper(m: Parameters<typeof garment>[0], c: string, c2: string): void {
  m.part(
    c,
    (t) => {
      board(
        t,
        [p(-0.16, 0), p(0.16, 0), p(0.26, -0.16), p(0.2, -0.62), p(-0.2, -0.62), p(-0.26, -0.16)],
        -0.03,
        0.06,
        0.02,
      );
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const y = -0.08 - i * 0.13;
          pipe(
            t,
            bend(
              [s * 0.2, y, 0],
              [s * (0.5 - i * 0.03), y + 0.02, 0],
              [s * (0.56 - i * 0.05), y - 0.24, 0],
              4,
            ),
            [0.065, 0.06, 0.055, 0.05, 0.045],
            6,
          );
        }
    },
    matt,
  );
  m.part(
    c2,
    (t) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const [x, y] = [s * (0.56 - i * 0.05), -0.08 - i * 0.13 - 0.22];
          rod(t, v(x, y + 0.02, 0), v(x, y - 0.05, 0), 0.055, 6);
        }
      for (const y of [-0.28, -0.46]) box(t, -0.215, 0.215, y - 0.05, y, -0.036, 0.036);
    },
    { crease: 0, gloss: 0 },
  );
  m.part('larch', (t) => {
    for (const x of [-0.12, 0.12]) soft(t, x - 0.018, x + 0.018, -0.05, 0.05, -0.035, 0.035, 0.008);
  });
}

/** A curtain at the end, for the washing to go behind. */
export const drape = piece({
  id: 'in_r103_2_drape',
  name: 'Curtain across a corner',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 1.1, 0.5, 2, 0.05),
    y: size('How high', 3.25, 2, 4, 0.05),
    h: size('How long', 1.2, 0.5, 3, 0.05),
    a: skin('tomato'),
    b: skin('snow'),
  },
  build(o, m) {
    const n = 8;
    const at = (i: number, k: number) => {
      const q = i / n - 0.5;
      const out = i % 2 ? -0.05 : 0.05;
      return v(q * o.w * (1 - k * 0.05), o.y - o.h * k, out * (1 + k * 0.4));
    };
    for (const [c, odd] of [
      [o.a, 0],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = odd; i < n; i += 2)
            cloth(t, [
              [at(i, 0), at(i, 0.5), at(i, 1)],
              [at(i + 1, 0), at(i + 1, 0.5), at(i + 1, 1)],
            ]);
        },
        matt,
      );
    m.part(
      'brass',
      (t) => {
        rod(t, v(-o.w / 2 - 0.05, o.y + 0.02, 0), v(o.w / 2 + 0.05, o.y + 0.02, 0), 0.025, 6);
        for (const s of [-1, 1]) ball(t, s * (o.w / 2 + 0.06), o.y + 0.02, 0, 0.045, 1, 7, 4);
      },
      shiny,
    );
  },
});

/** The arch itself, as it is from in here: the seat goes right along it, and the court is down below. */
export const archSeat = piece({
  id: 'in_r103_2_arch',
  name: 'Seat in the arch',
  shelf: 'seats',
  zero: 'back',
  params: {
    w: size('Width', 2.6, 1.6, 4, 0.1),
    h: size('Height', 1.75, 1.2, 3, 0.05),
    up: size('Sill', 0.45, 0.3, 1, 0.05),
    skin: skin('verdigris'),
  },
  build(o, m) {
    const [w, up] = [o.w / 2, o.up];
    const spring = up + o.h - w;
    // Voussoirs: the stones of the arch, each a wedge, every other one paler.
    for (const [c, odd] of [
      [o.skin, 0],
      ['cream2', 1],
    ] as const)
      m.part(
        c,
        (t) => {
          const N = 13;
          for (let i = odd; i < N; i += 2) {
            const [a, b] = [(i / N) * Math.PI, ((i + 1) / N) * Math.PI];
            const ring = (r: number, q: number): P2 => p(cos(q) * r, spring + sin(q) * r);
            board(
              t,
              [ring(w + 0.06, a), ring(w + 0.36, a), ring(w + 0.36, b), ring(w + 0.06, b)],
              -0.16,
              0.16,
              0.015,
            );
          }
          if (odd)
            for (const s of [-1, 1])
              for (let k = 0; k * 0.3 < spring - up; k++)
                soft(
                  t,
                  s > 0 ? w + 0.06 : -w - 0.36,
                  s > 0 ? w + 0.36 : -w - 0.06,
                  up + k * 0.3,
                  Math.min(spring, up + k * 0.3 + 0.28),
                  -0.14,
                  0,
                  0.015,
                );
        },
        { gloss: 0.2 },
      );
    m.part(
      'larch',
      (t) => {
        soft(t, -w - 0.4, w + 0.4, 0, up - 0.1, -0.5, 0, 0.02);
        soft(t, -w - 0.45, w + 0.45, up - 0.1, up - 0.04, -0.56, 0, 0.015);
      },
      satin,
    );
    const n = 3;
    const e = (o.w + 0.6) / n;
    for (let i = 0; i < n; i++) {
      const x = -o.w / 2 - 0.3 + e * (i + 0.5);
      m.part(
        i % 2 ? 'cream2' : 'tomato',
        (t) => soft(t, x - e / 2 + 0.01, x + e / 2 - 0.01, up - 0.05, up + 0.07, -0.54, -0.05, 0.05),
        matt,
      );
      m.place([x, up + 0.05, -0.32], 'rest', 'sit');
    }
    for (const [x, tip, c] of [
      [-w - 0.1, -14, 'sunflower'],
      [w + 0.08, 12, 'lagoon'],
    ] as const)
      m.at({ at: [x, up + 0.05, -0.2], tip, lean: 12 }, () =>
        m.part(c, (t) => soft(t, -0.19, 0.19, 0, 0.36, -0.07, 0.06, 0.06), matt),
      );
  },
});

/** A basket on a string, from the window across the court. She has seen the shirt. */
export const basket = piece({
  id: 'in_r103_2_basket',
  name: 'Basket from the lady opposite',
  shelf: 'show',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'basket on a string',
        kind: 'once',
        secs: 3.2,
        sound: 'bell',
        says: [
          'From the lady opposite: one bun, one button.',
          '“That shirt wants a stitch, dear.”',
          'Pull twice for jam.',
          'She says it’s your turn to do the pigeons.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.5, -0.05], time: 0.6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.4, 0], by: 0.05, every: 1.4 }, () => {
            rope(m, [v(0, 0.36, 0.05), v(0, 0.85, 0.05)], 'linen', 0.01);
            m.part(
              'waffle',
              (t) => {
                lathe(t, [p(0, 0), p(0.17, 0), p(0.23, 0.2), p(0.2, 0.2), p(0, 0.12)], 12);
              },
              matt,
            );
            m.part(
              'crust-',
              (t) => {
                for (const [r, y] of [
                  [0.185, 0.03],
                  [0.21, 0.11],
                  [0.225, 0.19],
                ] as const)
                  hoop(t, 0, y, 0, r, 0.018, 12, 4);
                pipe(t, bend([-0.2, 0.19, 0], [0, 0.56, 0], [0.2, 0.19, 0], 6), 0.018, 5);
              },
              matt,
            );
            m.part(
              'tomato',
              (t) => {
                const q = [p(-0.18, -0.14), p(0.18, -0.14), p(0.2, 0.12), p(-0.2, 0.13)];
                facing(
                  t,
                  q.map(([x, z]) => v(x, 0.205, z)),
                  [0, 1, 0],
                );
              },
              flat,
            );
            m.part(
              'bread',
              (t) => {
                ball(t, -0.06, 0.24, -0.02, 0.1, 0.8, 9, 5);
                ball(t, 0.1, 0.23, 0.02, 0.075, 0.8, 8, 4);
              },
              satin,
            );
            m.part('jam', (t) => ball(t, -0.06, 0.32, -0.03, 0.026, 1, 6, 3), shiny);
          }),
        );
      },
    );
  },
});

/** An old street lamp from the court, brought up for the winter. */
export const gasLamp = piece({
  id: 'in_r103_2_lamp',
  name: 'Lamp from the court',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.9, 1.2, 3, 0.1), skin: skin('teal') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.17, h);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.2, 0),
            p(0.18, 0.08),
            p(0.1, 0.16),
            p(0.07, 0.34),
            p(0.045, 0.4),
            p(0.04, h - 0.38),
            p(0.09, h - 0.34),
            p(0, h - 0.33),
          ],
          10,
        );
        rod(t, v(-0.24, h - 0.5, 0), v(0.24, h - 0.5, 0), 0.022, 6);
        around(
          4,
          (_, c, s) => rod(t, v(c * 0.11, h - 0.34, s * 0.11), v(c * 0.18, h, s * 0.18), 0.014, 4),
          0.785,
        );
        lathe(t, [p(0.25, h), p(0.13, h + 0.13), p(0.05, h + 0.17), p(0, h + 0.25)], 8);
      },
      satin,
    );
    lamp(
      m,
      {
        name: 'street lamp',
        at: [0, h - 0.16, -0.26],
        power: 1.4,
        reach: 5,
        says: [
          'Pop. It’s gas. It’s Tuesday’s gas.',
          'The moths moved in with it.',
          'It’s five to six, lamp time.',
        ],
      },
      () => {
        m.part('butter', (t) => lathe(t, [p(0.1, h - 0.33), p(0.165, h - 0.01)], 4, 0, 0, 0.5), {
          glow: 0.7,
          casts: false,
          crease: 20,
        });
        m.part('bulb', (t) => lathe(t, [p(0, h - 0.3), p(0.05, h - 0.2), p(0, h - 0.08)], 7), lit);
      },
    );
  },
});

/** The clock in the gable. It's back to front in here, and so is anybody who has lived here long enough. */
export const clockBack = piece({
  id: 'in_r103_2_clock',
  name: 'Gable clock, from behind',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.5, 0.3, 1, 0.05) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'gable clock',
        kind: 'once',
        secs: 9.6,
        sound: 'gong',
        then: [
          ...[0, 4, 7, 5, 4, 2, 4, 0].map((n, i): ['musicbox', number, number] => [
            'musicbox',
            0.7 + i * 0.55,
            n,
          ]),
          ['quack', 6.4],
          ['gong', 8.6, -4],
        ],
        says: [
          'Here they come. The King. The Queen. And… oh, he’s late again.',
          'Bong. It’s backwards o’clock.',
          'To the street it’s right. In here you do it in a mirror.',
          'That’s half past. Or half to.',
        ],
      },
      () => {
        m.part('cream2', (t) => board(t, round(22, r), -0.03, 0.03), flat);
        m.part(
          'teal',
          (t) =>
            pipe(
              t,
              Array.from({ length: 23 }, (_, i) => {
                const a = (i * Math.PI * 2) / 22;
                return v(cos(a) * r, sin(a) * r, -0.05);
              }),
              0.045,
              6,
            ),
          satin,
        );
        m.part(
          'navy',
          (t) =>
            around(12, (_, c, s, i) =>
              rod(
                t,
                v(c * r * 0.76, s * r * 0.76, -0.04),
                v(c * r * 0.9, s * r * 0.9, -0.04),
                i % 3 ? 0.012 : 0.022,
                4,
              ),
            ),
          flat,
        );
        // The little stage under it, a door at each end; and at the hour, the procession.
        const [y0, w, tall] = [-r - 0.84, 0.64, 0.66];
        m.part(
          'oak',
          (t) => {
            soft(t, -w - 0.2, w + 0.2, y0 - 0.07, y0, -0.46, 0, 0.015);
            for (const s of [-1, 1])
              soft(t, s * w - 0.19, s * w + 0.19, y0, y0 + tall + 0.06, -0.16, 0, 0.015);
            soft(t, -w - 0.24, w + 0.24, y0 + tall + 0.06, y0 + tall + 0.12, -0.22, 0, 0.015);
          },
          satin,
        );
        m.part(
          'brass',
          (t) => {
            pipe(t, [v(-w - 0.12, y0 + 0.1, -0.44), v(w + 0.12, y0 + 0.1, -0.44)], 0.012, 4);
            for (let i = 0; i < 8; i++) {
              const x = -w - 0.12 + (i * (2 * w + 0.24)) / 7;
              rod(t, v(x, y0, -0.44), v(x, y0 + 0.1, -0.44), 0.01, 4);
            }
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              box(t, s * w - 0.15, s * w + 0.15, y0 + 0.01, y0 + tall, -0.166, -0.16, ['z+']);
          },
          flat,
        );
        m.cue({ after: 0.2, lasts: 8 }, () => {
          for (const s of [-1, 1])
            m.move({ k: 'open', axis: [0, 1, 0], at: [s * (w + 0.15), 0, -0.17], by: -s * 1.9 }, () =>
              m.part(
                'tomato',
                (t) => box(t, s * w - 0.15, s * w + 0.15, y0 + 0.01, y0 + tall, -0.182, -0.168),
                satin,
              ),
            );
        });
        const crown = (y: number, c: string) =>
          m.part(
            c,
            (t) => {
              lathe(t, [p(0.052, y), p(0.06, y + 0.045), p(0.045, y + 0.01), p(0.04, y)], 8);
              around(5, (_, a, b) => ball(t, a * 0.055, y + 0.055, b * 0.055, 0.011, 1, 5, 3));
            },
            shiny,
          );
        const doll = (gown: string, skinTone: string, wide: number, top: () => void) => {
          m.part(
            gown,
            (t) =>
              lathe(t, [p(0, 0), p(0.09 * wide, 0), p(0.08 * wide, 0.05), p(0.045, 0.2), p(0, 0.21)], 10),
            satin,
          );
          m.part(skinTone, (t) => {
            ball(t, 0, 0.255, 0, 0.06, 1, 10, 6);
            for (const s of [-1, 1]) ball(t, s * 0.075, 0.14, -0.03, 0.02, 1, 6, 3);
          });
          m.part('ink', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.024, 0.262, -0.056, 0.008, 1.3, 5, 3);
          });
          top();
        };
        const march: [number, number, () => void][] = [
          [
            0.8,
            3.6,
            () =>
              doll('plum', 'peach', 1.1, () => {
                m.part('snow', (t) => ball(t, 0, 0.215, -0.045, 0.035, 0.8, 7, 4));
                crown(0.3, 'gold');
              }),
          ],
          [2.2, 3.6, () => doll('rose', 'cocoa', 1.35, () => crown(0.3, 'gold'))],
          [
            3.6,
            3.6,
            () => {
              m.part('sunflower', (t) => {
                ball(t, 0, 0.09, 0, 0.09, 0.85, 10, 6);
                ball(t, 0, 0.2, -0.03, 0.06, 1, 9, 5);
                lathe(t, [p(0, 0.1), p(0.035, 0.12), p(0, 0.2)], 5, 0, 0.09);
              });
              m.part('marigold', (t) => ball(t, 0, 0.19, -0.095, 0.026, 0.5, 6, 3));
              m.part('ink', (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.03, 0.215, -0.08, 0.009, 1.2, 5, 3);
              });
              crown(0.25, 'gold');
            },
          ],
          // Late, and straight out of the bath.
          [
            6.4,
            1.7,
            () =>
              doll('icing', 'peach', 0.95, () => {
                m.part('snow', (t) => {
                  lathe(t, [p(0, 0.29), p(0.068, 0.29), p(0.075, 0.33), p(0.03, 0.39), p(0, 0.39)], 9);
                  ball(t, 0.09, 0.16, -0.05, 0.03, 0.8, 6, 3);
                });
              }),
          ],
        ];
        for (const [after, lasts, who] of march)
          m.passes(
            [-2 * w, 0, 0],
            () =>
              m.at({ at: [w, y0, -0.29], scale: 1.75 }, () =>
                m.move({ k: 'bob', way: [0, 0.025, 0], every: 0.3 }, who),
              ),
            { after, lasts },
          );
        // (Seen from behind, they go the other way.)
        m.move(
          { k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'hour' },
          () =>
            m.part(
              'navy',
              (t) =>
                board(
                  t,
                  [p(-0.03, -0.06), p(0.03, -0.06), p(0.02, r * 0.5), p(-0.02, r * 0.5)],
                  -0.07,
                  0.015,
                ),
              flat,
            ),
          false,
        );
        m.move(
          { k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'minute' },
          () =>
            m.part(
              'navy',
              (t) =>
                board(
                  t,
                  [p(-0.02, -0.08), p(0.02, -0.08), p(0.014, r * 0.74), p(-0.014, r * 0.74)],
                  -0.09,
                  0.015,
                ),
              flat,
            ),
          false,
        );
        m.part(
          'brass',
          (t) => {
            ball(t, 0, 0, -0.09, 0.05, 1, 9, 5);
          },
          shiny,
        );
      },
    );
  },
});

/** Two pigeons with a difference of opinion about a crust. */
export const pigeons = piece({
  id: 'in_r103_2_pigeons',
  name: 'Court pigeons',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'pigeons',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: ['Coo. (That’s mine.)', 'Coo. (It’s ours.)', 'They came in with the socks.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'swing', axis: [s > 0 ? 1 : -1, 0, 0], at: [0, 0.02, 0], by: 0.22, every: 0.5 }, () =>
            m.at({ at: [s * 0.24, 0, 0], deg: s * 70, scale: 0.85 }, () =>
              bird(m, s > 0 ? 'steel' : 'mist', {
                belly: 'mauve',
                wing: 'gunmetal',
                beak: 'coral',
                tail: 'coal',
              }),
            ),
          );
      },
    );
    m.part('bread', (t) => soft(t, -0.07, 0.07, 0, 0.05, -0.05, 0.05, 0.015), matt);
  },
});

/** The house across the court. The lady there has had most of these socks at one time or another. */
export const opposite = piece({
  id: 'in_r103_2_opposite',
  name: 'House opposite',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width of the arch', 2.4, 1, 4, 0.05), h: size('Height of the arch', 1.75, 1, 3, 0.05) },
  build(o, m) {
    const [w, h] = [o.w / 2 - 0.05, o.h - 0.05];
    // The front of it, cut to the arch.
    const spring = Math.max(0, h - w);
    const up = (x: number) => {
      const e = Math.min(1, Math.abs(x) / w);
      return Math.min(h * 0.95, spring + (h - spring) * Math.sqrt(1 - e * e));
    };
    m.part(
      'salmon',
      (t) => {
        const n = 16;
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (2 * w * i) / n, -w + (2 * w * (i + 1)) / n];
          facing(
            t,
            [v(a, 0.04, 0.115), v(b, 0.04, 0.115), v(b, up(b), 0.115), v(a, up(a), 0.115)],
            [0, 0, -1],
          );
        }
      },
      flat,
    );
    const sill = h * 0.56;
    for (const [x, open] of [
      [-0.62, 0],
      [0.62, 1],
    ] as const) {
      m.part(
        open ? 'butter' : 'dusk',
        (t) =>
          board(
            t,
            [
              p(x - 0.2, sill),
              p(x + 0.2, sill),
              p(x + 0.2, sill + 0.34),
              p(x + 0.12, sill + 0.46),
              p(x, sill + 0.5),
              p(x - 0.12, sill + 0.46),
              p(x - 0.2, sill + 0.34),
            ],
            0.104,
            0.008,
          ),
        { ...flat, glow: open ? 0.6 : 0 },
      );
      m.part(
        'teal',
        (t) => {
          for (const s of [-1, 1])
            board(
              t,
              [
                p(x + s * 0.29 - 0.07, sill),
                p(x + s * 0.29 + 0.07, sill),
                p(x + s * 0.29 + 0.07, sill + 0.4),
                p(x + s * 0.29 - 0.07, sill + 0.4),
              ],
              0.095,
              0.015,
            );
        },
        flat,
      );
      m.part(
        'cream2',
        (t) => {
          box(t, x - 0.3, x + 0.3, sill - 0.05, sill, 0.05, 0.11);
        },
        satin,
      );
      m.part(
        'tomato',
        (t) => {
          for (let i = 0; i < 5; i++) ball(t, x - 0.24 + i * 0.12, sill + 0.03, 0.055, 0.042, 0.9, 6, 3);
        },
        matt,
      );
    }
    m.toy(
      {
        name: 'lady opposite',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          '“Cooee! One of these is yours. The other isn’t anybody’s.”',
          '“Thank you for the note! Yes! Thursday!”',
          '“That’s my good tablecloth, that is.”',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.27, 0], time: 0.25 }, () =>
          m.at({ at: [0.62, sill - 0.2, 0.085] }, () => {
            m.part(
              'mist',
              (t) => {
                board(t, round(14, 0.115, 0, 0.27), 0.004, 0.01);
                board(t, round(9, 0.055, 0, 0.39), 0.004, 0.01);
              },
              flat,
            );
            m.part(
              'shell',
              (t) => {
                board(t, round(14, 0.088, 0, 0.25), -0.004, 0.01);
              },
              flat,
            );
            m.part(
              'plum',
              (t) => board(t, [p(-0.15, 0), p(0.15, 0), p(0.1, 0.15), p(-0.1, 0.15)], -0.002, 0.01),
              flat,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) board(t, round(6, 0.013, s * 0.033, 0.26), -0.012, 0.008);
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => board(t, [p(-0.03, 0.22), p(0.03, 0.22), p(0, 0.2)], -0.012, 0.008),
              flat,
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, 0.1, 0], by: 0.4, every: 0.5 }, () =>
              m.part(
                'shell',
                (t) => board(t, [p(0.09, 0.1), p(0.12, 0.08), p(0.21, 0.32), p(0.17, 0.34)], -0.014, 0.01),
                flat,
              ),
            );
          }),
        ),
    );
  },
});

/** Chalked on a Sunday, and nobody has the heart. */
export const hopscotch = piece({
  id: 'in_r103_2_hopscotch',
  name: 'Hopscotch',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { s: size('Square', 0.46, 0.3, 0.7, 0.02) },
  build(o, m) {
    const e = o.s;
    const cells: readonly (readonly [number, number])[] = [
      [0, 0],
      [1, 0],
      [2, -0.5],
      [2, 0.5],
      [3, 0],
      [4, -0.5],
      [4, 0.5],
      [5, 0],
    ];
    cells.forEach(([i, j], n) => {
      const [x, z] = [(2.5 - i) * e, j * e];
      m.part(
        ['coral', 'pool', 'butter', 'mintice'][n % 4]!,
        (t) => mat(t, x - e * 0.44, x + e * 0.44, z - e * 0.44, z + e * 0.44, 0.012),
        flat,
      );
      m.part(
        'snow',
        (t) => {
          for (const [a, b, c, d] of [
            [-0.5, 0.5, -0.5, -0.45],
            [-0.5, 0.5, 0.45, 0.5],
            [-0.5, -0.45, -0.5, 0.5],
            [0.45, 0.5, -0.5, 0.5],
          ] as const)
            mat(t, x + a * e, x + b * e, z + c * e, z + d * e, 0.015);
          for (let k = 0; k <= n; k++)
            laidOut(
              t,
              round(7, 0.026, x + (((k % 3) - 1) * e) / 4, z + ((Math.floor(k / 3) - 1) * e) / 4),
              0.016,
            );
        },
        flat,
      );
    });
    m.toy(
      {
        name: 'hopscotch',
        kind: 'once',
        secs: 2.6,
        sound: 'click',
        says: [
          'Hop, hop, two feet, hop. You stepped on a line.',
          'Seven! Granny can do it in slippers.',
          'It’s been the same game since Easter.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-5 * e, 0, 0], time: 2.4 }, () =>
          m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.48 }, () =>
            m.part('slate', (t) => ball(t, 2.5 * e, 0.045, 0.02, 0.065, 0.55, 9, 4), satin),
          ),
        ),
    );
  },
});

/** The archway court: whatever you hang out of one window comes in at the other, with a note on it. */
const room: RoomRecipe = {
  v: 1,
  id: 'R103-2',
  name: 'Archway court',
  w: 9,
  d: 5.8,
  h: 3.7,
  floor: 'parquet',
  paper: 'half',
  dim: 0.4,
  paint: { floor: 'crust', floor2: 'larch', wood: 'oak', trim: 'cream2', wall: 'honey', wall2: 'brick' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.2, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.2, w: 1.5, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: -0.4, w: 2.4, h: 1.75, up: 0.45, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'left', along: 2.15, w: 0.95, h: 1.15, up: 2.35, bars: 'none' },
    { kind: 'window', wall: 'right', along: -2.15, w: 0.95, h: 1.15, up: 2.35, bars: 'none' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.1, h: 1.2, up: 1.2 },
  ],
  pieces: [
    { p: 'in_r103_2_line', at: [0, 0, 2.2], o: { w: 8.96, y: 3.3 } },
    { p: 'in_r103_2_drape', at: [3.86, 0, 1.98], o: { w: 1.15, y: 3.62, h: 1.3, a: 'tomato', b: 'cream2' } },
    { p: 'in_r103_2_drape', at: [-3.86, 0, 1.98], o: { w: 1.15, y: 3.62, h: 1.3, a: 'tomato', b: 'cream2' } },
    { p: 'in_r103_2_arch', wall: ['back', -0.4], o: { w: 2.4, h: 1.75, up: 0.45 } },
    { p: 'in_r103_2_opposite', wall: ['back', -0.4, 0.45], o: { w: 2.4, h: 1.75 } },
    { p: 'in_r103_2_hopscotch', at: [-0.2, 0, -0.75], deg: 0 },
    { p: 'in_r103_2_basket', at: [-0.15, 0.56, 2.62] },
    { p: 'in_r103_2_clock', wall: ['back', 2.55, 1.75], o: { r: 0.42 } },
    { p: 'in_r103_2_lamp', at: [2.55, 0, 2.45], o: { h: 1.75 } },
    { p: 'in_r103_2_lamp', at: [-1.95, 0, 0.35], o: { h: 1.9, skin: 'tomato' } },
    { p: 'in_counter', wall: ['left', -0.45], o: { w: 2, skin: 'teal', has: 'both' } },
    { p: 'in_rug', at: [0.35, 0, 0.75], o: { w: 2.6, d: 1.5, kind: 'border', a: 'teal', b: 'cream2' } },
    { p: 'in_r103_2_pigeons', at: [0.55, 0.02, 0.7], deg: -12 },
    { nook: 'table', at: [2.05, 0, -1.3] },
    {
      p: 'in_bed',
      wall: ['right', -1.0],
      o: { w: 1.5, l: 1.9, quilt: 'tomato', pattern: 'stripes', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: ['right', 0.75] },
    { nook: 'fond', at: [-2.75, 0, -1.95], deg: -85 },
    { p: 'in_doormat', at: [-1.4, 0, -2.5], o: { skin: 'teal' } },
  ],
};
export default room;
