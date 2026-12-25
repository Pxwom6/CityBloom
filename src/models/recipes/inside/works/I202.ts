import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import {
  beltOf,
  bird,
  bod,
  bowTie,
  bx,
  chip,
  disc,
  facing2,
  fish,
  flat,
  glasses,
  HAIRS,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  squiggle,
  TAU,
} from './_works-two';

/** The sardine cannery: you are in the tin with everybody else, and it is the fish who has the big office. */

/** The key, and what it does to the ceiling. */
export const lid = piece({
  id: 'in_i202_lid',
  name: 'Lid, rolled back',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('How wide', 7.6, 4, 12, 0.1),
    y: size('How high', 3.55, 2.6, 5, 0.05),
    skin: skin('steel'),
  },
  build(o, m) {
    const [x, r] = [o.w / 2, 0.46];
    m.toy(
      {
        name: 'key',
        kind: 'once',
        secs: 5,
        sound: 'creak',
        says: [
          'Turn it. More. …Morning, sky!',
          'Every time it rains, somebody can’t find the key.',
          'Opens easy. It says so on the wall. The wall is lying.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0, -0.5], every: 5 }, () =>
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, o.y, 0], rate: 0.4 }, () => {
            m.part(o.skin, (t) => pipe(t, [v(-x, o.y, 0), v(x, o.y, 0)], r, 20), { gloss: 1 });
            m.part(
              'coral',
              (t) => {
                for (let i = 0; i < 5; i++)
                  for (const s of SIDES) {
                    const a = (i / 5) * TAU + (s > 0 ? 0.6 : 0);
                    const q = s * (0.8 + (i % 3) * 0.9);
                    pipe(
                      t,
                      [v(q - 0.3, o.y + cos(a) * r, sin(a) * r), v(q + 0.3, o.y + cos(a) * r, sin(a) * r)],
                      0.03,
                      4,
                    );
                  }
              },
              satin,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) {
                  const q = Array.from({ length: 40 }, (_, i) =>
                    v(
                      s * (x + 0.012),
                      o.y + cos(i * 0.42) * (0.06 + i * 0.0095),
                      sin(i * 0.42) * (0.06 + i * 0.0095),
                    ),
                  );
                  pipe(t, q, 0.013, 3);
                }
              },
              { casts: false },
            );
            // The key goes through the middle and out at the end nearest the door.
            m.part(
              'gold',
              (t) => {
                rod(t, v(x, o.y, 0), v(x + 0.42, o.y, 0), 0.06, 8);
                pipe(
                  t,
                  Array.from({ length: 17 }, (_, i) =>
                    v(x + 0.66 + cos((i / 16) * TAU) * 0.2, o.y + sin((i / 16) * TAU) * 0.42, 0),
                  ),
                  0.065,
                  7,
                );
              },
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** Head to tail, elbows in. Lunch is taken one arm at a time. */
export const packed = piece({
  id: 'in_i202_packed',
  name: 'Packed office',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 7, 3, 9), skin: skin('white', 'Desks') },
  build(o, m) {
    const step = 0.46;
    const w = o.n * step + 0.12;
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) soft(t, -w / 2, w / 2, 0.64, 0.71, s * 0.34 - 0.2, s * 0.34 + 0.2, 0.02);
        for (const e of SIDES)
          for (const s of SIDES)
            soft(
              t,
              e * (w / 2 - 0.06) - 0.05,
              e * (w / 2 - 0.06) + 0.05,
              0,
              0.66,
              s * 0.34 - 0.17,
              s * 0.34 + 0.17,
              0.01,
            );
      },
      satin,
    );
    m.part('coral', (t) => soft(t, -w / 2, w / 2, 0.68, 1.0, -0.03, 0.03, 0.015), matt);
    m.solid(-w / 2, w / 2, -1.05, 1.05, 1.3);
    m.toy(
      {
        name: 'everybody, breathing in',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Everybody breathe IN! …And Susan, out.',
          'Excuse me. Excuse me. Excuse — oh, I’m here.',
          'There’s room for one more if nobody has a sandwich.',
          'Whose elbow is this? Is it mine?',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const s = i % 2 ? 1 : -1;
          const x = (i - (o.n - 1) / 2) * step;
          // One faces the street, the next one the wall: head to tail.
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 1, phase: i / o.n }, () => {
            m.at({ at: [x, 0.02, s * 0.82], deg: s > 0 ? 0 : 180 }, () =>
              bod(m, {
                shirt: ['lagoon', 'tomato', 'sunflower', 'plum', 'meadow', 'navy', 'flamingo'][i % 7]!,
                skin: SKINTONES[(i * 2 + 1) % 6],
                hair: HAIRS[(i * 5 + 1) % 6],
                cut: (['short', 'long', 'curls', 'bun'] as const)[i % 4],
                sit: true,
                left: [66, -16],
                right: [66, -16],
                look: s > 0 ? (i % 3) * 14 - 14 : 0,
              }),
            );
          });
          m.part(
            'chrome',
            (t) => {
              drum(t, x, s * 0.84, 0.0, 0.05, 0.16, 10, 0.01);
              rod(t, v(x, 0, s * 0.84), v(x, 0.38, s * 0.84), 0.03, 5);
              soft(t, x - 0.2, x + 0.2, 0.36, 0.42, s * 0.84 - 0.2, s * 0.84 + 0.2, 0.02);
            },
            satin,
          );
          m.at({ at: [x, 0.71, s * 0.27], deg: s > 0 ? 0 : 180 }, () => {
            m.part('ivory', (t) => soft(t, -0.17, 0.17, 0, 0.27, 0.06, 0.13, 0.015, true), satin);
            m.part('ink', (t) => slab(t, 0, 0.0, -0.12, 0.3, 0.02, 0.12));
          });
          m.part(
            'screen',
            (t) =>
              facing(
                t,
                [
                  v(x - 0.14, 0.75, s * 0.332),
                  v(x + 0.14, 0.75, s * 0.332),
                  v(x + 0.14, 0.94, s * 0.332),
                  v(x - 0.14, 0.94, s * 0.332),
                ],
                [0, 0, s],
              ),
            { glow: 0.7, casts: false },
          );
        }
      },
    );
    m.lamp([0, 1.9, 0.9], 'screen', 1.4, 3.6);
  },
});

