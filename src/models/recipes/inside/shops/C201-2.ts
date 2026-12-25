import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  beside,
  cloud,
  during,
  except,
  flat,
  passing,
  satin,
  shiny,
  smile,
  TAU,
} from './_towers';

/** The star office: an agency for stars. The big one off the roof is having its shine seen to. */

/** A fat star with a face, its middle at 0, looking along −z. */
function starOn(m: RoomMaker, r: number, c: string, mood: string, glow: number): void {
  const d = r * 0.3;
  m.part(c, (t) => board(t, star(5, r, r * 0.56), -d / 2, d, r * 0.13), { gloss: 0.8, glow, casts: true });
  const z = -d / 2 - 0.004;
  const [ey, eg] = [r * 0.1, r * 0.2];
  if (mood === 'asleep' || mood === 'sick')
    m.part('navy', (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([s * eg - r * 0.09, ey, z], [s * eg, ey - r * 0.12, z], [s * eg + r * 0.09, ey, z], 3),
          r * 0.022,
          4,
        );
    });
  else if (mood !== 'shades')
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          if (mood === 'wink' && s > 0)
            pipe(t, [v(s * eg - r * 0.09, ey, z), v(s * eg + r * 0.09, ey + r * 0.03, z)], r * 0.026, 4);
          else ball(t, s * eg, ey, z, r * 0.075, 1.3, 9, 5);
      },
      shiny,
    );
  if (mood === 'shades') shades(m, r * 0.62, 0, ey, z - r * 0.03);
  if (mood === 'sing')
    m.part('wine', (t) => board(t, round(12, r * 0.13, 0, -r * 0.2, 1.2), z - 0.004, 0.02), flat);
  else if (mood === 'sick') m.part('navy', (t) => smile(t, 0, -r * 0.24, z, r * 0.2, r * 0.022, -0.35));
  else m.part('navy', (t) => smile(t, 0, -r * 0.1, z, r * 0.34, r * 0.024));
  m.part(
    'coral',
    (t) => {
      for (const s of [-1, 1]) board(t, round(9, r * 0.075, s * r * 0.36, -r * 0.08), z - 0.003, 0.01);
    },
    flat,
  );
}

/** Sunglasses, `w` across. */
function shades(m: RoomMaker, w: number, x: number, y: number, z: number, c = 'ink'): void {
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1])
        board(
          t,
          [p(-0.21, 0.13), p(0.21, 0.15), p(0.17, -0.1), p(0.03, -0.17), p(-0.13, -0.12)].map(([a, b]) =>
            p(x + s * (0.27 + a) * w, y + b * w),
          ),
          z - 0.03 * w,
          0.06 * w,
          0.02 * w,
        );
      box(t, x - 0.1 * w, x + 0.1 * w, y + 0.06 * w, y + 0.13 * w, z - 0.02 * w, z + 0.02 * w);
    },
    shiny,
  );
  m.part(
    'periwinkle',
    (t) => {
      for (const s of [-1, 1])
        board(
          t,
          [p(0.12, 0.08), p(0.17, 0.08), p(0.08, -0.06), p(0.05, -0.05)].map(([a, b]) =>
            p(x + s * 0.27 * w + a * w * 0.8, y + b * w),
          ),
          z - 0.034 * w,
          0.004,
        );
    },
    flat,
  );
}

const LINES: Record<string, string[]> = {
  smile: ['I’m available from about nine.', 'I do birthdays, ships and three wise men.'],
  wink: ['I’m a double act. She’s behind me.', 'Twinkle? That’s extra.'],
  sing: ['La la LAAA. Sorry. Warming up.', 'I was very big in the Plough.'],
  shades: ['No pictures. Well. One picture.', 'It’s very bright in here. It’s me.'],
  asleep: ['Days off are the hard part.', 'Shh. On nights this week.'],
};

