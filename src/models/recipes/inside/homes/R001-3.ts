import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin, yes } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  lathe,
  pipe,
  p,
  rad,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { shiny, flat, show, rope, cloth, disc, bird } from './_small';

/** The end of the tent: canvas either side of a tall triangle, over the back wall. */
export const gable = piece({
  id: 'in_r001_3_gable',
  name: 'Tent end',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('pine'), w: size('Width', 6.6, 4, 9, 0.1), h: size('Height', 3.4, 2.6, 5, 0.1) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    for (const s of [-1, 1]) {
      const at = (k: number) => w * (1 - k / (h + 0.35));
      const n = 7;
      for (let i = 0; i < n; i++) {
        const [y0, y1] = [(i * h) / n, ((i + 1) * h) / n];
        m.part(i % 2 ? o.skin : `${o.skin}+`, (t) =>
          board(t, [p(s * w, y0), p(s * at(y0), y0), p(s * at(y1), y1), p(s * w, y1)], -0.1, 0.1, 0.012),
        );
      }
      m.part('wood', (t) => pipe(t, [v(s * (w - 0.06), 0, -0.16), v(0, h + 0.28, -0.16)], 0.065, 7), {
        gloss: 0.3,
      });
    }
  },
});

/** Poles crossed over the room, and stars along the ridge. */
export const ridge = piece({
  id: 'in_r001_3_ridge',
  name: 'Tent poles',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 6.4, 3, 9, 0.1),
    l: size('Length', 5, 2, 8, 0.1),
    h: size('Height', 3.6, 2, 5, 0.1),
  },
  build(o, m) {
    const { w, l, h } = o;
    m.part(
      'wood',
      (t) => {
        for (const z of [-0.1, l / 2 - 0.5])
          for (const s of [-1, 1]) pipe(t, [v(s * (w / 2 - 0.05), 0, z), v(-s * 0.22, h + 0.25, z)], 0.05, 6);
        pipe(t, [v(0, h, -0.5), v(0, h, l / 2)], 0.05, 6);
      },
      { gloss: 0.3 },
    );
    for (const z of [-0.1, l / 2 - 0.5]) {
      m.part('linen-', (t) => ball(t, 0, h, z, 0.1, 1.1, 8, 5), { gloss: 0 });
      for (const s of [-1, 1]) m.solidRound(s * (w / 2 - 0.1), z, 0.07, 1.2);
    }
    m.toy(
      {
        name: 'stars',
        sound: 'chime',
        dusk: true,
        says: ['The sky, on a string.', 'That one is the Little Teapot.'],
      },
      () => {
        rope(
          m,
          Array.from({ length: 13 }, (_, i) =>
            v(
              (i % 2 ? 0.02 : 0) + 0.02,
              h - 0.16 - (i % 4 === 2 ? 0.16 : i % 2 ? 0.1 : 0),
              -0.45 + (i * (l / 2 + 0.4)) / 12,
            ),
          ),
          'moss',
          0.008,
        );
        m.part(
          'neonyellow',
          (t) => {
            for (let i = 0; i < 9; i++) {
              const z = -0.3 + (i * (l / 2 + 0.2)) / 8;
              const [x, y] = [cos(i * 2.1) * 0.35, h - 0.32 - (i % 3) * 0.13];
              board(t, star(5, 0.1, 0.045, x, y), z - 0.02, 0.04, 0.012);
            }
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, h - 0.6, 0.4], 'bulb', 0.8, 6);
        m.lamp([0, h - 0.6, 2], 'bulb', 0.6, 5);
      },
    );
    m.toy(
      {
        name: 'owl',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['Who? You. Hello.', 'It lives here. It thinks you’re the wildlife.'],
      },
      () =>
        m.at({ at: [0.55, h - 0.42, -0.12], deg: 10 }, () => {
          m.part('walnut', (t) => ball(t, 0, 0.18, 0, 0.14, 1.3, 11, 6));
          m.part('crema', (t) => ball(t, 0, 0.14, -0.045, 0.11, 1.2, 9, 5));
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.36, 0], by: 1.1, every: 3 }, () => {
            m.part('walnut', (t) => {
              ball(t, 0, 0.38, 0, 0.13, 0.85, 11, 6);
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.07, 0.45, 0), v(s * 0.12, 0.56, 0)], [0.04, 0.006], 5);
            });
            m.part(
              'neonyellow',
              (t) => {
                for (const s of [-1, 1])
                  board(
                    t,
                    Array.from({ length: 10 }, (_, i) =>
                      p(s * 0.055 + cos(i * 0.628) * 0.05, 0.4 + sin(i * 0.628) * 0.05),
                    ),
                    -0.13,
                    0.03,
                    0.01,
                  );
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.4, -0.13, 0.024, 1, 7, 4);
              },
              shiny,
            );
            m.part('marigold', (t) => lathe(t, [p(0.02, 0.34), p(0, 0.37)], 5, 0, -0.13));
          });
        }),
    );
  },
});

