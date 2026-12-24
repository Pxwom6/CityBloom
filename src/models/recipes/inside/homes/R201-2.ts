import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { around, bedding, flat, lit, matt, satin, shiny } from './_tower';

/** Icing with drips along its lower edge, `w` wide, hanging `h` down from y 0. */
function drips(w: number, h: number, seed: number): P2[] {
  const n = Math.max(3, Math.round(w / 0.33));
  const e = w / n;
  const out: P2[] = [p(w / 2, 0), p(-w / 2, 0)];
  for (let i = 0; i < n; i++) {
    const long = h * (0.45 + 0.55 * (((i * 5 + seed * 3) % 7) / 6));
    const x = -w / 2 + e * i;
    const r = e * 0.36;
    out.push(p(x + 0.004, -h * 0.34));
    for (let k = 0; k <= 4; k++) {
      const a = Math.PI + (k / 4) * Math.PI;
      out.push(p(x + e / 2 + cos(a) * r, -long + r + sin(a) * r));
    }
  }
  out.push(p(w / 2 - 0.004, -h * 0.34));
  return out;
}

/** A wall is a slice: strawberry below, vanilla above it, chocolate on top, iced; and jam for a skirting board. */
export const layers = piece({
  id: 'in_r201_2_layers',
  name: 'Icing and jam for a wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 4, 0.5, 8, 0.01), top: size('Chocolate layer', 0.85, 0.3, 1.4, 0.05) },
  build(o, m) {
    const h = m.high;
    const w = o.w;
    m.part('choc+', (t) => soft(t, -w / 2, w / 2, h - o.top, h - 0.01, -0.035, 0, 0.01), { casts: false });
    m.part(
      'cream2',
      (t) => soft(t, -w / 2, w / 2, h - o.top - 0.07, h - o.top + 0.03, -0.075, 0, 0.03),
      satin,
    );
    m.at({ at: [0, h + 0.03, 0] }, () =>
      m.part('icing', (t) => board(t, drips(w, 0.62, Math.round(w * 10)), -0.13, 0.12, 0.035), shiny),
    );
    m.part(
      'jam',
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.17, -0.07, 0, 0.03);
        const n = Math.round(w / 0.55);
        for (let i = 0; i < n; i++)
          ball(t, -w / 2 + ((i + 0.5) * w) / n, 0.05, -0.07, 0.1 + 0.03 * (i % 3), 0.5, 8, 3);
      },
      shiny,
    );
  },
});

