import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { appears, flat, gores, shiny, someone, TAU } from './_highstreet';

/** The popcorn palace. Somebody left the machine on in the spring, and it has been getting deeper ever since. */

/** A piece of popcorn as big as `r`, with a little yellow where it burst. Forty-odd triangles. */
function pop(t: number[], x: number, y: number, z: number, r: number, i: number): void {
  const a = i * 2.4;
  ball(t, x, y, z, r, 0.9, 6, 4);
  ball(t, x + cos(a) * r * 0.7, y + r * 0.35, z + sin(a) * r * 0.7, r * 0.7, 0.9, 5, 3);
}

/** A drift of it, heaped to the middle; whoever is in it is in it to the waist. */
export const drift = piece({
  id: 'in_c113_drift',
  name: 'Drift of popcorn',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 2.6, 0.8, 6, 0.1),
    d: size('Depth', 1.8, 0.6, 5, 0.1),
    h: size('Height', 0.6, 0.15, 1.6, 0.05),
    n: count('Loose ones', 26, 4, 70),
    who: count('In it', 0, 0, 3),
  },
  build(o, m) {
    const [a, b] = [o.w / 2, o.d / 2];
    const up = (k: number) => o.h * (1 - k * k) * (1 - 0.25 * k);
    m.part(
      'cream2',
      (t) => {
        const rings = [0, 0.3, 0.55, 0.78, 1];
        const at = (r: number, i: number) => {
          const c = (i / 18) * TAU;
          const wob = 1 + (((i * 7) % 5) - 2) * 0.035;
          return v(
            cos(c) * a * r * wob,
            up(r) + (r < 1 && r > 0 ? (((i * 5 + r * 30) % 3) - 1) * 0.03 : 0),
            sin(c) * b * r * wob,
          );
        };
        for (let k = 0; k + 1 < rings.length; k++)
          for (let i = 0; i < 18; i++) {
            const q = [
              at(rings[k]!, i),
              at(rings[k]!, i + 1),
              at(rings[k + 1]!, i + 1),
              at(rings[k + 1]!, i),
            ];
            if (k) t.push(...q[0]!, ...q[1]!, ...q[2]!);
            t.push(...q[0]!, ...q[2]!, ...q[3]!);
          }
      },
      { gloss: 0.1, crease: 70 },
    );
    const lay = (from: number, c: string, s: number) =>
      m.part(
        c,
        (t) => {
          for (let i = from; i < o.n; i += 3) {
            const an = i * 2.4;
            const k = Math.sqrt((i + 0.5) / o.n) * 1.12;
            const kk = Math.min(1, k);
            pop(t, cos(an) * a * k, up(kk) + 0.03, sin(an) * b * k, (0.085 + ((i * 5) % 4) * 0.014) * s, i);
          }
        },
        { gloss: 0.2 },
      );
    lay(0, 'snow', 1);
    lay(1, 'butter', 1.1);
    lay(2, 'butter', 0.85);
    if (o.who) {
      const says = [
        ['', ''],
        ['Have you seen my shoe?', 'I came in for a small one.', 'It’s warmer lower down.'],
        ['I’ve got a system. I’m eating my way to the door.', 'Salted at the top. Sweet from the knees.'],
        ['I dropped one. I think it was this one.', 'Is the film on yet? What film?'],
      ];
      m.toy(
        {
          name: ['', 'customer up to the waist', 'customer eating a way out', 'customer looking for a shoe'][
            o.who
          ]!,
          kind: 'once',
          secs: 2,
          sound: 'pop',
          says: says[o.who]!,
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.7 }, () =>
            m.at({ at: [0, o.h - 0.62, 0], deg: o.who * 25 - 45 }, () =>
              someone(
                m,
                {
                  face: {
                    skin: (o.who * 2) % 5,
                    hair: (o.who * 3) % 6,
                    cut: o.who % 4,
                    hat: 0,
                    shirt: o.who + 1,
                    glasses: o.who === 2,
                  },
                  age: o.who === 3 ? 12 : 34,
                  wear: 'none',
                },
                { armL: [-150, -14], armR: [o.who === 2 ? -70 : -150, 14] },
              ),
            ),
          );
          for (let i = 0; i < 7; i++)
            m.move(
              {
                k: 'ride',
                way: [cos(i * 0.9) * 0.7, 0.7, sin(i * 0.9) * 0.7],
                every: 0.7 + (i % 3) * 0.12,
                phase: i * 0.14,
              },
              () =>
                appears(m, [0, o.h, 0], () =>
                  m.part('snow', (t) => pop(t, cos(i * 0.9) * 0.2, o.h, sin(i * 0.9) * 0.2, 0.07, i)),
                ),
            );
        },
      );
    }
  },
});

