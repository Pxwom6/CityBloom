import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { folk } from '../../../kit/shelves/insideFolk';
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
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { mat } from './_pair';
import { mouse } from './_terraces';
import { flat, matt, satin, shiny } from './_tower';

/** A stack of thin slabs, each turned a little further than the one below: how everything is made in this house. */
export const twist = piece({
  id: 'in_r223_twist',
  name: 'Twisted column',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 3.2, 0.5, 5, 0.1),
    w: size('How wide', 0.62, 0.2, 1.6, 0.02),
    turn: size('How far it turns', 110, 0, 360, 5),
    n: count('Slabs', 14, 3, 24),
    skin: skin('snow'),
    b: skin('lagoon', 'Between'),
  },
  build(o, m) {
    const dy = o.h / o.n;
    for (let i = 0; i < o.n; i++)
      m.at({ at: [0, i * dy, 0], deg: (i * o.turn) / o.n }, () => {
        m.part(
          o.skin,
          (t) => soft(t, -o.w / 2, o.w / 2, dy * 0.38, dy, -o.w / 2, o.w / 2, Math.min(0.03, dy * 0.2)),
          satin,
        );
        m.part(o.b, (t) => soft(t, -o.w * 0.4, o.w * 0.4, 0, dy * 0.42, -o.w * 0.4, o.w * 0.4, 0.01), matt);
      });
  },
});

/** A sweet of a floor: round, and turned from its middle as far as anything here has ever got. */
export const swirl = piece({
  id: 'in_r223_swirl',
  name: 'Floor like a boiled sweet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 2.85, 1, 4, 0.05),
    a: skin('snow'),
    b: skin('tangerine', 'Between'),
    turn: size('How far it turns', 95, 0, 240, 5),
  },
  build(o, m) {
    const at = (k: number, i: number) => {
      const r = 0.12 + ((o.r - 0.12) * i) / 9;
      const a = ((k * 22.5 + (o.turn * i) / 9) * 3.14159) / 180;
      return v(cos(a) * r, 0.007, sin(a) * r);
    };
    for (const q of [0, 1])
      m.part(
        q ? o.b : o.a,
        (t) => {
          for (let k = q; k < 16; k += 2)
            for (let i = 0; i < 9; i++)
              facing(t, [at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)], [0, 1, 0]);
        },
        flat,
      );
  },
});

