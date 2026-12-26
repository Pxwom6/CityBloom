import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { RoomMaker } from '../../../inside/maker';
import { speck } from '../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
} from '../../../inside/shapes';
import { hypot } from '../../maths';
import { good, GOODS_NAMES } from './insideGoods';
import { cushion, flowersOn, lampOn, legs } from './insideHome';

/** Fire stations, schools, hospitals and the rest of what a town looks after itself with. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false };
const lit = { glow: 1, casts: false };

/** A wheel standing up, its axle across (along x): for anything that drives. */
export function wheel(m: RoomMaker, x: number, z: number, r: number, wide: number, hub: string): void {
  const s = Math.sign(x) || 1;
  m.part(
    'rubber',
    (t) => {
      const q = round(14, r);
      for (let i = 0; i < 14; i++) {
        const [a, b] = [q[i]!, q[(i + 1) % 14]!];
        facing(
          t,
          [
            v(x, a[1] + r, z + a[0]),
            v(x - s * wide, a[1] + r, z + a[0]),
            v(x - s * wide, b[1] + r, z + b[0]),
            v(x, b[1] + r, z + b[0]),
          ],
          [0, a[1] + b[1], a[0] + b[0]],
        );
      }
      facing(
        t,
        q.map(([a, b]) => v(x, b + r, z + a)),
        [s, 0, 0],
      );
    },
    { crease: 40 },
  );
  m.part(
    hub,
    (t) => {
      facing(
        t,
        round(12, r * 0.55).map(([a, b]) => v(x + s * 0.012, b + r, z + a)),
        [s, 0, 0],
      );
    },
    { ...flat, gloss: 1 },
  );
  m.part(
    'ink',
    (t) => {
      for (let i = 0; i < 5; i++)
        facing(
          t,
          round(6, r * 0.09, cos(i * 1.257) * r * 0.34, sin(i * 1.257) * r * 0.34).map(([a, b]) =>
            v(x + s * 0.016, b + r, z + a),
          ),
          [s, 0, 0],
        );
    },
    flat,
  );
}

export const fireEngine = piece({
  id: 'in_fire_engine',
  name: 'Fire engine',
  shelf: 'civic',
  zero: 'middle',
  params: {
    l: size('Length', 4.2, 3, 5.6, 0.2),
    skin: skin('tomato'),
    of: pick('Kind', ['ladder', 'ambulance', 'police', 'bus'], 'ladder'),
  },
  build(o, m) {
    // (Its nose points at the street, ready to go.)
    const l = o.l;
    const [w, z0, z1] = [1.6, -l / 2, l / 2];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.3, 0.95, z0, z1, 0.09);
        soft(t, -w / 2 + 0.02, w / 2 - 0.02, 0.85, 1.75, z0 + 0.12, z0 + 1.5, 0.14);
        if (o.of !== 'ladder') soft(t, -w / 2 + 0.02, w / 2 - 0.02, 0.85, 1.95, z0 + 1.3, z1 - 0.02, 0.12);
        else soft(t, -w / 2 + 0.02, w / 2 - 0.02, 0.85, 1.4, z0 + 1.6, z1 - 0.02, 0.08);
      },
      { gloss: 1 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2 - 0.012, w / 2 + 0.012, 0.66, 0.78, z0 + 0.1, z1 - 0.06, 0.02);
      },
      { gloss: 1 },
    );
    m.part(
      'ink',
      (t) => {
        box(t, -w / 2 + 0.16, w / 2 - 0.16, 1.05, 1.58, z0 + 0.108, z0 + 0.2, ['z+']);
        for (const s of [-1, 1]) {
          const x = s * (w / 2 - 0.012);
          facing(
            t,
            [v(x, 1.05, z0 + 0.3), v(x, 1.05, z0 + 0.82), v(x, 1.58, z0 + 0.82), v(x, 1.58, z0 + 0.36)],
            [s, 0, 0],
          );
          facing(
            t,
            [v(x, 1.05, z0 + 0.92), v(x, 1.05, z0 + 1.36), v(x, 1.58, z0 + 1.36), v(x, 1.58, z0 + 0.92)],
            [s, 0, 0],
          );
          if (o.of === 'bus')
            for (let k = 0; k * 0.6 < l - 2.2; k++)
              facing(
                t,
                [
                  v(x, 1.15, z0 + 1.6 + k * 0.6),
                  v(x, 1.15, z0 + 2.08 + k * 0.6),
                  v(x, 1.68, z0 + 2.08 + k * 0.6),
                  v(x, 1.68, z0 + 1.6 + k * 0.6),
                ],
                [s, 0, 0],
              );
        }
      },
      { ...flat, gloss: 1 },
    );
    m.part(
      'chrome',
      (t) => {
        soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.28, 0.44, z0 - 0.09, z0 + 0.1, 0.05);
        for (let i = 0; i < 4; i++)
          box(t, -0.3, 0.3, 0.52 + i * 0.07, 0.555 + i * 0.07, z0 - 0.012, z0 + 0.02);
        if (o.of === 'ladder')
          for (const s of [-1, 1])
            for (let k = 0; k < 2; k++) {
              const x = s * (w / 2 + 0.004);
              const z = z0 + 1.75 + k * 0.95;
              facing(t, [v(x, 0.86, z), v(x, 0.86, z + 0.82), v(x, 1.3, z + 0.82), v(x, 1.3, z)], [s, 0, 0]);
              for (let q = 0; q < 5; q++)
                facing(
                  t,
                  [
                    v(x + s * 0.004, 0.9 + q * 0.08, z + 0.03),
                    v(x + s * 0.004, 0.9 + q * 0.08, z + 0.79),
                    v(x + s * 0.004, 0.93 + q * 0.08, z + 0.79),
                    v(x + s * 0.004, 0.93 + q * 0.08, z + 0.03),
                  ],
                  [s, 0, 0],
                );
            }
      },
      shiny,
    );
    if (o.of === 'ambulance' || o.of === 'police')
      m.part(
        o.of === 'ambulance' ? 'tomato' : 'navy',
        (t) => {
          for (const s of [-1, 1]) {
            const x = s * (w / 2 - 0.004);
            const c = z0 + l * 0.66;
            if (o.of === 'ambulance') {
              for (const [a, b] of [
                [0.3, 0.1],
                [0.1, 0.3],
              ] as const)
                facing(
                  t,
                  [
                    v(x, 1.36 - b, c - a),
                    v(x, 1.36 - b, c + a),
                    v(x, 1.36 + b, c + a),
                    v(x, 1.36 + b, c - a),
                  ],
                  [s, 0, 0],
                );
            } else
              facing(
                t,
                star(5, 0.3, 0.13)
                  .slice(0, 10)
                  .map(([a, b]) => v(x, 1.36 + b, c + a)),
                [s, 0, 0],
              );
          }
        },
        flat,
      );
    for (const z of [z0 + 0.75, z1 - 0.8])
      for (const s of [-1, 1]) wheel(m, s * (w / 2 + 0.03), z, 0.32, 0.24, 'chrome');
    m.toy(
      {
        name: o.of === 'bus' ? 'bus' : 'siren',
        sound: o.of === 'bus' ? 'honk' : 'siren',
        says:
          o.of === 'bus'
            ? ['Ding ding.', 'Room for one more on top. There is no top.']
            : ['Nee-naw! Nee-naw!', 'The neighbours love this.'],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.58, 0.6, z0 + 0.01, 0.11, 1, 10, 5);
          },
          { ...lit, gloss: 1 },
        );
        for (const s of [-1, 1])
          m.move({ k: 'flicker', at: [s * 0.4, 1.76, z0 + 0.8], by: 0.5, rate: 1.2 + s * 0.13 }, () =>
            m.part(
              o.of === 'bus' ? 'neonyellow' : s > 0 ? 'neonblue' : 'neonpink',
              (t) => soft(t, s * 0.4 - 0.22, s * 0.4 + 0.22, 1.75, 1.92, z0 + 0.7, z0 + 0.9, 0.05),
              lit,
            ),
          );
        m.lamp([0, 2.2, z0 + 0.8], 'neonblue', 1.1, 5);
        m.lamp([0, 0.6, z0 - 0.7], 'bulb', 0.8, 3);
      },
    );
    if (o.of === 'ladder') {
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1])
            for (const d of [-0.19, 0.19])
              pipe(t, [v(s * 0.38 + d, 1.55, z0 + 1.2), v(s * 0.38 + d, 1.62, z1 + 0.1)], 0.025, 5);
          for (const s of [-1, 1])
            for (let i = 0; i < 9; i++) {
              const z = z0 + 1.35 + (i * (l - 1.4)) / 9;
              pipe(t, [v(s * 0.38 - 0.19, 1.56, z), v(s * 0.38 + 0.19, 1.56, z)], 0.017, 4);
            }
        },
        shiny,
      );
      m.part(
        'sunflower',
        (t) => {
          for (const s of [-1, 1])
            for (let k = 0; k < 3; k++) {
              const q = round(12, 0.24 - k * 0.07);
              const x = s * (w / 2 + 0.02);
              for (let i = 0; i < 12; i++) {
                const [a, b] = [q[i]!, q[(i + 1) % 12]!];
                pipe(
                  t,
                  [v(x, 1.08 + a[1] * 0.9, z1 - 0.8 + a[0]), v(x, 1.08 + b[1] * 0.9, z1 - 0.8 + b[0])],
                  0.028,
                  4,
                );
              }
            }
        },
        { gloss: 0.4 },
      );
    }
    m.at({ at: [0, 1.0, z0 + 0.8] }, () => m.place([0.3, 0, 0], 'watch', 'sit'));
  },
});