/** The machine. There's a switch. It isn't connected to anything. */
export const machine = piece({
  id: 'in_c113_machine',
  name: 'Popcorn machine',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.2, 1.4, 3.4, 0.1), h: size('Height', 3.3, 2.2, 4.6, 0.1), skin: skin('red') },
  build(o, m) {
    const x = o.w / 2;
    const z = 0.75;
    const [y0, y1] = [1.05, o.h - 0.75];
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0.12, y0, -z, z, 0.05);
        soft(t, -x - 0.05, x + 0.05, y1, y1 + 0.24, -z - 0.05, z + 0.05, 0.04);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            soft(t, a * x - 0.05, a * x + 0.05, y0, y1, b * z - 0.05, b * z + 0.05, 0.015);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [y0, y1 + 0.24])
          pipe(t, [v(-x, y, -z), v(x, y, -z), v(x, y, z), v(-x, y, z), v(-x, y, -z)], 0.035, 5);
        ball(t, 0, y1 + 0.98, 0, 0.12, 1, 10, 6);
        board(t, star(5, 0.27, 0.12, 0, 0.6), -z - 0.04, 0.05);
      },
      shiny,
    );
    // Two big wheels, though it isn't going anywhere.
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) {
          const cx = s * x * 0.62;
          const q = Array.from({ length: 21 }, (_, i) =>
            v(cx + cos((i / 20) * TAU) * 0.44, 0.45 + sin((i / 20) * TAU) * 0.44, -z - 0.12),
          );
          pipe(t, q, 0.045, 6);
          for (let i = 0; i < 4; i++)
            pipe(
              t,
              [
                v(cx - cos(i * 0.785) * 0.43, 0.45 - sin(i * 0.785) * 0.43, -z - 0.12),
                v(cx + cos(i * 0.785) * 0.43, 0.45 + sin(i * 0.785) * 0.43, -z - 0.12),
              ],
              0.022,
              5,
            );
          ball(t, cx, 0.45, -z - 0.14, 0.09, 1, 9, 5);
        }
      },
      shiny,
    );
    // A striped top like a fair's.
    const line = [p(x * 0.98, 0), p(x * 0.62, 0.3), p(x * 0.26, 0.52), p(0.07, 0.7)];
    for (const odd of [0, 1])
      m.part(odd ? 'snow' : o.skin, (t) => gores(t, line, 16, odd, y1 + 0.24), { gloss: 0.4 });
    m.toy(
      {
        name: 'popcorn machine',
        on: true,
        sound: 'match',
        says: [
          'Off. … Off. … It’s not off.',
          'We’ve lost the switch. It’s in there somewhere.',
          'It was one small bag. In March.',
          'Pop. Pop. Pop pop. Pop. That’s the quiet setting.',
        ],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            lathe(
              t,
              [
                p(0, y1 - 0.75),
                p(0.24, y1 - 0.75),
                p(0.34, y1 - 0.62),
                p(0.36, y1 - 0.4),
                p(0.32, y1 - 0.4),
                p(0.3, y1 - 0.6),
                p(0, y1 - 0.68),
              ],
              16,
            );
            pipe(t, [v(0, y1, 0), v(0, y1 - 0.4, 0)], 0.03, 6);
          },
          shiny,
        );
        m.part(
          'milk',
          (t) => {
            soft(t, -x + 0.08, x - 0.08, y0, y0 + 0.42, -z + 0.08, z - 0.08, 0.12);
          },
          { gloss: 0.1 },
        );
        for (const [k, c] of [
          [0, 'snow'],
          [1, 'butter'],
        ] as const)
          m.part(
            c,
            (t) => {
              for (let i = k; i < 26; i += 2)
                pop(
                  t,
                  (((i * 7) % 13) / 12 - 0.5) * (o.w - 0.4),
                  y0 + 0.42 + ((i * 5) % 4) * 0.03,
                  (((i * 5) % 11) / 10 - 0.5) * (z * 2 - 0.36),
                  0.1,
                  i,
                );
            },
            { gloss: 0.2 },
          );
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          m.move(
            {
              k: 'ride',
              way: [cos(a) * 0.55, -0.6, sin(a) * 0.35],
              every: 0.6 + (i % 4) * 0.13,
              phase: (i * 0.31) % 1,
            },
            () =>
              appears(m, [cos(a) * 0.3, y1 - 0.3, sin(a) * 0.3], () =>
                m.part(
                  i % 3 ? 'snow' : 'butter',
                  (t) => pop(t, cos(a) * 0.3, y1 - 0.3 + ((i * 3) % 4) * 0.06, sin(a) * 0.3, 0.075, i),
                  { casts: false },
                ),
              ),
          );
        }
        // Out of the hatch, and down to the floor, and out of the door in time.
        m.part(
          'milk',
          (t) => {
            pipe(
              t,
              [
                v(0.1, y0 + 0.16, -z + 0.1),
                v(0.1, y0 + 0.02, -z - 0.24),
                v(0.12, 0.55, -z - 0.5),
                v(0.14, 0.12, -z - 0.86),
              ],
              [0.2, 0.24, 0.34, 0.5],
              9,
            );
          },
          { gloss: 0.1 },
        );
        for (let i = 0; i < 8; i++)
          m.move(
            {
              k: 'ride',
              way: [((i % 3) - 1) * 0.2, -0.85, -0.55],
              every: 0.9 + (i % 3) * 0.2,
              phase: i * 0.125,
            },
            () =>
              m.part(
                i % 2 ? 'butter' : 'snow',
                (t) => pop(t, 0.1 + ((i % 3) - 1) * 0.14, y0 + 0.2, -z - 0.24, 0.09, i),
                { casts: false },
              ),
          );
        m.lamp([0, y1 - 0.2, -z - 0.2], 'bulb', 1.6, 5);
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 9; i++) ball(t, (i / 8 - 0.5) * o.w, y1 + 0.12, -z - 0.08, 0.05, 1, 7, 4);
          },
          { glow: 1.3 },
        );
      },
    );
    m.part(
      'ice',
      (t) => {
        box(t, -x, x, y0 + 0.36, y1, -z - 0.008, -z + 0.008);
        for (const s of [-1, 1]) box(t, s * x - 0.008, s * x + 0.008, y0, y1, -z, z);
      },
      { clear: true, gloss: 1 },
    );
    m.toy(
      {
        name: 'switch',
        sound: 'click',
        says: ['Click. No.', 'Click. It’s the light in the cupboard.', 'Click. Somebody’s doorbell.'],
      },
      () => {
        m.part('ink', (t) => soft(t, x - 0.34, x - 0.1, 0.72, 0.94, -z - 0.04, -z, 0.015), shiny);
        m.move({ k: 'open', way: [0, -0.07, 0], time: 0.08 }, () =>
          m.part(
            'sunflower',
            (t) => soft(t, x - 0.26, x - 0.18, 0.83, 0.92, -z - 0.09, -z - 0.03, 0.015),
            shiny,
          ),
        );
      },
    );
    m.solid(-x, x, -z, z, 2);
    m.place([-x - 0.55, 0, 0.1], 'work', 'work', 60);
  },
});

