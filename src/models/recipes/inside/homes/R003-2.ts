import type { RoomRecipe } from '../../../../inside/recipe';
import { piece } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, bend, board, box, drum, lathe, pipe, p, round, soft, v } from '../../../../inside/shapes';
import { folk } from '../../../kit/shelves/insideFolk';
import { mat } from './_pair';
import { cup } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, rope, cloth, bedding } from './_small';

/** The three boxes, by where they are: from x0 to x1, how deep, their foot and their top. */
const BOX = [
  { x0: -2.7, x1: 2.75, d: 2.75, y0: 0, y1: 0.9, c: 'tomato', trim: 'snow' },
  { x0: -1.85, x1: 1.5, d: 1.95, y0: 0.9, y1: 1.8, c: 'teal', trim: 'snow' },
  { x0: -0.35, x1: 1.75, d: 1.5, y0: 1.8, y1: 2.65, c: 'marigold', trim: 'snow' },
] as const;

/** A window in a box's front, lit from dusk, with somebody in it if you ask. */
function lit(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  who: 'cat' | 'hand' | 'fish',
  c: string,
): void {
  const says = {
    cat: ['There’s a room in there. And a cat.', 'Occupied.'],
    hand: ['Somebody waves. It would be rude not to.'],
    fish: ['The fish has the middle floor.'],
  }[who];
  m.toy({ name: 'little window', dusk: true, sound: 'click', says }, () => {
    m.part(
      c,
      (t) => {
        for (const s of [-1, 1]) {
          soft(
            t,
            x + s * (w / 2 + 0.03) - 0.035,
            x + s * (w / 2 + 0.03) + 0.035,
            y - 0.03,
            y + h + 0.05,
            z - 0.05,
            z + 0.01,
            0.012,
          );
          soft(
            t,
            x - w / 2 - 0.08,
            x + w / 2 + 0.08,
            s > 0 ? y + h : y - 0.06,
            s > 0 ? y + h + 0.06 : y,
            z - 0.07,
            z + 0.01,
            0.012,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.part('navy', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.012, z, ['z+']), {
      crease: 0,
      casts: false,
      gloss: 0.8,
    });
    show(m, [x, y, z - 0.013], () =>
      m.part('bulb', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.018, z - 0.013, ['z+']), {
        crease: 0,
        glow: 0.9,
        casts: false,
      }),
    );
    show(m, [x, y, z - 0.02], () => {
      if (who === 'cat')
        m.part(
          'ink',
          (t) => {
            board(t, round(12, 0.1, x + 0.06, y + 0.1, 1.1), z - 0.03, 0.01);
            board(t, round(12, 0.065, x + 0.06, y + 0.24), z - 0.032, 0.01);
            for (const s of [-1, 1])
              board(
                t,
                [
                  p(x + 0.06 + s * 0.06, y + 0.26),
                  p(x + 0.06 + s * 0.055, y + 0.36),
                  p(x + 0.06 + s * 0.012, y + 0.3),
                ],
                z - 0.032,
                0.01,
              );
          },
          flat,
        );
      else if (who === 'fish')
        m.move({ k: 'bob', way: [-0.18, 0.03, 0], every: 3 }, () =>
          m.part(
            'marigold',
            (t) => {
              board(t, round(12, 0.1, x + 0.1, y + h * 0.5, 0.6), z - 0.03, 0.01);
              board(
                t,
                [p(x + 0.18, y + h * 0.5), p(x + 0.29, y + h * 0.5 + 0.08), p(x + 0.29, y + h * 0.5 - 0.08)],
                z - 0.03,
                0.01,
              );
            },
            flat,
          ),
        );
      else
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, z], by: 0.4, every: 0.8 }, () =>
          m.part(
            'ink',
            (t) => {
              pipe(t, [v(x, y, z - 0.03), v(x + 0.02, y + 0.2, z - 0.03)], 0.035, 6);
              ball(t, x + 0.02, y + 0.26, z - 0.03, 0.065, 1, 8, 5);
            },
            flat,
          ),
        );
    });
    m.lamp([x, y + h / 2, z - 0.3], 'bulb', 0.45, 2.4);
  });
}

