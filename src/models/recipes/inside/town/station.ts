import { count, piece, size, skin } from '../../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  TAU,
  bx,
  chip,
  critter,
  egg,
  eyes,
  flat,
  fowl,
  half,
  mat,
  matt,
  plate,
  rod,
  shiny,
  warp,
} from './_rest';

/** Under the big clock: one train has just gone, one is just coming, and somebody is not quite ready. */

/** Rails along the back, sleepers, and the platform's edge with a yellow line to stand behind. */
export const rails = piece({
  id: 'in_station_rails',
  name: 'Rails',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 13, 4, 16, 0.1), ends: size('Room for trains at each end', 2.3, 0, 4, 0.1) },
  build(o, m) {
    const x = o.l / 2;
    m.part('gravel', (t) => mat(t, -x, x, -0.75, 0.75, 0.012), { ...flat, gloss: 0 });
    m.part(
      'umber',
      (t) => {
        const n = Math.round(o.l / 0.62);
        for (let i = 0; i < n; i++) bx(t, -x + ((i + 0.5) * o.l) / n, 0.0, 0, 0.24, 0.07, 1.36, 0.02);
      },
      matt,
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1]) bx(t, 0, 0.06, s * 0.46, o.l, 0.08, 0.07, 0.015);
      },
      shiny,
    );
    m.part('sunflower', (t) => mat(t, -x, x, -1.12, -0.98, 0.014), flat);
    m.part('snow', (t) => mat(t, -x, x, -0.93, -0.8, 0.014), flat);
    m.solid(-x + o.ends, x - o.ends, -0.75, 0.75, 0.5);
  },
});

/** A tunnel's mouth to go against a wall, for something to come out of. */
export const tunnel = piece({
  id: 'in_station_tunnel',
  name: 'Way out for trains',
  shelf: 'walls',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.9, 1.4, 3, 0.1), skin: skin('brick') },
  build(o, m) {
    const r = o.w / 2;
    m.part(
      'ink',
      (t) =>
        board(
          t,
          [
            p(-r, 0),
            p(r, 0),
            p(r, 1.35),
            ...Array.from({ length: 11 }, (_, i) =>
              p(cos(((i + 1) / 12) * 3.1416) * r, 1.35 + sin(((i + 1) / 12) * 3.1416) * r),
            ),
            p(-r, 1.35),
          ],
          -0.05,
          0.03,
          0,
        ),
      flat,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 11; i++) {
          const [a, b] = [(i / 11) * 3.1416, ((i + 0.93) / 11) * 3.1416];
          const q = (c: number, k: number): P2 => p(cos(c) * k, 1.35 + sin(c) * k);
          board(t, [q(a, r), q(a, r + 0.26), q(b, r + 0.26), q(b, r)], -0.2, 0.2, 0.012);
        }
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++) bx(t, s * (r + 0.13), i * 0.337, -0.1, 0.26, 0.32, 0.2, 0.015);
      },
      { gloss: 0.1 },
    );
    m.solid(-r - 0.26, r + 0.26, -0.2, 0, 2.4);
  },
});

