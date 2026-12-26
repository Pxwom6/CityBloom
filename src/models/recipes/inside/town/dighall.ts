import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v, type Tris, type V3 } from '../../../../inside/shapes';
import { atan2 } from '../../../maths';
import { bx, disc, eyes, half, lit, ring, shiny } from './_town';

/**
 * The hall over the dig (docs/plans/the-dig.md): forty gnomes in ranks, as they stood under the hill, and their
 * general. They only move when nobody looks, and in here there is a switch for the light.
 */

const matt = { gloss: 0 };
const HATS = ['tomato', 'poppy', 'tomato', 'coral', 'poppy', 'blue', 'tomato', 'leaf', 'poppy', 'sunflower'];
const COATS = ['blue', 'leaf', 'sunflower', 'plum', 'teal', 'flamingo', 'navy', 'umber', 'verdigris'];
const BEARDS = ['snow', 'snow', 'silver', 'snow', 'ginger', 'umber', 'snow'];

/** One of them, a little shorter than who comes to look, his feet at 0, facing −z. */
function body(m: RoomMaker, coat: string, beard: string, near: boolean): void {
  m.part(
    coat,
    (t) => {
      lathe(
        t,
        [p(0, 0.05), p(0.25, 0.06), p(0.31, 0.26), p(0.24, 0.6), p(0.13, 0.8), p(0, 0.8)],
        near ? 9 : 7,
      );
      if (near)
        for (const s of [-1, 1])
          pipe(
            t,
            [v(s * 0.2, 0.66, 0), v(s * 0.36, 0.5, -0.06), v(s * 0.22, 0.4, -0.27)],
            [0.08, 0.085, 0.07],
            5,
          );
    },
    matt,
  );
  m.part('salmon', (t) => {
    lathe(t, [p(0, 0.76), p(0.19, 0.8), p(0.21, 0.94), p(0.19, 1.04), p(0, 1.04)], 7);
    ball(t, 0, 0.9, -0.24, 0.07, 0.9, 6, 4);
  });
  m.part(beard, (t) => lathe(t, [p(0, 0.34), p(0.12, 0.52), p(0.2, 0.8), p(0.16, 0.92), p(0, 0.92)], 6, 0, -0.1), matt); // prettier-ignore
  if (near)
    m.part('cocoa', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.13, 0.07, -0.13, 0.12, 0.65, 6, 4);
    });
}
const hat = (t: Tris, k = 1, n = 8): void =>
  lathe(
    t,
    [p(0, 1), p(0.27, 1), p(0.28, 1.05), p(0.13, 1 + 0.4 * k), p(0.02, 1 + 0.76 * k), p(0, 1 + 0.76 * k)],
    n,
  );

/** Where each stands: five ranks of them, each a step higher than the one before it. */
const RANKS = [8, 9, 9, 8, 6];
const ARMY = RANKS.flatMap((n, row) =>
  Array.from({ length: n }, (_, k) => ({
    x: ((n - 1) / 2 - k) * 0.98,
    y: row * 0.3,
    z: 0.35 + row * 0.8,
    row,
    k,
  })),
);
/** Where the switch is, and whoever has just put the light out. */
const SWITCH = { x: -2.35, z: -1.75 } as const;
const YOU = { x: -2.35, z: -2.6 } as const;

/** What some of them get up to in the dark (by rank and place): the rest just turn to look at whoever is at the switch. */
const PRANKS: Record<string, { to: V3; turn?: number; flat?: boolean }> = {
  // Four of them come up behind the switch, on tiptoe.
  '0:5': { to: [-2.95, 0, -1.05] },
  '0:6': { to: [-1.6, 0, -1.0] },
  '1:7': { to: [-3.6, 0, -1.65] },
  '1:6': { to: [-1.05, 0, -1.75] },
  // One lies down for a moment, one stands on his neighbour's hat, and one looks at the wall.
  '0:1': { to: [2.95, 0, -0.55], flat: true },
  '2:4': { to: [0, 2.0, 1.95] },
  '4:2': { to: [0.49, 1.2, 3.55], turn: 0 },
};

