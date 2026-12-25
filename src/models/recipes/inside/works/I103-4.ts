import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { cup, lampOn } from '../../../kit/shelves/insideHome';
import { beltOf, eyes, flat, mouse, mouth, shiny, TAU } from './_works-one';

/** The nut and bolt works: the nut goes all the way up, and then it goes back. The one left over has an office. */

/** A nut lying flat, `R` to its corners, `h` thick: six sides and a round hole. */
function nutOn(m: RoomMaker, c: string, R: number, h: number, hole = 0.56): void {
  m.part(
    c,
    (t) => {
      const out = (i: number, k = 1): P2 => p(cos((i / 6) * TAU) * R * k, sin((i / 6) * TAU) * R * k);
      const N = 18;
      const inn = (i: number): P2 => p(cos((i / N) * TAU) * R * hole, sin((i / N) * TAU) * R * hole);
      // (Each of its rim's points looks at the hole's.)
      const rim = (i: number, k: number): P2 => {
        const a = Math.floor(i / 3);
        const f = (i % 3) / 3;
        const [q, r] = [out(a, k), out(a + 1, k)];
        return p(q[0] + (r[0] - q[0]) * f, q[1] + (r[1] - q[1]) * f);
      };
      const e = Math.min(h * 0.16, R * 0.08);
      for (let i = 0; i < N; i++) {
        const mid = cos(((i + 0.5) / N) * TAU);
        const mis = sin(((i + 0.5) / N) * TAU);
        const [a, b, c1, d] = [rim(i, 1), rim(i + 1, 1), rim(i, 0.93), rim(i + 1, 0.93)];
        const [f, g] = [inn(i), inn(i + 1)];
        facing(
          t,
          [v(a[0], e, a[1]), v(b[0], e, b[1]), v(b[0], h - e, b[1]), v(a[0], h - e, a[1])],
          [mid, 0, mis],
        );
        facing(
          t,
          [v(a[0], h - e, a[1]), v(b[0], h - e, b[1]), v(d[0], h, d[1]), v(c1[0], h, c1[1])],
          [mid, 1, mis],
        );
        facing(t, [v(a[0], e, a[1]), v(b[0], e, b[1]), v(d[0], 0, d[1]), v(c1[0], 0, c1[1])], [mid, -1, mis]);
        facing(t, [v(c1[0], h, c1[1]), v(d[0], h, d[1]), v(g[0], h, g[1]), v(f[0], h, f[1])], [0, 1, 0]);
        facing(t, [v(f[0], 0, f[1]), v(g[0], 0, g[1]), v(g[0], h, g[1]), v(f[0], h, f[1])], [-mid, 0, -mis]);
      }
    },
    { gloss: 0.9, crease: 30 },
  );
}
/** A bolt standing on its head. */
function boltOn(m: RoomMaker, c: string, r: number, h: number, head = c, turns = 9): void {
  const k = r * 0.95;
  m.part(
    head,
    (t) => {
      const q = Array.from({ length: 6 }, (_, i) =>
        p(cos((i / 6) * TAU) * r * 1.85, sin((i / 6) * TAU) * r * 1.85),
      );
      for (let i = 0; i < 6; i++) {
        const [a, b] = [q[i]!, q[(i + 1) % 6]!];
        const n: [number, number, number] = [a[0] + b[0], 0, a[1] + b[1]];
        facing(t, [v(a[0], 0, a[1]), v(b[0], 0, b[1]), v(b[0], k * 0.9, b[1]), v(a[0], k * 0.9, a[1])], n);
        facing(
          t,
          [
            v(a[0], k * 0.9, a[1]),
            v(b[0], k * 0.9, b[1]),
            v(b[0] * 0.92, k, b[1] * 0.92),
            v(a[0] * 0.92, k, a[1] * 0.92),
          ],
          [n[0], 2, n[2]],
        );
        facing(t, [v(a[0] * 0.92, k, a[1] * 0.92), v(b[0] * 0.92, k, b[1] * 0.92), v(0, k, 0)], [0, 1, 0]);
      }
    },
    { gloss: 0.9, crease: 30 },
  );
  m.part(
    c,
    (t) => lathe(t, [p(r * 0.9, k * 0.9), p(r * 0.9, h - r * 0.25), p(r * 0.7, h), p(0, h)], 18),
    shiny,
  );
  m.part(
    `${c}+`,
    (t) => {
      const n = turns * 12;
      pipe(
        t,
        Array.from({ length: n + 1 }, (_, i) =>
          v(
            cos((i / 12) * TAU) * r * 0.92,
            k + 0.1 * r + ((h - k - r * 0.45) * i) / n,
            sin((i / 12) * TAU) * r * 0.92,
          ),
        ),
        r * 0.1,
        4,
      );
    },
    shiny,
  );
}

