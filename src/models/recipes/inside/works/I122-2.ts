import { count, piece, size, skin } from '../../../../inside/furniture';
import type { Motion, RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomSound } from '../../../../inside/sounds';
import {
  outward,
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
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  disc,
  flat,
  HAIRS,
  lit,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
  warp,
} from './_works-two';

/** The headphone works: it is perfectly quiet, and everybody is dancing to something else. */

/** A pair of them round a head `r` across whose middle is zero: `out` how far the cups stand off. */
function phones(m: RoomMaker, c: string, r = 0.262, cup = 0.1): void {
  m.part(
    c,
    (t) =>
      pipe(
        t,
        Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * 3.14159;
          return v(cos(a) * (r + 0.03), sin(a) * (r + 0.04), 0);
        }),
        cup * 0.24,
        6,
      ),
    shiny,
  );
  m.part(
    c,
    (t) => {
      for (const s of SIDES)
        pipe(t, [v(s * (r + cup * 0.1), -0.02, 0), v(s * (r + cup * 0.75), -0.02, 0)], [cup, cup * 0.8], 10);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of SIDES)
        pipe(t, [v(s * (r - cup * 0.25), -0.02, 0), v(s * (r + cup * 0.2), -0.02, 0)], cup * 0.92, 10);
    },
    matt,
  );
}

/** A note, growing out of nothing and going up. */
function notes(m: RoomMaker, y: number, c: readonly string[]): void {
  for (let i = 0; i < 4; i++)
    m.move({ k: 'ride', way: [((i % 2) - 0.5) * 0.7, 0.95, 0], every: 1.6, phase: i / 4 }, () =>
      appears(m, [0, y, 0], () =>
        m.part(
          c[i % c.length]!,
          (t) => {
            const x = (i - 1.5) * 0.14;
            ball(t, x, y, -0.1, 0.075, 0.8, 8, 5);
            rod(t, v(x + 0.06, y, -0.1), v(x + 0.06, y + 0.3, -0.1), 0.014, 4);
            if (i % 2)
              pipe(
                t,
                bend([x + 0.06, y + 0.3, -0.1], [x + 0.2, y + 0.24, -0.1], [x + 0.17, y + 0.12, -0.1], 3),
                0.016,
                4,
              );
            else {
              slab(t, x + 0.15, y + 0.26, -0.1, 0.2, 0.045, 0.03);
              rod(t, v(x + 0.24, y, -0.1), v(x + 0.24, y + 0.3, -0.1), 0.014, 4);
              ball(t, x + 0.18, y, -0.1, 0.075, 0.8, 8, 5);
            }
          },
          lit,
        ),
      ),
    );
}

const TUNES: { name: string; sound: RoomSound; c: string; glow: string; says: string[]; note?: number }[] = [
  {
    name: 'ballet',
    sound: 'musicbox',
    c: 'flamingo',
    glow: 'neonpink',
    says: ['(A small, sad swan.)', 'And one, and two, and don’t speak to me, and three.'],
  },
  {
    name: 'rock',
    sound: 'roar',
    c: 'coal',
    glow: 'flame',
    says: ['(WAAAAAAAAH.)', 'IT’S A LULLABY. HE’S GOT IT TOO LOUD.'],
  },
  {
    name: 'brass band',
    sound: 'brass',
    c: 'tomato',
    glow: 'neonyellow',
    says: ['(Oom-pah.)', 'He marched here. He’ll march home. There’s no stopping it.'],
  },
  {
    name: 'cha-cha-cha',
    sound: 'drum',
    c: 'marigold',
    glow: 'neonyellow',
    says: ['(Cha. Cha. Cha.)', 'It’s the shipping forecast. She can dance to anything.'],
  },
  {
    name: 'waltz with a mop',
    sound: 'piano',
    c: 'lagoon',
    glow: 'neonblue',
    says: ['(One two three, one two three.)', 'She leads. She’s a mop, but she leads.'],
  },
];

