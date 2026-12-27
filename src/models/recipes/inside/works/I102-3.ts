import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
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
import { good } from '../../../kit/shelves/insideGoods';
import { beltOf, blot, flat, mouse, patch, shiny, TAU } from './_works-one';

/** The tyre works: a sofa for ten that is a tyre, a pile that bounces, and a dog who is very satisfied. */

/** A tyre lying down: `R` across half of it, `w` thick, its treads showing, its wall white if it is a smart one. */
function tyreOn(
  m: RoomMaker,
  R: number,
  w: number,
  o: { hole?: number; band?: string; n?: number; c?: string } = {},
): void {
  const { hole = 0.55, band, n = 26, c = 'rubber' } = o;
  const [a, h, k] = [R * hole, w / 2, Math.min(w * 0.3, R * 0.13)];
  m.part(
    c,
    (t) => {
      const q: P2[] = [
        p(a, k),
        p(a + k * 0.5, 0),
        p(R - k, 0),
        p(R, k),
        p(R, w - k),
        p(R - k, w),
        p(a + k * 0.5, w),
        p(a, w - k),
        p(a + k, h),
        p(a, k),
      ];
      lathe(t, q, n);
    },
    { gloss: 0.55, crease: 44 },
  );
  const lugs = Math.round(n * 0.9);
  m.part(
    'ink',
    (t) => {
      for (let i = 0; i < lugs; i++) {
        const g = (i / lugs) * TAU;
        const [x, z] = [cos(g), sin(g)];
        for (const y of [w * 0.32, w * 0.68]) {
          const d = (y > h ? 1 : -1) * 0.055;
          pipe(
            t,
            [
              v(cos(g + d) * (R + 0.004), y - w * 0.13, sin(g + d) * (R + 0.004)),
              v(x * (R + 0.004), y + w * 0.13, z * (R + 0.004)),
            ],
            R * 0.03,
            3,
          );
        }
      }
    },
    { gloss: 0.4 },
  );
  if (band)
    m.part(
      band,
      (t) =>
        lathe(
          t,
          [
            p(a + (R - a) * 0.36, w + 0.001),
            p(a + (R - a) * 0.36, w + 0.012),
            p(a + (R - a) * 0.68, w + 0.012),
            p(a + (R - a) * 0.68, w + 0.001),
          ].reverse(),
          n,
        ),
      { gloss: 0.6 },
    );
}

/** A tyre as big as a room for ten to sit in, with a table where the wheel was. */
export const sofa = piece({
  id: 'in_i102_3_sofa',
  name: 'Tyre for ten',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.75, 1.2, 2.4, 0.05),
    skin: skin('tomato', 'Cushions'),
    and: skin('sunflower', 'And'),
  },
  build(o, m) {
    const { r } = o;
    tyreOn(m, r, 0.72, { hole: 0.62, band: 'snow', n: 34 });
    const seat = r * 0.62;
    for (let i = 0; i < 9; i++) {
      const g = (i / 9) * TAU + 0.35;
      m.at({ at: [cos(g) * (seat - 0.02), 0, sin(g) * (seat - 0.02)], deg: 90 - (g / TAU) * 360 }, () => {
        m.part(
          i % 2 ? o.and : o.skin,
          (t) => {
            soft(t, -0.32, 0.32, 0.18, 0.44, -0.4, 0.05, 0.07);
            soft(t, -0.32, 0.32, 0.4, 0.92, 0, 0.17, 0.07);
          },
          { gloss: 0.12 },
        );
        if (i % 2 === 0) m.place([0, 0.44, -0.14], 'rest', 'sit', 0);
      });
    }
    // The table is a wheel; lunch is what it looks like.
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0, 0.09, 0.3, 16, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 0.56, 0)], 0.08, 8);
      },
      shiny,
    );
    m.part('gunmetal', (t) => drum(t, 0, 0, 0.52, 0.6, 0.5, 22, 0.02), { gloss: 0.8 });
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const g = (i / 5) * TAU;
          drum(t, cos(g) * 0.36, sin(g) * 0.36, 0.6, 0.625, 0.045, 8, 0.008);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'doughnuts',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'One of these is a tyre.',
          'Off-road ones have sprinkles.',
          'He bit the wrong one in April. He still squeaks.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
          for (let i = 0; i < 4; i++)
            m.at({ at: [cos(i * 1.57) * 0.2, 0.6, sin(i * 1.57) * 0.2], scale: 1.9 }, () =>
              good(m, 'doughnuts', i),
            );
        });
        // One has rolled off, and lies on the rim: the first that anybody who isn't sitting down can get at.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -r * 0.86], rate: 0.5 }, () =>
          m.at({ at: [0, 0.74, -r * 0.86], scale: 2.1 }, () => good(m, 'doughnuts', 2)),
        );
      },
    );
    for (const s of [0, 60, 120, 180, 240, 300])
      m.at({ deg: s }, () => m.solid(-r * 0.52, r * 0.52, r * 0.72, r * 0.98, 0.7));
    m.step(-0.42, 0.42, -r - 0.38, -r * 0.62, 0, 0.44);
    m.part(
      'sunflower',
      (t) => {
        soft(t, -0.4, 0.4, 0, 0.2, -r - 0.38, -r - 0.02, 0.03);
      },
      { gloss: 0.6 },
    );
  },
});