/** Bags, buckets and tubs, up to a size for two families who don't get on. */
export const tubs = piece({
  id: 'in_c113_tubs',
  name: 'Tubs of popcorn',
  shelf: 'shop',
  zero: 'back',
  params: { w: size('Width', 3.4, 1.4, 6, 0.1), skin: skin('red') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'snow',
      (t) => {
        soft(t, -x, x, 0, 0.5, -0.7, 0, 0.02, true);
        soft(t, -x, x, 0.48, 1.0, -0.36, 0, 0.02, true);
      },
      { gloss: 0.5 },
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -x - 0.02, x + 0.02, 0.48, 0.54, -0.72, -0.34, 0.015);
        soft(t, -x - 0.02, x + 0.02, 0.98, 1.04, -0.38, 0, 0.015);
      },
      { gloss: 0.6 },
    );
    const tub = (cx: number, y: number, z: number, s: number, i: number) => {
      const line = [p(0.115 * s, 0), p(0.165 * s, 0.34 * s)];
      for (const odd of [0, 1])
        m.at({ at: [cx, y, z] }, () =>
          m.part(odd ? 'snow' : o.skin, (t) => gores(t, line, 12, odd), { gloss: 0.3, crease: 30 }),
        );
      m.part('milk', (t) => ball(t, cx, y + 0.33 * s, z, 0.155 * s, 0.5, 9, 4), { gloss: 0.1 });
      m.part(
        i % 2 ? 'butter' : 'snow',
        (t) => {
          for (let k = 0; k < 3; k++)
            pop(
              t,
              cx + cos(k * 2.1 + i) * 0.08 * s,
              y + 0.4 * s,
              z + sin(k * 2.1 + i) * 0.08 * s,
              0.06 * s,
              k + i,
            );
        },
        { gloss: 0.2 },
      );
    };
    const n = Math.floor(o.w / 0.48);
    for (let i = 0; i < n; i++) tub((i - (n - 1) / 2) * 0.48, 0.54, -0.54, 1.0, i);
    for (let i = 0; i < n - 2; i++) tub((i - (n - 1) / 2) * 0.48, 1.04, -0.19, 1, i + 1);
    m.toy(
      {
        name: 'extra large',
        kind: 'once',
        secs: 1.6,
        sound: 'pop',
        says: [
          'Small, medium, large, or is it your birthday?',
          'The big one comes with a snorkel.',
          'It’s cheaper than the medium. Don’t ask.',
        ],
      },
      () =>
        m.move(
          {
            k: 'swing',
            axis: [0, 0, 1],
            at: [((n - 1) / 2 - 0.3) * 0.48, 1.04, -0.19],
            by: 0.12,
            every: 0.4,
          },
          () => tub(((n - 1) / 2 - 0.3) * 0.48, 1.04, -0.19, 2.1, 9),
        ),
    );
    m.place([0, 0, -1.2], 'shop', 'stand', 180);
  },
});

