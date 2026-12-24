import { count, piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  drum,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  soft,
  v,
} from '../../../../inside/shapes';
import { cog } from '../../../kit/shelves/insideWork';
import {
  appears,
  around,
  beltOf,
  chip,
  flat,
  lit,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  splat,
} from './_works-two';

/** The robot works: the one being made holds the spanner, and the last ones off the belt are still learning to wave. */

/** A small robot, 0.9 m, facing −z. `arm`: made at each shoulder, for whoever wants to move them. */
function robot(
  m: RoomMaker,
  c: string,
  o: { eyes?: string; arms?: (s: 1 | -1) => void; head?: () => void; legs?: boolean; mouth?: boolean } = {},
): void {
  m.part(
    c,
    (t) => {
      soft(t, -0.19, 0.19, 0.24, 0.6, -0.14, 0.14, 0.05);
      soft(t, -0.21, 0.21, 0.66, 0.98, -0.17, 0.15, 0.06);
    },
    shiny,
  );
  m.part(
    'steel',
    (t) => {
      drum(t, 0, 0, 0.58, 0.68, 0.07, 8, 0);
      if (o.legs !== false)
        for (const s of SIDES) {
          rod(t, v(s * 0.1, 0.26, 0), v(s * 0.1, 0.06, 0), 0.04, 6);
          soft(t, s * 0.1 - 0.07, s * 0.1 + 0.07, 0, 0.08, -0.13, 0.07, 0.025, true);
        }
      rod(t, v(0, 0.98, 0), v(0, 1.1, 0), 0.012, 4);
    },
    satin,
  );
  m.part('ink', (t) => soft(t, -0.16, 0.16, 0.72, 0.92, -0.185, -0.15, 0.03), shiny);
  m.part(
    o.eyes ?? 'neonblue',
    (t) => {
      for (const s of SIDES) ball(t, s * 0.075, 0.84, -0.185, 0.034, 1, 7, 4);
      if (o.mouth !== false)
        pipe(t, bend([-0.05, 0.775, -0.19], [0, 0.745, -0.19], [0.05, 0.775, -0.19], 3), 0.009, 4);
    },
    lit,
  );
  m.part('poppy', (t) => ball(t, 0, 1.12, 0, 0.035, 1, 7, 4), { glow: 0.6, casts: false });
  m.part('snow', (t) => chip(t, 0, 0.36, -0.145, 0.2, 0.14));
  for (const s of SIDES)
    if (o.arms) m.at({ at: [s * 0.21, 0.54, 0] }, () => o.arms!(s));
    else
      m.part(
        'steel',
        (t) => pipe(t, [v(s * 0.2, 0.54, 0), v(s * 0.29, 0.42, 0), v(s * 0.27, 0.28, -0.03)], 0.034, 5),
        satin,
      );
  o.head?.();
}
/** An arm from its shoulder, down, with a claw. */
const claw = (m: RoomMaker, l = 0.3): void =>
  m.part(
    'steel',
    (t) => {
      rod(t, v(0, 0, 0), v(0, -l, 0), 0.034, 5);
      for (const s of SIDES)
        pipe(t, [v(0, -l, 0), v(s * 0.06, -l - 0.05, 0), v(s * 0.03, -l - 0.12, 0)], 0.018, 4);
    },
    satin,
  );

