import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, facing, hoop, lathe, p, pipe, round, sin, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  disc,
  flat,
  fowl,
  glass,
  half,
  matt,
  ring,
  rod,
  shiny,
  snail,
  warp,
} from './_toys';

/** The bubble bottle: dip, blow, and mind the stairs. Everything in here is slippery but the snail. */

/** A soap bubble: seen through, with a window and a rainbow in it. */
export function bubble(m: RoomMaker, x: number, y: number, z: number, r: number, n = 16): void {
  m.part('glass', (t) => ball(t, x, y, z, r, 1, n, Math.round(n * 0.6)), { clear: true, gloss: 1 });
  m.part(
    'snow',
    (t) => {
      pipe(
        t,
        [
          v(x + r * 0.42, y + r * 0.72, z - r * 0.5),
          v(x + r * 0.62, y + r * 0.5, z - r * 0.55),
          v(x + r * 0.7, y + r * 0.26, z - r * 0.62),
        ],
        [r * 0.02, r * 0.05, r * 0.02],
        5,
      );
    },
    { glow: 0.5, casts: false },
  );
  m.part(
    'flamingo',
    (t) =>
      pipe(
        t,
        Array.from({ length: 6 }, (_, i) => {
          const a = 3.6 + i * 0.22;
          return v(x + cos(a) * r * 0.86, y + sin(a) * r * 0.86, z - r * 0.46);
        }),
        [r * 0.01, r * 0.03, r * 0.035, r * 0.035, r * 0.03, r * 0.01],
        4,
      ),
    { glow: 0.35, casts: false },
  );
  m.part(
    'neonblue',
    (t) =>
      pipe(
        t,
        Array.from({ length: 5 }, (_, i) => {
          const a = 3.75 + i * 0.2;
          return v(x + cos(a) * r * 0.76, y + sin(a) * r * 0.76, z - r * 0.6);
        }),
        [r * 0.008, r * 0.02, r * 0.026, r * 0.02, r * 0.008],
        4,
      ),
    { glow: 0.35, casts: false },
  );
}

/** The bottle's own wand, in a dish: blow, and it goes round everybody. */
export const wand = piece({
  id: 'in_shieldgen_wand',
  name: 'Bubble wand',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big a dish', 1.1, 0.6, 1.6, 0.05),
    skin: skin('flamingo'),
    big: size('How big a bubble', 2.2, 1, 2.8, 0.1),
  },
  build(o, m) {
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(o.r * 0.9, 0),
            p(o.r, 0.1),
            p(o.r * 1.06, 0.4),
            p(o.r * 0.98, 0.42),
            p(o.r * 0.92, 0.28),
            p(0, 0.28),
          ],
          30,
        ),
      { gloss: 1, crease: 40 },
    );
    m.part('pool', (t) => disc(t, 0, 0.32, 0, o.r * 0.95, 28), { ...flat, gloss: 1 });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 14; i++) {
          const a = i * 0.93;
          const r = o.r * (0.5 + ((i * 7) % 5) * 0.085);
          ball(t, cos(a) * r, 0.33, sin(a) * r, 0.07 + ((i * 3) % 4) * 0.02, 0.7, 7, 4);
        }
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'bubble wand',
        kind: 'once',
        secs: 5,
        sound: 'bubbles',
        says: [
          'Dip… bloooow… and round everybody.',
          'One went round the whole town once. It smelt lovely.',
          'Slowly. Slowly! …Pop.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.3, 0], by: 0.1, every: 2.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              warp(
                t,
                (q) => hoop(q, 0, 0, 0, 0.62, 0.07, 30, 8),
                (x, y, z) => [x, 1.72 + z, y],
              );
              pipe(t, [v(0, 1.08, 0), v(0, 0.25, 0.05)], 0.07, 9);
              around(18, 0.62, (x, z) =>
                rod(t, v(x * 0.98, 1.72 + z * 0.98, 0), v(x * 1.14, 1.72 + z * 1.14, 0), 0.02, 4),
              );
            },
            shiny,
          );
          m.part(
            'glass',
            (t) => {
              for (const f of [-1, 1])
                facing(
                  t,
                  round(26, 0.58, 0, 1.72).map(([a, b]) => v(a, b, f * 0.004)),
                  [0, 0, f],
                );
            },
            glass,
          );
        });
        // Out it comes: small at the wand, as big as the room, and gone.
        appears(m, [0, 1.72, 0], () =>
          m.move({ k: 'bob', way: [0, 0.12, -0.2], every: 1.25 }, () => bubble(m, 0, 1.55, -0.5, o.big, 22)),
        );
        for (let i = 0; i < 6; i++)
          m.move(
            { k: 'ride', way: [(i - 2.5) * 0.55, 1.35, -0.9 - (i % 3) * 0.3], every: 2.5, phase: i / 6 },
            () =>
              m.part('glass', (t) => ball(t, 0, 1.6, 0, 0.11 + (i % 3) * 0.04, 1, 8, 5), {
                clear: true,
                gloss: 1,
              }),
          );
      },
    );
    m.solidRound(0, 0, o.r * 1.06, 0.7);
    m.place([o.r + 0.45, 0, 0.1], 'work', 'work', 90);
  },
});

