import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, disc, flat, lit, matt, satin, shiny, strip } from './_tower';

/** A stilt: round, white, with a sleeve of its own colour, as the building's are. */
function stilt(m: RoomMaker, x: number, z: number, h: number, c: string, r = 0.06): void {
  m.part(
    'trim',
    (t) => {
      pipe(t, [v(x, 0, z), v(x, h, z)], r, 10);
      drum(t, x, z, 0, 0.05, r * 1.9, 12, 0.015);
    },
    satin,
  );
  m.part(c, (t) => pipe(t, [v(x, h * 0.28, z), v(x, h * 0.62, z)], r * 1.18, 10), satin);
}

/** The bed, where the damp and the dog can't get at it. */
export const bed = piece({
  id: 'in_r202_3_bed',
  name: 'Bed on stilts',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How high', 1.72, 1.45, 2.2, 0.05),
    quilt: skin('two', 'Quilt'),
    skin: skin('one', 'Stilts'),
  },
  build(o, m) {
    const [X, Z] = [0.76, 1.0];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        stilt(m, sx * X, sz * Z, o.h, o.skin);
        m.solidRound(sx * X, sz * Z, 0.09, o.h);
      }
    m.part('trim', (t) => soft(t, -X - 0.1, X + 0.1, o.h - 0.02, o.h + 0.14, -Z - 0.1, Z + 0.1, 0.05), satin);
    m.at({ at: [0, 0, Z + 0.02] }, () =>
      bedding(m, 1.46, 1.95, o.h + 0.12, o.quilt, { kind: 'stripes', c2: 'trim' }),
    );
    m.part(
      'trim',
      (t) => {
        const y = o.h + 0.62;
        pipe(
          t,
          [
            v(-X - 0.06, o.h, Z + 0.06),
            v(-X - 0.06, y, Z + 0.06),
            v(X + 0.06, y, Z + 0.06),
            v(X + 0.06, o.h, Z + 0.06),
          ],
          0.04,
          7,
        );
        for (const x of [-0.4, 0, 0.4]) pipe(t, [v(x, o.h, Z + 0.06), v(x, y, Z + 0.06)], 0.022, 5);
      },
      satin,
    );
    // The ladder, at its foot.
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * 0.24 - 0.35, 0, -Z - 0.75), v(s * 0.24 - 0.35, o.h + 0.5, -Z - 0.05)], 0.034, 6);
        for (let i = 1; i < 8; i++) {
          const k = i / 8;
          pipe(
            t,
            [v(-0.59, k * (o.h + 0.5), -Z - 0.75 + 0.7 * k), v(-0.11, k * (o.h + 0.5), -Z - 0.75 + 0.7 * k)],
            0.026,
            6,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.step(-0.66, -0.04, -Z - 0.8, -Z, 0.1, o.h + 0.3);
    m.step(-X, X, -Z, Z, o.h + 0.3);
  },
});