/** Three to ride, and they have been looking forward to it: the slowest people in the building. */
function snail(m: RoomMaker): void {
  m.part(
    'honey',
    (t) => {
      pipe(
        t,
        [v(0, 0.1, 0.42), v(0, 0.11, 0.1), v(0, 0.12, -0.25), v(0, 0.3, -0.4), v(0, 0.45, -0.42)],
        [0.03, 0.13, 0.12, 0.09, 0.11],
        9,
      );
      ball(t, 0, 0.5, -0.43, 0.135, 0.95, 11, 7);
      for (const s of [-1, 1]) pipe(t, [v(s * 0.05, 0.58, -0.44), v(s * 0.1, 0.78, -0.47)], 0.018, 5);
    },
    satin,
  );
  m.part(
    'fuchsia',
    (t) => {
      const q: Tris = [];
      ball(q, 0, 0, 0, 0.3, 1, 16, 9);
      for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 0.62, q[i + 1]! + 0.42, q[i + 2]! + 0.06);
    },
    shiny,
  );
  m.part(
    'icing',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          Array.from({ length: 17 }, (_, i) => {
            const [a, r] = [i * 0.62, 0.03 + i * 0.0125];
            return v(s * (0.186 - r * r * 0.9), 0.42 + sin(a) * r, 0.06 + cos(a) * r);
          }),
          0.022,
          5,
        );
    },
    satin,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.1, 0.8, -0.47, 0.05, 1, 8, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.1, 0.8, -0.505, 0.024, 1, 6, 4);
      pipe(t, bend([-0.06, 0.46, -0.555], [0, 0.4, -0.575], [0.06, 0.46, -0.555], 4), 0.01, 4);
    },
    flat,
  );
  // (Goggles, for the speed.)
  m.part(
    'blue',
    (t) => {
      for (const s of [-1, 1]) hoop(t, s * 0.1, 0.8, -0.47, 0.056, 0.012, 10, 4);
    },
    shiny,
  );
}
function tortoise(m: RoomMaker): void {
  m.part(
    'leaf',
    (t) => lathe(t, [p(0.36, 0.16), p(0.37, 0.24), p(0.3, 0.4), p(0.16, 0.5), p(0, 0.53)], 14),
    satin,
  );
  m.part(
    'sunflower',
    (t) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.0472;
        ball(t, cos(a) * 0.255, 0.37, sin(a) * 0.255, 0.075, 0.75, 7, 4);
      }
      ball(t, 0, 0.5, 0, 0.09, 0.45, 8, 4);
      lathe(t, [p(0.34, 0.13), p(0.39, 0.16), p(0.38, 0.22), p(0.35, 0.22)], 14);
    },
    satin,
  );
  m.part(
    'pistachio',
    (t) => {
      pipe(t, [v(0, 0.2, -0.3), v(0, 0.36, -0.48)], [0.08, 0.075], 8);
      ball(t, 0, 0.45, -0.52, 0.125, 0.95, 11, 7);
      for (const x of [-0.24, 0.24])
        for (const z of [-0.22, 0.24]) pipe(t, [v(x, 0.2, z), v(x * 1.12, 0, z * 1.1)], [0.08, 0.075], 7);
      pipe(t, [v(0, 0.16, 0.34), v(0, 0.12, 0.46)], [0.05, 0.012], 5);
    },
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.055, 0.49, -0.63, 0.021, 1.2, 6, 4);
      pipe(t, bend([-0.05, 0.42, -0.635], [0, 0.38, -0.65], [0.05, 0.42, -0.635], 3), 0.009, 4);
    },
    flat,
  );
  // (A crash hat.)
  m.part(
    'tomato',
    (t) => lathe(t, [p(0.137, 0.47), p(0.13, 0.54), p(0.08, 0.6), p(0, 0.62)], 12, 0, -0.51),
    shiny,
  );
}
function sloth(m: RoomMaker): void {
  m.at({ at: [0, 0.02, 0.02], scale: 0.98 }, () =>
    folk(m, {
      c: 'chestnut',
      belly: 'oat',
      ear: 'none',
      muzzle: 'oat',
      nose: 'cocoa',
      arms: 'up',
      sit: true,
      asleep: true,
      tail: 'none',
      head: () => {
        m.part('oat', (t) => ball(t, 0, 0.02, -0.085, 0.155, 0.9, 12, 7), matt);
        m.part(
          'cocoa',
          (t) => {
            for (const s of [-1, 1])
              pipe(t, [v(s * 0.05, 0.05, -0.225), v(s * 0.125, 0, -0.195)], [0.03, 0.02], 6);
          },
          matt,
        );
      },
    }),
  );
}

/**
 * A merry-go-round, at the pace of the house. One mat sends it one way and the other the other; both at once, and for the
 * first time since it was built it stands still, and somebody can get off.
 */
