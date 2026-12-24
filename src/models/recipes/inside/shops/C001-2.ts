import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, pick, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  box,
  cos,
  drum,
  dome,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { around, disc, flat, matt, satin, shiny, splat, strip } from './_folk';

/** The ice-cream kiosk, from inside the tub: waffle all round, and the swirl on the roof coming through a little. */

/** A stretch of the tub's side: waffle, and what has run down it from above. */
export const waffle = piece({
  id: 'in_c001_2_waffle',
  name: 'Waffle wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.5, 0.5, 4, 0.05),
    h: size('Height', 3.2, 2, 5, 0.1),
    bars: yes('Waffle', true),
    seed: count('Drips', 1, 1, 20),
    skin: skin('wall2', 'Flavour'),
  },
  build(o, m) {
    const { w, h } = o;
    if (o.bars)
      m.part(
        'crust',
        (t) => {
          // Two ways of bars, cut off where the wall ends.
          const step = 0.62;
          for (const s of [-1, 1])
            for (let c = -h - w; c < h + w; c += step) {
              // y = s·x + c
              let [x0, x1] = [-w / 2, w / 2];
              const y = (x: number) => s * x + c;
              const at = (yy: number) => (yy - c) / s;
              const [lo, hi] = [0.13, h];
              const [a, b] = [at(lo), at(hi)].sort((q, r) => q - r) as [number, number];
              x0 = Math.max(x0, a);
              x1 = Math.min(x1, b);
              if (x1 - x0 < 0.06) continue;
              pipe(t, [v(x0, y(x0), -0.015), v(x1, y(x1), -0.015)], 0.052, 4);
            }
        },
        { gloss: 0.25, casts: false, crease: 60 },
      );
    // The ice cream: a fat rim, and drips of all lengths.
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(-w / 2 - 0.02, h - 0.03, -0.06), v(w / 2 + 0.02, h - 0.03, -0.06)], 0.17, 8);
        const n = Math.max(2, Math.round(w / 0.42));
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n - 0.5) * w;
          const l = 0.24 + speck(i, o.seed) * 0.62;
          pipe(
            t,
            [v(x, h - 0.05, -0.08), v(x, h - l * 0.6, -0.075), v(x, h - l, -0.08), v(x, h - l - 0.09, -0.07)],
            [0.17, 0.11, 0.115, 0.05],
            8,
          );
        }
      },
      { gloss: 0.9, crease: 70 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 2; i++)
          ball(t, (speck(i, o.seed + 4) - 0.5) * w * 0.8, h - 0.02, -0.21, 0.035, 0.6, 6, 3);
      },
      shiny,
    );
  },
});

/** The drip that never stops, and the bucket somebody put there in June. */
export const drip = piece({
  id: 'in_c001_2_drip',
  name: 'Drip, and a bucket',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('From how high', 3.1, 2, 5, 0.1), skin: skin('wall2', 'Flavour') },
  build(o, m) {
    const { h } = o;
    m.part(
      o.skin,
      (t) =>
        pipe(
          t,
          [
            v(0.1, h, -0.14),
            v(0.02, h - 0.7, -0.09),
            v(-0.04, h - 1.3, -0.1),
            v(0, h - 1.75, -0.13),
            v(0.02, h - 1.95, -0.2),
          ],
          [0.24, 0.19, 0.17, 0.2, 0.09],
          9,
        ),
      { gloss: 0.9, crease: 70 },
    );
    m.part(
      'pool',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.23, 0), p(0.32, 0.46), p(0.28, 0.46), p(0.27, 0.38), p(0, 0.38)],
          16,
          0,
          -0.42,
        ),
      shiny,
    );
    m.part(
      'chrome',
      (t) => pipe(t, bend([-0.31, 0.44, -0.42], [-0.3, 0.1, -0.86], [0.31, 0.44, -0.42], 7), 0.016, 5),
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        dome(t, 0, 0.36, -0.42, 0.28, 0.2, 14, 4);
        disc(t, 0.34, 0.012, -0.72, 0.18, 12);
        disc(t, -0.3, 0.012, -0.78, 0.1, 9);
      },
      shiny,
    );
    m.toy(
      {
        name: 'drip',
        kind: 'once',
        secs: 3,
        sound: 'splash',
        says: ['Plop.', 'We asked it to stop. It asked for sprinkles.', 'That bucket is Thursday’s special.'],
      },
      () => {
        for (let i = 0; i < 2; i++)
          m.move({ k: 'ride', way: [0, -h + 2.55, 0], every: 1.4, phase: i / 2 }, () =>
            m.part(o.skin, (t) => ball(t, 0.02, h - 2.05, -0.36, 0.085, 1.35, 9, 6), shiny),
          );
      },
    );
    m.solidRound(0, -0.42, 0.33, 0.5);
  },
});

