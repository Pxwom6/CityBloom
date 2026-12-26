import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, disc, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** A box wider at the top than at the bottom, both ways: half widths `a` below and `b` above. */
function wedge(
  t: number[],
  y0: number,
  y1: number,
  a: number,
  b: number,
  z0: number,
  z1: number,
  lean = 0,
  x = 0,
): void {
  // (`lean`: how much further out its front is at the top.)
  const q = (s: number, up: boolean, front: boolean): V3 =>
    v(x + s * (up ? b : a), up ? y1 : y0, front ? z0 - (up ? lean : 0) : z1);
  facing(t, [q(-1, false, true), q(1, false, true), q(1, true, true), q(-1, true, true)], [0, 0, -1]);
  facing(t, [q(-1, false, false), q(1, false, false), q(1, true, false), q(-1, true, false)], [0, 0, 1]);
  for (const s of [-1, 1])
    facing(t, [q(s, false, true), q(s, false, false), q(s, true, false), q(s, true, true)], [s, 0, 0]);
  facing(t, [q(-1, true, true), q(1, true, true), q(1, true, false), q(-1, true, false)], [0, 1, 0]);
}

/** The cupboard. It has been to the gym. */
export const cupboard = piece({
  id: 'in_r222_2_cupboard',
  name: 'Broad cupboard',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {
    h: size('How tall', 2.2, 1, 3, 0.1),
    a: size('Foot', 0.75, 0.4, 2, 0.05),
    b: size('Shoulders', 1.75, 0.6, 3, 0.05),
    skin: skin('two'),
  },
  build(o, m) {
    const [h, a, b] = [o.h, o.a / 2, o.b / 2];
    m.solid(-a - 0.15, a + 0.15, -0.5, 0, h);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.1, h, a, b, -0.42, 0, 0.12);
      },
      { ...satin, crease: 0 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -b - 0.05, b + 0.05, h, h + 0.08, -0.6, 0, 0.03);
        soft(t, -a - 0.03, a + 0.03, 0, 0.11, -0.44, 0, 0.02);
      },
      satin,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1]) {
          const at = (k: number, e: number): V3 => {
            const y = 0.2 + k * (h - 0.32);
            const w = a + (b - a) * ((y - 0.1) / (h - 0.1));
            return v(s * (e ? w - 0.07 : 0.03), y, -0.432 - 0.12 * ((y - 0.1) / (h - 0.1)));
          };
          facing(t, [at(0, 0), at(0, 1), at(1, 1), at(1, 0)], [0, 0, -1]);
        }
      },
      { ...satin, casts: false, crease: 0 },
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.09, h * 0.5, -0.52, 0.035, 1, 8, 5);
      },
      shiny,
    );
    // On top, a cup it won.
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [
            p(0, h + 0.08),
            p(0.1, h + 0.08),
            p(0.08, h + 0.13),
            p(0.025, h + 0.18),
            p(0.035, h + 0.23),
            p(0.12, h + 0.32),
            p(0.13, h + 0.46),
            p(0.115, h + 0.46),
            p(0, h + 0.36),
          ],
          12,
          0,
          -0.28,
        );
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.12, h + 0.43, -0.28], [s * 0.26, h + 0.4, -0.28], [s * 0.09, h + 0.27, -0.28], 5),
            0.013,
            5,
          );
      },
      shiny,
    );
  },
});

