import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  facing,
  lathe,
  pipe,
  p,
  rad,
  sin,
  soft,
  tri,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { steam } from '../../../kit/shelves/insideHome';
import { shiny, cloth } from './_small';

/** A toadstool's cap with its white spots, its rim at y. */
function cap(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: string,
  spots = 7,
  n = 14,
): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(r * 0.9, y - h * 0.06),
          p(r, y + h * 0.1),
          p(r * 0.93, y + h * 0.42),
          p(r * 0.7, y + h * 0.76),
          p(r * 0.38, y + h * 0.95),
          p(0, y + h),
        ],
        n,
        x,
        z,
      ),
    { gloss: 0.55 },
  );
  m.part(
    'cream2',
    (t) => {
      lathe(t, [p(0, y - h * 0.02), p(r * 0.9, y - h * 0.06)], n, x, z);
      for (let i = 0; i < spots; i++) {
        const a = i * 2.4 + 0.5;
        const q = 0.18 + 0.62 * ((i * 0.618) % 1);
        const R = r * q;
        const Y = y + h * Math.sqrt(Math.max(0, 1 - q * q * 0.94));
        ball(t, x + cos(a) * R, Y - r * 0.03, z + sin(a) * R, r * (0.1 + 0.05 * (i % 3)), 0.42, 7, 3);
      }
    },
    { gloss: 0.4 },
  );
}

/** The bed grew here first, and the house round it. */
export const bed_ = piece({
  id: 'in_r011_2_bed',
  name: 'Toadstool bed',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('poppy', 'Quilt') },
  build(o, m) {
    const R = 1.12;
    m.solidRound(0, 0, R, 0.62);
    m.part('cream2', (t) => lathe(t, [p(0, 0), p(0.62, 0), p(0.5, 0.12), p(0.55, 0.26), p(0, 0.3)], 18));
    // The gills under it, which are where the slippers go.
    m.part(
      'shell-',
      (t) => {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * 6.2832;
          const [c, s] = [cos(a), sin(a)];
          tri(
            t,
            v(c * 0.52, 0.26, s * 0.52),
            v(c * R * 0.95, 0.34, s * R * 0.95),
            v(c * 0.52, 0.34, s * 0.52),
          );
          tri(
            t,
            v(c * 0.52, 0.34, s * 0.52),
            v(c * R * 0.95, 0.34, s * R * 0.95),
            v(c * 0.52, 0.26, s * 0.52),
          );
        }
      },
      { casts: false },
    );
    m.part(
      'snow',
      (t) => lathe(t, [p(R * 0.93, 0.33), p(R, 0.38), p(R, 0.47), p(R * 0.95, 0.51), p(0, 0.51)], 26),
      { gloss: 0.1 },
    );
    m.toy(
      {
        name: 'round bed',
        kind: 'once',
        secs: 1.8,
        sound: 'boing',
        says: ['It’s sprung. It’s a mushroom.', 'Boing. Good night. Boing.', 'No corners to tuck in. Ever.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.45 }, () => {
          // The quilt: most of a red cap, turned back at the top.
          m.part(
            o.quilt,
            (t) => {
              const rows: V3[][] = [];
              for (let i = 0; i <= 5; i++) {
                const q = i / 5;
                rows.push(
                  Array.from({ length: 23 }, (_, j) => {
                    const a = rad(152 + (j / 22) * 236);
                    const r = (R + 0.035) * q;
                    return v(cos(a) * r, 0.4 + 0.25 * Math.sqrt(1 - q * q * 0.86), sin(a) * r + 0.0);
                  }),
                );
              }
              cloth(t, rows);
            },
            { gloss: 0.2 },
          );
          m.part(
            'snow',
            (t) => {
              for (const [a, q, r] of [
                [270, 0.35, 0.16],
                [212, 0.62, 0.15],
                [328, 0.62, 0.15],
                [245, 0.8, 0.11],
                [296, 0.78, 0.12],
                [180, 0.8, 0.1],
                [0, 0.8, 0.1],
              ] as const)
                ball(
                  t,
                  cos(rad(a)) * R * q,
                  0.39 + 0.25 * Math.sqrt(1 - q * q * 0.86),
                  sin(rad(a)) * R * q,
                  r,
                  0.28,
                  11,
                  4,
                );
            },
            { gloss: 0.3 },
          );
          m.part(
            'one+',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * 0.36 - 0.28, s * 0.36 + 0.28, 0.5, 0.66, 0.42, 0.82, 0.075);
            },
            { gloss: 0.1 },
          );
        }),
    );
    for (const s of [-1, 1]) m.place([s * 0.34, 0.6, 0.56], 'sleep', 'lie');
  },
});

