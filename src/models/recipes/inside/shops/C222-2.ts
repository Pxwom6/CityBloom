import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  around,
  bow,
  chip,
  egg,
  flat,
  lit,
  matt,
  paws,
  rod,
  sag,
  satin,
  shiny,
  splat,
  tillOn,
} from './_tall';

/** The lipstick beauty house: the big one winds up out of the floor, and everybody is told they are lovely, and is. */

/** A round bar of something cut off at a slant: a lipstick's business end. */
function bullet(t: Tris, r: number, low: number, high: number, foot: number, n = 20, x = 0, z = 0): void {
  const at = (i: number, y: number | null): V3 => {
    const a = (i / n) * TAU;
    // (High at the back, low towards the street, so that its face is seen.)
    return [x + cos(a) * r, y ?? low + (high - low) * (0.5 + 0.5 * sin(a)), z + sin(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const m = ((i + 0.5) / n) * TAU;
    facing(t, [at(i, foot), at(i + 1, foot), at(i + 1, null), at(i, null)], [cos(m), 0, sin(m)]);
  }
  facing(
    t,
    Array.from({ length: n }, (_, i) => at(i, null)),
    [0, 1, -0.6],
  );
}

/** It winds up. It winds down. It is the right red. */
export const lipstick = piece({
  id: 'in_c222_2_lipstick',
  name: 'Lipstick out of the floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 0.66, 0.3, 0.9, 0.02),
    skin: skin('tomato'),
    up: size('How far up', 1.25, 0.5, 2, 0.05),
  },
  build(o, m) {
    const r = o.r;
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.08, r + 0.34, 28, 0.02);
        lathe(
          t,
          [p(r + 0.13, 0.5), p(r + 0.13, 0.62), p(r + 0.1, 0.66), p(r + 0.03, 0.66), p(r + 0.03, 0.4)],
          28,
        );
      },
      shiny,
    );
    m.part('plum', (t) => lathe(t, [p(r + 0.12, 0.08), p(r + 0.12, 0.52)], 28), satin);
    m.part(
      'plum-',
      (t) =>
        around(20, (c, s) =>
          rod(t, v(c * (r + 0.13), 0.08, s * (r + 0.13)), v(c * (r + 0.13), 0.5, s * (r + 0.13)), 0.045, 5),
        ),
      satin,
    );
    m.toy(
      {
        name: 'great lipstick',
        sound: 'whirr',
        says: [
          'Up. Up. There. That’s your colour.',
          'It’s called Tuesday Red.',
          'Don’t lean on it. We lost a cardigan.',
          'One coat does the whole street.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, o.up, 0] }, () => {
          m.part(
            'gold+',
            (t) => {
              lathe(
                t,
                [p(r + 0.015, 0.45 - o.up), p(r + 0.015, 0.6), p(r - 0.02, 0.64), p(r - 0.06, 0.64)],
                24,
              );
            },
            shiny,
          );
          m.part(o.skin, (t) => bullet(t, r - 0.05, 0.86, 1.62, 0.5, 26), { gloss: 0.9, crease: 40 });
        });
      },
    );
    m.solidRound(0, 0, r + 0.16, 2);
    m.place([0.5, 0, -r - 0.85], 'watch', 'stand', 160);
  },
});

/** A pug's face and what she wears on it, at the middle of her head. */
function pugFace(m: RoomMaker, crown: boolean): void {
  m.part('birch', (t) => egg(t, 0, 0, 0, 0.17, 0.155, 0.15, 12, 7), matt);
  m.part(
    'black',
    (t) => {
      egg(t, 0, -0.045, -0.105, 0.1, 0.075, 0.07, 10, 6);
      for (const s of [-1, 1])
        board(
          t,
          [p(s * 0.08, 0.13), p(s * 0.17, 0.09), p(s * 0.19, -0.02), p(s * 0.12, 0.05)],
          -0.07,
          0.04,
          0.008,
        );
    },
    matt,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.075, 0.035, -0.125, 0.036, 1, 8, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.07, 0.034, -0.148, 0.024, 1.1, 7, 4);
      ball(t, 0, -0.015, -0.175, 0.022, 0.8, 6, 4);
    },
    shiny,
  );
  m.part('flamingo', (t) => egg(t, 0, -0.1, -0.155, 0.025, 0.035, 0.012, 6, 4), satin);
  if (crown) {
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.12, 0.125), p(0.125, 0.165)], 14);
        around(7, (c, s) => lathe(t, [p(0.03, 0.16), p(0, 0.27)], 4, c * 0.12, s * 0.12));
      },
      shiny,
    );
    m.part('neonpink', (t) => ball(t, 0, 0.17, -0.13, 0.022, 1, 6, 4), shiny);
  } else m.at({ at: [0.11, 0.13, -0.04], tip: -16 }, () => bow(m, 'tomato', 0.2, 0));
}