/** An armchair with the shoulders of a wardrobe and very small feet. */
export const chair = piece({
  id: 'in_r222_2_chair',
  name: 'Broad armchair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), pillow: skin('three', 'Cushion') },
  build(o, m) {
    m.solid(-0.55, 0.55, -0.42, 0.45, 1.2);
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.2, 0.22])
            lathe(t, [p(0, 0), p(0.025, 0), p(0.055, 0.14), p(0, 0.14)], 8, s * 0.2, z);
      },
      { gloss: 0.4 },
    );
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.13, 0.46, 0.3, 0.46, -0.32, 0.36, 0.1);
        // The back: up and out, up and out.
        const q = (y: number, w: number, z: number, d: number): V3[] => [
          v(-w, y, z - d),
          v(w, y, z - d),
          v(w, y, z + d),
          v(-w, y, z + d),
        ];
        const rows = [
          q(0.42, 0.42, 0.3, 0.1),
          q(0.85, 0.62, 0.34, 0.11),
          q(1.18, 0.82, 0.38, 0.12),
          q(1.28, 0.76, 0.39, 0.09),
        ];
        for (let i = 0; i < 3; i++)
          for (let k = 0; k < 4; k++)
            facing(
              t,
              [rows[i]![k]!, rows[i]![(k + 1) % 4]!, rows[i + 1]![(k + 1) % 4]!, rows[i + 1]![k]!],
              k === 0 ? [0, 0, -1] : k === 1 ? [1, 0, 0] : k === 2 ? [0, 0, 1] : [-1, 0, 0],
            );
        facing(t, rows[3]!, [0, 1, 0]);
        for (const s of [-1, 1]) wedge(t, 0.35, 0.72, 0.07, 0.13, -0.34, 0.3, 0.1, s * 0.5);
      },
      { ...matt, crease: 0 },
    );
    m.part(o.pillow, (t) => soft(t, -0.36, 0.36, 0.44, 0.56, -0.38, 0.2, 0.05), matt);
    m.place([0, 0.55, -0.04], 'rest', 'sit');
  },
});

/**
 * Bruno. All shoulders, very small feet, and a cup of tea on his head that has never once been spilt. Tapped, he lifts
 * the two trees over it; the mouse on the bar is his trainer, and has not been told how high it goes.
 */
