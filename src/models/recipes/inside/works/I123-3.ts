import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, drum, facing, pipe, soft, v } from '../../../../inside/shapes';
import {
  around,
  bod,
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
  wave,
} from './_works-two';

/** The battery works: rabbits with drums test them, and everybody else has come to be plugged in. */

/** A battery `h` tall standing at 0, copper on top. */
const cell = (c: string) => ({ body: c, top: 'copper' });

/** One of the testers: she drums until it runs out. `i` 2 has nearly run out. */
export const drummer = piece({
  id: 'in_i123_3_drummer',
  name: 'Rabbit with a drum',
  shelf: 'pets',
  zero: 'middle',
  params: { i: count('Which', 0, 0, 4), c: skin('icing', 'Rabbit'), skin: skin('tomato', 'Drum') },
  build(o, m) {
    const flatOut = o.i === 2;
    m.part(flatOut ? 'steel' : 'copper', (t) => disc(t, 0, 0.022, 0, 0.62, 22), { ...flat, gloss: 0.5 });
    m.toy(
      {
        name: flatOut ? 'rabbit, running down' : 'rabbit',
        on: true,
        sound: 'drum',
        note: [0, 4, -5, 7, 2][o.i],
        says: flatOut
          ? ['Rub…a… dub…… … …dub.', 'She’s been going since Tuesday. Let her finish the bar.']
          : [
              'RUB-A-DUB-DUB-DUB!',
              'Day four. Still going. Somebody make it stop.',
              'She doesn’t know any other tunes. This isn’t one either.',
            ],
      },
      () => {
        const beat = flatOut ? 2.6 : 0.34;
        m.move({ k: 'bob', way: [0, flatOut ? 0.02 : 0.07, 0], every: beat }, () => {
          m.at({ lean: flatOut ? 9 : 0, scale: 1.2 }, () => {
            m.part(
              o.c,
              (t) => {
                pipe(t, [v(0, 0.2, 0.08), v(0, 0.42, 0.06), v(0, 0.66, 0)], [0.25, 0.25, 0.16], 11);
                ball(t, 0, 0.86, -0.03, 0.235, 0.95, 13, 7);
                for (const s of SIDES) ball(t, s * 0.13, 0.07, -0.1, 0.12, 0.6, 9, 4);
              },
              { gloss: 0.15 },
            );
            for (const s of SIDES)
              m.at(
                { at: [s * 0.1, 1.04, 0], tip: flatOut ? s * -76 : s * -8, lean: flatOut ? -20 : 0 },
                () => {
                  m.part(
                    o.c,
                    (t) => pipe(t, [v(0, 0, 0), v(0, 0.24, 0), v(0, 0.48, 0)], [0.05, 0.08, 0.05], 8),
                    { gloss: 0.15 },
                  );
                  m.part(
                    'snow',
                    (t) =>
                      pipe(
                        t,
                        [v(0, 0.06, -0.045), v(0, 0.24, -0.055), v(0, 0.42, -0.035)],
                        [0.02, 0.045, 0.02],
                        6,
                      ),
                    matt,
                  );
                },
              );
            m.part('snow', (t) => ball(t, 0, 0.8, -0.225, 0.075, 0.75, 8, 5), matt);
            m.part(
              'ink',
              (t) => {
                if (flatOut)
                  for (const s of SIDES)
                    pipe(
                      t,
                      bend(
                        [s * 0.1 - 0.045, 0.91, -0.24],
                        [s * 0.1, 0.87, -0.25],
                        [s * 0.1 + 0.045, 0.91, -0.24],
                        3,
                      ),
                      0.012,
                      4,
                    );
                else for (const s of SIDES) ball(t, s * 0.095, 0.9, -0.235, 0.034, 1.3, 8, 4);
                ball(t, 0, 0.83, -0.3, 0.024, 0.8, 6, 3);
              },
              shiny,
            );
            // The drum, on a strap.
            m.part(o.skin, (t) => pipe(t, [v(0, 0.4, -0.2), v(0, 0.44, -0.46)], 0.25, 16), shiny);
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(0, 0.4, -0.2), v(0, 0.406, -0.24)], 0.268, 16);
                pipe(t, [v(0, 0.434, -0.42), v(0, 0.44, -0.46)], 0.268, 16);
              },
              shiny,
            );
            m.part('ivory', (t) => pipe(t, [v(0, 0.44, -0.455), v(0, 0.441, -0.468)], 0.235, 16), matt);
            for (const s of SIDES)
              m.move(
                {
                  k: 'swing',
                  axis: [0, 1, 0],
                  at: [s * 0.2, 0.56, -0.02],
                  by: 0.45,
                  every: beat * 2,
                  phase: s * 0.25,
                },
                () => {
                  m.part(
                    o.c,
                    (t) =>
                      pipe(
                        t,
                        bend([s * 0.17, 0.57, -0.02], [s * 0.42, 0.56, -0.2], [s * 0.34, 0.6, -0.46], 4),
                        [0.06, 0.055, 0.055, 0.055, 0.065],
                        7,
                      ),
                    { gloss: 0.15 },
                  );
                  m.part(
                    'wood',
                    (t) => {
                      rod(t, v(s * 0.36, 0.6, -0.42), v(s * 0.1, 0.5, -0.66), 0.014, 4);
                      ball(t, s * 0.1, 0.5, -0.66, 0.045, 1, 7, 4);
                    },
                    satin,
                  );
                },
              );
          });
        });
        // Its battery, on its back, and the bars that say how long.
        const b = cell(flatOut ? 'steel' : 'ink');
        m.part(b.body, (t) => drum(t, 0, 0.47, 0.2, 0.78, 0.17, 14, 0.02), satin);
        m.part(
          b.top,
          (t) => {
            drum(t, 0, 0.47, 0.73, 0.88, 0.174, 14, 0.02);
            drum(t, 0, 0.47, 0.88, 0.94, 0.06, 9, 0.01);
          },
          shiny,
        );
      },
    );
    m.solidRound(0, 0.02, 0.4, 1.2);
  },
});