/** The grown-ups' bed is the bottom tier, with candles round it. */
export const tier = piece({
  id: 'in_r201_2_tier',
  name: 'Bed on a cake',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('pool', 'Quilt') },
  build(o, m) {
    const R = 1.14;
    m.solidRound(0, 0, R + 0.03, 0.8);
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.06, R + 0.14, 24, 0.02), shiny);
    m.part('butter', (t) => drum(t, 0, 0, 0.06, 0.24, R, 24, 0.02), matt);
    m.part('jam', (t) => drum(t, 0, 0, 0.22, 0.28, R + 0.015, 24, 0.02), shiny);
    m.part('butter-', (t) => drum(t, 0, 0, 0.27, 0.45, R, 24, 0.02), matt);
    m.part(
      'milk',
      (t) => {
        drum(t, 0, 0, 0.42, 0.5, R + 0.04, 24, 0.035);
        around(18, (c, s, i) => {
          const l = 0.1 + 0.09 * ((i * 5) % 3);
          pipe(
            t,
            [v(c * (R + 0.02), 0.46, s * (R + 0.02)), v(c * (R + 0.03), 0.44 - l, s * (R + 0.03))],
            [0.07, 0.055],
            6,
          );
        });
      },
      shiny,
    );
    m.at({ at: [0, 0.48, 0.88] }, () => bedding(m, 1.35, 1.72, 0, o.quilt, { c2: 'milk', kind: 'dots' }));
    // A rosette of cream between one candle and the next.
    m.part('milk', (t) =>
      around(
        5,
        (c, s) => lathe(t, [p(0.12, 0.49), p(0.1, 0.56), p(0.05, 0.6), p(0, 0.68)], 8, c * 0.98, s * 0.98),
        0.3,
        2.5,
      ),
    );
    m.toy(
      {
        name: 'candles',
        sound: 'match',
        dusk: true,
        says: [
          'They blow themselves out. Then they think better of it.',
          'Make a wish. Another one. Another one.',
        ],
      },
      () =>
        around(
          5,
          (c, s, i) => {
            const [x, z] = [c * 0.98, s * 0.98];
            const high = 1.25 + 0.2 * (i % 2);
            const skins = ['tomato', 'lagoon', 'sunflower', 'plum', 'leaf'] as const;
            m.part('milk', (t) => drum(t, x, z, 0.48, high, 0.055, 9, 0.02), satin);
            m.part(
              skins[i]!,
              (t) => {
                const way = Array.from({ length: 13 }, (_, k) =>
                  v(x + cos(k * 0.9) * 0.056, 0.52 + (k / 12) * (high - 0.56), z + sin(k * 0.9) * 0.056),
                );
                pipe(t, way, 0.018, 4);
              },
              satin,
            );
            m.move({ k: 'flicker', at: [x, high, z], by: 0, rate: 0.16, rise: 0.001 }, () => {
              m.part(
                'flame',
                (t) =>
                  lathe(
                    t,
                    [p(0, high), p(0.05, high + 0.06), p(0.03, high + 0.14), p(0, high + 0.22)],
                    8,
                    x,
                    z,
                  ),
                lit,
              );
              m.part('bulb', (t) => ball(t, x, high + 0.06, z - 0.02, 0.026, 1.5, 6, 4), lit);
            });
            if (i % 2 === 0) m.lamp([x, high + 0.16, z - 0.1], 'flame', 0.55, 3.6);
          },
          0,
          3.6,
        ),
    );
  },
});

/** Sponge fingers, cream, jam; and it says so on nobody's trousers. */
export const sponge = piece({
  id: 'in_r201_2_sofa',
  name: 'Sponge sofa',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2.1, 1.4, 3, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part(
      'butter',
      (t) => {
        soft(t, -w / 2, w / 2, 0.04, 0.2, -0.86, -0.04, 0.05);
        soft(t, -w / 2, w / 2, 0.3, 0.46, -0.86, -0.04, 0.05);
        soft(t, -w / 2, w / 2, 0.44, 0.92, -0.3, -0.03, 0.06);
      },
      matt,
    );
    m.part('jam', (t) => soft(t, -w / 2 - 0.015, w / 2 + 0.015, 0.18, 0.25, -0.88, -0.03, 0.03), shiny);
    m.part(
      'milk',
      (t) => {
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.24, 0.32, -0.89, -0.03, 0.035);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.88, 1.0, -0.34, -0.02, 0.05);
        const n = Math.round(w / 0.24);
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + ((i + 0.5) * w) / n;
          pipe(t, [v(x, 0.94, -0.3), v(x, 0.8 - 0.07 * ((i * 5) % 3), -0.32)], [0.06, 0.045], 6);
        }
      },
      satin,
    );
    // Arms of sponge finger, sugared; and strawberries for cushions.
    m.part(
      'bread',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * (w / 2 + 0.04), 0.5, -0.84), v(s * (w / 2 + 0.04), 0.52, -0.1)], 0.14, 10);
      },
      matt,
    );
    for (const [x, tip] of [
      [-w * 0.27, 14],
      [w * 0.29, -10],
    ] as const)
      m.at({ at: [x, 0.62, -0.42], tip, lean: -14 }, () => {
        m.part(
          'tomato',
          (t) => lathe(t, [p(0, -0.18), p(0.09, -0.12), p(0.17, 0.03), p(0.15, 0.11), p(0, 0.15)], 12),
          satin,
        );
        m.part('leaf', (t) =>
          around(6, (c, s) =>
            pipe(
              t,
              bend([0, 0.14, 0], [c * 0.08, 0.2, s * 0.08], [c * 0.14, 0.11, s * 0.14], 2),
              [0.03, 0.028, 0.005],
              5,
            ),
          ),
        );
        m.part(
          'butter',
          (t) =>
            around(9, (c, s, i) =>
              ball(
                t,
                c * (0.14 - 0.02 * (i % 3)),
                0.02 - 0.05 * (i % 3),
                s * (0.14 - 0.02 * (i % 3)),
                0.013,
                1.6,
                5,
                3,
              ),
            ),
          flat,
        );
      });
    for (const x of [-w / 4, w / 4]) m.place([x, 0.47, -0.5], 'rest', 'sit');
  },
});