/** The bolt that goes up out of sight and the nut that is on its way: with it goes somebody's morning tea. */
export const climb = piece({
  id: 'in_i103_4_climb',
  name: 'Bolt, and a nut on its way up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How thick', 0.56, 0.3, 0.9, 0.02),
    h: size('How tall', 4, 2, 5, 0.1),
    skin: skin('steel'),
    nut: skin('tomato', 'The nut'),
  },
  build(o, m) {
    const { r, h } = o;
    boltOn(m, o.skin, r, h, 'pool', 11);
    const up = h - r * 3.1;
    m.toy(
      {
        name: 'nut',
        on: true,
        sound: 'creak',
        says: [
          'Up it goes. Righty-tighty.',
          'At the top it has a look round. Then it comes back.',
          'It’s been up nine hundred times. It says the view’s better in spring.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, up, 0], every: 26 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 9.42, every: 26, phase: 0.75 }, () => {
            m.at({ at: [0, r * 1.05, 0] }, () => {
              nutOn(m, o.nut, r * 2.25, r * 1.15, 0.45);
              m.at({ at: [0, r * 1.15, 0] }, () => {
                m.at({ at: [r * 1.55, 0, 0], deg: -90, scale: 1.25 }, () => mouse(m, 'mist', 'scarf'));
                m.at({ at: [r * 1.1, 0, r * 1.05], scale: 1.7 }, () => cup(m, 0, 0, 0, 'sunflower'));
                m.at({ at: [-r * 1.5, 0, -r * 0.2], deg: 30, scale: 1.05 }, () => {
                  m.part('snow', (t) => drum(t, 0, 0, 0, 0.02, 0.17, 12, 0.006), shiny);
                  m.part('icing', (t) => dome(t, 0, 0.02, 0, 0.12, 0.13, 10, 4), { gloss: 0.6 });
                  m.part('red', (t) => ball(t, 0, 0.18, 0, 0.035, 1, 6, 4), shiny);
                });
              });
            });
          }),
        );
      },
    );
    m.solidRound(0, 0, r * 2.2, 3);
    m.place([0.4, 0, -r * 2.2 - 0.7], 'watch', 'stand', 180);
  },
});

