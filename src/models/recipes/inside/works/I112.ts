import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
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
import { appears, beltOf, eyes, flat, folk, lit, mouth, patch, shiny, someone, TAU } from './_works-one';

/** The toy works: bears go in bald and come out with ears, then eyes, then a growl, and at the end is a lady who hugs them. */

const FUR = ['honey', 'apricot', 'flamingo', 'pool', 'waffle'];
/** A bear sitting down, 1 tall. `ears` and `looks` are what the machines have given it so far. */
function bearOn(m: RoomMaker, c: string, ears = true, looks = true, k = 1): void {
  const n = Math.round(9 * k);
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.28, 0, 0.27, 1.05, n + 2, Math.round(6 * k));
      ball(t, 0, 0.7, -0.02, 0.24, 0.92, n + 2, Math.round(6 * k));
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.22, 0.45, -0.02), v(s * 0.34, 0.27, -0.13)], [0.09, 0.085], n);
        pipe(t, [v(s * 0.16, 0.1, -0.12), v(s * 0.23, 0.09, -0.4)], [0.12, 0.105], n);
        if (ears) ball(t, s * 0.185, 0.89, 0, 0.085, 1, n, 5);
      }
    },
    { gloss: 0.08 },
  );
  m.part(
    'cream2',
    (t) => {
      ball(t, 0, 0.64, -0.2, 0.105, 0.78, n, 5);
      ball(t, 0, 0.28, -0.14, 0.17, 1.05, n, 5);
      for (const s of [-1, 1]) ball(t, s * 0.23, 0.09, -0.475, 0.07, 1, n, 4);
    },
    { gloss: 0.08 },
  );
  if (looks)
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.085, 0.755, -0.225, 0.03, 1.15, 7, 5);
        ball(t, 0, 0.68, -0.3, 0.038, 0.75, 7, 4);
      },
      shiny,
    );
}
/** A heart, `s` across, in the air. */
const heart = (s: number, x = 0, y = 0): P2[] =>
  Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * TAU;
    const q = sin(a);
    return p(
      x + s * 0.5 * q * q * q,
      y + s * (0.42 * cos(a) - 0.16 * cos(2 * a) - 0.06 * cos(3 * a) - 0.03 * cos(4 * a)),
    );
  });