export const bruno = piece({
  id: 'in_r222_2_bruno',
  name: 'Bear with broad shoulders',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1, 0.6, 1.5, 0.05),
    fur: skin('chestnut', 'Fur'),
    vest: skin('tomato', 'Vest'),
  },
  build(o, m) {
    m.solidRound(0, 0, 0.72 * o.s, 2);
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.16, 1.16, 30, 0.04), satin);
    m.part('tomato', (t) => disc(t, 0, 0.165, 0, 1.02, 30), flat);
    m.at({ at: [0, 0.16, 0], scale: o.s }, () =>
      m.toy(
        {
          name: 'Bruno',
          kind: 'once',
          secs: 7,
          sound: 'creak',
          then: [
            ['cheer', 0.6],
            ['squeak', 1.1, 5],
            ['pop', 2.2],
            ['pop', 2.6, 4],
            ['pop', 3, 7],
            ['glug', 4.6],
          ],
          says: [
            'Hup! Not a drop. He does the washing up like that as well.',
            'Two apple trees and a mouse: a personal best.',
            'Pinkies out. That’s the hard part.',
            'He was a small bear. Then he took up gardening.',
          ],
        },
        () => {
          m.part(
            o.fur,
            (t) => {
              for (const q of [-1, 1]) {
                pipe(t, [v(q * 0.13, 0.08, 0), v(q * 0.12, 0.42, 0)], [0.1, 0.13], 8);
                ball(t, q * 0.13, 0.05, -0.08, 0.11, 0.55, 8, 4);
                // Shoulders, and the shoulders on them.
                ball(t, q * 0.6, 1.24, 0, 0.27, 0.95, 11, 7);
                ball(t, q * 0.21, 1.93, 0.02, 0.11, 1, 9, 5);
              }
              ball(t, 0, 1.28, 0.05, 0.5, 0.55, 12, 6);
              ball(t, 0, 1.68, -0.02, 0.32, 0.92, 14, 8);
            },
            matt,
          );
          for (const q of [0, 1])
            m.part(
              q ? 'snow' : o.vest,
              (t) => {
                for (let i = q; i < 7; i += 2) {
                  const [r0, r1] = [0.27 + i * 0.055, 0.27 + (i + 1) * 0.055];
                  drum(t, 0, 0, 0.32 + i * 0.128, 0.32 + (i + 1) * 0.128, r1, 16, 0.006, r0);
                }
              },
              matt,
            );
          m.part(
            'oat',
            (t) => {
              ball(t, 0, 1.6, -0.27, 0.15, 0.78, 10, 6);
              for (const q of [-1, 1]) ball(t, q * 0.21, 1.93, -0.045, 0.07, 1, 7, 4);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 1.67, -0.41, 0.05, 0.75, 8, 5);
              for (const q of [-1, 1]) {
                ball(t, q * 0.12, 1.76, -0.29, 0.034, 1.25, 7, 5);
                // His moustache is broad at the top too.
                pipe(
                  t,
                  bend([0, 1.6, -0.41], [q * 0.14, 1.52, -0.4], [q * 0.25, 1.66, -0.33], 4),
                  [0.045, 0.04, 0.03, 0.018, 0.006],
                  5,
                );
              }
            },
            satin,
          );
          // The tea, on his head, where it is safest.
          m.at({ at: [0, 1.965, 0], scale: 2.6 }, () => {
            m.part(
              'snow',
              (t) => {
                lathe(t, [p(0, 0), p(0.05, 0), p(0.09, 0.015), p(0, 0.01)], 14);
                lathe(
                  t,
                  [p(0, 0.015), p(0.02, 0.015), p(0.05, 0.045), p(0.055, 0.09), p(0.048, 0.09), p(0, 0.05)],
                  12,
                );
                pipe(t, bend([-0.05, 0.08, 0], [-0.1, 0.07, 0], [-0.045, 0.04, 0], 4), 0.008, 4);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => around(6, (c, n) => ball(t, c * 0.053, 0.066, n * 0.053, 0.011, 1, 5, 3)),
              flat,
            );
            m.part('coffee', (t) => disc(t, 0, 0.082, 0, 0.047, 10), shiny);
            m.move(
              { k: 'flicker', at: [0, 0.12, 0], by: 0, rate: 0.5, rise: 0.16 },
              () => m.part('snow', (t) => ball(t, 0, 0.13, 0, 0.022, 1.3, 6, 4), { gloss: 0, casts: false }),
              false,
            );
          });
          // His arms: by the bar, or up with it.
          m.vanish(
            [0, 1.2, 0],
            () =>
              m.part(
                o.fur,
                (t) => {
                  for (const q of [-1, 1]) {
                    pipe(
                      t,
                      [v(q * 0.68, 1.2, 0), v(q * 0.82, 0.92, -0.2), v(q * 0.6, 0.86, -0.56)],
                      [0.2, 0.17, 0.11],
                      9,
                    );
                    ball(t, q * 0.6, 0.86, -0.6, 0.13, 1, 9, 5);
                  }
                },
                matt,
              ),
            { after: 0.05, lasts: 6.6, flat: true },
          );
          m.appear(
            [0, 1.2, 0],
            () =>
              m.part(
                o.fur,
                (t) => {
                  for (const q of [-1, 1]) {
                    pipe(
                      t,
                      [v(q * 0.66, 1.28, 0), v(q * 0.86, 1.62, -0.14), v(q * 0.62, 2.2, -0.2)],
                      [0.2, 0.17, 0.11],
                      9,
                    );
                    ball(t, q * 0.6, 2.24, -0.2, 0.13, 1, 9, 5);
                  }
                },
                matt,
              ),
            { after: 0.05, lasts: 6.6, flat: true },
          );
          m.cue({ after: 0.05, lasts: 6.4 }, () =>
            m.move({ k: 'open', way: [0, 1.42, 0.38], time: 0.28 }, () => {
              m.part('chrome', (t) => pipe(t, [v(-1.2, 0.86, -0.6), v(1.2, 0.86, -0.6)], 0.04, 8), shiny);
              for (const q of [-1, 1])
                m.at({ at: [q * 1.2, 0.86, -0.6] }, () => {
                  weight(m, q > 0 ? 'icing' : 'snow', 1.5);
                  // (Up there it is warmer: they come out in apples.)
                  m.appear(
                    [0, 0.4, 0],
                    () =>
                      m.part(
                        'tomato',
                        (t) =>
                          around(5, (c, n, i) =>
                            ball(t, c * 0.3, 0.42 + (i % 2) * 0.12, n * 0.3, 0.085, 0.95, 8, 5),
                          ),
                        shiny,
                      ),
                    { after: q > 0 ? 2.2 : 2.6 },
                  );
                });
              m.at({ at: [0, 0.9, -0.6], scale: 1.5 }, () => trainer(m));
            }),
          );
        },
      ),
    );
    m.place([0, 0, -1.75], 'watch', 'stand', 180);
  },
});