/** Seats, in a drift, facing the machine; there was going to be a film. */
export const seats = piece({
  id: 'in_c113_seats',
  name: 'Tip-up seats',
  shelf: 'seats',
  zero: 'middle',
  params: { n: count('How many', 3, 1, 7), skin: skin('wine') },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.72;
      m.part(
        o.skin,
        (t) => {
          soft(t, x - 0.27, x + 0.27, 0.36, 0.5, -0.28, 0.24, 0.06);
          const top = Array.from({ length: 7 }, (_, k) =>
            p(x + cos((k / 6) * 3.14159) * 0.27, 0.95 + sin((k / 6) * 3.14159) * 0.17),
          );
          board(t, [p(x - 0.27, 0.42), p(x + 0.27, 0.42), ...top], 0.18, 0.13, 0.03);
        },
        { gloss: 0.1 },
      );
      m.place([x, 0.49, -0.04], 'watch', 'sit');
    }
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = (i - o.n / 2) * 0.72;
          soft(t, x - 0.045, x + 0.045, 0, 0.66, -0.16, 0.26, 0.02);
          soft(t, x - 0.06, x + 0.06, 0.64, 0.71, -0.24, 0.26, 0.025);
        }
      },
      { gloss: 0.6 },
    );
  },
});

/** Stripes from the floor to the lights, like the box it comes in, with a scalloped top. */
export const stripes = piece({
  id: 'in_c113_stripes',
  name: 'Stripes and lights',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 10, 2, 16, 0.1),
    h: size('Height', 3.7, 1, 6, 0.1),
    n: count('Stripes', 9, 2, 24),
    a: skin('red'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    const k = o.n * 2 + 1;
    const each = o.w / k;
    m.part(
      o.a,
      (t) => {
        for (let i = 0; i < k; i += 2)
          box(t, -o.w / 2 + i * each, -o.w / 2 + (i + 1) * each, 0, o.h, -0.015, 0, ['z+', 'y-']);
      },
      { gloss: 0.1 },
    );
    for (const odd of [0, 1])
      m.part(
        odd ? o.a : o.b,
        (t) => {
          for (let i = odd; i < k; i += 2) {
            const x = -o.w / 2 + (i + 0.5) * each;
            const q = Array.from({ length: 7 }, (_, j) =>
              p(x + cos((j / 6) * 3.14159) * each * 0.5, o.h - 0.32 - sin((j / 6) * 3.14159) * each * 0.5),
            );
            board(t, [p(x - each / 2, o.h), p(x + each / 2, o.h), ...q].reverse(), -0.12, 0.1);
          }
        },
        { gloss: 0.3 },
      );
    m.toy(
      {
        name: 'lights',
        on: true,
        sound: 'click',
        says: ['Every one of them works. It’s the off that doesn’t.'],
      },
      () =>
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < k; i++)
              ball(t, -o.w / 2 + (i + 0.5) * each, o.h - 0.14, -0.15, 0.06, 1, 7, 4);
          },
          { glow: 1.3, casts: false },
        ),
    );
  },
});