/** (A face pressed flat into a mirror: made as it is, only thin.) */
function pressed(m: RoomMaker, make: () => void): void {
  const from = m.parts.length;
  const o = m.spot([0, 0, 0]);
  const e = m.spot([0, 0, 1]);
  const d: V3 = [e[0] - o[0], e[1] - o[1], e[2] - o[2]];
  const l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  make();
  for (const { t } of m.parts.slice(from))
    for (let k = 0; k < t.length; k += 3) {
      const deep = ((t[k]! - o[0]) * d[0] + (t[k + 1]! - o[1]) * d[1] + (t[k + 2]! - o[2]) * d[2]) / l;
      for (let a = 0; a < 3; a++) t[k + a] = Math.round((t[k + a]! - d[a]! * deep * 0.86) * 1e4) / 1e4;
    }
}

/** A mirror with bulbs all round, a shelf of what it takes, and a stool. `who`: a pug, as the mirror sees her. */
export const mirror = piece({
  id: 'in_c222_2_mirror',
  name: 'Mirror with bulbs',
  shelf: 'walls',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 1.35, 0.9, 2, 0.05),
    skin: skin('plum'),
    who: pick('On the stool', ['nobody', 'pug'], 'nobody'),
  },
  build(o, m) {
    const [k, y0, y1] = [o.w / 2, 1.0, 2.05];
    const line = (g: number): P2[] => [
      p(k + g, y0 - g),
      ...Array.from({ length: 13 }, (_, i) =>
        p(cos((i / 12) * Math.PI) * (k + g), y1 + sin((i / 12) * Math.PI) * (k + g) * 0.8),
      ),
      p(-k - g, y0 - g),
    ];
    m.part('gold', (t) => board(t, line(0.13), -0.09, 0.09, 0.03), shiny);
    m.part('powder', (t) => board(t, line(0), -0.1, 0.012), { gloss: 1 });
    m.part(
      'snow',
      (t) => {
        for (const [x, w] of [
          [0.28, 0.12],
          [0.1, 0.05],
        ] as const) {
          const q = k * x;
          facing(
            t,
            [
              v(q + 0.24, y1 + 0.2, -0.103),
              v(q + 0.24 - w, y1 + 0.2, -0.103),
              v(q - 0.36 - w, y0 + 0.2, -0.103),
              v(q - 0.36, y0 + 0.2, -0.103),
            ],
            [0, 0, -1],
          );
        }
      },
      { gloss: 1, casts: false },
    );
    const rim = line(0.065).slice(1, -1);
    m.toy({ name: 'mirror lights', dusk: true, sound: 'click', says: ['There you are. Lovely.'] }, () => {
      const more = [1.2, 1.55].flatMap((y) => [p(k + 0.065, y), p(-k - 0.065, y)]);
      m.part(
        'bulb',
        (t) => {
          for (const [x, y] of [...rim, ...more]) ball(t, x, y, -0.12, 0.05, 1.1, 7, 4);
        },
        lit,
      );
      m.lamp([0, 1.7, -0.75], 'bulb', 1.5, 4);
    });
    // The shelf.
    m.part(o.skin, (t) => soft(t, -k - 0.1, k + 0.1, 0.72, 0.84, -0.46, 0, 0.04), satin);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [v(s * k * 0.8, 0.72, -0.06), v(s * k * 0.8, 0.45, -0.08), v(s * k * 0.8, 0.02, -0.34)],
            [0.04, 0.03, 0.045],
            6,
          );
      },
      shiny,
    );
    for (const [x, c, h] of [
      [-0.42, 'tomato', 0.24],
      [-0.3, 'lagoon', 0.16],
      [0.34, 'flamingo', 0.2],
      [0.45, 'sunflower', 0.14],
    ] as const) {
      m.part(c, (t) => drum(t, x * o.w, -0.2, 0.84, 0.84 + h, 0.07, 10, 0.02), shiny);
      m.part('gold', (t) => drum(t, x * o.w, -0.2, 0.84 + h, 0.9 + h, 0.045, 8, 0.01), shiny);
    }
    // The stool.
    const z = -1.0;
    m.part(
      'gold',
      (t) => {
        drum(t, 0, z, 0, 0.05, 0.22, 16, 0.02);
        rod(t, v(0, 0, z), v(0, 0.36, z), 0.05, 8);
      },
      shiny,
    );
    m.part('tomato', (t) => drum(t, 0, z, 0.34, 0.47, 0.27, 18, 0.05), { gloss: 0.3 });
    if (o.who === 'pug') {
      m.at({ at: [0.18, 1.5, -0.09], scale: 1.9 }, () =>
        pressed(m, () => {
          m.part('birch-', (t) => egg(t, 0, -0.17, 0.035, 0.15, 0.13, 0.02, 10, 5), matt);
          pugFace(m, true);
        }),
      );
      m.toy(
        {
          name: 'pug',
          kind: 'once',
          secs: 3,
          sound: 'woof',
          says: [
            '“Who’s lovely?” Woof. “Correct.”',
            'She was only looking. Now she’s staying.',
            'That’s how the mirror sees her. It’s a good mirror.',
          ],
        },
        () => {
          m.at({ at: [0, 0.47, z], deg: 118, scale: 1.45 }, () => {
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.4 }, () => {
              m.part(
                'birch',
                (t) => {
                  egg(t, 0, 0.17, 0.06, 0.15, 0.17, 0.16, 11, 7);
                  for (const s of [-1, 1]) {
                    pipe(t, [v(s * 0.08, 0.2, -0.06), v(s * 0.085, 0.02, -0.1)], [0.05, 0.045], 7);
                    egg(t, s * 0.12, 0.05, 0.1, 0.055, 0.05, 0.09, 7, 4);
                  }
                  pipe(
                    t,
                    [v(0, 0.12, 0.2), v(0.03, 0.2, 0.26), v(0, 0.26, 0.24), v(-0.03, 0.21, 0.22)],
                    [0.035, 0.032, 0.028, 0.02],
                    6,
                  );
                },
                matt,
              );
              m.part(
                'tomato',
                (t) => lathe(t, [p(0.12, 0.27), p(0.135, 0.29), p(0.12, 0.315)], 12, 0, -0.01),
                satin,
              );
              m.at({ at: [0, 0.4, -0.05] }, () => pugFace(m, false));
            });
          });
          for (const [i, x] of [-0.4, 0, 0.42].entries())
            m.move({ k: 'flicker', at: [x, 1.4, z + 0.1], by: 0.1, rate: 0.55 + i * 0.1, rise: 0.8 }, () =>
              m.part('neonpink', (t) => board(t, heart(0.26, x, 1.4), z + 0.05, 0.05, 0.015), lit),
            );
        },
      );
      m.place([0.95, 0, z - 0.2], 'work', 'stand', 115);
    } else m.place([0, 0, z], 'shop', 'sit', 180);
    m.solid(-k - 0.1, k + 0.1, -0.46, 0, 1);
    m.solidRound(0, z, 0.24, 0.9);
  },
});

