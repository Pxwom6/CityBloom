import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  lathe,
  loft,
  ngon,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  rect,
  softRect,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { hand, turnsFor } from '../drawing';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What the city's own buildings needed that the kit had not: a flag that flies from them all, an open bell turret,
 * badges (a cross, a star, a flame), a police lamp, a helipad; a doctor's bag and a book to build with; a school's
 * crayons, slide and running track; and for the parks a fountain, ducks and their pond, a bandstand, boats, a maze, a
 * hill, palms, flowers as tall as a house, an observation wheel, a scallop shell and an arch of rings.
 *
 * Each is a closed solid, so it may stand anywhere; what the skyline may leave out is a part of its own.
 */

const COLOUR = ['awning', 'sign', 'accent', 'trim', 'door', 'metal', 'wood'] as const;
const WALLS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood'] as const;
const ROOFS = ['roof', 'awning', 'accent', 'metal', 'sign', 'trim', 'wood'] as const;

const TURN = Math.PI * 2;

/** What is made close up, and what stands in for it on the skyline (there however small it is). */
const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Points round a line from `a` to `b`, anticlockwise seen from `b`. */
function about(at: V3, along: V3, r: number, n: number): V3[] {
  const u = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(along, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r);
  });
}

/** A bar from one point to another, `n` sides, closed at both ends. */
function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const k = 1 / cos(Math.PI / n);
  const [p, q] = [about(a, d, r * k, n), about(b, d, to * k, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}

/** A leaf or a petal: pointed at both ends, widest `at` of the way along, ridged on its upper side. */
function leaf(
  t: Tris,
  a: V3,
  b: V3,
  wide: number,
  thick: number,
  o: { at?: number; lift?: number; up?: V3 } = {},
) {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = unit(cross(d, o.up ?? (Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [0, 0, -1])));
  const up = unit(cross(side, d));
  const m = add(mix(a, b, o.at ?? 0.5), up, o.lift ?? 0);
  loft(t, [[a], [add(m, side, -wide), add(m, up, thick), add(m, side, wide), add(m, up, -thick * 0.4)], [b]]);
}

/** Triangles turned a little about the upright axis, by degrees. */
function askew(out: Tris, t: Tris, degrees: number): void {
  const a = (degrees * Math.PI) / 180;
  const [c, s] = [cos(a), sin(a)];
  for (let i = 0; i < t.length; i += 3)
    out.push(t[i]! * c + t[i + 2]! * s, t[i + 1]!, -t[i]! * s + t[i + 2]! * c);
}

/** A flat shape standing up (facing the road) or lying down, `from` to `to` in front of or above what it is on. */
function plate(t: Tris, line: readonly P2[], from: number, to: number, lying: boolean): void {
  if (lying)
    prismY(
      t,
      line.map(([x, y]) => [x, -y] as P2),
      from,
      to,
      { open: 'start' },
    );
  else prismZ(t, line, -to, -from, { open: 'end' });
}

const around = (n: number, r: number, from = 0): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i * TURN) / n;
    return [cos(a) * r, sin(a) * r] as P2;
  });

// ---------------------------------------------------------------- what flies and hangs from them all

/** The city's flag on its pole, a gold ball on top: gold with a white star, its end cut to a swallow's tail. */
export const flag = piece({
  id: 'civ_flag',
  name: 'City flag',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height of the pole', 6, 2, 16),
    w: size('Length of the flag', 2, 0.75, 6),
    skin: pick('Colour', COLOUR, 'sign'),
    star: pick('Star', ['none', ...COLOUR], 'trim'),
    pole: pick('Pole', ['trim', 'metal', 'wood', 'sign'], 'trim'),
  },
  build(o, m) {
    const r = 0.06 + o.h * 0.007;
    const pole = () => m.part('flag_pole', o.pole, (t) => box(t, -r, r, 0, o.h, -r, r, ['y-']));
    if (o.h >= 7) m.stay(pole);
    else pole();
    m.part('flag_ball', 'sign', (t) =>
      lathe(
        t,
        [
          [0, o.h - 0.02],
          [r * 2.4, o.h + r * 2.2],
          [0, o.h + r * 4.6],
        ],
        5,
      ),
    );
    const f = Math.min(o.w * 0.62, o.h * 0.5);
    const top = o.h - 0.25;
    const e = 0.03 + o.w * 0.008;
    // It flies to the right, seen from the road: its hoist, its swell, the root of the tail and the tail's two points.
    const cols: [number, number, number, number][] = [
      [0, 0, top - f, top],
      [0.45, 0.13, top - f, top],
      [0.76, 0.04, top - f * 0.98, top - f * 0.02],
    ];
    const cloth = (t: Tris, far = false) => {
      const at = (k: number, y: number, side: number): V3 => {
        const [x, z] = cols[k]!;
        return [-r - x * o.w, y, z * o.w + side * e];
      };
      for (const q of [-1, 1]) {
        const face = (a: V3, b: V3, c: V3, d: V3) => (q < 0 ? quad(t, d, c, b, a) : quad(t, a, b, c, d));
        for (let k = 0; k + 1 < cols.length; k++) {
          const [a, b] = [cols[k]!, cols[k + 1]!];
          face(at(k + 1, b[2], q), at(k, a[2], q), at(k, a[3], q), at(k + 1, b[3], q));
        }
        // The tail: two points from the middle of the cloth's end.
        const [low, mid, high] = [at(2, cols[2]![2], q), at(2, top - f / 2, q), at(2, cols[2]![3], q)];
        for (const [u, v, y] of [
          [low, mid, top - f],
          [mid, high, top],
        ] as const) {
          const tip: V3 = [-r - o.w, y, -0.03 * o.w];
          if (q < 0) t.push(...u, ...tip, ...v);
          else t.push(...tip, ...u, ...v);
        }
      }
      if (far) return;
      // Its hems.
      const rim = (a: [V3, V3], b: [V3, V3]) => quad(t, a[1], b[1], b[0], a[0]);
      const pair = (k: number, y: number): [V3, V3] => [at(k, y, -1), at(k, y, 1)];
      for (let k = 0; k + 1 < cols.length; k++) {
        rim(pair(k + 1, cols[k + 1]![3]), pair(k, cols[k]![3]));
        rim(pair(k, cols[k]![2]), pair(k + 1, cols[k + 1]![2]));
      }
      const hoist = [pair(0, cols[0]![3]), pair(0, cols[0]![2])] as const;
      rim(hoist[0], hoist[1]);
      for (const [u, v, y] of [
        [cols[2]![2], top - f / 2, top - f],
        [top - f / 2, cols[2]![3], top],
      ] as const) {
        const tip: V3 = [-r - o.w, y, -0.03 * o.w];
        const [a, b] = [pair(2, u), pair(2, v)];
        t.push(...a[1], ...tip, ...a[0]);
        t.push(...b[0], ...tip, ...b[1]);
      }
    };
    // It flies whichever way the wind blows, and stirs a little.
    const flies = (make: () => void) =>
      m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'vane', rate: 9, swing: 0.1, rest: Math.PI }, make);
    const whole = () => {
      m.part('flag', o.skin, (t) => cloth(t));
      if (o.star === 'none') return;
      m.part('flag_star', o.star, (t) => {
        const line = badgeLine('star', Math.min(f * 0.66, o.w * 0.38));
        // By the hoist, where the cloth is flat.
        const [mid, cy] = [0.235, top - f * 0.5];
        for (const q of [-1, 1])
          cap(
            t,
            line.map(([x, y]): V3 => [
              -r - mid * o.w + x,
              cy + y,
              (0.13 / 0.45) * (mid * o.w - x) + q * (e + 0.03),
            ]),
            [0, 0, q],
          );
      });
    };
    flies(() => near(m, whole));
    if (o.w >= 2) flies(() => afar(m, () => m.part('flag', o.skin, (t) => cloth(t, true))));
  },
});

/** An open turret with a bell in it, under a swept roof. */
export const belfry = piece({
  id: 'civ_belfry',
  name: 'Bell turret',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 3, 1.5, 8),
    h: size('Height of the opening', 2.5, 1, 6),
    rise: size('Roof climbs', 2.5, 0.5, 9),
    skin: pick('Posts', WALLS, 'trim'),
    roof: pick('Roof', ROOFS, 'roof'),
    bell: pick('Bell', ['sign', 'metal', 'accent', 'awning'], 'sign'),
  },
  build(o, m) {
    const x = o.w / 2;
    if (o.w >= 3.5) return void belfryParts(o, m);
    near(m, () => belfryParts(o, m));
    // A small one is a pale stump under its roof from across the city.
    const y = o.h + 0.75;
    afar(m, () => {
      m.part('turret_post', o.skin, (t) => box(t, -x * 0.8, x * 0.8, 0, y, -x * 0.8, x * 0.8, ['y-', 'y+']));
      m.part('turret_roof', o.roof, (t) =>
        lathe(
          t,
          [
            [x + 0.35, y],
            [0, y + o.rise],
          ],
          4,
        ),
      );
    });
  },
});

type Belfry = {
  w: number;
  h: number;
  rise: number;
  skin: (typeof WALLS)[number];
  roof: (typeof ROOFS)[number];
  bell: 'sign' | 'metal' | 'accent' | 'awning';
};
function belfryParts(o: Belfry, m: Maker): void {
  const x = o.w / 2;
  const p = Math.max(0.2, o.w * 0.15);
  m.part('turret_floor', o.skin, (t) => box(t, -x, x, 0, 0.4, -x, x, ['y-']));
  m.part('turret_post', o.skin, (t) => {
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        const [cx, cz] = [s * (x - p / 2), q * (x - p / 2)];
        box(t, cx - p / 2, cx + p / 2, 0.4, o.h + 0.4, cz - p / 2, cz + p / 2, ['y-', 'y+']);
      }
  });
  const y = o.h + 0.4;
  m.part('turret_cornice', 'trim', (t) => box(t, -x - 0.12, x + 0.12, y, y + 0.35, -x - 0.12, x + 0.12));
  m.part('turret_roof', o.roof, (t) =>
    lathe(
      t,
      [
        [0, y + 0.35],
        [x + 0.35, y + 0.35],
        [x * 0.5, y + 0.35 + o.rise * 0.42],
        [0, y + 0.35 + o.rise],
      ],
      4,
    ),
  );
  m.part('turret_ball', 'sign', (t) => {
    const [b, c] = [Math.max(0.16, o.w * 0.08), y + 0.35 + o.rise];
    lathe(
      t,
      [
        [0, c - b * 0.8],
        [b, c + b * 0.4],
        [0, c + b * 1.6],
      ],
      6,
    );
  });
  const r = Math.min((x - p) * 0.78, o.h * 0.42);
  const foot = y - r * 1.75 - 0.05;
  m.part('bell', o.bell, (t) =>
    lathe(
      t,
      [
        [0, foot],
        [r, foot],
        [r * 0.66, foot + r * 0.5],
        [r * 0.52, foot + r * 1.25],
        [0, foot + r * 1.7],
      ],
      7,
    ),
  );
}

/** A clock to be read from across the city: a white face in a rim, its hands at ten past ten. */
export const clock = piece({
  id: 'civ_clock',
  name: 'Great clock',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 2, 0.75, 8),
    out: size('Stands out', 0.35, 0.15, 1.5, 0.05),
    rim: pick('Rim', COLOUR, 'sign'),
    hand: pick('Hands', ['door', 'metal', 'accent', 'awning'], 'door'),
    marks: yes('Marks for the hours', true),
    face: pick('Face', ['trim', 'shop_glass'], 'trim'),
  },
  build(o, m) {
    const { r, out } = o;
    // (Glass is lit at night, as a shop's is: `lobby` says so.)
    const face = o.face === 'trim' ? 'clock_face' : 'clock_lobby';
    const ring = (k: number, z: number, n = 12) =>
      plan(around(n, r * k, Math.PI / n)).map(([x, y]): V3 => [x, y, z]);
    /** Its hands, each from the middle towards an hour, `l` of the radius long. */
    const hands = (far: boolean, by: number) => {
      for (const [which, hour, l, e] of [
        ['hours', 10.17, 0.5, 0.075],
        ['minutes', 2, 0.76, 0.055],
      ] as const)
        hand(m, which, hour / 12, [0, 0, 0], [0, 0, -1], () =>
          m.part(far ? 'clock_far' : which === 'hours' ? 'clock_hand' : 'minute_hand', o.hand, (t) => {
            const a = Math.PI / 2 + (hour / 12) * TURN;
            const [c, q] = [cos(a), sin(a)];
            const at = (f: number, s: number): V3 => [(c * f - q * s) * r, (q * f + c * s) * r, -by];
            quad(t, at(-0.12, e), at(l, e * 0.6), at(l, -e * 0.6), at(-0.12, -e));
          }),
        );
    };
    near(m, () => {
      m.part('clock_rim', o.rim, (t) =>
        loft(t, [ring(1, 0), ring(1, -out), ring(0.86, -out), ring(0.86, -out * 0.55)]),
      );
      m.part(face, o.face, (t) => cap(t, ring(0.87, -out * 0.55), [0, 0, -1]));
      if (o.marks)
        m.part('tile', o.hand, (t) => {
          for (let k = 0; k < 4; k++) {
            const [c, q] = [cos((k * Math.PI) / 2), sin((k * Math.PI) / 2)];
            const at = (f: number, s: number): V3 => [
              (c * f - q * s) * r,
              (q * f + c * s) * r,
              -out * 0.55 - 0.03,
            ];
            quad(t, at(0.66, 0.04), at(0.8, 0.04), at(0.8, -0.04), at(0.66, -0.04));
          }
        });
      hands(false, out * 0.55 + 0.06);
    });
    if (r < 1.25) return;
    afar(m, () => {
      m.part('clock_rim', o.rim, (t) => cap(t, ring(1, -out * 0.5, 8), [0, 0, -1]));
      m.part(face, o.face, (t) => cap(t, ring(0.84, -out, 8), [0, 0, -1]));
      if (r >= 1.5) hands(true, out + 0.1);
    });
  },
});