/** Seven, on top of one another, with nothing to do but this. */
export const stack = piece({
  id: 'in_i102_3_stack',
  name: 'Bouncing pile',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.72, 0.4, 1.1, 0.02), n: count('How many', 7, 3, 9) },
  build(o, m) {
    const w = 0.36;
    const cs = ['tomato', 'snow', 'sunflower', 'snow', 'pool', 'snow', 'leaf', 'snow', 'plum'];
    m.toy(
      {
        name: 'pile of tyres',
        kind: 'once',
        secs: 4,
        sound: 'boing',
        says: [
          'Boing. Boing. Boing. Ceiling.',
          'Seven high. It was eight. He’s on the roof.',
          'We don’t stack them. They do that.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'bob', way: [((i * 5) % 3) * 0.05 - 0.05, 0.13 * i, 0], every: 0.8 }, () =>
            m.at({ at: [((i * 7) % 5) * 0.03 - 0.06, i * w, ((i * 3) % 4) * 0.03 - 0.05], deg: i * 23 }, () =>
              tyreOn(m, o.r, w - 0.02, { band: cs[i], n: 20 }),
            ),
          );
        m.move({ k: 'bob', way: [0, 0.13 * o.n + 0.16, 0], every: 0.8 }, () =>
          m.at({ at: [0.02, o.n * w - 0.12, 0], deg: 12, scale: 1.3 }, () => mouse(m, 'mist', 'cap')),
        );
      },
    );
  },
});