export const roundabout = piece({
  id: 'in_r223_roundabout',
  name: 'Merry-go-round with two minds',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('fuchsia'), b: skin('sunflower', 'Trimming') },
  build(o, m) {
    const R = 1.34;
    m.solidRound(0, 0, R, 1.3);
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.12, R * 0.9, 28, 0.02), satin);
    const mats = ([1, -1] as const).map((s) =>
      m.toy(
        {
          name: s > 0 ? 'this way round' : 'that way round',
          kind: 'once',
          secs: 9,
          sound: 'bell',
          tread: true,
          note: s > 0 ? 0 : 5,
          then: [
            ['musicbox', 0.4],
            ['creak', 8.4],
          ],
          says: [
            'Hold on tight! It’s nearly at walking pace.',
            'The snail has asked for it a bit slower.',
            'Wheeeee. …Still going. Wheeeee.',
            'Somebody’s been waiting to get off since spring.',
          ],
        },
        () => {
          mat(m, s * 0.95, -R - 0.55, s > 0 ? 'fuchsia' : 'teal');
          // (Which way: an arrow, bent round the mat.)
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 7; i++) {
                const at = (j: number, r: number) => {
                  const a = -1.5708 + s * (j / 7 - 0.5) * 1.9;
                  return v(s * 0.95 + cos(a) * r, 0.012, -R - 0.55 + sin(a) * r);
                };
                facing(
                  t,
                  i < 5
                    ? [at(i, 0.43), at(i + 1, 0.43), at(i + 1, 0.5), at(i, 0.5)]
                    : i === 5
                      ? [at(5, 0.38), at(5, 0.55), at(7.2, 0.465)]
                      : [at(0, 0.43), at(0.1, 0.43), at(0.1, 0.5), at(0, 0.5)],
                  [0, 1, 0],
                );
              }
            },
            flat,
          );
        },
      ),
    ) as [number, number];
    const turning = (make: () => void, near = false) =>
      m.of(mats[0], () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.13 }, () =>
          m.of(mats[1], () => m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.13 }, make), near),
        ),
      );
    turning(() => {
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : o.skin,
          (t) => {
            for (let i = q; i < 12; i += 2) {
              const at = (k: number, r: number, y: number) =>
                v(cos((k * 6.28319) / 12) * r, y, sin((k * 6.28319) / 12) * r);
              const mid = (y: number, r: number) => [at(i, r, y), at(i + 0.5, r, y), at(i + 1, r, y)];
              facing(t, [v(0, 0.24, 0), ...mid(0.24, R)], [0, 1, 0]);
              const [a, b, c] = mid(0.12, R) as [V3, V3, V3];
              const [d, e, f] = mid(0.24, R) as [V3, V3, V3];
              facing(t, [a, b, e, d], [a[0] + b[0], 0, a[2] + b[2]]);
              facing(t, [b, c, f, e], [b[0] + c[0], 0, b[2] + c[2]]);
            }
          },
          { crease: 0, gloss: 0.5 },
        );
      m.part(o.b, (t) => hoop(t, 0, 0.24, 0, R, 0.045, 30, 6), shiny);
      // The middle of it, made as everything here is: a slab at a time, and each a little further round.
      for (let i = 0; i < 9; i++)
        m.at({ at: [0, 0.24 + i * 0.19, 0], deg: i * 13 }, () =>
          m.part(i % 2 ? o.skin : 'snow', (t) => soft(t, -0.17, 0.17, 0, 0.19, -0.17, 0.17, 0.02), satin),
        );
      // A parasol, no bigger than it has to be.
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : o.skin,
          (t) => {
            for (let i = q; i < 12; i += 2) {
              const at = (k: number, r: number, y: number) =>
                v(cos((k * 6.28319) / 12) * r, y, sin((k * 6.28319) / 12) * r);
              const w = [v(0, 2.42, 0), at(i, 0.74, 2.02), at(i + 1, 0.74, 2.02)];
              facing(t, w, [cos((i + 0.5) * 0.5236), 1, sin((i + 0.5) * 0.5236)]);
              facing(t, w, [0, -1, 0]);
              const flap = [at(i, 0.74, 2.02), at(i + 1, 0.74, 2.02), at(i + 0.5, 0.75, 1.87)];
              const out: V3 = [cos((i + 0.5) * 0.5236), 0, sin((i + 0.5) * 0.5236)];
              facing(t, flap, out);
              facing(t, flap, [-out[0], 0, -out[2]]);
            }
          },
          { crease: 0, gloss: 0.3 },
        );
      [snail, tortoise, sloth].forEach((who, i) =>
        m.at({ deg: 15 + i * 120 }, () => {
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(0, 0.24, -0.92), v(0, 1.42, -0.92)], 0.022, 6);
              ball(t, 0, 1.44, -0.92, 0.05, 1, 8, 5);
            },
            shiny,
          );
          m.move(
            { k: 'bob', way: [0, 0.16, 0], every: 3.6, phase: i / 3 },
            () => m.at({ at: [0, 0.27, -0.92], deg: 90 }, () => who(m)),
            false,
          );
        }),
      );
    }, true);
    // Who has been on top of it since the spring, and would like to get down.
    const mouse0 = () => mouse(m, 'steel', 'tomato', 1.5);
    turning(() => m.at({ at: [0, 2.4, 0], deg: 0 }, mouse0));
    m.pair(
      mats[0],
      mats[1],
      {
        at: [0, 0.1, -R - 0.2],
        after: 0.3,
        then: [
          ['ring', 0.3],
          ['cheer', 0.6],
        ],
        says: [
          'It’s STOPPED. Nobody touch anything.',
          '“Finally,” says the mouse. “I only got on for a biscuit.”',
          'One way and the other way makes no way at all.',
        ],
      },
      () => {
        // A little stair, a red carpet, and flags out.
        m.part(
          'tomato',
          (t) => {
            soft(t, -0.3, 0.3, 0.004, 0.02, -R - 0.75, -R, 0.006);
            soft(t, -0.26, 0.26, 0.01, 0.1, -R - 0.28, -R + 0.04, 0.02);
            soft(t, -0.26, 0.26, 0.09, 0.19, -R - 0.12, -R + 0.04, 0.02);
          },
          matt,
        );
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4;
          m.move(
            { k: 'ride', way: [cos(a) * 0.4, -1.8, sin(a) * 0.4], every: 1.8 + (i % 3) * 0.3, phase: i / 12 },
            () =>
              m.part(
                ['sunflower', 'teal', 'fuchsia', 'snow'][i % 4]!,
                (t) => {
                  const [x, z] = [cos(a) * (0.3 + (i % 4) * 0.22), sin(a) * (0.3 + (i % 4) * 0.22)];
                  const q = [
                    v(x - 0.045, 2.6, z),
                    v(x + 0.045, 2.62, z),
                    v(x + 0.045, 2.6, z + 0.07),
                    v(x - 0.045, 2.58, z + 0.07),
                  ];
                  facing(t, q, [0, 1, 0]);
                  facing(t, q, [0, -1, 0]);
                },
                { crease: 0, casts: false },
              ),
          );
        }
        for (const s of [-1, 1]) {
          m.part(
            'gold',
            (t) => pipe(t, [v(s * 0.42, 0, -R - 0.12), v(s * 0.42, 0.95, -R - 0.12)], 0.02, 6),
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [s * 0.42, 0, -R - 0.12], by: 0.3, every: 0.7 }, () =>
            m.part(
              s > 0 ? 'fuchsia' : 'teal',
              (t) => {
                const q = [
                  v(s * 0.42, 0.94, -R - 0.12),
                  v(s * 0.78, 0.82, -R - 0.12),
                  v(s * 0.42, 0.68, -R - 0.12),
                ];
                facing(t, q, [0, 0, -1]);
                facing(t, q, [0, 0, 1]);
              },
              { crease: 0 },
            ),
          );
        }
      },
    );
  },
});