/** A great ball, to stand on something. */
export const ball = piece({
  id: 'civ_ball',
  name: 'Great ball',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 1.5, 0.25, 10),
    sides: count('Sides', 10, 6, 14),
    skin: pick('Colour', ['trim', 'sign', 'awning', 'accent', 'metal', 'door', 'shop_glass'], 'trim'),
  },
  build(o, m) {
    const line = [0, 1, 2, 3, 4, 5].map((k): P2 => {
      const a = (k * Math.PI) / 5;
      return [k % 5 ? sin(a) * o.r : 0, o.r - cos(a) * o.r];
    });
    m.part(o.skin === 'shop_glass' ? 'ball_lobby' : 'ball', o.skin, (t) => lathe(t, line, o.sides));
  },
});

const BADGES = ['cross', 'star', 'flame', 'heart', 'leaf'] as const;
const BACKS = ['none', 'disc', 'shield', 'heart'] as const;

function badgeLine(shape: (typeof BADGES)[number], s: number): P2[] {
  const h = s / 2;
  if (shape === 'cross') {
    const a = h * 0.36;
    return [
      [-a, -h],
      [a, -h],
      [a, -a],
      [h, -a],
      [h, a],
      [a, a],
      [a, h],
      [-a, h],
      [-a, a],
      [-h, a],
      [-h, -a],
      [-a, -a],
    ];
  }
  if (shape === 'star')
    return Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? h * 0.44 : h;
      return [cos(a) * r, sin(a) * r] as P2;
    });
  const pts: Record<'flame' | 'heart' | 'leaf', P2[]> = {
    flame: [
      [0, -1],
      [0.52, -0.72],
      [0.68, -0.18],
      [0.42, 0.34],
      [0.3, 0.06],
      [0.05, 1],
      [-0.28, 0.32],
      [-0.42, 0.1],
      [-0.66, -0.26],
      [-0.5, -0.74],
    ],
    heart: [
      [0, -0.95],
      [0.86, 0],
      [0.88, 0.5],
      [0.5, 0.82],
      [0, 0.5],
      [-0.5, 0.82],
      [-0.88, 0.5],
      [-0.86, 0],
    ],
    leaf: [
      [0, -1],
      [0.55, -0.45],
      [0.62, 0.15],
      [0, 1],
      [-0.62, 0.15],
      [-0.55, -0.45],
    ],
  };
  return pts[shape].map(([x, y]) => [x * h, y * h]);
}

/**
 * What a building is, as a picture: no lettering. On a wall, or lying on a roof to be read from above. (The city's
 * health sign is a white cross on a red heart: a red cross on white is the Red Cross's own, and not a game's to use.)
 */
export const badge = piece({
  id: 'civ_badge',
  name: 'Badge',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    shape: pick('Shape', BADGES, 'cross'),
    s: size('Size', 2, 0.5, 24),
    out: size('Stands out', 0.3, 0.1, 1.5, 0.05),
    back: pick('On a', BACKS, 'none'),
    lies: yes('Lies on a roof', false),
    skin: pick('Colour', COLOUR, 'awning'),
    under: pick('Colour behind it', COLOUR, 'trim'),
  },
  build(o, m) {
    const r = o.s * (o.lies && o.shape === 'star' ? 0.56 : 0.74);
    const behind: P2[] =
      o.back === 'disc'
        ? around(o.s > 8 ? 20 : 12, r, Math.PI / 12)
        : o.back === 'heart'
          ? badgeLine('heart', o.s * 1.62)
          : [
              [0, -r * 1.2],
              [r * 0.78, -r * 0.5],
              [r * 0.94, r * 0.86],
              [0, r * 1.06],
              [-r * 0.94, r * 0.86],
              [-r * 0.78, -r * 0.5],
            ];
    const from = o.back === 'none' ? 0 : o.out * 0.55;
    const line = badgeLine(o.shape, o.s);
    near(m, () => {
      if (o.back !== 'none') m.part('badge_back', o.under, (t) => plate(t, behind, 0, from, o.lies));
      m.part('badge', o.skin, (t) => plate(t, line, Math.max(0, from - 0.02), o.out, o.lies));
    });
    // From across the city it is what tells one of these from another: its faces alone.
    if (o.s < 1.5) return;
    afar(m, () => {
      const face = (t: Tris, l: readonly P2[], by: number) =>
        o.lies
          ? cap(
              t,
              l.map(([x, y]): V3 => [x, by, -y]),
              [0, 1, 0],
            )
          : cap(
              t,
              l.map(([x, y]): V3 => [x, y, -by]),
              [0, 0, -1],
            );
      if (o.back !== 'none')
        m.part('badge_back', o.under, (t) => face(t, o.back === 'disc' ? around(8, r) : behind, from));
      m.part('badge', o.skin, (t) => face(t, line, o.out));
    });
  },
  host(o) {
    const t: Tris = [];
    if (o.lies) box(t, -99, 99, -99, 0, -99, 99);
    else box(t, -99, 99, -99, 199, 0, 2);
    return t;
  },
});

/** A great round lamp in its cage, as hangs outside a police station. */
export const lamp = piece({
  id: 'civ_lamp',
  name: 'Great lamp',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 0.75, 0.25, 4),
    skin: pick('Lamp', ['awning', 'sign', 'accent', 'trim', 'shop_glass'], 'awning'),
    cage: pick('Cage', ['metal', 'trim', 'sign', 'accent'], 'metal'),
    knob: pick('Knob', ['sign', 'metal', 'trim', 'accent'], 'sign'),
    windows: yes('Windows round it', false),
  },
  build(o, m) {
    const r = o.r;
    const lit = o.skin === 'shop_glass';
    const at = (k: number): P2 => [r * (0.66 + 0.3 * k), r * (0.3 + 1.6 * k)];
    near(m, () => {
      m.part('lamp_foot', o.cage, (t) =>
        lathe(
          t,
          [
            [0, 0],
            [r * 0.86, 0],
            [r * 0.72, r * 0.32],
            [0, r * 0.32],
          ],
          8,
        ),
      );
      m.part(lit ? 'lamp_lobby' : 'lamp', o.skin, (t) =>
        lathe(t, [[0, r * 0.3], at(0), at(1), [0, r * 1.95]], 8),
      );
      m.part('lamp_hat', o.cage, (t) =>
        lathe(
          t,
          [
            [0, r * 1.85],
            [r * 1.12, r * 1.85],
            [r * 1.12, r * 2.05],
            [r * 0.4, r * 2.5],
            [0, r * 2.5],
          ],
          8,
        ),
      );
      m.part('lamp_knob', o.knob, (t) =>
        lathe(
          t,
          [
            [r * 0.22, r * 2.48],
            [r * 0.36, r * 2.7],
            [0, r * 3],
          ],
          6,
        ),
      );
    });
    if (r >= 1)
      afar(m, () => {
        m.part(lit ? 'lamp_lobby' : 'lamp', o.skin, (t) => lathe(t, [[r * 0.66, 0], at(0), at(1)], 8));
        m.part('lamp_hat', o.cage, (t) =>
          lathe(
            t,
            [
              [r * 1.12, r * 1.9],
              [0, r * 2.7],
            ],
            8,
          ),
        );
      });
    if (o.windows)
      m.part('lamp_lobby', 'shop_glass', (t) => {
        const [a, b] = [at(0.36), at(0.82)];
        // A pane on each of its sides.
        const [p, q] = [plan(ngon(8, a[0] + 0.05)), plan(ngon(8, b[0] + 0.05))];
        for (let k = 0; k < 8; k++) {
          const e = (k + 1) % 8;
          const on = (u: P2, v: P2, f: number, y: number): V3 => [
            u[0] + (v[0] - u[0]) * f,
            y,
            u[1] + (v[1] - u[1]) * f,
          ];
          quad(
            t,
            on(p[k]!, p[e]!, 0.12, a[1]),
            on(p[k]!, p[e]!, 0.88, a[1]),
            on(q[k]!, q[e]!, 0.88, b[1]),
            on(q[k]!, q[e]!, 0.12, b[1]),
          );
        }
      });
  },
});

/** A gold star that stands on something, thick in its middle. */
export const star = piece({
  id: 'civ_star',
  name: 'Standing star',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    s: size('Size', 3, 0.5, 14),
    skin: pick('Colour', COLOUR, 'sign'),
  },
  build(o, m) {
    const h = o.s / 2;
    const line = badgeLine('star', o.s).map(([x, y]): P2 => [x, y + h * 0.8]);
    m.part('star', o.skin, (t) => {
      for (const q of [-1, 1])
        line.forEach((a, i) => {
          const b = line[(i + 1) % line.length]!;
          const [u, v]: [V3, V3] =
            q > 0
              ? [
                  [...a, 0],
                  [...b, 0],
                ]
              : [
                  [...b, 0],
                  [...a, 0],
                ];
          t.push(...u, ...v, 0, h * 0.8, q * h * 0.32);
        });
    });
  },
});

/** A round deck on a drum for a helicopter, its ring and its H laid on it. */
export const helipad = piece({
  id: 'civ_helipad',
  name: 'Helipad',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 6, 2, 14),
    h: size('Height', 1.5, 0.5, 6),
    sides: count('Sides', 12, 8, 20),
    deck: pick('Deck', ['metal', 'accent', 'door', 'paving', 'trim'], 'metal'),
    ring: pick('Ring', ['sign', 'trim', 'awning', 'accent'], 'sign'),
    mark: pick('Letter', ['trim', 'sign', 'awning'], 'trim'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part('helipad_drum', 'trim', (t) =>
      lathe(
        t,
        [
          [r * 0.55, 0],
          [r * 0.55, h - 0.45],
          [r * 0.96, h - 0.2],
        ],
        o.sides,
      ),
    );
    m.part('helipad', o.deck, (t) =>
      lathe(
        t,
        [
          [0, h - 0.25],
          [r, h - 0.25],
          [r, h],
          [0, h],
        ],
        o.sides,
      ),
    );
    const on = (k: number, y: number) => plan(ngon(o.sides, r * k)).map(([x, z]): V3 => [x, y, z]);
    m.part('helipad_ring', o.ring, (t) => loft(t, [on(0.9, h + 0.05), on(0.76, h + 0.05)]));
    const [a, b, c] = [r * 0.3, r * 0.44, r * 0.13];
    m.part('helipad_h', o.mark, (t) => {
      const flat = (x0: number, x1: number, z0: number, z1: number) =>
        quad(t, [x0, h + 0.06, z1], [x1, h + 0.06, z1], [x1, h + 0.06, z0], [x0, h + 0.06, z0]);
      flat(-a - c / 2, -a + c / 2, -b, b);
      flat(a - c / 2, a + c / 2, -b, b);
      flat(-a + c / 2, a - c / 2, -c / 2, c / 2);
    });
  },
});

// ---------------------------------------------------------------- the clinic and the library