/** The line: a belt, ears, a belt, eyes, a belt, a growl. */
export const line = piece({
  id: 'in_i112_line',
  name: 'Bears, being finished',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 8.4, 6, 10, 0.1), skin: skin('one') },
  build(o, m) {
    const box = 0.95;
    const run = (o.w - box * 2) / 3;
    const names = ['bears', 'bears with ears', 'bears with ears and eyes'];
    for (let k = 0; k < 3; k++)
      m.at({ at: [-o.w / 2 + run / 2 + k * (run + box), 0, 0] }, () =>
        beltOf(
          m,
          {
            w: run + 0.1,
            n: 3,
            slow: 8,
            h: 0.62,
            d: 0.78,
            skin: o.skin,
            name: names[k],
            says: [
              ['They can’t hear you yet.', 'Bald as an egg. Bless.'],
              ['They can hear you now. Say something nice.', 'Ears on. Next: eyes.'],
              ['And that’s everything but the growl.', 'They always look so surprised.'],
            ][k],
          },
          (i) => m.at({ scale: 0.64, deg: -14 }, () => bearOn(m, FUR[(i * 2 + k) % 5]!, k > 0, k > 1, 0.9)),
        ),
      );
    for (let k = 0; k < 2; k++)
      m.at({ at: [-o.w / 2 + run + box / 2 + k * (run + box), 0, 0] }, () => {
        const c = k ? 'sunflower' : 'tomato';
        const b = box / 2;
        m.part(
          c,
          (t) => {
            soft(t, -b, b, 0, 1.6, -0.6, 0.6, 0.07);
          },
          { gloss: 0.7 },
        );
        m.part(
          'soot',
          (t) => {
            for (const s of [-1, 1])
              m.at({}, () => {
                const q: P2[] = [
                  p(-0.36, 0.62),
                  ...Array.from({ length: 9 }, (_, i) =>
                    p(-cos((i / 8) * Math.PI) * 0.36, 1.05 + sin((i / 8) * Math.PI) * 0.32),
                  ),
                  p(0.36, 0.62),
                ];
                const x = s * (b + 0.008);
                for (let i = 1; i + 1 < q.length; i++) {
                  const [g, e, f] = [q[0]!, q[i]!, q[i + 1]!];
                  const w = [v(x, g[1], g[0]), v(x, e[1], e[0]), v(x, f[1], f[0])];
                  const o1 = s > 0 ? [0, 1, 2] : [0, 2, 1];
                  for (const j of [...o1]) t.push(...w[j]!);
                  for (const j of [...o1].reverse()) t.push(...w[j]!);
                }
              });
          },
          flat,
        );
        m.part(
          'snow',
          (t) => {
            soft(t, -b + 0.12, b - 0.12, 0.28, 0.5, -0.615, -0.59, 0.01);
          },
          { gloss: 0.4 },
        );
        m.part('leaf', (t) => ball(t, -0.18, 0.39, -0.62, 0.04, 1, 7, 4), { glow: 0.5 });
        m.part('tomato+', (t) => ball(t, 0.0, 0.39, -0.62, 0.04, 1, 7, 4), { glow: 0.3 });
        m.toy(
          {
            name: k ? 'eye machine' : 'ear machine',
            kind: 'once',
            secs: 2,
            sound: k ? 'pop' : 'clunk',
            says: k
              ? ['It looks at every one. Then they look at it.', 'Two each. We checked. Twice.']
              : ['“Pardon?” “I said EARS!” “Pardon?”', 'Left ears on the left. We’ve had letters.'],
          },
          () =>
            m.move({ k: 'bob', way: [0, -0.12, 0], every: 0.5 }, () => {
              if (k) {
                eyes(m, 0, 1.86, -0.1, 0.24, 0.52, [0.3, -0.3]);
                m.part(c, (t) => soft(t, -0.42, 0.42, 1.58, 1.72, -0.3, 0.3, 0.05), { gloss: 0.7 });
              } else {
                m.part(
                  'honey',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.26, 1.72, 0, 0.23, 1, 13, 8);
                  },
                  { gloss: 0.1 },
                );
                m.part(
                  'cream2',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.26, 1.73, -0.13, 0.14, 1, 10, 6);
                  },
                  { gloss: 0.1 },
                );
              }
            }),
        );
        m.part('ink', (t) => mouth(t, 0, 1.36, -0.612, 0.3, 1, 0.02), flat);
        m.solid(-b, b, -0.6, 0.6, 1.9);
      });
    for (const x of [-o.w / 2 + run / 2, o.w / 2 - run / 2]) m.place([x, 0, 0.9], 'work', 'work', 0);
  },
});

/** Somebody's job. She has been doing it for forty years and it has not worn off. */
export const hugger = piece({
  id: 'in_i112_hugger',
  name: 'The lady who hugs them',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.62, 0.62, 0.1, 0.46, -0.42, 0.5, 0.1);
        soft(t, -0.6, 0.6, 0.3, 1.45, 0.28, 0.6, 0.12);
        for (const s of [-1, 1]) soft(t, s * 0.62 - 0.13, s * 0.62 + 0.13, 0.1, 0.72, -0.42, 0.45, 0.1);
      },
      { gloss: 0.1 },
    );
    m.part('oak', (t) => {
      for (const x of [-0.5, 0.5])
        for (const z of [-0.3, 0.45]) pipe(t, [v(x, 0, z), v(x, 0.14, z)], 0.05, 6);
    });
    m.part(
      'snow',
      (t) => {
        soft(t, -0.32, 0.32, 1.2, 1.5, 0.25, 0.32, 0.02);
      },
      { gloss: 0.05 },
    );
    m.at({ at: [0, 0.02, 0.05] }, () => {
      someone(
        m,
        { face: { skin: 1, hair: 6, cut: 2, hat: 0, shirt: 3, glasses: true }, age: 70, wear: 'none' },
        { armL: [-72, 34], armR: [-72, -34], head: [-10, 6] },
        ['legL', 'legR'],
      );
    });
    m.part(
      'periwinkle',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [v(s * 0.1, 0.46, 0), v(s * 0.13, 0.46, -0.42), v(s * 0.13, 0.12, -0.5)],
            [0.13, 0.12, 0.09],
            8,
          );
      },
      { gloss: 0.1 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.13, 0.07, -0.58, 0.1, 0.7, 9, 5);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'hug',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'There. Now it’s a bear.',
          'She’s done nine thousand. She means every one.',
          'You can have one as well. Go on.',
          'It’s the most important machine we’ve got.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.06, 0.13], every: 1 }, () =>
          m.at({ at: [0, 0.52, -0.42], deg: 158, scale: 0.72 }, () => bearOn(m, 'honey')),
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'flicker', at: [0, 1.2, -0.2], by: 0, rate: 0.5 + (i % 3) * 0.12, rise: 0.9 }, () =>
            m.part(
              'flamingo',
              (t) =>
                board(t, heart(0.26 + (i % 2) * 0.1, (i - 2) * 0.32, 1.45 + (i % 3) * 0.16), -0.35, 0.05),
              lit,
            ),
          );
      },
    );
    m.lamp([0.2, 1.8, -0.7], 'butter', 0.9, 2.6);
    m.place([-1.1, 0, -0.9], 'watch', 'stand', 140);
  },
});