/** The bath. The view is wonderful, and so is the neighbour's, but it is all steam. */
export const bath = piece({
  id: 'in_r202_3_bath',
  name: 'Bath on stilts',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 1.25, 0.6, 1.8, 0.05), skin: skin('three') },
  build(o, m) {
    const h = o.h;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        stilt(m, sx * 0.58, sz * 0.26, h + 0.08, o.skin, 0.05);
        m.solidRound(sx * 0.58, sz * 0.26, 0.08, h);
      }
    m.at({ at: [0, h, 0] }, () => {
      const at = (i: number, k: number): V3 => {
        const a = (i / 18) * 6.28319;
        const [c, s] = [cos(a), sin(a)];
        const q = [0.58, 0.86, 0.95, 1.03][k]!;
        return [c * 0.82 * q, [0.02, 0.16, 0.5, 0.56][k]! + (k > 1 ? c * c * c * 0.09 : 0), s * 0.42 * q];
      };
      m.part(
        o.skin,
        (t) => {
          for (let k = 0; k < 3; k++)
            for (let i = 0; i < 18; i++) quadOut(t, at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
        },
        shiny,
      );
      m.part(
        'snow',
        (t) =>
          pipe(
            t,
            Array.from({ length: 19 }, (_, i) => at(i, 3)),
            0.045,
            6,
          ),
        shiny,
      );
      m.part('pool', (t) => disc(t, 0, 0.45, 0, 0.78, 18, 0.48), shiny);
      m.toy(
        {
          name: 'bath',
          kind: 'once',
          secs: 3.5,
          sound: 'bubbles',
          says: [
            'The duck gets the taps end.',
            'Mind the drip. It has a long way to go.',
            'One does feel a bit looked at.',
          ],
        },
        () => {
          m.part(
            'snow',
            (t) =>
              around(9, (c, s, i) =>
                ball(t, c * (0.3 + 0.24 * (i % 2)), 0.5, s * 0.2, 0.09 + 0.02 * (i % 3), 0.8, 8, 4),
              ),
            matt,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.05, 0.45, 0], by: 0.16, every: 1.1 }, () =>
            m.at({ at: [0.05, 0.47, -0.05], deg: 50, scale: 1.4 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0, 0.07, 0.01, 0.1, 0.75, 10, 5);
                  ball(t, 0, 0.19, -0.06, 0.066, 1, 9, 5);
                },
                shiny,
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.18, -0.11), v(0, 0.175, -0.17)], [0.026, 0.012], 6),
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.035, 0.21, -0.11, 0.011, 1, 5, 3);
                },
                shiny,
              );
            }),
          );
          for (let i = 0; i < 5; i++)
            m.move({ k: 'ride', way: [0.1 * ((i % 3) - 1), 0.9, 0], every: 2, phase: i / 5 }, () =>
              m.part('ice', (t) => ball(t, -0.5 + i * 0.25, 0.55, -0.1, 0.05 + 0.02 * (i % 3), 1, 8, 5), {
                clear: true,
                gloss: 1,
              }),
            );
        },
      );
      m.part(
        'brass',
        (t) => {
          pipe(t, bend([0.86, 0.5, 0], [0.86, 0.95, 0], [0.56, 0.8, 0], 5), 0.032, 7);
          for (const s of [-1, 1]) drum(t, 0.86, s * 0.13, 0.6, 0.66, 0.045, 8, 0.01);
        },
        shiny,
      );
    });
    // One drop, on its way down, for ever.
    m.move(
      { k: 'ride', way: [0, -h - 0.02, 0], every: 1.6, phase: 0 },
      () => m.part('pool', (t) => ball(t, -0.2, h + 0.02, -0.18, 0.035, 1.4, 7, 5), shiny),
      false,
    );
    m.part('pool', (t) => disc(t, -0.2, 0.012, -0.18, 0.22, 12, 0.7), flat);
  },
});

const quadOut = (t: number[], a: V3, b: V3, c: V3, d: V3) => {
  // (Both sides: it is looked down into.)
  t.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
};

/** The dog's bowl is on a stilt as well. Everybody but the dog thought it was fair. */
export const bowl = piece({
  id: 'in_r202_3_bowl',
  name: 'Dog bowl on a stilt',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 1.15, 0.4, 1.6, 0.05), skin: skin('oak', 'Dog') },
  build(o, m) {
    m.solidRound(0, 0, 0.16, o.h);
    stilt(m, 0, 0, o.h, 'two', 0.045);
    m.part(
      'tomato',
      (t) =>
        lathe(
          t,
          [
            p(0, o.h),
            p(0.13, o.h),
            p(0.2, o.h + 0.13),
            p(0.17, o.h + 0.14),
            p(0.13, o.h + 0.07),
            p(0, o.h + 0.06),
          ],
          16,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        pipe(t, [v(-0.09, o.h + 0.16, 0), v(0.09, o.h + 0.16, 0)], 0.028, 6);
        for (const s of [-1, 1])
          for (const q of [-1, 1]) ball(t, s * 0.11, o.h + 0.16 + q * 0.025, 0, 0.035, 1, 7, 4);
      },
      satin,
    );
    // The dog, on its hind legs, very nearly tall enough.
    m.solidRound(0.36, 0, 0.2, 0.9);
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 2.2,
        sound: 'woof',
        says: ['Nearly.', 'He’s asked for stilts for his birthday.', 'He gets it down for him. In a minute.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.55 }, () =>
          m.at({ at: [0.36, 0, 0], deg: 90 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, 0.2, 0.06), v(0, 0.42, 0.03), v(0, 0.66, -0.03)], [0.13, 0.14, 0.11], 10);
                ball(t, 0, 0.84, -0.06, 0.13, 0.95, 11, 6);
                pipe(t, [v(0, 0.85, -0.13), v(0, 0.87, -0.26)], [0.07, 0.05], 8);
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.08, 0.22, 0.06), v(s * 0.09, 0.03, 0.02)], [0.065, 0.05], 7);
                  pipe(t, [v(s * 0.1, 0.6, -0.06), v(s * 0.1, 0.72, -0.27)], [0.045, 0.04], 6);
                }
                pipe(
                  t,
                  bend([0, 0.18, 0.16], [0, 0.18, 0.34], [0, 0.36, 0.34], 3),
                  [0.035, 0.03, 0.025, 0.015],
                  5,
                );
              },
              matt,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.1, 0.93, -0.03), v(s * 0.17, 0.8, 0.0), v(s * 0.16, 0.7, 0)],
                    [0.03, 0.055, 0.03],
                    6,
                  );
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.89, -0.27, 0.03, 0.8, 7, 4);
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.9, -0.165, 0.018, 1.1, 6, 4);
              },
              shiny,
            );
            m.part('tomato', (t) => hoop(t, 0, 0.72, -0.045, 0.105, 0.02, 12, 5), satin);
          }),
        ),
    );
  },
});