/** A doctor's bag to work in: leather sides that lean in to a gold clasp, corners, and a handle on top. */
export const bag = piece({
  id: 'civ_bag',
  name: 'Doctor’s bag',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 5, 24),
    d: size('Depth', 8.5, 4, 18),
    h: size('Height', 8, 4, 18),
    skin: pick('Leather', WALLS, 'wood'),
    strap: pick('Corners and straps', ['accent', 'trim', 'metal', 'wood', 'awning'], 'accent'),
    clasp: pick('Clasp', ['sign', 'metal', 'trim', 'accent'], 'sign'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const at = (kw: number, kd: number, y: number): V3[] => rect(w * kw, d * kd).map(([x, z]) => [x, y, z]);
    m.part('wall', o.skin, (t) => {
      const rings = [
        at(1, 1, 0),
        at(1, 1, h * 0.5),
        at(0.985, 0.74, h * 0.76),
        at(0.93, 0.36, h * 0.93),
        at(0.86, 0.2, h),
      ];
      loft(t, rings);
      cap(t, rings[4]!, [0, 1, 0]);
    });
    // The gold frame its two sides close with, and its clasps.
    const [fx, fz] = [w * 0.435, d * 0.1 + 0.2];
    m.part('clasp_frame', o.clasp, (t) => box(t, -fx, fx, h - 0.2, h + 0.4, -fz, fz));
    m.part('clasp', o.clasp, (t) => {
      for (const s of [-1, 1])
        for (const f of [-1, 1]) {
          const c = s * w * 0.22;
          const e = Math.max(0.35, w * 0.035);
          // Down over the slope of the leather, from the frame to a little under it.
          const z0 = f * (fz - 0.05);
          const z1 = f * (d * 0.2 + 0.34);
          prismX(
            t,
            [
              [z0, h + 0.2],
              [z0 + f * 0.35, h + 0.2],
              [z1, h * 0.93 - 0.35],
              [z1 - f * 0.45, h * 0.93 - 0.35],
            ],
            c - e,
            c + e,
          );
        }
    });
    // The handle: a chunky arch from end to end of the frame's middle.
    const [hw, hh, k] = [w * 0.17, Math.max(1, h * 0.17), Math.max(0.28, h * 0.045)];
    const arch = (r: number): P2[] => [
      [-hw - r, h + 0.35],
      [-hw - r, h + 0.35 + hh * 0.7 + r * 0.4],
      [-hw * 0.72 - r * 0.4, h + 0.35 + hh + r],
      [hw * 0.72 + r * 0.4, h + 0.35 + hh + r],
      [hw + r, h + 0.35 + hh * 0.7 + r * 0.4],
      [hw + r, h + 0.35],
    ];
    m.part('bag_handle', o.strap, (t) => prismZ(t, [...arch(k), ...arch(-k).reverse()], -k * 1.1, k * 1.1));
    // Corners of darker leather, and a strap round it where its sides begin to lean in.
    m.part('bag_corner', o.strap, (t) => {
      const [e, y] = [Math.min(1.2, w * 0.1), h * 0.17];
      for (const s of [-1, 1])
        for (const f of [-1, 1]) {
          const [x0, x1] = [s * (w / 2 - e), s * (w / 2 + 0.12)];
          const [z0, z1] = [f * (d / 2 - e), f * (d / 2 + 0.12)];
          box(t, Math.min(x0, x1), Math.max(x0, x1), 0, y, Math.min(z0, z1), Math.max(z0, z1), ['y-']);
        }
    });
    m.part('bag_strap', o.strap, (t) => {
      const [y0, y1] = [h * 0.5 - 0.35, h * 0.5];
      const [a, b] = [0.12, -0.05];
      const ring = (by: number, y: number) => offset(rect(w, d), by).map(([x, z]): V3 => [x, y, z]);
      loft(t, [ring(b, y0), ring(a, y0), ring(a, y1), ring(b, y1)]);
    });
  },
});

const COVERS = ['accent', 'awning', 'sign', 'door', 'roof', 'metal', 'wood', 'wall', 'wall_alt'] as const;

/** A book lying down, big enough to work in: covers, a rounded spine to the road, and windows between its pages. */
export const book = piece({
  id: 'civ_book',
  name: 'Lying book',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Length of the spine', 14, 4, 28),
    d: size('Depth', 10, 3, 20),
    h: size('Thickness', 3.5, 1.25, 7),
    askew: size('Turned (degrees)', 0, -20, 20, 1),
    skin: pick('Cover', COVERS, 'accent'),
    pages: pick('Pages', ['trim', 'wall', 'wall_alt', 'paving'], 'trim'),
    bands: pick('Bands on the spine', ['none', 'sign', 'trim', 'accent', 'awning', 'metal'], 'sign'),
    windows: yes('Windows', true),
  },
  build(o, m) {
    const { w, d, h } = o;
    const c = Math.min(0.4, h * 0.12);
    const [x, z] = [w / 2, d / 2];
    const put = (name: string, role: Role, make: (t: Tris) => void) =>
      m.part(name, role, (t) => {
        const q: Tris = [];
        make(q);
        askew(t, q, o.askew);
      });
    /** The spine's outline, `by` metres out from it. */
    const bulge = (by: number): P2[] => [
      [-z + 0.7, -by * 0.5],
      [-z + 0.3 - by, h * 0.06 - by * 0.4],
      [-z - by, h * 0.26],
      [-z - by, h * 0.74],
      [-z + 0.3 - by, h * 0.94 + by * 0.4],
      [-z + 0.7, h + by * 0.5],
    ];
    put('wall', o.skin, (t) => {
      const line: P2[] = [...bulge(0), [z, h], [z, h - c], [-z + 0.7, h - c], [-z + 0.7, c], [z, c], [z, 0]];
      prismX(t, line, -x, x);
    });
    const e = Math.min(0.4, d * 0.08);
    put('book_pages', o.pages, (t) => box(t, -x + e, x - e, c, h - c, -z + 0.7, z - e, ['y-', 'y+', 'z-']));
    // Its leaves: two thin shadows round the pages.
    if (!o.windows)
      put('tile', 'paving', (t) => {
        for (const k of [0.38, 0.62]) {
          const y = h * k;
          box(t, -x + e - 0.03, x - e + 0.03, y - 0.05, y + 0.05, -z + 0.7, z - e + 0.03);
        }
      });
    if (o.bands !== 'none')
      put('book_band', o.bands, (t) => {
        for (const s of [-1, 1])
          for (const k of [0.62, 0.78]) {
            const mid = s * x * k;
            const b = Math.max(0.12, w * 0.012);
            prismX(t, bulge(0.05), mid - b, mid + b);
          }
      });
    if (!o.windows) return;
    const high = Math.min(h - 2 * c - 0.5, 2.25);
    const foot = c + (h - 2 * c - high) / 2;
    /** A run of windows along a side of the pages: from its middle, along (ax, az), looking (nx, nz). */
    const run = (long: number, at: P2, along: P2, out: P2) => {
      const n = Math.max(1, Math.floor((long - 0.6) / 2.25));
      for (let i = 0; i < n; i++) {
        const mid = (i - (n - 1) / 2) * 2.25;
        m.in('window', () => {
          const flat = (t: Tris, half: number, y0: number, y1: number, by: number) => {
            const p = (s: number, y: number): V3 => [
              at[0] + along[0] * (mid + s) + out[0] * by,
              y,
              at[1] + along[1] * (mid + s) + out[1] * by,
            ];
            quad(t, p(-half, y0), p(half, y0), p(half, y1), p(-half, y1));
          };
          put('window_frame', 'frame', (t) => flat(t, 0.85, foot - 0.12, foot + high + 0.12, 0.03));
          put('window_glass', 'glass', (t) => flat(t, 0.72, foot, foot + high, 0.06));
        });
      }
    };
    if (high < 0.5) return;
    run(w - 2 * e, [0, z - e], [1, 0], [0, 1]);
    run(d - e - 0.9, [x - e, 0.35], [0, -1], [1, 0]);
    run(d - e - 0.9, [-x + e, 0.35], [0, 1], [-1, 0]);
  },
});

// ---------------------------------------------------------------- the schools

/** A fence of crayons, in five colours. */
export const crayons = piece({
  id: 'civ_crayons',
  name: 'Crayon fence',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 8, 1, 32),
    n: count('Crayons', 10, 2, 40),
    h: size('Height', 1.5, 0.75, 6),
  },
  build(o, m) {
    const step = o.w / o.n;
    const r = Math.min(step * 0.36, o.h * 0.18);
    const roles = ['accent', 'awning', 'sign', 'hedge', 'wood'] as const;
    near(m, () => {
      m.part('fence_rail', 'trim', (t) =>
        box(t, -o.w / 2, o.w / 2, o.h * 0.3, o.h * 0.42, -r * 0.35, r * 0.35),
      );
      roles.forEach((role, k) =>
        m.part('crayon', role, (t) => {
          for (let i = k; i < o.n; i += roles.length) {
            const cx = -o.w / 2 + (i + 0.5) * step;
            lathe(
              t,
              [
                [r, 0],
                [r, o.h * 0.72],
                [0, o.h],
              ],
              5,
              cx,
              0,
            );
          }
        }),
      );
    });
  },
});

/** A running track: a loop with white lines, flat on the ground, and the field in the middle of it. */
export const track = piece({
  id: 'civ_track',
  name: 'Running track',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 28, 12, 48),
    d: size('Width', 14, 8, 40),
    lane: size('Width of the track', 3, 1, 8),
    lines: count('White lines', 2, 0, 5),
    field: yes('Field in the middle', true),
  },
  build(o, m) {
    const line = softRect(o.w, o.d, Math.min(o.w, o.d) / 2, 4);
    const at = (by: number, y: number) => offset(line, by).map(([x, z]): V3 => [x, y, z]);
    const y = 0.16;
    const lane = Math.min(o.lane, Math.min(o.w, o.d) * 0.3);
    m.part('track', 'asphalt', (t) => loft(t, [at(0, 0), at(0, y), at(-lane, y), at(-lane, 0)]));
    if (o.field)
      m.part('field', 'grass', (t) =>
        cap(
          t,
          offset(line, -lane + 0.02).map(([x, z]): V3 => [x, y - 0.03, z]),
          [0, 1, 0],
        ),
      );
    for (let i = 0; i < o.lines; i++) {
      const by = -(lane * (i + 1)) / (o.lines + 1);
      m.part('court_line', 'trim', (t) => loft(t, [at(by + 0.06, y + 0.02), at(by - 0.06, y + 0.02)]));
    }
  },
});

/** A playground's slide: a little tower with a hat, a ladder and the slide itself. */
export const slide = piece({
  id: 'civ_slide',
  name: 'Slide',
  shelf: 'garden',
  sits: 'ground',
  params: {
    s: size('Size', 2.5, 1.5, 6),
    skin: pick('Tower', COLOUR, 'accent'),
    chute: pick('Slide', COLOUR, 'sign'),
    hat: pick('Hat', COLOUR, 'awning'),
  },
  build(o, m) {
    const s = o.s;
    const [a, y] = [s * 0.32, s * 0.6];
    m.part('slide_post', o.skin, (t) => {
      const p = s * 0.05;
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          box(t, x * a - p, x * a + p, 0, y + s * 0.62, z * a - p, z * a + p, ['y-', 'y+']);
    });
    m.part('slide_deck', o.skin, (t) => box(t, -a, a, y - s * 0.08, y, -a, a));
    m.part('slide_hat', o.hat, (t) =>
      lathe(
        t,
        [
          [0, y + s * 0.6],
          [a * 1.4, y + s * 0.6],
          [0, y + s * 1.15],
        ],
        4,
      ),
    );
    m.part('slide_chute', o.chute, (t) => {
      const [w, k] = [a * 0.62, s * 0.06];
      prismX(
        t,
        [
          [-a + 0.02, y + k],
          [-a - s * 0.75, s * 0.2 + k],
          [-a - s * 1.05, s * 0.12 + k],
          [-a - s * 1.05, s * 0.12],
          [-a - s * 0.75, s * 0.2 - k],
          [-a + 0.02, y - k],
        ],
        -w,
        w,
      );
    });
    m.part('slide_ladder', o.chute, (t) => {
      const w = a * 0.5;
      prismX(
        t,
        [
          [a, y],
          [a + s * 0.12, y],
          [a + s * 0.42, 0],
          [a + s * 0.3, 0],
        ],
        -w,
        w,
      );
    });
  },
});