/** One piece, framed: the best one so far. */
export const best = piece({
  id: 'in_c113_best',
  name: 'The best one so far',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.32, 0),
              p(0.32, 0.1),
              p(0.2, 0.2),
              p(0.18, 0.8),
              p(0.3, 0.9),
              p(0.3, 0.98),
              p(0, 0.98),
            ],
            14,
          );
        },
        { gloss: 0.5 },
      );
      m.part(
        'tomato',
        (t) => {
          soft(t, -0.22, 0.22, 0.98, 1.08, -0.22, 0.22, 0.05);
          board(t, heart(0.13, 0, 0.5), -0.21, 0.03);
        },
        { gloss: 0.2 },
      );
      m.toy(
        {
          name: 'best one',
          kind: 'once',
          secs: 2.6,
          sound: 'cheer',
          says: [
            'Look at that. Not a husk on it.',
            'We keep it behind a rope. We’ve lost the rope.',
            'It’s insured. It’s insured against you.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () => {
            m.part(
              'snow',
              (t) => {
                for (const [x, y, z, r] of [
                  [0, 0, 0, 0.16],
                  [0.13, 0.07, 0.03, 0.12],
                  [-0.12, 0.05, 0.05, 0.13],
                  [0.02, 0.14, -0.04, 0.13],
                  [0.02, 0.03, -0.14, 0.11],
                ] as const)
                  ball(t, x, 1.24 + y, z, r, 0.95, 9, 6);
              },
              { gloss: 0.3 },
            );
            m.part(
              'butter',
              (t) => {
                ball(t, -0.03, 1.38, 0.1, 0.09, 0.9, 8, 5);
                ball(t, 0.1, 1.2, 0.14, 0.09, 0.9, 8, 5);
              },
              { gloss: 0.5 },
            );
            m.part('crust', (t) => ball(t, 0.02, 1.12, 0.0, 0.08, 0.7, 7, 4));
          }),
      );
    });
  },
});

