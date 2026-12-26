import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import { ball, bend, cos, drum, hoop, lathe, pipe, p, rad, sin, soft, v } from '../../../../inside/shapes';
import { laid } from '../../../kit/shelves/insideHome';
import { shiny, show, rope, hammock, bedding, hat, type HatKind } from './_small';

/** The hat the house is wearing, seen from inside: a straw brim for a ceiling fan. */
export const brim = piece({
  id: 'in_r001_2_brim',
  name: 'Straw-hat fan',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { skin: skin('honey'), band: skin('tomato', 'Ribbon'), r: size('How big', 0.85, 0.5, 1.4, 0.05) },
  build(o, m) {
    const y = -0.62;
    m.part('wood', (t) => pipe(t, [v(0, 0, 0), v(0, y + 0.3, 0)], 0.03, 6));
    m.toy(
      {
        name: 'sun-hat fan',
        on: true,
        sound: 'swish',
        says: ['Hold on to your own.', 'A light breeze, with ribbon.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () => {
          const r = o.r;
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, y),
                  p(r * 0.4, y),
                  p(r, y - 0.1),
                  p(r + 0.02, y - 0.07),
                  p(r * 0.42, y + 0.04),
                  p(r * 0.36, y + 0.26),
                  p(r * 0.2, y + 0.33),
                  p(0, y + 0.34),
                ],
                24,
              );
            },
            { gloss: 0.05 },
          );
          // The plait it is woven in, and a frayed edge.
          m.part(`${o.skin}-`, (t) => {
            for (const k of [0.58, 0.76, 0.93])
              hoop(t, 0, y - 0.1 * ((k - 0.4) / 0.6) + 0.035 - 0.03 * k, 0, r * k, 0.014, 24, 4);
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * Math.PI * 2;
              pipe(
                t,
                [
                  v(cos(a) * r, y - 0.085, sin(a) * r),
                  v(cos(a + 0.05) * (r + 0.1), y - 0.11, sin(a + 0.05) * (r + 0.1)),
                ],
                [0.016, 0.004],
                4,
              );
            }
          });
          m.part(o.band, (t) => {
            lathe(t, [p(r * 0.425, y + 0.035), p(r * 0.4, y + 0.14), p(r * 0.36, y + 0.142)], 24);
            for (const s of [-1, 1])
              pipe(
                t,
                bend(
                  [0, y + 0.1, -r * 0.4],
                  [s * 0.1, y + 0.08, -r * 0.7],
                  [s * 0.16, y - 0.02, -r * 1.05],
                  4,
                ),
                [0.03, 0.05, 0.05, 0.04],
                5,
              );
          });
        }),
    );
  },
});

/** A bed on four ropes. It hasn't gone anywhere yet. */
export const hungBed = piece({
  id: 'in_r001_2_hung_bed',
  name: 'Hanging bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    const [w, l, y] = [1.5, 1.9, 0.34];
    m.solid(-w / 2, w / 2, -l - 0.05, -0.05, 0.75);
    m.toy(
      {
        name: 'hanging bed',
        sound: 'creak',
        says: ['It rocks. That is the whole idea.', 'Nobody has ever been cross in it.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, m.high, 0], by: 0.055, every: 3.2 }, () => {
          m.part(
            'wood',
            (t) => {
              for (let i = 0; i < 5; i++)
                soft(
                  t,
                  -w / 2 - 0.04,
                  w / 2 + 0.04,
                  y - 0.09,
                  y,
                  -l + i * 0.38 - 0.02,
                  -l + i * 0.38 + 0.3,
                  0.02,
                );
              for (const x of [-w / 2, w / 2])
                pipe(t, [v(x, y - 0.1, -l - 0.08), v(x, y - 0.1, -0.02)], 0.045, 7);
            },
            { gloss: 0.35 },
          );
          for (const x of [-w / 2, w / 2])
            for (const z of [-0.08, -l]) {
              rope(m, [v(x, y - 0.1, z), v(x * 0.96, m.high, z * 0.98)], 'honey-', 0.024);
              m.part('linen-', (t) => ball(t, x, y - 0.02, z, 0.05, 1, 7, 4), { gloss: 0 });
            }
          m.at({ at: [0, y, -0.08] }, () => bedding(m, w - 0.12, l - 0.12, 0, o.quilt, { kind: 'stripes' }));
        }),
    );
  },
});