/** A goal: posts, a bar and its net. Its mouth is to the road. */
export const goal = piece({
  id: 'civ_goal',
  name: 'Goal',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 4, 1.5, 8),
    h: size('Height', 2, 1, 3),
    skin: pick('Posts', ['trim', 'awning', 'sign', 'accent', 'metal'], 'trim'),
  },
  build(o, m) {
    const [x, h, e] = [o.w / 2, o.h, 0.09];
    m.part('goal', o.skin, (t) => {
      for (const s of [-1, 1]) {
        box(t, s * x - e, s * x + e, 0, h + e, -e * 0.9, e * 0.9, ['y-']);
        rod(t, [s * x, h - e, 0], [s * x, 0, h * 0.7], e * 0.6, 3);
      }
      box(t, -x - e, x + e, h, h + e * 2, -e, e);
    });
  },
});

/** Bays marked out for cars. */
export const bays = piece({
  id: 'civ_bays',
  name: 'Parking bays',
  shelf: 'garden',
  sits: 'ground',
  params: {
    n: count('Bays', 4, 1, 24),
    w: size('Width of a bay', 2.5, 2, 4),
    d: size('Length of a bay', 5, 3, 8),
  },
  build(o, m) {
    m.part('bay_line', 'trim', (t) => {
      const [y, e, z] = [0.15, 0.07, o.d / 2];
      for (let i = 0; i <= o.n; i++) {
        const x = (i - o.n / 2) * o.w;
        quad(t, [x - e, y, z], [x + e, y, z], [x + e, y, -z], [x - e, y, -z]);
      }
    });
  },
  host() {
    // The yard they are painted on (`ground`, one layer up).
    const t: Tris = [];
    box(t, -99, 99, -2, 0.14, -99, 99);
    return t;
  },
});

const VEHICLES = ['patrol car', 'ambulance', 'fire engine', 'bus'] as const;

/** One of the city's own vehicles, parked, its nose to the road. */
export const vehicle = piece({
  id: 'civ_car',
  name: 'City vehicle',
  shelf: 'garden',
  sits: 'ground',
  params: {
    kind: pick('Kind', VEHICLES, 'patrol car'),
    l: size('Length', 4.25, 2, 10),
    skin: pick('Colour', COLOUR, 'trim'),
    band: pick('Band', COLOUR, 'awning'),
    light: pick('Light on top', COLOUR, 'awning'),
  },
  build(o, m) {
    near(m, () => vehicleParts(o, m));
    if (o.l < 4) return;
    // Across the city a parked van is a box of its colour.
    const x = o.l * 0.19;
    const top = o.l * (o.kind === 'patrol car' ? 0.3 : 0.42);
    afar(m, () => m.part('car_body', o.skin, (t) => box(t, -x, x, 0, top, -o.l / 2, o.l / 2, ['y-'])));
  },
});

function vehicleParts(
  o: { kind: (typeof VEHICLES)[number]; l: number; skin: Role; band: Role; light: Role },
  m: Maker,
): void {
  const car = o.kind === 'patrol car';
  const long = o.kind === 'bus';
  const s = o.l;
  const [x, z] = [s * (car ? 0.21 : long ? 0.15 : 0.19), s / 2];
  const [low, top] = [s * 0.06, s * (car ? 0.41 : long ? 0.36 : 0.44)];
  const waist = car ? s * 0.26 : top * 0.56;
  /** A pane or a stripe on both sides of it, from one end to the other. */
  const sides = (t: Tris, z0: number, z1: number, y0: number, y1: number, by: number, slope = 0) => {
    for (const e of [-1, 1]) {
      const p: V3[] = [
        [e * (x + by), y0, z0],
        [e * (x + by), y0, z1],
        [e * (x + by), y1, z1],
        [e * (x + by), y1, z0 + slope],
      ];
      if (e < 0) quad(t, p[0]!, p[1]!, p[2]!, p[3]!);
      else quad(t, p[3]!, p[2]!, p[1]!, p[0]!);
    }
  };
  if (car) {
    m.part('car_body', o.skin, (t) =>
      prismX(
        t,
        [
          [-z, low],
          [z, low],
          [z, waist],
          [-z * 0.45, waist],
          [-z, s * 0.19],
        ],
        -x,
        x,
      ),
    );
    m.part('car_glass', 'glass', (t) => {
      const ring = (k: number, z0: number, z1: number, y: number): V3[] => [
        [-x * k, y, z1],
        [x * k, y, z1],
        [x * k, y, z0],
        [-x * k, y, z0],
      ];
      loft(t, [ring(0.94, -z * 0.42, z * 0.8, s * 0.255), ring(0.76, -z * 0.12, z * 0.6, top)]);
    });
    m.part('car_roof', o.skin, (t) => box(t, -x * 0.78, x * 0.78, top, top + s * 0.03, -z * 0.14, z * 0.62));
    m.part('car_band', o.band, (t) => sides(t, -z * 0.98, z * 0.98, low + s * 0.04, low + s * 0.11, 0.02));
    m.part('car_light', o.light, (t) =>
      box(t, -x * 0.6, x * 0.6, top + s * 0.03, top + s * 0.075, s * 0.05, s * 0.13, ['y-']),
    );
  } else {
    const nose = long ? z * 0.9 : z * 0.62;
    m.part('car_body', o.skin, (t) =>
      prismX(
        t,
        [
          [-z, low],
          [z, low],
          [z, top],
          [-nose, top],
          [-z, long ? top * 0.72 : waist],
        ],
        -x,
        x,
      ),
    );
    m.part('car_glass', 'glass', (t) => {
      // The windscreen lies on its slope, the panes on its sides.
      const [y0, y1] = [long ? top * 0.72 : waist, top];
      const at = (k: number, e: number): V3 => [
        e * x * 0.88,
        y0 + (y1 - y0) * k + 0.02,
        -z + (z - nose) * k - 0.03,
      ];
      quad(t, at(0.92, -1), at(0.92, 1), at(0.08, 1), at(0.08, -1));
      if (long)
        for (let i = 0; i < 4; i++) {
          const z0 = -z * 0.82 + i * z * 0.43;
          sides(t, z0, z0 + z * 0.35, top * 0.58, top * 0.88, 0.02);
        }
      else sides(t, -z * 0.78, -z * 0.36, waist * 1.02, top * 0.92, 0.02, z * 0.16);
    });
    m.part('car_band', o.band, (t) =>
      sides(
        t,
        long ? -z * 0.98 : -z * 0.3,
        z * 0.98,
        long ? low + s * 0.06 : waist * 0.62,
        long ? low + s * 0.09 : waist * 0.95,
        0.02,
      ),
    );
    if (o.kind === 'ambulance')
      m.part('badge', o.band, (t) => {
        // A heart on each side, and one on its roof.
        const c = z * 0.36;
        const y = (top + waist) / 2 + (top - waist) * 0.04;
        const heart = badgeLine('heart', (top - waist) * 0.84);
        for (const e of [-1, 1])
          cap(
            t,
            heart.map(([u, v]): V3 => [e * (x + 0.03), y + v, c + u]),
            [e, 0, 0],
          );
        cap(
          t,
          badgeLine('heart', x * 1.5).map(([u, v]): V3 => [u, top + 0.04, c - v]),
          [0, 1, 0],
        );
      });
    if (o.kind === 'fire engine')
      m.part('car_ladder', 'trim', (t) => {
        const [y, e] = [top + s * 0.05, s * 0.012];
        for (const f of [-1, 1]) rod(t, [f * x * 0.5, y, -z * 0.5], [f * x * 0.5, y, z * 1.02], e);
        for (let i = 0; i < 5; i++) {
          const c = -z * 0.36 + i * z * 0.32;
          box(t, -x * 0.5, x * 0.5, y - e * 0.7, y + e * 0.7, c - e, c + e);
        }
      });
    if (!long)
      m.part('car_light', o.light, (t) =>
        box(t, -x * 0.62, x * 0.62, top, top + s * 0.05, -nose + s * 0.02, -nose + s * 0.09, ['y-']),
      );
  }
  m.part('car_wheel', 'metal', (t) => {
    const w = s * 0.025;
    const r = s * (long ? 0.06 : 0.08);
    for (const e of [-1, 1])
      for (const f of [-0.6, 0.6]) box(t, e * x - w, e * x + w, 0, r * 2, z * f - r, z * f + r, ['y-']);
  });
}

// ---------------------------------------------------------------- the parks

/** A fountain: a basin, a bowl or two on a stem, and water falling from the top of it. */
export const fountain = piece({
  id: 'civ_fountain',
  name: 'Fountain',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 3, 1, 12),
    h: size('Height', 3, 1, 14),
    bowls: count('Bowls', 1, 0, 2),
    spray: count('Arcs of spray', 6, 0, 12),
    sides: count('Sides', 10, 6, 16),
    skin: pick('Stone', ['trim', 'wall', 'wall_alt', 'accent', 'paving'], 'trim'),
    bowl: pick('Bowls’ colour', ['metal', 'trim', 'accent', 'sign', 'awning'], 'metal'),
  },
  build(o, m) {
    const { r, h } = o;
    const rim = Math.min(0.75, 0.3 + r * 0.1);
    const wide = Math.min(0.6, r * 0.18);
    m.part('fountain_basin', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, rim * 0.7],
          [r - wide * 0.2, rim],
          [r - wide, rim],
          [r - wide, 0],
        ],
        o.sides,
      ),
    );
    m.part('fountain_water', 'water', (t) =>
      cap(
        t,
        ngon(o.sides, r - wide + 0.03).map(([x, z]): V3 => [x, rim * 0.62, z]),
        [0, 1, 0],
      ),
    );
    const stem = Math.max(0.14, r * 0.09);
    const top = h * 0.72;
    m.part('fountain_column', o.bowl, (t) =>
      lathe(
        t,
        [
          [stem * 2, 0],
          [stem, rim + 0.3],
          [stem, top],
          [0, top],
        ],
        6,
      ),
    );
    const n = Math.min(o.sides, 10);
    for (let k = 0; k < o.bowls; k++) {
      const y = o.bowls === 1 ? top * 0.66 : top * (k ? 0.88 : 0.5);
      const b = r * (k ? 0.24 : 0.44);
      m.part('fountain_bowl', o.bowl, (t) =>
        lathe(
          t,
          [
            [0, y - b * 0.32],
            [b * 0.5, y - b * 0.28],
            [b, y],
            [b, y + b * 0.1],
            [0, y + b * 0.06],
          ],
          n,
        ),
      );
      m.part('fountain_fall', 'water', (t) =>
        cap(
          t,
          ngon(n, b * 0.8).map(([x, z]): V3 => [x, y + b * 0.092 + 0.03, z]),
          [0, 1, 0],
        ),
      );
    }
    // The plume, and the arcs it falls in.
    const p = Math.max(0.2, r * (o.bowls ? 0.16 : 0.3));
    m.part('fountain_plume', 'water', (t) =>
      lathe(
        t,
        [
          [0, top - 0.05],
          [p * 0.6, top - 0.02],
          [p * 1.1, top + (h - top) * 0.4],
          [p * 0.7, top + (h - top) * 0.75],
          [0, h],
        ],
        6,
      ),
    );
    if (o.spray)
      m.part('fountain_spray', 'water', (t) => {
        const from: V3 = [0, top + (h - top) * 0.55, 0];
        const reach = r * (o.bowls ? 0.42 : 0.6);
        for (let i = 0; i < o.spray; i++) {
          const a = ((i + 0.25) * TURN) / o.spray;
          const tip: V3 = [cos(a) * reach, top - (h - top) * 0.7, sin(a) * reach];
          leaf(t, from, tip, reach * 0.13, reach * 0.05, { at: 0.5, lift: reach * 0.42 });
        }
      });
  },
});