/** As tall as the hall, sitting down, and making itself. */
export const giantRobot = piece({
  id: 'in_i122_giant',
  name: 'Robot, nearly finished',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('white'), limb: skin('marigold', 'Limbs') },
  build(o, m) {
    // What it sits on.
    m.part(
      'larch',
      (t) => {
        soft(t, -0.95, 0.95, 0, 0.72, -0.25, 0.75, 0.04, true);
      },
      { gloss: 0.2 },
    );
    m.part('larch-', (t) => {
      for (const y of [0.18, 0.42]) slab(t, 0, y, -0.255, 1.9, 0.05, 0.03);
    });
    m.solid(-1.05, 1.05, -0.55, 0.8, 3);
    m.toy(
      {
        name: 'nearly finished robot',
        kind: 'once',
        secs: 5,
        sound: 'clunk',
        says: [
          '“Hold still.” “I AM holding still. It is my hand that is moving.”',
          'He’s very quick. He did his own second leg in his lunch hour.',
          'Heart first, then the rest. It goes easier.',
          'He started with the hand that holds the spanner.',
        ],
      },
      () => {
        // The body, with its door open.
        m.part(
          o.skin,
          (t) => {
            for (const s of SIDES) soft(t, s * 0.68 - 0.14, s * 0.68 + 0.14, 0.72, 2.12, -0.45, 0.45, 0.08);
            soft(t, -0.82, 0.82, 1.92, 2.2, -0.45, 0.45, 0.08);
            soft(t, -0.82, 0.82, 0.7, 0.96, -0.45, 0.45, 0.08);
            soft(t, -0.6, 0.6, 0.8, 2.1, 0.3, 0.44, 0.03);
          },
          shiny,
        );
        m.part('navy', (t) => slab(t, 0, 0.94, 0.27, 1.1, 1.0, 0.04));
        // (The door, folded back.)
        m.part(o.skin, (t) => soft(t, 0.82, 1.62, 0.98, 1.92, -0.52, -0.44, 0.03), shiny);
        m.part(
          'metal',
          (t) => {
            for (const [x, y] of [
              [0.96, 1.1],
              [1.48, 1.1],
              [0.96, 1.8],
              [1.48, 1.8],
            ] as const)
              plate(t, x, y, -0.52, 0.035, 0.02, 7);
          },
          shiny,
        );
        m.at({ at: [-0.3, 1.24, 0.12] }, () =>
          m.move(
            { k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.12 },
            () => cog(m, 'brass', 0.21, 9, 0.05),
            false,
          ),
        );
        m.at({ at: [-0.36, 1.68, 0.12] }, () =>
          m.move(
            { k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: -0.17 },
            () => cog(m, 'copper', 0.15, 7, 0.05),
            false,
          ),
        );
        m.move(
          { k: 'flicker', at: [0.2, 1.42, 0], by: 0.12, rate: 0.55 },
          () =>
            m.part('poppy', (t) => board(t, heart(0.52, 0.2, 1.43), -0.1, 0.2, 0.05), {
              glow: 0.45,
              gloss: 1,
            }),
          false,
        );
        m.part(
          'tomato',
          (t) => {
            pipe(t, bend([0.1, 1.68, 0], [-0.05, 1.95, 0.05], [-0.2, 1.88, 0.2], 4), 0.03, 5);
            pipe(t, bend([0.3, 1.66, 0], [0.5, 1.9, 0], [0.5, 1.5, 0.2], 4), 0.03, 5);
          },
          shiny,
        );
        // The head turns to look at what the hand does.
        m.move(
          { k: 'swing', axis: [0, 1, 0], at: [0, 2.3, 0], by: 0.16, every: 5 },
          () => {
            m.part(
              'steel',
              (t) => {
                for (let i = 0; i < 3; i++) hoop(t, 0, 2.22 + i * 0.06, 0, 0.2, 0.04, 12, 5);
                rod(t, v(0, 3.2, 0), v(0, 3.46, 0), 0.03, 5);
              },
              satin,
            );
            m.part(o.skin, (t) => soft(t, -0.62, 0.62, 2.38, 3.22, -0.46, 0.4, 0.12), shiny);
            m.part(
              o.limb,
              (t) => {
                for (const s of SIDES) pipe(t, [v(s * 0.6, 2.8, 0), v(s * 0.76, 2.8, 0)], [0.17, 0.13], 10);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) plate(t, s * 0.28, 2.88, -0.44, 0.2, 0.05, 16);
                soft(t, -0.3, 0.3, 2.48, 2.62, -0.49, -0.44, 0.02);
              },
              shiny,
            );
            m.part(
              'neonyellow',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.28 + 0.03, 2.87, -0.47, 0.13, 1, 11, 6);
              },
              { glow: 0.9, casts: false },
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 5; i++) chip(t, -0.22 + i * 0.11, 2.5, -0.496, 0.075, 0.1);
              },
              { glow: 0.4, casts: false },
            );
            m.part('poppy', (t) => ball(t, 0, 3.52, 0, 0.1, 1, 9, 5), { glow: 0.8, casts: false });
            m.lamp([0, 2.8, -1.1], 'neonyellow', 1.5, 4.2);
          },
          false,
        );
        // The arm with the spanner, tightening the other shoulder's nut.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.9, 2.05, -0.2], by: 0.1, every: 0.7 }, () => {
          m.part(
            o.limb,
            (t) => {
              ball(t, -0.92, 2.0, 0, 0.22, 1, 11, 6);
              pipe(
                t,
                bend([-0.95, 1.95, -0.05], [-1.35, 1.25, -0.75], [-0.62, 1.32, -0.95], 7),
                [0.12, 0.12, 0.11, 0.1, 0.1, 0.1, 0.12, 0.13],
                8,
              );
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) => {
              rod(t, v(-0.75, 1.24, -1.0), v(0.36, 1.98, -0.72), 0.05, 6);
              pipe(t, [v(0.48, 1.88, -0.7), v(0.36, 1.98, -0.72), v(0.38, 2.12, -0.7)], 0.05, 6);
            },
            shiny,
          );
        });
        m.part('brass', (t) => board(t, round(6, 0.13, 0.52, 2.06), -0.6, 0.15, 0.02), shiny);
      },
    );
    // The arm that has been done, resting; the leg that has, too. The other's in the sock.
    m.part(
      o.limb,
      (t) => {
        ball(t, 0.92, 2.0, 0, 0.22, 1, 11, 6);
        pipe(t, [v(0.95, 1.95, 0), v(1.2, 1.3, -0.1), v(1.0, 0.92, -0.55)], [0.12, 0.11, 0.12], 8);
        pipe(t, [v(0.4, 0.86, -0.4), v(0.46, 0.86, -1.0), v(0.46, 0.16, -1.1)], [0.15, 0.15, 0.13], 9);
        ball(t, 1.0, 0.9, -0.6, 0.16, 1, 9, 5);
      },
      shiny,
    );
    m.part(o.skin, (t) => soft(t, 0.24, 0.7, 0, 0.26, -1.5, -0.9, 0.07, true), shiny);
    m.part(
      'steel',
      (t) => {
        pipe(t, [v(-0.42, 0.86, -0.4), v(-0.42, 0.86, -0.56)], 0.13, 9);
        for (const k of [-1, 0, 1])
          pipe(
            t,
            bend(
              [-0.42 + k * 0.05, 0.86, -0.55],
              [-0.42 + k * 0.1, 0.8, -0.8],
              [-0.42 + k * 0.12, 0.62, -0.74],
              3,
            ),
            0.014,
            4,
          );
      },
      satin,
    );
    m.solid(0.2, 0.75, -1.5, -0.5, 1);
    m.place([-1.25, 0, -1.15], 'work', 'work', 200);
  },
});

