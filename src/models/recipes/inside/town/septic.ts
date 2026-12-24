import { good } from '../../../kit/shelves/insideGoods';
import { candle } from '../../../kit/shelves/insideHome';
import { piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { TAU, around, bx, egg, flat, half, lit, mat, rod, shiny } from './_town';

/** The privy: the smallest room in town, and the only one with a throne. */

/** The throne, with a cistern, a crown and a chain. Pull it, and it is announced. */
export const throne = piece({
  id: 'in_septic_throne',
  name: 'The throne',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('wine') },
  build(o, m) {
    // Two steps up, for the view.
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0, -0.72, 2, 0.14, 1.44, 0.02);
        bx(t, 0, 0.14, -0.56, 1.5, 0.14, 1.12, 0.02);
      },
      half,
    );
    m.step(-1, 1, -1.44, 0, 0.14);
    m.step(-0.75, 0.75, -1.12, 0, 0.28);
    m.part(
      o.skin,
      (t) => {
        mat(t, -0.36, 0.36, -1.44, -1.12, 0.148);
        mat(t, -0.36, 0.36, -1.12, -0.1, 0.288);
        facing(
          t,
          [v(-0.36, 0, -1.448), v(0.36, 0, -1.448), v(0.36, 0.148, -1.448), v(-0.36, 0.148, -1.448)],
          [0, 0, -1],
        );
        facing(
          t,
          [v(-0.36, 0.14, -1.128), v(0.36, 0.14, -1.128), v(0.36, 0.288, -1.128), v(-0.36, 0.288, -1.128)],
          [0, 0, -1],
        );
      },
      flat,
    );
    // The high back: buttoned, gilded, crowned.
    m.part(
      'gold',
      (t) => {
        board(
          t,
          [
            p(-0.56, 0.28),
            p(0.56, 0.28),
            p(0.56, 1.75),
            p(0.36, 1.98),
            p(0, 2.1),
            p(-0.36, 1.98),
            p(-0.56, 1.75),
          ],
          -0.16,
          0.14,
          0.03,
        );
        for (const s of [-1, 1]) {
          ball(t, s * 0.56, 1.84, -0.1, 0.1, 1, 11, 7);
          bx(t, s * 0.52, 0.84, -0.42, 0.14, 0.1, 0.62, 0.04);
          pipe(
            t,
            [v(s * 0.52, 0.28, -0.68), v(s * 0.5, 0.5, -0.66), v(s * 0.52, 0.86, -0.68)],
            [0.065, 0.045, 0.06],
            8,
          );
          ball(t, s * 0.52, 0.91, -0.72, 0.085, 1, 10, 6);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) =>
        board(
          t,
          [
            p(-0.42, 0.7),
            p(0.42, 0.7),
            p(0.42, 1.68),
            p(0.27, 1.84),
            p(0, 1.93),
            p(-0.27, 1.84),
            p(-0.42, 1.68),
          ],
          -0.22,
          0.08,
          0.04,
        ),
      { gloss: 0.1 },
    );
    m.part(
      'gold',
      (t) => {
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < (j % 2 ? 2 : 3); i++)
            ball(t, (i - (j % 2 ? 0.5 : 1)) * 0.26, 0.95 + j * 0.24, -0.222, 0.028, 1, 6, 4);
      },
      shiny,
    );
    // What the throne is, underneath it all.
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [p(0, 0.28), p(0.23, 0.28), p(0.17, 0.4), p(0.19, 0.5), p(0.3, 0.68), p(0.3, 0.74), p(0, 0.74)],
          18,
          0,
          -0.52,
        );
      },
      shiny,
    );
    m.part(
      'mahogany',
      (t) => {
        const ring = Array.from({ length: 19 }, (_, i) =>
          v(cos((i / 18) * TAU) * 0.245, 0.765, -0.52 + sin((i / 18) * TAU) * 0.27),
        );
        pipe(t, ring, 0.065, 7);
      },
      shiny,
    );
    // (The lid is down, and has a cushion on it. This is a palace.)
    m.part('mahogany', (t) => drum(t, 0, -0.52, 0.75, 0.81, 0.27, 20, 0.02), shiny);
    m.part(o.skin, (t) => egg(t, 0, 0.83, -0.52, 0.25, 0.06, 0.25, 14, 6), { gloss: 0.1 });
    m.toy(
      {
        name: 'chain',
        kind: 'once',
        secs: 3.6,
        sound: 'brass',
        says: [
          'Tan-tan-ta-RAAA! …And flush.',
          'His Majesty has washed his hands.',
          'Please don’t clap. Oh, go on then.',
        ],
      },
      () => {
        // A cistern up the wall, its pipe, and a chain with a tassel.
        m.part('snow', (t) => bx(t, 0, 2.5, -0.2, 0.86, 0.44, 0.36, 0.06), shiny);
        m.part(
          'gold',
          (t) => {
            bx(t, 0, 2.92, -0.2, 0.94, 0.07, 0.42, 0.025);
            rod(t, v(0, 2.05, -0.1), v(0, 2.52, -0.1), 0.045, 8);
            board(t, star(5, 0.13, 0.055, 0, 2.72), -0.4, 0.03, 0.01);
          },
          shiny,
        );
        m.move({ k: 'open', way: [0, -0.2, 0] }, () => {
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 7; i++)
                egg(
                  t,
                  0.56,
                  2.46 - i * 0.115,
                  -0.3,
                  i % 2 ? 0.026 : 0.012,
                  0.06,
                  i % 2 ? 0.012 : 0.026,
                  6,
                  4,
                );
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => lathe(t, [p(0.02, 1.7), p(0.06, 1.64), p(0.075, 1.5), p(0, 1.5)], 9, 0.56, -0.3),
            { gloss: 0.1 },
          );
        });
        // The fanfare: two trumpets that come out from behind, with flags on.
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * 0.46, 0.1, -0.04] }, () => {
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(s * 0.3, 1.45, -0.05), v(s * 0.86, 1.75, -0.07)], 0.022, 6);
                pipe(
                  t,
                  [v(s * 0.8, 1.72, -0.07), v(s * 0.92, 1.785, -0.07), v(s * 1.02, 1.84, -0.07)],
                  [0.025, 0.05, 0.125],
                  11,
                );
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) =>
                board(
                  t,
                  [
                    p(s * 0.42, 1.5),
                    p(s * 0.74, 1.67),
                    p(s * 0.74, 1.3),
                    p(s * 0.58, 1.36),
                    p(s * 0.42, 1.13),
                  ] as P2[],
                  -0.08,
                  0.02,
                ),
              { gloss: 0 },
            );
          });
        for (let i = 0; i < 14; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 2.4) * (0.4 + (i % 4) * 0.22), 2.3 - (i % 5) * 0.22, -0.9 - (i % 3) * 0.2],
              by: 0.1,
              rate: 0.55,
              rise: -0.7,
            },
            () =>
              m.part(
                ['neonpink', 'neonyellow', 'neongreen', 'neonblue'][i % 4]!,
                (t) =>
                  bx(
                    t,
                    cos(i * 2.4) * (0.4 + (i % 4) * 0.22),
                    2.3 - (i % 5) * 0.22,
                    -0.9 - (i % 3) * 0.2,
                    0.07,
                    0.07,
                    0.02,
                    0.006,
                  ),
                { glow: 0.5, casts: false },
              ),
          );
      },
    );
    m.solid(-0.6, 0.6, -0.8, 0, 2, 0.28);
    m.at({ at: [0, 0.88, -0.6] }, () => m.place([0, 0, 0], 'rest', 'sit'));
  },
});

