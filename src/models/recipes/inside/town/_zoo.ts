import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, facing, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { folk, HEAD, type Folk } from '../../../kit/shelves/insideFolk';
import { penguin } from '../../../kit/shelves/insideShop';
import { TAU, egg, eyes, flat, half, lit, rod, shiny } from './_town';

/** The zoo from the other side: where they live when nobody is looking. They have a telly. We are on it. */

export const ANIMALS = [
  'lion',
  'monkey',
  'koala',
  'panda',
  'kangaroo',
  'elephant',
  'giraffe',
  'capybara',
  'penguin',
  'flamingo',
  'turtle',
  'echidna',
] as const;
type Who = (typeof ANIMALS)[number];
type Pose = Pick<Folk, 'arms' | 'sit' | 'asleep' | 'body'> & { bare?: boolean };
const SIDES = [-1, 1] as const;

/** A lion's hair, `k` times what it should be; zero in the middle of the head. */
function mane(m: RoomMaker, k = 1): void {
  m.part(
    'rust',
    (t) => {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU;
        ball(t, cos(a) * 0.21 * k, sin(a) * 0.2 * k + 0.01, 0.05, 0.1 * k, 1, 8, 5);
      }
      ball(t, 0, 0, 0.19 * k - 0.07, 0.19 * k, 1, 10, 6);
    },
    { gloss: 0.1 },
  );
}