const FLAVOURS = [
  'icing',
  'choc',
  'mintice',
  'butter',
  'salmon',
  'cream2',
  'mauve',
  'pistachio',
  'pool',
  'jam',
  'crema',
  'marigold',
];

/** The counter: a bend of tubs, every flavour there is and one there shouldn't be. */
export const tubs = piece({
  id: 'in_c001_2_tubs',
  name: 'Tubs',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How round', 1.95, 1.4, 3, 0.05), n: count('Tubs along', 10, 4, 14), skin: skin('one') },
  build(o, m) {
    const { r, n } = o;
    // Its middle is behind it, where whoever serves stands; it runs round the front of them.
    const [a0, a1] = [3.55, 5.87];
    const wide = 0.86;
    const at = (a: number, q: number) => [cos(a) * q, sin(a) * q] as const;
    const wedge = (c: string, q0: number, q1: number, y0: number, y1: number, g = 0.6) =>
      m.part(
        c,
        (t) => {
          const k = 14;
          const ring = (i: number) => {
            const a = a0 + ((a1 - a0) * i) / k;
            const [ix, iz] = at(a, q0);
            const [ox, oz] = at(a, q1);
            return [v(ix, y0, iz), v(ox, y0, oz), v(ox, y1, oz), v(ix, y1, iz)];
          };
          for (let i = 0; i < k; i++) {
            const [p0, p1] = [ring(i), ring(i + 1)];
            for (let j = 1; j < 4; j++) {
              const l = (j + 1) % 4;
              const [a, b, c2, d] = [p0[j]!, p1[j]!, p1[l]!, p0[l]!];
              t.push(...a, ...b, ...c2, ...a, ...c2, ...d);
            }
          }
          for (const [i, s] of [
            [0, 1],
            [k, 0],
          ] as const) {
            const q = ring(i);
            const l = s ? q : [...q].reverse();
            t.push(...l[0]!, ...l[1]!, ...l[2]!, ...l[0]!, ...l[2]!, ...l[3]!);
          }
        },
        { gloss: g },
      );
    wedge(o.skin, r, r + wide, 0, 0.72);
    wedge('snow', r - 0.04, r + wide + 0.05, 0.72, 0.8, 1);
    // Its front, scalloped with cream.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n * 2; i++) {
          const a = a0 + ((a1 - a0) * (i + 0.5)) / (n * 2);
          const [x, z] = at(a, r + wide + 0.005);
          ball(t, x, 0.68, z, 0.098, 1.15, 8, 4);
        }
      },
      satin,
    );
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
        const q = r + 0.24 + j * 0.39;
        const [x, z] = at(a, q);
        const c = FLAVOURS[(i * 5 + j * 3) % FLAVOURS.length]!;
        const mustard = i === Math.floor(n / 2) && j === 1;
        m.at({ at: [x, 0.8, z], deg: (-(a - 4.712) * 180) / 3.14159 }, () => {
          const k = ((a1 - a0) * q) / n / 2 - 0.018;
          m.part('chrome', (t) => box(t, -k, k, 0, 0.05, -0.175, 0.175, ['y-']), { gloss: 1, crease: 0 });
          if (mustard) {
            m.toy(
              {
                name: 'mustard',
                kind: 'once',
                secs: 2,
                sound: 'squeak',
                says: [
                  'That one’s mustard. Nobody has asked, so nobody has said.',
                  'Two scoops of mustard? In a cone? …Right.',
                ],
              },
              () => {
                m.part('sunflower', (t) => dome(t, 0, 0.045, 0, 0.19, 0.12, 11, 4), shiny);
                m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, 0], by: 0.2, every: 0.5 }, () => {
                  m.part(
                    'bread',
                    (t) => pipe(t, [v(0.05, 0.08, 0.02), v(0.1, 0.42, 0.0)], [0.075, 0.075], 8),
                    satin,
                  );
                  m.part(
                    'brickred',
                    (t) => pipe(t, [v(0.02, 0.08, -0.05), v(0.085, 0.5, -0.06)], [0.05, 0.045], 7),
                    shiny,
                  );
                });
              },
            );
            return;
          }
          m.part(
            c,
            (t) => {
              dome(t, 0, 0.045, 0, 0.17, 0.12, 9, 3);
              ball(t, (speck(i, j) - 0.5) * 0.12, 0.14, 0.05, 0.095, 0.8, 8, 4);
            },
            { gloss: 0.55 },
          );
          if ((i + j) % 3 === 0)
            m.part(
              ['tomato', 'choc', 'leaf', 'sunflower'][(i + j) % 4]!,
              (t) => {
                for (let q2 = 0; q2 < 5; q2++)
                  ball(t, (speck(q2, i) - 0.5) * 0.2, 0.15, (speck(i, q2) - 0.5) * 0.2, 0.02, 1, 5, 3);
              },
              shiny,
            );
        });
      }
    for (let i = 0; i < 9; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / 9;
      const [x, z] = at(a, r + wide / 2);
      m.solidRound(x, z, wide / 2, 0.85);
    }
    m.place([0.75, 0, -1.25], 'serve', 'serve', -18);
    m.place([-0.75, 0, -1.25], 'serve', 'serve', 18);
    m.place([1.15, 0, -r - wide - 0.4], 'shop', 'stand', 160);
    m.place([-0.7, 0, -r - wide - 0.5], 'shop', 'stand', 190);
  },
});