/** The biggest there is. He has one eye, so far, and a growl, of a kind. */
export const giant = piece({
  id: 'in_i112_giant',
  name: 'The big bear',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 3.2, 1.5, 4, 0.1), skin: skin('honey') },
  build(o, m) {
    const { s } = o;
    m.toy(
      {
        name: 'the big bear',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        note: 7,
        says: [
          '“…squeak.”',
          'It’s meant to go GRRRR. We’ve oiled it.',
          '“Squeak,” he said, as fiercely as he could.',
          'He’s for a very small girl. She asked for a big one.',
        ],
      },
      () => {
        m.at({ scale: s }, () => {
          const c = o.skin;
          m.part(
            c,
            (t) => {
              ball(t, 0, 0.3, 0, 0.3, 1.02, 17, 10);
              for (const q of [-1, 1])
                pipe(t, [v(q * 0.17, 0.12, -0.12), v(q * 0.27, 0.115, -0.46)], [0.135, 0.12], 14);
            },
            { gloss: 0.08 },
          );
          m.part(
            'cream2',
            (t) => {
              ball(t, 0, 0.3, -0.16, 0.185, 1.06, 16, 9);
              for (const q of [-1, 1]) ball(t, q * 0.274, 0.115, -0.545, 0.078, 1, 11, 6);
            },
            { gloss: 0.08 },
          );
          // His seam, and what is coming out of it.
          m.part(
            'coffee',
            (t) => {
              pipe(t, bend([0, 0.5, -0.27], [0.01, 0.3, -0.36], [0, 0.14, -0.28], 6), 0.006, 4);
              for (let i = 0; i < 5; i++)
                pipe(
                  t,
                  [
                    v(-0.022, 0.44 - i * 0.065, -0.315 - (i === 2 ? 0.02 : 0.012)),
                    v(0.022, 0.44 - i * 0.065, -0.315 - (i === 2 ? 0.02 : 0.012)),
                  ],
                  0.006,
                  4,
                );
            },
            flat,
          );
          for (const q of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [q * 0.24, 0.5, 0], by: q * 0.7, every: 0.65 }, () =>
              m.part(
                c,
                (t) => pipe(t, [v(q * 0.24, 0.49, -0.02), v(q * 0.39, 0.33, -0.1)], [0.1, 0.095], 13),
                { gloss: 0.08 },
              ),
            );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.12, every: 0.65 }, () => {
            m.part(
              c,
              (t) => {
                ball(t, 0, 0.77, -0.02, 0.255, 0.92, 17, 10);
                for (const q of [-1, 1]) ball(t, q * 0.2, 0.965, 0, 0.09, 1, 13, 7);
              },
              { gloss: 0.08 },
            );
            m.part(
              'cream2',
              (t) => {
                ball(t, 0, 0.71, -0.215, 0.112, 0.78, 14, 8);
                for (const q of [-1, 1]) ball(t, q * 0.2, 0.97, -0.05, 0.055, 1, 9, 5);
              },
              { gloss: 0.08 },
            );
            m.part(
              'ink',
              (t) => {
                ball(t, 0.095, 0.83, -0.235, 0.034, 1.1, 10, 6);
                ball(t, 0, 0.75, -0.32, 0.036, 0.72, 10, 6);
                pipe(t, bend([-0.05, 0.68, -0.312], [0, 0.655, -0.33], [0.05, 0.68, -0.312], 5), 0.007, 4);
              },
              shiny,
            );
            m.part('snow', (t) => ball(t, 0.105, 0.845, -0.266, 0.01, 1, 5, 3), flat);
            // The eye that is not on yet: a cross in chalk to say where.
            m.part(
              'coffee',
              (t) => {
                for (const q of [-1, 1])
                  pipe(
                    t,
                    [v(-0.095 - 0.025, 0.83 - q * 0.025, -0.24), v(-0.095 + 0.025, 0.83 + q * 0.025, -0.24)],
                    0.006,
                    4,
                  );
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => {
                for (const q of [-1, 1]) {
                  const w = [p(0, 0), p(q * 0.13, 0.06), p(q * 0.13, -0.06)];
                  board(
                    t,
                    w.map(([x, y]) => p(x, y + 0.565)),
                    -0.27,
                    0.04,
                    0.012,
                  );
                }
                ball(t, 0, 0.565, -0.27, 0.035, 1, 8, 5);
              },
              { gloss: 0.5 },
            );
          });
        });
      },
    );
    m.solid(-s * 0.36, s * 0.36, -s * 0.36, s * 0.28, s);
    for (const q of [-1, 1]) m.solidRound(q * s * 0.26, -s * 0.44, s * 0.13, 0.7);
  },
});
/** Whoever is on the ladder, with his other eye. */
export const eye = piece({
  id: 'in_i112_eye',
  name: 'Somebody with the other eye',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 1.5, 0.5, 2.4, 0.1), skin: skin('pool') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.3, 0, -0.42), v(s * 0.24, o.h, 0)], 0.04, 6);
          pipe(t, [v(s * 0.3, 0, 0.42), v(s * 0.24, o.h, 0)], 0.04, 6);
        }
        const n = Math.round(o.h / 0.32);
        for (let i = 1; i < n; i++) {
          const f = i / n;
          soft(
            t,
            -0.29 + f * 0.05,
            0.29 - f * 0.05,
            f * o.h - 0.02,
            f * o.h + 0.02,
            -0.42 * (1 - f) - 0.05,
            -0.42 * (1 - f) + 0.05,
            0.01,
          );
        }
        soft(t, -0.3, 0.3, o.h - 0.03, o.h + 0.04, -0.18, 0.18, 0.02);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'the other eye',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: ['“Hold still.” “…squeak.”', 'Up a bit. Down a bit. That’s his nose.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, o.h, 0], by: 0.1, every: 0.5 }, () => {
          m.at({ at: [0, o.h + 0.03, 0] }, () =>
            someone(m, folk(1, 'overalls'), { armL: [-108, 6], armR: [-108, -6], head: [8, 0] }),
          );
          m.at({ at: [0, o.h + 1.05, -0.5] }, () => {
            m.part('ink', (t) => ball(t, 0, 0, 0, 0.15, 1, 12, 8), shiny);
            m.part('snow', (t) => ball(t, 0.05, 0.07, -0.12, 0.035, 1, 6, 4), flat);
          });
        }),
    );
    m.solid(-0.32, 0.32, -0.46, 0.46, o.h);
  },
});