/** A powder compact somebody left open. The puff is the best seat in the shop, and it goes *pff*. */
export const compact = piece({
  id: 'in_c222_2_compact',
  name: 'Open powder compact',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.95, 0.5, 1.3, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'gold',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(r, 0), p(r + 0.05, 0.09), p(r, 0.2), p(r - 0.1, 0.2), p(r - 0.12, 0.14), p(0, 0.14)],
          28,
        ),
      shiny,
    );
    m.part('icing', (t) => drum(t, 0, 0, 0.13, 0.17, r - 0.12, 26, 0.02), matt);
    // The lid, and its mirror.
    m.at({ at: [0, 0.18, r - 0.02], lean: 12 }, () => {
      m.part('gold', (t) => board(t, round(28, r, 0, r), 0, 0.09, 0.03), shiny);
      m.part('powder', (t) => board(t, round(26, r * 0.87, 0, r), -0.012, 0.012), { gloss: 1 });
      m.part(
        'snow',
        (t) =>
          facing(
            t,
            [
              v(0.35, r + 0.5, -0.016),
              v(0.18, r + 0.6, -0.016),
              v(-0.45, r - 0.35, -0.016),
              v(-0.28, r - 0.5, -0.016),
            ],
            [0, 0, -1],
          ),
        { gloss: 1, casts: false },
      );
    });
    m.toy(
      {
        name: 'powder puff',
        kind: 'once',
        secs: 2.4,
        sound: 'thump',
        says: ['Pff!', 'Atchoo. Lovely, though.', 'It gets everywhere. That’s how we know who’s been in.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.8 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.17),
                  p(r * 0.46, 0.17),
                  p(r * 0.56, 0.26),
                  p(r * 0.54, 0.4),
                  p(r * 0.4, 0.47),
                  p(0, 0.47),
                ],
                22,
              );
              around(14, (c, s) => ball(t, c * r * 0.52, 0.3, s * r * 0.52, 0.11, 0.9, 7, 4));
            },
            matt,
          );
          m.part('tomato', (t) => drum(t, 0, 0, 0.46, 0.5, r * 0.32, 18, 0.02), satin);
          m.at({ at: [0, 0.5, -0.02], lean: 80 }, () => bow(m, 'tomato', 0.4, 0));
        });
        around(9, (c, s, i) =>
          m.move(
            { k: 'flicker', at: [c * 0.55, 0.45, s * 0.55], by: 0.1, rate: 0.6 + (i % 4) * 0.12, rise: 0.9 },
            () =>
              m.part(i % 2 ? 'icing' : 'snow', (t) => ball(t, c * 0.55, 0.45, s * 0.55, 0.15, 1, 7, 4), {
                casts: false,
                gloss: 0,
              }),
          ),
        );
      },
    );
    m.solidRound(0, 0, r * 0.55, 0.47);
    m.solid(-r, r, r - 0.3, r + 0.3, 1.6);
    m.step(-r * 0.9, r * 0.9, -r * 0.9, r * 0.6, 0.16);
    m.place([0.1, 0, -r * 0.34], 'rest', 'sit', 0);
  },
});