/** A floor above the floor, on posts, with stairs or a ladder up: a bed under the roof, bunks over the engine. */
export const platform = piece({
  id: 'in_platform',
  name: 'Upstairs',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 3, 1.4, 12, 0.1),
    d: size('Depth', 1.8, 0.9, 5, 0.1),
    h: size('Height', 1.7, 0.6, 3, 0.1),
    skin: skin('wood'),
    up: pick('Up by', ['stairs left', 'stairs right', 'nothing'], 'stairs right'),
    hole: yes('Hole for a pole', false),
    gate: pick('Way on in the rails', ['none', 'left', 'right'], 'none'),
    rails: yes('Rails', true),
    fence: skin('trim', 'Rails'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const hx = w / 2 - 0.62;
    const hz = -d + 0.62;
    m.part(
      o.skin,
      (t) => {
        if (o.hole) {
          // The floor leaves a round place out, its edge a ring.
          const r = 0.42;
          const q = round(12, r, hx, hz);
          const at = (a: number): P2 => {
            const [c, s] = [cos(a), sin(a)];
            const k = 0.62 / Math.max(Math.abs(c), Math.abs(s));
            return [hx + c * k, hz + s * k];
          };
          for (let i = 0; i < 12; i++) {
            const [a, b] = [(i / 12) * 6.28318, ((i + 1) / 12) * 6.28318];
            const [i0, i1] = [q[i]!, q[(i + 1) % 12]!];
            const [o0, o1] = [at(a), at(b)];
            facing(
              t,
              [v(i0[0], h, i0[1]), v(o0[0], h, o0[1]), v(o1[0], h, o1[1]), v(i1[0], h, i1[1])],
              [0, 1, 0],
            );
            facing(
              t,
              [v(i0[0], h, i0[1]), v(i1[0], h, i1[1]), v(i1[0], h - 0.12, i1[1]), v(i0[0], h - 0.12, i0[1])],
              [hx - i0[0], 0, hz - i0[1]],
            );
          }
          box(t, -w / 2, hx - 0.62, h - 0.12, h, -d, 0);
          box(t, hx - 0.62, w / 2, h - 0.12, h, hz + 0.62, 0);
          box(t, hx - 0.62, w / 2, h - 0.12, h - 0.002, -d, -d + 0.02);
        } else soft(t, -w / 2, w / 2, h - 0.12, h, -d, 0, 0.02);
        for (const x of [-w / 2 + 0.08, w / 2 - 0.08])
          soft(t, x - 0.06, x + 0.06, 0, h - 0.1, -d + 0.04, -d + 0.16, 0.02);
      },
      { gloss: 0.35 },
    );
    m.step(-w / 2, w / 2, -d, 0, h);
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) m.solidRound(x, -d + 0.1, 0.08, h - 0.12);
    const side = o.up === 'stairs left' ? 1 : o.up === 'stairs right' ? -1 : 0;
    // (A way on from something else that comes up to it: 90 cm, in the middle of that side.)
    const gate = o.gate === 'left' ? 1 : o.gate === 'right' ? -1 : 0;
    const n = Math.round(h / 0.2);
    const run = n * 0.24;
    if (side) {
      // The stairs go along the wall, down from the platform's side.
      const x0 = side * (w / 2);
      m.part(
        o.skin,
        (t) => {
          for (let i = 0; i < n; i++) {
            const a = x0 + side * run * (1 - i / n);
            const b = x0 + side * run * (1 - (i + 1) / n);
            soft(
              t,
              Math.min(a, b),
              Math.max(a, b) + 0.02,
              ((i + 1) * h) / n - 0.07,
              ((i + 1) * h) / n,
              -0.86,
              -0.02,
              0.012,
            );
          }
        },
        { gloss: 0.35 },
      );
      m.part(
        `${o.skin}-`,
        (t) => {
          for (const z of [-0.88, -0.04]) {
            facing(
              t,
              [v(x0 + side * run, 0, z), v(x0 + side * (run - 0.2), 0, z), v(x0, h - 0.16, z), v(x0, h, z)],
              [0, 0, -1],
            );
            facing(
              t,
              [
                v(x0 + side * run, 0, z + 0.03),
                v(x0 + side * (run - 0.2), 0, z + 0.03),
                v(x0, h - 0.16, z + 0.03),
                v(x0, h, z + 0.03),
              ],
              [0, 0, 1],
            );
            facing(
              t,
              [v(x0 + side * run, 0, z), v(x0, h, z), v(x0, h, z + 0.03), v(x0 + side * run, 0, z + 0.03)],
              [0, 1, 0],
            );
          }
        },
        { gloss: 0.35 },
      );
      m.at({ at: [x0 + (side * run) / 2, 0, -0.44], deg: side > 0 ? -90 : 90 }, () =>
        m.step(-0.42, 0.42, -run / 2, run / 2, 0, h),
      );
      if (o.rails)
        m.part(o.fence, (t) => {
          pipe(t, [v(x0 + side * (run - 0.05), 0.75, -0.86), v(x0, h + 0.75, -0.86)], 0.024, 6);
          for (let i = 0; i <= n; i += 2) {
            const k = i / n;
            pipe(
              t,
              [
                v(x0 + side * run * (1 - k) - side * 0.04, k * h, -0.86),
                v(x0 + side * run * (1 - k) - side * 0.04, k * h + 0.76, -0.86),
              ],
              0.016,
              5,
            );
          }
        });
    }
    if (o.rails)
      m.part(
        o.fence,
        (t) => {
          const way = (a: [number, number], b: [number, number]) => {
            const L = hypot(a[0] - b[0], a[1] - b[1]);
            const k = Math.max(1, Math.round(L / 0.32));
            pipe(t, [v(a[0], h + 0.75, a[1]), v(b[0], h + 0.75, b[1])], 0.024, 6);
            for (let i = 0; i <= k; i++)
              pipe(
                t,
                [
                  v(a[0] + ((b[0] - a[0]) * i) / k, h, a[1] + ((b[1] - a[1]) * i) / k),
                  v(a[0] + ((b[0] - a[0]) * i) / k, h + 0.75, a[1] + ((b[1] - a[1]) * i) / k),
                ],
                0.016,
                5,
              );
          };
          const z = -d + 0.04;
          way([-w / 2 + 0.04, z], [w / 2 - 0.04, z]);
          for (const s of [-1, 1])
            if (s === side) {
              if (d > 1) way([s * (w / 2 - 0.04), z], [s * (w / 2 - 0.04), -0.9]);
            } else if (s === gate) {
              way([s * (w / 2 - 0.04), z], [s * (w / 2 - 0.04), -d / 2 - 0.45]);
              way([s * (w / 2 - 0.04), -d / 2 + 0.45], [s * (w / 2 - 0.04), -0.04]);
            } else way([s * (w / 2 - 0.04), z], [s * (w / 2 - 0.04), -0.04]);
        },
        { gloss: 0.4 },
      );
    // (Nobody falls off: the rails stop a walker.)
    m.solid(-w / 2, w / 2, -d - 0.02, -d + 0.06, h + 0.8, h);
    for (const s of [-1, 1])
      if (s === side) m.solid(s * (w / 2) - 0.05, s * (w / 2) + 0.03, -d, -0.92, h + 0.8, h);
      else if (s === gate) {
        m.solid(s * (w / 2) - 0.05, s * (w / 2) + 0.03, -d, -d / 2 - 0.45, h + 0.8, h);
        m.solid(s * (w / 2) - 0.05, s * (w / 2) + 0.03, -d / 2 + 0.45, 0, h + 0.8, h);
      } else m.solid(s * (w / 2) - 0.05, s * (w / 2) + 0.03, -d, 0, h + 0.8, h);
  },
});

export const pole = piece({
  id: 'in_pole',
  name: 'Fire pole',
  shelf: 'civic',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.9, 1.8, 5.5, 0.1), who: yes('Somebody slides down', true) },
  build(o, m) {
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, o.h, 0)], 0.045, 9);
        drum(t, 0, 0, 0, 0.05, 0.13, 12, 0.02);
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, 0, 0, 0.0, 0.03, 0.42, 18, 0.012);
      },
      { gloss: 0.3, casts: false },
    );
    m.toy(
      {
        name: 'pole',
        kind: 'once',
        secs: 1.7,
        sound: 'slide',
        says: ['Wheeeee!', 'There are stairs. Nobody uses the stairs.'],
      },
      () => {
        if (o.who)
          m.move({ k: 'open', way: [0, -o.h * 0.56, 0] }, () =>
            m.at({ at: [0.02, o.h * 0.6, -0.16] }, () => teddy(m)),
          );
        else m.part('brass+', (t) => pipe(t, [v(0, 0.8, 0), v(0, 1.3, 0)], 0.047, 9), shiny);
      },
    );
  },
});

/** The station's bear, in a helmet. */
export function teddy(m: RoomMaker): void {
  m.part('oak', (t) => {
    ball(t, 0, 0.12, 0, 0.12, 1.1, 10, 6);
    ball(t, 0, 0.32, 0, 0.105, 0.95, 10, 6);
    for (const s of [-1, 1]) {
      ball(t, s * 0.085, 0.4, 0, 0.036, 1, 7, 4);
      pipe(t, [v(s * 0.1, 0.17, 0), v(s * 0.07, 0.2, 0.14)], [0.042, 0.036], 6);
      pipe(t, [v(s * 0.07, 0.05, 0), v(s * 0.06, 0.0, 0.14)], [0.05, 0.042], 6);
    }
  });
  m.part('birch', (t) => ball(t, 0, 0.295, -0.085, 0.045, 0.75, 8, 4));
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.04, 0.35, -0.092, 0.013, 1, 5, 3);
      ball(t, 0, 0.31, -0.13, 0.014, 0.8, 5, 3);
    },
    shiny,
  );
  m.part(
    'sunflower',
    (t) => {
      dome(t, 0, 0.37, 0.005, 0.105, 0.09, 12, 4);
      drum(t, 0, 0.005, 0.362, 0.378, 0.14, 12, 0.005);
    },
    { gloss: 0.8 },
  );
}