/** A pond of any size: water inside a kerb, a path round it if wanted, and lily pads. */
export const pond = piece({
  id: 'civ_pond',
  name: 'Pond',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 7, 2, 48),
    d: size('Depth', 6, 2, 48),
    wavy: size('Wavy', 0.1, 0, 0.3, 0.05),
    sides: count('Sides', 16, 8, 24),
    path: size('Path round it', 1.5, 0, 4),
    pads: count('Lily pads', 3, 0, 9),
    edge: pick('Kerb', ['paving', 'trim', 'wall_alt', 'wood', 'accent', 'grass'], 'trim'),
  },
  build(o, m) {
    const n = o.sides;
    /** Its shore, `by` metres out from the water's edge. */
    const shore = (by: number, y: number): V3[] =>
      plan(
        Array.from({ length: n }, (_, i): P2 => {
          const a = ((i + 0.5) * TURN) / n;
          const k = 1 + o.wavy * (0.6 * cos(3 * a + 0.8) + 0.4 * sin(2 * a));
          const [x, z] = [(o.w / 2) * k, (o.d / 2) * k];
          return [cos(a) * (x + by), sin(a) * (z + by)];
        }),
      ).map(([x, z]) => [x, y, z]);
    const wide = Math.min(0.5, Math.min(o.w, o.d) * 0.07);
    near(m, () => {
      m.part('pond_kerb', o.edge, (t) =>
        loft(t, [shore(wide, 0), shore(wide, 0.3), shore(0, 0.3), shore(0, 0)]),
      );
      m.part('pond', 'water', (t) => {
        const p = shore(0.02, 0.2);
        for (let i = 0; i < n; i++) t.push(...p[i]!, ...p[(i + 1) % n]!, 0, 0.2, 0);
      });
    });
    afar(m, () =>
      m.part('pond', 'water', (t) => {
        const p = shore(wide * 0.6, 0.2).filter((_, i) => n < 12 || i % 2 === 0);
        cap(t, p, [0, 1, 0]);
      }),
    );
    if (o.path > 0)
      m.part('path', 'paving', (t) => loft(t, [shore(wide + o.path, 0.1), shore(wide - 0.05, 0.1)]));
    const r = Math.min(o.w, o.d) * 0.07;
    for (let k = 0; k < o.pads; k++) {
      const a = k * 2.4 + 0.7;
      const f = 0.36 + 0.2 * (k % 3) * 0.6;
      const [x, z] = [cos(a) * o.w * 0.5 * (f + 0.2), sin(a) * o.d * 0.5 * (f + 0.2)];
      m.part('lily_pad', 'hedge', (t) =>
        cap(
          t,
          ngon(7, r).map(([u, v]): V3 => [x + u, 0.24, z + v]),
          [0, 1, 0],
        ),
      );
      if (k % 2 === 0)
        m.part('lily', 'trim', (t) =>
          lathe(
            t,
            [
              [0, 0.25],
              [r * 0.45, 0.25 + r * 0.5],
              [0, 0.25 + r * 0.3],
            ],
            5,
            x,
            z,
          ),
        );
    }
  },
  host(o) {
    // The lawn it lies in, and the water its pads float on.
    const t: Tris = [];
    box(t, -99, 99, -2, 0.09, -99, 99);
    prismY(t, plan(ngon(12, Math.min(o.w as number, o.d as number) * 0.4)), 0.09, 0.2);
    return t;
  },
});

/** A field of flowers in rows, a colour to each. */
export const field = piece({
  id: 'civ_flower_rows',
  name: 'Rows of flowers',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 12, 2, 48),
    d: size('Depth', 9, 1, 40),
    rows: count('Rows', 5, 1, 14),
    h: size('Height', 0.5, 0.25, 2),
  },
  build(o, m) {
    const step = o.d / o.rows;
    const e = step * 0.36;
    const roles = ['awning', 'sign', 'trim', 'accent', 'metal'] as const;
    roles.forEach((role, k) =>
      m.part('flowers', role, (t) => {
        for (let i = k; i < o.rows; i += roles.length) {
          const z = -o.d / 2 + (i + 0.5) * step;
          prismX(
            t,
            [
              [z - e, 0],
              [z - e * 0.7, o.h],
              [z + e * 0.7, o.h],
              [z + e, 0],
            ],
            -o.w / 2,
            o.w / 2,
          );
        }
      }),
    );
  },
});

/** A great rubber duck, on water or on wheels. It looks to the right, seen from the road. */
export const duck = piece({
  id: 'civ_duck',
  name: 'Toy duck',
  shelf: 'garden',
  sits: 'ground',
  params: {
    s: size('Size', 2.5, 0.5, 10),
    skin: pick('Colour', ['sign', 'trim', 'accent', 'awning', 'wood', 'metal'], 'sign'),
    beak: pick('Beak', ['awning', 'accent', 'sign', 'wood', 'door'], 'awning'),
  },
  build(o, m) {
    const s = o.s;
    // Rings across the duck, from its breast (−x) to its tail: how far along, how wide, foot and back.
    const body = (t: Tris, n: number) => {
      const ring = (x: number, w: number, y0: number, y1: number): V3[] => {
        const [mid, half] = [(y0 + y1) / 2, (y1 - y0) / 2];
        return around(n, 1, Math.PI / n).map(([c, q]) => [x * s, (mid + q * half) * s, -c * w * s]);
      };
      const rings = [
        ring(-0.46, 0.12, 0.2, 0.44),
        ring(-0.36, 0.27, 0.02, 0.54),
        ring(0.02, 0.34, 0, 0.5),
        ring(0.34, 0.22, 0.12, 0.52),
      ];
      const tail: V3 = [0.54 * s, 0.66 * s, 0];
      cap(t, rings[0]!, [-1, 0, 0]);
      loft(t, [...rings, [tail]]);
    };
    const head = (t: Tris, n: number) =>
      lathe(
        t,
        [
          [0, 0.42 * s],
          [0.15 * s, 0.46 * s],
          [0.23 * s, 0.66 * s],
          [0.18 * s, 0.86 * s],
          [0, 0.94 * s],
        ],
        n,
        -0.2 * s,
        0,
      );
    const beak = (t: Tris) => {
      const [x, y] = [-0.38 * s, 0.64 * s];
      const back: V3[] = [
        [x, y - 0.05 * s, 0.1 * s],
        [x, y + 0.07 * s, 0.06 * s],
        [x, y + 0.07 * s, -0.06 * s],
        [x, y - 0.05 * s, -0.1 * s],
      ];
      const tip: V3[] = [
        [x - 0.2 * s, y - 0.03 * s, 0.08 * s],
        [x - 0.2 * s, y + 0.01 * s, 0.06 * s],
        [x - 0.2 * s, y + 0.01 * s, -0.06 * s],
        [x - 0.2 * s, y - 0.03 * s, -0.08 * s],
      ];
      cap(t, back, [1, 0, 0]);
      cap(t, tip, [-1, 0, 0]);
      loft(t, [back, tip]);
    };
    // A duckling is plainer than its mother.
    const small = s < 1.25;
    near(m, () => {
      m.part('duck', o.skin, (t) => body(t, small ? 5 : 8));
      m.part('duck', o.skin, (t) => head(t, small ? 5 : 8));
      m.part('duck_beak', o.beak, beak);
      if (small) return;
      m.part('duck_eye', 'metal', (t) => {
        const [x, y, e] = [-0.33 * s, 0.75 * s, 0.035 * s];
        for (const f of [-1, 1]) box(t, x - e, x + e, y - e, y + e, f * 0.17 * s - e, f * 0.17 * s + e);
      });
      m.part('duck_wing', o.skin, (t) => {
        for (const f of [-1, 1])
          leaf(t, [-0.2 * s, 0.32 * s, f * 0.32 * s], [0.34 * s, 0.4 * s, f * 0.3 * s], 0.13 * s, 0.07 * s, {
            at: 0.35,
            up: [0, 0, f],
          });
      });
    });
    if (s < 2) return;
    afar(m, () => {
      m.part('duck', o.skin, (t) => body(t, 4));
      m.part('duck', o.skin, (t) => head(t, 4));
      m.part('duck_beak', o.beak, beak);
    });
  },
});

/** A bandstand: a round floor with a rail, posts, and a hat of a roof with a gold ball. */
export const bandstand = piece({
  id: 'civ_bandstand',
  name: 'Bandstand',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 2.75, 1.5, 9),
    base: size('Floor’s height', 0.55, 0.25, 2, 0.05),
    h: size('Height of the posts', 2.5, 1.5, 7),
    rise: size('Roof climbs', 1.75, 0.5, 7),
    sides: count('Sides', 8, 6, 12),
    skin: pick('Posts', ['trim', 'wood', 'metal', 'accent'], 'trim'),
    roof: pick('Roof', ROOFS, 'roof'),
    second: pick('Every other side of it', ['same', ...ROOFS], 'same'),
    foot: pick('Foot', ['wall', 'wall_alt', 'trim', 'accent', 'paving', 'wood'], 'wall_alt'),
    rail: yes('Rail', true),
  },
  build(o, m) {
    const { r, base, h, sides: n } = o;
    m.part('bandstand_base', o.foot, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, base],
          [0, base],
        ],
        n,
      ),
    );
    m.part('step', o.foot, (t) => {
      const w = r * 0.32;
      box(t, -w, w, 0, base * 0.5, -r - Math.min(0.5, r * 0.18), -r + 0.05, ['y-']);
    });
    const p = plan(ngon(n, r * 0.9));
    const e = Math.max(0.08, r * 0.035);
    m.part('bandstand_post', o.skin, (t) => {
      for (const [x, z] of p) box(t, x - e, x + e, base, base + h, z - e, z + e, ['y-', 'y+']);
    });
    if (o.rail)
      m.part('bandstand_rail', o.skin, (t) => {
        const y = base + Math.min(0.95, h * 0.35);
        for (let i = 0; i < n; i++) {
          const [a, b] = [p[i]!, p[(i + 1) % n]!];
          // Open at the front, over the step.
          if ((a[1] + b[1]) / 2 < -r * 0.8) continue;
          rod(t, [a[0], y, a[1]], [b[0], y, b[1]], e * 0.7);
        }
      });
    const y = base + h;
    m.part('bandstand_beam', o.skin, (t) =>
      lathe(
        t,
        [
          [r * 0.8, y - 0.02],
          [r * 0.96, y - 0.02],
          [r * 0.96, y + 0.3],
          [r * 0.8, y + 0.3],
          [r * 0.8, y - 0.02],
        ],
        n,
      ),
    );
    const eave = r * 1.14;
    // (Its underside with it, side by side.)
    const rings: P2[] = [
      [0, y + 0.2],
      [eave, y + 0.2],
      [r * 0.62, y + 0.2 + o.rise * 0.36],
      [r * 0.2, y + 0.2 + o.rise * 0.86],
      [0, y + 0.2 + o.rise],
    ];
    m.part('bandstand_roof', o.roof, (t) => segments(t, rings, n, o.second === 'same' ? 'all' : 'even'));
    if (o.second !== 'same') m.part('bandstand_roof', o.second, (t) => segments(t, rings, n, 'odd'));
    m.part('bandstand_ball', 'sign', (t) => {
      const [b, c] = [Math.max(0.18, r * 0.08), y + 0.2 + o.rise];
      lathe(
        t,
        [
          [0, c - b * 0.6],
          [b, c + b * 0.7],
          [0, c + b * 2.2],
        ],
        6,
      );
    });
  },
});

/** Some of a turned shape's sides: all of them, or every other one. */
function segments(t: Tris, line: readonly P2[], n: number, which: 'all' | 'even' | 'odd'): void {
  const rings = line.map(([r, y]) => (r < 1e-6 ? null : plan(ngon(n, r)).map(([x, z]): V3 => [x, y, z])));
  for (let i = 0; i < n; i++) {
    if (which !== 'all' && (i % 2 === 0) !== (which === 'even')) continue;
    for (let j = 0; j + 1 < line.length; j++) {
      const at = (k: number, s: number): V3 => rings[k]?.[s % n] ?? [0, line[k]![1], 0];
      quad(t, at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i));
    }
  }
}