/** There is always one left over. This one has been made manager. */
export const office = piece({
  id: 'in_i103_4_office',
  name: 'The office of the one left over',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.7, 2, 3.6, 0.1), skin: skin('navy') },
  build(o, m) {
    const [a, d] = [o.w / 2, 1.05];
    // Two low walls and two high ones, of glass from the waist; a door that is only a gap.
    m.part('powder', (t) => soft(t, -a, a, 0, 0.05, -d, d, 0.02), { gloss: 0.05 });
    m.part(
      o.skin,
      (t) => {
        soft(t, -a, a, 0, 0.8, d - 0.06, d + 0.04, 0.02, true);
        soft(t, a - 0.08, a + 0.02, 0, 0.8, -d, d, 0.02, true);
        for (const [x, z] of [
          [-a, d],
          [a - 0.03, d],
          [a - 0.03, -d],
          [0, d],
        ] as const)
          soft(t, x - 0.05, x + 0.05, 0, 2.15, z - 0.05, z + 0.05, 0.02);
        soft(t, -a, a, 2.1, 2.2, d - 0.05, d + 0.05, 0.02);
        soft(t, a - 0.08, a + 0.02, 2.1, 2.2, -d, d, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(
      'ice',
      (t) => {
        facing(t, [v(-a, 0.8, d), v(a, 0.8, d), v(a, 2.1, d), v(-a, 2.1, d)], [0, 0, -1]);
        facing(
          t,
          [v(a - 0.03, 0.8, -d), v(a - 0.03, 0.8, d), v(a - 0.03, 2.1, d), v(a - 0.03, 2.1, -d)],
          [-1, 0, 0],
        );
      },
      { gloss: 1, clear: true, casts: false },
    );
    m.at({ at: [0.05, 0.05, 0.05] }, () => {
      m.part(
        'oak',
        (t) => {
          soft(t, -0.72, 0.72, 0.66, 0.74, -0.36, 0.36, 0.02);
          for (const s of [-1, 1]) soft(t, s * 0.5 - 0.2, s * 0.5 + 0.2, 0, 0.67, -0.3, 0.3, 0.02);
        },
        { gloss: 0.4 },
      );
      m.part(
        'gold',
        (t) => {
          soft(t, -0.3, 0.12, 0.74, 0.86, -0.33, -0.28, 0.01);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 4; i++) box(t, -0.24 + i * 0.08, -0.2 + i * 0.08, 0.78, 0.82, -0.336, -0.33);
        },
        flat,
      );
      m.part('paper', (t) => {
        for (let i = 0; i < 7; i++)
          soft(
            t,
            0.24 + (i % 2) * 0.02,
            0.6 + (i % 2) * 0.02,
            0.74 + i * 0.022,
            0.76 + i * 0.022,
            -0.2,
            0.22,
            0.004,
          );
      });
      m.at({ at: [-0.52, 0.74, 0.08], scale: 1.2 }, () => lampOn(m, 'leaf'));
      m.toy(
        {
          name: 'the one left over',
          kind: 'once',
          secs: 2.4,
          sound: 'type',
          says: [
            '“And where do YOU go?” “…Nowhere, sir.” “Good man.”',
            'Every kit has one. This one’s got a pension.',
            '“I don’t hold anything together. I manage.”',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.6 }, () =>
            m.at({ at: [-0.04, 0.45, 0.62], tip: 0 }, () => {
              // A bolt in a tie, who sits up very straight.
              m.at({ at: [0, 1.0, 0], lean: 180 }, () => boltOn(m, 'silver', 0.17, 0.95, 'steel', 6));
              eyes(m, 0, 0.72, -0.17, 0.085, 0.17, [0, -0.2]);
              m.part('ink', (t) => mouth(t, 0, 0.55, -0.19, 0.12, 0.5, 0.013));
              m.part(
                'tomato',
                (t) => {
                  board(
                    t,
                    [p(-0.045, 0.44), p(0.045, 0.44), p(0.075, 0.12), p(0, 0.03), p(-0.075, 0.12)],
                    -0.205,
                    0.02,
                  );
                  board(t, [p(-0.05, 0.5), p(0.05, 0.5), p(0.03, 0.42), p(-0.03, 0.42)], -0.215, 0.03);
                },
                { gloss: 0.4 },
              );
            }),
          ),
      );
      m.part(
        'tomato',
        (t) => {
          soft(t, -0.28, 0.28, 0.4, 0.5, 0.42, 0.88, 0.04);
          soft(t, -0.26, 0.26, 0.5, 1.15, 0.8, 0.9, 0.05);
          pipe(t, [v(0, 0, 0.64), v(0, 0.42, 0.64)], 0.05, 6);
        },
        { gloss: 0.2 },
      );
    });
    m.at({ at: [-a + 0.32, 0.05, d - 0.35] }, () => {
      m.part('terracotta', (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.18, 0.28), p(0, 0.26)], 11));
      m.part(
        'leaf',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const g = i * 0.9;
            pipe(
              t,
              bend([0, 0.26, 0], [cos(g) * 0.12, 0.75, sin(g) * 0.12], [cos(g) * 0.3, 0.62, sin(g) * 0.3], 4),
              [0.02, 0.045, 0.045, 0.02, 0.005],
              5,
            );
          }
        },
        { gloss: 0.4 },
      );
    });
    m.solid(-a, a, d - 0.06, d + 0.05, 2.1);
    m.solid(a - 0.08, a + 0.02, -d, d, 2.1);
    m.solid(-0.72, 0.8, -0.32, 0.95, 1.4);
    m.place([-0.3, 0.05, -0.8], 'rest', 'stand', 180);
  },
});