/** The biggest one there is, on its side. One end tingles. */
export const biggest = piece({
  id: 'in_i123_3_biggest',
  name: 'Biggest battery',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 5.2, 3, 7, 0.1) },
  build(o, m) {
    const [r, y] = [0.92, 1.12];
    const x = o.l / 2;
    m.part('ink', (t) => pipe(t, [v(-x + 0.05, y, 0), v(x * 0.42, y, 0)], r, 30), shiny);
    m.part(
      'copper',
      (t) => {
        pipe(t, [v(x * 0.4, y, 0), v(x - 0.12, y, 0), v(x, y, 0)], [r + 0.012, r + 0.012, r - 0.09], 30);
        pipe(t, [v(x - 0.02, y, 0), v(x + 0.24, y, 0), v(x + 0.29, y, 0)], [0.32, 0.32, 0.26], 18);
      },
      shiny,
    );
    m.part('steel', (t) => pipe(t, [v(-x, y, 0), v(-x + 0.08, y, 0)], [r - 0.1, r + 0.005], 30), shiny);
    // The cradle.
    m.part(
      'larch',
      (t) => {
        for (const s of SIDES)
          for (const z of SIDES)
            facing(
              t,
              [
                v(s * x * 0.62 - 0.14, 0, z * 1.02),
                v(s * x * 0.62 + 0.14, 0, z * 1.02),
                v(s * x * 0.62 + 0.14, 0.75, z * 0.86),
                v(s * x * 0.62 - 0.14, 0.75, z * 0.86),
              ],
              [0, 0, z],
            );
        for (const s of SIDES)
          for (const e of SIDES)
            facing(
              t,
              [
                v(s * x * 0.62 + e * 0.14, 0, -1.02),
                v(s * x * 0.62 + e * 0.14, 0, 1.02),
                v(s * x * 0.62 + e * 0.14, 0.75, 0.86),
                v(s * x * 0.62 + e * 0.14, 0.42, 0),
                v(s * x * 0.62 + e * 0.14, 0.75, -0.86),
              ],
              [e, 0, 0],
            );
        for (const s of SIDES)
          for (const z of SIDES)
            facing(
              t,
              [
                v(s * x * 0.62 - 0.14, 0.75, z * 0.86),
                v(s * x * 0.62 + 0.14, 0.75, z * 0.86),
                v(s * x * 0.62 + 0.14, 0.42, 0),
                v(s * x * 0.62 - 0.14, 0.42, 0),
              ],
              [0, 1, -z],
            );
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        // Plus at the end you must not lick; minus at the end you may.
        slab(t, x * 0.68, y + 0.19, -r - 0.0, 0.5, 0.13, 0.06);
        slab(t, x * 0.68, y + 0.0, -r - 0.0, 0.13, 0.5, 0.06);
        m.at({}, () => slab(t, -x + 0.42, y + 0.19, -r + 0.02, 0.4, 0.13, 0.06));
      },
      satin,
    );
    m.solid(-x - 0.05, x + 0.3, -0.95, 0.95, 2.1);
    // The gauge, all along the side it shows the room.
    const px = (i: number) => x * 0.28 - i * (o.l * 0.105);
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < 5; i++)
          soft(t, px(i) - o.l * 0.041, px(i) + o.l * 0.041, y - 0.2, y + 0.52, -r - 0.06, -r * 0.8, 0.03);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'charge',
        dusk: true,
        sound: 'zap',
        says: [
          'Full! Whoever gets this is never stopping.',
          'Plus at that end. Minus at that end. Lunch in the middle.',
          'Don’t lick it. Not since Colin. Look at Colin’s hair.',
        ],
      },
      () => {
        const c = ['neonpink', 'flame', 'neonyellow', 'neongreen', 'neongreen'] as const;
        for (let i = 0; i < 5; i++)
          m.part(
            c[4 - i]!,
            (t) =>
              soft(t, px(i) - o.l * 0.033, px(i) + o.l * 0.033, y - 0.15, y + 0.47, -r - 0.085, -r, 0.02),
            { glow: 0.85, casts: false },
          );
        wave(
          m,
          5,
          0.5,
          (j) => v(px(4 - j), y + 0.16, -r - 0.1),
          (j) =>
            m.part(
              'snow',
              (t) =>
                soft(
                  t,
                  px(4 - j) - o.l * 0.026,
                  px(4 - j) + o.l * 0.026,
                  y - 0.1,
                  y + 0.42,
                  -r - 0.095,
                  -r,
                  0.02,
                ),
              lit,
            ),
        );
        m.lamp([px(0), y, -r - 0.9], 'neongreen', 1.6, 4);
        m.lamp([px(4), y, -r - 0.9], 'flame', 1.4, 3.6);
      },
    );
  },
});

