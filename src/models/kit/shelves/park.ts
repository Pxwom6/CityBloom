import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import { drawn, nearer, turnsFor } from '../drawing';
import { box, cap, lathe, loft, prismY, quad, rect, tri, type P2, type Tris, type V3 } from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * The theme park's rides and stalls (docs/plans/theme-park.md): bright toys that say what they are from far above, each
 * with one joke or one jewel in it, and toy people aboard. A shelf of its own that only the park brings along
 * (`../parkPieces.ts`): the city's buildings, the builder and the first download know nothing of it.
 *
 * What goes round, swings and bobs is a turn (`Maker.turn`), so it costs no draw call and stands still when the ride
 * is shut. Riders are parts called `rider…`: left out from afar, and by a ride made without them (`riders: false`).
 */

const TURN = Math.PI * 2;
const BRIGHT = ['awning', 'sign', 'accent', 'door', 'frame', 'trim', 'metal', 'wood'] as const;

type Paints = readonly Role[];
/** Shirts, in turn. */
const SHIRTS: Paints = ['door', 'sign', 'frame', 'awning', 'accent'];

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Points round a line from `a` on along `d`, anticlockwise seen from its far end. */
function about(at: V3, d: V3, r: number, n: number): V3[] {
  const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(d, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r);
  });
}