/** A tent, for whoever would rather. Tapped, there is a lantern in it. */
export const tent = piece({
  id: 'in_r001_3_tent',
  name: 'Tent',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {
    skin: skin('marigold'),
    w: size('Width', 1.9, 0.7, 2.4, 0.1),
    l: size('Length', 1.9, 0.7, 2.4, 0.1),
    h: size('Height', 1.45, 0.6, 2, 0.05),
    bags: yes('Sleeping bags', true),
  },
  build(o, m) {
    const { w, l, h } = o;
    const [a, b] = [-l / 2, l / 2];
    m.part('teal', (t) => soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0, 0.03, a - 0.05, b + 0.03, 0.01), {
      gloss: 0.3,
    });
    const side = (s: number, z: number, k: number) =>
      v(s * (w / 2) * (1 - k) - s * 0.05 * sin(k * 3.1416), k * h, z);
    for (const s of [-1, 1]) {
      const row = (z: number) => [0, 0.25, 0.5, 0.75, 1].map((k) => side(s, z, k));
      m.part(o.skin, (t) => cloth(t, [row(a), row(a + l * 0.7)]));
      m.part(`${o.skin}+`, (t) => cloth(t, [row(a + l * 0.7), row(b)]));
      // The flaps, tied back.
      m.part(`${o.skin}+`, (t) =>
        cloth(t, [
          [v(0, h, a), v(s * w * 0.12, h * 0.72, a - 0.05), v(s * w * 0.3, h * 0.3, a - 0.1)],
          [v(0, h, a), v(s * w * 0.17, h * 0.66, a), v(s * w * 0.46, h * 0.08, a)],
        ]),
      );
    }
    m.part(
      `${o.skin}-`,
      (t) => facing(t, [v(-w / 2, 0.02, b - 0.01), v(w / 2, 0.02, b - 0.01), v(0, h, b - 0.01)], [0, 0, -1]),
      flat,
    );
    m.part('wood', (t) => {
      for (const z of [a, b]) pipe(t, [v(0, 0, z), v(0, h + 0.1, z)], 0.025, 6);
    });
    for (const s of [-1, 1]) {
      rope(m, [v(0, h + 0.02, a), v(s * (w / 2 + 0.1), 0.03, a - 0.22)], 'snow', 0.009);
      m.solid(s * (w / 2) - 0.05, s * (w / 2) + 0.05, a, b, 0.7);
    }
    m.solid(-w / 2, w / 2, b - 0.06, b, 0.7);
    if (o.bags)
      for (const [s, c, c2] of [
        [-1, 'tomato', 'navy'],
        [1, 'pool', 'sunflower'],
      ] as const)
        m.at({ at: [s * w * 0.2, 0.03, b - 0.12] }, () => {
          m.part(c, (t) => {
            soft(t, -0.27, 0.27, 0, 0.15, -1.55, -0.38, 0.07);
          });
          m.part(c2, (t) => {
            soft(t, -0.28, 0.28, 0, 0.12, -0.5, -0.02, 0.06);
            box(t, -0.012, 0.012, 0.1, 0.154, -1.45, -0.5);
          });
          m.part('snow', (t) => soft(t, -0.19, 0.19, 0.1, 0.21, -0.32, -0.05, 0.05));
          m.place([0, 0.12, -0.8], 'sleep', 'lie');
        });
    m.toy(
      {
        name: 'tent',
        sound: 'match',
        dusk: true,
        says: o.bags
          ? ['Knock knock. There’s nothing to knock on.', 'Password? It’s “password”.']
          : ['He keeps it very tidy. One bone.'],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, h * 0.68, b - 0.4, 0.07, 1.2, 8, 5), { glow: 1, casts: false });
        m.part(
          o.skin,
          (t) => {
            for (const s of [-1, 1])
              facing(
                t,
                [
                  side(s, a + 0.02, 0.05),
                  side(s, b - 0.02, 0.05),
                  side(s, b - 0.02, 0.9),
                  side(s, a + 0.02, 0.9),
                ].map(([x, y, z]) => v(x + s * 0.012, y + 0.008, z)),
                [s, 0.6, 0],
              );
          },
          { glow: 0.45, casts: false, crease: 0 },
        );
        m.lamp([0, h * 0.62, 0], 'bulb', 0.8, 2.6);
      },
    );
  },
});