/** Somebody dancing, on a spot of their own: tap them, and hear it too. */
export const dancer = piece({
  id: 'in_i122_2_dancer',
  name: 'Somebody dancing',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { i: count('What to', 0, 0, 4) },
  build(o, m) {
    const me = TUNES[o.i]!;
    m.part(me.c, (t) => disc(t, 0, 0.014, 0, 0.72, 22), { ...flat, gloss: 0.2 });
    m.solidRound(0, 0, 0.3, 1.5);
    const every = [3.4, 0.55, 1.0, 0.9, 2.4][o.i]!;
    const step: Motion = (
      [
        { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.3 },
        { k: 'bob', way: [0, 0.07, 0], every },
        { k: 'bob', way: [0, 0.08, 0], every: every / 2 },
        { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every },
        { k: 'swing', axis: [0, 1, 0], at: [0, 0, -0.2], by: 0.8, every },
      ] as Motion[]
    )[o.i]!;
    m.toy({ name: me.name, kind: 'once', secs: 5, sound: me.sound, says: me.says }, () => {
      m.part(me.glow, (t) => hoop(t, 0, 0.02, 0, 0.72, 0.03, 26, 4), lit);
      m.lamp([0, 1.9, -0.4], me.glow, 1.4, 3);
      notes(m, 1.62, [me.glow, 'snow']);
      m.move(
        step,
        () =>
          bod(m, {
            ...(
              [
                // On one toe, arms in a ring over her head.
                {
                  shirt: 'icing',
                  cut: 'bun',
                  left: [166, 26],
                  right: [166, 26],
                  trousers: 'icing',
                  shoes: 'coral',
                },
                {
                  shirt: 'ink',
                  cut: 'long',
                  hair: HAIRS[4],
                  left: [150, 30],
                  right: [150, 30],
                  trousers: 'ink',
                  nods: { k: 'swing', axis: [1, 0, 0], at: [0, 1.02, 0], by: 0.45, every },
                },
                {
                  shirt: 'tomato',
                  cut: 'short',
                  left: [58, 4],
                  right: [58, 4],
                  trousers: 'navy',
                  waves: { arm: 'right', by: 0.5, every: every * 2 },
                },
                {
                  shirt: 'sunflower',
                  cut: 'curls',
                  hair: HAIRS[1],
                  left: [40, 50],
                  right: [130, 40],
                  trousers: 'teal',
                  waves: { arm: 'left', by: 0.6, every, side: true },
                },
                { shirt: 'snow', cut: 'short', hair: HAIRS[3], left: [84, 6], right: [84, 6], wear: 'apron' },
              ] as Parameters<typeof bod>[1][]
            )[o.i],
            skin: SKINTONES[(o.i * 5 + 2) % 6],
            head: () => phones(m, ['snow', 'tomato', 'sunflower', 'flamingo', 'plum'][o.i]!),
            body: () => {
              if (o.i === 0)
                m.part(
                  'icing',
                  (t) => {
                    warp(
                      t,
                      (q) => lathe(q, [p(0.2, 0.52), p(0.52, 0.5), p(0.5, 0.53), p(0.2, 0.58)], 16),
                      (x, y, z) => [x, y + 0.03 * sin(x * 22) * cos(z * 19), z],
                    );
                  },
                  { gloss: 0.1 },
                );
              if (o.i === 4) {
                m.part('wood', (t) => rod(t, v(0, 0.14, -0.38), v(0, 1.42, -0.38), 0.022, 5), satin);
                m.part(
                  'ivory',
                  (t) =>
                    around(9, (c, s) =>
                      pipe(
                        t,
                        [
                          v(0, 1.4, -0.38),
                          v(c * 0.12, 1.42, -0.38 + s * 0.12),
                          v(c * 0.17, 1.14, -0.38 + s * 0.17),
                        ],
                        0.028,
                        4,
                      ),
                    ),
                  matt,
                );
              }
            },
          }),
        false,
      );
    });
  },
});