/** A bar from one point to another, `n` sides, closed at both ends. */
export function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit(less(b, a));
  const k = 1 / cos(Math.PI / n);
  const [p, q] = [about(a, d, r * k, n), about(b, d, to * k, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}

/** Something made about the middle, turned by `a` (the way a turn about the upright axle goes) and set down. */
export function put(out: Tris, at: V3, a: number, make: (t: Tris) => void, k = 1): void {
  const t: Tris = [];
  make(t);
  const [c, s] = [cos(a) * k, sin(a) * k];
  for (let i = 0; i < t.length; i += 3)
    out.push(t[i]! * c + t[i + 2]! * s + at[0], t[i + 1]! * k + at[1], -t[i]! * s + t[i + 2]! * c + at[2]);
}

/** A point out from the middle: `a` round from the front (−z), towards the right as you stand looking at it. */
const out = (a: number, r: number, y: number): V3 => [-sin(a) * r, y, -cos(a) * r];

/**
 * Some of the sides of a round thing, those `which` picks: stripes, each colour a part of its own. The outline is
 * [radius, y] going up the outside; the corners are where `lathe`'s are.
 */
function sides(
  t: Tris,
  line: readonly P2[],
  n: number,
  which: (i: number) => boolean,
  scallop: (i: number, k: number) => number = () => 0,
): void {
  const at = (i: number, k: number, side: number): V3 => {
    const [r, y] = line[k]!;
    const a = ((i + 0.5) * TURN) / n;
    const q = r / cos(Math.PI / n);
    return [cos(a) * q, y + scallop(side, k), sin(a) * q];
  };
  for (let i = 0; i < n; i++)
    if (which(i))
      for (let k = 0; k + 1 < line.length; k++)
        quad(t, at(i + 1, k, i), at(i, k, i), at(i, k + 1, i), at(i + 1, k + 1, i));
}

/** Both colours of a striped round thing. */
function striped(
  m: Maker,
  name: string,
  [a, b]: readonly [Role, Role],
  line: readonly P2[],
  n: number,
  make: (name: string, role: Role, tris: (t: Tris) => void) => void = (x, r, f) => m.part(x, r, f),
): void {
  make(name, a, (t) => sides(t, line, n, (i) => i % 2 === 0));
  make(name, b, (t) => sides(t, line, n, (i) => i % 2 === 1));
}

/** A ball, a little plain: `n` sides and four rows. */
function ball(t: Tris, [x, y, z]: V3, r: number, n = 6, tall = r): void {
  lathe(
    t,
    [
      [0, y - tall],
      [r * 0.8, y - tall * 0.56],
      [r * 0.8, y + tall * 0.56],
      [0, y + tall],
    ],
    n,
    x,
    z,
  );
}

/** Lamps: small bright studs, lit all night. */
function bulbs(m: Maker, at: readonly V3[], r = 0.12): void {
  nearer(m, 'bulb', 'light', (t) => {
    for (const [x, y, z] of at)
      loft(t, [
        [[x, y - r, z]],
        [
          [x + r, y, z],
          [x, y, z - r],
          [x - r, y, z],
          [x, y, z + r],
        ],
        [[x, y + r, z]],
      ]);
  });
}

/** A pennant on a short pole that flies whichever way the wind blows. */
function pennant(m: Maker, at: V3, h: number, l: number, role: Role, pole: Role = 'trim'): void {
  nearer(m, 'flag_pole', pole, (t) =>
    box(t, at[0] - 0.06, at[0] + 0.06, at[1], at[1] + h, at[2] - 0.06, at[2] + 0.06, ['y-']),
  );
  m.turn({ at, axis: [0, 1, 0], by: 'vane', rate: 11, swing: 0.16, rest: Math.PI }, () =>
    nearer(m, 'flag', role, (t) => {
      const [x, y, z] = [at[0] - 0.05, at[1] + h, at[2]];
      const w = l * 0.55;
      const line: V3[] = [
        [x, y - w, z],
        [x, y, z],
        [x - l, y - w / 2, z],
      ];
      cap(
        t,
        line.map(([a, b, c]): V3 => [a, b, c + 0.03]),
        [0, 0, 1],
      );
      cap(
        t,
        line.map(([a, b, c]): V3 => [a, b, c - 0.03]),
        [0, 0, -1],
      );
      for (let i = 0; i < 3; i++) {
        const [p, q] = [line[i]!, line[(i + 1) % 3]!];
        quad(
          t,
          [p[0], p[1], p[2] - 0.03],
          [q[0], q[1], q[2] - 0.03],
          [q[0], q[1], q[2] + 0.03],
          [p[0], p[1], p[2] + 0.03],
        );
      }
    }),
  );
}

/** One of the toy people. */
export interface Folk {
  /** Where they sit, or stand. */
  at: V3;
  /** Which way they look: 0 to the road (−z), then as `put` turns. */
  yaw?: number;
  shirt: Role;
  hair?: Role;
  /** Hands in the air, on the bar in front, or by their sides. */
  arms?: 'up' | 'bar' | 'down';
  stand?: boolean;
  /** As large as life is 1. */
  k?: number;
}

/** Toy people, close up only, all the parts of a colour in one. */
export function folk(m: Maker, list: readonly Folk[]): void {
  const parts = new Map<string, Tris>();
  const into = (name: string, role: Role): Tris => {
    const key = `${name}|${role}`;
    let t = parts.get(key);
    if (!t) parts.set(key, (t = []));
    return t;
  };
  for (const f of list) {
    const place = (t: Tris, make: (t: Tris) => void) => put(t, f.at, f.yaw ?? 0, make, f.k ?? 1);
    const y = f.stand ? 0.72 : 0;
    if (f.stand)
      place(into('rider_legs', f.hair ?? 'wood'), (t) => {
        box(t, 0.03, 0.2, 0, y, -0.1, 0.1, ['y-', 'y+']);
        box(t, -0.2, -0.03, 0, y, -0.1, 0.1, ['y-', 'y+']);
      });
    place(into('rider_shirt', f.shirt), (t) => {
      const ring = (w: number, d: number, h: number): V3[] => rect(w, d).map(([x, z]) => [x, y + h, z]);
      const [low, high] = [ring(0.42, 0.28, 0), ring(0.52, 0.32, 0.6)];
      loft(t, [low, high]);
      cap(t, low, [0, -1, 0]);
      cap(t, high, [0, 1, 0]);
    });
    place(into('rider_skin', 'wood'), (t) => {
      lathe(
        t,
        [
          [0, y + 0.58],
          [0.2, y + 0.66],
          [0.26, y + 0.88],
          [0, y + 0.9],
        ],
        6,
      );
      const reach: V3 =
        f.arms === 'up' ? [0.42, 1.24, -0.12] : f.arms === 'bar' ? [0.2, 0.34, -0.5] : [0.36, 0.05, -0.06];
      for (const s of [-1, 1])
        rod(t, [s * 0.27, y + 0.52, 0], [s * reach[0], y + reach[1], reach[2]], 0.065, 3);
    });
    place(into('rider_hair', f.hair ?? 'metal'), (t) =>
      lathe(
        t,
        [
          [0, y + 0.86],
          [0.29, y + 0.88],
          [0.24, y + 1.08],
          [0, y + 1.18],
        ],
        6,
        0,
        0.02,
      ),
    );
  }
  for (const [key, tris] of parts) {
    const [name, role] = key.split('|') as [string, Role];
    drawn(m, name, role, (t) => void t.push(...tris), undefined, null);
  }
}

const TWO = (def: Role) => pick('Colour', BRIGHT, def as (typeof BRIGHT)[number]);
const SECOND = (def: Role) => pick('Second colour', BRIGHT, def as (typeof BRIGHT)[number]);
const RIDERS = yes('Riders', true);

// ---------------------------------------------------------------- things that go round

/** A galloper: a toy horse, nose to −z before it is turned, on its pole. */
function horse(m: Maker, at: V3, yaw: number, saddle: Role, mane: Role, rider: Role | null): void {
  const place = (name: string, role: Role, make: (t: Tris) => void) =>
    nearer(m, name, role, (t) => put(t, at, yaw, make));
  place('horse', 'trim', (t) => {
    // Its barrel, from the rump to the chest, then neck and head in one piece.
    const ring = (z: number, y: number, w: number, h: number): V3[] => [
      [w, y - h * 0.5, z],
      [w, y + h * 0.5, z],
      [0, y + h, z],
      [-w, y + h * 0.5, z],
      [-w, y - h * 0.5, z],
      [0, y - h, z],
    ];
    const body = [
      ring(0.72, 0.05, 0.16, 0.2),
      ring(0.45, 0, 0.3, 0.36),
      ring(-0.4, 0, 0.27, 0.33),
      ring(-0.68, 0.1, 0.16, 0.22),
    ];
    loft(t, body);
    cap(t, body[0]!, [0, 0, 1]);
    cap(t, body[3]!, [0, 0, -1]);
    rod(t, [0, 0.05, -0.5], [0, 0.78, -0.86], 0.2, 5, 0.15);
    rod(t, [0, 0.86, -0.72], [0, 0.62, -1.28], 0.17, 5, 0.1);
    for (const [x, z, bend] of [
      [0.17, -0.5, -0.38],
      [-0.17, -0.5, -0.12],
      [0.17, 0.5, 0.34],
      [-0.17, 0.5, 0.12],
    ] as const)
      rod(t, [x, -0.1, z], [x, -0.82, z + bend], 0.09, 3, 0.07);
  });
  place('horse_mane', mane, (t) => {
    rod(t, [0, 0.25, -0.42], [0, 1.08, -0.68], 0.12, 3, 0.09);
    rod(t, [0, 0.12, 0.66], [0, -0.42, 0.98], 0.11, 3, 0.04);
  });
  place('horse_saddle', saddle, (t) => {
    const ring = (z: number): V3[] => [
      [0.34, -0.22, z],
      [0.34, 0.2, z],
      [0, 0.42, z],
      [-0.34, 0.2, z],
      [-0.34, -0.22, z],
    ];
    const [a, b] = [ring(0.3), ring(-0.22)];
    loft(t, [a, b]);
    cap(t, a, [0, 0, 1]);
    cap(t, b, [0, 0, -1]);
  });
  if (rider)
    folk(m, [
      {
        at: add(at, [0, 0.38, 0]),
        yaw,
        shirt: rider,
        hair: mane === 'sign' ? 'metal' : 'sign',
        arms: 'bar',
        k: 0.92,
      },
    ]);
}

export const carousel = piece({
  id: 'park_carousel',
  name: 'Carousel',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 6.5, 5, 8),
    skin: TWO('awning'),
    second: SECOND('trim'),
    riders: RIDERS,
  },
  build(o, m) {
    const { r } = o;
    const n = 16;
    const eaves = 4.9;
    const peak = 7.9;
    m.part('ride_step', 'trim', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r + 0.7, 0],
          [r + 0.7, 0.22],
          [r + 0.35, 0.22],
          [r + 0.35, 0.4],
          [0, 0.4],
        ],
        n,
      ),
    );
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r, 2.1) }, () => {
      m.part('ride_deck', 'wood', (t) =>
        lathe(
          t,
          [
            [0, 0.4],
            [r, 0.4],
            [r, 0.62],
            [0, 0.62],
          ],
          n,
        ),
      );
      nearer(m, 'ride_deck_rim', 'sign', (t) =>
        lathe(
          t,
          [
            [r - 0.1, 0.44],
            [r + 0.06, 0.44],
            [r + 0.06, 0.66],
            [r - 0.1, 0.66],
          ],
          n,
        ),
      );
      // The middle: mirrors in gold, with a waist and a crown.
      const w = r * 0.2;
      m.part('ride_core', 'sign', (t) =>
        lathe(
          t,
          [
            [0, 0.6],
            [w * 1.25, 0.6],
            [w * 1.25, 1.2],
            [w, 1.5],
            [w, 3.9],
            [w * 1.5, eaves],
            [0, eaves],
          ],
          8,
        ),
      );
      nearer(m, 'ride_lobby', 'shop_glass', (t) => {
        for (let i = 0; i < 8; i++)
          put(t, [0, 0, 0], (i * TURN) / 8, (q) =>
            box(q, -w * 0.28, w * 0.28, 1.7, 3.6, -w - 0.06, -w + 0.05, ['z+']),
          );
      });
      // The tent: stripes to the peak, and a scalloped hem.
      const top: P2[] = [
        [r + 0.45, eaves],
        [r * 0.55, eaves + (peak - eaves) * 0.42],
        [0, peak],
      ];
      striped(m, 'ride_tent', [o.skin, o.second], top, n);
      m.part('ride_tent_under', o.second, (t) =>
        lathe(
          t,
          [
            [0, eaves - 0.02],
            [r + 0.42, eaves - 0.02],
          ],
          n,
        ),
      );
      for (const s of [0, 1] as const)
        m.part('ride_hem', s ? o.skin : o.second, (t) => {
          // Each side of the tent hangs a tongue: straight above, pointed below.
          for (let i = s; i < n; i += 2) {
            const at = (k: number, y: number, q: number): V3 => {
              const a = ((i + 0.5 + k) * TURN) / n;
              const d = q / cos(Math.PI / n);
              return [cos(a) * d, y, sin(a) * d];
            };
            const face = (q: number): V3[] => [
              at(0, eaves, q),
              at(0, eaves - 0.45, q),
              at(0.5, eaves - 0.95, q),
              at(1, eaves - 0.45, q),
              at(1, eaves, q),
            ];
            const mid = ((i + 1) * TURN) / n;
            const way: V3 = [cos(mid), 0, sin(mid)];
            const [f, b] = [face(r + 0.52), face(r + 0.4)];
            cap(t, f, way);
            cap(t, b, [-way[0], 0, -way[2]]);
            for (let k = 0; k < 5; k++) {
              const j = (k + 1) % 5;
              quad(t, f[j]!, f[k]!, b[k]!, b[j]!);
            }
          }
        });
      bulbs(
        m,
        Array.from({ length: n }, (_, i): V3 => {
          const a = ((i + 0.5) * TURN) / n;
          return [cos(a) * (r + 0.72), eaves + 0.06, sin(a) * (r + 0.72)];
        }),
        0.15,
      );
      nearer(m, 'ride_ball', 'sign', (t) => ball(t, [0, peak + 0.25, 0], 0.42, 8));
      // Eight gallopers, every other one up while the next is down, and four on the inside.
      const rows = [
        { n: 8, q: r * 0.8, off: 0 },
        { n: 4, q: r * 0.47, off: 0.5 },
      ];
      rows.forEach((row, j) => {
        for (const s of [1, -1]) {
          const mine = Array.from({ length: row.n }, (_, i) => i).filter((i) => (i % 2 === 0) === s > 0);
          m.bob(s * 0.32, 9, 'power', () => {
            for (const i of mine) {
              const a = ((i + row.off) * TURN) / row.n;
              const [x, y, z] = out(a, row.q, 1.95);
              // Nose first the way the floor goes round.
              horse(
                m,
                [x, y, z],
                a + Math.PI / 2,
                SHIRTS[(i + j * 2) % SHIRTS.length]!,
                i % 2 ? 'sign' : 'wood',
                o.riders && (i + j) % 4 !== 3 ? SHIRTS[(i * 2 + j + 1) % SHIRTS.length]! : null,
              );
            }
          });
        }
        nearer(m, 'ride_pole', 'sign', (t) => {
          for (let i = 0; i < row.n; i++) {
            const [x, , z] = out(((i + row.off) * TURN) / row.n, row.q, 0);
            rod(t, [x, 0.6, z], [x, eaves, z], 0.06, 4);
          }
        });
      });
    });
    pennant(m, [0, peak + 0.6, 0], 1.3, 1.5, o.skin, 'sign');
  },
});

