import { count, piece, size, skin } from '../../../../inside/furniture';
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
  round,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, columnOn, flat, patch, shiny, TAU } from './_highstreet';

/** Under the great dome: the finest shop in town. The china department is run by a bull, and nothing has ever been broken. */

/** Somebody leaning on a rail, seen from the waist up. */
function leaner(m: RoomMaker, c: string, face: string, hair: string, hat: string | null, i: number): void {
  m.part(
    c,
    (t) => {
      pipe(t, [v(0, 0.3, 0), v(0, 0.72, 0), v(0, 1.0, 0)], [0.2, 0.2, 0.1], 9);
      pipe(t, [v(-0.17, 0.92, 0), v(-0.28, 0.76, -0.12), v(-0.12, 0.72, -0.3)], [0.07, 0.065, 0.055], 6);
    },
    { gloss: 0.1 },
  );
  m.part(
    face,
    (t) => {
      ball(t, 0, 1.2, -0.02, 0.2, 1, 10, 6);
      ball(t, -0.1, 0.72, -0.33, 0.055, 1, 6, 4);
    },
    { gloss: 0.3 },
  );
  m.part(hair, (t) => dome(t, 0, 1.2, 0.02, 0.215, 0.22, 10, 3), { gloss: 0.2 });
  if (hat)
    m.part(
      hat,
      (t) => {
        drum(t, 0, 0, 1.33, 1.355, 0.32, 14, 0.008);
        drum(t, 0, 0, 1.35, 1.48, 0.17, 12, 0.03);
      },
      { gloss: 0.2 },
    );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.075, 1.2, -0.205, 0.02, 1.2, 6, 4);
      pipe(t, bend([-0.05, 1.12, -0.2], [0, 1.09, -0.21], [0.05, 1.12, -0.2], 4), 0.009, 4);
    },
    flat,
  );
  m.move({ k: 'swing', axis: [0, 0, 1], at: [0.17, 0.92, 0], by: 0.5, every: 0.3 + i * 0.04 }, () => {
    m.part(
      c,
      (t) => pipe(t, [v(0.17, 0.92, 0), v(0.33, 1.08, -0.06), v(0.36, 1.32, -0.08)], [0.07, 0.065, 0.055], 6),
      { gloss: 0.1 },
    );
    m.part(face, (t) => ball(t, 0.36, 1.39, -0.08, 0.06, 1, 6, 4), { gloss: 0.3 });
  });
}

/** The gallery, all round the back, with a gold rail, and the people who came up for a look and stayed. */
export const gallery = piece({
  id: 'in_c123_4_gallery',
  name: 'Gallery round the dome',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Room’s width', 12, 6, 16, 0.1),
    d: size('Room’s depth', 10.4, 6, 16, 0.1),
    h: size('Height', 2.5, 2, 4, 0.1),
    out: size('How deep', 1.05, 0.6, 2, 0.05),
    to: size('How far round', 100, 40, 130, 5),
    skin: skin('ivory'),
  },
  build(o, m) {
    const at = (deg: number, k: number): P2 => {
      const a = (deg / 360) * TAU;
      return p(sin(a) * (o.w / 2 - 0.05 - k), cos(a) * (o.d / 2 - 0.05 - k));
    };
    const n = 26;
    const deg = (i: number) => -o.to + (i / n) * 2 * o.to;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++) {
          const [a, b, c, d] = [at(deg(i), 0), at(deg(i + 1), 0), at(deg(i + 1), o.out), at(deg(i), o.out)];
          const up = (q: P2, y: number) => v(q[0], y, q[1]);
          facing(t, [up(a, o.h), up(b, o.h), up(c, o.h), up(d, o.h)], [0, 1, 0]);
          facing(t, [up(a, o.h - 0.16), up(b, o.h - 0.16), up(c, o.h - 0.16), up(d, o.h - 0.16)], [0, -1, 0]);
          facing(t, [up(d, o.h), up(c, o.h), up(c, o.h - 0.34), up(d, o.h - 0.34)], [-d[0], 0, -d[1]]);
        }
        for (const s of [-1, 1]) {
          const [a, d] = [at(s * o.to, 0), at(s * o.to, o.out)];
          facing(
            t,
            [v(a[0], o.h, a[1]), v(d[0], o.h, d[1]), v(d[0], o.h - 0.34, d[1]), v(a[0], o.h - 0.34, a[1])],
            [a[0] * 0.1, 0, -5],
          );
        }
      },
      { gloss: 0.4, crease: 30 },
    );
    const rail = (k: number, y: number) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const q = at(deg(i), k);
        return v(q[0], y, q[1]);
      });
    m.part(
      'gold',
      (t) => {
        pipe(t, rail(o.out - 0.03, o.h + 0.72), 0.045, 6);
        pipe(t, rail(o.out - 0.03, o.h + 0.1), 0.025, 4);
        pipe(t, rail(o.out + 0.01, o.h - 0.32), 0.03, 4);
        for (let i = 0; i <= 40; i++) {
          const q = at(-o.to + (i / 20) * o.to, o.out - 0.03);
          pipe(t, [v(q[0], o.h, q[1]), v(q[0], o.h + 0.72, q[1])], i % 4 ? 0.014 : 0.035, i % 4 ? 3 : 5);
        }
      },
      shiny,
    );
    // Swags, in the awnings' blue.
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i < n / 2; i++) {
          const [a, c, b] = [
            at(deg(i * 2), o.out + 0.02),
            at(deg(i * 2 + 1), o.out + 0.05),
            at(deg(i * 2 + 2), o.out + 0.02),
          ];
          pipe(
            t,
            bend([a[0], o.h - 0.06, a[1]], [c[0], o.h - 0.5, c[1]], [b[0], o.h - 0.06, b[1]], 5),
            [0.03, 0.055, 0.075, 0.075, 0.055, 0.03],
            4,
          );
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const a of [-88, -56, -30, 30, 56, 88]) {
          if (Math.abs(a) > o.to) continue;
          const q = at(a, o.out - 0.18);
          columnOn(t, q[0], q[1], o.h - 0.16, 0.13, 9);
        }
      },
      { gloss: 0.5 },
    );
    for (const a of [-88, -56, -30, 30, 56, 88]) {
      const q = at(a, o.out - 0.18);
      if (Math.abs(a) <= o.to) m.solidRound(q[0], q[1], 0.17, o.h);
    }
    // The people up there.
    const who = [
      [72, 'tomato', '#f3c9a5', 'walnut', 'sunflower'],
      [45, 'navy', '#8a5a3c', 'soot', null],
      [24, 'sunflower', '#e0a981', 'ginger', 'plum'],
      [-20, 'plum', '#f3c9a5', 'mist', null],
    ] as const;
    who.forEach(([a, c, f, hr, hat], i) => {
      const q = at(a, o.out - 0.3);
      m.toy(
        {
          name: 'gallery',
          kind: 'once',
          secs: 2,
          sound: 'bell',
          says: [
            ['Cooee! Down here! No — UP here!'],
            ['I only came up to see if you could see down.'],
            ['Is that my husband? He looks better from here.'],
            ['I dropped a glove in 1962. Is it still there?'],
          ][i]!,
        },
        () => m.at({ at: [q[0], o.h, q[1]], deg: a }, () => leaner(m, c, f, hr, hat, i)),
      );
    });
  },
});