/** Everybody gets a go. Ten minutes, and you can do stairs again. */
export const topUp = piece({
  id: 'in_i123_3_topup',
  name: 'People being charged',
  shelf: 'seats',
  zero: 'back',
  params: { skin: skin('verdigris'), seat: skin('amber', 'Seat') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -2.05, 2.05, 0.36, 0.5, -0.72, 0, 0.05), satin);
    m.part(
      `${o.skin}--`,
      (t) => {
        for (const x of [-1.8, 0, 1.8]) soft(t, x - 0.07, x + 0.07, 0, 0.38, -0.62, -0.1, 0.02);
      },
      satin,
    );
    m.part('coal', (t) => soft(t, -2.05, 2.05, 1.62, 2.12, -0.1, 0, 0.03), satin);
    m.solid(-2.05, 2.05, -0.74, 0, 1.2);
    const people = [
      { x: 1.35, bars: 1, say: ['(Zzz… three per cent… zzz.)', 'Don’t unplug him. He’ll forget his name.'] },
      { x: 0.45, bars: 2, say: ['Forty. I can do hellos. I can’t do meetings.', 'It tickles your ears.'] },
      {
        x: -0.45,
        bars: 4,
        say: ['Ninety! I’m going to clean the WHOLE HOUSE.', 'One more minute and I can do TWINS.'],
      },
      {
        x: -1.35,
        bars: 0,
        say: ['She’s fine. She only came in for the sit.', 'It’s not in the wall. Don’t tell her.'],
      },
    ];
    people.forEach((q, i) => {
      m.part(o.seat, (t) => soft(t, q.x - 0.36, q.x + 0.36, 0.48, 0.56, -0.7, -0.06, 0.03), matt);
      m.toy(
        {
          name: 'somebody on charge',
          kind: 'once',
          secs: 2.5,
          sound: i === 0 ? 'hum' : 'zap',
          says: q.say,
        },
        () => {
          m.move(
            i === 2
              ? { k: 'bob', way: [0, 0.07, 0], every: 0.24 }
              : { k: 'swing', axis: [0, 0, 1], at: [q.x, 0.5, -0.3], by: 0.04, every: 2 },
            () =>
              m.at({ at: [q.x, 0.14, -0.24] }, () =>
                bod(m, {
                  shirt: ['lagoon', 'sunflower', 'tomato', 'plum'][i]!,
                  skin: SKINTONES[(i * 2 + 1) % 6],
                  hair: i === 2 ? HAIRS[4] : HAIRS[[0, 1, 4, 3][i]!],
                  cut: (['short', 'long', 'curls', 'bun'] as const)[i],
                  sit: true,
                  left: i === 2 ? [150, 26] : [16, 6],
                  right: i === 2 ? [150, 26] : i === 1 ? [70, -10] : [16, 6],
                  look: i === 0 ? 26 : 0,
                  nod: i === 0 ? 24 : 0,
                  asleep: i === 0,
                  holds:
                    i === 1
                      ? {
                          right: () =>
                            m.part('snow', (t) => drum(t, 0, -0.06, -0.06, 0.08, 0.06, 9, 0.01), shiny),
                        }
                      : undefined,
                  head:
                    i === 2
                      ? () =>
                          m.part(HAIRS[4]!, (t) => {
                            // His hair has had enough already.
                            around(9, (c, s) =>
                              pipe(
                                t,
                                [v(c * 0.16, 0.18, s * 0.16), v(c * 0.34, 0.44, s * 0.3)],
                                [0.05, 0.012],
                                5,
                              ),
                            );
                            pipe(t, [v(0, 0.22, 0), v(0, 0.52, 0)], [0.06, 0.012], 5);
                          })
                      : undefined,
                }),
              ),
          );
        },
      );
      // The plug, and the lead that goes round behind them.
      const loose = i === 3;
      m.part(
        i === 2 ? 'neonyellow' : 'ink',
        (t) => {
          const from = loose ? v(q.x - 0.24, 0.02, -1.02) : v(q.x + 0.24, 1.86, -0.1);
          pipe(
            t,
            bend(
              from,
              loose ? v(q.x - 0.5, 0.0, -0.5) : v(q.x + 0.42, 1.0, -0.34),
              v(q.x + (loose ? -0.12 : 0.1), 0.72, -0.12),
              7,
            ),
            0.02,
            5,
          );
        },
        { gloss: 0.4 },
      );
      m.part(
        'snow',
        (t) => {
          soft(t, q.x + 0.14, q.x + 0.34, 1.76, 1.96, -0.125, -0.09, 0.02);
          if (loose) soft(t, q.x - 0.34, q.x - 0.14, 0.0, 0.1, -1.12, -0.96, 0.03);
        },
        satin,
      );
      m.part(
        'brass',
        (t) => {
          if (loose)
            for (const s of SIDES)
              rod(t, v(q.x - 0.24 + s * 0.04, 0.05, -1.12), v(q.x - 0.24 + s * 0.04, 0.05, -1.2), 0.014, 5);
        },
        shiny,
      );
      for (let k = 0; k < 4; k++)
        m.part(
          k < q.bars ? (['neonpink', 'neonyellow', 'neongreen', 'neongreen'] as const)[q.bars - 1]! : 'slate',
          (t) =>
            soft(
              t,
              q.x + 0.03 - k * 0.11 - 0.04,
              q.x + 0.03 - k * 0.11 + 0.04,
              1.76,
              1.96,
              -0.115,
              -0.09,
              0.01,
            ),
          { glow: k < q.bars ? 1 : 0, casts: false },
        );
    });
    m.lamp([0.2, 1.7, -0.9], 'neonyellow', 1.3, 3.6);
    m.place([-1.35, 0, -1.7], 'watch', 'stand', 180);
  },
});