/** A little boat: with oars, with a sail, or a swan. Its bow is to the road. */
export const boat = piece({
  id: 'civ_boat',
  name: 'Little boat',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 3.5, 1.5, 12),
    kind: pick('Kind', ['rowing', 'sail', 'swan'], 'rowing'),
    skin: pick('Hull', ['accent', 'awning', 'sign', 'trim', 'wood', 'door', 'metal'], 'accent'),
    second: pick('Sail and rail', ['trim', 'sign', 'awning', 'accent'], 'trim'),
  },
  build(o, m) {
    const l = o.l;
    const hull = (k: number, y: number, along = k): V3[] =>
      plan([
        [0, -l * 0.5 * along],
        [l * 0.17 * k, -l * 0.2 * along],
        [l * 0.18 * k, l * 0.2 * along],
        [l * 0.12 * k, l * 0.48 * along],
        [-l * 0.12 * k, l * 0.48 * along],
        [-l * 0.18 * k, l * 0.2 * along],
        [-l * 0.17 * k, -l * 0.2 * along],
      ]).map(([x, z]) => [x, y, z]);
    const top = l * 0.17;
    m.part('boat', o.skin, (t) => loft(t, [hull(0.6, 0, 0.86), hull(1, top)]));
    m.part('boat_rail', o.second, (t) =>
      loft(t, [hull(1, top), hull(1.04, top + l * 0.03), hull(0.78, top + l * 0.03, 0.86)]),
    );
    m.part('boat_deck', 'wood', (t) => cap(t, hull(0.8, top + l * 0.02, 0.88), [0, 1, 0]));
    if (o.kind === 'rowing')
      m.part('boat_oar', 'wood', (t) => {
        for (const s of [-1, 1])
          rod(t, [s * l * 0.1, top + l * 0.09, 0], [s * l * 0.42, l * 0.03, l * 0.08], l * 0.012);
      });
    if (o.kind === 'sail') {
      const h = l * 1.05;
      m.part('boat_mast', 'wood', (t) =>
        rod(t, [0, top * 0.5, -l * 0.08], [0, h + l * 0.08, -l * 0.08], l * 0.016),
      );
      m.part('boat_sail', o.second, (t) => {
        const e = l * 0.012;
        prismX(
          t,
          [
            [-l * 0.05, top + l * 0.1],
            [l * 0.4, top + l * 0.13],
            [-l * 0.05, h],
          ],
          -e,
          e,
        );
        prismX(
          t,
          [
            [-l * 0.11, top + l * 0.1],
            [-l * 0.11, h * 0.86],
            [-l * 0.46, top + l * 0.08],
          ],
          -e,
          e,
        );
      });
    }
    if (o.kind === 'swan') {
      m.part('swan_neck', o.second, (t) => {
        const [a, b, c, d]: V3[] = [
          [0, top * 0.6, -l * 0.36],
          [0, l * 0.42, -l * 0.45],
          [0, l * 0.62, -l * 0.36],
          [0, l * 0.6, -l * 0.5],
        ];
        rod(t, a!, b!, l * 0.065, 5, l * 0.05);
        rod(t, b!, c!, l * 0.055, 5);
        rod(t, c!, d!, l * 0.075, 5, l * 0.055);
      });
      m.part('swan_beak', 'awning', (t) =>
        leaf(t, [0, l * 0.6, -l * 0.46], [0, l * 0.55, -l * 0.66], l * 0.045, l * 0.04, { at: 0.3 }),
      );
      m.part('swan_wing', o.second, (t) => {
        for (const s of [-1, 1])
          leaf(t, [s * l * 0.17, top, -l * 0.22], [s * l * 0.2, l * 0.46, l * 0.5], l * 0.13, l * 0.05, {
            at: 0.45,
            up: [s, 0, 0],
          });
      });
    }
  },
});

/** A humpbacked bridge over a pond, from side to side. */
export const bridge = piece({
  id: 'civ_bridge',
  name: 'Humpbacked bridge',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 10, 3, 40),
    d: size('Width', 2.5, 1, 8),
    rise: size('Height of its middle', 2, 0.5, 8),
    skin: pick('Sides', [...WALLS, 'awning', 'sign'], 'trim'),
    deck: pick('Deck', ['paving', 'wood', 'trim', 'metal'], 'paving'),
  },
  build(o, m) {
    const x = o.w / 2;
    const n = 6;
    /** Its curve from one side to the other, `by` metres up. */
    const curve = (by: number, k = 1): P2[] =>
      Array.from({ length: n + 1 }, (_, i): P2 => {
        const u = (2 * i) / n - 1;
        return [u * x * k, Math.max(0, o.rise * (1 - u * u) + by)];
      });
    const rail = Math.min(0.9, 0.4 + o.rise * 0.2);
    m.part('bridge_deck', o.deck, (t) =>
      prismZ(
        t,
        [...curve(0.02).reverse(), [-x, 0], ...curve(-0.35, 0.86).slice(1, -1), [x, 0]],
        -o.d / 2,
        o.d / 2,
      ),
    );
    m.part('bridge_side', o.skin, (t) => {
      const line: P2[] = [...curve(rail).reverse(), [-x, 0], ...curve(-0.6, 0.84).slice(1, -1), [x, 0]];
      for (const s of [-1, 1]) {
        const [a, b] = [s * (o.d / 2 - 0.02), s * (o.d / 2 + 0.28)];
        prismZ(t, line, Math.min(a, b), Math.max(a, b));
      }
    });
  },
});

/** A maze of hedges: rings, each with a gap on the other side from the last. */
export const maze = piece({
  id: 'civ_maze',
  name: 'Hedge maze',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 13, 6, 40),
    d: size('Depth', 13, 6, 40),
    h: size('Height', 1.5, 0.5, 4),
    rings: count('Rings', 4, 2, 7),
    thick: size('Thickness', 0.75, 0.25, 2),
  },
  build(o, m) {
    const step = Math.min(o.w, o.d) / 2 / (o.rings + 0.6);
    const e = Math.min(o.thick, step * 0.6);
    const gap = Math.max(0.5, step - e) * 1.05;
    for (let k = 0; k < o.rings; k++)
      m.part('maze', 'hedge', (t) => {
        const [x, z] = [o.w / 2 - k * step, o.d / 2 - k * step];
        const wall = (x0: number, x1: number, z0: number, z1: number) =>
          box(t, x0, x1, 0, o.h, z0, z1, ['y-']);
        const s = k % 2 ? 1 : -1;
        // The side with the gap in it, off its middle, first one way and then the other.
        const mid = k ? (k % 4 < 2 ? 1 : -1) * Math.min(x - e, step * 1.4) * 0.5 : 0;
        const [a, b] = s < 0 ? [-z, -z + e] : [z - e, z];
        wall(-x, mid - gap / 2, a, b);
        wall(mid + gap / 2, x, a, b);
        const [c, d] = s < 0 ? [z - e, z] : [-z, -z + e];
        wall(-x, x, c, d);
        // (Their ends run a little way into the hedges they meet.)
        const [in1, out1] = [z - e * 0.6, x - 0.02];
        wall(-out1, -x + e, -in1, in1);
        wall(x - e, out1, -in1, in1);
        // One hedge across the way round, so there is a wrong turning.
        if (k < o.rings - 1) {
          const q = (k % 2 ? 1 : -1) * z * 0.3;
          if (k % 2) wall(-x + e * 0.6, -x + step + 0.1, q - e / 2, q + e / 2);
          else wall(x - step - 0.1, x - e * 0.6, q - e / 2, q + e / 2);
        }
      });
  },
});

/** A round green hill with a path that winds up it. */
export const hill = piece({
  id: 'civ_hill',
  name: 'Hill with a winding path',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 2, 20),
    h: size('Height', 4, 1, 14),
    top: size('Radius of its top', 1.5, 0.5, 8),
    turns: size('Times round', 1.5, 0.25, 3),
    sides: count('Sides', 12, 8, 16),
  },
  build(o, m) {
    const n = o.sides;
    const top = Math.min(o.top, o.r * 0.7);
    m.part('hill', 'grass', (t) =>
      lathe(
        t,
        [
          [o.r, 0],
          [top, o.h],
          [0, o.h],
        ],
        n,
      ),
    );
    // The path runs corner to corner of the hill's sides, so it lies flat on each of them.
    const [low, high] = [ngon(n, o.r), ngon(n, top)];
    const steps = Math.max(2, Math.round(o.turns * n));
    const wide = 0.16;
    // From the front, and round.
    const first = low.reduce(
      (b, p, i) => (p[1] - Math.abs(p[0]) * 0.01 < low[b]![1] - Math.abs(low[b]![0]) * 0.01 ? i : b),
      0,
    );
    const at = (i: number, k: number): V3 => {
      const q = Math.min(1, Math.max(0, k));
      const j = (first + i) % n;
      const [a, b] = [low[j]!, high[j]!];
      return [a[0] + (b[0] - a[0]) * q, o.h * q + 0.07, a[1] + (b[1] - a[1]) * q];
    };
    m.part('path', 'paving', (t) => {
      for (let i = 0; i < steps; i++) {
        const [a, b] = [i / steps, (i + 1) / steps].map((k) => k * (0.97 - wide));
        quad(t, at(i, a!), at(i + 1, b!), at(i + 1, b! + wide), at(i, a! + wide));
      }
    });
  },
  host(o) {
    // The ground, and the hill itself under its path.
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    const [r, h] = [o.r as number, o.h as number];
    const top = Math.min(o.top as number, r * 0.7);
    lathe(
      t,
      [
        [0, 0.07],
        [r, 0.07],
        [top, h + 0.07],
        [0, h + 0.07],
      ],
      o.sides as number,
    );
    return t;
  },
});

/** A palm: a leaning trunk and a crown of drooping leaves. */
export const palm = piece({
  id: 'civ_palm',
  name: 'Palm',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 1.5, 24),
    r: size('Reach of its leaves', 2.5, 0.75, 9),
    leaves: count('Leaves', 7, 5, 12),
    lean: size('Leans', 0.5, 0, 4),
  },
  build(o, m) {
    const { h, r } = o;
    const e = Math.max(0.12, h * 0.03);
    const knee: V3 = [o.lean * 0.3, h * 0.55, 0];
    const top: V3 = [o.lean, h * 0.92, 0];
    m.part('palm_trunk', 'wood', (t) => {
      rod(t, [0, 0, 0], knee, e * 1.3, 5, e);
      rod(t, add(knee, [0, -e * 0.5, 0]), top, e, 5, e * 0.85);
    });
    m.part('palm_leaves', 'hedge', (t) => {
      for (let i = 0; i < o.leaves; i++) {
        const a = ((i + 0.25) * TURN) / o.leaves;
        const [c, s] = [cos(a), sin(a)];
        const drop = (i % 2 ? 0.42 : 0.14) * r;
        const tip: V3 = [top[0] + c * r, top[1] - drop, top[2] + s * r];
        leaf(t, add(top, [0, 0.05, 0]), tip, r * 0.2, r * 0.07, { at: 0.42, lift: r * 0.34 });
      }
    });
  },
});

const FLOWERS = ['daisy', 'sunflower', 'tulip', 'bell'] as const;

/** A flower as tall as a house. */
export const flower = piece({
  id: 'civ_flower',
  name: 'Giant flower',
  shelf: 'garden',
  sits: 'ground',
  params: {
    kind: pick('Kind', FLOWERS, 'daisy'),
    h: size('Height', 12, 2, 40),
    r: size('Radius of the flower', 4, 1, 14),
    petals: count('Petals', 9, 5, 16),
    skin: pick(
      'Petals’ colour',
      ['trim', 'awning', 'sign', 'accent', 'wall', 'wall_alt', 'door', 'roof'],
      'trim',
    ),
    heart: pick('Heart’s colour', ['sign', 'wood', 'accent', 'awning', 'trim', 'metal'], 'sign'),
    leaves: yes('Leaves', true),
  },
  build(o, m) {
    near(m, () => flowerParts(o, m));
    if (o.h < 6) return;
    // Across the city: a stem, a bright shape on it, and its heart.
    const { r } = o;
    const { e, cup, neck } = flowerSize(o);
    afar(m, () => {
      m.part('stem', 'hedge', (t) => {
        const ring = (y: number): V3[] => plan(ngon(3, e * 1.3)).map(([x, z]) => [x, y, z]);
        loft(t, [ring(0), ring(neck)]);
      });
      if (o.kind === 'tulip' || o.kind === 'bell') {
        const y = o.kind === 'tulip' ? neck - 0.1 : neck - r * 1.6;
        const [low, wide, high]: [P2, P2, P2] =
          o.kind === 'tulip'
            ? [
                [r * 0.3, y],
                [r, y + cup * 0.45],
                [r * 0.8, y + cup * 0.95],
              ]
            : [
                [r, y],
                [r * 0.62, y + r * 0.7],
                [r * 0.2, y + r * 1.6],
              ];
        m.part('petal', o.skin, (t) => lathe(t, [low, wide, high], 6));
        const [at, wd] = o.kind === 'tulip' ? [y + cup * 0.8, 0.86] : [y + r * 0.05, 0.96];
        m.part('flower_heart', o.kind === 'tulip' ? o.heart : o.skin, (t) =>
          cap(
            t,
            ngon(6, r * wd).map(([x, z]): V3 => [x, at, z]),
            [0, 1, 0],
          ),
        );
        return;
      }
      const { look, on } = flowerFace(neck);
      const n = o.petals * 2;
      m.part('petal', o.skin, (t) => {
        for (let i = 0; i < n; i++) {
          const p = (k: number) => on(((k + 1) * TURN) / n, r * (k % 2 ? 0.62 : 1), r * 0.1);
          const [u, v, c] = [p(i), p((i + 1) % n), on(0, 0, r * 0.05)];
          t.push(...u, ...v, ...c, ...v, ...u, ...c);
        }
      });
      m.part('flower_heart', o.heart, (t) => {
        const q = o.kind === 'sunflower' ? 0.52 : 0.34;
        for (const f of [1, -1])
          cap(t, about(on(0, 0, r * (f > 0 ? 0.24 : 0)), look, r * q, 6), [
            look[0] * f,
            look[1] * f,
            look[2] * f,
          ]);
      });
    });
  },
});

