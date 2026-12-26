import { good } from '../../../kit/shelves/insideGoods';
import { catSitting } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';
import { around, bedding, cloth, lit, matt, satin, shiny } from './_tower';

/** The shelf: from low on the left, round the back, to high on the right. Angles in radians, 0 to the left. */
const [FROM, TO] = [-0.2, 2.72];
const [LOW, HIGH] = [0.78, 2.82];
const R = 3.24;
const MID = (FROM + TO) / 2;
/** How far the train goes either way from the middle, leaving room for itself at both ends. */
const HALF = (TO - FROM) / 2 - 0.42;
const heightAt = (a: number): number => LOW + ((a - FROM) / (TO - FROM)) * (HIGH - LOW);
const at = (a: number, r: number, y = 0): V3 => [cos(a) * r, heightAt(a) + y, sin(a) * r];

/**
 * Something that goes down the shelf to its end and up again, and doesn't say how it does the second part: made at the
 * middle of its way, its front towards −z. (Round and up at once: a swing about the room, with a bob in it.)
 */
function goes(m: RoomMaker, every: number, phase: number, r: number, a0: number, make: () => void): void {
  const rise = (heightAt(MID + HALF) - heightAt(MID - HALF)) as number;
  m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: -HALF, every, phase }, () =>
    m.move({ k: 'bob', way: [0, rise, 0], every, phase: phase - 0.25 + 0.5 }, () => {
      const a = MID + a0;
      m.at(
        { at: [cos(a) * r, heightAt(MID - HALF) + a0 * ((HIGH - LOW) / (TO - FROM)), sin(a) * r], deg: 0 },
        () => m.at({ deg: (-a * 180) / Math.PI }, make),
      );
    }),
  );
}

/** One long shelf, all the way up: rails on the inside of it, a gutter for the marble by the wall. */
export const climb = piece({
  id: 'in_r203_3_shelf',
  name: 'The long shelf, with a train',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('wood'), train: skin('tomato', 'Train') },
  build(o, m) {
    const n = 30;
    const angles = Array.from({ length: n + 1 }, (_, i) => FROM + ((TO - FROM) * i) / n);
    const W = 0.24;
    m.part(
      o.skin,
      (t) => {
        // A plank bent round: its top, its face and its underside.
        const row = (r: number, y: number) => angles.map((a) => at(a, r, y));
        cloth(t, [row(R + W, 0), row(R - W, 0)]);
        cloth(t, [row(R - W, 0), row(R - W, -0.09)]);
        cloth(t, [row(R + W, -0.09), row(R - W, -0.09)]);
        for (const a of [FROM, TO]) {
          const q = at(a, R, -0.045);
          soft(t, q[0] - 0.05, q[0] + 0.05, q[1] - 0.05, q[1] + 0.05, q[2] - 0.05, q[2] + 0.05, 0.02);
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      'trim',
      (t) => {
        for (let i = 1; i < n; i += 4) {
          const a = angles[i]!;
          pipe(t, [at(a, R - W + 0.04, -0.08), at(a, R + W + 0.02, -0.42)], 0.03, 5);
        }
      },
      satin,
    );
    m.part(
      'chrome',
      (t) => {
        for (const r of [R - 0.19, R - 0.03])
          pipe(
            t,
            angles.map((a) => at(a, r, 0.02)),
            0.012,
            4,
          );
      },
      shiny,
    );
    m.part(
      'wood-',
      (t) => {
        for (let i = 0; i < n * 2; i++) {
          const a = FROM + ((TO - FROM) * (i + 0.5)) / (n * 2);
          pipe(t, [at(a, R - 0.22, 0.008), at(a, R, 0.008)], 0.014, 4);
        }
      },
      matt,
    );
    m.part(
      'three',
      (t) => {
        for (const r of [R + 0.08, R + 0.2])
          pipe(
            t,
            angles.map((a) => at(a, r, 0.05)),
            0.026,
            5,
          );
      },
      satin,
    );
    // The train: it has the bread, and the bread is why it goes.
    m.toy(
      {
        name: 'train',
        on: true,
        sound: 'toot',
        says: [
          'The 8:15 to the bread bin.',
          'Mind the gap. It’s a long one.',
          'It goes up by itself. Nobody asks.',
        ],
      },
      () => {
        goes(m, 26, 0, R - 0.11, 0.09, () => {
          m.at({ scale: 1.35 }, () => {
            m.part(
              o.train,
              (t) => {
                soft(t, -0.075, 0.075, 0.06, 0.17, -0.15, 0.13, 0.025);
                soft(t, -0.08, 0.08, 0.15, 0.3, 0.02, 0.14, 0.02);
              },
              shiny,
            );
            m.part(
              'navy',
              (t) => {
                pipe(t, [v(0, 0.14, -0.14), v(0, 0.14, 0.02)], 0.062, 10);
                drum(t, 0, 0.08, 0.3, 0.325, 0.11, 10, 0.01);
              },
              shiny,
            );
            m.part(
              'brass',
              (t) => {
                lathe(t, [p(0.022, 0.19), p(0.022, 0.25), p(0.036, 0.29), p(0, 0.29)], 9, 0, -0.08);
                ball(t, 0, 0.21, -0.01, 0.024, 1, 7, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.09, 0.0, 0.09])
                    pipe(t, [v(s * 0.06, 0.045, z), v(s * 0.085, 0.045, z)], 0.042, 9);
              },
              satin,
            );
          });
          for (let i = 0; i < 2; i++)
            m.move({ k: 'flicker', at: [0, 0.42, -0.1], by: 0.2, rate: 0.7, rise: 0.4 }, () =>
              m.part('snow', (t) => ball(t, 0, 0.46, -0.1 + i * 0.03, 0.06, 1, 7, 4), {
                gloss: 0,
                casts: false,
              }),
            );
        });
        for (const [k, of] of [
          [0, 'bread'],
          [1, 'milk'],
        ] as const)
          goes(m, 26, 0, R - 0.11, -0.04 - k * 0.115, () =>
            m.at({ scale: 1.35 }, () => {
              m.part(
                k ? 'lagoon' : 'sunflower',
                (t) => {
                  soft(t, -0.08, 0.08, 0.06, 0.1, -0.12, 0.12, 0.015);
                  for (const s of [-1, 1])
                    soft(t, s * 0.075 - 0.01, s * 0.075 + 0.01, 0.09, 0.15, -0.12, 0.12, 0.006);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    for (const z of [-0.07, 0.07])
                      pipe(t, [v(s * 0.06, 0.045, z), v(s * 0.085, 0.045, z)], 0.042, 9);
                },
                satin,
              );
              m.at({ at: [0, 0.1, 0], deg: 90 }, () => good(m, of, 1));
            }),
          );
      },
    );
    // The marble, on its own business.
    m.toy(
      {
        name: 'marble',
        on: true,
        sound: 'click',
        says: ['Four minutes, twelve seconds. Going up it’s longer.', 'It has been round since breakfast.'],
      },
      () => {
        goes(m, 11, 0.3, R + 0.14, 0, () =>
          m.part('neonblue', (t) => ball(t, 0, 0.12, 0, 0.085, 1, 11, 7), shiny),
        );
        goes(m, 11, 0.8, R + 0.14, 0, () =>
          m.part('neonpink', (t) => ball(t, 0, 0.11, 0, 0.07, 1, 10, 6), shiny),
        );
      },
    );
  },
});