/** The turn that has one who looks at −z look along (dx, dz). */
const turnTo = (dx: number, dz: number): number => atan2(-dx, -dz);

export const army = piece({
  id: 'in_dighall_army',
  name: 'Forty gnomes, and their general',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { steps: skin('sand') },
  build(o, m) {
    // The steps they stand on, of the earth they came out of.
    m.part(
      o.steps,
      (t) => {
        for (let row = 1; row < RANKS.length; row++) {
          const wide = ((RANKS[row]! - 1) / 2) * 0.98 + 0.5;
          soft(t, -wide, wide, 0, row * 0.3, 0.35 + row * 0.8 - 0.4, 0.35 + row * 0.8 + 0.42, 0.04);
        }
      },
      matt,
    );
    RANKS.forEach((n, row) => {
      const wide = ((n - 1) / 2) * 0.98 + 0.45;
      m.solid(-wide, wide, 0.35 + row * 0.8 - 0.35, 0.35 + row * 0.8 + 0.45, 1.5 + row * 0.3);
    });

    // The switch: a post, a lever as long as an arm, and a lamp over it to find it by.
    const { x, z } = SWITCH;
    m.solidRound(x, z, 0.22, 1.3);
    m.part('gunmetal', (t) => {
      drum(t, x, z, 0, 0.06, 0.24, 14, 0.02);
      pipe(t, [v(x, 0.05, z), v(x, 0.95, z)], 0.06, 9);
    }, half); // prettier-ignore
    m.part('brass', (t) => soft(t, x - 0.17, x + 0.17, 0.9, 1.32, z - 0.09, z + 0.05, 0.03), shiny);
    const light = m.toy(
      {
        name: 'the light switch',
        kind: 'once',
        secs: 8.6,
        sound: 'click',
        hush: 1,
        then: [
          ['tick', 0.5, 7],
          ['tick', 0.75, 9],
          ['tick', 1, 7],
          ['click', 1.5],
          ['giggle', 3.4, 5],
          ['click', 7.1],
        ],
        says: [
          'Nobody moved. Everybody will say so.',
          'There were forty. There are forty. That isn’t the trouble.',
          'It was like that when we came in.',
          'If you blink, blink one eye at a time.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [x, 1.1, z - 0.08], by: -1.5, time: 0.1 }, () => {
          m.part('gunmetal', (t) => pipe(t, [v(x, 1.1, z - 0.08), v(x, 1.36, z - 0.24)], 0.026, 7), shiny);
          m.part('tomato', (t) => ball(t, x, 1.4, z - 0.26, 0.075, 1, 10, 6), shiny);
        });
        // The light comes back by itself; and once more, when everything is as it was.
        m.cue({ after: 1.5, lasts: 5.6 }, () => {
          m.lamp([0, 3.5, -1.2], 'butter', 1.5, 9);
          m.lamp([-2.4, 2.6, -1.4], 'butter', 1, 5);
        });
      },
    );

    // The hats go up along the ranks, for whoever taps one at the front.
    const up = m.toy(
      {
        name: 'a gnome',
        kind: 'once',
        secs: 3.2,
        sound: 'pop',
        then: [['pop', 0.45, 2], ['pop', 0.9, 4], ['cheer', 1.3]], // prettier-ignore
        says: [
          'Good afternoon.',
          'He’s holding his breath. He’s been holding it since the hill.',
          'Hats off!',
        ],
      },
      () => {
        // (He is by himself, a step before the front rank, with a tin for the visitors' pennies.)
        m.at({ at: [1.2, 0, -0.75], deg: -12 }, () => {
          body(m, 'sunflower', 'snow', true);
          m.move({ k: 'open', way: [0, 0.34, 0], time: 0.15 }, () => m.part('tomato', (t) => hat(t), matt));
          m.part('silver', (t) => lathe(t, [p(0, 0.36), p(0.1, 0.36), p(0.12, 0.52), p(0.1, 0.52), p(0, 0.42)], 10, 0, -0.36), shiny); // prettier-ignore
        });
      },
    );
    m.solidRound(1.2, -0.75, 0.32, 1.5);

    ARMY.forEach((g, i) => {
      const hatOf = HATS[(i * 7 + g.row) % HATS.length]!;
      const near = g.row < 2;
      const prank = PRANKS[`${g.row}:${g.k}`];
      const [tx, ty, tz] = prank?.to ?? [g.x, g.y, g.z];
      const turn = prank?.turn === undefined ? turnTo(YOU.x - tx, YOU.z - tz) : Math.PI;
      const him = () => {
        body(m, COATS[(i * 5 + g.row) % COATS.length]!, BEARDS[(i * 3) % BEARDS.length]!, near);
        const his = () => m.part(hatOf, (t) => hat(t, 0.9 + ((i * 37) % 10) / 40, near ? 8 : 7), matt);
        if (g.row < 3)
          m.of(up, () =>
            m.cue({ after: 0.15 + g.k * 0.13 + g.row * 0.1, lasts: 0.55 }, () =>
              m.move({ k: 'open', way: [0, 0.32, 0], time: 0.15 }, his),
            ),
          );
        else his();
        // All there is of him in the dark.
        m.appear(
          [0, 0.98, -0.2],
          () =>
            m.part(
              'butter',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.08, 0.98, -0.2, 0.034, 1.15, 5, 3);
              },
              lit,
            ),
          { after: 0.15, lasts: 1.4, flat: true },
        );
      };
      m.of(light, () =>
        m.cue({ after: 0.75, lasts: 6.4 }, () =>
          m.move({ k: 'open', way: [tx - g.x, ty - g.y, tz - g.z], time: 0.05 }, () =>
            m.at({ at: [g.x, g.y, g.z] }, () =>
              m.move(
                prank?.flat
                  ? { k: 'open', axis: [1, 0, 0], at: [0, 0.2, 0], by: 1.4, time: 0.05 }
                  : { k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: turn, time: 0.05 },
                him,
              ),
            ),
          ),
        ),
      );
    });

    general(m, 3.45, -1.7);
    m.place([YOU.x, 0, YOU.z], 'play', 'stand', 180);
    for (const [wx, wz] of [[0.2, -1.9], [-0.4, -3], [4.6, -0.6]] as const) m.place([wx, 0, wz], 'watch', 'stand', 180); // prettier-ignore
  },
});