/** The mouse on the bar: a whistle, a headband, and no fear so far. */
function trainer(m: RoomMaker): void {
  m.part(
    'mist',
    (t) => {
      lathe(t, [p(0, 0), p(0.1, 0.01), p(0.1, 0.1), p(0.05, 0.2), p(0, 0.2)], 9);
      ball(t, 0, 0.25, -0.02, 0.09, 0.95, 10, 6);
      for (const q of [-1, 1]) {
        ball(t, q * 0.085, 0.335, 0, 0.055, 1, 8, 4);
        pipe(t, [v(q * 0.07, 0.15, -0.02), v(q * 0.02, 0.1, -0.11)], 0.024, 5);
      }
      pipe(t, bend([0, 0.03, 0.08], [0.2, 0.0, 0.16], [0.24, 0.2, 0.1], 5), 0.012, 4);
    },
    matt,
  );
  m.part('tomato', (t) => drum(t, 0, -0.02, 0.27, 0.3, 0.094, 12, 0.006), matt);
  m.part(
    'ink',
    (t) => {
      for (const q of [-1, 1]) ball(t, q * 0.036, 0.255, -0.1, 0.013, 1.2, 5, 3);
      ball(t, 0, 0.228, -0.115, 0.016, 1, 5, 3);
    },
    shiny,
  );
  m.part('gold', (t) => ball(t, 0, 0.14, -0.115, 0.028, 1, 6, 4), shiny);
}

/** A weight: a flower pot either side of its own rim, with what grows in it. */
function weight(m: RoomMaker, c: string, k: number): void {
  m.at({ scale: k }, () => {
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [p(0, -0.2), p(0.13, -0.2), p(0.18, 0.02), p(0.21, 0.02), p(0.21, 0.09), p(0.17, 0.09), p(0, 0.05)],
          14,
        ),
      matt,
    );
    m.part(
      'leaf',
      (t) =>
        around(6, (x, z) =>
          leaf(t, bend([0, 0.05, 0], [x * 0.09, 0.22, z * 0.09], [x * 0.2, 0.18, z * 0.2], 4), 0.12, [
            -z,
            0,
            x,
          ]),
        ),
      matt,
    );
    m.part(
      c,
      (t) => {
        around(5, (x, z, i) => ball(t, x * 0.09, 0.24 + 0.03 * (i % 2), z * 0.09, 0.06, 0.9, 7, 4));
        ball(t, 0, 0.3, 0, 0.065, 0.9, 7, 4);
      },
      matt,
    );
  });
}

/**
 * A barbell for two. Stand at one end and that end comes up; one at each and the whole of it does, with the hen on it.
 */