/** The one just gone: a red lamp, a hanky, and a hat that has been left behind. */
export const gone = piece({
  id: 'in_station_gone',
  name: 'Train that has just gone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('poppy'), b: skin('butter', 'And') },
  build(o, m) {
    m.toy(
      {
        name: 'train that has just gone',
        kind: 'once',
        secs: 4,
        sound: 'toot',
        says: [
          'You’ve just missed it. Everybody’s always just missed it.',
          'Goodbye! Goodbye! …Was that ours?',
          'It leaves at five past. It’s always five past.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0], by: 0.02, every: 0.5 }, () => {
          m.part(
            o.a,
            (t) => {
              bx(t, 0, 0.34, 0, 1.24, 0.86, 1.5, 0.06);
            },
            shiny,
          );
          m.part(
            o.b,
            (t) => {
              bx(t, 0, 1.18, 0, 1.22, 0.56, 1.48, 0.05);
            },
            half,
          );
          m.part(
            `${o.a}-`,
            (t) =>
              warp(
                t,
                (q) => drum(q, 0, 0, -0.8, 0.8, 0.66, 20, 0.05),
                (x, y, z) => [x, 1.72 + z * 0.4, y],
              ),
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              bx(t, 0, 1.14, 0, 1.27, 0.05, 1.53, 0.02);
              bx(t, 0, 0.36, 0, 1.27, 0.05, 1.53, 0.02);
            },
            shiny,
          );
          m.part(
            'screen',
            (t) => {
              for (const s of [-1, 1])
                board(
                  t,
                  [
                    p(s * 0.3 - 0.2, 1.26),
                    p(s * 0.3 + 0.2, 1.26),
                    p(s * 0.3 + 0.2, 1.62),
                    p(s * 0.3 - 0.2, 1.62),
                  ],
                  -0.76,
                  0.03,
                  0.01,
                );
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-0.45, 0.4])
                  warp(
                    t,
                    (q) => drum(q, 0, 0, -0.05, 0.05, 0.22, 16, 0.02),
                    (a, b, c) => [s * 0.46 + b, 0.32 + a, z + c],
                  );
              for (const s of [-1, 1]) {
                warp(
                  t,
                  (q) => drum(q, 0, 0, 0, 0.12, 0.09, 12, 0.02),
                  (a, b, c) => [s * 0.36 + a, 0.44 + c, -0.75 - b],
                );
              }
            },
            half,
          );
          m.part(
            'neonpink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.48, 0.78, -0.78, 0.08, 1, 10, 6);
            },
            { glow: 1, casts: false },
          );
          // A paw out of the window, waving a hanky at everybody.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.3, 1.4, -0.8], by: 0.4, every: 0.67 }, () => {
            m.part(
              'umber',
              (t) => {
                pipe(t, [v(-0.3, 1.4, -0.72), v(-0.36, 1.52, -0.95), v(-0.42, 1.78, -1.0)], 0.06, 7);
                ball(t, -0.42, 1.82, -1.0, 0.075, 1, 8, 5);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const f of [-1, 1])
                  facing(
                    t,
                    [v(-0.42, 1.86, -1.0), v(-0.62, 1.98, -1.02), v(-0.78, 1.8, -1.0), v(-0.62, 1.68, -1.02)],
                    [0, 0, f],
                  );
              },
              flat,
            );
          });
        }),
    );
    m.lamp([0, 0.9, -1.1], 'neonpink', 0.8, 2.4);
    m.solid(-0.65, 0.65, -0.8, 0.78, 2);
  },
});

/** The one just coming: a round nose, a smile, and steam. Tapped, it is here. */
export const coming = piece({
  id: 'in_station_coming',
  name: 'Train that is just coming',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('teal'), b: skin('sunflower', 'And') },
  build(o, m) {
    m.toy(
      {
        name: 'train that is just coming',
        kind: 'once',
        secs: 5,
        sound: 'horn',
        says: [
          'Toot! It’s here! …It’s gone back to check it locked the shed.',
          'The train now arriving is arriving now.',
          'It’s early. It’s yesterday’s.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0, -1.7], time: 1.1 }, () => {
          m.part(
            o.a,
            (t) => {
              warp(
                t,
                (q) => drum(q, 0, 0, 0, 1.35, 0.56, 24, 0.05),
                (x, y, z) => [x, 1.02 + z, y - 0.5],
              );
              bx(t, 0, 0.34, 0.2, 0.95, 0.2, 1.7, 0.03);
            },
            shiny,
          );
          m.part(
            o.b,
            (t) => {
              for (const z of [-0.36, 0.2])
                warp(
                  t,
                  (q) => drum(q, 0, 0, 0, 0.08, 0.58, 24, 0.015),
                  (x, y, c) => [x, 1.02 + c, y + z],
                );
              lathe(t, [p(0.13, 1.5), p(0.12, 1.85), p(0.21, 1.98), p(0.21, 2.06), p(0, 2.02)], 14, 0, -0.18);
              dome(t, 0, 1.5, 0.4, 0.17, 0.2, 12, 4);
            },
            shiny,
          );
          m.part('butter', (t) => plate(t, 0, 1.02, -0.5, 0.47, 0.05, 26), half);
          eyes(m, 1.12, -0.58, 0.17, 0.06);
          m.part(
            'coral',
            (t) => {
              for (const s of [-1, 1]) board(t, round(12, 0.07, s * 0.3, 0.93), -0.565, 0.015, 0);
            },
            flat,
          );
          m.part(
            'ink',
            (t) => pipe(t, bend([-0.16, 0.9, -0.57], [0, 0.76, -0.57], [0.16, 0.9, -0.57], 5), 0.02, 5),
            flat,
          );
          m.part(
            'poppy',
            (t) => {
              bx(t, 0, 0.3, -0.56, 1.24, 0.17, 0.12, 0.03);
              warp(
                t,
                (q) => board(q, [p(-0.5, 0), p(0.5, 0), p(0.62, -0.24), p(-0.62, -0.24)], -0.04, 0.08, 0.01),
                (x, y, z) => [x, 0.31 + y, -0.62 + y * 0.6 + z],
              );
              for (const s of [-1, 1])
                for (const z of [-0.18, 0.42])
                  warp(
                    t,
                    (q) => drum(q, 0, 0, -0.05, 0.05, 0.25, 16, 0.02),
                    (a, b, c) => [s * 0.46 + b, 0.34 + a, z + c],
                  );
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, 0, 1.68, -0.5, 0.1, 1, 10, 6), { glow: 1.2, casts: false });
          for (let i = 0; i < 4; i++)
            m.move(
              { k: 'flicker', at: [0, 2.15, -0.18], by: 0.25, rate: 0.5, rise: 0.8 },
              () =>
                m.part(
                  'snow',
                  (t) => ball(t, (i - 1.5) * 0.13, 2.22 + (i % 2) * 0.12, -0.18, 0.15, 1, 9, 5),
                  { casts: false },
                ),
              false,
            );
        });
      },
    );
    m.lamp([0, 1.6, -1.4], 'bulb', 1.6, 4);
    m.solid(-0.65, 0.65, -0.72, 1.0, 1.6);
  },
});