/** One of the agency's stars, on its bracket on the wall. Tapped, it is turned up. */
export const wallStar = piece({
  id: 'in_c201_2_star',
  name: 'A star, on the books',
  shelf: 'lights',
  zero: 'wall',
  params: {
    r: size('How big', 0.4, 0.15, 0.9, 0.01),
    c: skin('sunflower'),
    mood: pick('Mood', ['smile', 'wink', 'sing', 'shades', 'asleep'], 'smile'),
  },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(0, 0, -0.02), v(0, 0, -0.16)], 0.03, 6);
        drum(t, 0, 0, 0, 0.001, 0.001, 3, 0);
      },
      shiny,
    );
    m.part('slate', (t) => board(t, round(18, o.r * 0.95), -0.05, 0.05, 0.015), satin);
    m.toy(
      {
        name: 'star',
        dusk: o.mood !== 'asleep',
        sound: 'chime',
        note: Math.round((0.5 - o.r) * 34),
        says: LINES[o.mood]!,
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 2.6 + o.r }, () =>
          m.at({ at: [0, 0, -0.17 - o.r * 0.15] }, () => starOn(m, o.r, o.c, o.mood, 0.62)),
        );
        // (What it gives off: thin rays, there while it is up.)
        appears(m, [0, 0, -0.08], () =>
          m.part(
            'neonyellow',
            (t) => {
              around(
                10,
                (c, s, i) => {
                  const [a, b] = [o.r * 1.08, o.r * (i % 2 ? 1.28 : 1.45)];
                  pipe(t, [v(c * a, s * a, -0.08), v(c * b, s * b, -0.08)], [0.016, 0.004], 4);
                },
                0.314,
                0.314 + TAU,
              );
            },
            { glow: 1, casts: false },
          ),
        );
        m.lamp([0, 0, -0.75], 'bulb', 0.35 + o.r, 3.6);
      },
    );
  },
});

/** The big one, off the roof: it has come down for a polish, and a cloud is doing it. */
export const celebrity = piece({
  id: 'in_c201_2_celebrity',
  name: 'The star of the roof',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.2, 0.7, 1.5, 0.05) },
  build(o, m) {
    const { r } = o;
    // Its dais, with bulbs round the rim, as at the theatre.
    m.part('wine', (t) => drum(t, 0, 0, 0, 0.2, r * 1.12, 30, 0.03), { gloss: 0.5 });
    m.part('gold', (t) => hoop(t, 0, 0.19, 0, r * 1.12, 0.035, 30, 5), shiny);
    m.part('bulb', (t) => around(16, (c, s) => ball(t, c * r * 1.13, 0.1, s * r * 1.13, 0.045, 1, 7, 4)), {
      glow: 1,
      casts: false,
    });
    m.solidRound(0, 0, r * 1.12, 1.4);
    m.toy(
      {
        name: 'the big star',
        dusk: true,
        on: true,
        sound: 'cheer',
        says: [
          'No autographs. All right. One. To whom?',
          'Is this my good side? They’re all my good side. There are five.',
          'I used to be a gas, you know.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.025, every: 3.2 }, () => {
          m.at({ at: [0, 0.2 + r * 0.81, 0.05] }, () => {
            starOn(m, r, 'sunflower', 'shades', 0.5);
            // Bulbs all round it, as on the roof.
            m.part(
              'bulb',
              (t) => {
                for (const [x, y] of star(5, r * 0.84, r * 0.44)) ball(t, x, y, -r * 0.16, 0.05, 1, 7, 4);
              },
              { glow: 1, casts: false },
            );
            // A silk scarf, for the throat. It hasn't one.
            m.part(
              'flamingo',
              (t) => {
                pipe(
                  t,
                  bend(
                    [-r * 0.5, -r * 0.3, -r * 0.2],
                    [0, -r * 0.56, -r * 0.34],
                    [r * 0.5, -r * 0.3, -r * 0.2],
                    7,
                  ),
                  0.075,
                  7,
                );
                pipe(
                  t,
                  [
                    v(r * 0.26, -r * 0.42, -r * 0.27),
                    v(r * 0.34, -r * 0.62, -r * 0.3),
                    v(r * 0.3, -r * 0.84, -r * 0.3),
                  ],
                  [0.07, 0.085, 0.06],
                  6,
                );
              },
              { gloss: 0.4 },
            );
          });
        });
        m.lamp([0, r, -1.1], 'bulb', 1.35, 6.5);
      },
    );
    m.place([-r - 0.75, 0, -0.9], 'watch', 'stand', -125);
    m.place([r + 0.55, 0, -1.0], 'shop', 'stand', 130);
  },
});