/** A bubble in a bubble in a bubble, and in that one, a snail. He hasn't noticed. */
export const nested = piece({
  id: 'in_shieldgen_nested',
  name: 'Snail in three bubbles',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.82, 0.5, 1.2, 0.02), skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.46, 0),
            p(0.42, 0.1),
            p(0.16, 0.2),
            p(0.15, 0.4),
            p(0.34, 0.52),
            p(0.3, 0.56),
            p(0, 0.46),
          ],
          22,
        ),
      shiny,
    );
    m.part('gold', (t) => hoop(t, 0, 0.12, 0, 0.42, 0.03, 22, 5), shiny);
    m.toy(
      {
        name: 'snail',
        kind: 'once',
        secs: 4,
        sound: 'boing',
        says: [
          'A bubble in a bubble in a bubble. In a shell. He likes to be sure.',
          'He’s very well protected. From what? He won’t say.',
          'He went for a walk in there. It’s still going.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 2 }, () => {
          bubble(m, 0, 0.62 + o.r, 0, o.r, 20);
          m.move({ k: 'bob', way: [0.06, 0.05, 0], every: 1.33 }, () => {
            bubble(m, 0, 0.6 + o.r, 0, o.r * 0.76, 16);
            bubble(m, 0, 0.57 + o.r, 0, o.r * 0.54, 14);
            m.at({ at: [0, 0.6 + o.r * 0.62, 0.02], deg: -55, scale: o.r * 1.15 }, () =>
              snail(m, 'poppy', 'butter'),
            );
          });
        });
      },
    );
  },
});