/** The great stairs: they fan out, like a frock. */
export const stairs = piece({
  id: 'in_c123_4_stairs',
  name: 'Great stairs',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 2.9, 1.8, 5, 0.1),
    n: count('Steps', 4, 2, 7),
    back: size('Landing goes back', 0.9, 0.2, 3, 0.1),
    skin: skin('snow'),
    run: skin('teal', 'Carpet'),
  },
  build(o, m) {
    const H = 0.22;
    const R = (k: number) => o.r - k * 0.38;
    const arc = (r: number, a0: number, a1: number, n: number): P2[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return p(cos(a) * r, -sin(a) * r);
      });
    const riser = (t: number[], q: readonly P2[], y0: number, y1: number) => {
      for (let i = 0; i + 1 < q.length; i++) {
        const [a, b] = [q[i]!, q[i + 1]!];
        facing(
          t,
          [v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1])],
          [a[0] + b[0], 0, a[1] + b[1]],
        );
      }
    };
    for (let k = 0; k < o.n; k++) {
      const r = R(k);
      const y = (k + 1) * H;
      const q = arc(r, 0, 3.14159, 22);
      m.part(
        o.skin,
        (t) => {
          patch(t, [...q, p(-r, o.back), p(r, o.back)], y);
          riser(t, q, k * H, y);
          for (const s of [-1, 1])
            facing(
              t,
              [v(s * r, k * H, 0), v(s * r, k * H, o.back), v(s * r, y, o.back), v(s * r, y, 0)],
              [s, 0, 0],
            );
        },
        { gloss: 0.6, crease: 30 },
      );
      m.part(
        'gold',
        (t) =>
          pipe(
            t,
            arc(r + 0.005, 0, 3.14159, 22).map((e) => v(e[0], y - 0.02, e[1])),
            0.018,
            4,
          ),
        shiny,
      );
      // The carpet, and its rods.
      const w = 0.62;
      const half = w / r;
      const front = arc(r + 0.012, 1.5708 - half, 1.5708 + half, 5);
      const inner =
        k + 1 < o.n
          ? arc(R(k + 1), 1.5708 + w / R(k + 1), 1.5708 - w / R(k + 1), 5)
          : [p(-w, o.back), p(w, o.back)];
      m.part(
        o.run,
        (t) => {
          patch(t, [...front, ...inner], y + 0.012);
          riser(t, front, k * H, y + 0.012);
        },
        { gloss: 0.05, crease: 30 },
      );
      m.part(
        'gold',
        (t) =>
          pipe(
            t,
            arc(r + 0.03, 1.5708 - half * 1.15, 1.5708 + half * 1.15, 4).map((e) =>
              v(e[0], k * H + 0.03, e[1]),
            ),
            0.016,
            5,
          ),
        shiny,
      );
      for (const [x, z] of [
        [0.97, 0.24],
        [0.8, 0.6],
        [0.5, 0.86],
      ] as const)
        m.step(-r * x, r * x, -r * z, o.back, y);
    }
  },
});