/** Somebody lives entirely on the landing: bed, letter box, lamp. He gets the bread first. */
export const landing = piece({
  id: 'in_r203_3_landing',
  name: 'Flat on the landing',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('one', 'Door') },
  build(o, m) {
    // (Stood at the top end of the shelf, facing the room.)
    m.part('wood', (t) => soft(t, -0.5, 0.5, -0.09, 0, -0.42, 0.26, 0.03), { gloss: 0.4 });
    m.part(
      'trim',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.4, -0.08, -0.3), v(s * 0.4, -0.5, 0.22)], 0.035, 6);
        for (let i = 0; i < 5; i++)
          pipe(t, [v(-0.46 + i * 0.13, 0, -0.38), v(-0.46 + i * 0.13, 0.16, -0.38)], 0.012, 4);
        pipe(t, [v(-0.48, 0.16, -0.38), v(0.08, 0.16, -0.38)], 0.016, 5);
      },
      satin,
    );
    // The house: a front with a round door in it.
    m.part('butter', (t) => soft(t, -0.46, 0.2, 0, 0.44, -0.02, 0.22, 0.03), matt);
    m.part(
      'terracotta',
      (t) => {
        for (const s of [-1, 1])
          cloth(t, [
            [v(-0.13, 0.74, -0.08), v(-0.13, 0.74, 0.24)],
            [v(-0.13 + s * 0.42, 0.4, -0.08), v(-0.13 + s * 0.42, 0.4, 0.24)],
          ]);
      },
      satin,
    );
    m.part(
      'butter',
      (t) =>
        cloth(t, [
          [v(-0.46, 0.43, -0.018), v(-0.13, 0.7, -0.018)],
          [v(0.2, 0.43, -0.018), v(-0.13, 0.7, -0.018)],
        ]),
      matt,
    );
    m.part(o.skin, (t) => pipe(t, [v(0.03, 0.15, -0.02), v(0.03, 0.15, -0.04)], 0.12, 14), shiny);
    m.part('brass', (t) => ball(t, -0.04, 0.15, -0.05, 0.014, 1, 6, 4), shiny);
    // His letter box, his line of socks.
    m.part(
      'tomato',
      (t) => {
        pipe(t, [v(0.36, 0, -0.26), v(0.36, 0.2, -0.26)], 0.018, 5);
        soft(t, 0.29, 0.43, 0.2, 0.31, -0.31, -0.2, 0.03);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the landing',
        sound: 'bell',
        dusk: true,
        says: [
          'He has the whole landing. It has a view.',
          '“Is that the bread?” says somebody very small.',
          'Post for him: one crumb, recorded delivery.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            pipe(t, [v(-0.28, 0.24, -0.02), v(-0.28, 0.24, -0.03)], 0.075, 10);
          },
          lit,
        );
        m.lamp([-0.2, 0.35, -0.4], 'bulb', 0.9, 3.4);
        // Out he comes: a hamster in a scarf.
        m.move({ k: 'open', way: [-0.02, 0, -0.17] }, () =>
          m.at({ at: [0.02, 0.01, 0.1], scale: 1.25 }, () => {
            m.part(
              'ginger',
              (t) => {
                ball(t, 0, 0.09, 0, 0.082, 1.05, 10, 6);
                ball(t, 0, 0.19, -0.015, 0.066, 0.95, 10, 6);
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.245, 0, 0.026, 1, 7, 4);
              },
              matt,
            );
            m.part(
              'butter',
              (t) => {
                ball(t, 0, 0.085, -0.035, 0.055, 1.05, 8, 4);
                for (const s of [-1, 1]) ball(t, s * 0.036, 0.175, -0.05, 0.032, 0.9, 7, 4);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.028, 0.212, -0.07, 0.01, 1, 6, 4);
                ball(t, 0, 0.187, -0.083, 0.008, 1, 5, 3);
              },
              shiny,
            );
            m.part(
              'plum',
              (t) => around(8, (c, s) => ball(t, c * 0.052, 0.145, -0.005 + s * 0.052, 0.022, 1, 6, 3)),
              matt,
            );
          }),
        );
      },
    );
  },
});