/** A window with shutters and a box of flowers, and who lives behind it, who plays something. Made inside a toy. */
function player(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  c: string,
  who: 'bear' | 'pig' | 'rabbit' | 'cat',
): void {
  const [w, h] = [0.74, 0.5];
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1])
        soft(
          t,
          x + s * (w / 2 + 0.03) - 0.035,
          x + s * (w / 2 + 0.03) + 0.035,
          y - 0.02,
          y + h + 0.04,
          z - 0.05,
          z + 0.01,
          0.012,
        );
      soft(t, x - w / 2 - 0.08, x + w / 2 + 0.08, y + h, y + h + 0.06, z - 0.07, z + 0.01, 0.012);
    },
    { gloss: 0.4 },
  );
  m.part('navy', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.012, z, ['z+']), {
    crease: 0,
    casts: false,
    gloss: 0.8,
  });
  m.appear([x, y, z - 0.013], () =>
    m.part('bulb', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.018, z - 0.013, ['z+']), {
      crease: 0,
      glow: 0.9,
      casts: false,
    }),
  );
  for (const s of [-1, 1])
    m.move(
      { k: 'open', axis: [0, 1, 0], at: [x + s * (w / 2), 0, z - 0.05], by: s * 2.5, time: 0.25 },
      () => {
        const [a, b] = s > 0 ? [x + 0.005, x + w / 2] : [x - w / 2, x - 0.005];
        m.part(c, (t) => soft(t, a, b, y + 0.01, y + h, z - 0.075, z - 0.045, 0.01), { gloss: 0.4 });
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 4; i++)
              box(t, a + 0.05, b - 0.05, y + 0.08 + i * 0.1, y + 0.12 + i * 0.1, z - 0.081, z - 0.074);
          },
          flat,
        );
      },
    );
  // A box of flowers, which is also where the rest of them is.
  m.part('oak', (t) => soft(t, x - w / 2 - 0.04, x + w / 2 + 0.04, y - 0.17, y, z - 0.3, z, 0.02), {
    gloss: 0.3,
  });
  m.part(
    'leaf',
    (t) => {
      for (let i = 0; i < 5; i++) ball(t, x - 0.3 + i * 0.15, y, z - 0.24, 0.075, 0.6, 7, 3);
    },
    { gloss: 0 },
  );
  for (const q of [0, 1])
    m.part(
      q ? 'sunflower' : 'icing',
      (t) => {
        for (let i = q; i < 5; i += 2) ball(t, x - 0.3 + i * 0.15, y + 0.06, z - 0.27, 0.036, 1, 6, 4);
      },
      { gloss: 0.2 },
    );
  m.appear(
    [x, y, z],
    () =>
      m.move({ k: 'bob', way: [0, 0.07, 0], every: who === 'bear' || who === 'cat' ? 0.5 : 0.62 }, () =>
        m.at({ at: [x, y - 0.2, z - 0.13], scale: 0.72 }, () => {
          if (who === 'bear') {
            folk(m, { c: 'chestnut', ear: 'round', inner: 'peach', arms: 'front', tail: 'none' });
            // His drum, and he means it.
            m.part('blue', (t) => drum(t, 0, -0.34, 0.24, 0.44, 0.2, 16), shiny);
            m.part(
              'snow',
              (t) => {
                drum(t, 0, -0.34, 0.43, 0.47, 0.215, 16, 0.01);
                drum(t, 0, -0.34, 0.22, 0.25, 0.215, 16, 0.01);
              },
              { gloss: 0.3 },
            );
            for (const s of [-1, 1])
              m.move(
                {
                  k: 'swing',
                  axis: [1, 0, 0],
                  at: [s * 0.16, 0.5, -0.12],
                  by: 0.4,
                  every: 0.5,
                  phase: s > 0 ? 0 : 0.5,
                },
                () =>
                  m.part(
                    'birch',
                    (t) => {
                      pipe(t, [v(s * 0.16, 0.5, -0.12), v(s * 0.08, 0.6, -0.36)], 0.014, 5);
                      ball(t, s * 0.08, 0.6, -0.37, 0.032, 1, 6, 4);
                    },
                    { gloss: 0.4 },
                  ),
              );
          } else if (who === 'pig') {
            folk(m, {
              c: 'icing',
              ear: 'floppy',
              inner: 'flamingo',
              muzzle: 'flamingo',
              nose: 'rose',
              arms: 'front',
              tail: 'none',
            });
            // A tuba, by its size.
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [
                    v(0, 0.6, -0.24),
                    v(0.06, 0.46, -0.32),
                    v(0.2, 0.36, -0.32),
                    v(0.28, 0.5, -0.3),
                    v(0.29, 0.72, -0.3),
                    v(0.3, 0.86, -0.3),
                  ],
                  [0.025, 0.045, 0.06, 0.075, 0.1, 0.21],
                  11,
                );
              },
              shiny,
            );
            m.part('ink', (t) => drum(t, 0.3, -0.3, 0.845, 0.85, 0.16, 11), flat);
          } else if (who === 'rabbit') {
            folk(m, { c: 'milk', belly: 'snow', ear: 'rabbit', inner: 'icing', arms: 'front', tail: 'none' });
            m.at({ at: [0.12, 0.5, -0.26], tip: -28 }, () => {
              m.part(
                'rust',
                (t) => {
                  board(t, round(12, 0.1, 0.02, 0, 0.8), -0.04, 0.06, 0.01);
                  board(t, round(12, 0.08, 0.15, 0, 0.85), -0.04, 0.06, 0.01);
                },
                shiny,
              );
              m.part('ink', (t) => box(t, -0.3, 0.1, -0.012, 0.012, -0.055, -0.04), flat);
            });
            m.move({ k: 'bob', way: [0.16, 0.05, 0], every: 0.62 }, () =>
              m.part('birch', (t) => pipe(t, [v(-0.2, 0.62, -0.34), v(0.22, 0.42, -0.36)], 0.01, 4), {
                gloss: 0.4,
              }),
            );
          } else {
            folk(m, { c: 'ginger', belly: 'snow', ear: 'cat', arms: 'up', tail: 'none' });
            for (const s of [-1, 1])
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [s * 0.24, 0.62, -0.1], by: 0.4, every: 0.25 },
                () => {
                  m.part('birch', (t) =>
                    pipe(t, [v(s * 0.24, 0.6, -0.12), v(s * 0.29, 0.76, -0.14)], 0.016, 5),
                  );
                  m.part(
                    s > 0 ? 'fuchsia' : 'lime',
                    (t) => ball(t, s * 0.31, 0.84, -0.14, 0.08, 1.15, 9, 6),
                    shiny,
                  );
                },
              );
          }
        }),
      ),
    { after: 0.2, lasts: 7.6 },
  );
  // What it sounds like.
  for (let i = 0; i < 2; i++)
    m.move({ k: 'ride', way: [(i - 0.5) * 0.5, 0.9, -0.3], every: 1.7, phase: i / 2 }, () =>
      show(m, [x, y + h, z - 0.4], () =>
        m.part(
          'ink',
          (t) => {
            const [a, b] = [x + (i - 0.5) * 0.5, y + h + 0.02];
            board(t, round(8, 0.045, a, b, 0.8), z - 0.45, 0.015);
            box(t, a + 0.028, a + 0.043, b, b + 0.17, z - 0.45, z - 0.435);
            if (i) box(t, a - 0.05, a + 0.043, b + 0.13, b + 0.17, z - 0.45, z - 0.435);
          },
          flat,
        ),
      ),
    );
}