/** Too big for the clock. It is why the clock is always early. */
export const mending = piece({
  id: 'in_i123_3_changing',
  name: 'Trolley of new ones',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('amber') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.68, 0.68, 0.2, 0.3, -0.42, 0.42, 0.03);
        pipe(t, bend([-0.66, 0.3, -0.36], [-1.12, 1.15, -0.36], [-1.12, 1.12, 0], 5), 0.028, 6);
        pipe(t, bend([-0.66, 0.3, 0.36], [-1.12, 1.15, 0.36], [-1.12, 1.12, 0], 5), 0.028, 6);
      },
      satin,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES)
          for (const z of SIDES)
            pipe(t, [v(s * 0.48, 0.12, z * 0.38 - 0.03), v(s * 0.48, 0.12, z * 0.38 + 0.03)], 0.12, 11);
      },
      matt,
    );
    m.toy(
      {
        name: 'fresh batteries',
        kind: 'once',
        secs: 2,
        sound: 'zap',
        says: [
          'Ooh. Fresh. You can smell the Tuesday on them.',
          'Two for the clock, one for the torch, six for Colin.',
        ],
      },
      () => {
        for (const k of [0, 1])
          m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.5, phase: k * 0.3 }, () => {
            const at = [
              [-0.44, -0.2],
              [-0.14, 0.2],
              [0.16, -0.2],
              [0.46, 0.2],
              [-0.44, 0.2],
              [0.46, -0.2],
            ].filter((_, i) => i % 2 === k);
            m.part(
              k ? 'tomato' : 'ink',
              (t) => at.forEach(([x, z]) => drum(t, x!, z!, 0.3, 0.76, 0.14, 12, 0.02)),
              satin,
            );
            m.part(
              'copper',
              (t) =>
                at.forEach(([x, z]) => {
                  drum(t, x!, z!, 0.74, 0.92, 0.144, 12, 0.02);
                  drum(t, x!, z!, 0.92, 0.97, 0.05, 8, 0.01);
                }),
              shiny,
            );
          });
      },
    );
  },
});