/** The biggest pair, standing on its cups: they are sofas, and the bass is in the seats. */
export const biggest = piece({
  id: 'in_i122_2_biggest',
  name: 'Biggest headphones',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How wide', 4.6, 3, 6, 0.1), skin: skin('plum') },
  build(o, m) {
    const x = o.w / 2 - 0.75;
    m.toy(
      {
        name: 'biggest headphones',
        sound: 'disco',
        dusk: true,
        says: [
          'Sit in the left one for guitars. The right one’s all cymbals.',
          'You can hear Tuesday in these.',
          'They’re for a customer. We haven’t met him. We’ve heard him.',
        ],
      },
      () => {
        for (const s of SIDES)
          m.at({ at: [s * x, 0, 0], deg: s * -24 }, () => {
            m.move({ k: 'bob', way: [0, 0, -0.08], every: 0.5, phase: s * 0.25 + 0.25 }, () => {
              // A cup, facing the room: shell, ring of light, fat cushion, somewhere to sit in it.
              m.at({ at: [0, 0.98, 0], lean: -90 }, () => {
                m.part(
                  o.skin,
                  (t) =>
                    lathe(t, [p(0, -0.42), p(0.6, -0.42), p(0.92, -0.22), p(0.96, 0.02), p(0, 0.02)], 22),
                  shiny,
                );
                m.part('ink', (t) => hoop(t, 0, 0.14, 0, 0.72, 0.24, 22, 8), { gloss: 0.35 });
                m.part('slate', (t) => disc(t, 0, 0.06, 0, 0.55, 18), matt);
                m.part('neonpink', (t) => hoop(t, 0, 0.03, 0, 0.955, 0.035, 24, 5), lit);
              });
            });
          });
        m.lamp([-x, 1.3, -1.1], 'neonpink', 1.3, 3.6);
        m.lamp([x, 1.3, -1.1], 'neonblue', 1.3, 3.6);
      },
    );
    m.part(
      o.skin,
      (t) => {
        const arc = (k: number, y: number) =>
          Array.from({ length: 13 }, (_, i) => {
            const a = (i / 12) * 3.14159;
            return v(cos(a) * k, 1.7 + sin(a) * y, 0.16);
          });
        pipe(t, [v(x * 1.04, 1.0, 0.2), ...arc(x * 1.04, 1.7), v(-x * 1.04, 1.0, 0.2)], 0.1, 8);
      },
      shiny,
    );
    m.part(
      'white',
      (t) =>
        pipe(
          t,
          Array.from({ length: 9 }, (_, i) => {
            const a = 0.75 + (i / 8) * 1.64;
            return v(cos(a) * x * 1.0, 1.66 + sin(a) * 1.66, 0.16);
          }),
          [0.1, 0.19, 0.2, 0.2, 0.2, 0.2, 0.2, 0.19, 0.1],
          9,
        ),
      matt,
    );
    for (const s of SIDES) {
      m.at({ at: [s * x, 0, 0], deg: s * -24 }, () => {
        m.part(o.skin, (t) => bx(t, 0, 0, 0.18, 1.2, 0.18, 0.7, 0.05), shiny);
        m.solid(-0.85, 0.85, -0.12, 0.5, 1.9);
        m.place([0, 0.26, -0.32], 'rest', 'sit', 0);
      });
    }
  },
});