/** A stool that grew, and goes boing. */
export const stool_ = piece({
  id: 'in_r011_2_stool',
  name: 'Mushroom stool',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('one'), s: size('How big', 1, 0.5, 1.6, 0.05), sit: yes('Somebody can sit', true) },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'mushroom',
          kind: 'once',
          secs: 1.4,
          sound: 'boing',
          says: ['Boing.', 'That one’s a little ripe.', 'Don’t eat the furniture.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.35 }, () => {
            m.part('cream2', (t) =>
              lathe(t, [p(0, 0), p(0.16, 0), p(0.11, 0.14), p(0.13, 0.34), p(0, 0.34)], 12),
            );
            cap(m, 0, 0.32, 0, 0.29, 0.17, o.skin, 5);
          }),
      ),
    );
    if (o.sit) m.place([0, 0.47 * o.s, 0], 'eat', 'sit');
  },
});

/** Mushrooms that light up when it gets dark. Nobody planted them, nobody pays for them. */
export const glow = piece({
  id: 'in_r011_2_glow',
  name: 'Mushroom lights',
  shelf: 'lights',
  zero: 'wall',
  solid: 'none',
  params: {
    c: { kind: 'pick', name: 'Glow', of: ['neonblue', 'neonpink', 'neongreen'], def: 'neonblue' },
    n: count('How many', 5, 2, 7),
  },
  build(o, m) {
    const at: [number, number, number][] = [
      [0, 0, 0.2],
      [0.27, -0.16, 0.14],
      [-0.25, -0.12, 0.15],
      [0.1, 0.27, 0.13],
      [-0.2, 0.22, 0.1],
      [0.4, 0.12, 0.1],
      [-0.42, 0.1, 0.09],
    ];
    m.toy(
      {
        name: 'mushroom lights',
        dusk: true,
        sound: 'pop',
        says: ['They come on by themselves. They go off when they like.', 'No bulbs. No bill.'],
      },
      () => {
        for (const [x, y, r] of at.slice(0, o.n)) {
          m.part('cream2', (t) =>
            pipe(t, bend([x, y - 0.12, 0.05], [x, y - 0.14, -r * 1.4], [x, y, -r * 1.5], 4), r * 0.24, 6),
          );
          m.part(
            o.c,
            (t) =>
              lathe(
                t,
                [p(r * 0.86, y), p(r, y + r * 0.14), p(r * 0.72, y + r * 0.6), p(0, y + r * 0.8)],
                12,
                x,
                -r * 1.5,
              ),
            { glow: 0.85, casts: false },
          );
          m.part('snow', (t) => lathe(t, [p(0, y + 0.004), p(r * 0.86, y)], 12, x, -r * 1.5), {
            glow: 0.5,
            casts: false,
          });
        }
        m.lamp([0, 0.1, -0.6], o.c, 1.2, 4.6);
      },
    );
  },
});