/** The clock over everything: it tells the town's own time, and it has a bird's opinion on it. */
export const clock = piece({
  id: 'in_station_clock',
  name: 'Station clock',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.2, 2, 4.5, 0.1), r: size('How big', 0.62, 0.3, 1, 0.02), skin: skin('leaf') },
  build(o, m) {
    m.part(
      `${o.skin}-`,
      (t) => {
        lathe(
          t,
          [
            p(0.36, 0),
            p(0.34, 0.12),
            p(0.16, 0.24),
            p(0.12, 0.5),
            p(0.09, o.h - o.r * 2 - 0.1),
            p(0.15, o.h - o.r * 2),
            p(0, o.h - o.r * 2 + 0.02),
          ],
          16,
        );
        for (const s of [-1, 1])
          pipe(
            t,
            bend(
              [0, o.h - o.r * 2 - 0.35, 0],
              [s * 0.45, o.h - o.r * 2 - 0.4, 0],
              [s * 0.4, o.h - o.r * 2 + 0.02, 0],
              6,
            ),
            0.035,
            6,
          );
      },
      shiny,
    );
    const y = o.h - o.r;
    const round2 = (z0: number, z1: number, r: number, c: string, q: PartOptions) =>
      m.part(
        c,
        (t) =>
          warp(
            t,
            (u) => drum(u, 0, 0, z0, z1, r, 30, 0.02),
            (x, a, z) => [x, y + z, -a],
          ),
        q,
      );
    round2(-0.16, 0.16, o.r, o.skin, shiny);
    round2(-0.185, 0.185, o.r * 0.86, 'ivory', { gloss: 0.6, glow: 0.12, casts: true });
    for (const f of [0, 180])
      m.at({ deg: f }, () => {
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * TAU;
              const [c, s] = [sin(a), cos(a)];
              const q = i % 3 ? 0.012 : 0.022;
              facing(
                t,
                [
                  v(-c * o.r * 0.8 + s * q, y + s * o.r * 0.8 + c * q, -0.192),
                  v(-c * o.r * 0.8 - s * q, y + s * o.r * 0.8 - c * q, -0.192),
                  v(-c * o.r * 0.68 - s * q, y + s * o.r * 0.68 - c * q, -0.192),
                  v(-c * o.r * 0.68 + s * q, y + s * o.r * 0.68 + c * q, -0.192),
                ],
                [0, 0, -1],
              );
            }
          },
          flat,
        );
        m.move({ k: 'hand', axis: [0, 0, 1], at: [0, y, -0.2], of: 'hour' }, () =>
          m.part(
            'ink',
            (t) =>
              board(
                t,
                [p(-0.028, y - 0.08), p(0.028, y - 0.08), p(0.02, y + o.r * 0.44), p(-0.02, y + o.r * 0.44)],
                -0.212,
                0.014,
                0,
              ),
            flat,
          ),
        );
        m.move({ k: 'hand', axis: [0, 0, 1], at: [0, y, -0.21], of: 'minute' }, () =>
          m.part(
            'poppy',
            (t) =>
              board(
                t,
                [p(-0.018, y - 0.1), p(0.018, y - 0.1), p(0.012, y + o.r * 0.7), p(-0.012, y + o.r * 0.7)],
                -0.226,
                0.012,
                0,
              ),
            flat,
          ),
        );
      });
    m.toy(
      {
        name: 'pigeon',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: [
          'He says it’s fast. He’s waiting for a crumb, though, not a train.',
          'He’s got a season ticket.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.5 }, () =>
          m.at({ at: [0, o.h - 0.05, 0], deg: 30, scale: 0.85 }, () =>
            fowl(m, { c: 'slate', wing: 'gunmetal', belly: 'teal', beak: 'icing' }),
          ),
        ),
    );
    m.solidRound(0, 0, 0.36, 2);
  },
});