export const bell = piece({
  id: 'in_bell',
  name: 'Bell on a rope',
  shelf: 'civic',
  zero: 'ceiling',
  solid: 'none',
  params: {
    r: size('Size', 0.24, 0.12, 0.8, 0.02),
    drop: size('How far down', 0.5, 0.2, 2, 0.1),
    rope: size('Rope', 1.1, 0, 3, 0.1),
  },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'bell',
        kind: 'once',
        secs: 2.6,
        sound: 'bell',
        says: [
          'DING. DING. DING.',
          'Now everybody’s looking at you.',
          'Home time! It’s not, but look at them run.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, y, 0], by: 0.5, every: 0.8 }, () => {
          const r = o.r;
          m.part(
            'brass',
            (t) => {
              lathe(
                t,
                [
                  p(r, y - r * 1.5),
                  p(r * 0.95, y - r * 1.42),
                  p(r * 0.66, y - r * 0.9),
                  p(r * 0.58, y - r * 0.4),
                  p(r * 0.36, y - r * 0.1),
                  p(0, y),
                ],
                16,
              );
              ball(t, 0, y + r * 0.08, 0, r * 0.14, 1, 7, 4);
            },
            shiny,
          );
          m.part('ink', (t) => ball(t, 0, y - r * 1.5, 0, r * 0.2, 1, 8, 5), shiny);
          if (o.rope > 0) {
            m.part('birch', (t) =>
              pipe(
                t,
                [v(0, y - r * 1.5, 0), v(0.02, y - r * 1.5 - o.rope * 0.6, 0), v(0, y - r * 1.5 - o.rope, 0)],
                0.016,
                5,
              ),
            );
            m.part('two', (t) => ball(t, 0, y - r * 1.5 - o.rope, 0, 0.05, 1.3, 8, 5));
          }
        }),
    );
    m.part('iron', (t) => {
      pipe(t, [v(0, 0, 0), v(0, y + 0.05, 0)], 0.018, 5);
      pipe(t, [v(-o.r, y + 0.03, 0), v(o.r, y + 0.03, 0)], 0.02, 5);
    });
  },
});

export const hoseReel = piece({
  id: 'in_hose',
  name: 'Hose reel',
  shelf: 'civic',
  zero: 'wall',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'hose',
        kind: 'once',
        secs: 2.2,
        sound: 'water',
        says: ['Drip.', 'It got the captain. Again.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              board(t, round(18, 0.36), -0.06, 0.03, 0.01);
              board(t, round(18, 0.36), -0.22, 0.03, 0.01);
            },
            shiny,
          );
          m.part(
            'sunflower',
            (t) => {
              for (const r of [0.3, 0.25])
                for (let i = 0; i < 16; i++)
                  pipe(
                    t,
                    [
                      v(cos(i * 0.3927) * r, sin(i * 0.3927) * r, -0.13),
                      v(cos((i + 1) * 0.3927) * r, sin((i + 1) * 0.3927) * r, -0.13),
                    ],
                    0.05,
                    5,
                  );
            },
            { gloss: 0.4 },
          );
          m.part('snow', (t) => board(t, star(5, 0.14, 0.06), -0.23, 0.01), flat);
        });
        m.part(
          'sunflower',
          (t) => pipe(t, bend([0.3, -0.05, -0.13], [0.33, -0.7, -0.15], [0.16, -0.6, -0.2], 6), 0.032, 6),
          { gloss: 0.4 },
        );
        m.part('brass', (t) => pipe(t, [v(0.16, -0.6, -0.2), v(0.08, -0.5, -0.24)], [0.03, 0.05], 7), shiny);
      },
    );
  },
});

// ---- school

export const schoolDesk = piece({
  id: 'in_school_desk',
  name: 'School desk',
  shelf: 'school',
  zero: 'middle',
  params: {
    skin: skin('wood'),
    seat: skin('one', 'Seat'),
    on: pick('On it', [...GOODS_NAMES, 'drawing', 'apple'] as const, 'drawing'),
  },
  build(o, m) {
    // (Its pupil looks at the street; turn it round to look at the board.)
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.34, 0.34, 0.52, 0.57, -0.44, -0.02, 0.018);
        soft(t, -0.3, 0.3, 0.4, 0.53, -0.4, -0.06, 0.012);
      },
      { gloss: 0.5 },
    );
    m.part('iron', (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.28, 0, -0.42), v(s * 0.28, 0.42, -0.34)], 0.018, 5);
        pipe(t, [v(s * 0.28, 0, 0.0), v(s * 0.28, 0.42, -0.1)], 0.018, 5);
      }
    });
    m.part(
      o.seat,
      (t) => {
        soft(t, -0.19, 0.19, 0.31, 0.35, 0.1, 0.44, 0.016);
        soft(t, -0.18, 0.18, 0.46, 0.64, 0.42, 0.46, 0.016);
      },
      { gloss: 0.7 },
    );
    m.part('iron', (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.15, 0, 0.12), v(s * 0.15, 0.32, 0.14)], 0.014, 5);
        pipe(t, [v(s * 0.15, 0, 0.46), v(s * 0.15, 0.32, 0.4), v(s * 0.15, 0.56, 0.45)], 0.014, 5);
      }
    });
    m.at({ at: [0, 0.57, -0.22] }, () => {
      if (o.on === 'drawing') {
        m.at({ deg: 8 }, () => {
          m.part('snow', (t) => soft(t, -0.14, 0.14, 0, 0.006, -0.1, 0.1, 0.002), flat);
          m.part(
            'two',
            (t) =>
              facing(
                t,
                round(8, 0.04, 0.05, 0.02).map(([x, y]) => v(x, 0.008, y)),
                [0, 1, 0],
              ),
            flat,
          );
          m.part('leaf', (t) => box(t, -0.11, 0.11, 0.006, 0.0085, -0.08, -0.05, ['y-']), flat);
          m.part(
            'sunflower',
            (t) =>
              facing(
                t,
                round(8, 0.03, -0.07, 0.05).map(([x, y]) => v(x, 0.008, y)),
                [0, 1, 0],
              ),
            flat,
          );
        });
        m.part('tomato', (t) => pipe(t, [v(0.2, 0.012, -0.06), v(0.24, 0.012, 0.08)], 0.01, 5));
      } else if (o.on === 'apple') m.at({ scale: 0.8 }, () => good(m, 'apples', 0));
      else good(m, o.on, 1);
    });
    m.at({ at: [0, 0.36, 0.26] }, () => m.place([0, 0, 0], 'learn', 'sit'));
  },
});

export const blackboard = piece({
  id: 'in_blackboard',
  name: 'Blackboard',
  shelf: 'school',
  zero: 'wall',
  params: {
    w: size('Width', 2.6, 1, 6, 0.1),
    h: size('Height', 1.1, 0.6, 2.2, 0.1),
    of: pick('On it', ['sums', 'dinosaur', 'solar system', 'music', 'boat'], 'dinosaur'),
  },
  build(o, m) {
    const { w, h } = o;
    m.part('wood', (t) => {
      const f = 0.06;
      soft(t, -w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2, -0.12, 0, 0.012);
      soft(t, -w / 2 - f, w / 2 + f, h / 2, h / 2 + f, -0.05, 0, 0.012);
      for (const s of [-1, 1])
        soft(t, s * (w / 2 + f / 2) - f / 2, s * (w / 2 + f / 2) + f / 2, -h / 2, h / 2, -0.05, 0, 0.012);
    });
    m.part('slateboard', (t) => box(t, -w / 2, w / 2, -h / 2, h / 2, -0.02, 0, ['z+']), {
      crease: 0,
      casts: false,
      gloss: 0.1,
    });
    m.part(
      'snow',
      (t) => {
        soft(t, 0.2, 0.3, -h / 2, -h / 2 + 0.03, -0.1, -0.05, 0.006);
      },
      flat,
    );
    m.part('two', (t) => soft(t, -0.1, 0.1, -h / 2, -h / 2 + 0.05, -0.11, -0.04, 0.012), flat);
    const z = -0.024;
    const line = (t: Tris, q: readonly P2[], r = 0.012) => {
      for (let i = 0; i + 1 < q.length; i++) {
        const [a, b] = [q[i]!, q[i + 1]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const L = Math.sqrt(dx * dx + dy * dy) || 1;
        const [nx, ny] = [(-dy / L) * r, (dx / L) * r];
        board(
          t,
          [
            p(a[0] + nx, a[1] + ny),
            p(a[0] - nx, a[1] - ny),
            p(b[0] - nx, b[1] - ny),
            p(b[0] + nx, b[1] + ny),
          ],
          z,
          0.002,
        );
      }
    };
    const s = h;
    if (o.of === 'dinosaur') {
      m.part(
        'chalk',
        (t) =>
          line(
            t,
            [
              p(-0.75, -0.3),
              p(-0.5, -0.02),
              p(-0.2, 0.16),
              p(0.1, 0.14),
              p(0.28, 0.3),
              p(0.36, 0.4),
              p(0.52, 0.38),
              p(0.56, 0.3),
              p(0.42, 0.26),
              p(0.36, 0.05),
              p(0.26, -0.12),
              p(0.22, -0.36),
              p(0.1, -0.36),
              p(0.06, -0.18),
              p(-0.16, -0.18),
              p(-0.18, -0.36),
              p(-0.32, -0.36),
              p(-0.34, -0.14),
              p(-0.75, -0.3),
            ].map(([x, y]) => p(-x * s, y * s)),
            0.014,
          ),
        flat,
      );
      m.part(
        'sunflower',
        (t) => {
          for (const [x, y] of [
            [-0.42, 0.08],
            [-0.2, 0.22],
            [0.02, 0.2],
          ] as const)
            line(t, [p(-(x - 0.06) * s, y * s), p(-x * s, (y + 0.12) * s), p(-(x + 0.07) * s, y * s)]);
          board(t, round(6, 0.018, -0.45 * s, 0.34 * s), z, 0.002);
        },
        flat,
      );
      m.part('tomato', (t) => line(t, [p(-0.75 * s, 0.32 * s), p(-0.62 * s, 0.35 * s)]), flat);
      m.part(
        'chalk',
        (t) => {
          for (const x of [0.92, 1.0, 1.08]) line(t, [p(x * s * 0.95, 0.3 * s), p(x * s * 0.95, 0.12 * s)]);
        },
        flat,
      );
    } else if (o.of === 'sums') {
      m.part(
        'chalk',
        (t) => {
          for (let i = 0; i < 3; i++) {
            const y = h * (0.3 - i * 0.3);
            const n = i + 1;
            for (let k = 0; k < n; k++) board(t, round(8, 0.045, w * 0.38 - k * 0.12, y), z, 0.002);
            line(t, [p(w * 0.12, y), p(w * 0.12 - 0.13, y)]);
            line(t, [p(w * 0.12 - 0.065, y - 0.065), p(w * 0.12 - 0.065, y + 0.065)]);
            for (let k = 0; k < 2; k++) board(t, round(8, 0.045, -w * 0.04 - k * 0.12, y), z, 0.002);
            for (const d of [-0.025, 0.025]) line(t, [p(-w * 0.18, y + d), p(-w * 0.18 - 0.13, y + d)]);
          }
        },
        flat,
      );
      m.part(
        'sunflower',
        (t) => {
          for (let i = 0; i < 2; i++)
            for (let k = 0; k < i + 3; k++)
              board(
                t,
                round(8, 0.045, -w * 0.28 - (k % 3) * 0.11, h * (0.3 - i * 0.3) + (k > 2 ? -0.1 : 0)),
                z,
                0.002,
              );
          board(t, [p(-w * 0.32, -h * 0.36), p(-w * 0.28, -h * 0.36), p(-w * 0.3, -h * 0.2)], z, 0.002);
        },
        flat,
      );
    } else if (o.of === 'solar system') {
      m.part('sunflower', (t) => board(t, round(14, h * 0.2, w * 0.36, 0), z, 0.002), flat);
      for (const [i, c] of ['two', 'one', 'leaf', 'plum', 'marigold'].entries()) {
        m.part(
          'chalk',
          (t) => {
            const r = h * 0.35 + i * w * 0.115;
            const q: P2[] = [];
            for (let k = -4; k <= 4; k++) q.push(p(w * 0.36 - cos(k * 0.09) * r, sin(k * 0.09) * r));
            line(
              t,
              q.filter(([, y]) => Math.abs(y) < h * 0.46),
              0.005,
            );
          },
          flat,
        );
        m.part(
          c,
          (t) =>
            board(
              t,
              round(
                10,
                h * (0.05 + (i % 3) * 0.025),
                w * 0.36 - h * 0.35 - i * w * 0.115 + 0.02,
                (i % 2 ? 1 : -1) * h * 0.1,
              ),
              z - 0.002,
              0.002,
            ),
          flat,
        );
      }
    } else if (o.of === 'music') {
      m.part(
        'chalk',
        (t) => {
          for (let i = 0; i < 5; i++)
            line(t, [p(w * 0.44, h * (0.2 - i * 0.1)), p(-w * 0.44, h * (0.2 - i * 0.1))], 0.006);
        },
        flat,
      );
      m.part(
        'sunflower',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const [x, y] = [w * 0.34 - i * w * 0.11, h * (0.15 - ((i * 3) % 5) * 0.08)];
            board(t, round(8, h * 0.05, x, y, 0.8), z - 0.002, 0.002);
            line(t, [p(x - h * 0.045, y), p(x - h * 0.045, y + h * 0.26)], 0.008);
          }
        },
        flat,
      );
    } else {
      m.part(
        'chalk',
        (t) => {
          line(t, [
            p(0.4 * s, -0.12 * s),
            p(0.28 * s, -0.3 * s),
            p(-0.28 * s, -0.3 * s),
            p(-0.4 * s, -0.12 * s),
            p(0.4 * s, -0.12 * s),
          ]);
          line(t, [p(0, -0.12 * s), p(0, 0.38 * s), p(-0.3 * s, -0.04 * s), p(0, -0.04 * s)]);
        },
        flat,
      );
      m.part(
        'one',
        (t) => {
          for (let i = 0; i < 6; i++)
            line(t, [
              p(0.7 * s - i * 0.24 * s, -0.36 * s),
              p(0.6 * s - i * 0.24 * s, -0.3 * s),
              p(0.48 * s - i * 0.24 * s, -0.36 * s),
            ]);
        },
        flat,
      );
    }
    m.at({ at: [w * 0.3, -1.2, -0.55] }, () => m.place([0, 0, 0], 'teach', 'stand', 10));
  },
});