/** A shelf that grows out of the wall, as they do on old trees, with whatever has been put on it. */
export const bracket = piece({
  id: 'in_r011_2_bracket',
  name: 'Bracket shelf',
  shelf: 'storage',
  zero: 'wall',
  solid: 'none',
  params: {
    r: size('How big', 0.42, 0.2, 0.7, 0.02),
    of: { kind: 'pick', name: 'On it', of: ['cups', 'books', 'jars', 'nothing'], def: 'cups' },
  },
  build(o, m) {
    const half = (r: number, y: number) =>
      Array.from({ length: 11 }, (_, i) =>
        v(cos((i / 10) * Math.PI) * r, y, -sin((i / 10) * Math.PI) * r * 0.86),
      );
    const slab = (t: Tris, r0: number, r1: number, y0: number, y1: number) => {
      const [a, b] = [half(r0, y0), half(r1, y1)];
      facing(t, b, [0, 1, 0]);
      facing(t, a, [0, -1, 0]);
      for (let i = 0; i < 10; i++)
        facing(
          t,
          [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!],
          [cos(((i + 0.5) / 10) * Math.PI), 0, -sin(((i + 0.5) / 10) * Math.PI)],
        );
    };
    m.part('cream2', (t) => slab(t, o.r * 0.74, o.r * 0.94, -0.09, -0.05), { gloss: 0.2 });
    m.part('crust', (t) => slab(t, o.r, o.r, -0.05, -0.02), { gloss: 0.3 });
    m.part('waffle', (t) => slab(t, o.r * 0.97, o.r * 0.97, -0.02, 0), { gloss: 0.3 });
    if (o.of === 'nothing') return;
    const of = o.of === 'cups' ? 'cups' : o.of === 'books' ? 'books' : 'honey';
    for (let i = 0; i < 3; i++)
      m.at({ at: [(i - 1) * o.r * 0.52, 0, -o.r * (i === 1 ? 0.5 : 0.36)], deg: (i - 1) * 20 }, () =>
        good(m, of, i),
      );
  },
});

/** A snail as big as a dog, with a house as good as anybody's. It is on its way to the lettuce. It set out on Monday. */
export const snail = piece({
  id: 'in_r011_2_snail',
  name: 'Snail',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { shell: skin('sunflower', 'Shell') },
  build(o, m) {
    const nose = -0.95;
    // What it's after.
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [p(0, 0.01), p(0.2, 0.01), p(0.25, 0.05), p(0.24, 0.055), p(0.19, 0.025), p(0, 0.025)],
          16,
          0,
          nose - 0.42,
        ),
      shiny,
    );
    m.toy(
      {
        name: 'snail',
        kind: 'once',
        secs: 7,
        sound: 'squeak',
        says: [
          'It accepts the lettuce. It will say thank you on Thursday.',
          'It came in under the door. That was last week.',
          'There’s a light on in there. Somebody’s home: it is.',
        ],
      },
      () => {
        m.move({ k: 'open', turn: 0, axis: [0, 1, 0], at: [0, 0, 0], way: [0, 0.18, 0.1] }, () =>
          m.part(
            'lettuce',
            (t) => {
              ball(t, 0, 0.12, nose - 0.42, 0.13, 0.85, 10, 5);
              for (let k = 0; k < 6; k++)
                ball(t, cos(k * 1.047) * 0.11, 0.09, nose - 0.42 + sin(k * 1.047) * 0.11, 0.085, 0.75, 7, 4);
            },
            { crease: 25 },
          ),
        );
        m.move({ k: 'bob', way: [0, 0, -0.2], every: 7 }, () => {
          m.part(
            'crema',
            (t) => {
              // A long foot, and a neck that comes up out of it.
              loftBody(t);
              pipe(
                t,
                bend([0, 0.08, -0.42], [0, 0.1, -0.78], [0, 0.42, -0.8], 6),
                [0.12, 0.125, 0.12, 0.11, 0.105, 0.11, 0.125],
                9,
              );
              ball(t, 0, 0.45, -0.82, 0.135, 0.95, 10, 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.05, 0.54, -0.82), v(s * 0.09, 0.72, -0.86), v(s * 0.12, 0.84, -0.86)],
                  [0.028, 0.022, 0.02],
                  6,
                );
            },
            { gloss: 0.7 },
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.87, -0.87, 0.055, 1, 9, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.115, 0.875, -0.905, 0.028, 1, 7, 4);
              pipe(t, bend([-0.05, 0.42, -0.94], [0, 0.375, -0.965], [0.05, 0.42, -0.94], 4), 0.009, 4);
            },
            shiny,
          );
          // Its house: a curl of shell, with a door it doesn't use, a window, and a chimney.
          for (let i = 0; i < 40; i++) {
            const k = i / 39;
            const a = rad(-200 + k * 760);
            const R = 0.3 * (1 - k * 0.84);
            const r = 0.165 * (1 - k * 0.78);
            m.part(
              Math.floor(i / 3) % 2 ? o.shell : `${o.shell}-`,
              (t) => ball(t, k * 0.03, 0.46 + sin(a) * R, 0.02 + cos(a) * R, r, 1, 9, 5),
              { gloss: 0.8 },
            );
          }
          m.part('tomato', (t) => {
            pipe(t, [v(0, 0.86, 0.1), v(0, 1.08, 0.1)], 0.06, 8);
            pipe(t, [v(0, 1.06, 0.1), v(0, 1.11, 0.1)], 0.08, 8);
          });
          steam(m, 0, 1.12, 0.1, 2, 'snow', 1.3);
        });
      },
    );
    m.solid(-0.25, 0.25, -0.9, 0.5, 0.9);
  },
});
function loftBody(t: Tris): void {
  const line = [
    [-0.78, 0.09, 0.05],
    [-0.6, 0.15, 0.1],
    [-0.25, 0.19, 0.14],
    [0.15, 0.18, 0.13],
    [0.5, 0.11, 0.07],
    [0.78, 0.02, 0.02],
  ] as const;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const ring = (q: readonly [number, number, number]) =>
      Array.from({ length: 9 }, (_, j) =>
        v(cos((j / 8) * Math.PI) * q[1], sin((j / 8) * Math.PI) * q[2], q[0]),
      );
    const [A, B] = [ring(a), ring(b)];
    for (let j = 0; j < 8; j++)
      facing(
        t,
        [A[j]!, A[j + 1]!, B[j + 1]!, B[j]!],
        [cos(((j + 0.5) / 8) * Math.PI), sin(((j + 0.5) / 8) * Math.PI), 0],
      );
  }
}