/** Three rooms, one on another and none of them straight, and the ways up. */
export const pile = piece({
  id: 'in_r003_2_pile',
  name: 'Pile of rooms',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    for (const b of BOX) {
      m.part(b.c, (t) => box(t, b.x0, b.x1, b.y0, b.y1 - 0.1, -b.d, 0, ['z+', 'y-']), { gloss: 0.1 });
      m.part(
        b.trim,
        (t) => soft(t, b.x0 - 0.07, b.x1 + 0.07, b.y1 - 0.12, b.y1 - 0.005, -b.d - 0.07, 0, 0.025),
        { gloss: 0.4 },
      );
      m.part(
        b.y1 < 1 ? 'pinewood' : b.y1 < 2 ? 'powder' : 'honey',
        (t) => box(t, b.x0, b.x1, b.y1 - 0.02, b.y1, -b.d, 0, ['z+', 'y-']),
        { crease: 0, gloss: 0.3, casts: false },
      );
      m.step(b.x0, b.x1, -b.d, 0, b.y1);
      m.solid(b.x0, b.x1, -b.d, 0, b.y1 - 0.02, b.y0);
    }
    // The ground floor: a front door for somebody shorter, and a shop awning they liked.
    const z0 = -BOX[0].d;
    m.part(
      'teal',
      (t) =>
        board(t, [p(-0.62, 0.02), p(-0.12, 0.02), p(-0.12, 0.62), p(-0.62, 0.62)], z0 - 0.05, 0.05, 0.015),
      { gloss: 0.5 },
    );
    m.part('brass', (t) => ball(t, -0.2, 0.32, z0 - 0.07, 0.025, 1, 6, 4), shiny);
    for (let i = 0; i < 5; i++)
      m.part(i % 2 ? 'snow' : 'tomato', (t) =>
        cloth(t, [
          [v(-0.8 + i * 0.17, 0.78, z0 - 0.01), v(-0.63 + i * 0.17, 0.78, z0 - 0.01)],
          [v(-0.8 + i * 0.17, 0.66, z0 - 0.26), v(-0.63 + i * 0.17, 0.66, z0 - 0.26)],
        ]),
      );
    lit(m, 1.12, 0.3, z0, 0.42, 0.36, 'cat', 'snow');
    lit(m, -0.2, 1.24, -BOX[1].d, 0.42, 0.36, 'fish', 'snow');
    // The two floors, who do not always play the same tune.
    const floors = ([0, 1] as const).map((f) =>
      m.toy(
        {
          name: f ? 'the first floor' : 'the ground floor',
          kind: 'once',
          secs: 8,
          sound: 'ring',
          tread: true,
          note: f ? 4 : 0,
          then: f
            ? [
                ['piano', 0.5],
                ['piano', 1.4, 4],
                ['piano', 2.3, 7],
                ['piano', 3.2, 5],
                ['piano', 4.6],
                ['piano', 5.5, 4],
              ]
            : [
                ['drum', 0.5],
                ['drum', 1],
                ['brass', 1.4, -5],
                ['drum', 2.3],
                ['drum', 2.8],
                ['brass', 3.2, -7],
                ['drum', 4.6],
                ['drum', 5.1],
              ],
          says: f
            ? [
                'The first floor has a fiddle, and no idea of the time.',
                'Shake it, Ginger!',
                'It wants a drum. The drum is downstairs.',
              ]
            : [
                'The ground floor has a drum. Everybody knows it has.',
                'Oompah! That’s the pig.',
                'It wants a tune. The tune is upstairs.',
              ],
        },
        () => {
          mat(m, f ? -0.6 : -1.78, z0 - 0.75, f ? 'teal' : 'tomato');
          if (f) {
            player(m, 0.72, 1.17, -BOX[1].d, 'sunflower', 'cat');
            player(m, -1.15, 1.17, -BOX[1].d, 'sunflower', 'rabbit');
          } else {
            player(m, -1.65, 0.26, z0, 'butter', 'bear');
            player(m, 0.42, 0.26, z0, 'butter', 'pig');
          }
        },
      ),
    ) as [number, number];
    // And the top floor, who gets up at five.
    m.pair(
      floors[0],
      floors[1],
      {
        at: [0.35, BOX[2].y1 + 0.2, -0.8],
        after: 0.9,
        then: [
          ['tweet', 0.9, -9],
          ['cheer', 2.2],
          ['disco', 2.6],
        ],
        says: [
          '“Some of us are up at FIVE!” says the cockerel. “…Oh, go on, then.”',
          'That’s the whole house. Nobody’s getting any sleep in this.',
          'Now it’s a band! The top floor’s got its slippers on.',
        ],
      },
      () => {
        const y = BOX[2].y1;
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.35, y, -0.95], by: 0.16, every: 1 }, () =>
            m.at({ at: [0.35, y + 0.05, -0.95], scale: 1.12 }, () =>
              folk(m, {
                c: 'snow',
                belly: 'butter',
                ear: 'none',
                muzzle: 'snow',
                nose: 'marigold',
                arms: 'up',
                tail: 'none',
                feet: 'fuchsia',
                head: () => {
                  m.part(
                    'marigold',
                    (t) => pipe(t, [v(0, -0.03, -0.18), v(0, -0.05, -0.36)], [0.065, 0.008], 8),
                    shiny,
                  );
                  m.part(
                    'poppy',
                    (t) => {
                      ball(t, 0, -0.14, -0.22, 0.05, 1.4, 7, 5);
                      for (let i = 0; i < 3; i++)
                        ball(t, 0, 0.2 + (i === 1 ? 0.04 : 0), -0.1 + i * 0.09, 0.065, 1.2, 7, 5);
                    },
                    shiny,
                  );
                },
                body: () => {
                  // His broom, for banging on the floor with.
                  m.part('birch', (t) => pipe(t, [v(0.28, 0.1, -0.12), v(0.28, 1.15, -0.12)], 0.02, 5), {
                    gloss: 0.4,
                  });
                  m.part('straw+', (t) =>
                    lathe(t, [p(0.12, 0), p(0.13, 0.03), p(0.04, 0.2), p(0, 0.2)], 9, 0.28, -0.12),
                  );
                },
              }),
            ),
          ),
        );
        // Lamps along every edge, all colours.
        const skins = ['lemon', 'lime', 'fuchsia', 'aqua'];
        skins.forEach((c, k) =>
          m.move({ k: 'flicker', at: [0, 0, 0], by: 0, rate: 1.5 + k * 0.4 }, () =>
            m.part(
              c,
              (t) => {
                for (const b of BOX) {
                  const n = Math.round((b.x1 - b.x0) / 0.26);
                  for (let i = k; i < n; i += 4)
                    ball(t, b.x0 + ((i + 0.5) * (b.x1 - b.x0)) / n, b.y1 - 0.06, -b.d - 0.1, 0.05, 1, 6, 4);
                }
              },
              { glow: 1, casts: false },
            ),
          ),
        );
        m.lamp([0, 2, -2.6], 'fuchsia', 0.9, 4);
      },
    );
    // Up to the first: a chest of drawers, pulled out one after another.
    m.at({ at: [2, 0, z0] }, () => {
      for (let i = 0; i < 3; i++) {
        const z = -(3 - i) * 0.32;
        const c = ['sunflower', 'coral', 'lagoon'][i]!;
        m.part(
          c,
          (t) => {
            soft(t, -0.42, 0.42, i * 0.3 + 0.02, i * 0.3 + 0.28, z, z + 0.05, 0.02);
            box(t, -0.38, 0.38, i * 0.3 + 0.04, i * 0.3 + 0.24, z + 0.04, 0, ['z+']);
          },
          { gloss: 0.45 },
        );
        m.part(`${c}+`, (t) => box(t, -0.38, 0.38, i * 0.3 + 0.24, i * 0.3 + 0.27, z + 0.04, 0, ['z+']), {
          gloss: 0.2,
        });
        m.part('brass', (t) => ball(t, 0, i * 0.3 + 0.16, z - 0.025, 0.035, 1, 7, 4), shiny);
      }
      m.step(-0.42, 0.42, -0.98, 0.02, 0, 0.9);
    });
    // Up to the second: everybody's suitcases.
    const case_ = (x0: number, x1: number, y0: number, y1: number, c: string, za: number, zb: number) => {
      m.part(c, (t) => soft(t, x0, x1, y0, y1 - 0.008, za, zb, 0.04), { gloss: 0.6 });
      m.part(
        'larch',
        (t) => {
          for (const k of [0.25, 0.75])
            box(
              t,
              x0 + (x1 - x0) * k - 0.025,
              x0 + (x1 - x0) * k + 0.025,
              y0 + 0.004,
              y1 - 0.004,
              za - 0.006,
              zb + 0.006,
            );
        },
        flat,
      );
    };
    // (By the front edge: behind it stands the third room, and nobody would get past that.)
    case_(1.58, 2.52, 0.9, 1.13, 'plum', -2.13, -1.43);
    case_(1.58, 2.2, 1.13, 1.36, 'tomato', -2.1, -1.46);
    case_(1.58, 1.9, 1.36, 1.58, 'teal', -2.08, -1.48);
    m.at({ at: [1.97, 0.9, -1.78], deg: -90 }, () => m.step(-0.35, 0.35, -0.58, 0.57, 0, 0.9));
    // Up to the third: books nobody is ever going to finish.
    for (let i = 0; i < 3; i++) {
      const n = i + 1;
      for (let j = 0; j < n * 2; j++) {
        const q = ((i * 3 + j) * 0.37) % 1;
        m.part(
          ['tomato', 'navy', 'sunflower', 'teal', 'plum', 'coral', 'moss'][(i * 2 + j) % 7]!,
          (t) =>
            soft(
              t,
              -1.78 + i * 0.47 + q * 0.03,
              -1.36 + i * 0.47 + q * 0.03,
              1.8 + j * 0.142,
              1.8 + (j + 1) * 0.142,
              -1.32 + q * 0.05,
              -0.68 + q * 0.05,
              0.02,
            ),
          { gloss: 0.3 },
        );
      }
    }
    m.at({ at: [-1.1, 1.8, -1], deg: 90 }, () => m.step(-0.32, 0.32, -0.72, 0.75, 0, 0.85));
    // The top: a bed, a ridge over it, and a flag, for it is the highest place there is.
    const [x0, x1, y, d] = [BOX[2].x0, BOX[2].x1, BOX[2].y1, BOX[2].d];
    m.at({ at: [x1 - 0.12, y + 0.02, -d / 2], deg: 90 }, () =>
      bedding(m, 0.95, 1.75, 0, 'sunflower', { c2: 'tomato', kind: 'dots', two: false }),
    );
    m.part(
      'tomato',
      (t) => {
        for (const x of [x0 + 0.05, x1 - 0.05]) {
          pipe(t, [v(x, y, -d + 0.06), v(x, y + 1.05, -d / 2), v(x, y, -0.06)], 0.045, 6);
        }
        pipe(t, [v(x0 - 0.1, y + 1.05, -d / 2), v(x1 + 0.1, y + 1.05, -d / 2)], 0.045, 6);
      },
      { gloss: 0.4 },
    );
    m.part('sunflower', (t) =>
      cloth(t, [
        [v(x0 - 0.1, y + 1.32, -d / 2), v(x0 - 0.5, y + 1.24, -d / 2)],
        [v(x0 - 0.1, y + 1.05, -d / 2), v(x0 - 0.5, y + 1.14, -d / 2)],
      ]),
    );
    m.part('wood', (t) => pipe(t, [v(x0 - 0.1, y + 1.02, -d / 2), v(x0 - 0.1, y + 1.4, -d / 2)], 0.018, 5));
    // The bucket: tea up, washing-up down.
    const [bx, bz] = [-2.48, z0 - 0.42];
    m.part(
      'wood',
      (t) => {
        soft(t, bx - 0.05, bx + 0.05, 2.98, 3.08, bz - 0.12, -0.02, 0.02);
        pipe(t, [v(bx, 2.5, -0.05), v(bx, 3, -1)], 0.035, 6);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'bucket',
        on: true,
        sound: 'creak',
        says: ['Tea going up.', 'Next stop: attic.', 'It’s quicker than the stairs, and less honest.'],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [bx, 2.9, bz], rate: 0.3 }, () =>
          m.part(
            'sunflower',
            (t) => {
              pipe(t, [v(bx - 0.04, 2.9, bz), v(bx + 0.04, 2.9, bz)], 0.14, 10);
              pipe(t, [v(bx + 0.02, 2.96, bz), v(bx + 0.07, 2.96, bz)], 0.03, 6);
            },
            { gloss: 0.6 },
          ),
        );
        m.move({ k: 'bob', way: [0, 1.75, 0], every: 9 }, () => {
          m.part(
            'pool',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.1),
                  p(0.17, 0.1),
                  p(0.23, 0.42),
                  p(0.25, 0.44),
                  p(0.21, 0.44),
                  p(0.16, 0.16),
                  p(0, 0.16),
                ],
                14,
                bx,
                bz,
              ),
            shiny,
          );
          m.part('iron', (t) =>
            pipe(t, bend([bx - 0.23, 0.42, bz], [bx, 0.95, bz], [bx + 0.23, 0.42, bz], 6), 0.012, 5),
          );
          m.at({ at: [bx, 0.3, bz], scale: 2 }, () => cup(m, 0, 0, 0, 'tomato'));
        });
        rope(m, [v(bx, 2.78, bz), v(bx, 0.68, bz)], 'honey-', 0.012);
      },
    );
    m.solidRound(bx, bz, 0.26, 0.5);
  },
});