/** The dog: three times round, and then down. Every time. */
export const dog = piece({
  id: 'in_r223_dog',
  name: 'Dog who goes round three times',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('oak'), bed: skin('three', 'His cushion') },
  build(o, m) {
    m.part(
      o.bed,
      (t) => {
        pipe(
          t,
          Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * 0.52, 0.11, sin(i * 0.2618) * 0.52)),
          0.11,
          7,
        );
      },
      matt,
    );
    m.part('cream', (t) => drum(t, 0, 0, 0, 0.12, 0.48, 18, 0.03), matt);
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 6,
        sound: 'woof',
        says: [
          'One… two… three… flump.',
          'He learnt it from the building.',
          'If he does four, it’s going to rain.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
            m.at({ at: [0, 0.12, 0], scale: 1.05 }, () => {
              // Curled up: a round of dog, nose to tail.
              m.part(
                o.skin,
                (t) => {
                  const n = 9;
                  pipe(
                    t,
                    Array.from({ length: n }, (_, i) => {
                      const a = -0.5 + (i / (n - 1)) * 4.4;
                      return v(cos(a) * 0.22, 0.14, sin(a) * 0.22);
                    }),
                    [0.09, 0.14, 0.16, 0.165, 0.165, 0.16, 0.15, 0.12, 0.08],
                    10,
                  );
                  pipe(
                    t,
                    [v(cos(-0.5) * 0.24, 0.12, sin(-0.5) * 0.24), v(0.05, 0.1, -0.3), v(-0.09, 0.12, -0.3)],
                    [0.06, 0.045, 0.02],
                    6,
                  );
                },
                matt,
              );
              m.at({ at: [-0.14, 0.17, -0.21], deg: -20 }, () => {
                m.part(
                  o.skin,
                  (t) => {
                    ball(t, 0, 0.06, 0, 0.115, 0.95, 11, 7);
                    pipe(t, [v(0, 0.04, -0.07), v(0, 0.02, -0.17)], [0.065, 0.05], 8);
                  },
                  matt,
                );
                m.part(
                  'choc',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        [v(s * 0.09, 0.12, 0), v(s * 0.15, 0.04, -0.01), v(s * 0.14, -0.05, -0.02)],
                        [0.035, 0.05, 0.03],
                        6,
                      );
                  },
                  matt,
                );
                m.part(
                  'ink',
                  (t) => {
                    ball(t, 0, 0.04, -0.215, 0.026, 0.8, 7, 4);
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        bend(
                          [s * 0.07, 0.085, -0.09],
                          [s * 0.045, 0.07, -0.11],
                          [s * 0.025, 0.085, -0.108],
                          4,
                        ),
                        0.007,
                        4,
                      );
                  },
                  shiny,
                );
              });
              m.part(
                'tomato',
                (t) =>
                  pipe(t, [v(-0.09, 0.09, -0.17), v(-0.05, 0.22, -0.13), v(-0.02, 0.27, -0.12)], 0.022, 5),
                satin,
              );
            }),
          ),
        ),
    );
  },
});