/** Paper, kept as befits it: on a gold post, on a cushion, under a crown. */
export const roll = piece({
  id: 'in_septic_roll',
  name: 'The royal roll',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('wine') },
  build(o, m) {
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.24, 0),
            p(0.24, 0.08),
            p(0.15, 0.14),
            p(0.13, 0.62),
            p(0.2, 0.7),
            p(0.22, 0.76),
            p(0, 0.76),
          ],
          16,
        ),
      half,
    );
    m.part(o.skin, (t) => bx(t, 0, 0.76, 0, 0.42, 0.13, 0.42, 0.06), { gloss: 0.1 });
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) ball(t, x, 0.8, z, 0.04, 1, 7, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'royal roll',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: ['Three-ply. By appointment.', 'One hears it’s very soft.'],
      },
      () => {
        m.part(
          'paper',
          (t) => {
            drum(t, 0, 0, 0.88, 1.14, 0.165, 18, 0.02);
          },
          { gloss: 0 },
        );
        m.part('crust', (t) => drum(t, 0, 0, 1.139, 1.145, 0.06, 12, 0), flat);
        m.move({ k: 'open', way: [0, -0.42, 0] }, () =>
          m.part('paper', (t) => soft(t, -0.13, 0.13, 0.62, 1.12, -0.182, -0.166, 0.006), { gloss: 0 }),
        );
        m.move({ k: 'open', way: [0, 0.16, 0] }, () =>
          m.at({ at: [0, 1.13, 0], scale: 1.5 }, () => good(m, 'crowns', 0)),
        );
      },
    );
  },
});