/** A round bed under the tower's own red hat. */
export const hatbed = piece({
  id: 'in_r203_3_bed',
  name: 'Bed under a hat',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt'), r: size('How big', 1.08, 0.9, 1.4, 0.02) },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.6);
    m.part('trim', (t) => drum(t, 0, 0, 0, 0.3, r, 22, 0.05), satin);
    m.part(
      'three',
      (t) => around(9, (c, s) => drum(t, c * r * 0.99, s * r * 0.99, 0.11, 0.2, 0.06, 7, 0.01)),
      satin,
    );
    m.at({ at: [0, 0.28, r * 0.86] }, () =>
      bedding(m, 1.36, 1.72, 0, o.quilt, { kind: 'stripes', c2: 'cream' }),
    );
    // The hat, up on four poles, with a flag. (Its front is left open: it is hot in there.)
    const y = 1.95;
    m.part(
      'trim',
      (t) => {
        for (const a of [0.55, 2.59, 3.7, 5.72])
          pipe(t, [v(cos(a) * r, 0.28, sin(a) * r), v(cos(a) * r, y, sin(a) * r)], 0.035, 6);
      },
      satin,
    );
    const N = 18;
    for (const odd of [0, 1])
      m.part(
        odd ? 'terracotta' : 'tomato',
        (t) => {
          for (let i = odd; i < N; i += 2) {
            const [a, b] = [(i / N) * 6.28319, ((i + 1) / N) * 6.28319];
            const q = (k: number, rr: number, h: number): V3 => [cos(k) * rr, h, sin(k) * rr];
            cloth(t, [
              [q(a, r + 0.18, y - 0.06), q(b, r + 0.18, y - 0.06)],
              [q(a, r * 0.55, y + 0.4), q(b, r * 0.55, y + 0.4)],
              [q(a, 0.03, y + 1.15), q(b, 0.03, y + 1.15)],
            ]);
            const c = (a + b) / 2;
            cloth(t, [
              [q(a, r + 0.18, y - 0.05), q(b, r + 0.18, y - 0.05)],
              [q(a + 0.04, r + 0.19, y - 0.16), q(b - 0.04, r + 0.19, y - 0.16)],
              [q(c - 0.03, r + 0.19, y - 0.22), q(c + 0.03, r + 0.19, y - 0.22)],
            ]);
          }
        },
        satin,
      );
    m.toy(
      {
        name: 'hat',
        sound: 'click',
        dusk: true,
        says: ['Good night, tower. Good night, hat.', 'It’s the same hat as outside. They were a pair.'],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, y - 0.1, 0.1, 0.13, 1, 12, 7), lit);
        m.part('brass', (t) => pipe(t, [v(0, y, 0.1), v(0, y + 0.9, 0)], 0.01, 4));
        m.lamp([0, y - 0.25, -0.1], 'bulb', 1.2, 4.4);
      },
    );
    m.part(
      'sunflower',
      (t) => {
        pipe(t, [v(0, y + 1.1, 0), v(0, y + 1.5, 0)], 0.018, 5);
        cloth(t, [
          [v(0, y + 1.5, 0), v(0, y + 1.28, 0)],
          [v(-0.36, y + 1.4, 0.03), v(-0.36, y + 1.38, 0.03)],
        ]);
      },
      satin,
    );
  },
});