/** Stilts by the door, in pairs, as other people have shoes. */
export const pairs = piece({
  id: 'in_r202_3_pairs',
  name: 'Stilts in pairs',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('Pairs', 3, 1, 4) },
  build(o, m) {
    const w = o.n * 0.5;
    m.part(
      'larch',
      (t) => {
        soft(t, -w / 2, w / 2, 1.28, 1.36, -0.1, 0, 0.02);
        soft(t, -w / 2, w / 2, 0, 0.05, -0.34, -0.02, 0.02);
      },
      { gloss: 0.4 },
    );
    const skins = ['tomato', 'sunflower', 'lagoon', 'plum'];
    const one = (x: number, h: number, c: string) => {
      m.part('birch', (t) => pipe(t, [v(x, 0.04, -0.2), v(x, h, -0.1)], 0.028, 7), { gloss: 0.4 });
      m.part(
        c,
        (t) => {
          soft(t, x - 0.05, x + 0.05, 0.42, 0.52, -0.42, -0.16, 0.025);
          pipe(t, [v(x, h - 0.16, -0.107), v(x, h + 0.01, -0.1)], 0.036, 7);
        },
        satin,
      );
    };
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.25 + i * 0.5;
      const h = 1.95 - i * 0.28;
      const make = () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () => one(x - 0.1, h, skins[i]!), i === 0);
      const other = () =>
        m.move(
          { k: 'bob', way: [0, 0.12, 0], every: 0.5, phase: 0.5 },
          () => one(x + 0.1, h, skins[i]!),
          i === 0,
        );
      if (i === 0)
        m.toy(
          {
            name: 'stilts',
            kind: 'once',
            secs: 3,
            sound: 'clunk',
            says: ['Outdoor stilts off, please.', 'Hers, his, and the small ones are for the cat.'],
          },
          () => {
            make();
            other();
          },
        );
      else {
        one(x - 0.1, h, skins[i]!);
        one(x + 0.1, h, skins[i]!);
      }
    }
  },
});

/** A chest nobody can reach, and the only one who likes it that way. */
export const chest = piece({
  id: 'in_r202_3_chest',
  name: 'Chest on long legs, with a cat',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { h: size('Legs', 1.15, 0.4, 1.6, 0.05), skin: skin('one'), cat: skin('ginger', 'Cat') },
  build(o, m) {
    const h = o.h;
    for (const sx of [-1, 1])
      for (const z of [-0.09, -0.41]) {
        stilt(m, sx * 0.4, z, h, 'three', 0.042);
        m.solidRound(sx * 0.4, z, 0.07, h);
      }
    m.part(o.skin, (t) => soft(t, -0.5, 0.5, h, h + 0.72, -0.5, 0, 0.04), satin);
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(t, -0.44, 0.44, h + 0.06 + i * 0.22, h + 0.25 + i * 0.22, -0.53, -0.48, 0.015);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 3; i++)
          for (const s of [-1, 1]) ball(t, s * 0.2, h + 0.155 + i * 0.22, -0.545, 0.026, 1, 6, 4);
      },
      shiny,
    );
    // (A sock on its way out.)
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          [v(0.05, h + 0.24, -0.53), v(0.06, h + 0.05, -0.57), v(-0.02, h - 0.03, -0.57)],
          [0.05, 0.045, 0.04],
          6,
        ),
      matt,
    );
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: ['He is the only one who likes it like this.', '“Finally,” says the cat, “a normal house.”'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0.08, 0, -0.25], by: 0.25, every: 0.9 }, () =>
          m.at({ at: [0.08, h + 0.72, -0.24], deg: 10, scale: 1.15 }, () => catSitting(m, o.cat)),
        ),
    );
  },
});