/** They do go on the outside. */
export const elephant = piece({
  id: 'in_i122_2_elephant',
  name: 'Elephant, having a fitting',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('steel') },
  build(o, m) {
    const c = o.skin;
    m.part(
      c,
      (t) => {
        pipe(t, [v(0, 0.42, 0.3), v(0, 0.75, 0.2), v(0, 1.35, 0.02)], [0.66, 0.72, 0.42], 14);
        for (const s of SIDES) {
          pipe(t, [v(s * 0.42, 0.34, -0.1), v(s * 0.5, 0.26, -0.72)], [0.26, 0.24], 10);
          pipe(
            t,
            [v(s * 0.48, 1.2, -0.12), v(s * 0.66, 0.85, -0.4), v(s * 0.5, 0.66, -0.66)],
            [0.18, 0.17, 0.16],
            8,
          );
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'icing',
      (t) => {
        for (const s of SIDES)
          for (const k of [-1, 0, 1])
            ball(t, s * 0.5 + k * 0.12, 0.3 + (k ? 0 : 0.03), -0.94, 0.055, 1, 6, 3);
      },
      satin,
    );
    m.solidRound(0, 0.05, 0.8, 2);
    m.toy(
      {
        name: 'elephant',
        kind: 'once',
        secs: 3,
        sound: 'toot',
        says: [
          'Bit tight over the ears. Bit tight under the ears.',
          'He says it’s very good. He says it’s ELEPHANT music.',
          'It’s his own voice. He can’t get enough.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.4, 0], by: 0.07, every: 0.75 }, () => {
          m.part(
            c,
            (t) => {
              ball(t, 0, 1.78, -0.1, 0.55, 0.95, 16, 9);
            },
            { gloss: 0.2 },
          );
          // The trunk, curling at the end with pleasure.
          m.part(
            c,
            (t) =>
              pipe(
                t,
                bend([0, 1.66, -0.55], [0, 0.9, -1.05], [0.32, 1.25, -1.22], 8),
                [0.2, 0.18, 0.16, 0.14, 0.13, 0.12, 0.11, 0.1, 0.11],
                9,
              ),
            { gloss: 0.2 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.23, 1.92, -0.57, 0.05, 1.3, 7, 4);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  [v(s * 0.22, 1.6, -0.55), v(s * 0.27, 1.42, -0.78), v(s * 0.24, 1.5, -0.95)],
                  [0.055, 0.045, 0.02],
                  6,
                );
            },
            shiny,
          );
          for (const s of SIDES)
            m.move({ k: 'swing', axis: [0, 1, 0], at: [s * 0.45, 1.8, 0], by: s * 0.22, every: 0.75 }, () => {
              m.part(
                `${c}+`,
                (t) =>
                  outward(t, (r) =>
                    warp(
                      r,
                      (q) => ball(q, 0, 0, 0, 1, 1, 12, 6),
                      (x, y, z) => [s * (0.92 + x * 0.46), 1.72 + y * 0.56, 0.05 + z * 0.07 + x * x * 0.1],
                    ),
                  ),
                { gloss: 0.15 },
              );
              m.part(
                'icing',
                (t) =>
                  outward(t, (r) =>
                    warp(
                      r,
                      (q) => ball(q, 0, 0, 0, 1, 1, 10, 5),
                      (x, y, z) => [s * (0.94 + x * 0.32), 1.7 + y * 0.4, -0.0 + z * 0.07],
                    ),
                  ),
                { gloss: 0.1 },
              );
            });
          // Over the lot.
          m.at({ at: [0, 1.86, -0.02] }, () => {
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) => {
                    const a = (i / 10) * 3.14159;
                    return v(cos(a) * 0.98, -0.05 + sin(a) * 0.72, 0);
                  }),
                  0.055,
                  7,
                );
                for (const s of SIDES)
                  pipe(t, [v(s * 0.86, -0.12, -0.14), v(s * 0.98, -0.12, -0.34)], [0.3, 0.24], 14);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES)
                  pipe(t, [v(s * 0.82, -0.12, -0.02), v(s * 0.87, -0.12, -0.16)], 0.28, 14);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of SIDES)
                  pipe(t, [v(s * 0.98, -0.12, -0.33), v(s * 0.985, -0.12, -0.355)], 0.11, 9);
              },
              satin,
            );
          });
        });
      },
    );
    m.place([-1.25, 0, -0.9], 'serve', 'serve', 230);
  },
});