/** A campfire that is a lamp under red paper: nobody here is silly. */
export const campfire = piece({
  id: 'in_r001_3_campfire',
  name: 'Campfire',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.42, 0.4);
    m.part(
      'stone',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = rad(i * 40);
          ball(t, cos(a) * 0.45, 0.06, sin(a) * 0.45, 0.1 + (i % 3) * 0.012, 0.75, 8, 4);
        }
      },
      { gloss: 0.1 },
    );
    m.part('walnut', (t) => {
      for (let i = 0; i < 5; i++) {
        const a = rad(i * 72 + 10);
        pipe(t, [v(cos(a) * 0.36, 0.05, sin(a) * 0.36), v(cos(a) * 0.05, 0.36, sin(a) * 0.05)], 0.05, 7);
      }
    });
    m.part('birch', (t) => {
      for (let i = 0; i < 5; i++) {
        const a = rad(i * 72 + 10);
        ball(t, cos(a) * 0.375, 0.045, sin(a) * 0.375, 0.042, 1, 7, 4);
      }
    });
    m.toy(
      {
        name: 'campfire',
        on: true,
        sound: 'click',
        says: ['It’s a lamp under red paper. Don’t tell the tent.', 'Forty watts of wilderness.'],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, 0.28, 0, 0.09, 1.2, 9, 5), { glow: 1, casts: false });
        for (const [i, [x, z, h, c]] of (
          [
            [0, 0, 0.62, 'tomato'],
            [0.13, -0.06, 0.46, 'flame'],
            [-0.13, -0.05, 0.42, 'marigold'],
            [0.03, -0.15, 0.34, 'neonyellow'],
            [-0.05, 0.13, 0.44, 'flame'],
          ] as const
        ).entries())
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.16, z], by: 0.09, every: 0.9 + i * 0.17 }, () =>
            m.part(
              c,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.13),
                    p(0.12, 0.2),
                    p(0.1, 0.16 + h * 0.45),
                    p(0.035, 0.16 + h * 0.82),
                    p(0, 0.16 + h),
                  ],
                  5,
                  x,
                  z,
                ),
              { glow: 0.9, casts: false, crease: 0 },
            ),
          );
        m.lamp([0, 0.6, 0], 'flame', 1.7, 5);
      },
    );
    // Marshmallows, on a real stick.
    m.toy(
      {
        name: 'marshmallow',
        kind: 'once',
        secs: 3,
        sound: 'sizzle',
        says: ['Not even warm. Perfect.', 'One for you, one for the owl.'],
      },
      () => {
        m.part('oak', (t) => {
          pipe(t, [v(0.85, 0.02, -0.35), v(0.16, 0.72, -0.12)], 0.016, 5);
          pipe(t, [v(-0.8, 0.02, -0.45), v(-0.18, 0.66, -0.16)], 0.016, 5);
        });
        m.move({ k: 'spin', axis: [-0.7, 0.7, 0.23], at: [0.16, 0.72, -0.12], rate: 0.5 }, () =>
          m.part('milk', (t) => {
            for (const k of [0, 0.13])
              soft(t, 0.1 + k, 0.2 + k, 0.66 - k, 0.77 - k, -0.17 - k * 0.3, -0.06 - k * 0.3, 0.04);
          }),
        );
        m.part('crema', (t) => soft(t, -0.23, -0.12, 0.6, 0.71, -0.21, -0.1, 0.04));
      },
    );
  },
});