/** Bolts, up on the wall, for the look of it. */
export const bolt = piece({
  id: 'in_i123_3_bolt',
  name: 'Bolt of lightning, tame',
  shelf: 'lights',
  zero: 'wall',
  params: { h: size('How tall', 1.7, 0.6, 2.4, 0.1), c: skin('neonyellow') },
  build(o, m) {
    const shape = [
      [0.06, 0.5],
      [-0.24, 0.02],
      [-0.04, 0.02],
      [-0.1, -0.5],
      [0.24, 0.1],
      [0.03, 0.1],
      [0.24, 0.5],
    ] as const;
    m.toy(
      {
        name: 'tame lightning',
        dusk: true,
        sound: 'zap',
        says: ['It’s house-trained.', 'It never strikes twice. It’s in a union.'],
      },
      () => {
        m.part(
          o.c,
          (t) => {
            const q = shape.map(([x, y]) => [x * o.h, y * o.h] as const);
            for (const z of [-0.1]) {
              facing(
                t,
                [
                  v(q[0]![0], q[0]![1], z),
                  v(q[1]![0], q[1]![1], z),
                  v(q[2]![0], q[2]![1], z),
                  v(q[5]![0], q[5]![1], z),
                  v(q[6]![0], q[6]![1], z),
                ],
                [0, 0, -1],
              );
              facing(
                t,
                [
                  v(q[2]![0], q[2]![1], z),
                  v(q[3]![0], q[3]![1], z),
                  v(q[4]![0], q[4]![1], z),
                  v(q[5]![0], q[5]![1], z),
                ],
                [0, 0, -1],
              );
            }
            q.forEach(([x, y], i) => {
              const [x2, y2] = q[(i + 1) % q.length]!;
              facing(t, [v(x, y, -0.1), v(x2, y2, -0.1), v(x2, y2, 0), v(x, y, 0)], [y - y2, x2 - x, 0]);
              facing(t, [v(x, y, -0.1), v(x2, y2, -0.1), v(x2, y2, 0), v(x, y, 0)], [y2 - y, x - x2, 0]);
            });
          },
          { glow: 0.9 },
        );
        m.lamp([0, 0, -1.1], o.c, 0.9, 3.6);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I123-3',
  name: 'Battery works',
  w: 12.6,
  d: 7.8,
  h: 3.5,
  floor: 'check',
  paper: 'stripes',
  paint: {
    wall: 'verdigris',
    wall2: 'teal',
    trim: 'coal',
    floor: 'cream',
    floor2: 'honey',
    one: 'copper',
    two: 'tomato',
    three: 'verdigris',
    wood: 'larch',
  },
  says: [
    'I’m on two per cent. I’ll have to sit near a wall.',
    'WHAT? I can’t hear you over the rabbits.',
    'We tried turtles. They lasted longer. They only did one bang.',
    'Colin licked it. Colin’s fine. Colin glows.',
    'It’s not a drum kit. It’s science.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 4.4, w: 1.9, h: 1.3, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 1.9, w: 1.9, h: 1.3, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i123_3_biggest', at: [-2.1, 0, 2.55], deg: 0, o: { l: 5.4 } },
    { p: 'in_i123_3_topup', wall: ['left', -0.5] },
    { p: 'in_i123_3_drummer', at: [2.4, 0, -0.1], deg: 8, o: { i: 0, c: 'icing', skin: 'tomato' } },
    { p: 'in_i123_3_drummer', at: [1.0, 0, 0.3], deg: 4, o: { i: 1, c: 'snow', skin: 'lagoon' } },
    { p: 'in_i123_3_drummer', at: [-0.4, 0, 0.0], deg: 0, o: { i: 2, c: 'oat', skin: 'plum' } },
    { p: 'in_i123_3_drummer', at: [-1.8, 0, 0.3], deg: -4, o: { i: 3, c: 'icing', skin: 'meadow' } },
    { p: 'in_i123_3_drummer', at: [-3.2, 0, -0.1], deg: -8, o: { i: 4, c: 'snow', skin: 'tomato' } },
    { p: 'in_i123_3_changing', at: [-0.9, 0, -1.9], deg: 24 },
    { p: 'in_i123_3_bolt', wall: ['back', -1.7, 2.6], o: { h: 1.2 } },
    { p: 'in_workbench', wall: ['right', -0.9], o: { w: 2.4, of: 'batteries', skin: 'white' } },
    { p: 'in_plant', at: [5.3, 0, 3.05], o: { h: 1.6 } },
    { p: 'in_w2_lunch', at: [-4.5, 0, -2.9], deg: -18, o: { skin: 'three' } },
    { p: 'in_doormat', at: [0.2, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