/** A spanner on a nut: up you go, down you go. */
export const seesaw = piece({
  id: 'in_i103_4_seesaw',
  name: 'Spanner see-saw',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 3.3, 2, 4.4, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const a = o.l / 2;
    m.at({ at: [0, 0.32, 0.16], lean: -90 }, () => nutOn(m, 'tomato', 0.38, 0.32, 0.5));
    m.toy(
      {
        name: 'see-saw',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Lefty-loosey. Righty-tighty. Whee-y.',
          'Size nineteen. Fits two.',
          'It’s a tool. It’s a very relaxed tool.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.68, 0], by: 0.21, every: 2 }, () =>
          m.at({ at: [0, 0.68, 0], tip: 9 }, () => {
            m.part(
              o.skin,
              (t) => {
                soft(t, -a + 0.5, a - 0.45, 0, 0.13, -0.17, 0.17, 0.04);
                // An open jaw at one end, a ring at the other.
                const q: P2[] = [
                  p(0, -0.18),
                  p(0.2, -0.36),
                  p(0.62, -0.36),
                  p(0.7, -0.24),
                  p(0.4, -0.15),
                  p(0.34, 0),
                  p(0.4, 0.15),
                  p(0.7, 0.24),
                  p(0.62, 0.36),
                  p(0.2, 0.36),
                  p(0, 0.18),
                ];
                m.at({}, () => {
                  const face = (y: number, n: number) => {
                    const c = v(a - 0.4, y, 0);
                    q.forEach((b, i) => {
                      const e = q[(i + 1) % q.length]!;
                      facing(t, [c, v(a - 0.6 + b[0], y, b[1]), v(a - 0.6 + e[0], y, e[1])], [0, n, 0]);
                    });
                  };
                  face(0.14, 1);
                  face(-0.01, -1);
                  q.forEach((b, i) => {
                    const e = q[(i + 1) % q.length]!;
                    facing(
                      t,
                      [
                        v(a - 0.6 + b[0], -0.01, b[1]),
                        v(a - 0.6 + e[0], -0.01, e[1]),
                        v(a - 0.6 + e[0], 0.14, e[1]),
                        v(a - 0.6 + b[0], 0.14, b[1]),
                      ],
                      [e[1] - b[1], 0, b[0] - e[0]],
                    );
                  });
                });
                hoop(t, -a + 0.3, 0.065, 0, 0.29, 0.1, 18, 7);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                for (const x of [-a + 0.92, a - 1.0]) soft(t, x - 0.2, x + 0.2, 0.12, 0.2, -0.2, 0.2, 0.035);
              },
              { gloss: 0.3 },
            );
            m.part(
              'gunmetal',
              (t) => {
                for (const x of [-a + 1.18, a - 1.26]) {
                  pipe(t, [v(x, 0.1, 0), v(x, 0.42, 0)], 0.025, 5);
                  pipe(t, [v(x, 0.42, -0.15), v(x, 0.42, 0.15)], 0.028, 6);
                }
              },
              shiny,
            );
          }),
        ),
    );
    m.solid(-a, a, -0.36, 0.36, 0.8);
    m.place([0, 0, 0.85], 'play', 'stand', 0);
  },
});