/** A log to sit on. */
export const log = piece({
  id: 'in_r001_3_log',
  name: 'Log seat',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Length', 1.3, 0.6, 2, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part('walnut', (t) => pipe(t, [v(-w, 0.25, 0), v(w, 0.25, 0)], 0.22, 12), { gloss: 0 });
    m.part('walnut-', (t) => {
      for (const s of [-1, 1]) soft(t, s * w * 0.6 - 0.05, s * w * 0.6 + 0.05, 0, 0.12, -0.22, 0.22, 0.02);
      pipe(t, [v(w * 0.55, 0.4, 0.05), v(w * 0.66, 0.56, 0.08)], [0.05, 0.035], 6);
    });
    m.part('birch', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * w, 0.25, 0), v(s * (w + 0.008), 0.25, 0)], 0.18, 12);
    });
    m.part('leaf', (t) =>
      pipe(
        t,
        bend([w * 0.66, 0.54, 0.08], [w * 0.8, 0.68, 0.08], [w * 0.98, 0.6, 0.02], 3),
        [0.01, 0.045, 0.004],
        4,
      ),
    );
    for (const x of o.w > 1 ? [-w * 0.45, w * 0.35] : [0]) m.place([x, 0.46, -0.04], 'rest', 'sit');
  },
});

/** The kettle on its three legs. */
export const tripod = piece({
  id: 'in_r001_3_tripod',
  name: 'Camp kettle',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'iron',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(t, [v(cos(i * 2.094) * 0.34, 0, sin(i * 2.094) * 0.34), v(0, 1, 0)], 0.018, 5);
        pipe(t, [v(0, 0.98, 0), v(0, 0.66, 0)], 0.01, 4);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'camp kettle',
        kind: 'once',
        secs: 3.5,
        sound: 'steam',
        says: ['Nearly boiled. Nearly boiled. Nearly…', 'Tea tastes better off a tripod.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1, 0], by: 0.1, every: 0.8 }, () => {
          m.part(
            'pool',
            (t) => {
              lathe(t, [p(0, 0.3), p(0.15, 0.3), p(0.17, 0.4), p(0.12, 0.52), p(0.05, 0.55), p(0, 0.55)], 14);
              pipe(t, [v(-0.13, 0.4, 0), v(-0.25, 0.52, 0)], [0.035, 0.02], 6);
            },
            shiny,
          );
          m.part('iron', (t) => pipe(t, bend([-0.13, 0.48, 0], [0, 0.86, 0], [0.13, 0.48, 0], 6), 0.012, 5));
        });
        show(m, [-0.26, 0.54, 0], () =>
          m.part(
            'snow',
            (t) => {
              ball(t, -0.32, 0.6, 0, 0.05, 1, 7, 4);
              ball(t, -0.4, 0.68, 0, 0.07, 1, 7, 4);
            },
            { clear: true, casts: false },
          ),
        );
      },
    );
  },
});