/** The pile of rooms: they needed one more room, three times. */
const room: RoomRecipe = {
  v: 1,
  id: 'R003-2',
  name: 'Pile of rooms',
  w: 8.4,
  d: 5.9,
  h: 3.5,
  floor: 'check',
  paper: 'plain',
  dim: 0.2,
  paint: {
    floor: 'sunflower',
    floor2: 'honey',
    wood: 'larch',
    trim: 'snow',
    wall: 'violet',
    one: 'teal',
    two: 'fuchsia',
    three: 'tomato',
  },
  openings: [
    { kind: 'door', wall: 'front', along: -0.9, w: 1.25, h: 2.25, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.8, w: 2, h: 1.25, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.25, h: 1.3 },
    { kind: 'window', wall: 'back', along: 3.1, w: 1.25, h: 1.4 },
    { kind: 'window', wall: 'left', along: 1.6, w: 1, h: 1, up: 1.7, top: 'round' },
  ],
  pieces: [
    { p: 'in_r003_2_pile', wall: ['back', -1.4] },
    { p: 'in_plant', at: [-1.02, 0.9, 1.1], o: { h: 0.5, kind: 2 } },
    { p: 'in_counter', wall: ['left', -1.5], o: { w: 2, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2, 0, -2] },
    { p: 'in_floor_lamp', at: [0.25, 0, -2.55], o: { skin: 'fuchsia' } },
    { p: 'in_bed', wall: ['right', 1.75], o: { w: 1.5, l: 1.9, pattern: 'patch', quilt: 'three' } },
    { nook: 'bed', wall: ['back', 3.2] },
    { nook: 'fond', at: [-3.3, 0, 0.2], deg: -20 },
    { p: 'in_doormat', at: [-0.9, 0, -2.5] },
    { nook: 'pet', at: [-1.1, 0.02, -1.3], deg: 30 },
  ],
};
export default room;