/** Two black lines of tread across the clean carpet, to somebody at the end of them. */
export const carpet = piece({
  id: 'in_i102_3_carpet',
  name: 'Carpet, driven on',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How long', 4.2, 2, 7, 0.1), skin: skin('cream') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.95, 0.95, 0, 0.025, -o.l / 2, o.l / 2, 0.01), {
      gloss: 0.02,
      casts: false,
    });
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * 0.86 - 0.035, s * 0.86 + 0.035, 0.02, 0.045, -o.l / 2 + 0.08, o.l / 2 - 0.08, 0.004);
      },
      flat,
    );
    m.part(
      'soot',
      (t) => {
        const n = Math.round(o.l / 0.14);
        for (let i = 0; i < n; i++) {
          const z = -o.l / 2 + 0.1 + i * 0.14;
          if (z > o.l / 2 - 0.05) break;
          const x = sin(z * 1.35) * 0.3;
          for (const s of [-1, 1])
            patch(
              t,
              [
                p(x + s * 0.03, z),
                p(x + s * 0.21, z + 0.07),
                p(x + s * 0.21, z + 0.13),
                p(x + s * 0.03, z + 0.06),
              ],
              0.045,
            );
        }
      },
      flat,
    );
  },
});
export const dog = piece({
  id: 'in_i102_3_dog',
  name: 'Very satisfied dog',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.5, 0.8, 2.4, 0.1), skin: skin('apricot') },
  build(o, m) {
    const c = o.skin;
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'dog',
          kind: 'once',
          secs: 3,
          sound: 'woof',
          says: [
            'Woof. (He caught it.)',
            'Eleven years of chasing cars. And then: this.',
            'It’s his. It’s chewed. It has been licked. It’s his.',
          ],
        },
        () => {
          // Lying round the tyre he caught, his chin on it.
          m.at({ at: [0.04, 0, -0.2] }, () => tyreOn(m, 0.3, 0.17, { n: 18, band: 'snow' }));
          m.part(
            c,
            (t) => {
              pipe(
                t,
                bend([0.46, 0.17, -0.02], [0.3, 0.2, 0.36], [-0.3, 0.17, 0.22], 6),
                [0.13, 0.19, 0.2, 0.19, 0.18, 0.17, 0.15],
                11,
              );
              pipe(t, [v(-0.36, 0.1, 0.12), v(-0.5, 0.05, -0.12)], [0.09, 0.055], 7);
              pipe(t, [v(0.46, 0.1, -0.06), v(0.4, 0.05, -0.38)], [0.08, 0.055], 7);
            },
            { gloss: 0.1 },
          );
          m.move({ k: 'bob', way: [0, 0.035, 0], every: 1.4 }, () => {
            m.part(
              c,
              (t) => {
                ball(t, 0.2, 0.36, -0.14, 0.165, 0.92, 11, 7);
                soft(t, 0.05, 0.25, 0.22, 0.36, -0.42, -0.16, 0.06);
              },
              { gloss: 0.1 },
            );
            m.part(`${c}--`, (t) => {
              for (const s of [-1, 1]) ball(t, 0.2 + s * 0.17, 0.33, -0.1, 0.06, 1.9, 7, 5);
              ball(t, 0.15, 0.345, -0.43, 0.04, 0.85, 7, 4);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [0.17 + s * 0.075 - 0.035, 0.41, -0.285],
                      [0.17 + s * 0.075, 0.455, -0.29],
                      [0.17 + s * 0.075 + 0.035, 0.41, -0.285],
                      4,
                    ),
                    0.011,
                    4,
                  );
              },
              shiny,
            );
            m.part('rose', (t) => soft(t, 0.1, 0.19, 0.19, 0.235, -0.41, -0.3, 0.02), { gloss: 0.5 });
          });
          m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.4, 0.2, 0.24], by: 0.55, every: 0.4 }, () =>
            m.part(c, (t) =>
              pipe(
                t,
                bend([-0.38, 0.2, 0.24], [-0.6, 0.2, 0.3], [-0.64, 0.42, 0.28], 5),
                [0.05, 0.045, 0.04, 0.03, 0.02],
                6,
              ),
            ),
          );
        },
      ),
    );
  },
});