/** A pair of steps, and on it the cloud that does the windows, and the stars. */
export const steps = piece({
  id: 'in_c201_2_steps',
  name: 'Ladder, cloth and cloud',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.7, 1, 2.4, 0.05) },
  build(o, m) {
    const { h } = o;
    m.part('oak', (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.3, 0, -0.4), v(s * 0.22, h, -0.05)], 0.035, 6);
        pipe(t, [v(s * 0.3, 0, 0.42), v(s * 0.22, h, 0.05)], 0.03, 5);
      }
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        soft(
          t,
          -0.29 + 0.07 * k,
          0.29 - 0.07 * k,
          h * k - 0.02,
          h * k + 0.02,
          -0.46 + 0.35 * k,
          -0.33 + 0.35 * k,
          0.01,
        );
      }
      soft(t, -0.28, 0.28, h, h + 0.05, -0.16, 0.16, 0.02);
    });
    m.toy(
      {
        name: 'the cloud',
        kind: 'once',
        secs: 4,
        sound: 'water',
        says: [
          'A light shower, then buffing.',
          'I do windows, stars and weddings.',
          'It’s only a drizzle. I’m saving myself for Thursday.',
        ],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.07, 0], every: 2.4 },
          () => {
            m.at({ at: [0, h + 0.05, 0] }, () => {
              m.part('snow', (t) => cloud(t, 1), { gloss: 0.1 });
              m.part(
                'navy',
                (t) => {
                  for (const s of [-1, 1]) ball(t, 0.02 + s * 0.09, 0.27, -0.2, 0.022, 1.3, 7, 4);
                  smile(t, 0.02, 0.2, -0.215, 0.13, 0.011);
                },
                shiny,
              );
              // The cloth, and an arm of mist to hold it.
              m.part('snow', (t) =>
                pipe(
                  t,
                  bend([0.38, 0.12, -0.05], [0.62, 0.06, -0.12], [0.7, 0.24, -0.16], 4),
                  [0.09, 0.075, 0.06],
                  7,
                ),
              );
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0.7, 0.24, -0.16], by: 0.5, every: 0.8 }, () =>
                m.part(
                  'tomato',
                  (t) => {
                    board(
                      t,
                      [p(0.62, 0.36), p(0.8, 0.4), p(0.98, 0.2), p(0.86, 0.02), p(0.72, 0.1)],
                      -0.24,
                      0.07,
                      0.02,
                    );
                  },
                  { gloss: 0.1 },
                ),
              );
            });
          },
          false,
        );
        for (let i = 0; i < 9; i++)
          during(m, 0.1 + (i % 4) * 0.12, 3.8, () =>
            m.move({ k: 'ride', way: [0, -h, 0], every: 0.7, phase: (i * 0.37) % 1 }, () =>
              m.part(
                'pool',
                (t) => ball(t, -0.36 + i * 0.09, h, -0.05 + ((i * 5) % 3) * 0.05, 0.026, 1.8, 6, 4),
                { gloss: 1, glow: 0.3 },
              ),
            ),
          );
      },
    );
    m.part(
      'teal',
      (t) => {
        drum(t, -0.62, -0.3, 0, 0.32, 0.14, 12, 0.02, 0.19);
        pipe(t, bend([-0.8, 0.3, -0.3], [-0.62, 0.62, -0.3], [-0.44, 0.3, -0.3], 6), 0.012, 4);
      },
      shiny,
    );
    m.part('ice', (t) => drum(t, -0.62, -0.3, 0.27, 0.29, 0.17, 12, 0), { gloss: 1 });
    m.solid(-0.32, 0.32, -0.42, 0.42, 1.6);
    m.solidRound(-0.62, -0.3, 0.18, 0.32);
  },
});