/** Three steps on wheels, for the high end of the shelf: the cat believes they are his. */
export const steps = piece({
  id: 'in_r203_3_steps',
  name: 'Library steps with a cat',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('three') },
  build(o, m) {
    for (let i = 0; i < 4; i++) {
      const y = 0.28 * (i + 1);
      m.part(o.skin, (t) => soft(t, -0.32, 0.32, 0, y, -0.55 + i * 0.27, -0.25 + i * 0.27, 0.02), satin);
      m.step(-0.32, 0.32, -0.55 + i * 0.27, -0.25 + i * 0.27 + (i === 3 ? 0 : 0), y);
    }
    m.part(
      'trim',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.34, 0.06, -0.56), v(s * 0.34, 1.12, 0.5), v(s * 0.34, 0.06, 0.52)], 0.03, 6);
          pipe(t, [v(s * 0.34, 1.1, 0.5), v(s * 0.34, 1.75, 0.55)], 0.026, 6);
        }
        pipe(t, [v(-0.34, 1.75, 0.55), v(0.34, 1.75, 0.55)], 0.026, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.2,
        sound: 'meow',
        says: ['He’s waiting for the milk wagon.', 'Third class, please. By the window.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.42], by: 0.3, every: 1.1 }, () =>
          m.at({ at: [0, 1.12, 0.4], deg: 150, scale: 1.2 }, () => catSitting(m, 'tabby')),
        ),
    );
  },
});

/** The round stair tower: one shelf, one marble, one train, and the bread is always on time. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-3',
  name: 'Round stair tower',
  w: 7.4,
  d: 7.4,
  h: 3.8,
  shape: 'round',
  floor: 'boards',
  paper: 'plain',
  paint: { wall: 'mintice', floor: 'birch', floor2: 'larch', trim: 'snow', wood: 'oak' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.05, h: 2.3, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 9, along: 0, w: 0.95, h: 1.25, up: 1.95, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 8, along: 0, w: 0.95, h: 1.25, up: 2.25, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 7, along: 0, w: 0.95, h: 1.2, up: 0.55, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 6, along: 0, w: 0.95, h: 1.25, up: 0.75, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 5, along: 0, w: 0.95, h: 1.25, up: 0.95, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r203_3_shelf', at: [0, 0, 0] },
    { p: 'in_r203_3_landing', at: [-3.02, 2.82, 1.18], deg: 68 },
    { p: 'in_r203_3_bed', at: [-0.35, 0, 1.75], o: { quilt: 'lagoon' } },
    { p: 'in_r203_3_steps', at: [-2.45, 0, 1.35], deg: 200, o: { skin: 'three' } },
    {
      p: 'in_rug',
      at: [0.1, 0, -1.0],
      o: { w: 2.5, d: 2.5, kind: 'rings', round: true, a: 'two', b: 'trim' },
    },
    { p: 'in_counter', wall: [10, 0], o: { w: 1.5, skin: 'one', has: 'both' } },
    { nook: 'pet', at: [2.35, 0, 1.5], deg: 60 },
    { p: 'in_pendant', at: [1.25, 0, -1.55], o: { kind: 'cone', drop: 1.7, skin: 'three', power: 1.2 } },
    { nook: 'table', at: [1.25, 0, -1.55] },
    { nook: 'bed', wall: [3, 0] },
    { nook: 'fond', at: [-1.35, 0, -0.1], deg: 30 },
    { nook: 'small', at: [1.05, 0, 2.6] },
    { p: 'in_doormat', at: [0, 0, -3.25] },
    { nook: 'two', at: [-1.1, 0.02, -1.35] },
  ],
};
export default room;