/** Stairs that are a slide by the time you have noticed. Up at the back, down at the front, and into the suds. */
export const slide = piece({
  id: 'in_shieldgen_slide',
  name: 'Slippery stairs',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.5, 0.8, 2, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const n = Math.round(o.h / 0.25);
    const w = 1.1;
    // The stairs, at the back, and the top.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++) bx(t, 0, (i * o.h) / n, 0.75 + (n - i) * 0.24, w, o.h / n, 0.3, 0.03);
        bx(t, 0, o.h - 0.12, 0.6, w, 0.12, 0.75, 0.03);
      },
      shiny,
    );
    m.part(
      'teal',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * (w / 2 + 0.05), 0, 0.3), v(s * (w / 2 + 0.05), o.h + 0.65, 0.3), 0.045, 7);
          rod(t, v(s * (w / 2 + 0.05), 0, 0.92), v(s * (w / 2 + 0.05), o.h + 0.65, 0.92), 0.045, 7);
          rod(t, v(s * (w / 2 + 0.05), o.h + 0.6, 0.3), v(s * (w / 2 + 0.05), o.h + 0.6, 0.92), 0.04, 6);
          rod(
            t,
            v(s * (w / 2 + 0.05), o.h + 0.6, 0.92),
            v(s * (w / 2 + 0.05), 0.7, 0.75 + n * 0.24),
            0.04,
            6,
          );
        }
      },
      shiny,
    );
    // The way down.
    const way = [
      v(0, o.h, 0.3),
      v(0, o.h * 0.86, 0.0),
      v(0, o.h * 0.42, -0.75),
      v(0, 0.22, -1.25),
      v(0, 0.12, -1.75),
    ];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b] = [way[i]!, way[i + 1]!];
          facing(
            t,
            [v(-w / 2, a[1], a[2]), v(w / 2, a[1], a[2]), v(w / 2, b[1], b[2]), v(-w / 2, b[1], b[2])],
            [0, 1, -0.6],
          );
          facing(
            t,
            [
              v(-w / 2, a[1] - 0.06, a[2]),
              v(w / 2, a[1] - 0.06, a[2]),
              v(w / 2, b[1] - 0.06, b[2]),
              v(-w / 2, b[1] - 0.06, b[2]),
            ],
            [0, -1, 0.6],
          );
        }
      },
      { gloss: 1, crease: 70 },
    );
    m.part(
      'flamingo',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            way.map(([, y, z]) => v(s * (w / 2), y + 0.09, z)),
            0.08,
            7,
          );
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 15; i++) {
          const a = i * 1.31;
          ball(
            t,
            cos(a) * (0.3 + ((i * 7) % 5) * 0.09),
            0.06 + (i % 3) * 0.05,
            -2.1 + sin(a) * 0.34,
            0.15 + ((i * 3) % 4) * 0.03,
            0.8,
            8,
            5,
          );
        }
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'slippery stairs',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Wheeee— flump.',
          'There’s a sign: “Caution, stairs.” It slid off.',
          'You go up by the stairs. You come down by surprise.',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [0, -o.h + 0.2, -2.0], every: 1.5, phase: 0 }, () =>
          m.at({ at: [0, o.h + 0.02, 0.1], scale: 0.95 }, () =>
            fowl(m, { c: 'sunflower', wing: 'marigold', legs: 0.01 }),
          ),
        ),
    );
    m.solid(-w / 2 - 0.08, w / 2 + 0.08, -0.1, 0.75 + n * 0.24, o.h);
    m.solid(-w / 2 - 0.08, w / 2 + 0.08, -1.0, -0.1, 0.9);
  },
});

/** Sponges to sit on, one of them a cake somebody got wrong. */
export const sponge = piece({
  id: 'in_shieldgen_sponge',
  name: 'Sponge seat',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.5, 0.6, 2.6, 0.1), skin: skin('honey') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.02, 0, o.w, 0.4, 0.82, 0.1);
        bx(t, 0, 0.36, 0.34, o.w, 0.56, 0.24, 0.1);
      },
      matt,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 16; i++) {
          const [a, b] = [-x + 0.14 + ((i * 0.37) % 1) * (o.w - 0.28), (i * 0.61) % 1];
          if (i % 2)
            facing(
              t,
              round(8, 0.03 + (i % 3) * 0.014, a, 0.09 + b * 0.24).map(([q, w]) => v(q, w, -0.415)),
              [0, 0, -1],
            );
          else
            facing(
              t,
              round(8, 0.03 + (i % 3) * 0.014, a, 0.45 + b * 0.38).map(([q, w]) => v(q, w, 0.215)),
              [0, 0, -1],
            );
        }
      },
      flat,
    );
    m.solid(-x, x, -0.42, 0.46, 0.9);
    for (let i = 0; i < Math.max(1, Math.round(o.w / 0.75)); i++)
      m.place([(i - (Math.max(1, Math.round(o.w / 0.75)) - 1) / 2) * 0.72, 0, -0.1], 'rest', 'sit');
  },
});