/** She hasn't moved since nine. You would never know. */
export const librarian = piece({
  id: 'in_i122_2_librarian',
  name: 'Very quiet librarian',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.66, 0.74, -0.38, 0.38, 0.02);
        for (const s of SIDES) soft(t, s * 0.68 - 0.22, s * 0.68 + 0.22, 0, 0.68, -0.34, 0.34, 0.02);
        soft(t, -0.6, 0.6, 0.12, 0.66, -0.34, -0.28, 0.01);
      },
      { gloss: 0.4 },
    );
    m.solid(-0.95, 0.95, -0.38, 0.95, 0.76);
    m.at({ at: [0, 0.1, 0.62] }, () =>
      bod(m, {
        shirt: 'moss',
        skin: SKINTONES[2],
        hair: HAIRS[3],
        cut: 'bun',
        left: [76, -14],
        right: [76, -14],
        legs: false,
        body: () => {
          m.part('ivory', (t) => hoop(t, 0, 1.0, 0, 0.13, 0.04, 12, 5));
        },
        head: () => {
          phones(m, 'ink', 0.262, 0.12);
          m.part(
            'gold',
            (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, i) =>
                    v(s * 0.088 + cos((i / 8) * TAU) * 0.062, 0.03 + sin((i / 8) * TAU) * 0.05, -0.262),
                  ),
                  0.01,
                  4,
                );
              rod(t, v(-0.03, 0.04, -0.262), v(0.03, 0.04, -0.262), 0.01, 4);
            },
            shiny,
          );
        },
      }),
    );
    m.toy(
      {
        name: 'very quiet librarian',
        kind: 'once',
        secs: 4,
        sound: 'roar',
        says: [
          '(It’s the loudest thing you have ever heard.)',
          'Shh.',
          '“Volume” is what we call a book here. This is volume eleven.',
        ],
      },
      () => {
        // It is only the furniture that shows it.
        for (let i = 0; i < 6; i++)
          m.move(
            { k: 'bob', way: [0, 0.16 + (i % 3) * 0.06, 0], every: 0.25 + (i % 2) * 0.05, phase: 0 },
            () =>
              m.part(
                ['tomato', 'sunflower', 'lagoon', 'plum', 'coral', 'navy'][i]!,
                (t) => {
                  if (i < 4)
                    soft(t, 0.36, 0.8 - (i % 2) * 0.05, 0.74 + i * 0.09, 0.82 + i * 0.09, -0.24, 0.1, 0.015);
                  else soft(t, -0.82, -0.44, 0.74 + (i - 4) * 0.09, 0.82 + (i - 4) * 0.09, -0.2, 0.12, 0.015);
                },
                { gloss: 0.3 },
              ),
          );
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.22 }, () => {
          m.part(
            'snow',
            (t) => {
              drum(t, -0.6, -0.04, 0.92, 1.04, 0.07, 10, 0.01);
              pipe(t, bend([-0.67, 1.02, -0.04], [-0.76, 0.98, -0.04], [-0.67, 0.94, -0.04], 3), 0.014, 4);
            },
            shiny,
          );
        });
        for (let i = 0; i < 3; i++)
          appears(m, [0, 1.3, 0.6], () =>
            m.part(
              'neonyellow',
              (t) => {
                for (const s of SIDES) {
                  const r = 0.5 + i * 0.16;
                  pipe(
                    t,
                    [-0.6, -0.2, 0.2, 0.6].map((a) => v(s * r * cos(a), 1.38 + r * sin(a) * 0.8, 0.6)),
                    0.024,
                    4,
                  );
                }
              },
              lit,
            ),
          );
        m.lamp([0, 2, 0], 'neonyellow', 1.6, 3.5);
      },
    );
    m.part('snow', (t) => slab(t, 0, 0.742, -0.12, 0.42, 0.02, 0.3), matt);
    // A card, in case. It has a finger to its lips on it.
    m.at({ at: [-0.24, 0.74, -0.3], lean: 14 }, () => {
      m.part('snow', (t) => soft(t, -0.2, 0.2, 0, 0.26, -0.01, 0.02, 0.01));
      m.part(
        'ink',
        (t) => {
          rod(t, v(0, 0.07, -0.02), v(0, 0.2, -0.02), 0.02, 5);
          pipe(t, bend([-0.08, 0.12, -0.015], [0, 0.07, -0.015], [0.08, 0.12, -0.015], 3), 0.012, 4);
        },
        flat,
      );
    });
  },
});