/** Off sick: tucked up, off colour, and dim. */
export const poorly = piece({
  id: 'in_c201_2_poorly',
  name: 'A star that is out',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('coral') },
  build(o, m) {
    // A chair to be ill in.
    m.part(o.skin, (t) => {
      soft(t, -0.55, 0.55, 0.12, 0.42, -0.5, 0.42, 0.1);
      soft(t, -0.55, 0.55, 0.3, 1.12, 0.24, 0.5, 0.12);
      for (const s of [-1, 1]) soft(t, s * 0.54 - 0.12, s * 0.54 + 0.12, 0.1, 0.64, -0.5, 0.42, 0.1);
    });
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) for (const z of [-0.4, 0.36]) ball(t, s * 0.5, 0.06, z, 0.065, 1, 7, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the star who is off sick',
        kind: 'once',
        secs: 3.4,
        sound: 'pop',
        says: [
          'A… a… ATCHOO. Sorry. That was a comet.',
          'He’s come over all dim.',
          'Soup, a blanket, and no twinkling till Monday.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.45, 0], by: 0.12, every: 0.42 }, () =>
          m.at({ at: [0, 0.86, 0.06], lean: 10 }, () => {
            starOn(m, 0.46, 'pistachio', 'sick', 0.28);
            m.part('tomato', (t) => ball(t, 0, 0.0, -0.11, 0.045, 1, 8, 5), { gloss: 0.8, glow: 0.4 });
            // A thermometer, and an ice bag with a knot in it.
            m.part('snow', (t) => pipe(t, [v(-0.05, -0.12, -0.08), v(-0.26, -0.04, -0.28)], 0.016, 5), shiny);
            m.part('tomato', (t) => ball(t, -0.27, -0.035, -0.29, 0.026, 1, 6, 4), shiny);
            m.part(
              'powder',
              (t) => {
                ball(t, 0.02, 0.47, -0.02, 0.17, 0.62, 12, 6);
                drum(t, 0.02, -0.02, 0.55, 0.64, 0.035, 8, 0.01, 0.06);
              },
              { gloss: 0.5 },
            );
          }),
        );
        // The sneeze: small stars, in every direction but one.
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          passing(
            m,
            0.45 + (i % 3) * 0.05,
            1.9 + (i % 4) * 0.2,
            [cos(a) * 1.3, 0.5 + (i % 3) * 0.35, -0.9 + sin(a) * 0.6],
            () =>
              m.part(
                i % 2 ? 'neonyellow' : 'neonpink',
                (t) => board(t, star(5, 0.085, 0.042, 0, 0.86), -0.32, 0.03),
                { glow: 1, casts: false },
              ),
          );
        }
      },
    );
    m.part(
      'denim',
      (t) => {
        soft(t, -0.47, 0.47, 0.4, 0.62, -0.56, 0.08, 0.09);
        soft(t, -0.45, 0.45, 0.06, 0.5, -0.62, -0.5, 0.05);
      },
      { gloss: 0 },
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 5; i++)
          board(t, star(5, 0.07, 0.034, -0.34 + i * 0.17, 0.2 + (i % 2) * 0.12), -0.628, 0.008);
      },
      flat,
    );
    m.solid(-0.66, 0.66, -0.62, 0.5, 1.1);
  },
});

/** The agent's desk is the moon, lying down. He only works nights. */
export const moonDesk = piece({
  id: 'in_c201_2_moondesk',
  name: 'Desk like a moon',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.05, 0.7, 1.5, 0.05), skin: skin('butter') },
  build(o, m) {
    const { r } = o;
    // Its horns point at whoever sits in it.
    const ring: P2[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = 3.5 + (i / 14) * 5.57 - 0.21 + 3.1416;
      ring.push(p(cos(a) * r, sin(a) * r));
    }
    for (let i = 0; i <= 10; i++) {
      const a = 3.5 + ((10 - i) / 10) * 5.57 - 0.21 + 3.1416;
      ring.push(p(cos(a) * r * 0.66, sin(a) * r * 0.66 + r * 0.24));
    }
    const flatOn = (y0: number, y1: number, k: number, t: number[]) => {
      const at = (y: number) => ring.map(([a, b]) => v(a * k, y, b * k));
      const [lo, hi] = [at(y0), at(y1)];
      for (let i = 0; i < 14; i++)
        facing(
          t,
          [
            hi[i]!,
            hi[i + 1]!,
            hi[25 - Math.round(((i + 1) * 10) / 14)]!,
            hi[25 - Math.round((i * 10) / 14)]!,
          ],
          [0, 1, 0],
        );
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const out = i < 15 ? 1 : -1;
        const mid = ring[i]!;
        facing(
          t,
          [lo[i]!, lo[j]!, hi[j]!, hi[i]!],
          [mid[0] * out, 0, (mid[1] - (out < 0 ? r * 0.24 : 0)) * out],
        );
      }
    };
    m.part(o.skin, (t) => flatOn(0.62, 0.76, 1, t), { gloss: 0.8, glow: 0.12, casts: true });
    m.part(`${o.skin}-`, (t) => flatOn(0, 0.62, 0.93, t), { gloss: 0.5 });
    m.part(
      `${o.skin}--`,
      (t) => {
        for (const [x, z, q] of [
          [-0.55, -0.62, 0.12],
          [0.2, -0.84, 0.07],
          [0.72, -0.4, 0.1],
          [-0.84, -0.1, 0.06],
        ] as const)
          drum(t, x * r, z * r, 0.758, 0.763, q * r, 12, 0);
      },
      flat,
    );
    // The pen pot: sunglasses, all of them.
    m.at({ at: [r * 0.62, 0.76, -r * 0.5], scale: 1.5 }, () => {
      m.part('teal', (t) => drum(t, 0, 0, 0, 0.24, 0.11, 12, 0.015, 0.125), shiny);
      (['ink', 'tomato', 'flamingo', 'lagoon'] as const).forEach((c, i) =>
        m.at(
          {
            at: [(i - 1.5) * 0.05, 0.27 + (i % 2) * 0.05, 0.03 - (i % 2) * 0.05],
            tip: (i - 1.5) * -17,
            deg: i * 9 - 12,
          },
          () => {
            shades(m, 0.27, 0, 0.09, 0, c);
            m.part(c, (t) => pipe(t, [v(0, 0.08, 0), v(0, -0.1, 0)], 0.012, 4), shiny);
          },
        ),
      );
    });
    m.toy(
      {
        name: 'telephone',
        kind: 'once',
        secs: 2.4,
        sound: 'ring',
        says: [
          '“He can do Friday. He can do every Friday for nine billion years.”',
          '“You want how many? For a flag?”',
          '“She’s a dwarf, yes. She’s fine about it.”',
        ],
      },
      () =>
        m.at({ at: [-r * 0.45, 0.76, -r * 0.62], deg: 200 }, () => {
          m.part('tomato', (t) => soft(t, -0.14, 0.14, 0, 0.12, -0.12, 0.12, 0.04), shiny);
          m.part('snow', (t) => drum(t, 0, 0, 0.12, 0.135, 0.075, 12, 0.004), shiny);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.16, 0.05], by: 0.16, every: 0.1 }, () =>
            m.part(
              'tomato',
              (t) => {
                pipe(t, bend([-0.17, 0.17, 0.07], [0, 0.24, 0.07], [0.17, 0.17, 0.07], 4), 0.03, 6);
                for (const s of [-1, 1]) drum(t, s * 0.17, 0.07, 0.12, 0.18, 0.052, 9, 0.012);
              },
              shiny,
            ),
          );
        }),
    );
    m.solid(-r, r, -r, -r * 0.1, 0.76);
    m.solid(-r, -r * 0.62, -r * 0.3, r * 0.5, 0.76);
    m.solid(r * 0.62, r, -r * 0.3, r * 0.5, 0.76);
    m.place([0, 0, r * 0.52], 'serve', 'serve', 0);
    m.place([0.1, 0, -r - 0.55], 'shop', 'stand', 180);
  },
});