/** Each of them, about a metre tall, facing −z. */
export function beast(m: RoomMaker, who: Who, f: Pose = {}): void {
  const at = (c: string, more: Partial<Folk> = {}) => {
    const { bare: _, ...pose } = f;
    folk(m, { c, ...more, ...pose });
  };
  if (who === 'lion')
    at('marigold', {
      ...({ belly: 'cream', ear: 'round', muzzle: 'cream', nose: 'bark', tail: 'long' } as const),
      head: () => !f.bare && mane(m),
    });
  else if (who === 'monkey')
    at('walnut', {
      ...({ belly: 'biscuit', ear: 'none', muzzle: 'biscuit', tail: 'long' } as const),
      head: () => {
        // Ears out at the sides, and a pale face, or it is a bear.
        m.part('walnut', (t) => {
          for (const s of SIDES) egg(t, s * 0.225, 0.01, 0.02, 0.085, 0.1, 0.04, 10, 6);
        });
        m.part('biscuit', (t) => {
          for (const s of SIDES) {
            egg(t, s * 0.23, 0.005, -0.01, 0.055, 0.068, 0.03, 8, 5);
            egg(t, s * 0.072, 0.04, -0.138, 0.092, 0.1, 0.062, 9, 6);
          }
          egg(t, 0, -0.075, -0.155, 0.13, 0.085, 0.09, 11, 6);
        });
      },
    });
  else if (who === 'koala')
    at('mist', {
      ...({ belly: 'snow', ear: 'none', fat: 1.05 } as const),
      head: () => {
        m.part('mist', (t) => {
          for (const s of SIDES) ball(t, s * 0.22, 0.12, 0.01, 0.115, 1, 9, 6);
        });
        m.part('icing', (t) => {
          for (const s of SIDES) ball(t, s * 0.225, 0.115, -0.05, 0.075, 1, 8, 5);
        });
        m.part('ink', (t) => egg(t, 0, -0.01, -0.21, 0.05, 0.075, 0.045, 9, 6), shiny);
      },
    });
  else if (who === 'panda')
    at('snow', {
      ...({ ear: 'round', inner: 'ink', muzzle: 'snow', feet: 'ink', fat: 1.15 } as const),
      head: () => {
        if (!f.asleep)
          m.part('ink', (t) => {
            for (const s of SIDES) ball(t, s * 0.082, 0.04, -0.158, 0.05, 1.15, 8, 5);
          });
      },
    });
  else if (who === 'kangaroo')
    at('rust', {
      ...({ belly: 'cream', ear: 'rabbit', muzzle: 'cream' } as const),
      body: () => {
        f.body?.();
        m.part('rust', (t) =>
          pipe(
            t,
            bend([0, 0.14, 0.14], [0, 0.0, 0.5], [0, 0.14, 0.72], 5),
            [0.1, 0.085, 0.07, 0.05, 0.03],
            8,
          ),
        );
        m.part('oat', (t) => egg(t, 0, 0.2, -0.17, 0.13, 0.11, 0.08, 10, 6), half);
      },
    });
  else if (who === 'elephant')
    at('periwinkle', {
      ...({ ear: 'none', fat: 1.25, feet: 'periwinkle-' } as const),
      head: () => {
        m.part('periwinkle', (t) => {
          for (const s of SIDES) egg(t, s * 0.29, 0.02, 0.04, 0.17, 0.2, 0.035, 12, 6);
          pipe(
            t,
            bend([0, -0.04, -0.18], [0, -0.22, -0.42], [0, -0.02, -0.52], 6),
            [0.08, 0.072, 0.064, 0.056, 0.05, 0.055],
            9,
          );
        });
        m.part('icing', (t) => {
          for (const s of SIDES) egg(t, s * 0.29, 0.01, 0.015, 0.115, 0.145, 0.03, 10, 5);
        });
      },
    });
  else if (who === 'capybara')
    at('oak', {
      ...({ belly: 'crust', ear: 'small', fat: 1.2, nose: 'bark' } as const),
      head: () => {
        m.part('oak', (t) => soft(t, -0.13, 0.13, -0.15, 0.08, -0.36, -0.06, 0.07));
        m.part('bark', (t) => soft(t, -0.085, 0.085, -0.02, 0.07, -0.375, -0.33, 0.02), half);
      },
    });
  else if (who === 'echidna')
    at('bark', {
      ...({ belly: 'crust', ear: 'none' } as const),
      body: () => {
        f.body?.();
        m.part('butter', (t) => {
          for (let i = 0; i < 22; i++) {
            const a = 0.35 + ((i * 0.618) % 1) * 2.45;
            const y = 0.14 + (i % 6) * 0.075;
            const r = 0.18 - (i % 6) * 0.012;
            rod(
              t,
              v(cos(a) * r, y, sin(a) * r),
              v(cos(a) * (r + 0.15), y + 0.05, sin(a) * (r + 0.15)),
              0.018,
              4,
            );
          }
        });
      },
      head: () => {
        m.part('butter', (t) => {
          for (let i = 0; i < 9; i++) {
            const a = 0.2 + (i / 8) * 2.74;
            rod(t, v(cos(a) * 0.17, sin(a) * 0.12, 0.05), v(cos(a) * 0.29, sin(a) * 0.26, 0.11), 0.018, 4);
          }
        });
        m.part('ink', (t) => pipe(t, [v(0, -0.03, -0.18), v(0, -0.06, -0.42)], [0.04, 0.022], 7), shiny);
      },
    });
  else if (who === 'turtle')
    at('meadow', {
      ...({ belly: 'butter', ear: 'none' } as const),
      body: () => {
        f.body?.();
        m.part('leaf', (t) => egg(t, 0, 0.3, 0.12, 0.25, 0.29, 0.17, 14, 8), half);
        m.part(
          'leaf-',
          (t) => {
            for (const [x, y] of [
              [0, 0.32],
              [-0.13, 0.42],
              [0.13, 0.42],
              [-0.13, 0.2],
              [0.13, 0.2],
            ] as const)
              egg(t, x, y, 0.235, 0.055, 0.055, 0.05, 7, 4);
          },
          half,
        );
      },
    });
  else if (who === 'penguin') m.at({ scale: 2.1, at: [0, f.sit ? -0.06 : 0, 0] }, () => penguin(m));
  else if (who === 'flamingo') flamingo(m, 1);
  else {
    // The giraffe: as much neck as will fit indoors.
    giraffeBody(m, f.sit);
    giraffeNeck(m, 0);
  }
}