/** A bed with its mattress, sheet and quilt each a few degrees out of true. One gets used to it, at an angle. */
export const bed = piece({
  id: 'in_r223_bed',
  name: 'Bed, nearly straight',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    m.solid(-0.85, 0.85, -1.05, 1.05, 0.7);
    const slab = (deg: number, c: string, y0: number, y1: number, w: number, l: number, r = 0.04) =>
      m.at({ deg }, () => m.part(c, (t) => soft(t, -w / 2, w / 2, y0, y1, -l / 2, l / 2, r), matt));
    slab(-9, 'birch', 0, 0.16, 1.72, 2.08, 0.03);
    slab(-5, 'two', 0.16, 0.24, 1.66, 2.02);
    slab(-1, 'snow', 0.24, 0.42, 1.62, 1.98, 0.06);
    m.at({ deg: 4 }, () => {
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : o.quilt,
          (t) => {
            for (let i = q; i < 7; i += 2)
              soft(t, -0.84, 0.84, 0.32, 0.5, -1.02 + i * 0.19, -0.82 + i * 0.19, 0.05);
          },
          matt,
        );
    });
    m.at({ deg: 9 }, () => {
      m.part(
        'snow',
        (t) => {
          for (const x of [-0.38, 0.38]) soft(t, x - 0.29, x + 0.29, 0.4, 0.56, 0.52, 0.92, 0.07);
        },
        matt,
      );
    });
    // The headboard, a fan of planks.
    for (let i = 0; i < 5; i++)
      m.at({ at: [0, 0.2, 1.06 + i * 0.012], tip: (i - 2) * 4 }, () =>
        m.part(
          i % 2 ? 'snow' : 'two',
          (t) => soft(t, -0.86, 0.86, 0.36 + i * 0.13, 0.48 + i * 0.13, -0.03, 0.03, 0.02),
          satin,
        ),
      );
    for (const x of [-0.4, 0.4]) m.place([x, 0.42, 0], 'sleep', 'lie');
  },
});

/** Pictures that have gone on turning after the nail stopped. */
export const frames = piece({
  id: 'in_r223_frames',
  name: 'Picture that turned',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 0.85, 0.3, 1.6, 0.05), n: count('Frames', 4, 2, 6), a: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'picture',
        kind: 'once',
        secs: 2.4,
        sound: 'creak',
        says: ['It’s straight. The house isn’t.', 'A bit to the left. No. A bit more. No.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const h = (o.s / 2) * (1 - i * 0.2);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.2 * (i + 1) * 0.5, every: 1.2 }, () =>
            m.at({ at: [0, 0, -0.02 - i * 0.018], tip: i * 13 }, () =>
              m.part(
                [o.a, 'snow', 'lagoon', 'sunflower', 'snow', 'plum'][i]!,
                (t) => soft(t, -h, h, -h, h, -0.015, 0.015, 0.012),
                satin,
              ),
            ),
          );
        }
      },
    );
  },
});