/** A teacup with its handle, and two in it. */
function teacup(m: Maker, r: number, skin: Role, band: Role, riders: boolean, seed: number): void {
  const h = r * 1.05;
  nearer(m, 'cup_saucer', 'trim', (t) =>
    lathe(
      t,
      [
        [0, 0],
        [r * 0.7, 0],
        [r * 1.28, 0.16],
        [r * 1.22, 0.22],
        [0, 0.12],
      ],
      12,
    ),
  );
  m.part('cup', skin, (t) =>
    lathe(
      t,
      [
        [0, 0.1],
        [r * 0.5, 0.1],
        [r * 0.62, 0.24],
        [r * 0.92, h * 0.62],
        [r, h],
        [r * 0.88, h],
        [r * 0.8, h * 0.62],
        [0, h * 0.45],
      ],
      12,
    ),
  );
  nearer(m, 'cup_band', band, (t) =>
    lathe(
      t,
      [
        [r * 0.9, h * 0.74],
        [r * 1.0, h * 0.74],
        [r * 1.035, h * 0.92],
        [r * 0.9, h * 0.92],
      ],
      12,
    ),
  );
  nearer(m, 'cup_handle', skin, (t) => {
    // An ear on the side: a bent square bar.
    const line: P2[] = [
      [r * 0.7, h * 0.3],
      [r * 1.24, h * 0.36],
      [r * 1.44, h * 0.6],
      [r * 1.28, h * 0.84],
      [r * 0.94, h * 0.84],
    ];
    for (let i = 0; i + 1 < line.length; i++)
      rod(t, [line[i]![0], line[i]![1], 0], [line[i + 1]![0], line[i + 1]![1], 0], 0.1, 4);
  });
  // The wheel in the middle that spins the cup.
  nearer(m, 'cup_wheel', 'metal', (t) => {
    rod(t, [0, h * 0.4, 0], [0, h * 0.86, 0], 0.08, 4);
    lathe(
      t,
      [
        [0, h * 0.86],
        [r * 0.3, h * 0.86],
        [r * 0.3, h * 0.93],
        [0, h * 0.95],
      ],
      8,
    );
  });
  if (riders)
    folk(
      m,
      [0, 1].map((i): Folk => {
        const a = i * Math.PI + 0.5;
        return {
          at: out(a, r * 0.52, h * 0.5),
          yaw: a + Math.PI,
          shirt: SHIRTS[(seed + i * 2) % SHIRTS.length]!,
          hair: (['metal', 'sign', 'awning', 'wood'] as const)[(seed + i) % 4],
          arms: (seed + i) % 3 === 0 ? 'up' : 'bar',
        };
      }),
    );
}