/** The sofa table: a cake stand, its cake under glass, and somebody who has been checking the cake. */
export const stand = piece({
  id: 'in_r201_2_stand',
  name: 'Cake stand',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.32, 0),
            p(0.3, 0.05),
            p(0.08, 0.1),
            p(0.06, 0.2),
            p(0.1, 0.27),
            p(0.07, 0.34),
            p(0.6, 0.38),
            p(0.66, 0.44),
            p(0.62, 0.45),
            p(0.58, 0.41),
            p(0, 0.41),
          ],
          22,
        ),
      shiny,
    );
    const y = 0.41;
    m.part('choc+', (t) => drum(t, 0, 0, y, y + 0.26, 0.4, 20, 0.03), matt);
    m.part(
      'milk',
      (t) => {
        drum(t, 0, 0, y + 0.11, y + 0.15, 0.415, 20, 0.02);
        drum(t, 0, 0, y + 0.24, y + 0.3, 0.42, 20, 0.03);
        around(14, (c, s, i) =>
          pipe(
            t,
            [v(c * 0.4, y + 0.27, s * 0.4), v(c * 0.41, y + 0.2 - 0.05 * (i % 3), s * 0.41)],
            [0.05, 0.04],
            5,
          ),
        );
      },
      satin,
    );
    m.part('jam', (t) => around(8, (c, s) => ball(t, c * 0.31, y + 0.33, s * 0.31, 0.05, 1, 8, 5)), shiny);
    m.toy(
      {
        name: 'cake stand',
        sound: 'pop',
        says: [
          'Quality control. He says it needs another look.',
          'He lives in the middle layer. It’s nice there.',
        ],
      },
      () => {
        // The mouse, up out of a hole of his own.
        m.part('coffee', (t) => drum(t, 0, 0, y + 0.29, y + 0.305, 0.13, 12, 0.005), flat);
        m.move({ k: 'open', way: [0, 0.34, 0] }, () =>
          m.at({ at: [0, y + 0.02, 0] }, () => {
            m.part(
              'mist',
              (t) => {
                lathe(t, [p(0, 0), p(0.09, 0), p(0.1, 0.07), p(0.06, 0.18), p(0, 0.19)], 10);
                ball(t, 0, 0.22, -0.015, 0.075, 0.95, 9, 6);
                for (const s of [-1, 1]) ball(t, s * 0.075, 0.29, 0.01, 0.045, 1, 8, 4);
              },
              matt,
            );
            m.part('shell-', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.075, 0.29, -0.018, 0.03, 1, 7, 4);
              ball(t, 0, 0.21, -0.095, 0.018, 1, 6, 4);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.033, 0.245, -0.075, 0.012, 1, 6, 4);
              },
              shiny,
            );
            m.part('milk', (t) => {
              drum(t, 0, 0, 0.29, 0.34, 0.05, 9, 0.01);
              ball(t, 0, 0.36, 0, 0.07, 0.6, 9, 4);
            });
          }),
        );
        m.move({ k: 'open', way: [0, 0.62, 0] }, () => {
          m.part(
            'ice',
            (t) => {
              lathe(
                t,
                [p(0.52, y + 0.03), p(0.52, y + 0.36), p(0.4, y + 0.56), p(0.2, y + 0.65), p(0, y + 0.67)],
                20,
              );
            },
            { clear: true, gloss: 1 },
          );
          m.part(o.skin, (t) => ball(t, 0, y + 0.73, 0, 0.06, 1, 10, 6), shiny);
        });
      },
    );
  },
});