export const twoHander = piece({
  id: 'in_r222_2_two',
  name: 'Barbell for two',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Length', 3, 2, 5, 0.1), a: skin('sunflower'), b: skin('coral', 'And') },
  build(o, m) {
    const W = o.w / 2;
    const [y, up] = [0.3, 0.72];
    const lift = (s: 1 | -1, inner: () => void) =>
      m.toy(
        {
          name: s > 0 ? 'left end' : 'right end',
          kind: 'once',
          secs: 5,
          sound: 'creak',
          tread: true,
          note: s > 0 ? 0 : 5,
          then: [['cluck', 0.5]],
          says: [
            'It takes two. One at each end!',
            'One end up! Now, quick, the other!',
            'And hold it… and the hen’s asleep.',
          ],
        },
        () => {
          m.part(s > 0 ? o.a : o.b, (t) => disc(t, s * (W - 0.35), 0.014, -0.72, 0.36, 20), {
            ...flat,
            glow: 0.7,
          });
          // (One end goes up about the other: with both, it is level again, and off the floor.)
          m.move({ k: 'open', axis: [0, 0, 1], at: [-s * W, y, 0], by: (s * up) / o.w, time: 0.4 }, inner);
        },
      );
    const ends = m.toys.length;
    lift(1, () =>
      lift(-1, () =>
        m.toy(
          {
            name: 'hen on a barbell',
            kind: 'once',
            secs: 1.6,
            sound: 'cluck',
            says: ['She was sitting there before it was a gym.', 'She’s the last two kilos.'],
          },
          () => {
            m.part('chrome', (t) => pipe(t, [v(-W, y, 0), v(W, y, 0)], 0.045, 8), shiny);
            for (const s of [-1, 1]) {
              m.part(
                s > 0 ? o.a : o.b,
                (t) => {
                  pipe(t, [v(s * (W - 0.02), y, 0), v(s * (W - 0.16), y, 0)], 0.29, 18);
                  pipe(t, [v(s * (W - 0.19), y, 0), v(s * (W - 0.29), y, 0)], 0.21, 16);
                },
                satin,
              );
              m.part(
                'snow',
                (t) => pipe(t, [v(s * (W + 0.05), y, 0), v(s * (W - 0.02), y, 0)], 0.09, 10),
                satin,
              );
            }
            m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.8 }, () =>
              m.at({ at: [0.08, y + 0.03, 0], deg: 20, scale: 1.25 }, () => hen(m)),
            );
          },
        ),
      ),
    );
    m.pair(ends, ends + 1, {
      then: [['cheer', 0.4]],
      says: [
        'Both ends! A hundred kilos and a hen!',
        'That’s how it’s done. She never even woke up.',
        'Level! Hold it… hold it… and there’s an egg.',
      ],
    });
    for (const s of [1, -1]) m.place([s * (W - 0.35), 0, -0.72], 'play', 'stand', 180);
  },
});
/** She was sitting there before the gym was. */
function hen(m: RoomMaker): void {
  m.part(
    'snow',
    (t) => {
      ball(t, 0, 0.16, 0, 0.18, 0.9, 11, 7);
      ball(t, 0, 0.37, -0.11, 0.095, 1.1, 9, 6);
      lathe(t, [p(0, 0.16), p(0.07, 0.2), p(0, 0.42)], 6, 0, 0.17);
    },
    matt,
  );
  m.part('tomato', (t) => {
    for (const k of [-0.03, 0.02, 0.07]) ball(t, 0, 0.49 - k * 0.2, -0.13 + k, 0.03, 1.2, 6, 4);
    ball(t, 0, 0.3, -0.195, 0.022, 1.4, 6, 4);
  });
  m.part('marigold', (t) => pipe(t, [v(0, 0.37, -0.19), v(0, 0.355, -0.27)], [0.03, 0.005], 5), satin);
  m.part(
    'ink',
    (t) => {
      for (const q of [-1, 1]) ball(t, q * 0.05, 0.4, -0.185, 0.014, 1.2, 5, 3);
    },
    shiny,
  );
}