/** Powder on the floor, and who walked through it. */
export const drift = piece({
  id: 'in_c222_2_drift',
  name: 'Drift of powder',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 0.9, 0.4, 1.6, 0.1), skin: skin('flamingo') },
  build(o, m) {
    m.part(o.skin, (t) => splat(t, 0, 0.012, 0, o.r, 3), { crease: 0, casts: false, gloss: 0 });
    m.part(`${o.skin}+`, (t) => splat(t, 0.05, 0.02, 0.04, o.r * 0.7, 5), {
      crease: 0,
      casts: false,
      gloss: 0,
    });
    // (From here to the stool by the mirror.)
    paws(
      m,
      o.skin,
      Array.from({ length: 14 }, (_, i) => p(-0.5 - i * 0.24, 0.3 + sin(i * 0.5) * 0.22 + i * 0.13)),
      0.014,
      1,
    );
  },
});

/** Scent, in a bottle as tall as you, with a rubber bulb to jump on. */
export const scent = piece({
  id: 'in_c222_2_scent',
  name: 'Big bottle of scent',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.6, 1.4, 0.05), skin: skin('lagoon') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'scent',
          dusk: true,
          sound: 'swish',
          says: [
            'Fsst. That one’s “Wet Dog”. She made it herself.',
            'Notes of toast, and rain, and a bus.',
            'Fsst. Now you smell like a hedge. A posh one.',
          ],
        },
        () => {
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.05),
                  p(0.4, 0.05),
                  p(0.5, 0.2),
                  p(0.47, 0.62),
                  p(0.2, 0.86),
                  p(0.16, 0.95),
                  p(0, 0.95),
                ],
                8,
              ),
            { gloss: 1, glow: 0.45, casts: true, crease: 20 },
          );
          m.lamp([0, 0.6, -0.5], o.skin, 1.3, 3.2);
          for (let i = 0; i < 4; i++)
            m.move(
              {
                k: 'flicker',
                at: [0.32 + i * 0.12, 1.2 + (i % 2) * 0.06, -0.1],
                by: 0.1,
                rate: 0.8 + i * 0.13,
                rise: 0.24,
              },
              () =>
                m.part(
                  'snow',
                  (t) => ball(t, 0.32 + i * 0.12, 1.2 + (i % 2) * 0.06, -0.1, 0.055 + i * 0.012, 1, 6, 4),
                  { casts: false, clear: true },
                ),
            );
        },
      );
      m.part(
        'gold',
        (t) => {
          drum(t, 0, 0, 0, 0.07, 0.42, 16, 0.02);
          drum(t, 0, 0, 0.94, 1.1, 0.19, 14, 0.03);
          ball(t, 0, 1.2, 0, 0.13, 1, 11, 6);
          rod(t, v(0, 1.2, 0), v(0.22, 1.2, -0.06), 0.045, 7);
          pipe(
            t,
            [v(-0.1, 1.2, 0), v(-0.4, 1.28, -0.05), v(-0.62, 1.0, -0.15), v(-0.68, 0.55, -0.22)],
            0.028,
            6,
          );
          for (let i = 0; i < 6; i++) {
            const [c, s] = [cos(i * 1.05), sin(i * 1.05)];
            rod(
              t,
              v(-0.7 + c * 0.03, 0.16, -0.24 + s * 0.03),
              v(-0.7 + c * 0.08, 0.01, -0.24 + s * 0.08),
              0.014,
              4,
            );
          }
        },
        shiny,
      );
      m.part('tomato', (t) => egg(t, -0.7, 0.36, -0.24, 0.17, 0.22, 0.17, 12, 7), { gloss: 0.4 });
    });
    m.solidRound(0, 0, 0.46 * o.s, 1.2);
    m.solidRound(-0.7 * o.s, -0.24 * o.s, 0.16 * o.s, 0.6);
  },
});