function giraffeBody(m: RoomMaker, sit = false): void {
  m.part(
    'sunflower',
    (t) => {
      lathe(t, [p(0, 0.03), p(0.16, 0.03), p(0.21, 0.16), p(0.18, 0.34), p(0.1, 0.5), p(0, 0.52)], 12);
      for (const s of SIDES) {
        if (sit) pipe(t, [v(s * 0.1, 0.08, -0.1), v(s * 0.13, 0.07, -0.34)], [0.075, 0.062], 7);
        pipe(t, bend([s * 0.13, 0.42, 0], [s * 0.25, 0.4, 0], [s * 0.26, 0.2, -0.04], 3), 0.05, 6);
      }
    },
    { gloss: 0.15 },
  );
  m.part('oak', (t) => {
    for (const s of SIDES) ball(t, s * 0.11, sit ? 0.09 : 0.045, sit ? -0.37 : -0.07, 0.08, 0.7, 8, 4);
    for (const [x, y, z] of [
      [0.12, 0.3, -0.14],
      [-0.1, 0.2, -0.17],
      [0.02, 0.38, -0.13],
    ] as const)
      egg(t, x, y, z, 0.045, 0.04, 0.03, 7, 4);
  });
}
/** Its neck from 0.4 m up (and as far down as `more` will show) and its head. */
function giraffeNeck(m: RoomMaker, more: number): void {
  m.part(
    'sunflower',
    (t) => {
      pipe(t, [v(0, 0.42 - more, 0.02), v(0, 1.32, 0.0)], [0.085, 0.07], 9);
      egg(t, 0, 1.42, -0.05, 0.13, 0.12, 0.15, 12, 7);
      for (const s of SIDES) {
        egg(t, s * 0.18, 1.47, 0.02, 0.075, 0.035, 0.03, 7, 4);
        rod(t, v(s * 0.05, 1.5, 0), v(s * 0.06, 1.63, 0), 0.016, 5);
      }
    },
    { gloss: 0.15 },
  );
  m.part('cream', (t) => egg(t, 0, 1.38, -0.19, 0.09, 0.075, 0.1, 10, 6));
  m.part('oak', (t) => {
    for (const s of SIDES) ball(t, s * 0.06, 1.65, 0, 0.032, 1, 6, 4);
    for (let i = 0; i * 0.17 < 0.75 + more; i++)
      egg(t, (i % 2 ? 1 : -1) * 0.035, 1.22 - i * 0.17, -0.06, 0.035, 0.045, 0.025, 6, 4);
  });
  eyes(m, 1.46, -0.165, 0.07, 0.034);
}

/** On one leg: `leg` says which. */
function flamingo(m: RoomMaker, leg: 1 | -1, c = 'flamingo'): void {
  m.part(
    c,
    (t) => {
      egg(t, 0, 0.58, 0.06, 0.17, 0.14, 0.23, 13, 7);
      pipe(
        t,
        bend([0, 0.62, -0.1], [0, 0.72, -0.42], [0, 1.02, -0.2], 6),
        [0.055, 0.045, 0.04, 0.04, 0.04, 0.045],
        7,
      );
      ball(t, 0, 1.06, -0.2, 0.075, 1, 9, 6);
      egg(t, 0, 0.6, 0.3, 0.07, 0.06, 0.13, 8, 5);
    },
    half,
  );
  m.part('coral', (t) => {
    const x = leg * 0.04;
    rod(t, v(x, 0.48, 0.05), v(x, 0.02, 0.05), 0.016, 5);
    egg(t, x, 0.015, 0.0, 0.05, 0.015, 0.075, 7, 3);
    pipe(t, [v(-x, 0.48, 0.05), v(-x * 2.4, 0.3, -0.06), v(-x, 0.27, 0.1)], 0.015, 5);
  });
  m.part('snow', (t) => egg(t, 0, 1.05, -0.285, 0.03, 0.028, 0.045, 7, 4), half);
  m.part(
    'ink',
    (t) => {
      pipe(t, [v(0, 1.045, -0.31), v(0, 1.01, -0.355)], [0.024, 0.01], 6);
      for (const s of SIDES) ball(t, s * 0.06, 1.085, -0.235, 0.014, 1.2, 5, 3);
    },
    shiny,
  );
}