/** Two bears, one of them going. Hearts. */
export const goodbye = piece({
  id: 'in_station_goodbye',
  name: 'A long goodbye',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('umber'), b: skin('oat', 'And') },
  build(o, m) {
    m.toy(
      {
        name: 'long goodbye',
        kind: 'once',
        secs: 4,
        sound: 'chime',
        says: [
          'Mwah. “Write!” “I’m only going to the shops.”',
          'They do this every morning. He’s back by one.',
          'Mwah. “One more.” Mwah. That was the train.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.45, 0, 0], by: 0.07 * s, every: 1.33 }, () =>
            m.at({ at: [s * 0.36, 0, 0], deg: s * 82, scale: s > 0 ? 1.4 : 1.25 }, () =>
              critter(m, {
                c: s > 0 ? o.a : o.b,
                muzzle: s > 0 ? 'waffle' : 'snow',
                inner: s > 0 ? 'waffle' : 'icing',
                belly: s > 0 ? 'waffle' : 'snow',
                arms: 'front',
                body: () => {
                  if (s < 0) {
                    m.part('flamingo', (t) => lathe(t, [p(0.29, 0.1), p(0.21, 0.3), p(0.13, 0.5)], 14), matt);
                  } else
                    m.part(
                      'navy',
                      (t) => {
                        lathe(t, [p(0.225, 0.14), p(0.2, 0.35), p(0.135, 0.52)], 14);
                      },
                      matt,
                    );
                },
                head: () => {
                  if (s > 0)
                    m.part(
                      'navy',
                      (t) => {
                        drum(t, 0, 0, 0.13, 0.16, 0.27, 16, 0.01);
                        drum(t, 0, 0, 0.15, 0.32, 0.17, 14, 0.04, 0.155);
                      },
                      matt,
                    );
                  else
                    m.part(
                      'poppy',
                      (t) => {
                        for (const k of [-1, 1])
                          egg(t, [0.12 + k * 0.08, 0.2, -0.06], 0.075, 0.055, 0.035, 8, 5);
                        ball(t, 0.12, 0.2, -0.07, 0.03, 1, 6, 4);
                      },
                      matt,
                    );
                },
              }),
            ),
          );
        for (let i = 0; i < 4; i++)
          m.move(
            { k: 'flicker', at: [(i - 1.5) * 0.2, 1.6, 0], by: 0.1, rate: 0.5, rise: 0.7 },
            () => heart(m, (i - 1.5) * 0.2, 1.62 + (i % 2) * 0.16, -0.05, 0.12, 'flamingo'),
            false,
          );
      },
    );
    m.part('chestnut', (t) => bx(t, 1.0, 0, 0.1, 0.5, 0.42, 0.26, 0.04), half);
    m.part(
      'butter',
      (t) => {
        for (const s of [-1, 1]) bx(t, 1.0 + s * 0.14, -0.002, 0.1, 0.05, 0.43, 0.275, 0.01);
        pipe(t, bend([0.9, 0.42, 0.1], [1.0, 0.54, 0.1], [1.1, 0.42, 0.1], 4), 0.02, 5);
      },
      half,
    );
    m.solid(-0.62, 0.72, -0.3, 0.3, 1.4);
    m.solid(0.75, 1.25, -0.03, 0.23, 0.45);
  },
});
/** A heart, `s` across half of it. */
function heart(m: RoomMaker, x: number, y: number, z: number, s: number, c: string): void {
  m.part(
    c,
    (t) =>
      board(
        t,
        [
          p(x, y - s),
          p(x + s, y + s * 0.15),
          p(x + s * 0.85, y + s * 0.65),
          p(x + s * 0.4, y + s * 0.8),
          p(x, y + s * 0.42),
          p(x - s * 0.4, y + s * 0.8),
          p(x - s * 0.85, y + s * 0.65),
          p(x - s, y + s * 0.15),
        ],
        z,
        0.04,
        0.01,
      ),
    { glow: 0.5, casts: false },
  );
}