export const teacups = piece({
  id: 'park_teacups',
  name: 'Teacups',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 7, 6, 8),
    n: count('Cups', 6, 5, 7),
    skin: pick('Floor', BRIGHT, 'frame'),
    pot: pick('Teapot', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const { r, n } = o;
    const cup = Math.min(1.5, (r * 0.66 * sin(Math.PI / n)) / 1.35);
    m.part('ride_step', 'trim', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r + 0.5, 0],
          [r + 0.5, 0.3],
          [0, 0.3],
        ],
        20,
      ),
    );
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r, 1.6) }, () => {
      // A cloth of two colours, with a gold edge.
      striped(
        m,
        'ride_deck',
        [o.skin, 'trim'],
        [
          [r, 0.3],
          [r, 0.52],
          [0, 0.56],
        ],
        20,
      );
      const q = r * 0.66;
      for (let i = 0; i < n; i++) {
        const [x, , z] = out((i * TURN) / n, q, 0);
        const paint = (['door', 'awning', 'sign', 'accent'] as const)[i % 4]!;
        m.turn({ at: [x, 0, z], axis: [0, 1, 0], by: 'power', rate: i % 2 ? 13 : -10 }, () =>
          m.at({ at: [x, 0.52, z] }, () => teacup(m, cup, paint, 'trim', o.riders, i)),
        );
      }
      // The pot that poured them.
      const p = r * 0.27;
      const y = 0.56;
      m.part('teapot', o.pot, (t) => {
        lathe(
          t,
          [
            [0, y],
            [p * 0.62, y],
            [p, y + p * 0.62],
            [p * 0.94, y + p * 1.15],
            [p * 0.5, y + p * 1.55],
            [0, y + p * 1.6],
          ],
          12,
        );
        rod(t, [p * 0.8, y + p * 0.6, 0], [p * 1.75, y + p * 1.5, 0], p * 0.2, 6, p * 0.13);
      });
      nearer(m, 'teapot_handle', 'sign', (t) => {
        const line: P2[] = [
          [-p * 0.86, y + p * 0.45],
          [-p * 1.45, y + p * 0.55],
          [-p * 1.6, y + p * 1.0],
          [-p * 1.3, y + p * 1.36],
          [-p * 0.7, y + p * 1.36],
        ];
        for (let i = 0; i + 1 < line.length; i++)
          rod(t, [line[i]![0], line[i]![1], 0], [line[i + 1]![0], line[i + 1]![1], 0], p * 0.1, 4);
      });
      nearer(m, 'teapot_lid', 'trim', (t) => {
        lathe(
          t,
          [
            [0, y + p * 1.5],
            [p * 0.62, y + p * 1.5],
            [p * 0.5, y + p * 1.72],
            [0, y + p * 1.84],
          ],
          12,
        );
        ball(t, [0, y + p * 2.0, 0], p * 0.18, 6);
      });
      // Dots on its belly.
      nearer(m, 'teapot_dot', 'sign', (t) => {
        for (let i = 0; i < 7; i++)
          put(t, [0, y + p * 0.86, 0], ((i + 0.5) * TURN) / 7, (s) =>
            loft(s, [
              [
                [p * 0.16, 0, -p * 0.9],
                [0, -p * 0.16, -p * 0.9],
                [-p * 0.16, 0, -p * 0.9],
                [0, p * 0.16, -p * 0.9],
              ],
              [[0, 0, -p * 1.1]],
            ]),
          );
      });
    });
    // Lamps on short posts round the edge.
    const posts = Array.from({ length: 10 }, (_, i) => out(((i + 0.5) * TURN) / 10, r + 0.28, 0.3));
    nearer(m, 'lamp_post', 'sign', (t) => {
      for (const [x, y, z] of posts) box(t, x - 0.07, x + 0.07, y, y + 0.75, z - 0.07, z + 0.07, ['y-']);
    });
    bulbs(
      m,
      posts.map(([x, y, z]): V3 => [x, y + 0.92, z]),
      0.17,
    );
  },
});