/** A row of kisses on the wall. The third is a duck’s. */
export const kisses = piece({
  id: 'in_c222_2_kisses',
  name: 'Kisses on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const lips = (t: Tris, x: number, y: number, s: number, a: number) => {
      const top: P2[] = [
        [-0.5, 0],
        [-0.24, 0.2],
        [-0.09, 0.24],
        [0, 0.17],
        [0.09, 0.24],
        [0.24, 0.2],
        [0.5, 0],
        [0.2, 0.03],
        [0, 0.0],
        [-0.2, 0.03],
      ];
      const low: P2[] = [
        [-0.45, -0.05],
        [-0.18, -0.04],
        [0, -0.07],
        [0.18, -0.04],
        [0.45, -0.05],
        [0.22, -0.23],
        [0, -0.28],
        [-0.22, -0.23],
      ];
      for (const q of [top, low])
        board(
          t,
          q.map(
            ([a0, b0]) => [x + (a0 * cos(a) - b0 * sin(a)) * s, y + (a0 * sin(a) + b0 * cos(a)) * s] as P2,
          ),
          -0.02,
          0.018,
        );
    };
    m.toy(
      {
        name: 'kisses',
        kind: 'once',
        secs: 1.6,
        sound: 'pop',
        says: [
          'Mwah.',
          'That one’s the manager. That one’s the manager’s mum. That one’s a duck.',
          'It’s how we sign in.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.05], every: 0.4 }, () => {
          for (const [c, x, y, s, a] of [
            ['tomato', 1.05, 0.1, 0.62, 0.2],
            ['flamingo', 0.4, -0.14, 0.5, -0.25],
            ['plum', -0.85, 0.02, 0.72, 0.1],
          ] as const)
            m.part(c, (t) => lips(t, x, y, s, a), { ...flat, gloss: 0.8 });
          // (The duck's.)
          m.part(
            'marigold',
            (t) => {
              board(
                t,
                [
                  p(-0.31, 0.26),
                  p(-0.18, 0.34),
                  p(-0.05, 0.34),
                  p(0.08, 0.26),
                  p(0.02, 0.18),
                  p(-0.25, 0.18),
                ],
                -0.02,
                0.018,
              );
              board(t, [p(-0.27, 0.13), p(0.04, 0.13), p(-0.02, 0.05), p(-0.2, 0.05)], -0.02, 0.018);
            },
            { ...flat, gloss: 0.8 },
          );
        }),
    );
  },
});