/** Try your strength: a mallet, a tower of lamps, and a bell at the top that only the mouse has ever rung. */
export const striker = piece({
  id: 'in_r222_2_striker',
  name: 'Try-your-strength tower',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 2.55, 1.6, 3.4, 0.05), skin: skin('navy') },
  build(o, m) {
    const { h } = o;
    const n = 7;
    const at = (i: number) => 0.5 + (i * (h - 0.95)) / (n - 1);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.42, 0.42, 0, 0.16, -0.62, 0.2, 0.04);
        soft(t, -0.17, 0.17, 0.16, h - 0.28, 0, 0.12, 0.04);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -0.06, 0.06, 0.2, h - 0.34, -0.012, 0.01, 0.005);
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) ball(t, s * 0.115, at(i), 0, 0.034, 1, 7, 4);
      },
      satin,
    );
    m.toy(
      {
        name: 'try your strength',
        kind: 'once',
        secs: 7,
        sound: 'swish',
        then: [
          ['thump', 0.42],
          ...Array.from({ length: n }, (_, i): ['tick', number, number] => ['tick', 0.52 + i * 0.13, i * 2]),
          ['bell', 1.5, 5],
          ['cheer', 1.75],
          ['cluck', 3.6],
        ],
        says: [
          'DING. You’re stronger than the wardrobe.',
          'It’s not muscles. It’s how you hold the biscuit.',
          'First prize: one chicken.',
          'The mouse did it with one paw. He was on the telephone.',
        ],
      },
      () => {
        // The mallet, on its own two feet.
        m.vanish([0.62, 0.1, -0.35], () => mallet(m, [-0.56, 0.02, -0.2], 0), {
          after: 0,
          flat: true,
          lasts: 1.1,
        });
        m.appear(
          [0, 0, 0],
          () => {
            m.cue({ after: 0.12, lasts: 0.95 }, () =>
              m.move({ k: 'show', at: [0, 0, 0], flat: true }, () =>
                m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.12, -1.25], by: 1.38 }, () =>
                  m.at({ at: [0, 0.12, -1.25] }, () => mallet(m, [0, 0, 0], 0)),
                ),
              ),
            );
          },
          { flat: true },
        );
        m.cue({ after: 0.42, lasts: 0.25 }, () =>
          m.move({ k: 'open', way: [0, -0.05, 0] }, () =>
            m.part('tomato', (t) => drum(t, 0, -0.38, 0.16, 0.25, 0.17, 16, 0.03), shiny),
          ),
        );
        // The puck, and a lamp for every stone.
        m.cue({ after: 0.42, lasts: 3.4 }, () =>
          m.move({ k: 'open', way: [0, h - 0.72, 0] }, () =>
            m.part('chrome', (t) => soft(t, -0.1, 0.1, 0.24, 0.33, -0.05, -0.015, 0.012), shiny),
          ),
        );
        for (let i = 0; i < n; i++)
          m.cue({ after: 0.52 + i * 0.13 }, () =>
            m.move({ k: 'show', at: [0, at(i), 0], flat: true }, () =>
              m.part(
                ['leaf', 'leaf', 'sunflower', 'sunflower', 'marigold', 'tomato', 'tomato'][i]!,
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.115, at(i), -0.004, 0.044, 1, 8, 5);
                },
                lit,
              ),
            ),
          );
        m.cue({ after: 1.45 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h, 0], by: 0.22, every: 0.16 }, () =>
            m.part(
              'gold',
              (t) =>
                lathe(
                  t,
                  [p(0.2, h - 0.26), p(0.17, h - 0.2), p(0.13, h - 0.06), p(0.05, h), p(0, h)],
                  16,
                  0,
                  0.02,
                ),
              shiny,
            ),
          );
          m.lamp([0, h - 0.3, -0.7], 'bulb', 2.2, 4);
        });
        for (let k = 0; k < 16; k++)
          m.passes(
            [cos(k * 0.72) * (0.5 + 0.12 * (k % 4)), -0.9, sin(k * 0.72) * 0.6 - 0.4],
            () =>
              m.part(
                ['tomato', 'sunflower', 'lagoon', 'snow'][k % 4]!,
                (t) => soft(t, -0.03, 0.03, h - 0.05, h + 0.01, -0.03, -0.015, 0.002),
                {
                  casts: false,
                },
              ),
            { after: 1.5 + 0.04 * (k % 5), lasts: 1.4, up: 0.35 },
          );
        // First prize. She'd rather have been second.
        m.appear(
          [0.7, 0, -0.3],
          () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5 }, () =>
              m.at({ at: [0.7, 0, -0.3], deg: 18, scale: 1.25 }, () => {
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.2, 0, 0.17, 0.95, 11, 7);
                    ball(t, 0, 0.4, -0.08, 0.09, 1.1, 9, 6);
                    lathe(t, [p(0, 0.2), p(0.06, 0.24), p(0, 0.42)], 6, 0, 0.15);
                  },
                  { gloss: 0.1 },
                );
                m.part('tomato', (t) => {
                  for (const k of [-0.03, 0.02, 0.07]) ball(t, 0, 0.51 - k * 0.2, -0.1 + k, 0.026, 1.2, 6, 4);
                  ball(t, 0, 0.34, -0.165, 0.02, 1.4, 6, 4);
                });
                m.part('marigold', (t) => {
                  lathe(t, [p(0, 0), p(0.02, 0), p(0.014, 0.08), p(0, 0.08)], 5, 0.06, 0);
                  lathe(t, [p(0, 0), p(0.02, 0), p(0.014, 0.08), p(0, 0.08)], 5, -0.06, 0);
                  ball(t, 0, 0.4, -0.17, 0.026, 0.6, 6, 3);
                });
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.045, 0.43, -0.145, 0.013, 1.2, 5, 3);
                  },
                  shiny,
                );
                // Her rosette.
                m.part('sunflower', (t) =>
                  around(8, (c, s) => ball(t, c * 0.05 + 0.02, 0.24 + s * 0.05, -0.165, 0.022, 1, 5, 3)),
                );
                m.part('lagoon', (t) => ball(t, 0.02, 0.24, -0.18, 0.035, 0.9, 8, 4), shiny);
              }),
            ),
          { after: 2.3 },
        );
      },
    );
    m.solid(-0.42, 0.42, -0.62, 0.2, h);
  },
});
/** Its foot at `at`, standing on its head's end, `deg` round. */
function mallet(m: RoomMaker, at: V3, deg: number): void {
  m.at({ at, deg }, () => {
    m.part('oak', (t) => pipe(t, [v(0, 0, 0), v(0, 0.95, 0)], 0.03, 7), satin);
    m.part('tomato', (t) => pipe(t, [v(0, 0.86, -0.2), v(0, 0.86, 0.2)], 0.13, 12), shiny);
    m.part(
      'gold',
      (t) => {
        for (const z of [-0.17, 0.17]) pipe(t, [v(0, 0.86, z - 0.02), v(0, 0.86, z + 0.02)], 0.136, 12);
      },
      shiny,
    );
  });
}