/** What they watch of an evening: people, in their natural surroundings. */
export const telly = piece({
  id: 'in_zoo_telly',
  name: 'People, live',
  shelf: 'show',
  zero: 'back',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.42, 1.72, -0.42, -0.08, 0.12);
        soft(t, -0.8, 0.8, 0, 0.36, -0.5, -0.04, 0.05);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [1.2, 0.98]) pipe(t, [v(0.76, y, -0.42), v(0.76, y, -0.46)], 0.065, 10);
        for (const s of SIDES) rod(t, v(s * 0.05, 1.7, -0.25), v(s * 0.4, 2.15, -0.25), 0.016, 5);
      },
      shiny,
    );
    const screen = (c: string, make: () => void) => {
      m.part(
        c,
        (t) =>
          facing(
            t,
            [v(-0.8, 0.56, -0.428), v(0.6, 0.56, -0.428), v(0.6, 1.58, -0.428), v(-0.8, 1.58, -0.428)],
            [0, 0, -1],
          ),
        { ...lit, glow: 0.55 },
      );
      make();
    };
    const somebody = (x: number, y: number, k: number, shirt: string, hat: string) => {
      m.part(
        'peach',
        (t) => {
          egg(t, x, y + 0.34 * k, -0.445, 0.12 * k, 0.125 * k, 0.012, 10, 4);
          for (const s of SIDES)
            egg(t, x + s * 0.2 * k, y + 0.22 * k, -0.445, 0.04 * k, 0.04 * k, 0.012, 6, 3);
        },
        flat,
      );
      m.part(shirt, (t) => egg(t, x, y + 0.08 * k, -0.44, 0.17 * k, 0.17 * k, 0.012, 10, 4), flat);
      m.part(hat, (t) => egg(t, x, y + 0.45 * k, -0.45, 0.14 * k, 0.06 * k, 0.012, 9, 4), flat);
      m.part(
        'ink',
        (t) => {
          for (const s of SIDES)
            egg(t, x + s * 0.04 * k, y + 0.35 * k, -0.459, 0.013 * k, 0.018 * k, 0.004, 5, 3);
        },
        flat,
      );
    };
    m.toy(
      {
        name: 'telly',
        kind: 'once',
        secs: 7,
        sound: 'click',
        then: [
          ['giggle', 0.4],
          ['click', 2.4],
          ['cheer', 2.7],
          ['click', 4.8],
          ['snore', 5.1],
        ],
        says: [
          'It’s people! Oh, look, it’s feeding time.',
          'They come right up to the glass, you know.',
          'The little one’s dropped its ice cream. Nature is cruel.',
          'Shh. This is a repeat, but it’s a good one.',
        ],
      },
      () => {
        // By the glass, waving.
        m.vanish(
          [-0.1, 0.56, -0.42],
          () =>
            screen('sky', () => {
              m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.9 }, () =>
                somebody(-0.45, 0.72, 1.1, 'tomato', 'blue'),
              );
              m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.7 }, () =>
                somebody(0.15, 0.66, 0.85, 'sunflower', 'leaf'),
              );
            }),
          { after: 0.05, lasts: 6.9, flat: true },
        );
        m.cue({ after: 0.05, lasts: 2.35 }, () =>
          m.move({ k: 'show', at: [0, 1, 0], flat: true }, () =>
            screen('meadow', () => {
              // Feeding time.
              somebody(-0.1, 0.7, 1.25, 'pool', 'tomato');
              m.move({ k: 'bob', way: [-0.05, -0.12, 0], every: 0.5 }, () => {
                m.part('flamingo', (t) => egg(t, 0.13, 1.2, -0.465, 0.07, 0.07, 0.01, 9, 4), flat);
                m.part(
                  'crust',
                  (t) =>
                    facing(
                      t,
                      [v(0.08, 1.16, -0.466), v(0.18, 1.16, -0.466), v(0.13, 1.0, -0.466)],
                      [0, 0, -1],
                    ),
                  flat,
                );
              });
            }),
          ),
        );
        m.cue({ after: 2.4, lasts: 2.4 }, () =>
          m.move({ k: 'show', at: [0, 1, 0], flat: true }, () =>
            screen('sunflower', () => {
              // A herd.
              for (let i = 0; i < 5; i++)
                m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.45, phase: i / 5 }, () =>
                  somebody(
                    -0.62 + i * 0.26,
                    0.66,
                    0.62,
                    ['tomato', 'blue', 'leaf', 'plum', 'snow'][i]!,
                    ['snow', 'marigold', 'pool', 'leaf', 'tomato'][i]!,
                  ),
                );
            }),
          ),
        );
        m.cue({ after: 4.8, lasts: 2.15 }, () =>
          m.move({ k: 'show', at: [0, 1, 0], flat: true }, () =>
            screen('navy', () => {
              // Resting, on a bench, as they do.
              m.part(
                'oak',
                (t) =>
                  facing(
                    t,
                    [
                      v(-0.62, 0.74, -0.436),
                      v(0.42, 0.74, -0.436),
                      v(0.42, 0.82, -0.436),
                      v(-0.62, 0.82, -0.436),
                    ],
                    [0, 0, -1],
                  ),
                flat,
              );
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.4 }, () => {
                m.part('tomato', (t) => egg(t, 0.05, 0.92, -0.445, 0.3, 0.11, 0.012, 12, 4), flat);
                m.part('peach', (t) => egg(t, -0.34, 0.94, -0.447, 0.12, 0.12, 0.012, 10, 4), flat);
              });
            }),
          ),
        );
      },
    );
    m.lamp([0, 1.1, -1.1], 'pool', 1.1, 3.4);
    m.place([0, 0, -1.7], 'watch', 'stand', 0);
  },
});