/** He has a rug, a plant, and a very small man in a bowl. */
export const boss = piece({
  id: 'in_i202_boss',
  name: 'The big office',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('walnut', 'Desk') },
  build(o, m) {
    // The rug is a slice of lemon.
    m.part('sunflower', (t) => disc(t, 0, 0.022, 0.1, 1.85, 32), { ...flat, gloss: 0.2 });
    m.part('snow', (t) => disc(t, 0, 0.034, 0.1, 1.68, 32), flat);
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          const q = (e: number, r: number) => v(cos(a + e) * r, 0.046, 0.1 + sin(a + e) * r);
          facing(
            t,
            [q(0.35, 0.2), q(0.07, 1.4), q(0.14, 1.55), q(0.35, 1.59), q(0.56, 1.55), q(0.63, 1.4)],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -1.15, 1.15, 0.72, 0.84, -0.62, 0.3, 0.03);
        for (const s of SIDES) soft(t, s * 0.85 - 0.26, s * 0.85 + 0.26, 0, 0.74, -0.54, 0.24, 0.03);
        soft(t, -0.7, 0.7, 0.14, 0.72, -0.5, -0.42, 0.02);
      },
      { gloss: 0.8 },
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -0.36, 0.36, 0.84, 0.99, -0.56, -0.5, 0.01);
        for (const s of SIDES) soft(t, s * 0.85 - 0.2, s * 0.85 + 0.2, 0.18, 0.6, -0.56, -0.53, 0.01);
      },
      shiny,
    );
    m.part('ink', (t) => squiggle(t, -0.28, 0.28, 0.91, -0.565, 0.022, 3), { casts: false });
    m.solid(-1.15, 1.15, -0.62, 1.05, 1.9);
    // His chair, and himself in it.
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.55, 0.55, 0.42, 0.62, 0.42, 1.12, 0.07);
        soft(t, -0.55, 0.55, 0.55, 1.75, 0.95, 1.16, 0.09);
        for (const s of SIDES) soft(t, s * 0.56 - 0.08, s * 0.56 + 0.08, 0.6, 0.86, 0.45, 1.0, 0.05);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'the boss',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: [
          '“Blub.” He says you’re all doing very well. Squeeze up.',
          '“Blub blub.” That’s your rise. It’s chips.',
          'He says it’s NOT ironic. He says he pays well.',
          'You’ve got one minute. He’s holding his breath.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0.6], by: 0.07, every: 1 }, () => {
          // Standing on his tail, nose up, looking down it at you.
          m.at({ at: [0, 1.42, 0.56], tip: 0, deg: -90 }, () =>
            m.at({ tip: -72 }, () => fish(m, 'blue', 'ice', 1.75, 0.66)),
          );
          m.at({ at: [0, 1.5, 0.52], scale: 1.6 }, () => bowTie(m, 'tomato', 0, -0.16));
          for (const s of SIDES)
            m.part(
              'blue',
              (t) =>
                pipe(
                  t,
                  bend([s * 0.24, 1.3, 0.45], [s * 0.6, 1.2, 0.2], [s * 0.42, 0.9, -0.12], 4),
                  [0.09, 0.08, 0.08, 0.09, 0.12],
                  7,
                ),
              shiny,
            );
        }),
    );
    // The small man. He seems happy; he has a castle.
    m.toy(
      {
        name: 'small man in a bowl',
        kind: 'once',
        secs: 3,
        sound: 'splash',
        says: ['He won him at a fair.', 'Two flakes a day. Corn.', 'He’s forgotten what I said already.'],
      },
      () => {
        m.part(
          'ice',
          (t) =>
            lathe(
              t,
              [p(0.12, 0.84), p(0.24, 0.94), p(0.27, 1.08), p(0.22, 1.24), p(0.2, 1.3)],
              16,
              0.78,
              -0.2,
            ),
          { clear: true, gloss: 1, casts: false },
        );
        m.part(
          'pool',
          (t) =>
            lathe(
              t,
              [p(0, 0.855), p(0.11, 0.855), p(0.23, 0.95), p(0.255, 1.08), p(0.235, 1.15), p(0, 1.15)],
              14,
              0.78,
              -0.2,
            ),
          { clear: true, glow: 0.15, casts: false },
        );
        m.part('tomato', (t) => {
          drum(t, 0.88, -0.14, 0.85, 1.03, 0.045, 7, 0);
          drum(t, 0.88, -0.14, 1.03, 1.05, 0.06, 7, 0);
        });
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 1 }, () =>
          m.at({ at: [0.73, 0.98, -0.24], scale: 0.19 }, () =>
            bod(m, {
              shirt: SKINTONES[2],
              skin: SKINTONES[2],
              hair: HAIRS[2],
              trousers: 'sunflower',
              shoes: SKINTONES[2],
              left: [120, 40],
              right: [30, 60],
              waves: { arm: 'left', by: 0.4, every: 0.5 },
              head: () => glasses(m, 'tomato'),
            }),
          ),
        );
      },
    );
    // The telephone is a shell.
    m.part(
      'icing',
      (t) => {
        warpShell(t);
      },
      { gloss: 0.7 },
    );
    m.lamp([0, 2.1, -0.4], 'bulb', 1.7, 4.4);
    m.place([-0.5, 0, -1.35], 'watch', 'stand', 180);
  },
});
function warpShell(t: Parameters<Parameters<RoomMaker['part']>[1]>[0]): void {
  for (let i = 0; i < 5; i++)
    ball(t, -0.78 + i * 0.07, 0.9 + (i % 2) * 0.01, -0.24 - i * 0.02, 0.1 - i * 0.017, 0.9, 8, 4);
  pipe(
    t,
    bend([-0.86, 0.88, -0.2], [-0.98, 0.95, -0.38], [-0.76, 0.9, -0.42], 4),
    [0.05, 0.06, 0.05, 0.04, 0.02],
    6,
  );
}