/** A lamp that has gone the whole way. */
export const lamp = piece({
  id: 'in_r202_3_lamp',
  name: 'Lamp on a tripod of stilts',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How high', 1.9, 1, 2.6, 0.1), skin: skin('two') },
  build(o, m) {
    m.part(
      'trim',
      (t) =>
        around(
          3,
          (c, s) => pipe(t, [v(c * 0.3, 0, s * 0.3), v(c * 0.04, o.h, s * 0.04)], [0.03, 0.022], 7),
          0.3,
        ),
      satin,
    );
    m.toy(
      {
        name: 'tall lamp',
        sound: 'click',
        dusk: true,
        says: ['There’s a very long string.', 'Changing the bulb is a whole Sunday.'],
      },
      () => {
        m.part(
          o.skin,
          (t) =>
            lathe(t, [p(0.34, o.h - 0.12), p(0.2, o.h + 0.26), p(0.18, o.h + 0.26), p(0.32, o.h - 0.12)], 18),
          { glow: 0.65, casts: false },
        );
        m.part('bulb', (t) => ball(t, 0, o.h + 0.02, 0, 0.09, 1.1, 9, 6), lit);
        m.part('trim', (t) => pipe(t, [v(0.16, o.h, -0.05), v(0.16, o.h - 0.75, -0.05)], 0.008, 4));
        m.part('brass', (t) => ball(t, 0.16, o.h - 0.78, -0.05, 0.03, 1, 7, 4), shiny);
        m.lamp([0, o.h - 0.05, 0], 'bulb', 1.2, 5.4);
      },
    );
  },
});

/** The lodger. He came with the flat, and he does the high shelves. */
export const heron = piece({
  id: 'in_r202_3_heron',
  name: 'Heron with the paper',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('powder') },
  build(o, m) {
    m.part(
      'marigold',
      (t) => {
        pipe(t, [v(0.05, 0.02, 0), v(0.05, 0.52, 0.03), v(0.05, 0.95, 0)], 0.018, 6);
        pipe(t, [v(-0.04, 0.95, 0), v(-0.06, 0.62, -0.16), v(-0.03, 0.55, 0.1)], 0.018, 6);
        for (const a of [-0.5, 0, 0.5])
          pipe(t, [v(0.05, 0.015, 0), v(0.05 + a * 0.16, 0.012, -0.14)], 0.013, 4);
      },
      satin,
    );
    m.toy(
      {
        name: 'heron',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          'He came with the flat.',
          'He does the high shelves, and the fish.',
          '“Hm,” says the heron. He’s on the weather.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            ball(t, 0, 1.08, 0.06, 0.17, 1.05, 12, 7);
            pipe(t, [v(0, 1.06, 0.16), v(0, 0.95, 0.36)], [0.1, 0.03], 7);
          },
          matt,
        );
        m.part(
          'dusk',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.13, 1.18, 0), v(s * 0.18, 1.06, 0.08), v(s * 0.1, 0.94, 0.26)],
                [0.05, 0.085, 0.02],
                7,
              );
          },
          matt,
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.2, -0.05], by: 0.12, every: 1.3 }, () => {
          m.part(
            'snow',
            (t) => {
              pipe(
                t,
                bend([0, 1.18, -0.06], [0, 1.36, -0.34], [0, 1.58, -0.12], 6),
                [0.075, 0.055, 0.045, 0.045, 0.045, 0.05],
                8,
              );
              ball(t, 0, 1.62, -0.13, 0.085, 0.9, 10, 6);
            },
            matt,
          );
          m.part(
            'marigold',
            (t) => pipe(t, [v(0, 1.62, -0.19), v(0, 1.58, -0.47)], [0.035, 0.008], 6),
            shiny,
          );
          m.part(
            'dusk-',
            (t) => pipe(t, [v(0, 1.69, -0.12), v(0, 1.68, 0.02), v(0, 1.6, 0.2)], [0.035, 0.03, 0.008], 5),
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.062, 1.65, -0.18, 0.015, 1, 6, 4);
            },
            shiny,
          );
        });
        // The paper, held in a wing.
        m.at({ at: [0, 1.12, -0.5], lean: -14 }, () => {
          m.part(
            'milk',
            (t) => {
              for (const s of [-1, 1])
                soft(t, Math.min(0, s * 0.34), Math.max(0, s * 0.34), -0.24, 0.24, -0.01, 0.01, 0.005);
            },
            matt,
          );
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 5; i++)
                  soft(
                    t,
                    s * 0.17 - 0.12,
                    s * 0.17 + 0.12 - (i % 2) * 0.06,
                    0.16 - i * 0.085,
                    0.185 - i * 0.085,
                    -0.016,
                    -0.01,
                    0.002,
                  );
            },
            flat,
          );
        });
      },
    );
  },
});