/** The one off the top. It has a stalk, and a bounce. */
export const cherry = piece({
  id: 'in_r201_2_cherry',
  name: 'The cherry',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.36, 0.2, 0.6, 0.02) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'cherry',
        kind: 'once',
        secs: 1.4,
        sound: 'boing',
        says: ['The one off the top. We drew straws.', 'Boing.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.7 }, () => {
          m.part(
            'tomato',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0),
                  p(r * 0.55, 0.03),
                  p(r, r * 0.8),
                  p(r * 0.86, r * 1.36),
                  p(r * 0.4, r * 1.56),
                  p(0, r * 1.44),
                ],
                18,
              ),
            shiny,
          );
          m.part('leaf-', (t) =>
            pipe(
              t,
              bend([0, r * 1.42, 0], [0.02, r * 2.4, 0], [0.24, r * 2.9, 0.06], 5),
              [0.022, 0.02, 0.018, 0.02, 0.03],
              6,
            ),
          );
        }),
    );
    m.place([0, r * 1.45, 0], 'rest', 'sit');
  },
});

/** Hundreds and thousands, spilt by somebody small. */
export const sprinkles = piece({
  id: 'in_r201_2_sprinkles',
  name: 'Spilt sprinkles',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far', 1.2, 0.3, 3, 0.1) },
  build(o, m) {
    const skins = ['tomato', 'lagoon', 'sunflower', 'leaf', 'plum'];
    skins.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let i = q; i < 45; i += 5) {
            const a = i * 2.4;
            const k = o.r * Math.sqrt((i + 1) / 46);
            const [x, z] = [cos(a) * k, sin(a) * k * 0.7];
            const [dx, dz] = [cos(i * 1.3) * 0.06, sin(i * 1.3) * 0.06];
            pipe(t, [v(x - dx, 0.022, z - dz), v(x + dx, 0.022, z + dz)], 0.022, 5);
          }
        },
        { gloss: 0.8, casts: false },
      ),
    );
    // The tub they were in.
    m.toy(
      {
        name: 'sprinkles',
        kind: 'once',
        secs: 2,
        sound: 'pop',
        says: ['There’s one in every slipper in this flat.'],
      },
      () =>
        m.at({ at: [0, 0.13, 0], tip: 90, deg: 24 }, () => {
          m.part('snow', (t) => drum(t, 0, 0, -0.2, 0.14, 0.13, 14, 0.02), shiny);
          m.part('coral', (t) => drum(t, 0, 0, -0.14, 0.06, 0.134, 14, 0.01), satin);
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.4, every: 0.5 }, () =>
            skins.forEach((c, i) =>
              m.part(c, (t) => ball(t, cos(i * 1.26) * 0.06, 0.17, sin(i * 1.26) * 0.06, 0.035, 1, 6, 4)),
            ),
          );
        }),
    );
  },
});

/** A fork as tall as a hat stand, which it is. */
export const fork = piece({
  id: 'in_r201_2_fork',
  name: 'Fork for coats',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: { coat: skin('two', 'Coat') },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.24, 14, 0.02);
        pipe(t, [v(0, 0, 0), v(0, 0.9, 0), v(0, 1.35, 0)], [0.05, 0.03, 0.045], 8);
        soft(t, -0.17, 0.17, 1.32, 1.46, -0.03, 0.03, 0.028);
        for (const x of [-0.14, -0.047, 0.047, 0.14])
          pipe(t, [v(x, 1.42, 0), v(x, 1.7, -0.02), v(x, 1.86, -0.06)], [0.028, 0.025, 0.012], 6);
      },
      shiny,
    );
    m.at({ at: [0.14, 1.72, -0.07] }, () => {
      m.part(
        o.coat,
        (t) => {
          lathe(t, [p(0.22, -0.86), p(0.12, -0.2), p(0.03, 0)], 10);
          pipe(t, [v(0.09, -0.14, 0), v(0.2, -0.55, -0.02)], [0.05, 0.055], 6);
        },
        matt,
      );
    });
    m.part(
      'sunflower',
      (t) => {
        hoop(t, -0.14, 1.72, -0.04, 0.12, 0.05, 12, 6);
      },
      matt,
    );
  },
});