/** A railway with nowhere to go and all day to get there; in the middle, blocks, and the manager. */
export const railway = piece({
  id: 'in_i112_railway',
  name: 'Train round the manager',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1.25, 0.9, 1.8, 0.05), cars: count('Wagons', 3, 1, 5) },
  build(o, m) {
    const { r } = o;
    m.part(
      'oak',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const g = (i / 22) * TAU;
          const [c, s] = [cos(g), sin(g)];
          patch(
            t,
            [
              p((r - 0.17) * c - 0.035 * s, (r - 0.17) * s + 0.035 * c),
              p((r + 0.17) * c - 0.035 * s, (r + 0.17) * s + 0.035 * c),
              p((r + 0.17) * c + 0.035 * s, (r + 0.17) * s - 0.035 * c),
              p((r - 0.17) * c + 0.035 * s, (r - 0.17) * s - 0.035 * c),
            ],
            0.03,
          );
        }
      },
      flat,
    );
    m.part(
      'steel',
      (t) => {
        for (const k of [-0.1, 0.1]) hoop(t, 0, 0.045, 0, r + k, 0.016, 34, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'train',
        on: true,
        sound: 'toot',
        says: [
          'Next stop: here.',
          'It’s been round four million times. It’s still excited.',
          'All change! Nobody? Nobody.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.11 }, () => {
          const cs = ['tomato', 'sunflower', 'pool', 'leaf', 'plum', 'marigold'];
          for (let i = 0; i <= o.cars; i++)
            m.at({ deg: i * 21 }, () =>
              m.at({ at: [0, 0.05, -r], deg: 0 }, () => {
                m.part('ink', (t) => {
                  for (const x of [-0.1, 0.1])
                    for (const z of [-0.09, 0.09])
                      pipe(t, [v(x, 0.05, z - 0.02), v(x, 0.05, z + 0.02)], 0.055, 9);
                });
                if (i === 0) {
                  m.part(
                    cs[0]!,
                    (t) => {
                      soft(t, -0.2, 0.2, 0.06, 0.13, -0.1, 0.1, 0.02);
                      pipe(t, [v(-0.18, 0.22, 0), v(0.08, 0.22, 0)], 0.09, 11);
                      soft(t, 0.05, 0.2, 0.1, 0.4, -0.1, 0.1, 0.02);
                    },
                    shiny,
                  );
                  m.part(
                    'gold',
                    (t) => {
                      lathe(t, [p(0.03, 0.28), p(0.028, 0.38), p(0.055, 0.44), p(0, 0.44)], 9, -0.12, 0);
                      soft(t, 0.03, 0.22, 0.4, 0.43, -0.12, 0.12, 0.012);
                    },
                    shiny,
                  );
                  m.move({ k: 'flicker', at: [-0.12, 0.46, 0], by: 0, rate: 0.9, rise: 0.35 }, () =>
                    m.part('snow', (t) => ball(t, -0.1, 0.52, 0, 0.075, 1, 7, 4), { casts: false }),
                  );
                } else {
                  m.part(
                    cs[i]!,
                    (t) => {
                      soft(t, -0.19, 0.19, 0.07, 0.24, -0.11, 0.11, 0.02);
                    },
                    shiny,
                  );
                  m.at({ at: [0, 0.18, 0], scale: 0.3, deg: 90 }, () =>
                    bearOn(m, FUR[i % 5]!, true, true, 0.7),
                  );
                }
              }),
            );
        }),
    );
    // The blocks, and the box he comes out of.
    const cube = (x: number, y: number, z: number, s: number, c: string, deg: number) =>
      m.at({ at: [x, y, z], deg }, () => {
        m.part(c, (t) => soft(t, -s / 2, s / 2, 0, s, -s / 2, s / 2, 0.02), { gloss: 0.6 });
        m.part(
          'snow',
          (t) => {
            board(
              t,
              [p(-s * 0.36, s * 0.14), p(s * 0.36, s * 0.14), p(s * 0.36, s * 0.86), p(-s * 0.36, s * 0.86)],
              -s / 2 - 0.006,
              0.01,
            );
          },
          { gloss: 0.5 },
        );
        m.part(
          c,
          (t) =>
            board(
              t,
              c === 'leaf'
                ? round(3, s * 0.25, 0, s * 0.44)
                : c === 'tomato'
                  ? round(14, s * 0.23, 0, s * 0.5)
                  : [p(-s * 0.2, s * 0.3), p(s * 0.2, s * 0.3), p(s * 0.2, s * 0.7), p(-s * 0.2, s * 0.7)],
              -s / 2 - 0.012,
              0.01,
            ),
          flat,
        );
      });
    cube(0.55, 0, 0.12, 0.42, 'tomato', 14);
    cube(0.42, 0.42, 0.2, 0.36, 'leaf', -16);
    cube(-0.6, 0, 0.25, 0.4, 'pool', -20);
    m.part(
      'plum',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -0.38, 0.38, 0, 0.62, s * 0.36 - 0.03, s * 0.36 + 0.03, 0.02);
          soft(t, s * 0.36 - 0.03, s * 0.36 + 0.03, 0, 0.62, -0.36, 0.36, 0.02);
        }
      },
      { gloss: 0.6 },
    );
    m.part(
      'sunflower',
      (t) => {
        const star = Array.from({ length: 5 }, (_, i) => (i / 5) * TAU);
        for (const g of star)
          board(
            t,
            [
              p(sin(g) * 0.2, 0.31 + cos(g) * 0.2),
              p(sin(g + 0.7) * 0.08, 0.31 + cos(g + 0.7) * 0.08),
              p(0, 0.31),
              p(sin(g - 0.7) * 0.08, 0.31 + cos(g - 0.7) * 0.08),
            ],
            -0.4,
            0.02,
          );
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'the manager',
        kind: 'once',
        secs: 3,
        sound: 'boing',
        says: [
          '“MORNING! …Afternoon.”',
          '“My door is always shut. But I’m always just behind it.”',
          '“BOO! Quarterly figures are UP!”',
          'That’s his office. He fits it lovely.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.62, 0.36], by: -1.9 }, () =>
          m.part('plum+', (t) => soft(t, -0.4, 0.4, 0.61, 0.68, -0.4, 0.38, 0.02), { gloss: 0.6 }),
        );
        m.move({ k: 'open', way: [0, 1.0, 0] }, () => {
          appears(m, [0, 0.1, 0], () => {
            m.at({ at: [0, -0.66, 0], scale: 0.92 }, () => {
              someone(
                m,
                {
                  face: { skin: 3, hair: 0, cut: 6, hat: 0, shirt: 2, glasses: true },
                  age: 55,
                  wear: 'none',
                },
                { armL: [-150, 40], armR: [-150, -40], head: [0, 0] },
                ['legL', 'legR'],
              );
            });
            m.part(
              'chrome',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 41 }, (_, i) =>
                    v(cos((i / 8) * TAU) * 0.17, -0.75 + (i / 40) * 0.62, sin((i / 8) * TAU) * 0.17),
                  ),
                  0.018,
                  4,
                ),
              shiny,
            );
          });
        });
      },
    );
    m.place([0.2, 0, -r - 0.75], 'play', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I112',
  name: 'Toy works',
  w: 13,
  d: 8,
  h: 4,
  floor: 'check',
  paper: 'half',
  paint: { floor: 'birch', floor2: 'oat', wall2: 'pool' },
  says: [
    'Grrr. Sorry. Squeak.',
    'Which way up do the legs go?',
    'It’s a job AND it’s playing.',
    'She hugged me on my first day. I’d only come about the pipes.',
    'We’re not allowed favourites. That one’s my favourite.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.8, w: 2, h: 2.7, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'back', along: -1.2, w: 1.6, h: 1.6, up: 1.7, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -4, w: 1.6, h: 1.6, up: 1.7, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1, w: 1.7, h: 1.7, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i112_giant', at: [4.3, 0, 2.1], deg: -6, o: { s: 3.3 } },
    { p: 'in_i112_eye', at: [2.75, 0, 0.05], deg: 150, o: { h: 1.6 } },
    { p: 'in_i112_line', at: [-1.75, 0, 2.55], flip: true, o: { w: 7.6 } },
    { p: 'in_i112_hugger', at: [-4.9, 0, 0.35], deg: -4 },
    { p: 'in_i112_railway', at: [0.35, 0, -1.2], o: { r: 1.35 } },
    { p: 'in_w1_lunch', at: [-3.4, 0, -2.6], deg: 18, o: { in: 'cake', skin: 'tomato', s: 1.5 } },
    { p: 'in_w1_lamp', at: [4.4, 0, -1.4], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-1.6, 0, 1.2], o: { drop: 0.7, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-2.4, 0, -1.9], o: { drop: 0.8, skin: 'one' } },
  ],
};
export default room;