/** The ring. Walk through it, and you're engaged. */
export const ring = piece({
  id: 'in_c123_4_ring',
  name: 'Diamond ring to walk through',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.35, 1.1, 2, 0.05), skin: skin('gold') },
  build(o, m) {
    const y = o.r - 0.14;
    m.toy(
      {
        name: 'diamond ring',
        kind: 'once',
        secs: 2.6,
        tread: true,
        sound: 'chime',
        says: [
          'You walked through it. That’s legal in here. Congratulations!',
          'It’s for a finger. We’re not asking whose.',
          'Not now, dear. I’ve only come in for socks.',
          'Try it on? You ARE on.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            const q = Array.from({ length: 31 }, (_, i) => {
              const a = -1.46 + (i / 30) * 6.06;
              return v(cos(a) * o.r, y + sin(a) * o.r, 0);
            });
            pipe(t, q, 0.115, 9);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              pipe(
                t,
                [
                  v(cos(a) * 0.1, y + o.r + 0.05, sin(a) * 0.1),
                  v(cos(a) * 0.36, y + o.r + 0.33, sin(a) * 0.36),
                  v(cos(a) * 0.33, y + o.r + 0.46, sin(a) * 0.33),
                ],
                [0.05, 0.04, 0.035],
                5,
              );
            }
          },
          shiny,
        );
        m.part(
          'ice',
          (t) =>
            lathe(
              t,
              [
                p(0, y + o.r + 0.08),
                p(0.38, y + o.r + 0.4),
                p(0.38, y + o.r + 0.46),
                p(0.24, y + o.r + 0.58),
                p(0, y + o.r + 0.58),
              ],
              9,
            ),
          { gloss: 1, glow: 0.35, crease: 5 },
        );
        m.lamp([0, y + o.r + 0.3, -0.7], 'ice', 1, 3);
        for (let i = 0; i < 5; i++) {
          const [x, h, s] = [
            [-0.55, 0.6, 0.15],
            [0.5, 0.75, 0.19],
            [0.1, 0.98, 0.13],
            [-0.3, 0.25, 0.1],
            [0.62, 0.3, 0.1],
          ][i]! as [number, number, number];
          m.move({ k: 'flicker', at: [x, y + o.r + h, -0.4], by: 0.7, rate: 1.6 + i * 0.37 }, () =>
            appears(m, [x, y + o.r + h, -0.4], () =>
              m.part('snow', (t) => board(t, star(4, s, s * 0.22, x, y + o.r + h), -0.42, 0.03), {
                glow: 1.4,
                casts: false,
              }),
            ),
          );
        }
        for (let i = 0; i < 6; i++)
          m.move(
            {
              k: 'ride',
              way: [((i * 3) % 5) * 0.12 - 0.24, 1.1, 0],
              every: 1.3 + (i % 3) * 0.2,
              phase: i * 0.17,
            },
            () =>
              appears(m, [0, y, 0], () =>
                m.part(
                  i % 2 ? 'tomato' : 'flamingo',
                  (t) => {
                    const x = ((i * 2) % 5) * 0.34 - 0.68;
                    for (const s of [-1, 1]) ball(t, x + s * 0.05, y + 0.1, -0.25, 0.07, 1, 7, 4);
                    pipe(t, [v(x, y + 0.08, -0.25), v(x, y - 0.05, -0.25)], [0.095, 0.01], 7);
                  },
                  { gloss: 0.6, casts: false },
                ),
              ),
          );
      },
    );
    for (const s of [-1, 1]) m.solid(s * o.r - 0.17, s * o.r + 0.17, -0.16, 0.16, 2);
    m.place([0.35, 0, -1.25], 'watch', 'stand', 172);
  },
});

/** Head of china. His mother was in china. Nobody's ever asked about his father. */
export const bull = piece({
  id: 'in_c123_4_bull',
  name: 'Bull in a china shop',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.7, 1.6, 0.05), skin: skin('walnut'), apron: skin('snow') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'head of china',
          kind: 'once',
          secs: 3,
          sound: 'type',
          says: [
            'Thirty-one years. Not one saucer.',
            'Please don’t cough, sir.',
            'People expect the worst. I expect the Willow Pattern.',
            'Would madam like it wrapped? … Slowly?',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.8 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(0, 0.42, 0), v(0, 0.8, 0), v(0, 1.2, 0.02), v(0, 1.4, 0)],
                  [0.3, 0.42, 0.5, 0.28],
                  14,
                );
                // (On tiptoe, always.)
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.17, 0.5, 0), v(s * 0.17, 0.14, -0.02)], [0.16, 0.09], 8);
                  pipe(
                    t,
                    [v(s * 0.44, 1.22, -0.02), v(s * 0.56, 0.95, -0.2), v(s * 0.2, 1.0, -0.52)],
                    [0.16, 0.13, 0.09],
                    8,
                  );
                  pipe(t, [v(s * 0.26, 1.7, 0), v(s * 0.46, 1.66, 0.02)], [0.08, 0.03], 6);
                }
                ball(t, 0, 1.62, -0.06, 0.29, 1, 13, 8);
              },
              { gloss: 0.15 },
            );
            m.part('crema', (t) => ball(t, 0, 1.5, -0.28, 0.2, 0.78, 12, 7), { gloss: 0.3 });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.07, 1.53, -0.465, 0.025, 1, 6, 4);
                  ball(t, s * 0.11, 1.69, -0.315, 0.032, 1.3, 7, 4);
                  lathe(t, [p(0, 0), p(0.075, 0), p(0.1, 0.13), p(0, 0.15)], 8, s * 0.17, -0.02);
                  ball(t, s * 0.17, 1.02, -0.57, 0.085, 0.9, 8, 5);
                }
              },
              { gloss: 0.7 },
            );
            m.part(
              'ivory',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend([s * 0.2, 1.84, -0.02], [s * 0.48, 1.86, -0.02], [s * 0.44, 2.06, -0.06], 5),
                    [0.075, 0.07, 0.06, 0.045, 0.035, 0.03],
                    7,
                  );
              },
              { gloss: 0.6 },
            );
            // Corks. House rules.
            m.part(
              'toast',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.44, 2.03, -0.055), v(s * 0.43, 2.15, -0.075)], [0.05, 0.062], 8);
              },
              { gloss: 0.05 },
            );
            m.part(
              'gold',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) =>
                    v(cos((i / 10) * TAU) * 0.06, 1.45 + sin((i / 10) * TAU) * 0.06, -0.475),
                  ),
                  0.013,
                  4,
                ),
              shiny,
            );
            m.part(
              o.apron,
              (t) => {
                board(
                  t,
                  [p(-0.3, 0.44), p(0.3, 0.44), p(0.33, 0.95), p(0.2, 1.24), p(-0.2, 1.24), p(-0.33, 0.95)],
                  -0.5,
                  0.05,
                  0.01,
                );
              },
              { gloss: 0.05 },
            );
            m.part(
              'teal',
              (t) => {
                for (const s of [-1, 1])
                  board(t, [p(0, 1.36), p(s * 0.15, 1.44), p(s * 0.15, 1.28)], -0.42, 0.05);
                for (let i = 0; i < 5; i++) board(t, round(6, 0.03, -0.2 + i * 0.1, 0.52), -0.508, 0.008);
              },
              { gloss: 0.5 },
            );
            // The smallest cup in the shop, held as though it were asleep.
            m.part(
              'snow',
              (t) => {
                lathe(t, [p(0, 1.06), p(0.11, 1.075), p(0.12, 1.085), p(0.03, 1.08)], 12, 0, -0.6);
                lathe(
                  t,
                  [p(0.03, 1.08), p(0.05, 1.1), p(0.075, 1.17), p(0.06, 1.17), p(0, 1.1)],
                  11,
                  0,
                  -0.6,
                );
              },
              shiny,
            );
            m.part('pool', (t) => hoop(t, 0, 1.15, -0.6, 0.072, 0.009, 11, 4), shiny);
          });
        },
      );
    });
    m.place([-0.95, 0, -0.75], 'shop', 'stand', 150);
  },
});

