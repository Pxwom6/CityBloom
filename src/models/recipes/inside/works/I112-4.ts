import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { beltOf, eyes, flat, mouse, mouth, sandwich, shiny, someone, TAU, wander } from './_works-one';

/** The chair works: a chair for everybody, from an ant to a giant, and nowhere at all to sit down. */

/** A kitchen chair `s` to its seat: legs, seat, a back of `bars`. */
function chairOn(m: RoomMaker, c: string, s = 0.45, seat = c, bars = 3): void {
  const w = s * 0.52;
  m.part(
    c,
    (t) => {
      for (const x of [-1, 1]) {
        pipe(t, [v(x * w * 1.02, 0, -w * 1.02), v(x * w * 0.86, s, -w * 0.86)], s * 0.075, 7);
        pipe(
          t,
          [v(x * w * 1.04, 0, w * 1.06), v(x * w * 0.88, s, w * 0.86), v(x * w * 0.92, s * 2.05, w * 1.12)],
          s * 0.075,
          7,
        );
      }
      pipe(t, [v(-w * 0.95, s * 0.45, -w * 0.95), v(w * 0.95, s * 0.45, -w * 0.95)], s * 0.045, 5);
      soft(t, -w * 1.02, w * 1.02, s * 1.86, s * 2.14, w * 1.0, w * 1.2, s * 0.04);
      for (let i = 0; i < bars; i++) {
        const x = bars > 1 ? -w * 0.55 + (i * w * 1.1) / (bars - 1) : 0;
        pipe(t, [v(x, s * 1.02, w * 0.88), v(x, s * 1.9, w * 1.1)], s * 0.045, 6);
      }
    },
    { gloss: 0.6 },
  );
  m.part(seat, (t) => soft(t, -w * 1.1, w * 1.1, s * 0.96, s * 1.1, -w * 1.1, w * 1.06, s * 0.05), {
    gloss: 0.6,
  });
}

/** The giant's. He has not collected it. Somebody small is keeping it warm. */
export const giant = piece({
  id: 'in_i112_4_giant',
  name: 'Chair for a giant',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Its seat', 1.9, 1, 2.4, 0.05), skin: skin('tomato') },
  build(o, m) {
    const { s } = o;
    const w = s * 0.52;
    chairOn(m, o.skin, s, o.skin, 4);
    m.part(
      'sunflower',
      (t) => {
        soft(t, -w * 0.9, w * 0.9, s * 1.08, s * 1.2, -w * 0.9, w * 0.8, 0.09);
        for (const x of [-1, 1])
          for (const z of [-0.95, 0.85]) ball(t, x * w * 0.92, s * 1.13, z * w, 0.075, 1, 8, 5);
      },
      { gloss: 0.1 },
    );
    m.toy(
      {
        name: 'somebody small',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          '“It’s taken.”',
          'He went up for a minute, in March.',
          '“Could you pass the paper? And a ladder?”',
          'It’s for a giant. He’s sent his cushion on ahead.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.6 }, () =>
          m.at({ at: [0, s * 1.2, -w * 0.1], scale: 1.35, deg: -8 }, () => {
            mouse(m, 'mist', 'tie');
            m.at({ at: [0, 0.16, -0.24], lean: 16 }, () => {
              m.part(
                'paper',
                (t) => {
                  for (const q of [-1, 1])
                    facing(
                      t,
                      [v(0, 0, 0), v(q * 0.21, 0, 0.05), v(q * 0.21, 0.3, 0.05), v(0, 0.3, 0)],
                      [0, 0, -1],
                    );
                  for (const q of [-1, 1])
                    facing(
                      t,
                      [v(0, 0, 0.004), v(q * 0.21, 0, 0.054), v(q * 0.21, 0.3, 0.054), v(0, 0.3, 0.004)],
                      [0, 0, 1],
                    );
                },
                flat,
              );
              m.part(
                'ink',
                (t) => {
                  for (const q of [-1, 1])
                    for (let i = 0; i < 4; i++)
                      pipe(
                        t,
                        [v(q * 0.04, 0.06 + i * 0.05, 0.004), v(q * 0.18, 0.06 + i * 0.05, 0.038)],
                        0.006,
                        3,
                      );
                },
                flat,
              );
            });
          }),
        ),
    );
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.solidRound(x * w * 0.98, z * w, 0.18, s);
    m.solid(-w * 0.6, w * 0.6, -w * 0.5, w * 0.6, s * 2, s);
    m.lamp([0, s * 0.8, 0], 'bulb', 0.8, 2.6);
    // The canteen: under it, standing. There is a shelf for elbows.
    m.part(
      'oak',
      (t) => {
        soft(t, -0.62, 0.62, 0.98, 1.05, -0.22, 0.22, 0.02);
        pipe(t, [v(0, 0, 0), v(0, 1, 0)], 0.06, 7);
        drum(t, 0, 0, 0, 0.05, 0.3, 14, 0.02);
      },
      { gloss: 0.4 },
    );
    m.at({ at: [-0.34, 1.05, 0], deg: 20 }, () => sandwich(m, 1.3));
    m.at({ at: [0.35, 1.05, -0.05], scale: 1.6 }, () => cup(m, 0, 0, 0, 'pool'));
    m.solidRound(0, 0, 0.32, 1);
    m.place([0.15, 0, -0.75], 'eat', 'stand', 180);
  },
});