/** The counter, buttoned like a chair, with every red there is and one green, for the frog. */
export const counter = piece({
  id: 'in_c222_2_counter',
  name: 'Counter of lipsticks',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.6, 1.6, 4, 0.1), skin: skin('plum') },
  build(o, m) {
    const k = o.w / 2;
    const n = Math.round(o.w / 0.34);
    m.part(o.skin, (t) => soft(t, -k, k, 0, 0.88, -0.3, 0.3, 0.06, true), satin);
    m.part(
      'gold',
      (t) => {
        soft(t, -k - 0.04, k + 0.04, 0.87, 0.95, -0.36, 0.36, 0.03);
        for (let i = 0; i < n; i++)
          for (const [y, q] of [
            [0.66, 0],
            [0.44, 0.5],
            [0.22, 0],
          ] as const) {
            const x = -k + 0.17 + (i + q) * ((o.w - 0.34) / (n - 0.5));
            if (x < k - 0.05) ball(t, x, y, -0.3, 0.03, 1, 6, 4);
          }
      },
      shiny,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 1; i < n; i++) chip(t, -k + (i * o.w) / n, 0.08, -0.302, 0.014, 0.74);
      },
      flat,
    );
    ['tomato', 'coral', 'jam', 'flamingo', 'poppy', 'leaf', 'mauve', 'wine', 'marigold'].forEach((c, i) => {
      const [x, z] = [k - 0.24 - i * 0.17, i % 2 ? 0.08 : -0.12];
      m.part('ink', (t) => drum(t, x, z, 0.95, 1.07, 0.058, 9, 0.01), satin);
      m.part('gold', (t) => drum(t, x, z, 1.07, 1.12, 0.05, 9, 0.006), shiny);
      m.part(c, (t) => bullet(t, 0.04, 1.17, 1.26, 1.11, 9, x, z), shiny);
    });
    m.at({ at: [-k + 0.38, 0.95, 0.03] }, () =>
      tillOn(
        m,
        'flamingo',
        ['Ker-ching. That’s lovely on you.', 'And the free sample. And the other free sample.'],
        1.15,
      ),
    );
    m.solid(-k, k, -0.34, 0.34, 0.95);
    m.place([0.1, 0, 0.66], 'serve', 'serve', 0);
    m.place([0.4, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Pearls along the top of the wall, tied up with bows. */
export const pearls = piece({
  id: 'in_c222_2_pearls',
  name: 'String of pearls',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('How long', 3, 1, 8, 0.1),
    n: size('How many dips', 3, 1, 8, 1),
    drop: size('How deep', 0.32, 0.1, 0.8, 0.02),
  },
  build(o, m) {
    const n = Math.round(o.n);
    const each = o.w / n;
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++) {
          const a = -o.w / 2 + i * each;
          for (const [x, y, z] of sag(
            [a, 0, -0.08],
            [a + each, 0, -0.08],
            o.drop,
            Math.max(5, Math.round(each / 0.17)),
          ))
            ball(t, x, y, z, 0.07, 1, 7, 4);
        }
      },
      shiny,
    );
    for (let i = 0; i <= n; i++)
      m.at({ at: [-o.w / 2 + i * each, 0, -0.06] }, () => bow(m, 'tomato', 0.34, 0.4));
  },
});