/** Plates, up to where plates shouldn't go. */
export const china = piece({
  id: 'in_c123_4_china',
  name: 'Tower of china',
  shelf: 'goods',
  zero: 'middle',
  solid: 'round',
  params: {
    n: count('Plates', 16, 4, 30),
    kind: count('Kind', 0, 0, 3),
    skin: skin('snow'),
    rim: skin('pool', 'Rim'),
  },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0.42, 0.48, 0.34, 16, 0.02);
        pipe(t, [v(0, 0, 0), v(0, 0.42, 0)], [0.14, 0.05], 9);
      },
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'tower of china',
        kind: 'once',
        secs: 2.2,
        sound: 'match',
        says: [
          'Don’t. Breathe. Out.',
          'He’s watching you. He’s very calm. He’s watching you.',
          'It’s been about to fall since 1931.',
        ],
      },
      () => {
        let y = 0.48;
        const parts = [0, 1, 2, 3];
        for (const part of parts) {
          const from = Math.floor((part * o.n) / 4);
          const to = Math.floor(((part + 1) * o.n) / 4);
          const [y0, x] = [y, ((part * 7 + o.kind * 3) % 5) * 0.03 - 0.06];
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, 0.48, 0], by: 0.02 + part * 0.022, every: 0.7 },
            () => {
              m.part(
                o.skin,
                (t) => {
                  for (let i = from; i < to; i++)
                    lathe(
                      t,
                      [
                        p(0.12, y0 + (i - from) * 0.045),
                        p(0.25 - (i % 3) * 0.03, y0 + (i - from) * 0.045 + 0.04),
                        p(0.1, y0 + (i - from) * 0.045 + 0.02),
                      ],
                      10,
                      x,
                      ((i * 3) % 4) * 0.008,
                    );
                  if (part % 2 === 1)
                    lathe(
                      t,
                      [
                        p(0, y0 + (to - from) * 0.045),
                        p(0.07, y0 + (to - from) * 0.045),
                        p(0.14, y0 + (to - from) * 0.045 + 0.1),
                        p(0.12, y0 + (to - from) * 0.045 + 0.1),
                        p(0, y0 + (to - from) * 0.045 + 0.02),
                      ],
                      10,
                      x,
                      0,
                    );
                },
                { gloss: 0.9 },
              );
              m.part(
                o.rim,
                (t) => {
                  for (let i = from; i < to; i += 3)
                    hoop(
                      t,
                      x,
                      y0 + (i - from) * 0.045 + 0.04,
                      ((i * 3) % 4) * 0.008,
                      0.25 - (i % 3) * 0.03,
                      0.009,
                      10,
                      3,
                    );
                },
                { gloss: 0.9 },
              );
            },
          );
          y += (to - from) * 0.045 + (part % 2 ? 0.1 : 0);
        }
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.48, 0], by: 0.12, every: 0.7 }, () =>
          m.at({ at: [0, y, 0] }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(t, [p(0, 0), p(0.09, 0), p(0.17, 0.09), p(0.14, 0.2), p(0.06, 0.23), p(0, 0.24)], 14);
                pipe(
                  t,
                  bend([-0.14, 0.08, 0], [-0.26, 0.1, 0], [-0.27, 0.22, 0], 4),
                  [0.035, 0.03, 0.025, 0.022, 0.018],
                  6,
                );
                pipe(t, bend([0.14, 0.17, 0], [0.3, 0.16, 0], [0.15, 0.05, 0], 6), 0.017, 5);
              },
              { gloss: 0.9 },
            );
            m.part(
              o.rim,
              (t) => {
                ball(t, 0, 0.265, 0, 0.035, 1, 7, 4);
                hoop(t, 0, 0.1, 0, 0.165, 0.012, 14, 4);
              },
              { gloss: 0.9 },
            );
          }),
        );
      },
    );
  },
});