/** A bench with a suitcase on it; next to it, a suitcase with a bench in it. */
export const benches = piece({
  id: 'in_station_benches',
  name: 'Bench, and suitcase with a bench in it',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('leaf'), wood: skin('larch', 'Wood') },
  build(o, m) {
    const bench = (x: number, y: number, k: number) =>
      m.at({ at: [x, y, 0], scale: k }, () => {
        m.part(
          o.wood,
          (t) => {
            for (let i = 0; i < 4; i++) bx(t, 0, 0.4, -0.2 + i * 0.14, 1.7, 0.05, 0.11, 0.015);
            for (let i = 0; i < 3; i++) bx(t, 0, 0.56 + i * 0.16, 0.3 + i * 0.03, 1.7, 0.11, 0.05, 0.015);
          },
          half,
        );
        m.part(
          o.skin,
          (t) => {
            for (const s of [-1, 1]) {
              pipe(
                t,
                [
                  v(s * 0.72, 0, -0.24),
                  v(s * 0.72, 0.4, -0.2),
                  v(s * 0.72, 0.4, 0.28),
                  v(s * 0.72, 1.0, 0.4),
                ],
                0.035,
                6,
              );
              rod(t, v(s * 0.72, 0.4, 0.26), v(s * 0.72, 0, 0.36), 0.035, 6);
            }
          },
          shiny,
        );
      });
    bench(1.0, 0, 1);
    m.part('poppy', (t) => bx(t, 1.45, 0.45, -0.02, 0.62, 0.42, 0.24, 0.05), half);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) bx(t, 1.45 + s * 0.24, 0.449, -0.02, 0.05, 0.422, 0.25, 0.012);
        pipe(t, bend([1.35, 0.87, -0.02], [1.45, 0.98, -0.02], [1.55, 0.87, -0.02], 4), 0.02, 5);
      },
      shiny,
    );
    // And the other way about.
    const c = 'blue';
    m.part(
      c,
      (t) => {
        bx(t, -1.05, 0, 0.0, 1.9, 0.08, 1.0, 0.03);
        for (const z of [-0.47, 0.47]) bx(t, -1.05, 0.05, z, 1.9, 0.32, 0.07, 0.025);
        for (const s of [-1, 1]) bx(t, -1.05 + s * 0.92, 0.05, 0, 0.07, 0.32, 0.94, 0.025);
      },
      half,
    );
    m.part(
      'butter',
      (t) => {
        mat(t, -1.95, -0.15, -0.43, 0.43, 0.086);
      },
      flat,
    );
    m.toy(
      {
        name: 'suitcase with a bench in it',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          'Always pack a bench. You never know.',
          '“Anything to declare?” “A bench.”',
          'It folds. It didn’t use to.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [-1.05, 0.36, 0.5], by: 0.12, every: 0.67 }, () => {
          m.at({ at: [-1.05, 0.37, 0.5], lean: 14 }, () => {
            m.part(
              c,
              (t) => {
                bx(t, 0, 0, 0.06, 1.9, 0.98, 0.07, 0.03);
                for (const s of [-1, 1]) bx(t, s * 0.92, 0, -0.02, 0.06, 0.98, 0.16, 0.02);
                bx(t, 0, 0.92, -0.02, 1.9, 0.06, 0.16, 0.02);
              },
              half,
            );
            m.part('butter', (t) => chip(t, 0, 0.05, 0.02, 1.76, 0.86), flat);
            m.part(
              'gold',
              (t) => pipe(t, bend([-0.16, 0.98, 0.03], [0, 1.14, 0.03], [0.16, 0.98, 0.03], 4), 0.025, 5),
              shiny,
            );
          });
        });
        bench(-1.05, 0.06, 0.88);
      },
    );
    m.solid(0.1, 1.9, -0.26, 0.42, 1);
    m.solid(-2.0, -0.1, -0.52, 0.75, 1);
    m.place([0.6, 0, -0.05], 'rest', 'sit');
  },
});