/** Two of them on the sofa, and whose foot is that? */
export const sofa = piece({
  id: 'in_zoo_sofa',
  name: 'Two of them on the sofa',
  shelf: 'seats',
  zero: 'middle',
  params: {
    who: pick('Who', ANIMALS, 'lion'),
    skin: skin('one'),
    s: size('How big they are', 1.15, 0.8, 1.6, 0.05),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.06, 0.42, -0.42, 0.34, 0.09);
        soft(t, -0.95, 0.95, 0.2, 0.95, 0.2, 0.46, 0.1);
        for (const s of SIDES) soft(t, s * 0.98 - 0.13, s * 0.98 + 0.13, 0.06, 0.62, -0.44, 0.4, 0.09);
      },
      { gloss: 0.08 },
    );
    for (const s of SIDES)
      m.toy(
        {
          name: s < 0 ? 'the one with the popcorn' : 'the other one',
          kind: 'once',
          secs: 1.8,
          sound: s < 0 ? 'pop' : 'giggle',
          says:
            s < 0
              ? ['Shove up. …No, you shove up.', 'It’s my turn with the cushion.', 'I’m not on until ten.']
              : [
                  'Do we wave, or do they wave first?',
                  'You’re not on the telly. Are you off the telly?',
                  'We’re not here. We’re “out by the rock”.',
                ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.45 }, () =>
            m.at({ at: [s * 0.42, 0.4, 0.02], deg: s * -9, scale: o.s }, () =>
              beast(m, o.who, { sit: true, arms: s < 0 ? 'front' : 'down' }),
            ),
          ),
      );
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0.72), p(0.1, 0.72), p(0.14, 0.92), p(0, 0.9)], 10, -0.42, -0.36),
      half,
    );
    m.part('butter', (t) => {
      for (let i = 0; i < 7; i++)
        ball(t, -0.42 + cos(i * 0.9) * 0.08 * (i ? 1 : 0), 0.93, -0.36 + sin(i * 0.9) * 0.08, 0.045, 1, 6, 4);
    });
    m.solid(-1.1, 1.1, -0.45, 0.46, 0.95);
  },
});

/** A room for them: the telly on the left, the sofa on the right, their own thing in the middle. */
export function den(o: {
  id: string;
  name: string;
  who: Who;
  paint: Record<string, string>;
  floor?: RoomRecipe['floor'];
  paper?: RoomRecipe['paper'];
  says: string[];
  star: RoomRecipe['pieces'][number];
  /** Where the sofa is, if not in the middle, and how the room is cut. */
  sofa?: { at: [number, number, number]; deg: number };
  size?: [w: number, d: number, h: number];
  window?: 'arch' | 'round' | 'flat';
  more?: RoomRecipe['pieces'];
}): RoomRecipe {
  return {
    v: 1,
    id: o.id,
    name: o.name,
    w: o.size?.[0] ?? 8.6,
    d: o.size?.[1] ?? 6,
    h: o.size?.[2] ?? 3.2,
    floor: o.floor ?? 'boards',
    paper: o.paper ?? 'dado',
    paint: o.paint,
    says: [
      'Mind the tail.',
      'They’re off till ten. Come in, come in.',
      'We don’t tell the visitors about the telly.',
      ...o.says,
    ],
    openings: [
      { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.3, c: 'two' },
      {
        kind: 'window',
        wall: 'back',
        along: 0.6,
        w: 2.2,
        h: 1.4,
        up: 1.4,
        top: o.window ?? 'arch',
        bars: 'middle',
      },
      { kind: 'window', wall: 'left', along: -1.9, w: 1.3, h: 1.3, up: 1.4, bars: 'cross' },
      { kind: 'window', wall: 'front', along: -3, w: 1.6, h: 1.4, up: 1.1 },
    ],
    pieces: [
      o.star,
      { p: 'in_zoo_telly', wall: ['left', 0.7] },
      { p: 'in_zoo_sofa', at: o.sofa?.at ?? [1.4, 0, -0.2], deg: o.sofa?.deg ?? 100, o: { who: o.who } },
      ...(o.more ?? []),
      { p: 'in_pendant', at: [2.6, 0, 0.9], o: { skin: 'three', drop: 0.7 } },
      { p: 'in_pendant', at: [-0.1, 0, -1.5], o: { skin: 'three', drop: 0.6 } },
      { p: 'in_doormat', at: [0.4, 0, -(o.size?.[1] ?? 6) / 2 + 0.4], o: { w: 1.4 } },
    ],
  };
}

export { flamingo, giraffeBody, giraffeNeck, mane, HEAD, SIDES };