/** The swirler: pull it, and there it goes, up past whoever pulled it. */
export const swirler = piece({
  id: 'in_c001_2_swirler',
  name: 'Swirler',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two'), of: skin('wall2', 'Flavour') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.42, 0.42, 0, 0.5, -0.4, 0.4, 0.06);
        soft(t, -0.36, 0.36, 0.5, 2.5, 0.08, 0.4, 0.08);
        soft(t, -0.42, 0.42, 2.38, 2.8, -0.36, 0.4, 0.1);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, -0.12, 2.2, 2.4, 0.12, 12, 0.02);
        drum(t, 0, -0.12, 0.5, 0.53, 0.27, 16, 0.01);
        drum(t, 0, -0.12, 0.53, 0.76, 0.2, 14, 0.01, 0.235);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const x of [-0.2, 0.2]) ball(t, x, 2.6, -0.36, 0.055, 1, 8, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'lever',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['Say when.', 'You didn’t say when.', 'It stops by itself. It always has so far.'],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0.44, 2.2, 0], by: -0.9, time: 0.3 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(0.36, 2.2, 0), v(0.5, 2.2, 0), v(0.5, 2.72, -0.1)], 0.028, 6),
            shiny,
          );
          m.part('ink', (t) => ball(t, 0.5, 2.76, -0.11, 0.075, 1, 9, 6), shiny);
        });
        // The cone, and one ring after another out of it.
        m.part(
          'waffle',
          (t) =>
            lathe(t, [p(0.04, 0.54), p(0.21, 1.02), p(0.23, 1.06), p(0.19, 1.05), p(0, 0.98)], 14, 0, -0.12),
          { gloss: 0.2 },
        );
        m.part('crust', (t) => {
          for (let i = 0; i < 7; i++) {
            const a = i * 0.8976;
            pipe(
              t,
              [
                v(cos(a) * 0.075, 0.63, -0.12 + sin(a) * 0.075),
                v(cos(a + 0.6) * 0.215, 1.02, -0.12 + sin(a + 0.6) * 0.215),
              ],
              0.012,
              4,
            );
          }
        });
        m.part(
          o.of,
          (t) => {
            hoop(t, 0, 1.08, -0.12, 0.15, 0.1, 14, 6);
            lathe(t, [p(0.15, 1.12), p(0.1, 1.24), p(0, 1.36)], 12, 0, -0.12);
          },
          shiny,
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'open', way: [0, 0.16 * (i + 1), 0] }, () =>
            m.part(
              o.of,
              (t) => {
                const k = 1 - i * 0.05;
                hoop(t, sin(i * 2) * 0.03, 1.06, -0.12 + cos(i * 2) * 0.03, 0.15 * k, 0.09 * k, 12, 6);
                if (i === 4) lathe(t, [p(0.13, 1.08), p(0.1, 1.24), p(0.02, 1.42), p(0, 1.43)], 10, 0, -0.12);
              },
              shiny,
            ),
          );
      },
    );
    m.solid(-0.42, 0.42, -0.4, 0.4, 2.7);
  },
});