/** The other leg, waiting its turn, dressed. */
export const leg = piece({
  id: 'in_i122_leg',
  name: 'The other leg',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.toy(
      {
        name: 'other leg',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'It’s got cold feet. Foot.',
          'It tapped along all morning.',
          'It knows the way. It’ll join him later.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.5 }, () => {
          m.part('white', (t) => soft(t, -0.23, 0.23, 0, 0.26, -0.42, 0.18, 0.07, true), shiny);
          for (let i = 0; i < 5; i++)
            m.part(
              i % 2 ? 'snow' : 'tomato',
              (t) =>
                lathe(t, [p(0.2, 0.18 + i * 0.11), p(0.215, 0.235 + i * 0.11), p(0.2, 0.29 + i * 0.11)], 12),
              { gloss: 0 },
            );
          m.part(
            o.skin,
            (t) => {
              drum(t, 0, 0, 0.66, 1.05, 0.14, 11, 0.03);
              ball(t, 0, 1.08, 0, 0.17, 1, 11, 6);
            },
            shiny,
          );
          m.part(
            'steel',
            (t) => {
              for (const k of [-1, 0, 1])
                pipe(t, bend([k * 0.05, 1.2, 0], [k * 0.12, 1.42, 0], [k * 0.2, 1.36, -0.05], 3), 0.014, 4);
            },
            satin,
          );
        }),
    );
  },
});