/** A trolley with one bun on it. It is a good bun. It has its own ticket. */
export const bun = piece({
  id: 'in_station_bun',
  name: 'The bun',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.62, 0, 1.3, 0.07, 0.8, 0.03);
        bx(t, 0, 0.2, 0, 1.2, 0.05, 0.7, 0.02);
        for (const a of [-1, 1])
          for (const b of [-1, 1]) rod(t, v(a * 0.56, 0.12, b * 0.32), v(a * 0.56, 0.62, b * 0.32), 0.03, 6);
        pipe(
          t,
          [v(-0.62, 0.62, -0.3), v(-0.82, 0.98, -0.3), v(-0.82, 0.98, 0.3), v(-0.62, 0.62, 0.3)],
          0.032,
          6,
        );
      },
      half,
    );
    m.part(
      'ink',
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            warp(
              t,
              (q) => drum(q, 0, 0, -0.03, 0.03, 0.1, 12, 0.02),
              (x, y, z) => [a * 0.52 + x, 0.1 + z, b * 0.34 + y],
            );
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0.05, 0, 0.69, 0.72, 0.42, 22, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'bun',
        kind: 'once',
        secs: 3,
        sound: 'steam',
        says: [
          'One bun. First class.',
          'It’s been to the seaside and back. It’s a well-travelled bun.',
          'Currants: nineteen. Somebody’s had one.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1 }, () => {
          m.part(
            'crust',
            (t) => {
              warp(
                t,
                (q) => ball(q, 0, 0, 0, 0.36, 0.62, 18, 9),
                (x, y, z) => [x + 0.05, 0.87 + Math.max(y, -0.14), z],
              );
            },
            { gloss: 0.7 },
          );
          m.part(
            'snow',
            (t) => {
              warp(
                t,
                (q) => dome(q, 0, 0, 0, 0.26, 0.1, 16, 4),
                (x, y, z) => [
                  x * (1 + 0.14 * cos(x * 21 + z * 9)) + 0.05,
                  1.0 + y,
                  z * (1 + 0.14 * cos(z * 23)),
                ],
              );
            },
            shiny,
          );
          m.part('poppy', (t) => ball(t, 0.05, 1.14, 0, 0.06, 1, 10, 6), shiny);
          m.part(
            'soot',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = i * 0.7 + 0.3;
                ball(t, 0.05 + cos(a) * 0.345, 0.84 + (i % 3) * 0.045, sin(a) * 0.345, 0.024, 1, 6, 4);
              }
            },
            half,
          );
        });
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [0.05 + (i - 1) * 0.13, 1.2, 0], by: 0.3, rate: 0.5, rise: 0.5 },
            () =>
              m.part('snow', (t) => ball(t, 0.05 + (i - 1) * 0.13, 1.26, 0, 0.05, 1.5, 7, 4), {
                casts: false,
              }),
            false,
          );
      },
    );
    m.part('ivory', (t) => bx(t, 0.45, 0.7, -0.35, 0.22, 0.14, 0.012, 0.003), half);
    m.part(
      'poppy',
      (t) => {
        chip(t, 0.45, 0.8, -0.358, 0.16, 0.02);
        chip(t, 0.45, 0.74, -0.358, 0.1, 0.02);
      },
      flat,
    );
    m.solid(-0.85, 0.66, -0.42, 0.42, 1.1);
    m.place([1.15, 0, 0.1], 'eat', 'work', 90);
  },
});