/** Two guards who never blink. They are ducks. */
export const guard = piece({
  id: 'in_septic_guard',
  name: 'Palace guard',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 3.4, 2, 6, 0.1), flag: yes('With a lance', true) },
  build(o, m) {
    m.part('tomato', (t) => drum(t, 0, 0, 0, 0.12, 0.3, 18, 0.03), half);
    m.part('gold', (t) => drum(t, 0, 0, 0.1, 0.14, 0.27, 18, 0.015), shiny);
    m.toy(
      {
        name: 'guard',
        kind: 'once',
        secs: 1.4,
        sound: 'quack',
        says: ['Halt. Quack goes there?', 'He hasn’t moved since the coronation. Of the duck.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.35 }, () => {
          m.at({ at: [0, 0.14, 0], scale: o.s }, () => {
            good(m, 'ducks', 0);
            // The bearskin.
            m.part('black', (t) => egg(t, 0, 0.2, -0.03, 0.046, 0.062, 0.046, 11, 7), { gloss: 0.1 });
            m.part(
              'gold',
              (t) =>
                pipe(t, bend([-0.044, 0.16, -0.05], [0, 0.09, -0.115], [0.044, 0.16, -0.05], 6), 0.004, 4),
              shiny,
            );
          });
        }),
    );
    if (o.flag) {
      m.part(
        'gold',
        (t) => {
          rod(t, v(0.34, 0, 0), v(0.34, 1.5, 0), 0.02, 6);
          lathe(t, [p(0.04, 1.5), p(0.045, 1.54), p(0, 1.68)], 7, 0.34, 0);
        },
        shiny,
      );
      m.part('wine', (t) => board(t, [p(0.35, 1.45), p(0.62, 1.36), p(0.35, 1.22)], -0.01, 0.02), {
        gloss: 0,
      });
    }
  },
});

/** A chandelier, for a room you can touch both walls of. */
export const chandelier = piece({
  id: 'in_septic_chandelier',
  name: 'Chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.55, 0.3, 1, 0.05), drop: size('How far down', 0.7, 0.3, 1.5, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y + 0.2, 0), 0.018, 5);
        lathe(
          t,
          [
            p(0, y - 0.24),
            p(0.06, y - 0.18),
            p(0.03, y - 0.08),
            p(0.12, y + 0.02),
            p(0.05, y + 0.14),
            p(0.03, y + 0.24),
            p(0, y + 0.24),
          ],
          12,
        );
        around(6, o.r, (x, z) => {
          pipe(t, bend([0, y - 0.02, 0], [x * 0.6, y - 0.3, z * 0.6], [x, y, z], 5), 0.02, 5);
          lathe(t, [p(0, y - 0.02), p(0.06, y), p(0.075, y + 0.03), p(0, y + 0.02)], 9, x, z);
        });
      },
      shiny,
    );
    m.toy(
      {
        name: 'chandelier',
        dusk: true,
        sound: 'chime',
        says: ['Six candles. You could read by it. Everyone does.'],
      },
      () => {
        m.part('bulb', (t) => around(6, o.r, (x, z) => ball(t, x, y + 0.16, z, 0.045, 1.6, 7, 5)), lit);
        m.lamp([0, y - 0.1, 0], 'bulb', 1.6, 6);
      },
    );
    m.part('cream2', (t) => around(6, o.r, (x, z) => rod(t, v(x, y + 0.02, z), v(x, y + 0.11, z), 0.026, 7)));
    m.part(
      'ice',
      (t) => {
        around(
          12,
          o.r * 0.74,
          (x, z, _a, i) => egg(t, x, y - 0.2 - (i % 2) * 0.09, z, 0.024, 0.045, 0.024, 5, 4),
          0.2,
        );
        egg(t, 0, y - 0.34, 0, 0.05, 0.08, 0.05, 7, 5);
      },
      { gloss: 1, glow: 0.25 },
    );
  },
});

/** A shelf with a book, left open face down. There are nine hundred pages and one bathroom. */
export const book = piece({
  id: 'in_septic_book',
  name: 'A book, half finished',
  shelf: 'fun',
  zero: 'middle',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        around(3, 0.2, (x, z) =>
          pipe(t, [v(x * 0.5, 0.56, z * 0.5), v(x * 0.6, 0.3, z * 0.6), v(x * 1.15, 0, z * 1.15)], 0.022, 5),
        );
        drum(t, 0, 0, 0.56, 0.6, 0.27, 18, 0.015);
      },
      shiny,
    );
    m.toy(
      {
        name: 'book',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: ['Page 412. The butler’s in the cistern.', '“War and Peace and Quiet.”'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  [v(0, 0.76, -0.17), v(0, 0.76, 0.17), v(s * 0.23, 0.62, 0.17), v(s * 0.23, 0.62, -0.17)],
                  [s, 1.4, 0],
                );
            },
            half,
          );
          m.part(
            'paper',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-1, 1])
                  facing(
                    t,
                    [v(0, 0.74, z * 0.165), v(s * 0.215, 0.605, z * 0.165), v(s * 0.05, 0.605, z * 0.165)],
                    [0, 0, z],
                  );
            },
            flat,
          );
        }),
    );
    m.at({ at: [-0.14, 0.6, 0.02] }, () => candle(m, 0, 0, 0.0, 0.16));
  },
});