/** Made to measure, for an octopus. It has rather taken after him. */
export const octopus = piece({
  id: 'in_i112_4_octopus',
  name: 'Chair for an octopus',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.25, 0.8, 1.8, 0.05), skin: skin('plum') },
  build(o, m) {
    const c = o.skin;
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'octopus chair',
          kind: 'once',
          secs: 2.4,
          sound: 'boing',
          says: [
            'Eight legs. Eight slippers. It took a year.',
            'It hugs you back.',
            'He wanted eight arm rests as well. We had to say no. Then yes.',
          ],
        },
        () => {
          m.part(
            c,
            (t) => {
              lathe(t, [p(0, 0.3), p(0.36, 0.32), p(0.46, 0.42), p(0.42, 0.54), p(0, 0.56)], 18);
            },
            { gloss: 0.5 },
          );
          m.part('flamingo', (t) => ball(t, 0, 0.55, -0.02, 0.36, 0.22, 16, 6), { gloss: 0.1 });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0.3], by: 0.1, every: 0.5 }, () => {
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [p(0.28, 0.45), p(0.34, 0.8), p(0.42, 1.1), p(0.4, 1.38), p(0.24, 1.58), p(0, 1.63)],
                  18,
                  0,
                  0.36,
                );
              },
              { gloss: 0.5 },
            );
            eyes(m, 0, 1.18, -0.02, 0.1, 0.27, [0.2, -0.1]);
            m.part('ink', (t) => mouth(t, 0, 0.96, -0.02, 0.18, 1, 0.016), flat);
            m.part(
              'rose',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.25, 1.02, -0.0, 0.05, 0.7, 7, 4);
              },
              flat,
            );
          });
          for (let i = 0; i < 8; i++) {
            const g = (i / 8) * TAU + 0.39;
            const [x, z] = [cos(g), sin(g)];
            const k = i % 2 ? 1 : 0.82;
            m.move(
              {
                k: 'swing',
                axis: [z, 0, -x],
                at: [x * 0.4, 0.4, z * 0.4],
                by: 0.13,
                every: 0.4 + (i % 3) * 0.1,
              },
              () => {
                m.part(
                  c,
                  (t) =>
                    pipe(
                      t,
                      wander(
                        [
                          v(x * 0.36, 0.4, z * 0.36),
                          v(x * 0.6, 0.34, z * 0.6),
                          v(x * 0.72 * k, 0.1, z * 0.72 * k),
                          v(x * 0.95 * k, 0.06, z * 0.95 * k),
                        ],
                        3,
                      ),
                      [0.12, 0.115, 0.11, 0.1, 0.095, 0.09, 0.085, 0.08, 0.075, 0.07],
                      8,
                    ),
                  { gloss: 0.5 },
                );
                m.part(
                  ['tomato', 'sunflower', 'pool', 'leaf'][i % 4]!,
                  (t) => ball(t, x * 0.98 * k, 0.07, z * 0.98 * k, 0.12, 0.62, 9, 5),
                  { gloss: 0.2 },
                );
              },
            );
          }
        },
      ),
    );
  },
});