/** Shoes: a customer who's going to be some time. */
export const caterpillar = piece({
  id: 'in_c123_4_caterpillar',
  name: 'Caterpillar trying on shoes',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How long', 9, 5, 14),
    a: skin('leaf'),
    b: skin('lettuce', 'And'),
    seat: skin('teal', 'Seat'),
  },
  build(o, m) {
    const G = 0.32;
    const w = o.n * G + 0.3;
    m.part(o.seat, (t) => soft(t, -w / 2, w / 2, 0.26, 0.44, -0.34, 0.34, 0.07), { gloss: 0.05 });
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.24, 0.24])
            pipe(t, [v(s * (w / 2 - 0.15), 0, z), v(s * (w / 2 - 0.12), 0.28, z)], [0.03, 0.05], 6);
        for (let i = 0; i < Math.floor(w / 0.2); i++)
          ball(t, -w / 2 + 0.14 + i * 0.2, 0.3, -0.34, 0.018, 1, 5, 3);
      },
      shiny,
    );
    const shoes = ['tomato', 'sunflower', 'pool', 'plum', 'coral', 'navy', 'flamingo'];
    m.toy(
      {
        name: 'caterpillar',
        kind: 'once',
        secs: 3,
        sound: 'tap',
        says: [
          'That’s one pair. Only forty-nine to go.',
          'The left ones pinch. All of them.',
          'Have you got these in a size nothing?',
          'I’ll be back in a month. I shan’t need them. I’ll need a hat.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * G;
          const y = 0.62 + (i % 2) * 0.015;
          m.part(i % 2 ? o.b : o.a, (t) => ball(t, x, y, 0, 0.215, 1, 10, 6), { gloss: 0.3 });
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [x, 0.52, -0.14],
              by: 0.5,
              every: 0.36,
              phase: (i * 0.14) % 1,
            },
            () => {
              m.part(
                o.a,
                (t) => pipe(t, [v(x, 0.54, -0.13), v(x, 0.42, -0.4), v(x, 0.24, -0.43)], 0.035, 5),
                { gloss: 0.3 },
              );
              if (i < o.n - 3) {
                const c = shoes[(i * 3) % 7]!;
                m.part(
                  c,
                  (t) => {
                    if (i % 3 === 0) {
                      ball(t, x, 0.2, -0.5, 0.075, 0.7, 7, 4);
                      pipe(t, [v(x, 0.23, -0.41), v(x, 0.14, -0.39)], [0.06, 0.012], 6);
                    } else if (i % 3 === 1) {
                      ball(t, x, 0.17, -0.5, 0.085, 0.7, 7, 4);
                      pipe(t, [v(x, 0.14, -0.43), v(x, 0.34, -0.42)], 0.07, 8);
                    } else ball(t, x, 0.18, -0.48, 0.1, 0.65, 8, 4);
                  },
                  { gloss: 0.8 },
                );
              } else m.part(o.b, (t) => ball(t, x, 0.21, -0.46, 0.05, 0.8, 7, 4), { gloss: 0.3 });
            },
          );
        }
        // The front of it, sitting up, looking doubtful.
        const x = -((o.n - 1) / 2) * G;
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.6, 0], by: 0.1, every: 0.8 }, () => {
          m.part(o.b, (t) => ball(t, x - 0.12, 0.86, -0.02, 0.2, 1, 11, 7), { gloss: 0.3 });
          m.part(
            o.a,
            (t) => {
              ball(t, x - 0.1, 1.2, -0.05, 0.265, 0.98, 14, 9);
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [x - 0.1 + s * 0.09, 1.42, -0.04],
                    [x - 0.1 + s * 0.12, 1.62, -0.04],
                    [x - 0.1 + s * 0.24, 1.66, -0.08],
                    4,
                  ),
                  0.016,
                  4,
                );
            },
            { gloss: 0.3 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1]) {
                ball(t, x - 0.1 + s * 0.25, 1.67, -0.08, 0.04, 1, 7, 4);
                ball(t, x - 0.1 + s * 0.18, 1.13, -0.24, 0.04, 0.8, 7, 4);
              }
            },
            { gloss: 0.5 },
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, x - 0.1 + s * 0.09, 1.25, -0.255, 0.065, 1.15, 9, 6);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, x - 0.08 + s * 0.09, 1.22, -0.31, 0.03, 1.15, 7, 4);
              pipe(
                t,
                bend([x - 0.16, 1.09, -0.29], [x - 0.1, 1.12, -0.3], [x - 0.04, 1.08, -0.29], 4),
                0.01,
                4,
              );
            },
            { gloss: 0.6 },
          );
          m.part(
            'sunflower',
            (t) => {
              drum(t, x - 0.1, -0.04, 1.42, 1.44, 0.2, 14, 0.006);
              dome(t, x - 0.1, 1.44, -0.04, 0.12, 0.11, 11, 3);
            },
            { gloss: 0.1 },
          );
        });
      },
    );
    // The boxes he's been through, and the ones he hasn't.
    const box_ = (x: number, y: number, z: number, d: number, c: string, open: boolean) =>
      m.at({ at: [x, y, z], deg: d }, () => {
        m.part(c, (t) => soft(t, -0.2, 0.2, 0, 0.17, -0.13, 0.13, 0.008), { gloss: 0.1 });
        m.part(
          'snow',
          (t) => {
            if (open) ball(t, 0, 0.17, 0, 0.12, 0.5, 7, 4);
            else soft(t, -0.21, 0.21, 0.12, 0.18, -0.14, 0.14, 0.008);
          },
          { gloss: 0.1 },
        );
      });
    const cs = ['coral', 'pool', 'butter', 'lilac', 'mint'];
    for (let i = 0; i < 9; i++)
      box_(
        w / 2 + 0.36 + ((i * 3) % 4) * 0.02,
        i * 0.18,
        0.05 + ((i * 5) % 3) * 0.03,
        ((i * 11) % 14) - 7,
        cs[i % 5]!,
        i === 8,
      );
    for (const [i, x, z, d] of [
      [0, -0.6, -1.05, 30],
      [2, 0.75, -1.1, -24],
    ] as const)
      box_(x, 0, z, d, cs[i]!, true);
    m.solid(-w / 2 - 0.1, w / 2, -0.4, 0.34, 1);
    m.solid(w / 2 + 0.12, w / 2 + 0.62, -0.14, 0.26, 1.7);
    m.place([0.1, 0, -1.05], 'serve', 'serve', 180);
  },
});