/** Straight off the belt, and learning. The wave gets to the last one in the end. */
export const wavers = piece({
  id: 'in_i122_wavers',
  name: 'Learning to wave',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 6, 3, 8) },
  build(o, m) {
    const cs = ['tomato', 'sunflower', 'lagoon', 'flamingo', 'meadow', 'plum', 'coral', 'sky'];
    const step = 0.95;
    const w = o.n * step;
    m.part('snow', (t) => soft(t, -w / 2, w / 2, 0, 0.26, -0.36, 0.36, 0.04, true), { gloss: 0.5 });
    m.part('marigold', (t) => slab(t, 0, 0.17, -0.365, w - 0.1, 0.05, 0.02), shiny);
    m.toy(
      {
        name: 'learning to wave',
        on: true,
        sound: 'beep',
        says: [
          'Hello. Hello. Hello. Hello. Hello. … Hello.',
          'The last one’s thinking about it.',
          'Not at ME. At the DOOR. Oh, lovely.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const last = i === o.n - 1;
          m.at({ at: [w / 2 - (i + 0.5) * step, 0.26, 0], scale: 1.25 }, () =>
            robot(m, cs[i % 8]!, {
              eyes: last ? 'neonpink' : 'neonblue',
              arms: (s) => {
                if (s < 0) m.at({ tip: s * 14 }, () => claw(m));
                else
                  m.move(
                    {
                      k: 'swing',
                      axis: [0, 0, 1],
                      at: [0, 0, 0],
                      by: 0.62,
                      every: 2.6,
                      phase: -i * (last ? 0.15 : 0.11),
                    },
                    () => m.at({ tip: 128 }, () => claw(m, 0.34)),
                  );
              },
            }),
          );
        }
      },
    );
    m.solid(-w / 2, w / 2, -0.36, 0.36, 1.5);
    m.place([w * 0.18, 0, -1.0], 'teach', 'stand', 180);
  },
});

/** Ten minutes, twice a day. They are four hours old. */
export const playtime = piece({
  id: 'in_i122_playtime',
  name: 'Playtime',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 4, 3, 6) },
  build(o, m) {
    m.part('sunflower', (t) => hoop(t, 0, 0.022, 0, 1.15, 0.035, 30, 4), flat);
    // They are going round the oil. They get some after.
    m.part('teal', (t) => drum(t, 0, 0, 0, 0.36, 0.2, 14, 0.02), shiny);
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0.1, 0.25, 0.204, 14, 0);
        drum(t, 0.06, 0, 0.36, 0.44, 0.05, 8, 0.01);
      },
      satin,
    );
    m.solidRound(0, 0, 0.2, 0.45);
    m.toy(
      {
        name: 'playtime',
        on: true,
        sound: 'musicbox',
        says: [
          'Ring-a-ring o’ rivets…',
          '…A-tishoo, a-tishoo, we all REBOOT!',
          'They’re four hours old. They grow up so fast.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
          for (let i = 0; i < o.n; i++)
            m.at({ deg: (i * 360) / o.n }, () =>
              m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.62, phase: (i % 2) * 0.5 }, () =>
                m.at({ at: [0, 0, 0.82], scale: 0.82 }, () =>
                  robot(m, ['coral', 'lagoon', 'sunflower', 'plum', 'meadow', 'tomato'][i]!, {
                    eyes: 'neongreen',
                    arms: (s) => m.at({ tip: s * 82, lean: 12 }, () => claw(m, 0.3)),
                  }),
                ),
              ),
            );
        }),
    );
  },
});