/** Twice as much hat as anybody else, and a rope from the top of it to either side: two of them can lift it. */
function general(m: RoomMaker, x: number, z: number): void {
  const k = 1.18;
  const top = 1 * k;
  m.solidRound(x, z, 0.5, 2);
  m.part('oak', (t) => drum(t, x, z, 0, 0.14, 0.56, 18, 0.03), half);
  m.at({ at: [x, 0.14, z], scale: k }, () => {
    body(m, 'navy', 'snow', true);
    eyes(m, 0.97, -0.19, 0.08, 0.026);
    m.part('sunflower', (t) => {
      for (const s of [-1, 1]) {
        ball(t, s * 0.2, 0.72, 0, 0.09, 0.5, 8, 4);
        ball(t, s * 0.07, 0.3, -0.33, 0.026, 1, 6, 3);
      }
    }, shiny); // prettier-ignore
    // (His ladle: he leads from the kitchen.)
    m.part('silver', (t) => {
      pipe(t, [v(-0.34, 0.2, -0.3), v(-0.38, 0.95, -0.36)], 0.022, 6);
      ball(t, -0.38, 1.02, -0.38, 0.085, 0.8, 9, 5);
    }, shiny); // prettier-ignore
  });
  const beam = 4;
  const ends = [1, -1].map((s) =>
    m.toy(
      {
        name: s > 0 ? 'the left rope' : 'the right rope',
        kind: 'once',
        secs: 7,
        sound: 'creak',
        tread: true,
        says: ['Something’s looking out from under it.', 'It takes two to lift a general’s hat.'],
      },
      () => {
        const at = x + s * 1.05;
        m.part('tomato', (t) => disc(t, at, 0.02, z - 0.35, 0.33, 20), {
          crease: 0,
          casts: false,
          pad: true,
        });
        m.part('snow', (t) => ring(t, at, 0.026, z - 0.35, 0.25, 0.29, 20), { crease: 0, casts: false });
        m.move({ k: 'open', way: [0, -0.4, 0], time: 0.5 }, () => {
          m.part('sunflower', (t) => ball(t, at, 1.25, z - 0.2, 0.08, 1.2, 9, 5), shiny);
          m.part('biscuit', (t) => pipe(t, [v(at, 1.3, z - 0.2), v(at, beam - 0.42, z)], 0.02, 5), {
            casts: false,
          });
        });
      },
    ),
  ) as [number, number];
  m.part('biscuit', (t) => {
    for (const s of [1, -1]) pipe(t, [v(x + s * 1.05, beam - 0.1, z), v(x, beam + 0.02, z)], 0.02, 5);
  }, { casts: false }); // prettier-ignore
  // His hat: up a hand for one of them, right up for two; under it is why he needs a hat that size.
  const lift = (make: () => void) => m.move({ k: 'open', way: [0, 0.52, 0], time: 0.5 }, make);
  m.of(
    ends[0],
    () =>
      lift(() =>
        m.of(ends[1], () =>
          lift(() => {
            m.at({ at: [x, 0.14, z], scale: k }, () => {
              m.part('tomato', (t) => hat(t, 1.95, 12), matt);
              m.part('sunflower', (t) => ball(t, 0, 2.52, 0, 0.09, 1, 9, 5), shiny);
            });
          }),
        ),
      ),
    true,
  );
  m.at({ at: [x, 0.14 + top + 0.03, z], scale: 0.36 }, () => {
    body(m, 'navy', 'snow', true);
    eyes(m, 0.97, -0.19, 0.08, 0.03);
    m.part('tomato', (t) => hat(t, 1.2), matt);
  });
  m.pair(ends[0], ends[1], {
    after: 0.6,
    then: [['toot', 0.7, 7], ['giggle', 1.5, 5]], // prettier-ignore
    says: ['There’s another general in there!', 'So that’s who gives the orders.', 'He says to put it back.'],
  });
  m.lamp([x, 3, z - 1], 'butter', 0.9, 4);
}