export const globe = piece({
  id: 'in_globe',
  name: 'Globe',
  shelf: 'school',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.3, 0.12, 1.4, 0.02), floor: yes('Stands on the floor', true) },
  build(o, m) {
    const r = o.r;
    const y = o.floor ? r + 0.4 : r + 0.1;
    m.part(
      'wood',
      (t) => {
        lathe(t, [p(0, 0), p(r * 0.8, 0), p(r * 0.72, 0.04), p(0.035, 0.09), p(0.03, y - r - 0.02)], 14);
        for (let i = 0; i < 10; i++) {
          const [a, b] = [-1.7 + i * 0.32, -1.7 + (i + 1) * 0.32];
          pipe(
            t,
            [v(cos(a) * r * 1.12, y + sin(a) * r * 1.12, 0), v(cos(b) * r * 1.12, y + sin(b) * r * 1.12, 0)],
            0.016,
            5,
          );
        }
      },
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'globe',
        kind: 'once',
        secs: 3.4,
        sound: 'whirr',
        says: ['We’re about here. No, here.', 'Round and round. That’s the whole job.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0.3, 1, 0], at: [0, y, 0], rate: 0.7 }, () => {
          m.part('pool', (t) => ball(t, 0, y, 0, r, 1, 18, 11), { gloss: 0.8 });
          m.part('leaf', (t) => {
            for (const [a, b, k] of [
              [0.3, 0.35, 0.5],
              [1.9, -0.1, 0.42],
              [3.3, 0.4, 0.55],
              [4.6, -0.45, 0.4],
              [5.4, 0.7, 0.35],
              [2.4, 0.9, 0.3],
            ] as const) {
              const e = r * (1.04 - k * 0.75 + 0.14);
              ball(
                t,
                cos(a) * cos(b) * e * 0.72,
                y + sin(b) * e * 0.72,
                sin(a) * cos(b) * e * 0.72,
                r * k,
                1,
                9,
                5,
              );
            }
          });
        }),
    );
  },
});

export const seats = piece({
  id: 'in_seats',
  name: 'Rows of seats',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('Across', 5, 1, 14),
    rows: count('Rows', 2, 1, 6),
    skin: skin('two'),
    kind: pick('Kind', ['cinema', 'pews', 'bleachers', 'waiting', 'bus'], 'cinema'),
    rise: size('Each row higher by', 0, 0, 0.5, 0.05),
  },
  build(o, m) {
    // (They look at the back wall.)
    const step = o.kind === 'bleachers' ? 0.6 : 0.85;
    const each = 0.58;
    const w = o.n * each;
    for (let j = 0; j < o.rows; j++) {
      const z = (j - (o.rows - 1) / 2) * -step;
      const y = j * o.rise;
      if (y > 0.02) {
        m.part('wood', (t) => soft(t, -w / 2 - 0.1, w / 2 + 0.1, 0, y, z - step / 2, z + step / 2, 0.01), {
          gloss: 0.3,
        });
        m.step(-w / 2 - 0.1, w / 2 + 0.1, z - step / 2, z + step / 2, y);
      }
      m.solid(-w / 2, w / 2, z - 0.24, z + 0.2, y + 0.5, y);
      m.at({ at: [0, y, z], deg: 180 }, () => {
        if (o.kind === 'pews' || o.kind === 'bleachers') {
          m.part(
            o.skin,
            (t) => {
              soft(t, -w / 2, w / 2, 0.38, 0.44, -0.2, 0.18, 0.018);
              if (o.kind === 'pews') soft(t, -w / 2, w / 2, 0.44, 0.92, 0.17, 0.22, 0.018);
              for (const s of [-1, 1])
                soft(
                  t,
                  s * (w / 2 - 0.03) - 0.03,
                  s * (w / 2 - 0.03) + 0.03,
                  0,
                  o.kind === 'pews' ? 0.98 : 0.4,
                  -0.18,
                  0.2,
                  0.015,
                );
            },
            { gloss: 0.4 },
          );
        } else
          for (let i = 0; i < o.n; i++) {
            const x = (i - (o.n - 1) / 2) * each;
            m.part(
              o.skin,
              (t) => {
                soft(t, x - 0.24, x + 0.24, 0.3, 0.45, -0.24, 0.2, 0.05);
                soft(t, x - 0.24, x + 0.24, 0.42, 0.98, 0.14, 0.26, 0.05);
              },
              { gloss: o.kind === 'bus' ? 0.5 : 0.1 },
            );
            m.part(o.kind === 'cinema' ? 'ink' : 'steel', (t) => {
              for (const s of [-1, 1])
                soft(t, x + s * 0.27 - 0.03, x + s * 0.27 + 0.03, 0, 0.6, -0.16, 0.18, 0.015);
            });
          }
        for (let i = 0; i < o.n; i++)
          m.at({ at: [(i - (o.n - 1) / 2) * each, 0.45, -0.02] }, () => m.place([0, 0, 0], 'watch', 'sit'));
      });
    }
  },
});