/** The table hangs, and so does everybody at it. */
export const swingTable = piece({
  id: 'in_r001_2_swing_table',
  name: 'Table and swings',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('wood'), seat: skin('one', 'Swings') },
  build(o, m) {
    const [r, h] = [0.58, 0.7];
    m.solidRound(0, 0, r, h);
    m.toy(
      {
        name: 'hanging table',
        kind: 'once',
        secs: 5,
        sound: 'creak',
        says: ['Mind the soup.', 'Pudding comes to you.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, m.high, 0], by: 0.05, every: 2.6 }, () => {
          m.part(o.skin, (t) => drum(t, 0, 0, h - 0.07, h, r, 20, 0.02), { gloss: 0.4 });
          for (let i = 0; i < 3; i++) {
            const a = rad(i * 120 + 30);
            rope(m, [
              v(cos(a) * (r - 0.05), h - 0.05, sin(a) * (r - 0.05)),
              v(cos(a) * 0.03, m.high - 0.7, sin(a) * 0.03),
              v(0, m.high, 0),
            ]);
          }
          laid(m, 'cake', r * 2, r * 2, h, 4, true);
        }),
    );
    for (const [i, deg] of [90, -90, 180].entries())
      m.at({ deg }, () =>
        m.at({ at: [0, 0, 0.98] }, () => {
          m.toy(
            {
              name: 'swing',
              kind: 'once',
              secs: 4,
              sound: 'whee',
              note: i * 3,
              says: ['Whee.', 'Elbows off the ropes.'],
            },
            () =>
              m.move({ k: 'swing', axis: [1, 0, 0], at: [0, m.high, 0], by: 0.09, every: 2.1 }, () => {
                m.part(o.seat, (t) => soft(t, -0.25, 0.25, 0.41, 0.47, -0.17, 0.17, 0.02), { gloss: 0.5 });
                for (const x of [-0.21, 0.21]) rope(m, [v(x, 0.42, 0), v(x, m.high, 0)], 'honey-', 0.02);
              }),
          );
          m.place([0, 0.47, 0], 'eat', 'sit', 0);
        }),
      );
  },
});

/** A bucket off the beach, a good deal too big, and who came home in it. */
export const bucket = piece({
  id: 'in_r001_2_bucket',
  name: 'Beach bucket',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('pool') },
  build(o, m) {
    m.solidRound(0, 0, 0.36, 0.6);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.27, 0), p(0.36, 0.56), p(0.39, 0.58), p(0.39, 0.63), p(0.33, 0.63), p(0.3, 0.5)],
          18,
        );
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        lathe(t, [p(0.316, 0.26), p(0.331, 0.36), p(0.31, 0.36)], 18);
        pipe(t, bend([-0.38, 0.6, 0], [-0.25, 0.2, -0.62], [0.38, 0.6, 0], 8), 0.018, 5);
      },
      shiny,
    );
    m.part('sand', (t) => lathe(t, [p(0.33, 0.5), p(0.2, 0.56), p(0, 0.57)], 14), { gloss: 0 });
    m.toy(
      {
        name: 'crab',
        kind: 'once',
        secs: 3.4,
        sound: 'scratch',
        says: ['Click click.', 'He is only waving. Probably.', 'Came for the weekend. In June.'],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.2, 0] }, () => {
          m.part(
            'poppy',
            (t) => {
              ball(t, 0, 0.6, 0, 0.18, 0.62, 12, 6);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.06, 0.68, -0.08), v(s * 0.07, 0.78, -0.1)], 0.014, 5);
                for (const z of [-0.02, 0.08])
                  pipe(t, [v(s * 0.15, 0.58, z), v(s * 0.26, 0.6, z), v(s * 0.29, 0.52, z)], 0.018, 5);
              }
            },
            { gloss: 0.6 },
          );
          for (const s of [-1, 1])
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [s * 0.16, 0.6, -0.08],
                by: 0.35,
                every: 0.7,
                phase: s > 0 ? 0 : 0.5,
              },
              () =>
                m.part(
                  'poppy',
                  (t) => {
                    pipe(t, [v(s * 0.15, 0.6, -0.08), v(s * 0.27, 0.72, -0.14)], 0.028, 6);
                    ball(t, s * 0.3, 0.78, -0.15, 0.075, 1.1, 8, 5);
                    pipe(t, [v(s * 0.33, 0.82, -0.15), v(s * 0.3, 0.92, -0.15)], [0.035, 0.008], 5);
                    pipe(t, [v(s * 0.26, 0.82, -0.15), v(s * 0.25, 0.9, -0.15)], [0.03, 0.008], 5);
                  },
                  { gloss: 0.6 },
                ),
            );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.8, -0.1, 0.034, 1, 8, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.803, -0.128, 0.015, 1, 6, 4);
            },
            shiny,
          );
        });
      },
    );
  },
});