/** The lip of the cap, seen over the top of the wall, and the pleats under it. */
export const gills = piece({
  id: 'in_r011_2_gills',
  name: 'Lip of the cap',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Room', 3.3, 2, 6, 0.05) },
  build(o, m) {
    const y = m.high;
    const at = (deg: number, r: number, h: number) => v(cos(rad(deg)) * r, h, sin(rad(deg)) * r);
    m.part(
      'poppy',
      (t) =>
        pipe(
          t,
          Array.from({ length: 33 }, (_, i) => at(-10 + i * 6.25, o.r + 0.02, y - 0.02)),
          0.2,
          10,
        ),
      { gloss: 0.6, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 17; i++) {
          const q = at(-4 + i * 11.75, o.r - 0.13 + (i % 3) * 0.07, y + 0.02 + (i % 3) * 0.06);
          ball(t, q[0], q[1], q[2], 0.075 + (i % 2) * 0.04, 0.85, 9, 5);
        }
      },
      { gloss: 0.4, casts: false },
    );
    m.part(
      'shell',
      (t) => {
        for (let i = 0; i < 30; i++) {
          const a = -8 + i * 6.76;
          pipe(
            t,
            [at(a, o.r - 0.08, y - 0.14), at(a, o.r - 0.03, y - 0.42), at(a, o.r + 0.03, y - 0.6)],
            [0.07, 0.05, 0.015],
            5,
          );
        }
      },
      { gloss: 0.1, casts: false },
    );
  },
});