export const hospitalBed = piece({
  id: 'in_hospital_bed',
  name: 'Hospital bed',
  shelf: 'civic',
  zero: 'back',
  params: { skin: skin('one'), who: pick('Who is in it', ['nobody', 'teddy', 'robot'], 'teddy') },
  build(o, m) {
    const [w, l] = [0.95, 1.85];
    m.part(
      'snow',
      (t) => {
        for (const z of [-0.05, -l + 0.02]) {
          pipe(
            t,
            [
              v(-w / 2, 0.1, z),
              v(-w / 2, z > -1 ? 1.0 : 0.72, z),
              v(w / 2, z > -1 ? 1.0 : 0.72, z),
              v(w / 2, 0.1, z),
            ],
            0.024,
            6,
          );
          for (let i = 1; i < 4; i++)
            pipe(
              t,
              [v(-w / 2 + (w * i) / 4, 0.4, z), v(-w / 2 + (w * i) / 4, z > -1 ? 1.0 : 0.72, z)],
              0.012,
              5,
            );
        }
        soft(t, -w / 2, w / 2, 0.34, 0.4, -l, -0.03, 0.015);
      },
      { gloss: 0.9 },
    );
    m.part('rubber', (t) => {
      for (const x of [-w / 2, w / 2])
        for (const z of [-0.05, -l + 0.02]) ball(t, x, 0.06, z, 0.055, 1, 8, 4);
    });
    m.part('snow', (t) => {
      soft(t, -w / 2 + 0.03, w / 2 - 0.03, 0.4, 0.55, -l + 0.05, -0.08, 0.05);
      soft(t, -0.3, 0.3, 0.54, 0.7, -0.5, -0.14, 0.07);
    });
    m.part(o.skin, (t) => soft(t, -w / 2 - 0.01, w / 2 + 0.01, 0.42, 0.62, -l + 0.04, -0.7, 0.06));
    m.part('snow', (t) => soft(t, -w / 2 - 0.012, w / 2 + 0.012, 0.57, 0.64, -0.82, -0.66, 0.03));
    if (o.who !== 'nobody')
      m.toy(
        {
          name: 'patient',
          kind: 'once',
          secs: 2,
          sound: 'squeak',
          says: [
            'He says he feels much better. He’d like a grape.',
            'A hundred and one hugs a day. Doctor’s orders.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, -0.4], by: 0.12, every: 0.5 }, () => {
            m.at({ at: [0, 0.62, -0.42], lean: 38, scale: 1.05 }, () =>
              o.who === 'teddy' ? teddy(m) : good(m, 'robots', 2),
            );
          }),
      );
    else m.at({ at: [0, 0.55, -l * 0.5] }, () => m.place([0, 0, 0], 'sleep', 'lie'));
    m.part(
      'snow',
      (t) => {
        soft(t, -0.12, 0.12, 0.42, 0.68, -l - 0.04, -l - 0.02, 0.008);
      },
      flat,
    );
    m.part(
      'leaf',
      (t) =>
        pipe(
          t,
          [
            v(-0.09, 0.52, -l - 0.044),
            v(-0.03, 0.52, -l - 0.044),
            v(-0.01, 0.62, -l - 0.044),
            v(0.02, 0.47, -l - 0.044),
            v(0.04, 0.52, -l - 0.044),
            v(0.09, 0.52, -l - 0.044),
          ],
          0.008,
          3,
        ),
      flat,
    );
    m.place([w / 2 + 0.45, 0, -0.9], 'work', 'stand', 90);
  },
});

export const cell = piece({
  id: 'in_cell',
  name: 'A very comfortable cell',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.4, 1.8, 4, 0.1), d: size('Depth', 2, 1.6, 3, 0.1) },
  build(o, m) {
    const { w, d } = o;
    const h = 2;
    m.part(
      'ink',
      (t) => {
        pipe(t, [v(-w / 2, h, 0), v(-w / 2, h, -d), v(w / 2, h, -d), v(w / 2, h, 0)], 0.035, 6);
        for (let i = 0; i <= Math.round(d / 0.2); i++)
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v((s * w) / 2, 0, (-d * i) / Math.round(d / 0.2)),
                v((s * w) / 2, h, (-d * i) / Math.round(d / 0.2)),
              ],
              0.018,
              5,
            );
        const n = Math.round(w / 0.2);
        for (let i = 0; i <= n; i++) {
          const x = -w / 2 + (w * i) / n;
          if (x > -0.45 && x < 0.45) continue;
          pipe(t, [v(x, 0, -d), v(x, h, -d)], 0.018, 5);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'cell door',
        sound: 'clunk',
        on: true,
        says: [
          'It’s never locked. The lock went missing. Nobody was ever caught for it.',
          'He turned himself in for the sofa.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 1, 0], at: [0.44, 0, -d], by: -1.5 }, () =>
          m.part(
            'ink',
            (t) => {
              pipe(
                t,
                [
                  v(-0.44, 0.03, -d),
                  v(-0.44, h - 0.05, -d),
                  v(0.44, h - 0.05, -d),
                  v(0.44, 0.03, -d),
                  v(-0.44, 0.03, -d),
                ],
                0.022,
                5,
              );
              for (let i = 1; i < 5; i++)
                pipe(t, [v(-0.44 + i * 0.176, 0.03, -d), v(-0.44 + i * 0.176, h - 0.05, -d)], 0.016, 5);
            },
            shiny,
          ),
        ),
    );
    // Chintz, a lamp, a pot of tea.
    m.part('two', (t) => {
      soft(t, -w / 2 + 0.12, w / 2 - 0.12, 0.12, 0.42, -0.85, -0.08, 0.06);
      soft(t, -w / 2 + 0.12, w / 2 - 0.12, 0.35, 0.88, -0.26, -0.06, 0.08);
      for (const s of [-1, 1])
        soft(t, s * (w / 2 - 0.2) - 0.1, s * (w / 2 - 0.2) + 0.1, 0.2, 0.6, -0.86, -0.06, 0.08);
    });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 14; i++)
          ball(t, (speck(i, 3) - 0.5) * (w - 0.7), 0.5 + speck(i, 6) * 0.3, -0.262, 0.035, 1, 6, 3);
      },
      { casts: false },
    );
    m.part('three', (t) => {
      cushion(t, -0.35, 0.42, -0.42, 0.4, 0.16, 0.4);
    });
    m.at({ at: [w / 2 - 0.3, 0, -d + 0.45] }, () => {
      m.part('wood', (t) => {
        drum(t, 0, 0, 0.42, 0.47, 0.2, 12, 0.015);
        legs(t, 0.26, 0.26, 0.43, 0, 0.018, 0.04);
      });
      m.at({ at: [0, 0.47, 0] }, () => lampOn(m, 'one'));
    });
    m.part(
      'one',
      (t) =>
        facing(
          t,
          round(20, 0.62).map(([x, z]) => v(x - 0.1, 0.02, z - d * 0.72)),
          [0, 1, 0],
        ),
      flat,
    );
    m.part(
      'trim',
      (t) =>
        facing(
          t,
          round(18, 0.42).map(([x, z]) => v(x - 0.1, 0.023, z - d * 0.72)),
          [0, 1, 0],
        ),
      flat,
    );
    for (const s of [-1, 1]) m.solid(s * (w / 2) - 0.04, s * (w / 2) + 0.04, -d, 0, h);
    m.solid(-w / 2, -0.45, -d - 0.04, -d + 0.04, h);
    m.solid(0.45, w / 2, -d - 0.04, -d + 0.04, h);
    m.solid(-w / 2 + 0.12, w / 2 - 0.12, -0.86, 0, 0.9);
    m.at({ at: [0.2, 0.42, -0.5] }, () => m.place([0, 0, 0], 'rest', 'sit'));
  },
});

export const bench = piece({
  id: 'in_bench',
  name: 'Bench',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Width', 1.5, 0.8, 4, 0.1), skin: skin('wood'), back: yes('Back', false) },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        for (const z of [-0.13, 0, 0.13]) soft(t, -w / 2, w / 2, 0.4, 0.45, z - 0.058, z + 0.058, 0.012);
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.15) - 0.03, s * (w / 2 - 0.15) + 0.03, 0, 0.41, -0.17, 0.17, 0.012);
        if (o.back) {
          for (const y of [0.62, 0.8]) soft(t, -w / 2, w / 2, y, y + 0.12, 0.2, 0.24, 0.012);
          for (const s of [-1, 1])
            soft(t, s * (w / 2 - 0.15) - 0.03, s * (w / 2 - 0.15) + 0.03, 0.4, 0.92, 0.18, 0.22, 0.012);
        }
      },
      { gloss: 0.35 },
    );
    const n = Math.floor(w / 0.6);
    for (let i = 0; i < n; i++)
      m.at({ at: [((i + 0.5) / n - 0.5) * w, 0.45, 0] }, () => m.place([0, 0, 0], 'rest', 'sit'));
  },
});