/** They look out as they go by. */
export const tins = piece({
  id: 'in_i202_belt',
  name: 'Belt of sardines',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 5.2, 3, 8, 0.1), n: count('Tins', 5, 3, 8), skin: skin('coral') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: o.n,
        d: 0.8,
        slow: 16,
        skin: o.skin,
        legs: 'white',
        name: 'sardines',
        says: [
          '“Budge up.” “YOU budge up.”',
          'They’re only being delivered. They’ve got tickets.',
          'Next stop: Toast.',
        ],
      },
      (i) => {
        m.part(
          'steel',
          (t) => {
            soft(t, -0.38, 0.38, 0, 0.2, -0.27, 0.27, 0.05);
            pipe(t, [v(0.42, 0.24, -0.24), v(0.42, 0.24, 0.24)], 0.07, 9);
          },
          shiny,
        );
        m.part(
          (['tomato', 'sunflower', 'lagoon'] as const)[i % 3]!,
          (t) => soft(t, -0.385, 0.385, 0.05, 0.14, -0.275, 0.275, 0.05),
          satin,
        );
        m.part('honey', (t) => slab(t, 0, 0.2, 0, 0.66, 0.006, 0.44), { gloss: 1 });
        m.move(
          { k: 'bob', way: [0, 0.09, 0], every: 1.7 + i * 0.3 },
          () => {
            for (const k of [-0.14, 0, 0.14])
              m.part(
                k ? 'blue' : 'sky',
                (t) => {
                  pipe(
                    t,
                    [v(-0.27, 0.23, k), v(-0.16, 0.29, k), v(0.0, 0.25, k), v(0.26, 0.17, k)],
                    [0.03, 0.065, 0.055, 0.02],
                    7,
                  );
                },
                shiny,
              );
            m.part(
              'snow',
              (t) => {
                for (const k of [-0.14, 0, 0.14])
                  for (const s of SIDES) ball(t, -0.2, 0.33, k + s * 0.035, 0.026, 1, 6, 3);
              },
              { gloss: 1 },
            );
            m.part('ink', (t) => {
              for (const k of [-0.14, 0, 0.14])
                for (const s of SIDES) ball(t, -0.215, 0.34, k + s * 0.038 - 0.008, 0.013, 1, 5, 3);
            });
          },
          false,
        );
      },
    );
    m.solid(-o.w / 2, o.w / 2, -0.45, 0.45, 1.1);
    m.place([o.w * 0.28, 0, 0.82], 'work', 'work', 0);
    m.place([-o.w * 0.2, 0, 0.82], 'work', 'work', 0);
  },
});