/** A pendant like a meringue. */
export const meringue = piece({
  id: 'in_r201_2_meringue',
  name: 'Meringue lamp',
  shelf: 'lights',
  zero: 'ceiling',
  params: { drop: size('How far down', 1, 0.3, 2.4, 0.1), skin: skin('milk') },
  build(o, m) {
    m.toy(
      {
        name: 'meringue',
        sound: 'click',
        dusk: true,
        says: ['Soft in the middle.', 'Not to be eaten before bedtime.'],
      },
      () => {
        m.part('trim', (t) => pipe(t, [v(0, 0, 0), v(0, -o.drop, 0)], 0.012, 5));
        m.part(
          o.skin,
          (t) => {
            for (let i = 0; i < 4; i++) dome(t, 0, -o.drop - 0.12 * i, 0, 0.09 + i * 0.075, 0.15, 14, 3);
            around(9, (c, s) => ball(t, c * 0.29, -o.drop - 0.36, s * 0.29, 0.06, 0.9, 7, 4));
          },
          { glow: 0.5, casts: false, gloss: 0.4 },
        );
        m.part('bulb', (t) => ball(t, 0, -o.drop - 0.42, 0, 0.1, 1, 9, 5), lit);
        m.lamp([0, -o.drop - 0.5, 0], 'bulb', 1, 5);
      },
    );
  },
});

/** The layer cake flats: nine storeys of it, and nobody has ever moved out hungry. */
const room: RoomRecipe = {
  v: 1,
  id: 'R201-2',
  name: 'Layer cake flats',
  w: 8.8,
  d: 6,
  h: 3.5,
  shape: 'cut',
  floor: 'boards',
  paper: 'half',
  paint: { wall: 'butter', wall2: 'icing', trim: 'cream2', floor: 'crema', floor2: 'butter', wood: 'toast' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.2, h: 2.3, top: 'arch', c: 'coral' },
    { kind: 'window', wall: 'front', along: 1.8, w: 1.6, h: 1.2 },
    { kind: 'window', wall: 3, along: -1.7, w: 1.3, h: 1.2, up: 1.25, bars: 'middle', c: 'milk' },
    { kind: 'window', wall: 3, along: 0.2, w: 1.3, h: 1.2, up: 1.25, bars: 'middle', c: 'milk' },
    { kind: 'window', wall: 5, along: -0.4, w: 1.3, h: 1.2, up: 1.25, bars: 'middle', c: 'milk' },
  ],
  pieces: [
    { p: 'in_r201_2_layers', wall: [1, 0], o: { w: 4.5 } },
    { p: 'in_r201_2_layers', wall: [2, 0], o: { w: 1.98 } },
    { p: 'in_r201_2_layers', wall: [3, 0], o: { w: 5.86 } },
    { p: 'in_r201_2_layers', wall: [4, 0], o: { w: 1.98 } },
    { p: 'in_r201_2_layers', wall: [5, 0], o: { w: 4.5 } },
    { p: 'in_r201_2_tier', at: [-2.35, 0, 1.45] },
    { p: 'in_r201_2_sofa', at: [1.35, 0, 2.85] },
    { p: 'in_r201_2_stand', at: [1.35, 0, 1.1] },
    { p: 'in_r201_2_cherry', at: [0.05, 0, 1.35] },
    { p: 'in_r201_2_meringue', at: [2.4, 0, -1.4], o: { drop: 1.2 } },
    { p: 'in_r201_2_sprinkles', at: [-0.35, 0, -0.5] },
    { p: 'in_r201_2_fork', at: [-2.5, 0, -2.5], deg: 20 },
    { p: 'in_counter', wall: [5, -0.35], o: { w: 1.9, skin: 'pool', has: 'both' } },
    { p: 'in_shelf', wall: [4, 0, 1.45], o: { w: 1.2, of: 'cups', skin: 'milk' } },
    { nook: 'fond', at: [3.45, 0, 1.75], deg: 45 },
    { nook: 'table', at: [2.4, 0, -1.5] },
    { p: 'in_pendant', at: [2.4, 0, -1.5], o: { kind: 'ball', drop: 1.4, skin: 'icing', power: 1.1 } },
    { nook: 'bed', wall: [1, 1.5] },
    { nook: 'bed', wall: [1, 0.02] },
    { nook: 'pet', at: [0.6, 0, 0.05], deg: 30 },
    { p: 'in_doormat', at: [-1.4, 0, -2.6], o: { skin: 'choc' } },
  ],
};
export default room;