/** The moon cut in the door, on the wall as well, with the night showing through it. */
export const moon = piece({
  id: 'in_septic_moon',
  name: 'Moon in the boards',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('Size', 0.34, 0.2, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    const pts: P2[] = [];
    for (let i = 0; i <= 12; i++)
      pts.push([cos(-1.1 + (i / 12) * 4.1 + 0.9) * r, sin(-1.1 + (i / 12) * 4.1 + 0.9) * r]);
    const a = pts[pts.length - 1]!;
    const b = pts[0]!;
    for (let i = 1; i < 8; i++) {
      const k = i / 8;
      const bulge = sin(k * Math.PI) * r * 0.5;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.sqrt(dx * dx + dy * dy);
      pts.push([a[0] + dx * k + (dy / l) * -bulge, a[1] + dy * k + (dx / l) * bulge]);
    }
    m.toy(
      {
        name: 'moon',
        dusk: true,
        on: false,
        sound: 'musicbox',
        says: ['It means “occupied”. Or it’s Tuesday.'],
      },
      () => {
        m.part(
          'neonyellow',
          (t) => {
            for (let i = 0; i < pts.length; i++) {
              const [q, s] = [pts[i]!, pts[(i + 1) % pts.length]!];
              const c = [pts[6]![0] * 0.72, pts[6]![1] * 0.72] as const;
              facing(t, [v(c[0], c[1], -0.03), v(q[0], q[1], -0.03), v(s[0], s[1], -0.03)], [0, 0, -1]);
            }
          },
          { glow: 0.9, casts: false, crease: 0 },
        );
        m.lamp([0, 0, -0.5], 'neonyellow', 0.4, 2);
      },
    );
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          [...pts, pts[0]!].map(([x, y]) => v(x, y, -0.02)),
          0.022,
          5,
        ),
      half,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'septic',
  name: 'Moon-door privy',
  w: 5,
  d: 4.2,
  h: 3.8,
  floor: 'check',
  paper: 'planks',
  paint: {
    floor: 'ivory',
    floor2: 'mist',
    wall: 'larch',
    wall2: 'larch',
    trim: 'snow',
    one: 'wine',
    two: 'verdigris',
    three: 'sunflower',
    wood: 'mahogany',
  },
  says: [
    'I’ll wait. I’m only the plumber.',
    'It’s the best seat in the house. It is the house.',
    'Somebody’s been in there since chapter nine.',
    'Wipe your feet for the duck.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.2, h: 2.4, c: 'crust' },
    {
      kind: 'window',
      wall: 'left',
      along: 0.3,
      w: 0.9,
      h: 0.9,
      up: 1.5,
      top: 'round',
      bars: 'cross',
      c: 'gold',
    },
  ],
  pieces: [
    { p: 'in_septic_throne', wall: ['back', 0] },
    { p: 'in_curtains', wall: ['back', 1.62, 1.55], o: { w: 1.1, h: 3, skin: 'wine', kind: 'half' } },
    { p: 'in_curtains', wall: ['back', -1.62, 1.55], o: { w: 1.1, h: 3, skin: 'wine', kind: 'half' } },
    { p: 'in_septic_guard', at: [1.35, 0, 0.35], deg: 6 },
    { p: 'in_septic_guard', at: [-1.35, 0, 0.35], deg: -6 },
    { p: 'in_septic_roll', at: [-1.85, 0, -0.75] },
    { p: 'in_septic_book', at: [1.8, 0, -0.85] },
    { p: 'in_septic_chandelier', at: [0, 0, 0.55], o: { r: 0.5, drop: 0.4 } },
    { p: 'in_picture', wall: ['left', -1.15, 1.75], o: { of: 'cat', w: 0.6, h: 0.75, frame: 'gold' } },
    { p: 'in_septic_moon', wall: ['left', 1.4, 1.95], o: { r: 0.3 } },
    { p: 'in_rug', at: [0, 0, -1.05], o: { w: 1.1, d: 1.9, kind: 'border', a: 'wine', b: 'gold' } },
  ],
};
export default room;