/** The swing ship: a banana-shaped boat with a duck for a figurehead, on two great legs. */
export const ship = piece({
  id: 'park_ship',
  name: 'Swing ship',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length of the boat', 11, 8, 13),
    h: size('Height of the pivot', 9.5, 7, 12),
    skin: TWO('awning'),
    second: SECOND('sign'),
    leg: pick('Legs', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const { l, h } = o;
    const wide = 1.55;
    const zz = 2.5;
    m.part('ride_step', 'trim', (t) => box(t, -l * 0.42, l * 0.42, 0, 0.35, -2.2, 2.2, ['y-']));
    const legs = (t: Tris, n: number) => {
      for (const z of [-zz, zz]) {
        for (const x of [-1, 1]) rod(t, [x * l * 0.36, 0, z * 1.15], [0, h, z], 0.24, n);
        rod(t, [-l * 0.2, h * 0.44, z * 1.08], [l * 0.2, h * 0.44, z * 1.08], 0.14, n);
      }
      rod(t, [0, h, -zz - 0.35], [0, h, zz + 0.35], 0.3, 6);
    };
    drawn(
      m,
      'ride_leg',
      o.leg,
      (t) => legs(t, 6),
      (t) => legs(t, 4),
      (t) => legs(t, 3),
    );
    for (const z of [-zz - 0.36, zz + 0.36])
      nearer(m, 'ride_star', 'sign', (t) => star(t, [0, h, z], 1.15, 0.12, z < 0 ? -1 : 1));
    m.turn({ at: [0, h, 0], axis: [0, 0, 1], by: 'power', rate: 8, swing: 0.85 }, () => {
      // The hull, rib by rib: deep in the middle, both ends curling up.
      const keel = (u: number) => 1.0 + 2.6 * u * u * u * u + 0.9 * u * u;
      const rail = (u: number) => 2.3 + 1.0 * u * u + 1.7 * u * u * u * u;
      const half = (u: number) => wide * Math.sqrt(Math.max(0.02, 1 - 0.86 * u * u * u * u));
      const us = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1];
      const rib = (u: number, k: number, y0: number): V3[] => {
        const [x, b, c, w] = [(u * l) / 2, keel(u), rail(u), half(u) * k];
        const low = b + (c - b) * y0;
        return [
          [x, low, w * 0.5],
          [x, low + (c - low) * 0.45, w * 0.94],
          [x, c, w],
          [x, c, -w],
          [x, low + (c - low) * 0.45, -w * 0.94],
          [x, low, -w * 0.5],
        ];
      };
      m.part('ship_hull', o.skin, (t) => {
        const ribs = us.map((u) => rib(u, 1, 0));
        // (Its deck is sunk in: closed at the rail by the seats' floor.)
        loft(t, ribs.map((q) => [...q].reverse()).reverse());
        cap(t, ribs[0]!, [-1, 0, 0]);
        cap(t, ribs[6]!, [1, 0, 0]);
      });
      nearer(m, 'ship_stripe', o.second, (t) => {
        const ribs = us.map((u) => {
          const [x, c, w] = [(u * l) / 2, rail(u), half(u) + 0.07];
          return [
            [x, c - 0.12, w],
            [x, c + 0.16, w],
            [x, c + 0.16, w - 0.22],
            [x, c - 0.12, w - 0.22],
          ] as V3[];
        });
        for (const s of [1, -1]) {
          const side = ribs.map((q) => {
            const p = q.map(([x, y, z]): V3 => [x, y, z * s]);
            return s > 0 ? p : p.reverse();
          });
          loft(t, side.map((q) => [...q].reverse()).reverse());
          cap(t, side[0]!, [-1, 0, 0]);
          cap(t, side[6]!, [1, 0, 0]);
        }
      });
      // Two arms to the axle on each side, with a ring of lamps where they meet.
      m.part('ship_arm', 'metal', (t) => {
        for (const z of [-1, 1])
          for (const x of [-1, 1])
            rod(t, [x * l * 0.3, rail(0.6) - 0.1, z * wide * 0.95], [0, h, z * 1.7], 0.13, 4);
      });
      // Seats in rows, looking at the middle.
      const rows = [-0.62, -0.38, 0.38, 0.62];
      nearer(m, 'ship_seat', 'door', (t) => {
        for (const u of rows) {
          const x = (u * l) / 2;
          const y = rail(u);
          const back = Math.sign(u) * 0.42;
          box(
            t,
            Math.min(x + back, x + back + 0.14),
            Math.max(x + back, x + back + 0.14),
            y - 0.3,
            y + 0.75,
            -half(u) * 0.84,
            half(u) * 0.84,
          );
        }
      });
      if (o.riders)
        folk(
          m,
          rows.flatMap((u, i) =>
            [-0.85, 0, 0.85].map((z, k): Folk => ({
              at: [(u * l) / 2, rail(u) - 0.02, z],
              yaw: u < 0 ? -Math.PI / 2 : Math.PI / 2,
              shirt: SHIRTS[(i * 3 + k) % SHIRTS.length]!,
              hair: (['wood', 'metal', 'sign'] as const)[(i + k) % 3],
              arms: (i + k) % 3 ? 'up' : 'bar',
            })),
          ),
        );
      // Quack: a duck's head at the prow, and its tail behind.
      const bow: V3 = [l / 2 + 0.05, rail(1) + 0.55, 0];
      m.part('duck_head', 'sign', (t) => {
        rod(t, add(bow, [-0.45, -0.9, 0]), add(bow, [0, 0.3, 0]), 0.42, 8, 0.36);
        ball(t, add(bow, [0.08, 0.62, 0]), 0.74, 8, 0.66);
        rod(t, [-l / 2 + 0.3, rail(1) - 0.2, 0], [-l / 2 - 0.5, rail(1) + 0.75, 0], 0.4, 5, 0.08);
      });
      nearer(m, 'duck_beak', 'awning', (t) => {
        const [x, y] = [bow[0] + 0.6, bow[1] + 0.52];
        prismY(
          t,
          [
            [x, -0.34],
            [x + 0.62, -0.2],
            [x + 0.62, 0.2],
            [x, 0.34],
          ],
          y - 0.1,
          y + 0.12,
        );
      });
      nearer(m, 'duck_eye', 'metal', (t) => {
        for (const s of [-1, 1]) ball(t, [bow[0] + 0.38, bow[1] + 0.86, s * 0.5], 0.15, 5);
      });
      nearer(m, 'duck_hat', 'door', (t) => {
        const [x, y] = [bow[0] - 0.02, bow[1] + 1.16];
        lathe(
          t,
          [
            [0, y],
            [0.62, y],
            [0.62, y + 0.12],
            [0.36, y + 0.16],
            [0.4, y + 0.62],
            [0, y + 0.72],
          ],
          8,
          x,
          0,
        );
      });
    });
    bulbs(
      m,
      [-zz, zz].flatMap((z) =>
        [0.12, 0.3, 0.48, 0.66, 0.84].flatMap((f) =>
          [-1, 1].map((x): V3 => [x * l * 0.36 * (1 - f), h * f, z * (1.15 - 0.15 * f) + Math.sign(z) * 0.3]),
        ),
      ),
      0.13,
    );
  },
});