type Flower = {
  kind: (typeof FLOWERS)[number];
  h: number;
  r: number;
  petals: number;
  skin: Role;
  heart: Role;
  leaves: boolean;
};

/** How thick its stem is, how tall its cup, and how high the stem goes: to a cup's foot, or to the back of a face. */
function flowerSize({ kind, h, r }: Flower) {
  const cup = kind === 'tulip' ? r * 1.5 : r * 0.9;
  const neck = Math.max(h * 0.35, kind === 'bell' ? h - r * 0.3 : kind === 'tulip' ? h - cup : h - r * 0.75);
  return { e: Math.max(0.12, r * 0.07), cup, neck };
}

/** The face of an open flower, which looks up and to the road: a place on it by angle, reach and how far out. */
function flowerFace(neck: number) {
  const look = unit([0, 0.8, -0.6]);
  const side: V3 = [1, 0, 0];
  const up = unit(cross(side, look));
  const on = (a: number, k: number, by: number): V3 =>
    add(add(add([0, neck, 0], side, cos(a) * k), up, sin(a) * k), look, by);
  return { look, on };
}

function flowerParts(o: Flower, m: Maker): void {
  const { r } = o;
  const { e, cup, neck } = flowerSize(o);
  const hangs = o.kind === 'bell';
  const bend: V3 = [0, neck * 0.55, e];
  const top: V3 = [0, neck, 0];
  m.part('stem', 'hedge', (t) => {
    rod(t, [0, e * 0.15, 0], bend, e * 1.3, 5, e);
    rod(t, add(bend, [0, -e * 0.4, 0]), top, e, 5);
  });
  if (o.leaves)
    m.part('stem_leaf', 'hedge', (t) => {
      for (const s of [-1, 1])
        leaf(
          t,
          [0, neck * 0.04, 0],
          [s * r * 0.95, neck * (s < 0 ? 0.5 : 0.62), -r * 0.12],
          r * 0.24,
          r * 0.08,
          { at: 0.55, lift: r * 0.12 },
        );
    });
  if (o.kind === 'daisy' || o.kind === 'sunflower') {
    const { look, on } = flowerFace(neck);
    const q = o.kind === 'sunflower' ? 0.52 : 0.32;
    m.part('petal', o.skin, (t) => {
      for (let i = 0; i < o.petals; i++) {
        const a = ((i + 0.5) * TURN) / o.petals;
        const wide = Math.min(r * 0.4, ((r * 0.72 * TURN) / o.petals) * 0.52);
        leaf(t, on(a, r * q * 0.6, 0.05), on(a, r, r * 0.12), wide, r * 0.06, { at: 0.6, up: look });
      }
    });
    m.part('flower_heart', o.heart, (t) => {
      const ring = (k: number, by: number) => about(add(top, look, by), look, r * k, 9);
      const rings = [ring(q * 0.8, -r * 0.08), ring(q, r * 0.1), ring(q * 0.66, r * 0.24)];
      loft(t, rings);
      cap(t, rings[0]!, [-look[0], -look[1], -look[2]]);
      cap(t, rings[2]!, look);
    });
    return;
  }
  // A cup of petals: their points stand up (a tulip) or curl out below (a bell).
  const n = 6;
  const ring = (k: number, y: number, point = 0): V3[] =>
    plan(
      Array.from({ length: n * 2 }, (_, i) => {
        const a = (i * Math.PI) / n;
        return [cos(a) * r * k, sin(a) * r * k] as P2;
      }),
    ).map(([x, z], i) => [x, y + (i % 2 ? point : 0), z]);
  if (hangs) {
    const y = neck - r * 1.5;
    m.part('petal', o.skin, (t) =>
      loft(t, [
        [[0, y + r * 0.5, 0]],
        ring(0.82, y, -r * 0.24),
        ring(1, y, -r * 0.24),
        ring(0.66, y + r * 0.5),
        ring(0.56, y + r * 1.1),
        ring(0.2, y + r * 1.55),
        [[0, y + r * 1.62, 0]],
      ]),
    );
    m.part('flower_heart', o.heart, (t) =>
      lathe(
        t,
        [
          [0, y - r * 0.4],
          [r * 0.2, y - r * 0.2],
          [r * 0.12, y + r * 0.3],
          [0, y + r * 0.6],
        ],
        6,
      ),
    );
    return;
  }
  const y = neck - 0.1;
  m.part('petal', o.skin, (t) =>
    loft(t, [
      [[0, y, 0]],
      ring(0.62, y + cup * 0.1),
      ring(1, y + cup * 0.42),
      ring(0.86, y + cup * 0.72, cup * 0.28),
      ring(0.66, y + cup * 0.72, cup * 0.24),
      [[0, y + cup * 0.5, 0]],
    ]),
  );
  m.part('flower_heart', o.heart, (t) =>
    lathe(
      t,
      [
        [0, y + cup * 0.45],
        [r * 0.22, y + cup * 0.55],
        [r * 0.16, y + cup * 0.8],
        [0, y + cup * 0.88],
      ],
      6,
    ),
  );
}

// ---------------------------------------------------------------- the sights

const CABINS = ['awning', 'sign', 'accent', 'door'] as const;

/** An observation wheel, facing the road: two rims, spokes, cabins in four colours, on legs. */
export const wheel = piece({
  id: 'civ_wheel',
  name: 'Observation wheel',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 16, 5, 22),
    foot: size('Lowest cabin’s height', 1.5, 0.5, 6),
    n: count('Cabins', 12, 6, 20),
    rim: pick('Rim', ['trim', 'metal', 'sign', 'accent', 'awning'], 'trim'),
    spoke: pick('Spokes', ['metal', 'trim', 'sign', 'accent'], 'metal'),
    leg: pick('Legs', ['metal', 'trim', 'accent', 'sign', 'awning'], 'metal'),
    lamps: yes('Lamps round the rim', true),
  },
  build(o, m) {
    const { r, n } = o;
    const c = Math.min(r * 0.17, ((TURN * r) / n) * 0.36);
    const y = o.foot + r + c * 1.7;
    const z = c * 0.62;
    const at = (a: number, k: number, zz: number): V3 => [sin(a) * k, y - cos(a) * k, zz];
    // It goes round with its cabins hanging level: a minute and a half for a great one.
    const goes = {
      at: [0, y, 0] as V3,
      axis: [0, 0, 1] as V3,
      by: 'power' as const,
      rate: turnsFor(r, 1.2, 2),
    };
    const rotor = () => {
      const flats = n * 2;
      const e = Math.max(0.16, r * 0.018);
      for (const s of [-1, 1])
        m.part('rim', o.rim, (t) => {
          // A square hoop: rings of points, joined up all the way round.
          const [z0, z1] = [s * z - e * 0.8, s * z + e * 0.8];
          const hoop = (k: number, zz: number) =>
            Array.from({ length: flats }, (_, i) => at((i * TURN) / flats, k, zz));
          const [a, b, d, f] = [hoop(r + e, z0), hoop(r + e, z1), hoop(r - e, z1), hoop(r - e, z0)];
          for (const [p, q] of [
            [a, b],
            [b, d],
            [d, f],
            [f, a],
          ] as const)
            for (let i = 0; i < flats; i++) {
              const j = (i + 1) % flats;
              quad(t, p[i]!, p[j]!, q[j]!, q[i]!);
            }
        });
      for (const s of [-1, 1])
        m.part('spoke', o.spoke, (t) => {
          for (let i = 0; i < n; i++) {
            const a = ((i + 0.5) * TURN) / n;
            rod(t, at(a, r * 0.06, s * z * 1.1), at(a, r - e * 0.5, s * z), e * 0.42, 3);
          }
        });
      m.part('rim_tie', o.rim, (t) => {
        for (let i = 0; i < n; i++) rod(t, at((i * TURN) / n, r, -z), at((i * TURN) / n, r, z), e * 0.6, 3);
      });
      if (o.lamps)
        // (Shop glass, called a lobby's: lit every night.)
        m.part('rim_lobby', 'shop_glass', (t) => {
          for (const s of [-1, 1])
            for (let i = 0; i < flats; i++) {
              const a = ((i + 0.5) * TURN) / flats;
              const [x, yy] = at(a, r * cos(Math.PI / flats), 0);
              const [q, z0] = [e * 1.3, s * (z + e * 0.7)];
              const base: V3[] = [
                [x - q, yy, z0],
                [x, yy - q, z0],
                [x + q, yy, z0],
                [x, yy + q, z0],
              ];
              for (let k = 0; k < 4; k++) {
                const [u, v] = [base[k]!, base[(k + 1) % 4]!];
                t.push(...(s > 0 ? [...u, ...v] : [...v, ...u]), x, yy, s * (z + e * 1.9));
              }
            }
        });
      m.part('hub', 'sign', (t) => {
        rod(t, [0, y, -z * 1.7], [0, y, z * 1.7], r * 0.09, 10);
      });
    };
    m.in('wheel_rotor', () => m.turn(goes, rotor));
    // The cabins hang level under the rim.
    const cabin = (i: number, make: () => void) =>
      m.in('gondola', () => m.turn(goes, () => m.level(at((i * TURN) / n, r, 0), make)));
    for (let i = 0; i < n; i++)
      cabin(i, () => {
        const [x, yy] = at((i * TURN) / n, r, 0);
        const [w, h] = [c * 0.62, c * 1.15];
        const top = yy - c * 0.42;
        const skin = CABINS[i % CABINS.length]!;
        m.part('gondola_cabin', skin, (t) =>
          lathe(
            t,
            [
              [0, top - h],
              [w * 0.7, top - h],
              [w, top - h * 0.74],
              [w, top - h * 0.5],
              [0, top - h * 0.5],
            ],
            6,
            x,
            0,
          ),
        );
        m.part('window_glass', 'glass', (t) =>
          lathe(
            t,
            [
              [w * 0.94, top - h * 0.5],
              [w * 0.94, top - h * 0.12],
            ],
            6,
            x,
            0,
          ),
        );
        m.part('gondola_roof', skin, (t) =>
          lathe(
            t,
            [
              [0, top - h * 0.12],
              [w * 1.1, top - h * 0.12],
              [0, top + h * 0.2],
            ],
            6,
            x,
            0,
          ),
        );
        m.part('gondola_arm', o.rim, (t) => box(t, x - 0.07, x + 0.07, top, yy, -0.07, 0.07));
      });
    // Two A-shaped legs, and the feet they stand on.
    const [lx, lz, e] = [r * 0.52, z * 1.7 + r * 0.16, Math.max(0.22, r * 0.032)];
    m.part('leg', o.leg, (t) => {
      for (const s of [-1, 1])
        for (const q of [-1, 1]) rod(t, [q * lx, 0, s * lz], [0, y, s * z * 1.65], e * 1.25, 4, e * 0.8);
    });
    m.part('leg_tie', o.leg, (t) => {
      for (const s of [-1, 1]) {
        const k = 0.36;
        const p = (q: number): V3 => mix([q * lx, 0, s * lz], [0, y, s * z * 1.65], k);
        rod(t, p(-1), p(1), e * 0.6);
      }
    });
    m.part('leg_foot', 'trim', (t) => {
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          box(t, q * lx - e * 2.4, q * lx + e * 2.4, 0, e * 1.8, s * lz - e * 2.4, s * lz + e * 2.4, ['y-']);
    });
  },
});