/** A snowman on his day off. He is only just managing. */
export const snowman = piece({
  id: 'in_c001_2_snowman',
  name: 'Snowman on holiday',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('ice', (t) => splat(t, 0, 0.008, 0, 0.55, 5), flat);
    m.toy(
      {
        name: 'snowman',
        kind: 'once',
        secs: 2.4,
        sound: 'bubbles',
        says: [
          'Is it warm in here? Worth it.',
          'No cone, thanks. Just to stand near it.',
          'I was taller this morning.',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            ball(t, 0, 0.3, 0, 0.35, 0.94, 14, 8);
            ball(t, 0, 0.75, 0, 0.255, 0.95, 13, 7);
          },
          { gloss: 0.3 },
        );
        m.part(
          'ink',
          (t) => {
            for (const y of [0.66, 0.8]) ball(t, 0, y, -0.25, 0.028, 1, 6, 4);
          },
          shiny,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.95, 0], by: 0.12, every: 1.1 }, () => {
          m.part('snow', (t) => ball(t, 0, 1.12, 0, 0.2, 0.95, 13, 8), { gloss: 0.3 });
          m.part(
            'marigold',
            (t) => pipe(t, [v(0, 1.11, -0.18), v(0.02, 1.09, -0.4)], [0.035, 0.008], 6),
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * 0.085 - 0.068, s * 0.085 + 0.068, 1.12, 1.21, -0.215, -0.16, 0.025);
              box(t, -0.06, 0.06, 1.17, 1.195, -0.205, -0.18);
            },
            shiny,
          );
          m.part(
            'sunflower',
            (t) => {
              drum(t, 0, 0, 1.27, 1.295, 0.33, 18, 0.01);
              dome(t, 0, 1.285, 0, 0.185, 0.17, 14, 4);
            },
            matt,
          );
          m.part('tomato', (t) => lathe(t, [p(0.19, 1.29), p(0.187, 1.35)], 14), matt);
        });
        m.part('walnut', (t) => {
          pipe(t, [v(0.22, 0.8, 0), v(0.42, 0.86, -0.12), v(0.5, 0.98, -0.2)], [0.028, 0.022, 0.016], 5);
          pipe(t, [v(-0.22, 0.8, 0), v(-0.42, 0.72, -0.12), v(-0.48, 0.56, -0.12)], [0.028, 0.022, 0.016], 5);
        });
        m.at({ at: [0.5, 0.94, -0.21], scale: 1.6 }, () => good(m, 'ice', 1));
        m.part(
          'two',
          (t) => {
            hoop(t, 0, 0.945, 0, 0.17, 0.05, 14, 6);
            soft(t, 0.05, 0.16, 0.6, 0.95, -0.27, -0.2, 0.025);
          },
          matt,
        );
      },
    );
  },
});

/** Somewhere to sit: a scoop in half a cone. */
export const scoop = piece({
  id: 'in_c001_2_scoop',
  name: 'Scoop stool',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('mintice'), drip: yes('Dripping', true) },
  build(o, m) {
    m.part('waffle', (t) => lathe(t, [p(0, 0), p(0.17, 0), p(0.28, 0.27), p(0.3, 0.3), p(0, 0.3)], 14), {
      gloss: 0.2,
    });
    m.part('crust', (t) => {
      around(9, (c, s) => pipe(t, [v(c * 0.175, 0.02, s * 0.175), v(c * 0.285, 0.28, s * 0.285)], 0.014, 4));
      lathe(t, [p(0.232, 0.13), p(0.248, 0.145), p(0.24, 0.16)], 14);
    });
    m.part(
      o.skin,
      (t) => {
        ball(t, 0, 0.36, 0, 0.3, 0.55, 14, 6);
        if (o.drip)
          around(6, (c, s, i) => ball(t, c * 0.27, 0.27 - (i % 3) * 0.025, s * 0.27, 0.07, 1.3, 7, 4));
      },
      satin,
    );
    m.place([0, 0.47, 0], 'eat', 'sit');
  },
});

/** A pool of it, with sprinkles: the rug. */
export const melted = piece({
  id: 'in_c001_2_melted',
  name: 'Melted rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far it has got', 1.6, 0.8, 3, 0.1), skin: skin('wall2', 'Flavour') },
  build(o, m) {
    m.part(o.skin, (t) => splat(t, 0, 0.007, 0, o.r, 4), { crease: 0, casts: false, gloss: 0.9 });
    m.part(`${o.skin}+`, (t) => splat(t, -0.1, 0.011, 0.05, o.r * 0.62, 9), {
      crease: 0,
      casts: false,
      gloss: 0.9,
    });
    const cs = ['tomato', 'lagoon', 'sunflower', 'plum', 'snow'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 6; i++) {
            const a = speck(i, k) * 6.28;
            const q = Math.sqrt(speck(k + 7, i)) * o.r * 0.7;
            const b = speck(i + 3, k + 5) * 3.14;
            const [x, z] = [cos(a) * q, sin(a) * q * 0.86];
            strip(
              t,
              [
                v(x - cos(b) * 0.055, 0.016, z - sin(b) * 0.055),
                v(x + cos(b) * 0.055, 0.016, z + sin(b) * 0.055),
              ],
              0.04,
            );
          }
        },
        flat,
      ),
    );
  },
});