/** Round they go, on their edges, as they like to; one of them is icing sugar all over. */
export const line = piece({
  id: 'in_i102_3_belt',
  name: 'Tyres, rolling by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5.6, 2, 9, 0.1), skin: skin('one') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 15,
        d: 0.6,
        skin: o.skin,
        says: [
          'Round, round, round, round, round, jam.',
          'If it rolls, it passes.',
          'We had a square one. It’s a table now.',
        ],
      },
      (i) => {
        const r = 0.36;
        m.move(
          { k: 'spin', axis: [0, 0, 1], at: [0, r, 0], rate: -0.35 },
          () =>
            m.at({ at: [0, r, 0.1], lean: -90 }, () => {
              if (i === 2) {
                m.part('waffle', (t) => hoop(t, 0, 0.1, 0, 0.235, 0.125, 18, 8), { gloss: 0.3 });
                m.part('icing', (t) => hoop(t, 0, 0.14, 0, 0.235, 0.104, 18, 8), { gloss: 0.7 });
                m.part(
                  'snow',
                  (t) => {
                    for (let k = 0; k < 9; k++)
                      ball(
                        t,
                        cos(k * 0.7) * (0.2 + (k % 3) * 0.04),
                        0.238,
                        sin(k * 0.7) * (0.2 + (k % 3) * 0.04),
                        0.02,
                        1,
                        5,
                        3,
                      );
                  },
                  shiny,
                );
              } else tyreOn(m, r, 0.2, { band: i % 2 ? 'snow' : 'sunflower', n: 18 });
            }),
          false,
        );
      },
    );
    m.place([o.w * 0.12, 0, 0.75], 'work', 'work', 0);
    m.place([-o.w * 0.3, 0, 0.75], 'work', 'work', 0);
  },
});

/** A flat one, and the pump. A tap, and it isn't. */
export const pump = piece({
  id: 'in_i102_3_pump',
  name: 'Flat one, and a pump',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      'rubber',
      (t) => {
        patch(t, blot(0.72, 0, 0, 1, 20), 0.03);
        lathe(t, [p(0.7, 0), p(0.72, 0.03), p(0.6, 0.05), p(0.4, 0.045), p(0.32, 0.02)], 20);
      },
      { gloss: 0.4 },
    );
    m.part('snow', (t) => hoop(t, 0, 0.05, 0, 0.5, 0.018, 20, 3), flat);
    m.toy(
      {
        name: 'pump',
        kind: 'once',
        secs: 4,
        sound: 'steam',
        says: [
          'Pffft. Pffft. Pffft. Hello!',
          'It was only tired. Ha. Ha. (He says that every time.)',
          'And… down it goes again.',
        ],
      },
      () => {
        m.move({ k: 'flicker', at: [0, 0, 0], by: 0.02, rate: 1 }, () =>
          tyreOn(m, 0.74, 0.42, { band: 'snow', n: 22 }),
        );
        m.move({ k: 'bob', way: [0, -0.34, 0], every: 0.8 }, () => {
          m.part('chrome', (t) => pipe(t, [v(1.15, 0.5, 0), v(1.15, 1.16, 0)], 0.03, 6), shiny);
          m.part('tomato', (t) => pipe(t, [v(0.92, 1.16, 0), v(1.38, 1.16, 0)], 0.045, 8), shiny);
        });
      },
    );
    m.part(
      o.skin,
      (t) => {
        drum(t, 1.15, 0, 0.06, 0.78, 0.12, 13, 0.02);
        soft(t, 0.88, 1.42, 0, 0.08, -0.12, 0.12, 0.02);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => pipe(t, bend([1.05, 0.12, -0.08], [0.95, 0.5, -0.7], [0.62, 0.05, -0.36], 8), 0.03, 6),
      { gloss: 0.6 },
    );
    m.solidRound(1.15, 0, 0.26, 1.2);
    m.place([1.2, 0, -0.72], 'work', 'work', 180);
  },
});

/** One on a rope, from the ceiling, for testing. It is always being tested. */
export const swing = piece({
  id: 'in_i102_3_swing',
  name: 'Tyre on a rope',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 2.8, 1, 4, 0.1), r: size('How big', 0.62, 0.3, 1, 0.02) },
  build(o, m) {
    m.toy(
      {
        name: 'tyre swing',
        on: true,
        sound: 'whee',
        says: ['Quality control. All day. Somebody has to.', 'She’s been told it’s a job.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.24, every: 2.8 }, () => {
          const y = -o.drop + o.r;
          m.part('birch', (t) => {
            pipe(t, [v(0, 0, 0), v(0, y + o.r * 0.9, 0)], 0.035, 6);
            hoop(t, 0, y + o.r * 1.04, 0, 0.08, 0.04, 9, 5);
          });
          m.at({ at: [0, y, 0.15], lean: -90 }, () => tyreOn(m, o.r, 0.3, { band: 'sunflower', n: 22 }));
          m.at({ at: [0, y - o.r * 0.5, 0.02], scale: 1.15 }, () => mouse(m, 'tabby', 'scarf'));
        }),
    );
    m.part('iron', (t) => ball(t, 0, -0.03, 0, 0.09, 1, 8, 5), shiny);
  },
});