export const tree = piece({
  id: 'in_tree',
  name: 'A tree, indoors',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 2.4, 0.8, 5, 0.1),
    kind: pick('Kind', ['round', 'pine', 'palm', 'blossom', 'christmas'], 'round'),
    tub: yes('In a tub', true),
    skin: skin('two', 'Tub'),
  },
  build(o, m) {
    const h = o.h;
    const y = o.tub ? 0.42 : 0;
    if (o.tub) {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.27, 0), p(0.34, 0.4), p(0.38, 0.4), p(0.38, 0.47), p(0.32, 0.47), p(0.31, 0.42)],
            16,
          ),
        { gloss: 0.6 },
      );
      m.part(
        'choc',
        (t) =>
          facing(
            t,
            round(14, 0.32).map(([a, b]) => v(a, 0.42, b)),
            [0, 1, 0],
          ),
        flat,
      );
    }
    if (o.kind === 'pine' || o.kind === 'christmas') {
      m.part('walnut', (t) => pipe(t, [v(0, y, 0), v(0, y + h * 0.3, 0)], 0.06, 7));
      const n = 4;
      m.part('pine', (t) => {
        for (let i = 0; i < n; i++) {
          const [r, a, b] = [
            h * (0.27 - i * 0.055),
            y + h * 0.14 + i * h * 0.18,
            y + h * 0.44 + i * h * 0.175,
          ];
          lathe(t, [p(0, a + 0.03), p(r, a), p(0, b)], 12);
        }
      });
      if (o.kind === 'christmas')
        m.toy(
          { name: 'tree', on: true, sound: 'click', dusk: false, says: ['One year it stayed up till June.'] },
          () => {
            ['neonpink', 'neonyellow', 'neonblue', 'neongreen'].forEach((c, q) =>
              m.part(
                c,
                (t) => {
                  for (let i = q; i < 24; i += 4) {
                    const k = i / 24;
                    const a = i * 2.4;
                    const r = h * (0.25 - k * 0.2);
                    ball(t, cos(a) * r, y + h * (0.17 + k * 0.72), sin(a) * r, 0.035, 1, 6, 4);
                  }
                },
                lit,
              ),
            );
            m.part('gold', (t) => board(t, star(5, h * 0.09, h * 0.04, 0, y + h * 0.98), -0.03, 0.06, 0.01), {
              glow: 0.6,
              gloss: 1,
            });
            m.lamp([0, y + h * 0.5, -0.5], 'bulb', 0.8, 3.4);
          },
        );
    } else if (o.kind === 'palm') {
      m.part('oak', (t) =>
        pipe(
          t,
          bend([0, y, 0], [0.05, y + h * 0.5, 0], [0.22, y + h * 0.85, 0], 6),
          [0.09, 0.08, 0.07, 0.065, 0.06, 0.05, 0.05],
          8,
        ),
      );
      m.part('leaf', (t) => {
        for (let i = 0; i < 9; i++) {
          const a = i * 0.698;
          const [c, s] = [cos(a), sin(a)];
          const L = h * 0.34;
          const at = (k: number, up: number, side: number) =>
            v(0.22 + c * k * L - s * side, y + h * 0.85 + up, s * k * L + c * side);
          for (const q of [-1, 1]) {
            facing(t, [at(0, 0, 0), at(0.5, L * 0.3, 0), at(0.55, L * 0.2, q * 0.12)], [0, 1, 0]);
            facing(t, [at(0.5, L * 0.3, 0), at(1, -L * 0.12, 0), at(0.55, L * 0.2, q * 0.12)], [0, 1, 0]);
            facing(t, [at(0, -0.01, 0), at(0.5, L * 0.29, 0), at(0.55, L * 0.19, q * 0.12)], [0, -1, 0]);
            facing(t, [at(0.5, L * 0.29, 0), at(1, -L * 0.13, 0), at(0.55, L * 0.19, q * 0.12)], [0, -1, 0]);
          }
        }
      });
      m.part('choc', (t) => {
        for (let i = 0; i < 3; i++)
          ball(t, 0.22 + cos(i * 2.1) * 0.09, y + h * 0.82, sin(i * 2.1) * 0.09, 0.06, 1, 7, 4);
      });
    } else {
      m.part('walnut', (t) => {
        pipe(t, [v(0, y, 0), v(0.02, y + h * 0.35, 0), v(0, y + h * 0.6, 0)], [0.09, 0.07, 0.05], 8);
        pipe(t, [v(0.01, y + h * 0.36, 0), v(0.2 * h * 0.5, y + h * 0.58, 0.06)], [0.045, 0.03], 6);
      });
      const c = o.kind === 'blossom' ? 'icing' : 'leaf';
      m.part(
        c,
        (t) => {
          const r = h * 0.21;
          ball(t, 0, y + h * 0.74, 0, r * 1.15, 0.9, 11, 7);
          for (let i = 0; i < 4; i++)
            ball(
              t,
              cos(i * 1.57 + 0.4) * r * 0.85,
              y + h * (0.62 + (i % 2) * 0.07),
              sin(i * 1.57 + 0.4) * r * 0.85,
              r * 0.78,
              0.9,
              9,
              5,
            );
        },
        { crease: 70 },
      );
      m.part(
        o.kind === 'blossom' ? 'snow' : 'tomato2',
        (t) => {
          for (let i = 0; i < 9; i++) {
            const a = i * 2.4;
            const r = h * 0.33;
            ball(t, cos(a) * r, y + h * (0.6 + (i % 4) * 0.07), sin(a) * r, 0.045, 1, 6, 4);
          }
        },
        shiny,
      );
    }
  },
});

export const pond = piece({
  id: 'in_pond',
  name: 'Water with somebody in it',
  shelf: 'fun',
  zero: 'middle',
  params: {
    w: size('Width', 2, 0.8, 9, 0.1),
    d: size('Depth', 1.4, 0.6, 7, 0.1),
    who: pick('Who', ['duck', 'fish', 'seal', 'boat', 'nobody'], 'duck'),
    edge: skin('stone', 'Edge'),
    square: yes('Square', false),
    n: count('How many', 3, 1, 8),
  },
  build(o, m) {
    const { w, d } = o;
    const n = o.square ? 4 : 22;
    const ring = (k: number, y: number) =>
      o.square
        ? ([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)] as P2[]).map(([a, b]) =>
            v(a * (w / 2 - k), y, b * (d / 2 - k)),
          )
        : round(n, 1).map(([a, b]) => v(a * (w / 2 - k), y, b * (d / 2 - k)));
    m.part(
      o.edge,
      (t) => {
        const [a, b, c, e] = [ring(0, 0), ring(0.02, 0.24), ring(0.16, 0.24), ring(0.18, 0.1)];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const mid = v(a[i]![0] + a[j]![0], 0, a[i]![2] + a[j]![2]);
          facing(t, [a[i]!, a[j]!, b[j]!, b[i]!], mid);
          facing(t, [b[i]!, b[j]!, c[j]!, c[i]!], [0, 1, 0]);
          facing(t, [c[i]!, c[j]!, e[j]!, e[i]!], v(-mid[0], 0, -mid[2]));
        }
      },
      { crease: 25 },
    );
    m.part('lagoon', (t) => facing(t, ring(0.17, 0.16), [0, 1, 0]), { ...flat, gloss: 1 });
    for (let i = 0; i < 3; i++)
      m.move(
        {
          k: 'flicker',
          at: [(speck(i, 1) - 0.5) * w * 0.5, 0.165, (speck(i, 2) - 0.5) * d * 0.5],
          by: 0,
          rate: 0.22 + i * 0.05,
          rise: 0.002,
        },
        () =>
          m.part(
            'lagoon+',
            (t) => {
              const [x, z] = [(speck(i, 1) - 0.5) * w * 0.5, (speck(i, 2) - 0.5) * d * 0.5];
              const q = round(14, 0.22);
              for (let k = 0; k < 14; k++) {
                const [a, b] = [q[k]!, q[(k + 1) % 14]!];
                facing(
                  t,
                  [
                    v(x + a[0], 0.165, z + a[1]),
                    v(x + b[0], 0.165, z + b[1]),
                    v(x + b[0] * 0.86, 0.165, z + b[1] * 0.86),
                    v(x + a[0] * 0.86, 0.165, z + a[1] * 0.86),
                  ],
                  [0, 1, 0],
                );
              }
            },
            flat,
          ),
      );
    if (o.who === 'nobody') return;
    m.toy(
      {
        name: o.who,
        kind: 'once',
        secs: 3,
        sound: o.who === 'seal' ? 'honk' : o.who === 'duck' ? 'quack' : 'splash',
        says:
          {
            duck: ['Quack.', 'They run this place.'],
            fish: ['Bloop.'],
            seal: ['Ork ork ork!', 'He can do this all day. He does.'],
            boat: ['Ahoy.', 'Captain’s gone for chips.'],
            nobody: [],
          }[o.who] ?? [],
      },
      () => {
        for (let i = 0; i < (o.who === 'seal' || o.who === 'boat' ? 1 : o.n); i++)
          m.move(
            { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.03 + i * 0.006 },
            () =>
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.8 + i * 0.3 }, () =>
                m.at({ deg: i * (360 / o.n) + 20 }, () =>
                  m.at(
                    {
                      at: [Math.min(w, d) * 0.27, 0.14, 0],
                      deg: 0,
                      scale: o.who === 'boat' ? 2.2 : o.who === 'seal' ? 1 : i ? 1.3 : 1.9,
                    },
                    () => {
                      if (o.who === 'duck') good(m, 'ducks', i);
                      else if (o.who === 'fish')
                        m.part(
                          i % 2 ? 'marigold' : 'snow',
                          (t) => {
                            ball(t, 0, 0.0, 0, 0.06, 0.5, 8, 4);
                            lathe(t, [p(0.03, 0.02), p(0, 0.09)], 4, 0, 0.01);
                          },
                          shiny,
                        );
                      else if (o.who === 'boat') {
                        m.part(
                          'tomato',
                          (t) => {
                            soft(t, -0.06, 0.06, 0, 0.07, -0.13, 0.13, 0.03);
                          },
                          shiny,
                        );
                        m.part('snow', (t) => {
                          facing(t, [v(0, 0.1, 0.1), v(0, 0.1, -0.1), v(0, 0.34, 0.0)], [1, 0, 0]);
                          facing(
                            t,
                            [v(-0.002, 0.1, 0.1), v(-0.002, 0.1, -0.1), v(-0.002, 0.34, 0.0)],
                            [-1, 0, 0],
                          );
                        });
                      } else {
                        m.part(
                          'steel',
                          (t) => {
                            pipe(
                              t,
                              bend([0, -0.05, 0.3], [0, 0.0, 0], [0, 0.42, -0.05], 6),
                              [0.05, 0.12, 0.16, 0.16, 0.13, 0.1, 0.09],
                              9,
                            );
                            ball(t, 0, 0.46, -0.07, 0.11, 0.95, 10, 6);
                            for (const s of [-1, 1])
                              soft(t, s * 0.18 - 0.08, s * 0.18 + 0.08, 0.05, 0.08, -0.12, 0.02, 0.012);
                          },
                          { gloss: 0.9 },
                        );
                        m.part(
                          'ink',
                          (t) => {
                            for (const s of [-1, 1]) ball(t, s * 0.045, 0.49, -0.165, 0.014, 1, 6, 4);
                            ball(t, 0, 0.45, -0.185, 0.02, 0.8, 6, 4);
                          },
                          shiny,
                        );
                        m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.8 }, () =>
                          m.at({ at: [0, 0.57, -0.1] }, () => good(m, 'balls', 1)),
                        );
                      }
                    },
                  ),
                ),
              ),
            false,
          );
      },
    );
  },
});