/** Evening wear. Three gentlemen who've come in for a suit; nobody has the heart. */
export const penguins = piece({
  id: 'in_c123_4_penguins',
  name: 'Penguins choosing a suit',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Penguins', 3, 1, 6), gap: size('Apart', 0.68, 0.5, 1.2, 0.02) },
  build(o, m) {
    const w = o.n * o.gap;
    // A rail with what they've come for.
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(-w / 2 - 0.1, 1.5, 0.55), v(w / 2 + 0.1, 1.5, 0.55)], 0.025, 6);
        for (const s of [-1, 1]) {
          pipe(t, [v(s * (w / 2 + 0.1), 0.04, 0.55), v(s * (w / 2 + 0.1), 1.5, 0.55)], 0.025, 6);
          pipe(t, [v(s * (w / 2 + 0.1), 0.04, 0.3), v(s * (w / 2 + 0.1), 0.04, 0.8)], 0.03, 6);
        }
      },
      shiny,
    );
    ['wine', 'teal', 'sunflower', 'plum'].forEach((c, i) => {
      const x = (i - 1.5) * (w / 4);
      m.part(
        'coal',
        (t) => {
          board(
            t,
            [
              p(x - 0.2, 0.55),
              p(x + 0.2, 0.55),
              p(x + 0.23, 1.28),
              p(x + 0.1, 1.4),
              p(x - 0.1, 1.4),
              p(x - 0.23, 1.28),
            ],
            0.51,
            0.08,
            0.01,
          );
          pipe(t, [v(x, 1.38, 0.55), v(x, 1.5, 0.55)], 0.01, 3);
        },
        { gloss: 0.1 },
      );
      m.part('snow', (t) => board(t, [p(x, 0.86), p(x + 0.09, 1.38), p(x - 0.09, 1.38)], 0.495, 0.02), {
        gloss: 0.1,
      });
      m.part(
        c,
        (t) => {
          for (const s of [-1, 1])
            board(t, [p(x, 1.29), p(x + s * 0.09, 1.34), p(x + s * 0.09, 1.24)], 0.475, 0.02);
        },
        { gloss: 0.4 },
      );
    });
    const says = [
      ['I’d like something in black. And white. And black.', 'Does it come with the front on?'],
      ['He’s been measured eleven times. He just likes it.', 'It fits! It’s — oh. That’s me.'],
      ['We’re all going to the same party. We always are.', 'Have you got it in fish?'],
    ];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.gap;
      const k = i === 1 ? 1.18 : 1;
      m.at({ at: [x, 0, -0.05 - (i % 2) * 0.12], scale: k, deg: (i - 1) * -14 }, () =>
        m.toy({ name: 'penguin', kind: 'once', secs: 2, sound: 'quack', says: says[i % 3]! }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.14, every: 0.34 + i * 0.05 }, () => {
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.42, 0.02, 0.27, 1.38, 11, 7);
                ball(t, 0, 0.84, 0, 0.17, 0.95, 10, 6);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.2, 0.6, 0), v(s * 0.33, 0.42, -0.02), v(s * 0.36, 0.26, -0.04)],
                    [0.06, 0.06, 0.015],
                    6,
                  );
                pipe(t, [v(0, 0.12, 0.22), v(0, 0.05, 0.36)], [0.09, 0.02], 6);
              },
              { gloss: 0.3 },
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 0.4, -0.08, 0.215, 1.4, 11, 6);
                for (const s of [-1, 1]) ball(t, s * 0.065, 0.87, -0.115, 0.065, 1.1, 8, 5);
              },
              { gloss: 0.2 },
            );
            m.part(
              'marigold',
              (t) => {
                pipe(t, [v(0, 0.82, -0.14), v(0, 0.8, -0.27)], [0.05, 0.008], 6);
                for (const s of [-1, 1]) ball(t, s * 0.11, 0.03, -0.12, 0.1, 0.4, 8, 4);
              },
              { gloss: 0.6 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.06, 0.885, -0.175, 0.02, 1.2, 6, 4);
              },
              shiny,
            );
            m.part(
              ['tomato', 'sunflower', 'pool'][i % 3]!,
              (t) => {
                for (const s of [-1, 1])
                  board(t, [p(0, 0.68), p(s * 0.12, 0.74), p(s * 0.12, 0.62)], -0.27, 0.05);
                ball(t, 0, 0.68, -0.27, 0.032, 1, 6, 4);
              },
              { gloss: 0.5 },
            );
            if (i === 1)
              m.part(
                'ink',
                (t) => {
                  drum(t, 0, 0, 0.97, 0.99, 0.19, 14, 0.006);
                  drum(t, 0, 0, 0.98, 1.2, 0.12, 13, 0.01, 0.135);
                },
                { gloss: 0.7 },
              );
          }),
        ),
      );
    }
    m.solid(-w / 2 - 0.05, w / 2 + 0.05, -0.35, 0.75, 1.4);
    m.place([w / 2 + 0.5, 0, -0.15], 'work', 'work', 68);
  },
});