/** A five-pointed star standing up, its face to the front (`way` −1) or the back, about a middle. */
function star(t: Tris, [x, y, z]: V3, r: number, deep: number, way = -1): void {
  const line: V3[] = Array.from({ length: 10 }, (_, i) => {
    const a = (i * TURN) / 10;
    const q = i % 2 ? r * 0.46 : r;
    return [x + sin(a) * q, y + cos(a) * q, z];
  });
  // A low pyramid on each side, so that it catches the light.
  for (const s of [way, -way]) {
    const tip: V3 = [x, y, z + s * deep * (s === way ? 2 : 1)];
    for (let i = 0; i < 10; i++) {
      const [a, b] = [line[i]!, line[(i + 1) % 10]!];
      if (s < 0) tri(t, a, b, tip);
      else tri(t, b, a, tip);
    }
  }
}

/** The drop tower: a stick of rock with a ring of seats that goes up and down it, a crown on top. */
export const tower = piece({
  id: 'park_tower',
  name: 'Drop tower',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 24, 14, 34),
    skin: TWO('frame'),
    second: SECOND('trim'),
    ring: pick('Seats', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const { h } = o;
    const r = 0.95;
    m.part('ride_step', 'trim', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [4.6, 0],
          [4.6, 0.3],
          [4.2, 0.3],
          [4.2, 0.55],
          [0, 0.55],
        ],
        12,
      ),
    );
    m.part('ride_core', o.ring, (t) =>
      lathe(
        t,
        [
          [0, 0.5],
          [1.9, 0.5],
          [1.6, 1.5],
          [0, 1.6],
        ],
        8,
      ),
    );
    // Stripes wound round it like a sweet.
    const levels = Math.max(6, Math.round(h / 2));
    const n = 8;
    const shaft = (which: 0 | 1) => (t: Tris) => {
      for (let k = 0; k < levels; k++) {
        const [y0, y1] = [1.2 + ((h - 1.2) * k) / levels, 1.2 + ((h - 1.2) * (k + 1)) / levels];
        sides(
          t,
          [
            [r, y0],
            [r, y1],
          ],
          n,
          (i) => Math.floor(((i + k) % n) / 4) === which,
        );
      }
    };
    drawn(m, 'mast', o.skin, shaft(0), undefined, (t) => box(t, -r, r, 1, h, -r, r, ['y-']));
    drawn(m, 'mast_stripe', o.second, shaft(1), undefined, null);
    // The crown: a cup of points with a ball on each, and a star that turns.
    m.part('ride_crown', 'sign', (t) =>
      lathe(
        t,
        [
          [0, h - 0.2],
          [r + 0.2, h - 0.2],
          [r + 1.0, h + 0.8],
          [r + 1.0, h + 1.2],
          [0, h + 1.2],
        ],
        8,
      ),
    );
    const points = Array.from({ length: 8 }, (_, i) => out(((i + 0.5) * TURN) / 8, r + 0.86, h + 1.2));
    nearer(m, 'ride_crown_point', 'sign', (t) => {
      for (const [x, y, z] of points)
        put(t, [x, y, z], 0, (s) =>
          lathe(
            s,
            [
              [0, -0.05],
              [0.34, 0],
              [0, 1.0],
            ],
            4,
          ),
        );
    });
    bulbs(
      m,
      points.map(([x, y, z]): V3 => [x, y + 1.1, z]),
      0.2,
    );
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: 6 }, () =>
      m.part('ride_star', 'sign', (t) => {
        rod(t, [0, h + 1.1, 0], [0, h + 1.9, 0], 0.12, 4);
        star(t, [0, h + 3.1, 0], 1.5, 0.3);
      }),
    );
    // Twelve in a ring, their legs dangling, up near the top as it is made.
    const [low, high] = [2.7, h - 2.4];
    const mid = (low + high) / 2;
    m.bob((high - low) / 2, 4, 'power', () => {
      m.part('gondola', o.ring, (t) =>
        lathe(
          t,
          [
            [r + 0.12, mid - 0.5],
            [r + 1.35, mid - 0.5],
            [r + 1.35, mid - 0.2],
            [r + 0.62, mid - 0.1],
            [r + 0.62, mid + 1.1],
            [r + 0.12, mid + 1.35],
            [r + 0.12, mid - 0.5],
          ],
          12,
        ),
      );
      nearer(m, 'gondola_band', 'sign', (t) =>
        lathe(
          t,
          [
            [r + 1.3, mid - 0.44],
            [r + 1.45, mid - 0.44],
            [r + 1.45, mid - 0.26],
            [r + 1.3, mid - 0.26],
            [r + 1.3, mid - 0.44],
          ],
          12,
        ),
      );
      if (o.riders)
        folk(
          m,
          Array.from({ length: 12 }, (_, i): Folk => {
            const a = (i * TURN) / 12;
            return {
              at: out(a, r + 1.0, mid - 0.14),
              yaw: a,
              shirt: SHIRTS[i % SHIRTS.length]!,
              hair: (['wood', 'metal', 'sign', 'awning'] as const)[i % 4],
              arms: 'up',
              k: 0.95,
            };
          }),
        );
    });
  },
});