/** Hats, everywhere there is a nail. One of them isn't empty. */
export const hats = piece({
  id: 'in_r001_2_hats',
  name: 'Wall of hats',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const all: [number, number, HatKind, string, string, number][] = [
      [-1.05, 0.05, 'straw', 'honey', 'tomato', 1.1],
      [-0.42, 0.5, 'bowler', 'plum', 'sunflower', 1.1],
      [-0.4, -0.22, 'beanie', 'coral', 'snow', 1.05],
      [0.28, 0.12, 'sun', 'cream2', 'teal', 1.05],
      [1.02, 0.5, 'sailor', 'snow', 'navy', 1.1],
      [1, -0.18, 'party', 'pool', 'sunflower', 0.9],
    ];
    all.forEach(([x, y, kind, c, c2, s], i) => {
      const it = () => m.at({ at: [x, y, -0.02], lean: -78 }, () => hat(m, kind, c, c2, s));
      if (i !== 3) return it();
      m.toy(
        {
          name: 'biggest hat',
          kind: 'once',
          secs: 3,
          sound: 'boing',
          says: ['There is somebody in that one.', 'He says it is taken.'],
        },
        () => {
          m.move({ k: 'open', axis: [0, 0, 1], at: [x + 0.3, y, 0], by: 0.9 }, it);
          show(m, [x, y, -0.05], () => {
            m.part(
              'leaf',
              (t) => {
                ball(t, x, y, -0.1, 0.1, 0.8, 10, 5);
                for (const k of [-1, 1]) ball(t, x + k * 0.05, y + 0.08, -0.13, 0.035, 1, 7, 4);
              },
              { gloss: 0.6 },
            );
            m.part(
              'ink',
              (t) => {
                for (const k of [-1, 1]) ball(t, x + k * 0.05, y + 0.085, -0.16, 0.016, 1, 6, 3);
              },
              shiny,
            );
          });
        },
      );
    });
  },
});

/** A hammock between two posts, for the sofa they never bought. */
export const slung = piece({
  id: 'in_r001_2_hammock',
  name: 'Hammock',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('three'), stripe: skin('snow', 'Stripes') },
  build(o, m) {
    const L = 2.6;
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          lathe(
            t,
            [p(0, 0), p(0.24, 0), p(0.22, 0.07), p(0.07, 0.1), p(0.06, 1.42), p(0, 1.44)],
            12,
            (s * L) / 2,
            0,
          );
        }
      },
      { gloss: 0.35 },
    );
    m.part('leaf', (t) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + s;
          pipe(
            t,
            bend(
              [(s * L) / 2, 1.42, 0],
              [(s * L) / 2 + cos(a) * 0.3, 1.72, sin(a) * 0.3],
              [(s * L) / 2 + cos(a) * 0.52, 1.38, sin(a) * 0.52],
              4,
            ),
            [0.03, 0.06, 0.05, 0.02, 0.004],
            4,
          );
        }
    });
    m.toy({ name: 'hammock', sound: 'swish', says: ['Five minutes, they said. On Monday.'] }, () =>
      m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.3, 0], by: 0.12, every: 3 }, () =>
        hammock(m, L - 0.12, 1.28, o.skin, o.stripe),
      ),
    );
    for (const s of [-1, 1]) m.solidRound((s * L) / 2, 0, 0.2, 1.5);
    m.solid(-L / 2 + 0.25, L / 2 - 0.25, -0.36, 0.36, 1);
  },
});

/** A basket chair hung from the ceiling like a nest, with a lamp made of a hat over it. */
export const pod = piece({
  id: 'in_r001_2_pod',
  name: 'Basket chair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('crust'), pillow: skin('two', 'Cushion') },
  build(o, m) {
    m.solidRound(0, 0, 0.45, 1.1);
    m.toy(
      {
        name: 'basket chair',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: ['It turns to face whoever is talking.', 'Best seat. Worst for getting out of.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.7, every: 4 }, () => {
          rope(m, [v(0, m.high, 0.05), v(0, 1.72, 0.05)], 'honey-', 0.026);
          m.part(
            o.skin,
            (t) => {
              // Hoops from the top of the nest round behind and under it.
              for (let i = 0; i < 9; i++) {
                const a = rad(-20 + i * 27.5);
                const [c, s] = [cos(a), sin(a)];
                pipe(
                  t,
                  bend(
                    [0, 1.74, 0.05],
                    [c * 0.78, 1.5, s * 0.72 + 0.05],
                    [c * 0.46, 0.62, s * 0.42],
                    5,
                  ).concat([v(0, 0.36, 0)]),
                  0.02,
                  5,
                );
              }
              for (const [y, r] of [
                [1.35, 0.5],
                [0.98, 0.56],
                [0.6, 0.45],
              ] as const)
                pipe(
                  t,
                  Array.from({ length: 10 }, (_, i) =>
                    v(cos(rad(-20 + i * 24.4)) * r, y, sin(rad(-20 + i * 24.4)) * r * 0.93 + 0.02),
                  ),
                  0.026,
                  5,
                );
              pipe(t, bend([0.5, 0.98, -0.18], [0, 0.4, -0.5], [-0.5, 0.98, -0.18], 6), 0.03, 6);
            },
            { gloss: 0.2 },
          );
          m.part(o.pillow, (t) => {
            soft(t, -0.32, 0.32, 0.4, 0.56, -0.3, 0.26, 0.07);
            soft(t, -0.28, 0.28, 0.54, 1.02, 0.2, 0.38, 0.07);
          });
        }),
    );
    m.place([0, 0.56, -0.04], 'rest', 'sit');
  },
});