/** He came for the nuts. He has been told, now. */
export const squirrel = piece({
  id: 'in_i103_4_squirrel',
  name: 'Squirrel with a nut',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.7, 0.8, 3, 0.1), skin: skin('tangerine') },
  build(o, m) {
    const c = o.skin;
    m.at({ at: [0, 0, 0] }, () => nutOn(m, 'pool', 0.52, 0.34, 0.4));
    m.at({ at: [0, 0.34, 0], scale: o.s }, () =>
      m.toy(
        {
          name: 'squirrel',
          kind: 'once',
          secs: 2.4,
          sound: 'clunk',
          says: [
            'Clonk. That’s his tooth gone. (It’ll grow back.)',
            '“Mixed nuts,” said the advert.',
            'He’s buried four hundred. In the car park.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.09, every: 0.4 }, () => {
            m.part(
              c,
              (t) => {
                ball(t, 0, 0.17, 0.03, 0.14, 1.15, 11, 7);
                ball(t, 0, 0.42, -0.03, 0.115, 0.95, 11, 7);
                for (const s of [-1, 1]) {
                  lathe(t, [p(0.034, 0.5), p(0.03, 0.55), p(0, 0.62)], 6, s * 0.065, 0);
                  pipe(t, [v(s * 0.11, 0.26, -0.03), v(s * 0.1, 0.22, -0.16)], [0.036, 0.03], 6);
                  ball(t, s * 0.075, 0.03, -0.08, 0.052, 0.65, 7, 4);
                }
                pipe(
                  t,
                  bend([0, 0.06, 0.14], [0, 0.1, 0.5], [0, 0.62, 0.3], 7),
                  [0.05, 0.085, 0.115, 0.13, 0.135, 0.12, 0.09, 0.05],
                  9,
                );
              },
              { gloss: 0.1 },
            );
            m.part('cream2', (t) => {
              ball(t, 0, 0.16, -0.065, 0.09, 1.15, 9, 6);
              ball(t, 0, 0.39, -0.1, 0.06, 0.75, 8, 5);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.052, 0.455, -0.128, 0.018, 1.2, 6, 4);
                ball(t, 0, 0.415, -0.158, 0.014, 0.8, 5, 3);
              },
              shiny,
            );
            m.at({ at: [0, 0.22, -0.2], lean: -78 }, () => nutOn(m, 'silver', 0.115, 0.07, 0.5));
          }),
      ),
    );
  },
});

/** Nuts and bolts go by in pairs. One pair has just been married. */
export const line = piece({
  id: 'in_i103_4_belt',
  name: 'Pairs, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5.2, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    const cs = ['steel', 'brass', 'silver', 'copper', 'steel', 'brass'];
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 18,
        skin: o.skin,
        sound: 'clunk',
        says: [
          'There’s somebody for everybody. M12, mostly.',
          'Aww. Look at those two.',
          'They met on the shop floor.',
        ],
      },
      (i) => {
        m.at({ at: [-0.17, 0, 0] }, () => boltOn(m, cs[i]!, 0.085, 0.46, cs[i]!, 5));
        m.at({ at: [0.15, 0.17, 0.05], lean: -90 }, () => nutOn(m, cs[i]!, 0.17, 0.1));
        if (i === 2) {
          m.part(
            'soot',
            (t) => {
              drum(t, -0.17, 0, 0.46, 0.49, 0.15, 12, 0.006);
              drum(t, -0.17, 0, 0.48, 0.66, 0.095, 12, 0.01);
            },
            shiny,
          );
          m.part(
            'paper',
            (t) => {
              dome(t, 0.15, 0.3, 0.02, 0.13, 0.1, 10, 3);
              facing(
                t,
                [v(0.03, 0.34, 0.12), v(0.27, 0.34, 0.12), v(0.33, 0.02, 0.24), v(-0.02, 0.02, 0.24)],
                [0, 0.2, -1],
              );
            },
            { gloss: 0.1 },
          );
          m.part('flamingo', (t) => {
            for (let k = 0; k < 4; k++) ball(t, 0.06 + k * 0.06, 0.4, -0.02, 0.032, 1, 6, 4);
          });
        }
      },
    );
    m.place([o.w * 0.12, 0, 0.8], 'work', 'work', 0);
    m.place([-o.w * 0.3, 0, 0.8], 'work', 'work', 0);
  },
});