/** Musical chairs: five chairs, six bears' worth of mice, and it is always the same one. */
export const musical = piece({
  id: 'in_i112_4_musical',
  name: 'Musical chairs',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Chairs', 5, 3, 7), r: size('How big', 0.95, 0.6, 1.4, 0.05) },
  build(o, m) {
    const cs = ['pool', 'sunflower', 'tomato', 'leaf', 'plum', 'flamingo', 'marigold'];
    m.part(
      'periwinkle',
      (t) => {
        drum(t, 0, 0, 0, 0.03, o.r + 0.62, 32, 0.01);
      },
      { gloss: 0.05, casts: false },
    );
    m.part('snow', (t) => hoop(t, 0, 0.035, 0, o.r + 0.5, 0.022, 32, 4), flat);
    for (let i = 0; i < o.n; i++)
      m.at({ deg: (i / o.n) * 360, at: [0, 0.03, 0] }, () =>
        m.at({ at: [0, 0, -o.r * 0.62] }, () => chairOn(m, cs[i]!, o.r * 0.38, cs[i]!, 2)),
      );
    // The music, on a stool in the middle.
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0.03, 0.72, 0.2, 14, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        pipe(
          t,
          wander([v(0, 0.75, 0), v(0.05, 1.0, 0.08), v(0, 1.18, 0.02), v(-0.02, 1.24, -0.08)], 4),
          [0.03, 0.03, 0.03, 0.035, 0.04, 0.045, 0.05, 0.055, 0.06, 0.065, 0.07, 0.075, 0.08],
          9,
        );
      },
      shiny,
    );
    m.at({ at: [-0.02, 1.25, -0.08], lean: -62 }, () =>
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.07, 0), p(0.12, 0.12), p(0.3, 0.3), p(0.36, 0.33)], 16);
          lathe(t, [p(0.34, 0.33), p(0.28, 0.29), p(0.1, 0.11), p(0, 0.05)], 16);
        },
        shiny,
      ),
    );
    m.toy(
      {
        name: 'musical chairs',
        kind: 'once',
        secs: 7,
        sound: 'musicbox',
        says: [
          'Round and round and round and — SIT!',
          'It’s Derek. It’s Derek every time.',
          'Five chairs. Six mice. That’s the whole problem.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () => {
          for (let i = 0; i <= o.n; i++)
            m.at({ deg: (i / (o.n + 1)) * 360 }, () =>
              m.at({ at: [0, 0.03, -o.r - 0.3], deg: -84 }, () =>
                m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.22, phase: (i % 2) / 2 }, () =>
                  mouse(
                    m,
                    i % 2 ? 'tabby' : 'mist',
                    (['scarf', 'tie', 'hat', 'cap', 'none', 'scarf'] as const)[i % 6]!,
                  ),
                ),
              ),
            );
        });
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.6 }, () =>
          m.part(
            'ink',
            (t) => {
              drum(t, 0, 0, 0.72, 0.75, 0.19, 18, 0.004);
            },
            shiny,
          ),
        );
      },
    );
    m.place([0.3, 0, -o.r - 1.25], 'watch', 'stand', 180);
  },
});