export const dinosaur = piece({
  id: 'in_dinosaur',
  name: 'Dinosaur bones',
  shelf: 'show',
  zero: 'middle',
  params: { s: size('How big', 1, 0.5, 2, 0.1), hat: yes('In a hat', true) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('wood', (t) => soft(t, -1.5, 1.5, 0, 0.14, -0.55, 0.55, 0.03), { gloss: 0.5 });
      m.toy(
        {
          name: 'dinosaur',
          kind: 'once',
          secs: 2.6,
          sound: 'roar',
          says: [
            'It’s only bones. It’s only bones. It moved.',
            'Sixty-six million years old and still not finished.',
            'Rattle.',
          ],
        },
        () => {
          const spine = [
            v(-1.45, 0.5, 0),
            v(-1.0, 0.75, 0),
            v(-0.5, 1.05, 0),
            v(0, 1.2, 0),
            v(0.45, 1.3, 0),
            v(0.8, 1.65, 0),
            v(1.0, 1.95, 0),
          ];
          m.part(
            'cream2',
            (t) => {
              pipe(t, spine, [0.025, 0.045, 0.07, 0.08, 0.08, 0.065, 0.06], 7);
              for (let i = 0; i < 6; i++) {
                const x = -0.4 + i * 0.16;
                const y = 1.08 + i * 0.045;
                const r = 0.3 - Math.abs(i - 2.5) * 0.035;
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend([x, y, 0], [x + 0.04, y - 0.05, s * r * 1.5], [x + 0.06, y - r * 1.7, s * 0.05], 5),
                    0.024,
                    5,
                  );
              }
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [
                    v(-0.42, 1.05, s * 0.12),
                    v(-0.2, 0.65, s * 0.2),
                    v(-0.45, 0.4, s * 0.2),
                    v(-0.35, 0.16, s * 0.2),
                  ],
                  [0.065, 0.055, 0.045, 0.04],
                  6,
                );
                soft(t, -0.42, -0.1, 0.14, 0.2, s * 0.2 - 0.07, s * 0.2 + 0.07, 0.02);
                pipe(
                  t,
                  [v(0.42, 1.2, s * 0.12), v(0.56, 1.02, s * 0.18), v(0.68, 1.08, s * 0.16)],
                  [0.035, 0.028, 0.02],
                  5,
                );
              }
              for (let i = 0; i < 8; i++)
                ball(
                  t,
                  -1.1 + i * 0.22,
                  0.75 + (i < 5 ? i * 0.12 : 0.48 + (i - 4) * 0.03),
                  0,
                  0.05,
                  1.5,
                  6,
                  3,
                );
            },
            { gloss: 0.3 },
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [1.0, 1.95, 0], by: 0.12, every: 0.7 }, () => {
            m.part(
              'cream2',
              (t) => {
                soft(t, 0.86, 1.52, 1.95, 2.2, -0.16, 0.16, 0.06);
                soft(t, 0.9, 1.45, 1.8, 1.88, -0.13, 0.13, 0.03);
              },
              { gloss: 0.3 },
            );
            m.part('ink', (t) => {
              for (const s of [-1, 1]) ball(t, 1.12, 2.1, s * 0.145, 0.045, 1, 8, 5);
            });
            m.part('snow', (t) => {
              for (let i = 0; i < 5; i++)
                for (const s of [-1, 1]) {
                  lathe(
                    t,
                    [p(0.02, 1.96), p(0, 1.885)].reverse().map(([a, b]) => p(a, b)),
                    4,
                    1.05 + i * 0.1,
                    s * 0.12,
                  );
                }
            });
            if (o.hat)
              m.part('two', (t) => {
                lathe(t, [p(0.16, 2.19), p(0, 2.55)], 12, 1.05, 0);
                ball(t, 1.05, 2.56, 0, 0.04, 1, 7, 4);
              });
          });
        },
      );
    });
  },
});

export const telescope = piece({
  id: 'in_telescope',
  name: 'Telescope',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 3, 0.1), skin: skin('brass') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('wood', (t) => {
        for (let k = 0; k < 3; k++) {
          const a = k * 2.094 + 0.5;
          pipe(t, [v(0, 0.95, 0), v(cos(a) * 0.4, 0, sin(a) * 0.4)], [0.03, 0.022], 6);
        }
        drum(t, 0, 0, 0.92, 1.02, 0.07, 10, 0.015);
      });
      m.toy(
        {
          name: 'telescope',
          kind: 'once',
          secs: 3,
          sound: 'whirr',
          says: ['You can see somebody looking back.', 'The moon! …It’s a street lamp.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 1, 0], by: 0.4, every: 3 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, 0.92, -0.42), v(0, 1.1, 0.1)], [0.05, 0.075], 11);
                pipe(t, [v(0, 1.08, 0.05), v(0, 1.36, 0.72)], [0.09, 0.115], 12);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                pipe(t, [v(0, 0.9, -0.46), v(0, 0.92, -0.4)], [0.062, 0.05], 9);
              },
              shiny,
            );
          }),
      );
      m.at({ at: [0, 0, -0.75] }, () => m.place([0, 0, 0], 'watch', 'work', 180));
    });
  },
});

export const turbine = piece({
  id: 'in_turbine',
  name: 'Turbine',
  shelf: 'work',
  zero: 'middle',
  params: { l: size('Length', 3, 1.4, 7, 0.2), r: size('Size', 0.7, 0.4, 1.4, 0.05), skin: skin('one') },
  build(o, m) {
    const { l, r } = o;
    const y = r + 0.25;
    const half = (r2: number, x0: number, x1: number, c: string) =>
      m.part(
        c,
        (t) => {
          const q = round(18, r2);
          for (let i = 0; i < 18; i++) {
            const [a, b] = [q[i]!, q[(i + 1) % 18]!];
            facing(
              t,
              [v(x0, y + a[1], a[0]), v(x1, y + a[1], a[0]), v(x1, y + b[1], b[0]), v(x0, y + b[1], b[0])],
              [0, a[1] + b[1], a[0] + b[0]],
            );
          }
          for (const [x, s] of [
            [x0, -1],
            [x1, 1],
          ] as const)
            facing(
              t,
              q.map(([a, b]) => v(x, y + b, a)),
              [s, 0, 0],
            );
        },
        { gloss: 0.9, crease: 40 },
      );
    half(r, -l / 2, l * 0.12, o.skin);
    half(r * 0.72, l * 0.12, l * 0.34, `${o.skin}+`);
    half(r * 1.06, -l / 2 - 0.02, -l / 2 + 0.1, 'brass');
    half(r * 1.06, l * 0.05, l * 0.14, 'brass');
    m.part('concrete', (t) => {
      for (const x of [-l * 0.36, l * 0.02, l * 0.4])
        soft(t, x - 0.16, x + 0.16, 0, 0.45, -r * 0.8, r * 0.8, 0.03);
    });
    m.toy(
      { name: 'turbine', on: true, sound: 'hum', says: ['Hummmmmmm.', 'Every kettle in town, right here.'] },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: 0.9 }, () => {
          m.part(
            'chrome',
            (t) => {
              pipe(t, [v(l * 0.3, y, 0), v(l / 2, y, 0)], 0.1, 10);
              for (let i = 0; i < 7; i++) {
                const a = i * 0.8976;
                const [c, s] = [cos(a), sin(a)];
                facing(
                  t,
                  [
                    v(l * 0.44, y + c * 0.08, s * 0.08),
                    v(l * 0.48, y + c * r * 0.86 - s * 0.1, s * r * 0.86 + c * 0.1),
                    v(l * 0.44, y + c * r * 0.86 + s * 0.1, s * r * 0.86 - c * 0.1),
                  ],
                  [1, 0, 0],
                );
                facing(
                  t,
                  [
                    v(l * 0.439, y + c * 0.08, s * 0.08),
                    v(l * 0.479, y + c * r * 0.86 - s * 0.1, s * r * 0.86 + c * 0.1),
                    v(l * 0.439, y + c * r * 0.86 + s * 0.1, s * r * 0.86 - c * 0.1),
                  ],
                  [-1, 0, 0],
                );
              }
            },
            shiny,
          );
          m.part('tomato', (t) => ball(t, l / 2, y, 0, 0.12, 1, 10, 6), shiny);
        });
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 4; i++) ball(t, -l * 0.4 + i * 0.16, y + r + 0.02, -0.1, 0.035, 1, 7, 4);
          },
          lit,
        );
      },
    );
    m.place([-l * 0.2, 0, -r - 0.65], 'work', 'work', 180);
  },
});

export const carriage = piece({
  id: 'in_carriage',
  name: 'Train carriage',
  shelf: 'civic',
  zero: 'back',
  params: {
    l: size('Length', 5, 2.4, 12, 0.2),
    skin: skin('one'),
    kind: pick('Kind', ['train', 'tram', 'bus', 'boat', 'plane'], 'train'),
  },
  build(o, m) {
    // (It stands along the wall, its side to the street, its nose to the left as you look at it.)
    const l = o.l;
    const d = 1.3;
    const boat = o.kind === 'boat';
    const plane = o.kind === 'plane';
    m.part(
      o.skin,
      (t) => {
        soft(t, -l / 2, l / 2, 0.35, boat ? 0.95 : 1.05, -d, 0, plane ? 0.3 : 0.12);
        if (!boat) soft(t, -l / 2, l / 2 - (plane ? 0.5 : 0), 0.95, 2.05, -d, 0, plane ? 0.45 : 0.16);
        else soft(t, -l * 0.2, l * 0.18, 0.9, 1.7, -d + 0.2, -0.2, 0.08);
      },
      { gloss: 1 },
    );
    m.part('snow', (t) => soft(t, -l / 2 - 0.012, l / 2 + 0.012, 0.86, 1.0, -d - 0.012, 0, 0.03), {
      gloss: 1,
    });
    m.part(
      'ink',
      (t) => {
        const [a, b] = boat ? [-l * 0.2 + 0.1, l * 0.18 - 0.1] : [-l / 2 + 0.25, l / 2 - 0.3];
        const n = Math.max(1, Math.floor((b - a) / 0.75));
        for (let i = 0; i < n; i++) {
          const x = a + ((i + 0.5) * (b - a)) / n;
          const z = boat ? -d + 0.194 : -d - 0.004;
          if (plane || boat)
            facing(
              t,
              round(12, 0.17, x, boat ? 1.35 : 1.45).map(([q, y]) => v(q, y, z)),
              [0, 0, -1],
            );
          else
            facing(
              t,
              [v(x - 0.28, 1.2, z), v(x + 0.28, 1.2, z), v(x + 0.28, 1.75, z), v(x - 0.28, 1.75, z)],
              [0, 0, -1],
            );
        }
      },
      { ...flat, gloss: 1 },
    );
    if (boat)
      m.part(
        'three',
        (t) => {
          lathe(t, [p(0.2, 1.65), p(0.17, 2.3), p(0.14, 2.3)], 12, 0, -d / 2);
        },
        shiny,
      );
    else if (plane)
      m.part(
        'snow',
        (t) => {
          soft(t, -0.8, 0.6, 0.72, 0.82, -d - 0.9, -d + 0.1, 0.04);
        },
        { gloss: 1 },
      );
    if (!boat)
      m.part('rubber', (t) => {
        for (const x of [-l * 0.34, -l * 0.18, l * 0.18, l * 0.34])
          board(t, round(12, 0.2, x, 0.2), -d + 0.02, 0.2, 0.03);
      });
    if (o.kind === 'train' || o.kind === 'tram')
      m.part('steel', (t) => box(t, -l / 2 - 1, l / 2 + 1, 0, 0.04, -d + 0.08, -d + 0.14), shiny);
    m.toy(
      {
        name: o.kind,
        kind: 'once',
        secs: 2.4,
        sound: boat ? 'horn' : plane ? 'chime' : 'toot',
        says:
          {
            train: ['Mind the gap.', 'The 8.15. It is always the 8.15.'],
            tram: ['Ding ding!'],
            bus: ['Hold tight please.'],
            boat: ['BWAAAAP.', 'All aboard who’s coming aboard.'],
            plane: ['Chicken or pasta?', 'Bing bong.'],
          }[o.kind] ?? [],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (const y of [0.62]) {
              ball(t, l / 2 - 0.02, y, -d + 0.3, 0.1, 1, 9, 5);
              ball(t, l / 2 - 0.02, y, -0.3, 0.1, 1, 9, 5);
            }
          },
          { ...lit, gloss: 1 },
        );
        m.lamp([l / 2 + 0.4, 0.7, -d / 2], 'bulb', 0.8, 2.6);
      },
    );
    m.place([0, 0, -d - 0.6], 'watch', 'stand', 180);
  },
});