/** A lamp of paper squares, turning as they go up. */
export const lamp = piece({
  id: 'in_r223_lamp',
  name: 'Twisted lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 1.5, 0.5, 2.6, 0.1),
    w: size('How wide', 0.42, 0.2, 0.9, 0.02),
    skin: skin('bulb', 'Light'),
  },
  build(o, m) {
    const n = Math.round(o.h / 0.14);
    m.toy(
      {
        name: 'twisted lamp',
        sound: 'click',
        dusk: true,
        says: ['It isn’t broken. It’s dancing.', 'You turn it on by turning.'],
      },
      () => {
        for (let i = 0; i < n; i++)
          m.at({ at: [0, 0.08 + i * 0.14, 0], deg: i * 10 }, () => {
            const w = o.w * (0.5 - 0.02 * i * (10 / n) * 0.5);
            m.part(o.skin, (t) => soft(t, -w, w, 0.02, 0.128, -w, w, 0.012), { glow: 0.75, casts: false });
          });
        m.lamp([0, o.h * 0.7, -0.5], o.skin, 1.25, 5);
      },
    );
    for (let i = 0; i <= n; i++)
      m.at({ at: [0, 0.07 + i * 0.14, 0], deg: i * 10 - 5 }, () =>
        m.part(
          'birch',
          (t) => {
            const w = o.w * (0.53 - 0.02 * i * (10 / n) * 0.5);
            soft(t, -w, w, 0, 0.022, -w, w, 0.006);
          },
          { gloss: 0.4 },
        ),
      );
    m.part('birch', (t) => soft(t, -o.w * 0.56, o.w * 0.56, 0, 0.075, -o.w * 0.56, o.w * 0.56, 0.02), {
      gloss: 0.4,
    });
  },
});

/** Slow white twist: everything has turned a little, except the people, who have a slight lean. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223',
  name: 'Slow white twist',
  w: 9.2,
  d: 6.6,
  h: 3.3,
  shape: 'cut',
  floor: 'carpet',
  paper: 'plain',
  dim: 0.2,
  paint: {
    wall: 'teal',
    floor: 'marigold',
    floor2: 'marigold',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'fuchsia',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0.3, w: 1.1, h: 2.3, c: 'coral' },
    { kind: 'window', wall: 0, along: 2.2, w: 1.3, h: 1.2 },
    { kind: 'window', wall: 3, along: -1.3, w: 1.5, h: 1.6, up: 1.05, bars: 'none' },
    { kind: 'window', wall: 3, along: 1.3, w: 1.5, h: 1.6, up: 1.05, bars: 'none' },
    { kind: 'window', wall: 5, along: 0.25, w: 1.5, h: 1.4, up: 1.15, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r223_swirl', at: [0.1, 0, 0.35], o: { r: 2.85 } },
    { p: 'in_r223_roundabout', at: [0.1, 0, 0.65] },
    {
      p: 'in_r223_twist',
      at: [3.2, 0, 2.1],
      deg: 45,
      o: { h: 3.3, w: 0.62, turn: 130, n: 11, b: 'fuchsia' },
    },
    {
      p: 'in_r223_twist',
      at: [-3.2, 0, 2.1],
      deg: 45,
      o: { h: 3.3, w: 0.62, turn: -130, n: 11, b: 'marigold' },
    },
    { p: 'in_r223_bed', at: [-3.2, 0, 0.55], deg: 96 },
    { p: 'in_sofa', at: [0, 0, 2.95], deg: -4, o: { w: 1.9, skin: 'fuchsia', pillow: 'three' } },
    { p: 'in_r223_frames', wall: [3, 0, 2.0], o: { s: 0.75, n: 4 } },
    { p: 'in_r223_lamp', at: [1.85, 0, 2.75], deg: 12, o: { h: 1.45 } },
    { p: 'in_r223_dog', at: [-1.75, 0, 2.35], deg: 25 },
    { p: 'in_counter', wall: [5, -1.0], o: { w: 1.7, skin: 'two', has: 'both' } },
    { nook: 'table', at: [2.6, 0, -1.7], deg: 9 },
    { p: 'in_pendant', at: [2.6, 0, -1.7], o: { kind: 'paper', drop: 1.5, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: [1, 1.3] },
    { nook: 'fond', at: [-1.35, 0, -2.3], deg: 170 },
    { p: 'in_doormat', at: [0.3, 0, -2.85], deg: 6, o: { skin: 'fuchsia' } },
  ],
};
export default room;