/** A shovel, for going home. */
export const shovel = piece({
  id: 'in_c113_shovel',
  name: 'Shovel in a drift',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('pool') },
  build(o, m) {
    m.at({ at: [0, 0.1, 0], tip: 14, lean: 12 }, () => {
      m.part('birch', (t) => pipe(t, [v(0, 0.3, 0), v(0, 1.15, 0)], 0.028, 6), { gloss: 0.4 });
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.15, 0.15, -0.05, 0.34, -0.025, 0.015, 0.012);
          const q = round(9, 0.075, 0, 1.2).map(([x, y]) => v(x, y, 0));
          pipe(t, [...q, q[0]!], 0.022, 5);
        },
        shiny,
      );
    });
  },
});

/** For the last few metres of it: a trail of loose ones across the floor. */
export const loose = piece({
  id: 'in_c113_loose',
  name: 'Loose popcorn',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 8, 1, 14, 0.1),
    d: size('Depth', 4, 1, 10, 0.1),
    n: count('How many', 40, 5, 90),
  },
  build(o, m) {
    for (const [k, c] of [
      [0, 'snow'],
      [1, 'butter'],
      [2, 'cream2'],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < o.n; i += 3)
            pop(
              t,
              (((i * 0.618) % 1) - 0.5) * o.w,
              0.06,
              (((i * 0.381 + 0.2) % 1) - 0.5) * o.d,
              0.075 + (i % 3) * 0.012,
              i,
            );
        },
        { gloss: 0.2 },
      );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C113',
  name: 'Popcorn palace',
  w: 10.6,
  d: 6.8,
  h: 4.2,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'navy',
    floor2: 'navy',
    wall: 'snow',
    trim: 'sunflower',
    wood: 'mahogany',
    one: 'red',
    two: 'sunflower',
    three: 'navy',
  },
  says: [
    'One small popcorn? Take a bucket. Take two. Please.',
    'Mind the drift. We lost a pram in there.',
    'Sweet or salted? Shallow or deep?',
    'It’ll stop on its own. It’s bound to.',
    'We tried closing. The door wouldn’t shut.',
    'Eat faster!',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.9, w: 1.8, h: 2.6, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.9, w: 2.6, h: 1.8, up: 0.7, bars: 'none' },
  ],
  pieces: [
    { p: 'in_c113_stripes', wall: ['back', 0], o: { w: 10.6, h: 3.9, n: 9 } },
    { p: 'in_c113_stripes', wall: ['left', 0], o: { w: 6.8, h: 3.9, n: 6 } },
    { p: 'in_c113_machine', at: [0.2, 0, 1.5], o: { w: 2.3, h: 3.4 } },
    { p: 'in_c113_drift', at: [-3.4, 0, 1.7], deg: -10, o: { w: 3.6, d: 3, h: 0.95, n: 34, who: 1 } },
    { p: 'in_c113_drift', at: [0.35, 0, -0.55], o: { w: 2.4, d: 1.7, h: 0.42, n: 16 } },
    { p: 'in_c113_drift', at: [3.95, 0, 2.15], deg: 20, o: { w: 2.4, d: 2.1, h: 0.9, n: 20, who: 3 } },
    { p: 'in_c113_drift', at: [-3.9, 0, -1.5], deg: 30, o: { w: 2.4, d: 1.7, h: 0.6, n: 16, who: 2 } },
    { p: 'in_c113_tubs', wall: ['left', -0.9], o: { w: 2.9 } },
    { p: 'in_c113_seats', at: [-0.9, 0, -2.35], deg: 180, o: { n: 3 } },
    { p: 'in_c113_best', at: [2.6, 0, -1.5] },
    { p: 'in_c113_shovel', at: [-2.35, 0.2, 0.55], deg: 20 },
    { p: 'in_c113_loose', at: [0, 0, -1.1], o: { w: 9.4, d: 3.8, n: 24 } },
    { p: 'in_till', at: [2.65, 0, 0.75], deg: 40, o: { w: 1.4, skin: 'red', front: 'star' } },
  ],
};
export default room;