/** Shops on two floors at once. The feet do groceries. */
export const giraffe = piece({
  id: 'in_c123_4_giraffe',
  name: 'Giraffe in scarves',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.9, 2.8, 5, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const { h } = o;
    const neck = (k: number) => v(-0.42 - k * 0.14, 1.75 + k * (h - 0.45 - 1.75), -k * 0.16);
    m.toy(
      {
        name: 'giraffe',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Scarves are on the second floor. And the first. And the stairs.',
          'She does ladies’ hats and gentlemen’s shoes without moving.',
          'I’ll take four. End to end.',
          'What’s the weather like up there? — Wool.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            pipe(t, [v(0.5, 1.42, 0), v(0.1, 1.5, 0), v(-0.3, 1.62, 0)], [0.27, 0.36, 0.32], 12);
            for (const x of [0.42, -0.3])
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(x, 1.4, s * 0.16), v(x - 0.02, 0.72, s * 0.17), v(x, 0.1, s * 0.17)],
                  [0.14, 0.075, 0.065],
                  8,
                );
            pipe(t, bend([0.72, 1.45, 0], [0.9, 1.4, 0], [0.88, 1.0, 0], 5), 0.03, 5);
          },
          { gloss: 0.2 },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.36, 1.65, 0], by: 0.05, every: 1.1 }, () => {
          const [e, f] = [neck(1), neck(0)];
          m.part(
            o.skin,
            (t) => {
              pipe(t, [f, neck(0.5), e], [0.24, 0.165, 0.14], 11);
              pipe(
                t,
                [
                  v(e[0] + 0.08, e[1] + 0.14, e[2] + 0.06),
                  v(e[0] - 0.1, e[1] + 0.1, e[2] - 0.12),
                  v(e[0] - 0.3, e[1] - 0.02, e[2] - 0.32),
                ],
                [0.17, 0.19, 0.13],
                11,
              );
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [
                    v(e[0] + 0.02 + s * 0.12, e[1] + 0.22, e[2] + s * -0.08),
                    v(e[0] + 0.02 + s * 0.3, e[1] + 0.27, e[2] + s * -0.16),
                  ],
                  [0.06, 0.02],
                  6,
                );
                pipe(
                  t,
                  [
                    v(e[0] + 0.02 + s * 0.05, e[1] + 0.24, e[2] - s * 0.04),
                    v(e[0] + 0.03 + s * 0.06, e[1] + 0.42, e[2] - s * 0.04),
                  ],
                  0.022,
                  5,
                );
              }
            },
            { gloss: 0.2 },
          );
          m.part(
            'oak',
            (t) => {
              for (const s of [-1, 1])
                ball(t, e[0] + 0.03 + s * 0.06, e[1] + 0.44, e[2] - s * 0.04, 0.045, 1, 7, 4);
              for (const [k, d] of [
                [0.12, 0.2],
                [0.24, -0.4],
                [0.52, 0.35],
                [0.66, -0.3],
                [0.94, 0.1],
              ] as const) {
                const q = neck(k);
                ball(t, q[0] + d * 0.25, q[1], q[2] - (0.215 - k * 0.09), 0.065, 1, 7, 4);
              }
            },
            { gloss: 0.1 },
          );
          m.part('crema', (t) => ball(t, e[0] - 0.33, e[1] - 0.05, e[2] - 0.35, 0.125, 0.85, 10, 6), {
            gloss: 0.3,
          });
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                ball(t, e[0] - 0.13 + s * 0.13, e[1] + 0.18, e[2] - 0.2 - s * 0.1, 0.035, 1.25, 7, 5);
                ball(t, e[0] - 0.4 + s * 0.04, e[1] - 0.01, e[2] - 0.43 - s * 0.03, 0.016, 1, 5, 3);
              }
            },
            shiny,
          );
          // The scarves so far.
          ['tomato', 'teal', 'flamingo', 'navy'].forEach((c, i) => {
            const q = neck(0.16 + i * 0.21);
            const r = 0.25 - i * 0.022;
            m.part(
              c,
              (t) => {
                hoop(t, q[0], q[1], q[2], r, 0.065, 13, 6);
                pipe(
                  t,
                  [
                    v(q[0] - 0.05, q[1] - 0.02, q[2] - r - 0.02),
                    v(q[0] - 0.09, q[1] - 0.36, q[2] - r - 0.03),
                  ],
                  [0.055, 0.075],
                  6,
                );
              },
              { gloss: 0 },
            );
            m.part(
              'snow',
              (t) => {
                for (const y of [0.22, 0.32])
                  hoop(t, q[0] - 0.08, q[1] - y, q[2] - r - 0.028, 0.07, 0.014, 8, 3);
              },
              { gloss: 0 },
            );
          });
        });
        m.part(
          'oak',
          (t) => {
            for (const [x, y, z, r] of [
              [0.32, 1.55, -0.3, 0.11],
              [0.06, 1.62, -0.33, 0.12],
              [0.12, 1.36, -0.32, 0.09],
              [-0.2, 1.6, -0.3, 0.1],
              [0.48, 1.34, -0.24, 0.08],
              [0.41, 0.95, -0.25, 0.05],
              [-0.31, 1.0, -0.26, 0.05],
            ] as const)
              ball(t, x, y, z, r, 1, 8, 4);
            pipe(t, [v(0.88, 1.05, 0), v(0.88, 0.85, 0)], [0.05, 0.015], 6);
          },
          { gloss: 0.1 },
        );
        // …and what her feet bought.
        m.part(
          'tomato',
          (t) => {
            for (const x of [0.42, -0.3])
              for (const s of [-1, 1]) {
                pipe(t, [v(x, 0.02, s * 0.17), v(x, 0.3, s * 0.17)], 0.105, 9);
                ball(t, x - 0.08, 0.06, s * 0.17, 0.12, 0.6, 9, 4);
              }
          },
          { gloss: 0.9 },
        );
      },
    );
    m.solid(-0.75, 0.62, -0.32, 0.32, h);
    m.place([-0.1, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** The chandelier. Somebody large lost an earring. */
export const chandelier = piece({
  id: 'in_c123_4_chandelier',
  name: 'Earring chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  params: { r: size('How big', 0.85, 0.5, 1.6, 0.05), drop: size('Hangs down', 0.35, 0.1, 2, 0.05) },
  build(o, m) {
    const { r } = o;
    const y = -o.drop - 0.3;
    m.toy(
      {
        name: 'chandelier',
        dusk: true,
        sound: 'chime',
        says: [
          'It’s an earring. The other one’s in lost property.',
          'Dusted on Fridays. By a very tall Friday.',
          'It tinkles when the bull sneezes. We don’t let him sneeze.',
        ],
      },
      () => {
        m.lamp([0, y - 0.7, 0], 'bulb', 2.6, 9);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 2 }, () => {
          m.part(
            'gold',
            (t) => {
              pipe(t, bend([0.06, y + 0.12, 0], [0.32, 0.12, 0], [-0.04, -0.02, 0], 8), 0.03, 6);
              hoop(t, 0, y, 0, r, 0.045, 24, 6);
              hoop(t, 0, y - 0.34, 0, r * 0.62, 0.035, 20, 5);
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU;
                pipe(t, [v(0, y + 0.16, 0), v(cos(a) * r, y, sin(a) * r)], 0.015, 4);
              }
            },
            shiny,
          );
          m.part(
            'ice',
            (t) => {
              for (const [n, k, yy, s] of [
                [16, 1, y - 0.05, 1],
                [10, 0.62, y - 0.38, 1],
                [1, 0, y - 0.45, 2.4],
              ] as const)
                for (let i = 0; i < n; i++) {
                  const a = (i / n) * TAU;
                  const [x, z] = [cos(a) * r * k, sin(a) * r * k];
                  lathe(t, [p(0, yy - 0.26 * s), p(0.055 * s, yy - 0.15 * s), p(0, yy)], 5, x, z);
                }
            },
            { gloss: 1, glow: 0.4, crease: 5, casts: false },
          );
          m.part(
            'bulb',
            (t) => {
              for (let i = 0; i < 8; i++)
                ball(
                  t,
                  cos((i / 8) * TAU + 0.2) * r,
                  y + 0.09,
                  sin((i / 8) * TAU + 0.2) * r,
                  0.055,
                  1.3,
                  7,
                  4,
                );
            },
            { glow: 1.6, casts: false },
          );
        });
      },
    );
  },
});