/** It has left lifting. It does flowers now. */
export const gardener = piece({
  id: 'in_i122_gardener',
  name: 'Retired from lifting',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('meadow') },
  build(o, m) {
    m.part(
      'terracotta',
      (t) => {
        lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.32), p(0.22, 0.32), p(0, 0.26)], 12, -0.55, -0.1);
      },
      { gloss: 0.2 },
    );
    m.part('leaf', (t) => {
      rod(t, v(-0.55, 0.26, -0.1), v(-0.52, 0.86, -0.1), 0.025, 5);
      for (const s of SIDES)
        board(
          t,
          [p(-0.54, 0.45), p(-0.54 + s * 0.14, 0.6), p(-0.54 + s * 0.24, 0.62), p(-0.54 + s * 0.14, 0.48)],
          -0.12,
          0.03,
        );
    });
    m.toy(
      {
        name: 'gardening robot',
        kind: 'once',
        secs: 3,
        sound: 'water',
        says: [
          'I have lifted enough.',
          'This is Brian. He photosynthesises.',
          'One petal. It took all spring. Look at it.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.52, 0.3, -0.1], by: 0.12, every: 1.5 }, () => {
          m.part(
            'flamingo',
            (t) => around(6, (c, s) => ball(t, -0.52 + c * 0.12, 0.92 + s * 0.12, -0.12, 0.075, 1, 7, 4)),
            { gloss: 0.3 },
          );
          m.part('sunflower', (t) => ball(t, -0.52, 0.92, -0.17, 0.085, 1, 8, 5));
        });
        m.at({ deg: 26 }, () =>
          robot(m, o.skin, {
            eyes: 'neongreen',
            head: () => {
              // A straw hat, for the sun it doesn't feel.
              m.part(
                'waffle',
                (t) => {
                  drum(t, 0, 0, 0.97, 1.0, 0.34, 16, 0.01);
                  drum(t, 0, 0, 0.99, 1.15, 0.18, 12, 0.03);
                },
                { gloss: 0.1 },
              );
              m.part('tomato', (t) => lathe(t, [p(0.185, 1.0), p(0.187, 1.05)], 12));
            },
            arms: (s) =>
              m.at({ lean: s < 0 ? 62 : 8, tip: s * 10 }, () => {
                claw(m);
                if (s < 0)
                  m.at({ at: [0, -0.4, -0.02], lean: -62 }, () =>
                    m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.35, every: 1.5 }, () =>
                      m.part(
                        'teal',
                        (t) => {
                          drum(t, 0, 0, -0.2, 0.02, 0.1, 10, 0.02);
                          pipe(
                            t,
                            [v(0, -0.12, -0.08), v(0, 0.02, -0.26), v(0, 0.02, -0.3)],
                            [0.025, 0.02, 0.045],
                            6,
                          );
                        },
                        shiny,
                      ),
                    ),
                  );
              }),
          }),
        );
      },
    );
  },
});

/** Every robot's best friend, on its paper. It hasn't made it to the garden. */
export const robotDog = piece({
  id: 'in_i122_dog',
  name: 'Robot dog',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part('snow', (t) => m.at({}, () => slab(t, 0.12, 0.004, 0.1, 1.6, 0.012, 1.25)), {
      gloss: 0,
      casts: false,
    });
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < 5; i++)
          for (const x of [-0.18, 0.4]) slab(t, x, 0.016, -0.16 + i * 0.13, 0.42, 0.002, 0.03);
      },
      { casts: false },
    );
    m.toy(
      {
        name: 'robot dog',
        kind: 'once',
        secs: 3,
        sound: 'woof',
        says: [
          'Beep. (That’s woof.)',
          'Who’s a good unit? WHO’S a good unit?',
          'It’s only oil. He’s only four weeks old. He’s sorry.',
        ],
      },
      () => {
        m.part('coal', (t) => splat(t, 0.52, 0.026, 0.28, 0.24, 2, 18), { gloss: 1, casts: false });
        appears(m, [0.52, 0.03, 0.28], () =>
          m.part('coal', (t) => splat(t, 0.52, 0.03, 0.28, 0.4, 2, 18), { gloss: 1, casts: false }),
        );
        m.at({ deg: 24, scale: 1.3 }, () => {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () => {
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.16, 0.16, 0.24, 0.5, -0.28, 0.3, 0.06);
                soft(t, -0.17, 0.17, 0.48, 0.8, -0.52, -0.2, 0.06);
                for (const s of SIDES) soft(t, s * 0.2 - 0.04, s * 0.2 + 0.04, 0.5, 0.78, -0.42, -0.3, 0.025);
              },
              shiny,
            );
            m.part('snow', (t) => soft(t, -0.1, 0.1, 0.5, 0.63, -0.66, -0.5, 0.03), shiny);
            m.part(
              'steel',
              (t) => {
                for (const s of SIDES)
                  for (const z of [-0.18, 0.22]) rod(t, v(s * 0.11, 0.26, z), v(s * 0.11, 0, z), 0.035, 6);
              },
              satin,
            );
            m.part('ink', (t) => ball(t, 0, 0.62, -0.67, 0.035, 1, 7, 4), shiny);
            m.part(
              'neonyellow',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.075, 0.69, -0.52, 0.035, 1, 7, 4);
              },
              lit,
            );
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.46, 0.3], by: 0.7, every: 0.4 }, () => {
              m.part('steel', (t) => rod(t, v(0, 0.46, 0.28), v(0, 0.74, 0.44), 0.016, 5), satin);
              m.part('poppy', (t) => ball(t, 0, 0.76, 0.45, 0.045, 1, 7, 4), { glow: 0.5, casts: false });
            });
          });
        });
      },
    );
  },
});