/** He has come about the job. */
export const applicant = piece({
  id: 'in_i202_gull',
  name: 'Applicant',
  shelf: 'pets',
  zero: 'middle',
  params: { hat: skin('coal', 'Hat') },
  build(o, m) {
    m.toy(
      {
        name: 'applicant',
        kind: 'once',
        secs: 2.6,
        sound: 'honk',
        says: [
          '“Good morning. I am a MAN. I would like to work near the fish.”',
          '“References? Yes. Several chips.”',
          '“I am not a seagull.” (He has it written on a card.)',
          '“When is lunch? Where is lunch? Is THAT lunch?”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.65 }, () =>
          m.at({ scale: 2.3 }, () =>
            bird(m, {
              c: 'snow',
              wing: 'steel',
              beak: 'marigold',
              belly: 'snow',
              neck: 0.1,
              legs: 0.13,
              head: () => {
                m.part(
                  o.hat,
                  (t) => {
                    drum(t, 0, 0, 0.055, 0.07, 0.115, 14, 0.004);
                    drum(t, 0, 0, 0.065, 0.15, 0.075, 12, 0.012);
                  },
                  matt,
                );
                m.part('tomato', (t) => drum(t, 0, 0, 0.07, 0.088, 0.078, 12, 0.002));
                m.part(
                  'bark',
                  (t) =>
                    pipe(
                      t,
                      [
                        v(-0.11, -0.055, -0.1),
                        v(-0.05, -0.02, -0.13),
                        v(0, -0.035, -0.14),
                        v(0.05, -0.02, -0.13),
                        v(0.11, -0.055, -0.1),
                      ],
                      [0.006, 0.026, 0.018, 0.026, 0.006],
                      6,
                    ),
                  matt,
                );
              },
            }),
          ),
        ),
    );
    m.part(
      'oak',
      (t) => {
        soft(t, 0.42, 0.92, 0, 0.38, -0.2, 0.0, 0.03);
        pipe(t, bend([0.56, 0.36, -0.1], [0.67, 0.52, -0.1], [0.78, 0.36, -0.1], 4), 0.02, 5);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES) bx(t, 0.67 + s * 0.15, 0.27, -0.205, 0.05, 0.07, 0.02, 0.005);
      },
      shiny,
    );
    // Something is sticking out of the case.
    m.part(
      'blue',
      (t) => {
        facing2(t, [v(0.86, 0.36, -0.1), v(1.04, 0.5, -0.1), v(0.98, 0.38, -0.1), v(1.06, 0.28, -0.1)]);
      },
      shiny,
    );
  },
});