/** The plug. It is on a chain. Nobody is to touch it. Somebody always does. */
export const plug = piece({
  id: 'in_shieldgen_plug',
  name: 'The plug',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 0.5, 0.3, 0.9, 0.05) },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        ring(t, 0, 0.014, 0, o.r, o.r * 1.35, 26);
      },
      { ...flat, gloss: 1 },
    );
    m.part('ink', (t) => disc(t, 0, 0.012, 0, o.r, 24), flat);
    m.toy(
      {
        name: 'plug',
        kind: 'once',
        secs: 3,
        tread: true,
        sound: 'glug',
        says: [
          'Glug-glug-glug— put it BACK.',
          'That’s the plug for the town.',
          'The sign says “do not”. It doesn’t say do not what.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 1.5 }, () => {
          m.part('ink', (t) => drum(t, 0, 0, 0.0, 0.06, o.r * 0.94, 22, 0.015), half);
          m.part('poppy', (t) => drum(t, 0, 0, 0.05, 0.075, o.r * 0.6, 20, 0.006), half);
          m.part(
            'chrome',
            (t) => {
              warp(
                t,
                (q) => hoop(q, 0, 0, 0, 0.09, 0.02, 12, 5),
                (x, y, z) => [x, 0.16 + z, y],
              );
              for (let i = 0; i < 9; i++)
                ball(t, 0.09 + i * 0.1, 0.17 - Math.min(0.13, i * 0.03), -0.06 * i * 0.5, 0.03, 1, 6, 4);
            },
            shiny,
          );
        }),
    );
  },
});

/** Bubbles that have got away and are up by the ceiling, with a lamp in each. */
export const loose = piece({
  id: 'in_shieldgen_loose',
  name: 'Bubble lamps',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    n: count('How many', 4, 1, 7),
    w: size('Width', 3, 1, 7, 0.1),
    power: size('How bright', 1.8, 0.5, 2.5, 0.1),
    c: skin('bulb', 'Light'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'bubble lamps',
        on: true,
        dusk: true,
        sound: 'pop',
        says: ['We caught them and gave them jobs.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [x, y, r] = [
            (i - (o.n - 1) / 2) * (o.w / Math.max(1, o.n - 1)),
            -0.35 - ((i * 3) % 4) * 0.2,
            0.17 + ((i * 2) % 3) * 0.05,
          ];
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 3 + i * 0.4 }, () => {
            m.part('glass', (t) => ball(t, x, y, 0, r, 1, 12, 7), { clear: true, gloss: 1 });
            m.part(o.c, (t) => ball(t, x, y, 0, r * 0.45, 1, 9, 5), { glow: 1.1, casts: false });
          });
        }
        m.lamp([0, -0.9, 0], o.c, o.power, 5.5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'shieldgen',
  name: 'Inside the bubble bottle',
  w: 11,
  d: 9.4,
  h: 3.3,
  shape: 'round',
  floor: 'check',
  paint: {
    wall: 'verdigris',
    wall2: 'aqua',
    floor: 'teal',
    floor2: 'verdigris',
    trim: 'flamingo',
    wood: 'snow',
  },
  says: [
    'Nothing gets through a bubble. Apart from anything.',
    'Mind the st— whoops.',
    'I smell of lemons. Everybody in here smells of lemons.',
    'The snail’s our longest-serving member.',
    'Hold your breath. Now don’t.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, top: 'round', c: 'flamingo' },
    { kind: 'window', wall: 5, along: 0, w: 1.4, h: 1.4, up: 1.2, top: 'round', bars: 'none', c: 'flamingo' },
    { kind: 'window', wall: 7, along: 0, w: 0.9, h: 0.9, up: 1.9, top: 'round', bars: 'none', c: 'flamingo' },
    { kind: 'window', wall: 9, along: 0, w: 1.4, h: 1.4, up: 1.2, top: 'round', bars: 'none', c: 'flamingo' },
  ],
  pieces: [
    { p: 'in_shieldgen_wand', at: [-0.3, 0, 1.4] },
    { p: 'in_shieldgen_slide', at: [3.25, 0, 0.9], deg: 8, o: { h: 1.5 } },
    { p: 'in_shieldgen_nested', at: [-3.1, 0, 1.3] },
    { p: 'in_shieldgen_sponge', at: [-2.9, 0, -1.5], deg: 62, o: { w: 1.6 } },
    { p: 'in_shieldgen_plug', at: [0.4, 0, -1.9] },
    { p: 'in_shieldgen_loose', at: [1.3, 0, 0.2], o: { n: 4, w: 3, power: 2.1 } },
    { p: 'in_shieldgen_loose', at: [-2.5, 0, 0.0], o: { n: 3, w: 2, power: 2 } },
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.4, skin: 'flamingo' } },
  ],
};
export default room;