/** A shooting star, between engagements: he has a case, and can't stop. */
export const shooter = piece({
  id: 'in_c201_2_shooter',
  name: 'Shooting star, waiting',
  shelf: 'show',
  zero: 'middle',
  params: { far: size('How far he goes', 7, 3, 12, 0.5) },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        soft(t, 0.34, 0.86, 0, 0.42, -0.14, 0.14, 0.05);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        pipe(t, bend([0.5, 0.41, 0], [0.6, 0.53, 0], [0.7, 0.41, 0], 4), 0.018, 5);
        for (const x of [0.36, 0.84]) for (const y of [0.05, 0.37]) ball(t, x, y, -0.13, 0.035, 1, 6, 4);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        board(t, star(5, 0.08, 0.04, 0.5, 0.2), -0.15, 0.02);
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        board(t, round(9, 0.06, 0.7, 0.26), -0.15, 0.02);
      },
      flat,
    );
    m.toy(
      {
        name: 'the shooting star',
        kind: 'once',
        secs: 4,
        sound: 'whee',
        says: [
          'There he goes. Quick, wish.',
          'He can only stay a second. That was it.',
          'You’ve just missed him. Oh, no, he’s back.',
        ],
      },
      () => {
        const him = (c = 'marigold') => {
          m.at({ at: [0, 0.62, 0] }, () => starOn(m, 0.42, c, 'smile', 0.55));
        };
        except(m, 0.35, 2.6, () => {
          him();
          m.part(
            'teal',
            (t) => {
              // Roller skates.
              for (const s of [-1, 1]) {
                soft(t, s * 0.24 - 0.08, s * 0.24 + 0.08, 0.09, 0.24, -0.16, 0.1, 0.03);
              }
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-0.11, 0.06])
                  for (const k of [-0.05, 0.05]) ball(t, s * 0.24 + k, 0.045, z, 0.045, 1, 7, 4);
            },
            shiny,
          );
        });
        const across = (t0: number, y: number, z: number, way: -1 | 1) =>
          passing(m, t0, t0 + 0.75, [way * o.far, -0.5, 0], () =>
            beside(m, [way < 0 ? o.far : 0, 0, 0], () =>
              m.at({ at: [0, y, z], tip: way * -24 }, () => {
                starOn(m, 0.34, 'neonyellow', 'smile', 1);
                for (const [c, k] of [
                  ['neonyellow', 0.13],
                  ['flame', 0],
                  ['neonpink', -0.13],
                ] as const)
                  m.part(
                    c,
                    (t) =>
                      pipe(
                        t,
                        [v(-way * 0.2, k, 0.03), v(-way * 0.9, k * 0.8, 0.03), v(-way * 1.9, k * 0.4, 0.03)],
                        [0.075, 0.05, 0.006],
                        6,
                      ),
                    { glow: 1, casts: false },
                  );
              }),
            ),
          );
        across(0.35, 2.7, 0.6, 1);
        across(1.75, 2.2, 0.2, -1);
      },
    );
    m.place([0.4, 0, -0.95], 'watch', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C201-2',
  name: 'Star-sign office',
  w: 10.6,
  d: 7.6,
  h: 3.8,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'navy',
    wall2: 'brick',
    floor: 'dusk',
    floor2: 'dusk',
    trim: 'gold',
    wood: 'mahogany',
    one: 'tomato',
    two: 'sunflower',
    three: 'flamingo',
  },
  says: [
    'We’ve four thousand on the books. You can see most of them for free.',
    'Can you do bright? Can you do brighter?',
    'One’s out sick. The other one is just out.',
    'The sun? She’s not with us. Far too expensive.',
    'We don’t call them “twinklers”. Not in here.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3, w: 2.2, h: 1.8, up: 0.7, c: 'gold' },
    { kind: 'window', wall: 'front', along: -3, w: 2.2, h: 1.8, up: 0.7, c: 'gold' },
    {
      kind: 'window',
      wall: 'left',
      along: 1.5,
      w: 1.5,
      h: 1.5,
      up: 1.2,
      top: 'round',
      bars: 'cross',
      c: 'gold',
    },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0.2, 0, -0.5],
      o: { w: 4.6, d: 4.6, round: true, kind: 'star', a: 'navy', b: 'sunflower' },
    },
    { p: 'in_c201_2_celebrity', at: [0.1, 0, 1.75], o: { r: 1.25 } },
    { p: 'in_c201_2_steps', at: [-1.95, 0, 2.2], deg: 20, flip: true, o: { h: 1.75 } },
    // The books: who is up, who is resting.
    { p: 'in_c201_2_star', wall: ['back', -4.0, 2.85], o: { r: 0.56, c: 'sunflower', mood: 'smile' } },
    { p: 'in_c201_2_star', wall: ['back', -2.65, 2.35], o: { r: 0.44, c: 'flamingo', mood: 'wink' } },
    { p: 'in_c201_2_star', wall: ['back', -3.75, 1.6], o: { r: 0.36, c: 'pool', mood: 'asleep' } },
    { p: 'in_c201_2_star', wall: ['back', 2.6, 2.9], o: { r: 0.46, c: 'mintice', mood: 'sing' } },
    { p: 'in_c201_2_star', wall: ['back', 4.1, 2.5], o: { r: 0.6, c: 'marigold', mood: 'smile' } },
    { p: 'in_c201_2_star', wall: ['left', -0.7, 2.5], o: { r: 0.5, c: 'lilac', mood: 'shades' } },
    { p: 'in_c201_2_star', wall: ['back', 2.9, 1.75], o: { r: 0.32, c: 'coral', mood: 'smile' } },
    { p: 'in_c201_2_star', wall: ['back', -1.45, 3.0], o: { r: 0.3, c: 'lagoon', mood: 'smile' } },
    { p: 'in_c201_2_moondesk', at: [3.55, 0, 1.1], deg: 40, o: { r: 1.0 } },
    { p: 'in_c201_2_poorly', at: [-3.9, 0, 1.6], deg: 24 },
    { p: 'in_c201_2_shooter', at: [-3.5, 0, -1.7], deg: 14 },
    { p: 'in_sofa', at: [3.9, 0, -1.9], deg: -120, o: { w: 1.7, skin: 'wine', pillow: 'sunflower' } },
    { p: 'in_floor_lamp', at: [4.8, 0, -0.6], o: { kind: 'globe', skin: 'butter' } },
    { p: 'in_doormat', at: [0, 0, -3.4], o: { w: 1.4, skin: 'gold' } },
  ],
};
export default room;