/** The outside of the tin, on the inside. */
export const label = piece({
  id: 'in_i202_label',
  name: 'Label off the tin',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How wide', 4.6, 2, 7, 0.1) },
  build(o, m) {
    m.part('coral', (t) => soft(t, -o.w / 2, o.w / 2, -0.62, 0.62, -0.05, 0, 0.02), satin);
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES) slab(t, 0, s * 0.52 - 0.03, -0.055, o.w - 0.14, 0.06, 0.012);
      },
      shiny,
    );
    m.part(
      'ivory',
      (t) => {
        const q = Array.from({ length: 26 }, (_, i) =>
          v(cos((i / 26) * TAU) * o.w * 0.36, sin((i / 26) * TAU) * 0.43, -0.056),
        );
        facing(t, q, [0, 0, -1]);
      },
      matt,
    );
    m.toy(
      {
        name: 'sardine on the label',
        kind: 'once',
        secs: 2.4,
        sound: 'splash',
        says: ['The one on the label is an actor.', 'Serving suggestion: with other sardines.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, -0.1], by: 0.12, every: 0.6 }, () =>
          m.at({ at: [0, 0, -0.1] }, () => {
            m.at({ scale: 1 }, () => fish(m, 'blue', 'ice', o.w * 0.5, 0.5));
            m.part(
              'gold',
              (t) => {
                for (const k of [-1, 0, 1])
                  pipe(
                    t,
                    [v(-o.w * 0.2 + k * 0.07, 0.26, 0), v(-o.w * 0.2 + k * 0.1, 0.42, 0)],
                    [0.045, 0.012],
                    5,
                  );
                bx(t, -o.w * 0.2, 0.24, 0, 0.24, 0.06, 0.1, 0.01);
              },
              shiny,
            );
          }),
        ),
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES) plate(t, s * o.w * 0.43, -0.0, -0.05, 0.17, 0.02, 14);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 3; i++)
            chip(t, s * o.w * 0.43, 0.06 - i * 0.055, -0.075, 0.2 - (i % 2) * 0.07, 0.022);
      },
      { casts: false },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I202',
  name: 'Sardine cannery',
  w: 12.4,
  d: 8,
  h: 3.6,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    wall: 'mist',
    wall2: 'coral',
    trim: 'steel',
    floor: 'lagoon',
    floor2: 'verdigris',
    one: 'coral',
    two: 'lagoon',
    three: 'sunflower',
    wood: 'walnut',
  },
  says: [
    'Budge up.',
    'I love it here. I can’t leave. I can’t move my arms.',
    'Eight to a tin, nine if it’s Christmas.',
    'It’s cosy. Say cosy.',
    'The boss? He’s a sardine. No, he IS one.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'coral' },
    { kind: 'window', wall: 'left', along: 0, w: 1.5, h: 1.5, up: 1.6, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'back', along: -3.3, w: 1.4, h: 1.4, up: 1.5, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'front', along: 3.8, w: 1.7, h: 1.4, up: 1.1, top: 'round' },
    { kind: 'window', wall: 'front', along: -3.8, w: 1.7, h: 1.4, up: 1.1, top: 'round' },
  ],
  pieces: [
    { p: 'in_i202_lid', at: [0.2, 0, 3.3], o: { w: 7.6, y: 3.6 } },
    { p: 'in_i202_label', wall: ['back', 0.9, 2.1], o: { w: 4.4 } },
    { p: 'in_i202_packed', at: [2.9, 0, 0.7], deg: 8, o: { n: 9 } },
    { p: 'in_i202_boss', at: [-3.2, 0, 1.4], deg: -24 },
    { p: 'in_i202_belt', at: [-1.7, 0, -1.7], deg: 0, o: { w: 4.6, n: 4 } },
    { p: 'in_i202_gull', at: [2.4, 0, -2.1], deg: 14 },
    { p: 'in_pallet', at: [4.8, 0, -1.4], deg: 70, o: { n: 4, of: 'tins' } },
    { p: 'in_w2_lamp', at: [2.4, 0, -1.2], o: { drop: 0.8, skin: 'coral' } },
    { p: 'in_w2_lamp', at: [-1.7, 0, -1.6], o: { drop: 0.8, skin: 'coral' } },
    { p: 'in_doormat', at: [0, 0, -3.65], o: { w: 1.4 } },
  ],
};
export default room;