/** The whole family, down to one for an ant: it has its own magnifying glass. */
export const family = piece({
  id: 'in_i112_4_family',
  name: 'Chair for an ant',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.42, 0),
            p(0.42, 0.1),
            p(0.3, 0.16),
            p(0.28, 0.86),
            p(0.4, 0.94),
            p(0.4, 1.02),
            p(0, 1.02),
          ],
          18,
        ),
      { gloss: 0.6 },
    );
    m.part('tomato', (t) => ball(t, 0, 1.03, 0, 0.26, 0.28, 14, 5), { gloss: 0.1 });
    m.toy(
      {
        name: 'chair for an ant',
        kind: 'once',
        secs: 2.4,
        sound: 'chime',
        note: 5,
        says: [
          'For an ant. She’s very particular.',
          'Hand made. By a very small hand.',
          'Please don’t breathe near it. We lost the last one.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.3 }, () =>
          m.at({ at: [0, 1.09, 0] }, () => chairOn(m, 'sunflower', 0.075, 'sunflower', 2)),
        );
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.8 }, () => {
          m.at({ at: [0, 1.28, -0.34], lean: -28 }, () => {
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 21 }, (_, i) =>
                    v(cos((i / 20) * TAU) * 0.27, sin((i / 20) * TAU) * 0.27, 0),
                  ),
                  0.03,
                  7,
                );
              },
              shiny,
            );
            m.part(
              'ice',
              (t) =>
                facing(
                  t,
                  round(18, 0.26).map(([x, y]) => v(x, y, 0)),
                  [0, 0, -1],
                ),
              { gloss: 1, clear: true, casts: false },
            );
            m.part(
              'sunflower',
              (t) => {
                for (const x of [-1, 1]) {
                  soft(t, x * 0.075 - 0.012, x * 0.075 + 0.012, -0.17, x > 0 ? 0.17 : 0.17, -0.012, 0, 0.003);
                }
                soft(t, -0.09, 0.09, -0.03, 0.0, -0.014, 0, 0.004);
                soft(t, -0.085, 0.085, 0.12, 0.165, -0.014, 0, 0.004);
              },
              flat,
            );
            m.part('oak', (t) => pipe(t, [v(-0.19, -0.2, 0), v(-0.4, -0.42, 0.02)], 0.035, 7), {
              gloss: 0.5,
            });
          });
        });
      },
    );
    m.lamp([0, 2.0, -0.4], 'bulb', 0.8, 2);
    m.place([-0.1, 0, -1.05], 'watch', 'stand', 180);
  },
});

/** He has made chairs since he was sixteen. He would love one. */
export const floor = piece({
  id: 'in_i112_4_floor',
  name: 'Somebody with nowhere to sit',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'somebody on the floor',
        kind: 'once',
        secs: 2.4,
        sound: 'creak',
        says: [
          '“Forty chairs a day. Not one of them mine.”',
          '“They’re all wet paint, sold, or an octopus’s.”',
          '“I’ve asked for a stool. There’s a waiting list. I’m making it.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.6 }, () => {
          m.at({ at: [0, -0.36, 0.05] }, () =>
            someone(
              m,
              {
                face: { skin: 1, hair: 6, cut: 6, hat: 0, shirt: 4, glasses: true },
                age: 62,
                wear: 'overalls',
              },
              { armL: [-62, -16], armR: [-22, 24], head: [-10, 8] },
              ['legL', 'legR'],
            ),
          );
          m.part(
            '#4c79b3',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.1, 0.12, 0.02), v(s * 0.2, 0.1, -0.36), v(s * 0.24, 0.07, -0.62)],
                  [0.12, 0.09, 0.075],
                  8,
                );
            },
            { gloss: 0.1 },
          );
          m.part(
            'walnut',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * 0.25 - 0.075, s * 0.25 + 0.075, 0, 0.22, -0.74, -0.62, 0.03);
            },
            { gloss: 0.4 },
          );
          m.at({ at: [0.06, 0.5, -0.36], deg: -20 }, () => sandwich(m, 0.75));
        }),
    );
    m.at({ at: [-0.5, 0, -0.3], scale: 1.6 }, () => cup(m, 0, 0, 0, 'leaf'));
  },
});