/** A tiny cup of tea on a very large table, brought by a crane, with ceremony. */
export const tea = piece({
  id: 'in_r222_2_tea',
  name: 'Tiny cup of tea',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two') },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.42, 0.42, 0.56);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0, 0.44, 0.22, 0.55, -0.16, 0.16, 0.18);
        wedge(t, 0.42, 0.56, 0.62, 0.72, -0.4, 0.42, 0.05);
      },
      { ...satin, crease: 0 },
    );
    m.toy(
      {
        name: 'cup of tea',
        kind: 'once',
        secs: 2.8,
        sound: 'chime',
        says: [
          'Pinkie out. That’s the hard part.',
          'Eighty kilos: easy. The cup: careful, careful…',
          'One lump. A small one.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 2.8 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0.56), p(0.05, 0.56), p(0.09, 0.575), p(0, 0.57)], 12);
              lathe(
                t,
                [p(0, 0.575), p(0.02, 0.575), p(0.045, 0.6), p(0.05, 0.64), p(0.044, 0.64), p(0, 0.6)],
                12,
              );
              pipe(t, bend([-0.045, 0.63, 0], [-0.085, 0.62, 0], [-0.04, 0.6, 0], 4), 0.006, 4);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => around(5, (c, s) => ball(t, c * 0.047, 0.615, s * 0.047, 0.008, 1, 5, 3)),
            flat,
          );
          m.part('coffee', (t) => disc(t, 0, 0.632, 0, 0.042, 9), shiny);
          m.move({ k: 'flicker', at: [0, 0.68, 0], by: 0, rate: 0.6, rise: 0.25 }, () =>
            m.part('snow', (t) => ball(t, 0, 0.69, 0, 0.022, 1.3, 6, 4), { gloss: 0, casts: false }),
          );
        }),
    );
    // A cushion under it, for safety.
    m.part(
      'snow',
      (t) => {
        soft(t, 0.24, 0.5, 0.56, 0.575, -0.2, 0.1, 0.005);
      },
      matt,
    );
  },
});

/** A bed broader at the head than at the foot. */
export const bed = piece({
  id: 'in_r222_2_bed',
  name: 'Broad bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('oak'), quilt: skin('two', 'Quilt') },
  build(o, m) {
    m.solid(-0.9, 0.9, -2.05, 0, 0.7);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.05, 1.5, 0.75, 1.3, -0.12, 0, 0.04);
        wedge(t, 0.05, 0.62, 0.7, 0.88, -2.06, -1.94, 0.03);
        wedge(t, 0.08, 0.34, 0.7, 0.8, -1.98, -0.1, 0);
      },
      { gloss: 0.4, crease: 0 },
    );
    m.part(
      'three',
      (t) => {
        for (const s of [-1, 0, 1]) ball(t, s * 0.62, 1.12, -0.15, 0.075, 0.9, 9, 5);
      },
      satin,
    );
    m.at({ at: [0, 0, -0.14] }, () =>
      bedding(m, 1.55, 1.82, 0.32, o.quilt, { kind: 'stripes', c2: 'cream' }),
    );
  },
});