/** What the paper took them for, on loan from the paper. Turned over, it isn't one. */
export const carrot = piece({
  id: 'in_dighall_carrot',
  name: 'The paper’s carrot',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.solidRound(0, 0, 0.45, 1.6);
    m.part('ivory', (t) => {
      drum(t, 0, 0, 0, 0.1, 0.46, 20, 0.03);
      drum(t, 0, 0, 0.1, 0.72, 0.36, 20, 0.02);
      drum(t, 0, 0, 0.72, 0.8, 0.44, 20, 0.03);
    }, half); // prettier-ignore
    m.toy(
      {
        name: 'the paper’s carrot',
        kind: 'once',
        secs: 5,
        sound: 'swish',
        then: [['pop', 0.5, 5], ['giggle', 1, 7]], // prettier-ignore
        says: [
          'On loan from the paper, which would like it back the right way up.',
          'It was never a carrot. It says so on page one.',
          'Best before: a very long time ago.',
        ],
      },
      () => {
        const mid = 1.32;
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, mid, 0], by: Math.PI, time: 0.45 }, () => {
          m.part('tangerine', (t) => lathe(t, [p(0, 0.86), p(0.05, 0.95), p(0.15, 1.3), p(0.26, 1.62), p(0.2, 1.7), p(0, 1.7)], 12), half); // prettier-ignore
          m.vanish([0, 1.68, 0], () => m.part('leaf', (t) => {
            for (let i = 0; i < 6; i++)
              pipe(t, [v(0, 1.66, 0), v(cos(i * 1.05) * 0.09, 1.82, sin(i * 1.05) * 0.09), v(cos(i * 1.05) * 0.2, 1.94, sin(i * 1.05) * 0.2)], [0.03, 0.04, 0.012], 5); // prettier-ignore
          }, half), { after: 0.15 }); // prettier-ignore
          // (Made as it stands on its head: nose, eyes and beard are where they belong when it is over.)
          m.appear(
            [0, 1.68, 0],
            () => {
              m.part('salmon', (t) => {
                ball(t, 0, 1.76, 0, 0.2, 0.7, 10, 6);
                ball(t, 0, 1.78, -0.2, 0.06, 0.9, 7, 4);
              });
              m.part('snow', (t) => lathe(t, [p(0, 1.76), p(0.17, 1.78), p(0.15, 1.9), p(0.03, 2.06), p(0, 2.06)], 8, 0, -0.07), matt); // prettier-ignore
              m.part('ink', (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.08, 1.71, -0.18, 0.026, 1, 6, 4);
              }, shiny); // prettier-ignore
            },
            { after: 0.3 },
          );
        });
      },
    );
    m.lamp([0, 2.5, -0.5], 'butter', 0.7, 3);
    m.place([0, 0, -1], 'watch', 'stand', 180);
  },
});