/** The board that flaps: everywhere you could go, and one place you couldn't. */
export const flaps = piece({
  id: 'in_station_flaps',
  name: 'Flap board',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.7, 1.4, 4, 0.1), n: count('Rows', 4, 2, 6) },
  build(o, m) {
    const h = o.n * 0.27 + 0.36;
    m.part(
      'ink',
      (t) =>
        board(
          t,
          [p(-o.w / 2, -h / 2), p(o.w / 2, -h / 2), p(o.w / 2, h / 2), p(-o.w / 2, h / 2)],
          -0.14,
          0.14,
          0.025,
        ),
      half,
    );
    m.part(
      'sunflower',
      (t) => {
        chip(t, 0, h / 2 - 0.2, -0.145, o.w - 0.2, 0.1);
      },
      flat,
    );
    m.toy(
      {
        name: 'flap board',
        kind: 'once',
        secs: 2,
        sound: 'type',
        says: [
          'Flapflapflapflap. Platform one. There’s only platform one.',
          'Now boarding: the board.',
          'All stations to Bun.',
        ],
      },
      () => {
        for (let r = 0; r < o.n; r++) {
          const y = h / 2 - 0.42 - r * 0.27;
          m.move(
            { k: 'swing', axis: [1, 0, 0], at: [0, y + 0.09, -0.15], by: 0.35, every: 0.2, phase: r / o.n },
            () => {
              m.part(
                'gunmetal',
                (t) => {
                  const n = Math.floor((o.w - 0.3) / 0.17);
                  for (let i = 0; i < n; i++)
                    if ((i * 7 + r * 5) % 11 !== 3)
                      chip(t, -o.w / 2 + 0.235 + i * 0.17, y - 0.08, -0.15, 0.15, 0.19);
                },
                flat,
              );
              m.part(
                r === 1 ? 'neonyellow' : 'ivory',
                (t) => {
                  const n = Math.floor((o.w - 0.3) / 0.17);
                  for (let i = 0; i < n; i++)
                    if ((i * 7 + r * 5) % 11 !== 3 && (i * 5 + r) % 4 !== 0) {
                      const x = -o.w / 2 + 0.235 + i * 0.17;
                      const k = (i * 3 + r * 7) % 4;
                      chip(t, x, y - 0.05, -0.156, 0.085, 0.022);
                      if (k !== 1) chip(t, x, y + 0.055, -0.156, 0.085, 0.022);
                      if (k !== 2) chip(t, x - 0.033, y - 0.05, -0.156, 0.02, 0.12);
                      if (k !== 0) chip(t, x + 0.033, y - 0.05, -0.156, 0.02, 0.12);
                    }
                },
                { glow: 0.4, casts: false },
              );
            },
          );
        }
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'station',
  name: 'Under the clock',
  w: 13.4,
  d: 8.8,
  h: 3.6,
  floor: 'check',
  paper: 'half',
  paint: { wall: 'butter', wall2: 'leaf', floor: 'apricot', floor2: 'peach', trim: 'poppy', wood: 'larch' },
  says: [
    'The next train is the one after this one.',
    'Mind the gap. Mind the bun.',
    'I’m not late. The station’s early.',
    'One to Anywhere, please. And back by tea.',
    'Everybody aboard who’s going aboard! Everybody else, wave!',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 2, h: 2.6, top: 'arch', c: 'leaf' },
    { kind: 'window', wall: 'back', along: -2.9, w: 1.8, h: 1.5, up: 1.6, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 'back', along: 0.65, w: 1.8, h: 1.5, up: 1.6, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 'back', along: 4.2, w: 1.8, h: 1.5, up: 1.6, top: 'arch', c: 'poppy' },
  ],
  pieces: [
    { p: 'in_station_rails', at: [0, 0, 3.0], o: { l: 13 } },
    { p: 'in_station_tunnel', wall: ['left', 3.0] },
    { p: 'in_station_tunnel', wall: ['right', -3.0] },
    { p: 'in_station_gone', at: [5.55, 0, 3.0], deg: 90 },
    { p: 'in_station_coming', at: [-5.35, 0, 3.0], deg: -90 },
    { p: 'in_station_flaps', wall: ['left', -1.0, 2.35], o: { w: 2.6 } },
    { p: 'in_station_clock', at: [0.7, 0, -0.2], deg: 0 },
    { p: 'in_station_benches', at: [3.7, 0, 0.55], deg: 0 },
    { p: 'in_station_goodbye', at: [-2.2, 0, 0.75], deg: 0 },
    { p: 'in_station_bun', at: [-3.9, 0, -1.9], deg: 12 },
    { p: 'in_rest_lantern', at: [3.3, 0, -0.6], o: { drop: 0, skin: 'poppy', power: 2.1, s: 1.6 } },
    { p: 'in_rest_lantern', at: [-2.6, 0, -0.6], o: { drop: 0, skin: 'poppy', power: 2.1, s: 1.6 } },
    { p: 'in_doormat', at: [0.2, 0, -3.9], o: { w: 1.6, skin: 'leaf' } },
  ],
};
export default room;