/** Grass, indoors: a rug that has been told what it is. */
export const lawn = piece({
  id: 'in_r001_3_grass',
  name: 'Grass rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.7, 0.6, 3, 0.1) },
  build(o, m) {
    m.part(
      'moss+',
      (t) => {
        const n = 26;
        facing(
          t,
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            const r = o.r * (i % 2 ? 0.94 : 1.03);
            return v(cos(a) * r, 0.012, sin(a) * r * 0.8);
          }),
          [0, 1, 0],
        );
      },
      { ...flat, gloss: 0 },
    );
    m.part(
      'moss',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const [a, r] = [i * 2.4, o.r * (0.35 + 0.62 * ((i * 0.618) % 1))];
          const [x, z] = [cos(a) * r, sin(a) * r * 0.78];
          for (const s of [-0.03, 0, 0.03]) lathe(t, [p(0.012, 0.01), p(0, 0.09 + Math.abs(s))], 3, x + s, z);
        }
      },
      { casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 7; i++)
          disc(t, cos(i * 2.4 + 1) * o.r * 0.82, 0.03, sin(i * 2.4 + 1) * o.r * 0.62, 0.045, 7);
      },
      flat,
    );
  },
});

/** A robin who came with the logs. */
export const robin = piece({
  id: 'in_r001_3_robin',
  name: 'Robin',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      { name: 'robin', kind: 'once', secs: 2, sound: 'tweet', says: ['Tweet. (He came in with the logs.)'] },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.45 }, () => bird(m, 'oak', { belly: 'poppy', s: 0.5 })),
    );
  },
});

/** The tent cottage: camping, with a roof on and a fridge. */
const room: RoomRecipe = {
  v: 1,
  id: 'R001-3',
  name: 'Tent cottage',
  w: 7,
  d: 5.8,
  h: 3.1,
  floor: 'boards',
  paper: 'plain',
  paint: { floor: 'oak', floor2: 'oak', wood: 'larch' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.2, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.2, w: 1 },
    { kind: 'window', wall: 'front', along: -2.2, w: 1 },
    { kind: 'window', wall: 'back', along: -0.62, w: 1.05, h: 1.3, up: 0.95 },
    { kind: 'window', wall: 'back', along: 0.62, w: 1.05, h: 1.3, up: 0.95 },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.5, h: 1.1, up: 1.1 },
  ],
  pieces: [
    { p: 'in_r001_3_gable', wall: ['back', 0, 0], o: { w: 7, h: 3.1 } },
    { p: 'in_r001_3_ridge', at: [0, 0, 0], o: { w: 6.8, l: 5.6, h: 3.35 } },
    { p: 'in_r001_3_grass', at: [0, 0, -0.45], o: { r: 1.8 } },
    { p: 'in_r001_3_campfire', at: [0, 0, -0.5] },
    { p: 'in_r001_3_log', at: [0.1, 0, 0.75], o: { w: 1.4 } },
    { p: 'in_r001_3_log', at: [1.5, 0, -0.35], deg: 75, o: { w: 1.1 } },
    { p: 'in_r001_3_robin', at: [0.62, 0.44, 0.76], deg: 20 },
    { p: 'in_r001_3_tent', at: [1.9, 0, 1.85], deg: 8, o: { skin: 'marigold' } },
    {
      p: 'in_r001_3_tent',
      at: [-1.35, 0, -2.1],
      deg: 20,
      o: { skin: 'pool', w: 0.9, l: 0.8, h: 0.75, bags: false },
    },
    { p: 'in_dog', at: [-1.4, 0.03, -2.15], deg: 20, o: { pose: 'asleep' } },
    { p: 'in_r001_3_tripod', at: [-1.35, 0, -0.45] },
    { p: 'in_counter', wall: ['left', -1.6], o: { w: 1.8, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 0.42], o: { skin: 'cream2', who: 'food' } },
    { p: 'in_bed', wall: ['back', 1.95], o: { w: 1.5, l: 1.9, pattern: 'plain', quilt: 'two' } },
    { nook: 'bed', wall: ['right', 1.35] },
    { nook: 'fond', at: [-0.3, 0, 2.05] },
    { nook: 'two', at: [1.35, 0, -1.8] },
  ],
};
export default room;