/** Heads, on their way to bodies. One of them is a toaster. */
export const heads = piece({
  id: 'in_i122_heads',
  name: 'Belt of heads',
  shelf: 'work',
  zero: 'middle',
  params: {},
  build(_, m) {
    beltOf(
      m,
      {
        w: 5,
        n: 6,
        slow: 14,
        skin: 'marigold',
        legs: 'steel',
        name: 'belt of heads',
        says: [
          'That one’s a toaster. Don’t tell him. He’s so happy.',
          'They chat. It’s all heads, no news.',
          'Left ear, right ear, left ear, right ear, hat.',
        ],
      },
      (i) => {
        if (i === 3) {
          m.part('chrome', (t) => soft(t, -0.22, 0.22, 0, 0.3, -0.13, 0.13, 0.07), shiny);
          m.part('toast', (t) => {
            for (const z of [-0.05, 0.05]) soft(t, -0.13, 0.13, 0.2, 0.42, z - 0.02, z + 0.02, 0.015);
          });
          m.part(
            'neongreen',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.08, 0.17, -0.135, 0.03, 1, 7, 4);
            },
            lit,
          );
          return;
        }
        const c = ['tomato', 'sky', 'sunflower', '', 'flamingo', 'meadow'][i]!;
        m.part(
          c,
          (t) => {
            if (i % 2) ball(t, 0, 0.2, 0, 0.21, 0.95, 11, 7);
            else soft(t, -0.21, 0.21, 0.02, 0.38, -0.16, 0.16, 0.06);
            for (const s of SIDES) drum(t, s * 0.22, 0, 0.14, 0.26, 0.05, 7, 0.01);
          },
          shiny,
        );
        m.part('steel', (t) => rod(t, v(0, 0.36, 0), v(0, 0.52, 0), 0.012, 4));
        m.part(
          'snow',
          (t) => {
            for (const s of SIDES) ball(t, s * 0.08, 0.24, i % 2 ? -0.18 : -0.15, 0.055, 1, 8, 5);
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of SIDES)
              ball(t, s * 0.08 + (i % 3) * 0.012 - 0.012, 0.24, i % 2 ? -0.225 : -0.195, 0.025, 1, 6, 4);
            pipe(
              t,
              bend(
                [-0.06, 0.12, i % 2 ? -0.2 : -0.165],
                [0, 0.07 + (i % 3) * 0.02, i % 2 ? -0.2 : -0.165],
                [0.06, 0.12, i % 2 ? -0.2 : -0.165],
                3,
              ),
              0.012,
              4,
            );
          },
          shiny,
        );
        m.part('neonyellow', (t) => ball(t, 0, 0.54, 0, 0.035, 1, 7, 4), lit);
      },
    );
    m.place([1.2, 0, 0.72], 'work', 'work', 0);
    m.place([-1.2, 0, 0.72], 'work', 'work', 0);
  },
});