/** Chairs go by. Every one of them is roped off, or a cactus. */
export const line = piece({
  id: 'in_i112_4_belt',
  name: 'Chairs, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5.4, 2, 9, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 17,
        h: 0.55,
        d: 0.74,
        skin: o.skin,
        says: [
          'Chair. Chair. Stool. Chair. Cactus.',
          'The three-legged one’s doing ever so well.',
          'If it wobbles, it’s a rocking chair.',
        ],
      },
      (i) => {
        const cs = ['sunflower', 'pool', 'leaf', 'flamingo', 'tomato', 'marigold'];
        if (i === 1) {
          m.part(
            cs[1]!,
            (t) => {
              drum(t, 0, 0, 0.42, 0.5, 0.2, 16, 0.02);
              for (let k = 0; k < 3; k++) {
                const g = k * 2.094;
                pipe(t, [v(cos(g) * 0.1, 0.44, sin(g) * 0.1), v(cos(g) * 0.22, 0, sin(g) * 0.22)], 0.028, 6);
              }
            },
            { gloss: 0.6 },
          );
          return;
        }
        if (i === 4) {
          m.part(
            'leaf',
            (t) => {
              ball(t, 0, 0.42, 0, 0.21, 0.6, 14, 6);
              ball(t, 0, 0.72, 0.17, 0.2, 1.35, 12, 8);
            },
            { gloss: 0.3 },
          );
          m.part(
            'snow',
            (t) => {
              for (let k = 0; k < 18; k++) {
                const g = k * 2.4;
                const [x, y] = [cos(g) * 0.17, 0.72 + ((k % 9) - 4) * 0.05];
                pipe(t, [v(x, y, 0.02), v(x * 1.2, y, -0.09)], [0.012, 0.002], 3);
              }
            },
            flat,
          );
          m.part('flamingo', (t) => ball(t, 0.05, 1.0, 0.15, 0.07, 0.8, 8, 5));
          m.part('oak', (t) => {
            for (const x of [-0.14, 0.14])
              for (const z of [-0.12, 0.14]) pipe(t, [v(x * 0.8, 0.36, z * 0.8), v(x, 0, z)], 0.024, 5);
          });
          return;
        }
        if (i === 3) {
          m.part(
            cs[3]!,
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.17, 0.12, -0.32], [s * 0.17, -0.06, 0], [s * 0.17, 0.12, 0.34], 6),
                  0.026,
                  5,
                );
            },
            { gloss: 0.6 },
          );
          m.at({ at: [0, 0.04, 0] }, () => chairOn(m, cs[3]!, 0.32));
          return;
        }
        chairOn(m, cs[i]!, 0.36, cs[i]!, 2 + (i % 3));
      },
    );
    m.place([o.w * 0.28, 0, 0.85], 'work', 'work', 0);
    m.place([-o.w * 0.12, 0, 0.85], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I112-4',
  name: 'Chair works',
  w: 13,
  d: 7.8,
  h: 4.2,
  floor: 'parquet',
  paper: 'half',
  paint: { floor: 'biscuit', floor2: 'almond', wall2: 'butter' },
  says: [
    'Pull up a — oh.',
    'I’d sit down, but it’s wet.',
    'My feet have got feet ache.',
    'It’s fine. I like standing. I’ve had to learn to.',
    'Who left that cactus there? Oh. It’s an order.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.9, h: 2.7, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0.9, w: 1.8, h: 1.7, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 3.8, w: 1.8, h: 1.7, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.7, h: 1.7, up: 1.4, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4.6, w: 1.6, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i112_4_giant', at: [4.1, 0, 2.0], deg: -8, o: { s: 1.9 } },
    { p: 'in_i112_4_belt', at: [-1.7, 0, 2.6], o: { w: 5.6 } },
    { p: 'in_i112_4_musical', at: [0.5, 0, -0.6], o: { n: 5, r: 1.15 } },
    { p: 'in_i112_4_octopus', at: [-3.6, 0, 0.1], deg: 12 },
    { p: 'in_i112_4_family', at: [-5.4, 0, 2.5], deg: 6 },
    { p: 'in_i112_4_floor', at: [3.6, 0, -2.0], deg: 6 },
    { p: 'in_w1_lamp', at: [3.4, 0, -1.4], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [0.2, 0, 0.8], o: { drop: 0.7, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-3.9, 0, -1.5], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_doormat', at: [-1.4, 0, -3.5], o: { w: 1.5 } },
  ],
};
export default room;