export const bookstack = piece({
  id: 'in_book_pile',
  name: 'Pile of books',
  shelf: 'fun',
  zero: 'middle',
  params: { n: count('How many', 7, 2, 24), s: size('How big', 1, 0.6, 4, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const cs = ['one', 'two', 'three', 'plum', 'teal', 'tomato', 'moss'];
      for (let i = 0; i < o.n; i++)
        m.at(
          {
            at: [(speck(i, 2) - 0.5) * 0.05, i * 0.055, (speck(i, 5) - 0.5) * 0.04],
            deg: (speck(i, 8) - 0.5) * 50,
          },
          () => {
            const w = 0.13 + speck(i, 4) * 0.05;
            m.part(cs[i % 7]!, (t) => {
              soft(t, -w, w, 0, 0.055, -0.1, 0.1, 0.006);
            });
            m.part('cream2', (t) => box(t, -w + 0.012, w + 0.002, 0.01, 0.045, -0.094, 0.102), flat);
          },
        );
    });
  },
});

export const flags = piece({
  id: 'in_flag',
  name: 'Flags',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 0.8, 10, 0.1), kind: pick('Kind', ['bunting', 'banners'], 'bunting') },
  build(o, m) {
    const cs = ['one', 'two', 'three', 'trim'];
    if (o.kind === 'banners') {
      const n = Math.max(1, Math.round(o.w / 1));
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * o.w;
        m.part(cs[i % 3]!, (t) =>
          board(
            t,
            [p(x - 0.24, 0), p(x + 0.24, 0), p(x + 0.24, -1), p(x, -0.8), p(x - 0.24, -1)],
            -0.05,
            0.025,
            0.006,
          ),
        );
        m.part('trim', (t) => board(t, star(5, 0.13, 0.055, x, -0.4), -0.054, 0.004), flat);
        m.part('brass', (t) => pipe(t, [v(x - 0.3, 0.02, -0.04), v(x + 0.3, 0.02, -0.04)], 0.016, 5), shiny);
      }
      return;
    }
    const n = Math.max(4, Math.round(o.w / 0.26));
    for (let q = 0; q < 4; q++)
      m.part(
        cs[q]!,
        (t) => {
          for (let i = q; i < n; i += 4) {
            const k = (i + 0.5) / n;
            const [x, y] = [(k - 0.5) * o.w, -0.5 * k * (1 - k) * Math.min(1.4, o.w * 0.3)];
            board(t, [p(x - 0.11, y), p(x + 0.11, y), p(x, y - 0.24)], -0.05, 0.008);
          }
        },
        { ...flat, casts: false },
      );
    m.part(
      'trim',
      (t) => {
        for (let i = 0; i < n; i++) {
          const at = (k: number) => v((k - 0.5) * o.w, -0.5 * k * (1 - k) * Math.min(1.4, o.w * 0.3), -0.045);
          pipe(t, [at(i / n), at((i + 1) / n)], 0.008, 3);
        }
      },
      flat,
    );
  },
});

export const cupTrophy = piece({
  id: 'in_trophy',
  name: 'Trophies',
  shelf: 'storage',
  zero: 'wall',
  params: { w: size('Width', 1.4, 0.6, 3, 0.1), n: count('Shelves', 2, 1, 3) },
  build(o, m) {
    for (let j = 0; j < o.n; j++) {
      const y = j * 0.42;
      m.part('wood', (t) => soft(t, -o.w / 2, o.w / 2, y - 0.04, y, -0.24, 0, 0.012));
      const n = Math.floor(o.w / 0.26);
      for (let i = 0; i < n; i++)
        m.at({ at: [((i + 0.5) / n - 0.5) * o.w, y, -0.12], scale: 0.9 + speck(i, j) * 0.4 }, () => {
          m.part(
            i % 3 === 1 ? 'chrome' : 'gold',
            (t) => {
              lathe(
                t,
                [
                  p(0, 0),
                  p(0.05, 0),
                  p(0.05, 0.03),
                  p(0.015, 0.05),
                  p(0.015, 0.09),
                  p(0.07, 0.15),
                  p(0.075, 0.22),
                  p(0.062, 0.22),
                  p(0, 0.14),
                ],
                11,
              );
              for (const s of [-1, 1])
                pipe(t, bend([s * 0.07, 0.2, 0], [s * 0.14, 0.2, 0], [s * 0.05, 0.12, 0], 4), 0.009, 4);
            },
            shiny,
          );
        });
    }
  },
});

export const easel = piece({
  id: 'in_easel',
  name: 'Easel',
  shelf: 'fun',
  zero: 'middle',
  params: { c: skin('two', 'Paint'), c2: skin('three', 'More paint') },
  build(o, m) {
    m.part('wood', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * 0.05, 1.5, 0.05), v(s * 0.32, 0, -0.12)], 0.018, 5);
      pipe(t, [v(0, 1.45, 0.05), v(0, 0, 0.36)], 0.018, 5);
      soft(t, -0.34, 0.34, 0.54, 0.58, -0.14, -0.04, 0.008);
    });
    m.at({ at: [0, 0.58, -0.09], lean: 6 }, () => {
      m.part('snow', (t) => soft(t, -0.32, 0.32, 0, 0.62, -0.025, 0, 0.006));
      m.part(o.c, (t) => board(t, round(11, 0.15, 0.05, 0.36), -0.029, 0.004), flat);
      m.part(
        o.c2,
        (t) => {
          board(t, round(9, 0.09, -0.14, 0.2), -0.033, 0.004);
          board(t, [p(-0.28, 0.06), p(0.28, 0.06), p(0.28, 0.11), p(-0.28, 0.09)], -0.031, 0.003);
        },
        flat,
      );
      m.part('one', (t) => board(t, star(5, 0.07, 0.03, 0.18, 0.16), -0.035, 0.004), flat);
    });
    m.place([0, 0, -0.75], 'play', 'work', 180);
  },
});

export const washing = piece({
  id: 'in_washer',
  name: 'Washing machine',
  shelf: 'kitchen',
  zero: 'back',
  params: {
    skin: skin('snow'),
    n: count('How many', 1, 1, 8),
    who: pick('Going round in it', ['socks', 'teddy', 'fish'], 'socks'),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++)
      m.at({ at: [(i - (o.n - 1) / 2) * 0.68, 0, 0] }, () => {
        m.part(o.skin, (t) => soft(t, -0.31, 0.31, 0, 0.88, -0.58, 0, 0.03), { gloss: 0.9 });
        m.part(
          `${o.skin}--`,
          (t) => {
            soft(t, -0.28, 0.28, 0.74, 0.84, -0.59, -0.56, 0.008);
          },
          shiny,
        );
        m.part(
          'chrome',
          (t) => {
            board(t, round(18, 0.23, 0, 0.4), -0.6, 0.03, 0.01);
          },
          shiny,
        );
        m.part('navy', (t) => board(t, round(18, 0.19, 0, 0.4), -0.606, 0.008), { gloss: 1, casts: false });
        m.toy(
          {
            name: 'washing machine',
            on: i % 2 === 0,
            sound: 'glug',
            says: ['One sock went in. One sock.', 'Slosh.'],
          },
          () => {
            m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.4, 0], rate: 0.55 }, () => {
              if (o.who === 'socks')
                for (const [k, c] of ['two', 'three', 'one', 'plum'].entries())
                  m.part(
                    c,
                    (t) =>
                      board(
                        t,
                        round(8, 0.06, cos(k * 1.57 + i) * 0.1, 0.4 + sin(k * 1.57 + i) * 0.1, 0.7),
                        -0.612,
                        0.004,
                      ),
                    flat,
                  );
              else if (o.who === 'fish')
                m.part(
                  'marigold',
                  (t) => {
                    board(t, round(9, 0.07, 0.06, 0.42, 0.6), -0.612, 0.004);
                    board(t, [p(0.0, 0.42), p(-0.07, 0.47), p(-0.07, 0.37)], -0.612, 0.004);
                  },
                  flat,
                );
              else
                m.part(
                  'oak',
                  (t) => {
                    board(t, round(10, 0.08, 0.02, 0.42), -0.612, 0.004);
                    for (const s of [-1, 1]) board(t, round(7, 0.03, 0.02 + s * 0.065, 0.49), -0.612, 0.004);
                  },
                  flat,
                );
            });
            m.part('neongreen', (t) => ball(t, 0.2, 0.79, -0.59, 0.018, 1, 6, 3), lit);
          },
        );
      });
    m.place([0, 0, -1], 'work', 'stand', 180);
  },
});

export const vase = piece({
  id: 'in_flowers',
  name: 'Vase of flowers',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.6, 5, 0.1), c: skin('two', 'Flowers') },
  build: (o, m) => flowersOn(m, o.c, o.s),
});