/** The floor's own star, in marble. */
export const mosaic = piece({
  id: 'in_c123_4_mosaic',
  name: 'Marble star in the floor',
  shelf: 'floors',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 2.3, 1, 5, 0.1),
    a: skin('navy'),
    b: skin('teal', 'And'),
    c: skin('sunflower', 'Star'),
  },
  build(o, m) {
    m.part(o.a, (t) => patch(t, round(32, o.r), 0.004), { gloss: 0.8, casts: false });
    m.part('ivory', (t) => patch(t, round(32, o.r * 0.9), 0.007), { gloss: 0.8, casts: false });
    m.part(o.b, (t) => patch(t, star(8, o.r * 0.88, o.r * 0.42), 0.01), { gloss: 0.8, casts: false });
    m.part(o.c, (t) => patch(t, star(8, o.r * 0.5, o.r * 0.24), 0.013), { gloss: 0.8, casts: false });
  },
});

const at = (deg: number, k: number): [number, number, number] => {
  const a = (deg / 360) * TAU;
  return [sin(a) * k * 6, 0, cos(a) * k * 5.2];
};

const room: RoomRecipe = {
  v: 1,
  id: 'C123-4',
  name: 'Domed grand store',
  w: 12,
  d: 10.4,
  h: 5,
  shape: 'round',
  floor: 'tiles',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'mist',
    wall: 'mintice',
    wall2: 'teal',
    trim: 'gold',
    wood: 'oak',
    one: 'teal',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Ground floor: everything. First floor: looking at everything.',
    'I’m just browsing. I’ve been browsing since March.',
    'Gentlemen’s gloves? Up the giraffe and turn left.',
    'We have a dome. You can’t buy the dome. Two people have asked.',
    'Has anyone seen a very small pair of very many shoes?',
    'Quietly, please. He’s dusting the gravy boats.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.9, top: 'round', glass: true, c: 'navy' }],
  pieces: [
    { p: 'in_c123_4_mosaic', at: [0, 0, -1.5] },
    { p: 'in_c123_4_gallery', at: [0, 0, 0], o: { w: 12, d: 10.4, h: 2.55, out: 1.05, to: 100 } },
    { p: 'in_c123_4_stairs', at: [0, 0, 4.0], o: { r: 2.75, n: 4, back: 0.5 } },
    { p: 'in_c123_4_bull', at: [0.35, 0.88, 3.75], deg: 6 },
    { p: 'in_c123_4_china', at: [1.2, 0.88, 4.05], o: { n: 16, kind: 0 } },
    { p: 'in_c123_4_china', at: [-1.2, 0.88, 4.0], o: { n: 12, kind: 2, rim: 'tomato' } },
    { p: 'in_c123_4_ring', at: [0, 0, -1.5], o: { r: 1.35 } },
    { p: 'in_c123_4_caterpillar', at: [3.6, 0, -0.5], deg: 40, o: { n: 7 } },
    { p: 'in_c123_4_penguins', at: [-3.5, 0, -1.75], deg: -18 },
    { p: 'in_c123_4_giraffe', at: [-3.35, 0, 1.75], deg: -8, o: { h: 3.95 } },
    { p: 'in_till', at: at(52, 0.72), deg: 50, o: { w: 1.7, skin: 'navy', front: 'star' } },
    { p: 'in_c123_4_chandelier', at: [0, 0, 2.7], o: { r: 0.75, drop: 0.1 } },
  ],
};
export default room;