/** Lamps, each a good deal wider at the top. */
export const lamp = piece({
  id: 'in_r222_2_lamp',
  name: 'Broad lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.7, 0.6, 2.4, 0.1), skin: skin('three', 'Shade') },
  build(o, m) {
    const h = o.h;
    m.part(
      'navy',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.12, 0),
            p(0.13, 0.03),
            p(0.025, 0.07),
            p(0.02, h * 0.5),
            p(0.05, h - 0.5),
            p(0, h - 0.48),
          ],
          12,
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'broad lamp',
        sound: 'click',
        dusk: true,
        says: ['It’s been working on its shoulders.', 'Click. Phew. Click. Phew.'],
      },
      () => {
        m.part(o.skin, (t) => lathe(t, [p(0.07, h - 0.52), p(0.42, h), p(0.4, h), p(0.05, h - 0.5)], 18), {
          glow: 0.55,
          casts: false,
        });
        m.part(
          'bulb',
          (t) => {
            disc(t, 0, h - 0.03, 0, 0.39, 18);
            ball(t, 0, h, 0, 0.13, 0.9, 10, 6);
          },
          lit,
        );
        m.lamp([0, h + 0.15, -0.35], 'bulb', 1.3, 5);
      },
    );
  },
});

/** The struts that hold the shoulders up, coming in through the wall as they do. */
export const struts = piece({
  id: 'in_r222_2_struts',
  name: 'Slanting struts',
  shelf: 'show',
  zero: 'wall',
  params: {
    w: size('How far out', 0.75, 0.3, 1.5, 0.05),
    h: size('How tall', 3.1, 1, 4, 0.1),
    skin: skin('navy'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(0, 0.02, -0.05), v(0, o.h, -o.w)], 0.085, 8);
        pipe(t, [v(0, o.h - 0.06, 0), v(0, o.h - 0.06, -o.w - 0.05)], 0.07, 7);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const k of [0.06, 0.94]) ball(t, 0, o.h * k, -0.05 - (o.w - 0.05) * k, 0.11, 1, 9, 6);
      },
      shiny,
    );
  },
});

/** Broad shoulders: narrow at the bottom, wide at the top, and very gentle with the china. */
const room: RoomRecipe = {
  v: 1,
  id: 'R222-2',
  name: 'Broad shoulders',
  w: 9.2,
  d: 6.4,
  h: 3.3,
  floor: 'carpet',
  paper: 'stripes',
  dim: 0.2,
  paint: {
    wall: 'sunflower',
    wall2: 'honey',
    floor: 'navy',
    floor2: 'denim',
    trim: 'snow',
    wood: 'oak',
    one: 'tomato',
    two: 'lagoon',
    three: 'butter',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.3, h: 2.4, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.35, w: 2.3, h: 1.7, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.4, h: 1.2, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r222_2_struts', wall: ['back', -2.0, 0], o: { skin: 'tomato' } },
    { p: 'in_r222_2_struts', wall: ['back', 1.3, 0], o: { skin: 'tomato' } },
    { p: 'in_r222_2_cupboard', wall: ['back', -3.35], o: { h: 2.2, a: 0.8, b: 1.85 } },
    { p: 'in_r222_2_bruno', at: [0.35, 0, 1.75], deg: 4 },
    { p: 'in_r222_2_bed', wall: ['back', 2.9], o: { quilt: 'coral' } },
    { p: 'in_r222_2_two', at: [-0.7, 0, -0.35], deg: -4, o: { w: 2.8 } },
    { p: 'in_r222_2_chair', at: [2.55, 0, 1.4], deg: 12, o: { skin: 'tomato' } },
    { p: 'in_r222_2_tea', at: [2.5, 0, 0.35], deg: 8 },
    { p: 'in_r222_2_lamp', at: [1.75, 0, 2.6], o: { h: 1.75 } },
    { p: 'in_r222_2_lamp', at: [-4.05, 0, 0.7], o: { h: 1.2 } },
    { p: 'in_counter', wall: ['left', -0.95], o: { w: 1.7, skin: 'two', has: 'both' } },
    { p: 'in_r222_2_striker', at: [-3.1, 0, -1.85], deg: 26, o: { skin: 'tomato' } },
    { nook: 'table', at: [2.35, 0, -1.75] },
    { nook: 'bed', wall: ['right', 0.65] },
    { nook: 'fond', at: [-1.2, 0, -2.05], deg: 12 },
    { nook: 'pet', at: [1.45, 0, -0.75], deg: 15 },
    { p: 'in_doormat', at: [0.6, 0, -2.75], o: { skin: 'sunflower' } },
  ],
};
export default room;