/** A cherry off the top, with the light on. */
export const cherry = piece({
  id: 'in_c001_2_cherry',
  name: 'Cherry lamp',
  shelf: 'lights',
  zero: 'ceiling',
  params: { drop: size('Hangs down', 0.8, 0.2, 2, 0.1), two: pick('How many', ['one', 'two'], 'two') },
  build(o, m) {
    m.toy(
      {
        name: 'cherry',
        on: true,
        dusk: true,
        sound: 'pop',
        says: ['There’s always one left over.', 'The cherry goes on last. It’s been on since 1974.'],
      },
      () => {
        const at = o.two === 'two' ? [-0.17, 0.17] : [0];
        for (const [i, x] of at.entries()) {
          const y = -o.drop - i * 0.14;
          m.part('leaf', (t) => pipe(t, bend([0, 0, 0], [x * 0.2, y * 0.6, 0], [x, y, 0], 5), 0.014, 5));
          m.part('jam', (t) => ball(t, x, y - 0.13, 0, 0.17, 0.94, 14, 8), {
            gloss: 1,
            glow: 0.62,
            casts: false,
          });
          m.part('snow', (t) => ball(t, x - 0.06, y - 0.06, -0.13, 0.026, 1.4, 6, 4), { glow: 0.9 });
        }
        m.part('leaf', (t) => soft(t, 0.0, 0.24, -0.09, -0.06, -0.05, 0.05, 0.015));
        m.lamp([0, -o.drop - 0.35, 0], 'shell', 1.3, 5.5);
      },
    );
  },
});

const WALLS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 13];
const room: RoomRecipe = {
  v: 1,
  id: 'C001-2',
  name: 'Ice-cream kiosk',
  w: 7.2,
  d: 6.4,
  h: 3.3,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'butter',
    floor2: 'butter',
    wall: 'waffle',
    wall2: 'icing',
    trim: 'crust',
    wood: 'larch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Every flavour. One of them’s a mistake.',
    'Cone or tub? You’re standing in the tub.',
    'Don’t lean on the walls. Well, a small lick.',
    'Brain freeze? Sit on a scoop till it passes.',
    'He comes in every day. He’s getting shorter.',
  ],
  openings: [
    { kind: 'door', wall: 0, w: 1.2, h: 2.3, glass: true, c: 'teal' },
    { kind: 'window', wall: 3, w: 1.05, h: 1.25, up: 0.95, top: 'arch', c: 'snow' },
    { kind: 'window', wall: 11, w: 1.05, h: 1.25, up: 0.95, top: 'arch', c: 'snow' },
  ],
  pieces: [
    ...WALLS.map((i) => ({
      p: 'in_c001_2_waffle',
      wall: [i, 0] as [number, number],
      o: { w: 1.56, h: 3.3, seed: i },
    })),
    ...[3, 11].map((i) => ({
      p: 'in_c001_2_waffle',
      wall: [i, 0] as [number, number],
      o: { w: 1.4, h: 3.3, seed: i, bars: false },
    })),
    { p: 'in_c001_2_melted', at: [0.3, 0, -1.7], o: { r: 1.35 } },
    { p: 'in_c001_2_tubs', at: [0.3, 0, 2.3], deg: 18, o: { r: 1.65, n: 10, skin: 'one' } },
    { p: 'in_c001_2_swirler', at: [-2.55, 0, 1.35], deg: -24, o: { skin: 'two' } },
    { p: 'in_c001_2_drip', wall: [9, 0.05], o: { h: 3.05 } },
    { p: 'in_c001_2_snowman', at: [-2.35, 0, -0.5], deg: -28 },
    { p: 'in_c001_2_scoop', at: [2.75, 0, -0.75], o: { skin: 'mintice' } },
    { p: 'in_c001_2_scoop', at: [2.15, 0, -1.65], o: { skin: 'choc' } },
    { p: 'in_c001_2_scoop', at: [-1.75, 0, -1.85], o: { skin: 'salmon' } },
    { p: 'in_c001_2_cherry', at: [1.45, 0, 0.55] },
    { p: 'in_c001_2_cherry', at: [-1.1, 0, 0.3], o: { drop: 0.6 } },
  ],
};
export default room;