/** For ears that end somewhere else. */
export const rabbit = piece({
  id: 'in_i122_2_rabbit',
  name: 'Rabbit, large',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('oat') },
  build(o, m) {
    const c = o.skin;
    m.toy(
      {
        name: 'rabbit',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: ['He can hear it perfectly. It’s us he can’t hear.', 'It’s a long way down to the volume.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.18, 0], every: 0.6 }, () => {
          m.part(
            c,
            (t) => {
              pipe(t, [v(0, 0.2, 0.14), v(0, 0.4, 0.04), v(0, 0.62, -0.02)], [0.26, 0.26, 0.16], 10);
              ball(t, 0, 0.84, -0.06, 0.22, 0.95, 12, 7);
              for (const s of SIDES) {
                ball(t, s * 0.15, 0.06, -0.16, 0.1, 0.6, 8, 4);
                pipe(
                  t,
                  [v(s * 0.1, 1.0, -0.02), v(s * 0.15, 1.3, 0), v(s * 0.17, 1.62, 0)],
                  [0.05, 0.075, 0.055],
                  7,
                );
              }
            },
            { gloss: 0.1 },
          );
          m.part(
            'icing',
            (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  [v(s * 0.11, 1.08, -0.05), v(s * 0.155, 1.3, -0.055), v(s * 0.17, 1.54, -0.045)],
                  [0.02, 0.04, 0.02],
                  5,
                );
              ball(t, 0, 0.81, -0.28, 0.028, 0.8, 6, 3);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.085, 0.89, -0.245, 0.03, 1.3, 7, 4);
            },
            shiny,
          );
          m.part('snow', (t) => ball(t, 0, 0.26, 0.4, 0.09, 1, 8, 5), matt);
          m.at({ at: [0, 1.68, 0] }, () => phones(m, 'lagoon', 0.24, 0.11));
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I122-2',
  name: 'Headphone works',
  w: 12.4,
  d: 7.6,
  h: 3.7,
  shape: 'cut',
  floor: 'carpet',
  paper: 'dots',
  paint: {
    wall: 'lagoon',
    wall2: 'verdigris',
    trim: 'white',
    floor: 'plum',
    floor2: 'plum',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  dim: 0.2,
  says: [
    'WHAT?',
    'It’s so peaceful here. WHAT?',
    'I’ve had the same song since March. I think it’s stuck. I think I am.',
    'No, I heard you. I liked mine better.',
    'Is that the bell? Is that the DRUMS?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.6, h: 2.3, c: 'plum' },
    { kind: 'window', wall: 'back', along: 0, w: 1.7, h: 1.7, up: 1.25, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: 0, w: 1.7, h: 1.4, up: 1.5, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i122_2_biggest', at: [0.4, 0, 2.85], o: { w: 4.7, skin: 'fuchsia' } },
    { p: 'in_i122_2_elephant', at: [-3.7, 0, 2.0], deg: -20 },
    { p: 'in_i122_2_librarian', at: [4.6, 0, 1.0], deg: 48 },
    { p: 'in_i122_2_dancer', at: [2.6, 0, -0.5], deg: 14, o: { i: 0 } },
    { p: 'in_i122_2_dancer', at: [0.8, 0, 0.45], deg: 0, o: { i: 1 } },
    { p: 'in_i122_2_dancer', at: [-1.2, 0, -0.1], deg: 20, o: { i: 2 } },
    { p: 'in_i122_2_dancer', at: [1.4, 0, -2.2], deg: -14, o: { i: 3 } },
    { p: 'in_i122_2_dancer', at: [-2.4, 0, -1.9], deg: 24, o: { i: 4 } },
    { p: 'in_i122_2_rabbit', at: [4.4, 0, -1.7], deg: 30 },
    {
      p: 'in_belt',
      at: [-5.3, 0, -0.8],
      deg: 90,
      o: { w: 3.4, of: 'headphones', n: 5, skin: 'three', big: 2.4 },
    },
    { p: 'in_doormat', at: [-0.4, 0, -3.4], o: { w: 1.4 } },
    { p: 'in_w2_lamp', at: [-3.4, 0, -0.4], o: { drop: 0.9, skin: 'white' } },
    { p: 'in_w2_lamp', at: [1.7, 0, -1.0], o: { drop: 0.9, skin: 'white', power: 1.2 } },
  ],
};
export default room;