/** A pond on the floor where the drip has got to, and stepping stones, as nobody wants wet stilts. */
export const shade = piece({
  id: 'in_r202_3_playground',
  name: 'Playground lines',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 5; i++)
          for (const s of i % 2 ? [-0.24, 0.24] : [0]) {
            const [x, z] = [s, -1 + i * 0.5];
            const q = 0.21;
            strip(
              t,
              [
                v(x - q, 0.012, z - q),
                v(x + q, 0.012, z - q),
                v(x + q, 0.012, z + q),
                v(x - q, 0.012, z + q),
                v(x - q, 0.012, z - q),
              ],
              0.05,
            );
          }
      },
      flat,
    );
  },
});

/** The slab on stilts: the building got the idea first, and then it was the furniture. */
const room: RoomRecipe = {
  v: 1,
  id: 'R202-3',
  name: 'Slab on stilts',
  w: 9,
  d: 6.2,
  h: 3.7,
  floor: 'boards',
  paper: 'plain',
  paint: {
    floor: 'powder',
    floor2: 'mist',
    trim: 'snow',
    wood: 'larch',
    one: 'lagoon',
    two: 'marigold',
    three: 'coral',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.1, h: 2.4, c: 'coral' },
    { kind: 'window', wall: 'front', along: 2.8, w: 1.6, h: 1.4 },
    { kind: 'window', wall: 'back', along: -0.3, w: 2, h: 1.75, up: 1.3, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 2.9, w: 1.8, h: 1.2, up: 2, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.2, w: 1.3, h: 1.2, up: 1.5, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r202_3_bed', at: [3.1, 0, 1.85] },
    { p: 'in_fridge', at: [3.1, 0, 2.95], o: { who: 'penguin', skin: 'three' } },
    { p: 'in_r202_3_chest', wall: ['back', -1.15] },
    { p: 'in_r202_3_bath', at: [-2.85, 0, 2.3], deg: 0 },
    { p: 'in_r202_3_bowl', at: [-0.75, 0, -1.5], deg: 0 },
    { p: 'in_r202_3_heron', at: [0.05, 0, 1.75], deg: -18 },
    { p: 'in_r202_3_lamp', at: [-1.25, 0, 2.45], o: { h: 2.1 } },
    { p: 'in_r202_3_pairs', wall: ['left', -2.3], o: { n: 3 } },
    { p: 'in_counter', wall: ['left', -0.45], o: { w: 1.7, skin: 'one', has: 'both' } },
    {
      p: 'in_table',
      at: [1.55, 0, -0.95],
      o: { w: 1.4, d: 0.8, h: 1.05, places: 4, laid: 'cake', skin: 'larch' },
    },
    ...(
      [
        [1.2, -1.75, 180],
        [1.9, -1.75, 180],
        [1.2, -0.15, 0],
        [1.9, -0.15, 0],
      ] as const
    ).map(([x, z, deg], i) => ({
      p: 'in_stool',
      at: [x, 0, z] as [number, number, number],
      deg,
      o: { h: 0.85, skin: i % 2 ? 'two' : 'three', leg: 'snow' },
    })),
    { p: 'in_pendant', at: [1.55, 0, -0.95], o: { kind: 'cone', drop: 1.1, skin: 'one' } },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'bed', wall: ['right', 0.35] },
    { nook: 'fond', at: [-1.35, 0, 0.55], deg: 15 },
    { p: 'in_r202_3_playground', at: [-1.9, 0, -1.2] },
    { p: 'in_doormat', at: [0.4, 0, -2.7] },
  ],
};
export default room;