/** Who minds them: a chair with its back to the wall, a mug, and a tally of how many there are. (He makes it forty. Mostly.) */
export const minder = piece({
  id: 'in_dighall_minder',
  name: 'The minder’s chair',
  shelf: 'seats',
  zero: 'back',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part('oak', (t) => {
      for (const s of [-1, 1]) for (const d of [-0.62, -0.12]) bx(t, s * 0.27, 0, d, 0.07, 0.5, 0.07, 0.015);
      bx(t, 0, 0.5, -0.1, 0.62, 0.9, 0.09, 0.03);
    }, half); // prettier-ignore
    m.part(o.skin, (t) => {
      bx(t, 0, 0.42, -0.38, 0.62, 0.13, 0.62, 0.05);
      bx(t, 0, 0.72, -0.17, 0.5, 0.55, 0.08, 0.04);
    }, matt); // prettier-ignore
    m.place([0, 0.48, -0.42], 'work', 'sit', 0);
    // His table, his mug, his torch: on, by day as well.
    m.part('oak', (t) => {
      drum(t, -0.85, -0.45, 0.5, 0.56, 0.3, 16, 0.02);
      pipe(t, [v(-0.85, 0, -0.45), v(-0.85, 0.52, -0.45)], [0.14, 0.05], 8);
    }, half); // prettier-ignore
    m.part('snow', (t) => lathe(t, [p(0, 0.56), p(0.07, 0.56), p(0.08, 0.72), p(0.066, 0.72), p(0, 0.62)], 10, -0.95, -0.52), shiny); // prettier-ignore
    m.toy(
      {
        name: 'the minder’s torch',
        on: true,
        sound: 'click',
        says: [
          'It stays on. All night. All day as well, since Tuesday.',
          'One of them hums. I don’t ask which.',
        ],
      },
      () => {
        m.part(
          'tomato',
          (t) => pipe(t, [v(-0.72, 0.62, -0.3), v(-0.78, 0.63, -0.55)], [0.045, 0.06], 8),
          shiny,
        );
        m.part('butter', (t) => ball(t, -0.782, 0.63, -0.56, 0.05, 1, 8, 5), lit);
        m.lamp([-0.8, 0.75, -0.9], 'butter', 0.8, 3.5);
      },
    );
    m.solid(-1.15, 0.32, -0.75, 0, 1.4);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'dighall',
  name: 'Hall of the gnomes',
  w: 12.6,
  d: 10,
  h: 4.3,
  shape: 'round',
  floor: 'concrete',
  paper: 'half',
  paint: {
    floor: 'biscuit',
    floor2: 'biscuit',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'poppy',
    three: 'sunflower',
  },
  says: [
    'I make it forty.',
    'I made it forty this morning as well. In another order.',
    'That one looks like my uncle.',
    'Don’t turn your back on the third one from the left.',
    'I only blinked!',
    'We’ve asked them to sign the visitors’ book. They have.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.8, h: 2.5, top: 'round', glass: true, c: 'poppy' },
    ...[3, 5, 7, 9].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 1.3,
      h: 1.5,
      up: 2.2,
      top: 'round' as const,
    })),
  ],
  pieces: [
    { p: 'in_dighall_army', at: [0, 0, 0] },
    { p: 'in_dighall_carrot', at: [-4.7, 0, -1.1], deg: -20 },
    { p: 'in_dighall_minder', at: [5.55, 0, 0.6], deg: 100 },
    { p: 'in_doormat', at: [0, 0, -4.3], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