/** Hearts, in every size. They only need the one. */
export const hearts = piece({
  id: 'in_i122_hearts',
  name: 'Cupboard of hearts',
  shelf: 'storage',
  zero: 'wall',
  params: { skin: skin('white') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        slab(t, 0, 0, -0.02, 1.9, 1.5, 0.04);
        for (let i = 0; i < 4; i++) slab(t, -0.93 + i * 0.62, 0, -0.14, 0.05, 1.5, 0.24);
        for (let k = 0; k < 4; k++) slab(t, 0, k * 0.485, -0.14, 1.9, 0.045, 0.24);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'hearts',
        dusk: true,
        sound: 'pop',
        says: ['Large, medium, soft.', 'Never the last one in the box. That one’s ours.'],
      },
      () => {
        for (let i = 0; i < 9; i++)
          m.move(
            {
              k: 'flicker',
              at: [-0.62 + (i % 3) * 0.62, 0.27 + Math.floor(i / 3) * 0.485, -0.14],
              by: 0.09,
              rate: 0.45 + (i % 4) * 0.08,
            },
            () =>
              m.part(
                ['poppy', 'flamingo', 'tomato'][(i * 2) % 3]!,
                (t) =>
                  board(
                    t,
                    heart(0.26 + (i % 3) * 0.06, -0.62 + (i % 3) * 0.62, 0.27 + Math.floor(i / 3) * 0.485),
                    -0.19,
                    0.1,
                    0.03,
                  ),
                { glow: 0.55, gloss: 1 },
              ),
            false,
          );
        m.lamp([0, 0.8, -0.8], 'neonpink', 1.0, 3);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I122',
  name: 'Robot works',
  w: 12.6,
  d: 7.4,
  h: 3.8,
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'periwinkle',
    wall2: 'navy',
    trim: 'white',
    floor: 'apricot',
    floor2: 'larch',
    one: 'marigold',
    two: 'sunflower',
    three: 'lagoon',
  },
  says: [
    'We make them with hearts. It isn’t in the drawings.',
    'I asked one to pass the salt. It has passed the salt, the pepper and the table.',
    'I’m the only one here who needs lunch.',
    'They all want to be tall.',
    'That one said good morning. At last.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'marigold' },
    { kind: 'window', wall: 'back', along: 4.1, w: 2, h: 1.4, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 1.7, w: 1.2, h: 1.4, up: 1.9 },
    { kind: 'window', wall: 'left', along: 0.8, w: 1.9, h: 1.2, up: 1.95, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i122_giant', at: [0.9, 0, 2.5], deg: 8 },
    { p: 'in_i122_leg', at: [-1.0, 0, 1.55], deg: 20 },
    { p: 'in_i122_heads', at: [-3.6, 0, 2.55] },
    { p: 'in_i122_wavers', at: [5.65, 0, 0.35], deg: 90, o: { n: 6 } },
    { p: 'in_i122_hearts', wall: ['back', -3.9, 1.3] },
    { p: 'in_i122_playtime', at: [0.75, 0, -1.35] },
    { p: 'in_i122_gardener', at: [3.4, 0, -2.2], deg: 16 },
    { p: 'in_i122_dog', at: [-2.4, 0, -1.5] },
    { p: 'in_desk', at: [-4.9, 0, -0.5], deg: 62, o: { on: 'plans', skin: 'three', seat: 'one' } },
    { p: 'in_w2_lunch', at: [-4.6, 0, -2.5], deg: -14, o: { skin: 'three' } },
    { p: 'in_w2_lamp', at: [-3.0, 0, 0.4], o: { drop: 0.9, skin: 'marigold' } },
    { p: 'in_w2_lamp', at: [3.9, 0, -0.6], o: { drop: 0.9, skin: 'marigold' } },
    { p: 'in_doormat', at: [0, 0, -3.35], o: { w: 1.4 } },
  ],
};
export default room;