/** Stepping stones, which are toadstools too, but flat ones: somebody has been treading on them. */
export const stones = piece({
  id: 'in_r011_2_stones',
  name: 'Ring of little ones',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'sage',
      (t) => {
        for (const [x, z, r] of [
          [0, 0, 0.42],
          [0.28, 0.72, 0.34],
          [-0.05, 1.32, 0.3],
          [0.32, 1.85, 0.26],
        ] as const)
          lathe(t, [p(r, 0.002), p(r * 0.94, 0.03), p(0, 0.035)], 13, x, z);
      },
      { gloss: 0.1, casts: false },
    );
    m.toy(
      {
        name: 'fairy ring',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        dusk: false,
        says: ['They get up at night and go round.', 'Mind the little ones.'],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const a = i * 0.698;
          const [x, z, s] = [1.55 + cos(a) * 0.62, 0.45 + sin(a) * 0.5, 0.3 + ((i * 0.37) % 1) * 0.3];
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5, phase: i / 9 }, () => {
            m.part('cream2', (t) =>
              lathe(t, [p(0, 0), p(0.13 * s, 0), p(0.09 * s, 0.3 * s), p(0, 0.3 * s)], 8, x, z),
            );
            cap(m, x, 0.28 * s, z, 0.26 * s, 0.2 * s, i % 3 ? 'poppy' : 'marigold', 3, 9);
          });
        }
      },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z] of [
          [-1.7, 0.9],
          [-1.9, 1.2],
          [2.2, 1.9],
          [1.5, 0.35],
          [-0.9, 0.3],
          [0.9, 2.4],
        ] as const)
          for (let k = 0; k < 5; k++)
            ball(t, x + cos(k * 1.257) * 0.045, 0.03, z + sin(k * 1.257) * 0.045, 0.026, 0.5, 5, 3);
      },
      { casts: false },
    );
  },
});

/** The toadstool cottage: round, soft underfoot, and it may have been bigger last week. */
const room: RoomRecipe = {
  v: 1,
  id: 'R011-2',
  name: 'Toadstool cottage',
  w: 6.9,
  d: 6.9,
  h: 3,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: { floor: 'moss', floor2: 'sage', wood: 'larch', wall: 'cream2' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.35, h: 2.35, top: 'round', c: 'teal' },
    { kind: 'window', wall: 4, along: 0, w: 1, h: 1, up: 1, top: 'round' },
    { kind: 'window', wall: 7, along: 0, w: 1.1, h: 1.1, up: 1.05, top: 'round', c: 'poppy' },
    { kind: 'window', wall: 10, along: 0, w: 1, h: 1, up: 1, top: 'round' },
  ],
  pieces: [
    { p: 'in_r011_2_gills', at: [0, 0, 0] },
    { p: 'in_r011_2_stones', at: [0, 0, -2.65] },
    { p: 'in_r011_2_bed', at: [-0.3, 0, 1.75], deg: 0 },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.45, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: [9, 0.1], o: { skin: 'snow' } },
    { p: 'in_r011_2_bracket', wall: [11, -0.35, 1.45], o: { of: 'cups' } },
    { p: 'in_r011_2_bracket', wall: [11, 0.35, 1.85], o: { of: 'jars', r: 0.34 } },
    { p: 'in_r011_2_bracket', wall: [5, 0, 1.3], o: { of: 'books', r: 0.42 } },
    { p: 'in_r011_2_glow', wall: [8, 0, 1.75], o: { c: 'neonblue' } },
    { p: 'in_r011_2_glow', wall: [6, 0, 1.75], o: { c: 'neonpink' } },
    { p: 'in_r011_2_glow', wall: [12, 0, 1.35], o: { c: 'neongreen', n: 4 } },
    { p: 'in_table', at: [1.15, 0, -0.75], o: { w: 1.1, d: 1.1, round: true, laid: 'cake', places: 3 } },
    { p: 'in_r011_2_stool', at: [1.95, 0, -0.55], o: { skin: 'poppy' } },
    { p: 'in_r011_2_stool', at: [0.95, 0, -1.6], o: { skin: 'two', s: 0.95 } },
    { p: 'in_r011_2_stool', at: [0.42, 0, -0.42], o: { skin: 'three', s: 0.9 } },
    { p: 'in_r011_2_snail', at: [-1.4, 0, -1.2], deg: 25, o: { shell: 'sunflower' } },
    { nook: 'bed', wall: [3, 0] },
    { nook: 'fond', at: [1.85, 0, 1.05], deg: 25 },
    { p: 'in_plant', at: [1.05, 0, 2.95], o: { h: 1, kind: 2 } },
  ],
};
export default room;