/** A nut to eat off and nuts to sit on; in the bowl, the other sort. */
export const table = piece({
  id: 'in_i103_4_lunch',
  name: 'Lunch on a nut',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('leaf') },
  build(o, m) {
    m.at({}, () => nutOn(m, o.skin, 0.62, 0.66, 0.3));
    m.part('cream2', (t) => drum(t, 0, 0, 0.64, 0.7, 0.44, 18, 0.015), { gloss: 0.5 });
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0.7), p(0.1, 0.7), p(0.23, 0.86), p(0.2, 0.86), p(0, 0.78)], 14),
      shiny,
    );
    m.part(
      'toast',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const g = i * 2.4;
          const k = 0.15 * Math.sqrt(i / 11);
          ball(t, cos(g) * k, 0.86 + (0.15 - k) * 0.4, sin(g) * k, 0.05, 1.2, 6, 4);
        }
      },
      { gloss: 0.5 },
    );
    for (const [x, z, c] of [
      [1.0, 0.1, 'sunflower'],
      [-0.95, 0.35, 'tomato'],
    ] as const) {
      m.at({ at: [x, 0, z] }, () => {
        nutOn(m, c, 0.33, 0.45, 0.3);
        m.part('snow', (t) => drum(t, 0, 0, 0.44, 0.48, 0.2, 13, 0.015));
      });
      m.solidRound(x, z, 0.3, 0.45);
      m.place([x, 0.46, z], 'eat', 'sit', x > 0 ? 84 : -72);
    }
    m.solidRound(0, 0, 0.6, 0.7);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I103-4',
  name: 'Nut and bolt works',
  w: 13,
  d: 7.8,
  h: 4.1,
  shape: 'cut',
  floor: 'concrete',
  paper: 'half',
  paint: { floor: 'powder', floor2: 'cloud', wall2: 'blue', one: 'red' },
  says: [
    'Righty-tighty. That’s the whole course.',
    'There was one left over. There’s always one left over.',
    'It’s holding the roof up. I think. Is it?',
    'It’s gone up. It’ll be down by lunch.',
    'Don’t feed the squirrel. He’s on washers.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.8, c: 'navy' },
    { kind: 'window', wall: 'back', along: -1.6, w: 1.8, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 1.7, w: 1.8, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.5, w: 1.8, h: 1.6, up: 1.4, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i103_4_climb', at: [3.1, 0, 1.75], o: { r: 0.6, h: 4 } },
    { p: 'in_i103_4_belt', at: [-1.2, 0, 2.6], o: { w: 5.2 } },
    { p: 'in_i103_4_office', at: [-4.55, 0, 0.35], deg: 0, flip: true, o: { w: 2.7 } },
    { p: 'in_i103_4_seesaw', at: [-0.1, 0, 0.35], deg: -7 },
    { p: 'in_i103_4_squirrel', at: [-3.0, 0, -2.2], deg: 14 },
    { p: 'in_i103_4_lunch', at: [4.2, 0, -1.7], deg: 10 },
    { p: 'in_w1_lamp', at: [4.2, 0, -1.4], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [0, 0, 0.0], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-3.4, 0, -1.4], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_doormat', at: [0, 0, -3.5], o: { w: 1.6 } },
  ],
};
export default room;