/** A straw hat with a bulb in it: what else would you do with a spare one? */
export const hatLamp = piece({
  id: 'in_r001_2_hat_lamp',
  name: 'Hat lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.8, 0.3, 2, 0.1), band: skin('one', 'Ribbon') },
  build(o, m) {
    m.toy({ name: 'hat lamp', dusk: true, sound: 'click', says: ['Hat’s on.', 'Hat’s off.'] }, () => {
      rope(m, [v(0, 0, 0), v(0, -o.drop + 0.2, 0)], 'honey-', 0.014);
      m.at({ at: [0, -o.drop, 0] }, () => hat(m, 'sun', 'honey', o.band, 1.15));
      m.part('bulb', (t) => ball(t, 0, -o.drop - 0.03, 0, 0.09, 0.8, 9, 5), { glow: 1, casts: false });
      m.lamp([0, -o.drop - 0.15, 0], 'bulb', 1.3, 6);
    });
  },
});

/** The sun-hat cottage: nothing in it stands if it can hang. */
const room: RoomRecipe = {
  v: 1,
  id: 'R001-2',
  name: 'Sun-hat cottage',
  w: 7.4,
  d: 5.2,
  h: 3,
  floor: 'boards',
  paper: 'half',
  paint: { floor: 'cream', floor2: 'oat', wood: 'larch' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.2, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 2.3, w: 1.3, h: 1.2 },
    { kind: 'window', wall: 'front', along: -2.3, w: 1.3, h: 1.2 },
    { kind: 'window', wall: 'left', along: 1.1, w: 1.3, h: 1.25 },
    { kind: 'window', wall: 'back', along: 0.45, w: 1.4, h: 1.3, up: 1 },
  ],
  pieces: [
    { p: 'in_doormat', at: [0, 0, -2.2] },
    { p: 'in_r001_2_brim', at: [0.1, 0, 0.85] },
    { p: 'in_r001_2_hats', wall: ['back', -2.2, 1.95] },
    { p: 'in_r001_2_hammock', at: [1.95, 0, 1.65] },
    { p: 'in_rug', at: [1.95, 0, 0.7], o: { w: 2.4, d: 1.1, kind: 'stripes', a: 'three', b: 'cream2' } },
    { p: 'in_r001_2_hung_bed', wall: ['back', 2.25], o: { quilt: 'coral' } },
    { p: 'in_curtains', wall: ['back', 0.45, 2.4], o: { w: 1.6, h: 1.4, skin: 'sunflower' } },
    { p: 'in_counter', wall: ['left', -1.3], o: { w: 2, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 0.1], o: { skin: 'cream2', who: 'penguin' } },
    { p: 'in_shelf', wall: ['left', -1.3, 1.75], o: { w: 1.6, of: 'cups' } },
    { p: 'in_r001_2_swing_table', at: [1.4, 0, -1.2], o: { seat: 'coral' } },
    { p: 'in_r001_2_pod', at: [-0.72, 0, 0.62], deg: -30, o: { pillow: 'one' } },
    { p: 'in_r001_2_hat_lamp', at: [1.4, 0, -1.2], o: { drop: 0.85, band: 'one' } },
    { p: 'in_r001_2_hat_lamp', at: [-1.95, 0, -0.2], o: { drop: 0.7, band: 'teal' } },
    { p: 'in_r001_2_bucket', at: [2.3, 0, -2.2] },
    { nook: 'bed', wall: ['right', 1.45] },
    { nook: 'fond', at: [-0.8, 0, 1.9] },
    { nook: 'pet', at: [0.95, 0.02, 0.3], deg: 30 },
    { nook: 'two', at: [-0.85, 0, -0.55] },
  ],
};
export default room;