export const chandelier = piece({
  id: 'in_c222_2_chandelier',
  name: 'Pearl lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.6, 0.3, 2, 0.1) },
  build(o, m) {
    const y = -o.drop - 0.34;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y + 0.36, 0), 0.016, 5);
        lathe(t, [p(0.04, y + 0.3), p(0.12, y + 0.34), p(0.02, y + 0.4)], 12);
        around(20, (c, s) => ball(t, c * 0.36, y + 0.2, s * 0.36, 0.025, 1, 5, 3));
      },
      shiny,
    );
    m.toy(
      {
        name: 'pearl lamp',
        sound: 'chime',
        dusk: true,
        says: ['Tinkle.', 'Real pearls. The oysters come and visit.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            ball(t, 0, y, 0, 0.2, 1, 14, 8);
            around(10, (c, s, i) => {
              for (let j = 0; j < 3; j++)
                ball(
                  t,
                  c * (0.34 - j * 0.045),
                  y + 0.12 - j * 0.12 + (i % 2) * 0.02,
                  s * (0.34 - j * 0.045),
                  0.05,
                  1,
                  6,
                  4,
                );
            });
          },
          { glow: 0.9, gloss: 1, casts: false },
        );
        m.lamp([0, y - 0.1, 0], 'bulb', 1.7, 5.2);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C222-2',
  name: 'Lipstick beauty house',
  w: 10.2,
  d: 7,
  h: 3.9,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'lilac',
    wall: 'shell',
    wall2: 'plum',
    trim: 'gold',
    one: 'plum',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'plum',
  },
  dim: 0.25,
  says: [
    'You look lovely. You looked lovely before. That’s the trouble with this job.',
    'Is it red, or is it very red?',
    'The pug’s a regular. She doesn’t buy anything.',
    'Pucker up. No, not at the till.',
    'A bit of powder. A bit more. Where’ve you gone?',
    'We do hooves on a Thursday.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.6, top: 'arch', glass: true, c: 'plum' },
    { kind: 'window', wall: 'front', along: 3, w: 1.8, h: 1.8, up: 0.8 },
    { kind: 'window', wall: 'front', along: -3, w: 1.8, h: 1.8, up: 0.8 },
    { kind: 'window', wall: 'left', along: -0.5, w: 1.6, h: 1.8, up: 1.25, top: 'round' },
    { kind: 'window', wall: 'right', along: -0.5, w: 1.6, h: 1.8, up: 1.25, top: 'round' },
  ],
  pieces: [
    { p: 'in_c222_2_lipstick', at: [-0.4, 0, 1.45], o: { r: 0.78 } },
    { p: 'in_c222_2_mirror', wall: ['back', -1.4], o: { who: 'pug', w: 1.45 } },
    { p: 'in_c222_2_mirror', wall: ['back', 1.95], o: { w: 1.25 } },
    { p: 'in_c222_2_mirror', wall: [4, 0], o: { w: 1.2 } },
    { p: 'in_c222_2_compact', at: [3.55, 0, -1.55], deg: 22 },
    { p: 'in_c222_2_drift', at: [2.2, 0, -2.3], o: { r: 0.7 } },
    { p: 'in_c222_2_scent', at: [-3.9, 0, 1.75], deg: 10 },
    { p: 'in_c222_2_counter', at: [-3.2, 0, -0.45], deg: 22 },
    { p: 'in_c222_2_kisses', wall: ['back', 0, 2.95] },
    { p: 'in_c222_2_chandelier', at: [2.0, 0, -0.7], o: { drop: 0.35 } },
    { p: 'in_c222_2_pearls', wall: ['back', 0, 3.72], o: { w: 6.4, n: 5 } },
    { p: 'in_doormat', at: [0, 0, -3.05], o: { w: 1.5, skin: 'tomato' } },
  ],
};
export default room;