/** The one over the door outside, from behind: a round window in a tyre, with a lamp in its rim. */
export const porthole = piece({
  id: 'in_i102_3_wheel',
  name: 'Wheel on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.3, 0.6, 1.8, 0.05) },
  build(o, m) {
    const { r } = o;
    m.toy(
      {
        name: 'wheel on the wall',
        kind: 'once',
        secs: 3,
        sound: 'whirr',
        says: ['It’s the spare. For the building.', 'If the works gets a puncture, we’re ready.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.5 }, () => {
          m.at({ lean: -90, at: [0, 0, 0] }, () => tyreOn(m, r, 0.4, { hole: 0.66, band: 'snow', n: 34 }));
          m.at({ lean: -90, at: [0, 0, 0] }, () => {
            m.part(
              'chrome',
              (t) => {
                lathe(t, [p(r * 0.67, 0.02), p(r * 0.67, 0.34), p(r * 0.6, 0.3), p(r * 0.6, 0.02)], 30);
                drum(t, 0, 0, 0.02, 0.36, r * 0.16, 16, 0.03);
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const g = (i / 5) * TAU;
                  pipe(
                    t,
                    [
                      v(cos(g) * r * 0.14, 0.18, sin(g) * r * 0.14),
                      v(cos(g) * r * 0.62, 0.18, sin(g) * r * 0.62),
                    ],
                    r * 0.08,
                    7,
                  );
                }
              },
              shiny,
            );
            m.part('snow', (t) => patch(t, round(26, r * 0.6), 0.03), { gloss: 0.4 });
          });
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I102-3',
  name: 'Tyre works',
  w: 12.6,
  d: 7.6,
  h: 3.9,
  floor: 'concrete',
  paper: 'half',
  paint: { floor: 'sage', floor2: 'mint', wall2: 'dusk', one: 'red', two: 'sunflower' },
  says: [
    'It’s been a round day.',
    'I’m not tired. The tyre’s tyred. I’m Geoff.',
    'Kick it. Everybody kicks it. Nobody knows why.',
    'We go through a lot of these. Mostly in the summer.',
    'He sleeps on it. He won’t let us wash it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 2, h: 2.6, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0.9, w: 1.7, h: 1.2, up: 1.9, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 3, w: 1.7, h: 1.2, up: 1.9, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.7, h: 1.4, up: 1.5, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4.6, w: 1.6, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i102_3_wheel', wall: ['back', -3.1, 2.15], o: { r: 1.35 } },
    { p: 'in_i102_3_belt', at: [0.6, 0, 2.55], o: { w: 5.8 } },
    { p: 'in_i102_3_stack', at: [-5, 0, 2.4], o: { r: 0.78, n: 7 } },
    { p: 'in_i102_3_sofa', at: [2.9, 0, -0.75], deg: -32, o: { r: 1.75 } },
    { p: 'in_i102_3_carpet', at: [-1.6, 0, -1.15], deg: 188, o: { l: 4.4 } },
    { p: 'in_i102_3_dog', at: [-1.35, 0.03, 1.05], deg: 18, o: { s: 1.55 } },
    { p: 'in_i102_3_pump', at: [-4.9, 0, -1.5], deg: -24 },
    { p: 'in_i102_3_swing', at: [5.2, 0, 1.6], deg: 20, o: { drop: 2.7 } },
    { p: 'in_w1_lamp', at: [2.9, 0, -1.1], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-1.2, 0, -0.6], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.7, 0, -0.4], o: { drop: 0.8, skin: 'one' } },
  ],
};
export default room;