/** A scallop shell for a hall's roof: ribs that fan out from its hinge at the back, its lip lifted over the way in. */
export const shell = piece({
  id: 'civ_shell',
  name: 'Scallop-shell hall',
  shelf: 'roofs',
  sits: 'ground',
  params: {
    w: size('Width', 60, 10, 116, 1),
    d: size('Depth', 40, 8, 80, 1),
    h: size('Height', 18, 4, 40, 0.5),
    lip: size('Height of the way in', 9, 2, 30, 0.5),
    ribs: count('Ribs', 9, 5, 17),
    skin: pick('Ribs', ['accent', 'awning', 'sign', 'trim', 'wall', 'wall_alt', 'roof', 'metal'], 'accent'),
    second: pick('Every other rib', ['trim', 'accent', 'awning', 'sign', 'wall', 'wall_alt', 'roof'], 'trim'),
    glass: yes('Glass under the lip', true),
    rings: yes('Colours in rings, not ribs', false),
  },
  build(o, m) {
    const { w, d, h, ribs } = o;
    const lip = Math.min(o.lip, h * 0.85);
    const STEPS = [0, 0.14, 0.32, 0.54, 0.78, 1];
    const reach = 1.78;
    const z0 = d / 2 - d * 0.36;
    /** A place on the shell: `u` across from −1 to 1, `s` from the hinge to the lip, raised by `by`. */
    const at = (u: number, s: number, by: number, far = 1): V3 => {
      const a = u * reach;
      const [c, q] = [cos(a), sin(a)];
      const hx = u * w * 0.09;
      const hz = d / 2 - d * 0.03 * (1 - u * u) - d * 0.015;
      const lx = (w / 2) * 0.955 * q * far;
      const lz = z0 - d * 0.6 * c * far * (c > 0 ? 1 : 0.55);
      // The lip is highest in its middle and comes down to the ground on either side.
      const edge = lip * Math.max(0, c) * (1.35 - 0.35 * Math.max(0, c));
      const swell = (h - edge * 0.62) * cos(u * 1.32);
      const y = edge * s + swell * sin(Math.PI * (s * 0.84 + 0.16 * s * s)) * (1 - 0.12 * s);
      return [hx + (lx - hx) * s, Math.max(0, y) + by, hz + (lz - hz) * s];
    };
    const thick = Math.max(0.35, h * 0.035);
    for (let k = 0; k < ribs; k++) {
      const [u0, u1] = [-1 + (2 * k) / ribs, -1 + (2 * (k + 1)) / ribs];
      const u = (f: number) => u0 + (u1 - u0) * f;
      const rib = (w / ribs) * 0.24;
      const rings = STEPS.map((s): V3[] => {
        const up = rib * (0.25 + 0.75 * s);
        return [
          at(u(0), s, thick),
          at(u(0.28), s, thick + up, 1 + 0.045 * s),
          at(u(0.72), s, thick + up, 1 + 0.045 * s),
          at(u(1), s, thick),
          at(u(1), s, 0),
          at(u(0), s, 0),
        ];
      });
      /** Some of the rib, by the steps along it; `ends` closes its hinge and its lip. */
      const part = (t: Tris, steps: (j: number) => boolean) => {
        const n = 6;
        for (let j = 0; j + 1 < rings.length; j++) {
          if (!steps(j)) continue;
          for (let i = 0; i < n; i++) {
            const [a, b] = [rings[j]!, rings[j + 1]!];
            quad(t, a[i]!, a[(i + 1) % n]!, b[(i + 1) % n]!, b[i]!);
          }
        }
        if (steps(0)) cap(t, rings[0]!, [0, 0, 1]);
        if (!steps(rings.length - 2)) return;
        const l = rings[rings.length - 1]!;
        // The rim of the lip, from its middle.
        const heart = mix(mix(l[1]!, l[2]!, 0.5), mix(l[4]!, l[5]!, 0.5), 0.5);
        for (let i = 0; i < n; i++) {
          const [a, b] = [l[i]!, l[(i + 1) % n]!];
          t.push(...a, ...b, ...heart);
        }
      };
      if (!o.rings) {
        m.part('shell', k % 2 ? o.second : o.skin, (t) => part(t, () => true));
        continue;
      }
      // A shell grows ring by ring: pale at its hinge, then bands, the widest at its lip.
      const pale = (j: number) => j === 0 || j === 2;
      m.part('shell', o.skin, (t) => part(t, (j) => !pale(j)));
      m.part('shell', o.second, (t) => part(t, pale));
    }
    if (!o.glass) return;
    // Panes between the ribs, standing back under the lip, with a post at each valley.
    const s = 0.86;
    const e = 0.3;
    for (let k = 1; k + 1 < ribs; k++) {
      const [a, b] = [at(-1 + (2 * k) / ribs, s, 0), at(-1 + (2 * (k + 1)) / ribs, s, 0)];
      if (Math.min(a[1], b[1]) < 1.2) continue;
      const l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const [nx, nz] = [((b[2] - a[2]) / l) * e, (-(b[0] - a[0]) / l) * e];
      const slab = (t: Tris, f0: number, f1: number, by: number, foot: number, over: number) => {
        const p = (f: number, out: number, y: number): V3 => [
          a[0] + (b[0] - a[0]) * f + nx * out,
          y,
          a[2] + (b[2] - a[2]) * f + nz * out,
        ];
        const y = (f: number) => a[1] + (b[1] - a[1]) * f + over;
        const f = [f1, f0, f0, f1];
        const out = [by, by, -1, -1];
        const low = f.map((k, i) => p(k, out[i]!, foot));
        const high = f.map((k, i) => p(k, out[i]!, y(k)));
        loft(t, [low, high]);
        cap(t, low, [0, -1, 0]);
        cap(t, high, [0, 1, 0]);
      };
      m.part('shell_lobby', 'shop_glass', (t) => slab(t, 0.02, 0.98, 0, 0, 0.1));
      m.part('mullion', 'trim', (t) => slab(t, 0, 0.045, 1.4, 0, 0.15));
      m.part('mullion', 'trim', (t) =>
        slab(t, 0.045, 1, 0.6, Math.min(a[1], b[1]) * 0.36, -Math.min(a[1], b[1]) * 0.6),
      );
    }
  },
});

/** The lower half of the shell, laid flat before it: a fan of ribs to walk on, its edge in scallops. */
export const fan = piece({
  id: 'civ_shell_floor',
  name: 'Scallop-shell floor',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 50, 8, 100, 1),
    d: size('Depth', 20, 4, 48, 1),
    ribs: count('Ribs', 9, 5, 17),
    skin: pick('Ribs', COLOUR, 'accent'),
    second: pick('Every other rib', [...COLOUR, 'paving'], 'trim'),
  },
  build(o, m) {
    const { w, d, ribs } = o;
    /** A place on it: `u` across from −1 to 1, `s` from its hinge (at the back) to its scalloped edge. */
    const at = (u: number, s: number, y: number): V3 => {
      const a = u * 1.45;
      return [u * w * 0.1 * (1 - s) + sin(a) * w * 0.5 * s, y, d / 2 - cos(a) * d * s * 0.97 - (1 - s) * 0.2];
    };
    for (let k = 0; k < ribs; k++)
      m.part('shell_floor', k % 2 ? o.second : o.skin, (t) => {
        const u = (f: number) => -1 + (2 * (k + f)) / ribs;
        const line = (y: number): V3[] => [
          at(u(1), 0, y),
          at(u(0), 0, y),
          at(u(0), 0.95, y),
          at(u(0.25), 1, y),
          at(u(0.75), 1, y),
          at(u(1), 0.95, y),
        ];
        const [low, high] = [line(0), line(0.16)];
        const n = low.length;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          quad(t, high[i]!, high[j]!, low[j]!, low[i]!);
        }
        for (let i = 1; i + 1 < n; i++) t.push(...high[0]!, ...high[i + 1]!, ...high[i]!);
      });
  },
});

/** A great arch made of rings, one inside another, each standing out further than the last. */
export const ringArch = piece({
  id: 'civ_ring_arch',
  name: 'Arch of rings',
  shelf: 'walls',
  sits: 'ground',
  params: {
    span: size('Width of the opening', 14, 3, 30),
    legs: size('Height of its legs', 10, 0, 40),
    rings: count('Rings', 4, 1, 6),
    wide: size('Width of a ring', 2.25, 0.5, 6),
    d: size('Depth of the inner ring', 8, 1, 24),
    step: size('Each next one shallower by', 1.25, 0, 4),
    flats: count('Flats of its curve', 12, 6, 16),
    studs: count('Studs on the outer ring', 0, 0, 24),
    stud: pick('Studs’ colour', [...COLOUR, 'shop_glass'], 'sign'),
    a: pick('First ring', ['sign', ...WALLS, 'awning', 'roof'], 'sign'),
    b: pick('Second ring', [...WALLS, 'awning', 'sign', 'roof'], 'wall'),
    c: pick(
      'Third ring',
      ['metal', 'wall', 'wall_alt', 'trim', 'accent', 'wood', 'awning', 'sign', 'roof'],
      'metal',
    ),
  },
  build(o, m) {
    const n = o.flats;
    const line = (r: number): P2[] => [
      [r, 0],
      ...(o.legs > 0 ? [[r, o.legs] as P2] : []),
      ...Array.from({ length: n - 1 }, (_, i): P2 => {
        const a = ((i + 1) * Math.PI) / n;
        return [cos(a) * r, o.legs + sin(a) * r];
      }),
      ...(o.legs > 0 ? [[-r, o.legs] as P2] : []),
      [-r, 0],
    ];
    for (let k = 0; k < o.rings; k++) {
      const r = o.span / 2 + k * o.wide;
      const z = Math.max(0.5, o.d - 2 * k * o.step) / 2;
      const role = [o.a, o.b, o.c][k % 3]!;
      m.part(role === 'wall_alt' ? 'wall_alt' : 'arch_ring', role, (t) => {
        const [p, q] = [line(r), line(r + o.wide)];
        for (let i = 0; i + 1 < p.length; i++) {
          const [a, b, c, d] = [p[i]!, p[i + 1]!, q[i + 1]!, q[i]!];
          const v = (x: P2, zz: number): V3 => [x[0], x[1], zz];
          // Its faces to the road and away from it, the inside of the ring and the outside.
          quad(t, v(a, -z), v(b, -z), v(c, -z), v(d, -z));
          quad(t, v(d, z), v(c, z), v(b, z), v(a, z));
          quad(t, v(a, z), v(b, z), v(b, -z), v(a, -z));
          quad(t, v(d, -z), v(c, -z), v(c, z), v(d, z));
        }
        // Its two feet.
        for (const s of [-1, 1]) {
          const [x0, x1] = s > 0 ? [r, r + o.wide] : [-r - o.wide, -r];
          quad(t, [x0, 0, -z], [x1, 0, -z], [x1, 0, z], [x0, 0, z]);
        }
      });
    }
    if (!o.studs) return;
    // Studs along the outer ring's faces, up one leg, round the curve and down the other.
    const k = o.rings - 1;
    const [r, z] = [o.span / 2 + (k + 0.5) * o.wide, Math.max(0.5, o.d - 2 * k * o.step) / 2];
    const long = 2 * o.legs + Math.PI * r;
    const e = o.wide * 0.24;
    m.part(o.stud === 'shop_glass' ? 'stud_lobby' : 'arch_stud', o.stud, (t) => {
      for (let i = 0; i < o.studs; i++) {
        const l = ((i + 0.5) / o.studs) * long;
        const a = (l - o.legs) / r;
        const [x, y] =
          a < 0 ? [r, l] : a > Math.PI ? [-r, long - l] : [cos(a) * r * 0.995, o.legs + sin(a) * r * 0.995];
        for (const q of [-1, 1]) {
          const base = [-1, 0, 1, 2].map((c): V3 => [
            x + cos((c * Math.PI) / 2) * e,
            y + sin((c * Math.PI) / 2) * e,
            q * (z - 0.02),
          ]);
          for (let c = 0; c < 4; c++) {
            const [u, v] = [base[c]!, base[(c + 1) % 4]!];
            t.push(...(q > 0 ? [...u, ...v] : [...v, ...u]), x, y, q * (z + e * 0.7));
          }
        }
      }
    });
  },
});

/** A clock's pendulum: a rod with a gold weight. */
export const pendulum = piece({
  id: 'civ_pendulum',
  name: 'Pendulum',
  shelf: 'windows',
  sits: 'wall',
  params: {
    l: size('Length', 8, 1.5, 30),
    r: size('Radius of the weight', 1, 0.25, 4),
    skin: pick('Colour', ['sign', 'metal', 'accent', 'trim'], 'sign'),
  },
  build(o, m) {
    const e = Math.max(0.07, o.r * 0.13);
    const y = o.r;
    // (As long as a real one takes for its length, and no further to the side than its case is wide.)
    const beat = 60 / (TURN * Math.sqrt(o.l / 9.8));
    const swing = Math.min(0.2, (o.r * 0.9) / o.l);
    m.turn({ at: [0, o.l, 0], axis: [0, 0, 1], by: 'power', rate: beat, swing }, () => {
      m.part('pendulum_rod', o.skin, (t) => box(t, -e, e, y, o.l, -0.2, 0, ['z+']));
      m.part('pendulum', o.skin, (t) => {
        const up = (r: number): P2[] => around(12, r, Math.PI / 12).map(([a, b]) => [a, b + y]);
        const ring = (r: number, z: number) => plan(up(r)).map(([a, b]): V3 => [a, b, z]);
        loft(t, [ring(o.r, 0), ring(o.r, -0.25), ring(o.r * 0.72, -0.4)]);
        cap(t, ring(o.r * 0.72, -0.4), [0, 0, -1]);
      });
    });
  },
});
