import { hand } from './drawing';
import type { Role } from '../roles';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  prismX,
  prismY,
  prismZ,
  quad,
  type P2,
  type Tris,
  type V3,
} from './geometry';
import { frame, pane, strip } from './openings';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from './piece';

/** Balconies, what stands on roofs, what a factory needs, gardens, and the shapes that stand for a sign. */

const SKINS = ['trim', 'accent', 'wall', 'wall_alt', 'metal', 'wood', 'awning', 'sign'] as const;

/** A solid-fronted balcony: a tray on the wall, open at the top. */
export const balcony = piece({
  id: 'balcony',
  name: 'Balcony',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    w: size('Width', 3, 1, 12),
    out: size('Stands out', 1.25, 0.5, 3),
    h: size('Front', 1, 0.5, 1.5),
    skin: pick('Colour', SKINS, 'accent'),
    slab: yes('Pale floor edge', true),
  },
  build(o, m) {
    const x = o.w / 2;
    const thick = 0.14;
    const y0 = o.slab ? 0.22 : 0;
    m.part('balcony', o.skin, (t) => {
      const outer: P2[] = [
        [x, 0],
        [x, -o.out],
        [-x, -o.out],
        [-x, 0],
      ];
      const inner: P2[] = [
        [x - thick, 0],
        [x - thick, -o.out + thick],
        [-x + thick, -o.out + thick],
        [-x + thick, 0],
      ];
      const top = o.h + y0;
      for (let i = 0; i < 3; i++) {
        const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i]!, inner[i + 1]!];
        quad(t, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]);
        quad(t, [a[0], top, a[1]], [b[0], top, b[1]], [d[0], top, d[1]], [c[0], top, c[1]]);
        quad(t, [d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], top, c[1]], [d[0], top, d[1]]);
      }
      if (!o.slab) {
        quad(t, [x, 0, 0], [-x, 0, 0], [-x, 0, -o.out], [x, 0, -o.out]);
        quad(
          t,
          [x - thick, y0, 0],
          [x - thick, y0, -o.out + thick],
          [-x + thick, y0, -o.out + thick],
          [-x + thick, y0, 0],
        );
      }
    });
    if (o.slab)
      m.part('balcony_floor', 'trim', (t) => box(t, -x - 0.08, x + 0.08, 0, y0, -o.out - 0.08, 0, ['z+']));
  },
});

/** A box of flowers under a window or along a wall. */
export const flowerBox = piece({
  id: 'flower_box',
  name: 'Flower box',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 1.25, 0.5, 6),
    skin: pick('Box', ['wood', 'trim', 'accent', 'metal'], 'wood'),
    flowers: pick('Flowers', ['sign', 'awning', 'accent', 'hedge'], 'sign'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('flower_box', o.skin, (t) => box(t, -x, x, 0, 0.32, -0.42, 0, ['z+', 'y+']));
    m.part('flowers', o.flowers, (t) =>
      loft4(t, [-x, x, -0.42, 0], [-x + 0.08, x - 0.08, -0.32, 0], 0.32, 0.56, true),
    );
  },
});

/** A block that narrows upward: a hedge, a heap of flowers, a plinth. [x0, x1, z0, z1] at foot and top. */
function loft4(
  t: Tris,
  a: [number, number, number, number],
  b: [number, number, number, number],
  y0: number,
  y1: number,
  back = false,
): void {
  const ring = ([x0, x1, z0, z1]: [number, number, number, number], y: number): V3[] => [
    [x0, y, z1],
    [x1, y, z1],
    [x1, y, z0],
    [x0, y, z0],
  ];
  const [p, q] = [ring(a, y0), ring(b, y1)];
  for (let i = back ? 1 : 0; i < 4; i++) {
    const k = (i + 1) % 4;
    quad(t, p[i]!, p[k]!, q[k]!, q[i]!);
  }
  cap(t, q, [0, 1, 0]);
}

// ---------------------------------------------------------------- on the roof

export const airUnit = piece({
  id: 'air_unit',
  name: 'Air unit',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 1.75, 0.75, 6),
    d: size('Depth', 1.25, 0.75, 6),
    h: size('Height', 1, 0.5, 4),
    fan: yes('Fan on top', true),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('ac_unit', 'metal', (t) =>
      loft4(t, [-x, x, -z, z], [-x + 0.1, x - 0.1, -z + 0.1, z - 0.1], 0, o.h),
    );
    if (o.fan)
      m.part('fan_grille', 'glass', (t) =>
        cap(
          t,
          ngon(8, Math.min(x, z) * 0.62).map(([a, b]) => [a, o.h + 0.05, b] as V3),
          [0, 1, 0],
        ),
      );
  },
});

/** A round tank on four legs under a pointed hat: a town's landmark at any size. */
export const waterTank = piece({
  id: 'water_tank',
  name: 'Water tank',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 1.5, 0.75, 4),
    h: size('Height', 2.25, 1, 6),
    legs: size('Legs', 1, 0, 6),
    skin: pick('Tank', ['wood', 'metal', 'trim', 'accent', 'awning'], 'wood'),
    hat: pick('Hat', ['metal', 'roof', 'accent', 'trim', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    const n = 8;
    if (o.legs > 0)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.part('tank_leg', 'metal', (t) => {
            const [x, z] = [a * o.r * 0.62, b * o.r * 0.62];
            box(t, x - 0.13, x + 0.13, 0, o.legs + 0.1, z - 0.13, z + 0.13, ['y-', 'y+']);
          });
    m.part('water_tank', o.skin, (t) =>
      lathe(
        t,
        [
          [0, o.legs],
          [o.r, o.legs],
          [o.r, o.legs + o.h],
          [0, o.legs + o.h],
        ],
        n,
      ),
    );
    m.part('tank_band', 'trim', (t) => {
      const y = o.legs + o.h * 0.5;
      lathe(
        t,
        [
          [o.r, y - 0.14],
          [o.r + 0.08, y - 0.14],
          [o.r + 0.08, y + 0.14],
          [o.r, y + 0.14],
        ],
        n,
      );
    });
    m.part('tank_hat', o.hat, (t) =>
      lathe(
        t,
        [
          [0, o.legs + o.h],
          [o.r + 0.25, o.legs + o.h],
          [o.r + 0.25, o.legs + o.h + 0.18],
          [0, o.legs + o.h + o.r * 0.85],
        ],
        n,
      ),
    );
  },
});

export const vent = piece({
  id: 'vent',
  name: 'Vent',
  shelf: 'rooftop',
  sits: 'top',
  params: { r: size('Radius', 0.5, 0.25, 2), h: size('Height', 1, 0.5, 4) },
  build(o, m) {
    m.part('vent', 'metal', (t) =>
      lathe(
        t,
        [
          [o.r * 0.6, 0],
          [o.r * 0.6, o.h * 0.6],
          [o.r, o.h * 0.6],
          [o.r, o.h * 0.78],
          [0, o.h],
        ],
        6,
      ),
    );
  },
});

export const solarPanel = piece({
  id: 'solar_panel',
  name: 'Solar panel',
  shelf: 'rooftop',
  sits: 'top',
  params: { w: size('Width', 3, 1, 12), d: size('Depth', 1.75, 1, 6), tilt: size('Tilt', 0.75, 0.25, 3) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('panel_frame', 'metal', (t) =>
      prismX(
        t,
        [
          [-z, 0],
          [z, 0],
          [z, o.tilt + 0.1],
          [-z, 0.2],
        ],
        -x,
        x,
        { skip: ([, a], [, b]) => a === 0 && b === 0 },
      ),
    );
    m.part('solar_panel', 'glass', (t) => {
      const k = (o.tilt - 0.1) / o.d;
      const y = (p: number) => 0.2 + (p + z) * k + 0.05;
      const n = Math.max(1, Math.round(o.w / 1.5));
      const cell = (o.w - 0.2) / n;
      for (let i = 0; i < n; i++) {
        const a = -x + 0.1 + i * cell + 0.04;
        const b = a + cell - 0.08;
        const [p, q] = [-z + 0.1, z - 0.1];
        quad(t, [a, y(q), q], [b, y(q), q], [b, y(p), p], [a, y(p), p]);
      }
    });
  },
});

/** A box of glass let into a flat roof, glowing at night. */
export const skylight = piece({
  id: 'skylight',
  name: 'Roof light',
  shelf: 'rooftop',
  sits: 'top',
  params: { w: size('Width', 3, 1, 4), d: size('Depth', 1.5, 0.75, 4), h: size('Height', 0.75, 0.5, 2) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const y = 0.3;
    m.part('skylight', 'trim', (t) => {
      box(t, -x, x, 0, y, -z, z, ['y-', 'y+']);
      for (const s of [-1, 1])
        cap(
          t,
          [
            [s * x, y, -z],
            [s * x, y, z],
            [s * x, o.h, 0],
          ],
          [s, 0, 0],
        );
    });
    m.part('window_band', 'glass', (t) => {
      quad(t, [-x, y, z], [x, y, z], [x, o.h, 0], [-x, o.h, 0]);
      quad(t, [x, y, -z], [-x, y, -z], [-x, o.h, 0], [x, o.h, 0]);
    });
  },
});

// ---------------------------------------------------------------- industry

/** A factory chimney: a battered shaft on a square base, pale bands, a flared head. Smoke comes from its top. */
export const smokeStack = piece({
  id: 'smoke_stack',
  name: 'Factory chimney',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius at the foot', 1.25, 0.5, 5),
    h: size('Height', 16, 3, 60),
    base: size('Square base', 2.5, 0, 10),
    bands: count('Bands', 2, 0, 5),
    skin: pick('Colour', ['wall', 'wall_alt', 'metal', 'trim', 'accent'], 'wall'),
    band: pick('Bands’ colour', ['trim', 'accent', 'metal', 'wall_alt', 'awning'], 'trim'),
  },
  build(o, m) {
    const n = 8;
    const y0 = o.base;
    // Never shorter than its base, its head and a stretch of shaft between.
    const h = Math.max(o.h, y0 + o.r * 1.1 + 1.5);
    const at = (y: number) => o.r * (1 - 0.34 * (y / h));
    if (o.base > 0)
      m.part('stack_base', o.skin, (t) => {
        const b = o.r + 0.3;
        box(t, -b, b, 0, o.base - 0.3, -b, b, ['y-', 'y+']);
        loft4(t, [-b, b, -b, b], [-b + 0.3, b - 0.3, -b + 0.3, b - 0.3], o.base - 0.3, o.base);
      });
    const neck = h - o.r * 1.1;
    m.part('smoke_stack', o.skin, (t) =>
      lathe(
        t,
        [
          [at(y0), y0],
          [at(neck), neck],
          [at(neck) + 0.32, neck + 0.45],
          [at(neck) + 0.32, h],
          [at(neck) * 0.62, h],
          [at(neck) * 0.62, h - 0.4],
          [0, h - 0.4],
        ],
        n,
      ),
    );
    for (let k = 0; k < o.bands; k++) {
      const y = neck - 0.9 - k * Math.min(2.4, (neck - y0) / (o.bands + 1));
      if (y < y0 + 0.1) break;
      m.part('stack_band', o.band, (t) =>
        lathe(
          t,
          [
            [at(y), y],
            [at(y) + 0.09, y + 0.05],
            [at(y + 0.8) + 0.09, y + 0.75],
            [at(y + 0.8), y + 0.8],
          ],
          n,
        ),
      );
    }
  },
});

/** A standing tank or silo: a drum with a pointed, domed or flat lid, hooped. */
export const tank = piece({
  id: 'tank',
  name: 'Tank',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.5, 0.5, 10),
    h: size('Height', 5, 1, 30),
    lid: pick('Lid', ['cone', 'dome', 'flat'], 'cone'),
    hoops: count('Hoops', 2, 0, 5),
    sides: count('Sides', 10, 6, 16),
    skin: pick('Colour', ['metal', 'trim', 'accent', 'wall_alt', 'wall', 'awning'], 'metal'),
    hoop: pick('Hoops’ colour', ['trim', 'accent', 'metal', 'awning'], 'accent'),
  },
  build(o, m) {
    const lid: P2[] =
      o.lid === 'cone'
        ? [
            [o.r + 0.12, o.h],
            [o.r + 0.12, o.h + 0.15],
            [0, o.h + o.r * 0.6],
          ]
        : o.lid === 'dome'
          ? [
              [o.r * 0.8, o.h + o.r * 0.36],
              [0, o.h + o.r * 0.55],
            ]
          : [[0, o.h]];
    m.part('tank', o.skin, (t) => lathe(t, [[o.r, 0], [o.r, o.h], ...lid], o.sides));
    for (let k = 0; k < o.hoops; k++) {
      const y = (o.h * (k + 1)) / (o.hoops + 1);
      m.part('tank_hoop', o.hoop, (t) =>
        lathe(
          t,
          [
            [o.r, y - 0.18],
            [o.r + 0.09, y - 0.13],
            [o.r + 0.09, y + 0.13],
            [o.r, y + 0.18],
          ],
          o.sides,
        ),
      );
    }
  },
});

/** A square duct from one height to another: it leaves its wall, climbs and runs on to what it feeds. */
export const duct = piece({
  id: 'duct',
  name: 'Duct',
  shelf: 'industry',
  sits: 'wall',
  params: {
    size: size('Thickness', 0.75, 0.25, 3),
    out: size('Reaches out', 2, 0.5, 16),
    up: size('Climbs', 1.5, 0, 12),
    skin: pick('Colour', ['metal', 'accent', 'trim'], 'metal'),
  },
  build(o, m) {
    const s = o.size / 2;
    // Seen from the side: out from the wall, then up on a slant to where it ends.
    const p: P2[] = [
      [0, -s],
      [-o.out, o.up - s],
      [-o.out, o.up + s],
      [0, s],
    ];
    m.part('duct', o.skin, (t) => prismX(t, p, -s, s, { skip: ([a], [b]) => a === 0 && b === 0 }));
    m.part('duct_collar', 'trim', (t) => box(t, -s - 0.14, s + 0.14, -s - 0.14, s + 0.14, -0.25, 0, ['z+']));
  },
  host() {
    const t: Tris = [];
    box(t, -20, 20, -20, 20, 0, 2);
    return t;
  },
});

/** A loose heap: coal, ore, sand. */
export const heap = piece({
  id: 'heap',
  name: 'Heap',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 3, 1, 12),
    d: size('Depth', 2.5, 1, 12),
    h: size('Height', 1.5, 0.5, 6),
    skin: pick('What of', ['accent', 'metal', 'wood', 'sign', 'awning', 'hedge'], 'accent'),
  },
  build(o, m) {
    // Lopsided on purpose, always the same way.
    const wob = [1, 0.86, 1, 0.9, 0.97, 0.84, 0.95];
    const ring = (k: number, y: number, sx: number): V3[] =>
      wob.map((f, i) => {
        const [c, s] = cosSin((-i * 4) / wob.length);
        return [c * f * (o.w / 2) * k + sx, y, s * f * (o.d / 2) * k];
      });
    m.part('heap', o.skin, (t) =>
      loft(t, [ring(1, 0, 0), ring(0.62, o.h * 0.62, 0.05 * o.w), [[0.08 * o.w, o.h, 0]]]),
    );
  },
});

/** Crates, a barrel or two: what stands in a yard. */
export const crates = piece({
  id: 'crates',
  name: 'Crates',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('How many', 3, 1, 6),
    size: size('Size', 1, 0.5, 2),
    skin: pick('Colour', ['wood', 'accent', 'awning', 'metal'], 'wood'),
  },
  build(o, m) {
    const s = o.size;
    const spots: V3[] = [
      [0, 0, 0],
      [s * 1.12, 0, s * 0.1],
      [s * 0.5, s, s * 0.04],
      [s * 0.15, 0, s * 1.15],
      [s * 1.3, 0, s * 1.25],
      [s * 0.1, s, s * 1.1],
    ];
    for (const [x, y, z] of spots.slice(0, o.n))
      m.part('crate', o.skin, (t) =>
        box(t, x - s / 2, x + s / 2, y, y + s * 0.96, z - s / 2, z + s / 2, ['y-']),
      );
  },
  host(o) {
    const t: Tris = [];
    const s = o.size as number;
    box(t, -20, 20, -2, 0, -20, 20);
    box(t, -s, s * 2.5, s * 0.96, s, -s, s * 2.5);
    return t;
  },
});

export const barrels = piece({
  id: 'barrels',
  name: 'Barrels',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('How many', 3, 1, 5),
    skin: pick('Colour', ['accent', 'awning', 'metal', 'sign'], 'accent'),
  },
  build(o, m) {
    const spots: P2[] = [
      [0, 0],
      [0.95, 0.15],
      [0.4, 0.95],
      [-0.65, 0.75],
      [1.4, 1.05],
    ];
    for (const [x, z] of spots.slice(0, o.n))
      m.part('barrel', o.skin, (t) =>
        lathe(
          t,
          [
            [0.42, 0],
            [0.42, 1.1],
            [0, 1.1],
          ],
          6,
          x,
          z,
        ),
      );
  },
});

/** A raised loading platform with bumpers. */
export const dock = piece({
  id: 'dock',
  name: 'Loading dock',
  shelf: 'industry',
  sits: 'wall',
  params: { w: size('Width', 5, 2, 16), out: size('Stands out', 1.5, 0.75, 5), h: size('Height', 1, 0.5, 2) },
  build(o, m) {
    const x = o.w / 2;
    m.part('dock', 'paving', (t) => box(t, -x, x, 0, o.h, -o.out, 0, ['z+', 'y-']));
    m.part('bumper', 'accent', (t) => box(t, -x, x, o.h - 0.4, o.h - 0.08, -o.out - 0.14, -o.out, ['z+']));
  },
  host: wallAndGround,
});

// ---------------------------------------------------------------- gardens and yards

export const SURFACES = ['grass', 'paving', 'asphalt', 'water', 'wood'] as const;
const SURFACE_NAME: Record<(typeof SURFACES)[number], string> = {
  grass: 'lawn',
  paving: 'path',
  asphalt: 'yard',
  water: 'pond',
  wood: 'deck',
};

/** Flat ground: a lawn, a path, a yard. Each higher layer lies clear of the one below. */
export const ground = piece({
  id: 'ground',
  name: 'Ground',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 8, 0.5, 48),
    d: size('Depth', 8, 0.5, 48),
    of: pick('What of', SURFACES, 'grass'),
    layer: count('Layer', 0, 0, 3),
  },
  build(o, m) {
    const y = 0.08 + o.layer * 0.05;
    m.part(SURFACE_NAME[o.of], o.of, (t) => box(t, -o.w / 2, o.w / 2, 0, y, -o.d / 2, o.d / 2, ['y-']));
  },
});

export const hedge = piece({
  id: 'hedge',
  name: 'Hedge',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 3, 0.5, 24),
    d: size('Thickness', 0.75, 0.5, 3),
    h: size('Height', 1, 0.5, 3),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const s = Math.min(0.16, o.d * 0.22);
    m.part('hedge', 'hedge', (t) => loft4(t, [-x, x, -z, z], [-x + s, x - s, -z + s, z - s], 0, o.h));
  },
});

/** A row of chunky pales on a rail. */
export const fence = piece({
  id: 'fence',
  name: 'Picket fence',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 3, 1, 16),
    h: size('Height', 1, 0.5, 2),
    skin: pick('Colour', ['trim', 'wood', 'metal', 'accent'], 'trim'),
  },
  build(o, m) {
    const n = Math.max(2, Math.round(o.w / 0.6));
    m.part('fence', o.skin, (t) => {
      box(t, -o.w / 2, o.w / 2, o.h * 0.42, o.h * 0.62, -0.05, 0.05, ['x-', 'x+']);
      for (let k = 0; k < n; k++) {
        const x = -o.w / 2 + 0.15 + ((o.w - 0.3) * k) / (n - 1);
        const p: P2[] = [
          [x - 0.15, 0],
          [x + 0.15, 0],
          [x + 0.15, o.h * 0.82],
          [x, o.h],
          [x - 0.15, o.h * 0.82],
        ];
        prismZ(t, p, -0.1, 0.1, { skip: (a, b) => a[1] === 0 && b[1] === 0 });
      }
    });
  },
});

export const lowWall = piece({
  id: 'low_wall',
  name: 'Low wall',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 3, 0.5, 32),
    h: size('Height', 0.75, 0.25, 2.5),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent', 'paving'], 'wall_alt'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('garden_wall', o.skin, (t) => box(t, -x, x, 0, o.h - 0.14, -0.15, 0.15, ['y-', 'y+']));
    m.part('coping', 'trim', (t) => box(t, -x - 0.05, x + 0.05, o.h - 0.14, o.h, -0.23, 0.23));
  },
});

export const planter = piece({
  id: 'planter',
  name: 'Planter',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 1.5, 0.5, 8),
    d: size('Depth', 0.75, 0.5, 4),
    h: size('Box', 0.5, 0.25, 1.5),
    skin: pick('Box colour', ['wood', 'trim', 'accent', 'metal', 'paving', 'wall_alt'], 'wood'),
    of: pick('Planted with', ['hedge', 'sign', 'awning', 'accent', 'grass'], 'hedge'),
    tall: size('Plants', 0.5, 0.25, 2),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('planter', o.skin, (t) => box(t, -x, x, 0, o.h, -z, z, ['y-']));
    m.part('plants', o.of, (t) => {
      const [a, b] = [x - 0.1, z - 0.1];
      loft4(t, [-a, a, -b, b], [-a * 0.72, a * 0.72, -b * 0.6, b * 0.6], o.h, o.h + o.tall);
    });
  },
});

/** Low flowers in two colours along a border. */
export const flowerBed = piece({
  id: 'flower_bed',
  name: 'Flower bed',
  shelf: 'garden',
  sits: 'ground',
  params: { w: size('Length', 2, 0.5, 12), d: size('Depth', 0.75, 0.5, 4) },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.9));
    const step = o.w / n;
    for (let k = 0; k < n; k++)
      m.part('flowers', k % 2 ? 'sign' : 'awning', (t) => {
        const a = -o.w / 2 + k * step;
        loft4(
          t,
          [a, a + step, -o.d / 2, o.d / 2],
          [a + step * 0.22, a + step * 0.78, -o.d * 0.24, o.d * 0.24],
          0,
          0.42,
        );
      });
  },
});

export const parasol = piece({
  id: 'parasol',
  name: 'Parasol and table',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1, 0.75, 2),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'trim'], 'awning'),
  },
  build(o, m) {
    m.part('table', 'wood', (t) => {
      lathe(
        t,
        [
          [0.12, 0],
          [0.12, 0.72],
          [0.45, 0.72],
          [0.45, 0.84],
          [0, 0.84],
        ],
        6,
      );
    });
    m.part('parasol', o.skin, (t) =>
      lathe(
        t,
        [
          [0, 1.95],
          [o.r, 1.75],
          [o.r, 1.9],
          [0, 2.45],
        ],
        8,
      ),
    );
    m.part('parasol_pole', 'trim', (t) => box(t, -0.06, 0.06, 0.84, 1.95, -0.06, 0.06, ['y+', 'y-']));
  },
});

/** Where the game stands one of its own trees, which change with the seasons. */
export const treeSpot = piece({
  id: 'tree_spot',
  name: 'Tree',
  shelf: 'garden',
  sits: 'ground',
  params: {},
  build(_, m) {
    m.part('tree_spot', 'hedge', (t) => box(t, -0.5, 0.5, 0.08, 1.08, -0.5, 0.5));
  },
});

/** A market stall's tilted box of fruit, in two colours. */
export const produce = piece({
  id: 'produce',
  name: 'Fruit and vegetables',
  shelf: 'shopfronts',
  sits: 'ground',
  params: {
    w: size('Width', 1.5, 0.75, 6),
    d: size('Depth', 1, 0.5, 2),
    left: pick('On the left', ['accent', 'sign', 'awning', 'hedge'], 'accent'),
    right: pick('On the right', ['accent', 'sign', 'awning', 'hedge'], 'hedge'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const [front, back] = [0.55, 0.9];
    m.part('stall', 'wood', (t) =>
      prismX(
        t,
        [
          [-z, 0],
          [z, 0],
          [z, back],
          [-z, front],
        ],
        -x,
        x,
        { skip: ([, a], [, b]) => a === 0 && b === 0 },
      ),
    );
    for (const [s, skin] of [
      [-1, o.left],
      [1, o.right],
    ] as const)
      m.part('produce', skin as Role, (t) => {
        const [a, b] = s < 0 ? [-x + 0.06, -0.04] : [0.04, x - 0.06];
        const y = (q: number) => front + ((q + z) / o.d) * (back - front);
        const [p, q] = [-z + 0.06, z - 0.06];
        const low: V3[] = [
          [a, y(q), q],
          [b, y(q), q],
          [b, y(p), p],
          [a, y(p), p],
        ];
        const c = (a + b) / 2;
        const high: V3[] = low.map(([u, v, w]) => [c + (u - c) * 0.5, v + 0.24, w * 0.5] as V3);
        loft(t, [low, high]);
        cap(t, high, [0, 1, 0]);
      });
  },
});

// ---------------------------------------------------------------- signs without letters

export const EMBLEMS = ['fruit', 'cup', 'gear', 'loaf', 'star'] as const;

/** A giant toy of what a place makes or sells: it says so from a street away, in no language. */
export const emblem = piece({
  id: 'emblem',
  name: 'Giant sign',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    shape: pick('Shape', EMBLEMS, 'fruit'),
    size: size('Size', 1.5, 0.75, 6),
    skin: pick('Colour', ['sign', 'accent', 'awning', 'trim', 'metal'], 'sign'),
  },
  build(o, m) {
    EMBLEM[o.shape](m, o.size, o.skin);
  },
});

const EMBLEM: Record<(typeof EMBLEMS)[number], (m: Maker, s: number, skin: Role) => void> = {
  /** Round as an orange, dimpled like an apple: the shop's own colour decides. */
  fruit(m, s, skin) {
    const r = s / 2;
    m.part('sign', skin, (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r * 0.55, 0],
          [r * 0.96, r * 0.55],
          [r * 0.96, r * 1.1],
          [r * 0.62, r * 1.62],
          [0, r * 1.45],
        ],
        8,
      ),
    );
    m.part('stalk', 'wood', (t) =>
      box(t, -r * 0.09, r * 0.09, r * 1.45, r * 1.98, -r * 0.09, r * 0.09, ['y-']),
    );
    m.part('leaf', 'hedge', (t) =>
      prismZ(
        t,
        [
          [r * 0.05, r * 1.72],
          [r * 0.42, r * 1.66],
          [r * 0.86, r * 1.96],
          [r * 0.42, r * 2.02],
        ],
        -r * 0.2,
        r * 0.2,
      ),
    );
  },
  cup(m, s, skin) {
    const r = s * 0.42;
    m.part('sign', skin, (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r * 0.62, 0],
          [r, s * 0.72],
          [r * 0.82, s * 0.72],
          [r * 0.76, s * 0.58],
        ],
        8,
      ),
    );
    m.part('sign_top', 'wood', (t) =>
      cap(
        t,
        ngon(8, r * 0.76).map(([x, z]) => [x, s * 0.58, z] as V3),
        [0, 1, 0],
      ),
    );
    m.part('sign', skin, (t) => {
      box(t, r * 0.8, r * 1.5, s * 0.5, s * 0.62, -s * 0.07, s * 0.07, ['x-']);
      box(t, r * 0.74, r * 1.5, s * 0.16, s * 0.28, -s * 0.07, s * 0.07, ['x-']);
      box(t, r * 1.26, r * 1.5, s * 0.28, s * 0.5, -s * 0.07, s * 0.07, ['y-', 'y+']);
    });
  },
  /** Six square teeth round a wheel, standing on its rim. */
  gear(m, s, skin) {
    const n = 8;
    const R = s / 2;
    const line: P2[] = [];
    for (let i = 0; i < n; i++)
      for (const [f, k] of [
        [-0.3, 0.76],
        [-0.2, 1],
        [0.2, 1],
        [0.3, 0.76],
      ] as const) {
        const [c, q] = cosSin(((i + 0.5 + f) * 4) / n);
        line.push([c * R * k, q * R * k + R]);
      }
    m.part('sign', skin, (t) => prismZ(t, line, -s * 0.09, s * 0.09));
    m.part('sign_hub', 'trim', (t) => {
      const hub = (z: number): V3[] => ngon(8, R * 0.34).map(([x, y]) => [x, y + R, z] as V3);
      for (const f of [-1, 1]) {
        const [a, b] = [hub(f * s * 0.09), hub(f * s * 0.14)];
        loft(t, f < 0 ? [a, b] : [b, a]);
        cap(t, b, [0, 0, f]);
      }
    });
  },
  loaf(m, s, skin) {
    m.part('sign', skin, (t) =>
      prismZ(
        t,
        [
          [-s * 0.5, 0],
          [s * 0.5, 0],
          [s * 0.55, s * 0.25],
          [s * 0.32, s * 0.45],
          [-s * 0.32, s * 0.45],
          [-s * 0.55, s * 0.25],
        ],
        -s * 0.24,
        s * 0.24,
      ),
    );
    for (const k of [-1, 0, 1])
      m.part('sign_mark', 'trim', (t) =>
        box(t, k * s * 0.22 - s * 0.04, k * s * 0.22 + s * 0.04, s * 0.45, s * 0.5, -s * 0.2, s * 0.2, [
          'y-',
        ]),
      );
  },
  star(m, s, skin) {
    const line: P2[] = [];
    for (let i = 0; i < 10; i++) {
      const [c, q] = cosSin(1 + (i * 4) / 10);
      const k = i % 2 ? 0.46 : 1;
      line.push([(c * k * s) / 2, (q * k * s) / 2 + s * 0.405]);
    }
    m.part('sign', skin, (t) => prismZ(t, line, -s * 0.1, s * 0.1));
  },
};

/** A clock with two hands and no numerals. */
export const clock = piece({
  id: 'clock',
  name: 'Clock',
  shelf: 'walls',
  sits: 'wall',
  params: { r: size('Radius', 1, 0.5, 4), rim: pick('Rim', ['accent', 'metal', 'trim', 'wood'], 'accent') },
  build(o, m) {
    const line = ngon(10, o.r).map(([x, z]) => [x, z] as P2);
    const inner = frame(m, line, {
      style: 'deep',
      wide: o.r * 0.18,
      out: 0.26,
      name: 'clock_rim',
      role: o.rim,
    });
    pane(m, inner, 'clock_face', 'trim');
    const hour = () => m.part('clock_hand', 'door', (t) => strip(t, -o.r * 0.45, 0, -o.r * 0.05, o.r * 0.05));
    const minute = () =>
      m.part('minute_hand', 'door', (t) => strip(t, -o.r * 0.05, o.r * 0.05, 0, o.r * 0.66));
    hand(m, 'minutes', 0, [0, 0, 0], [0, 0, -1], minute);
    hand(m, 'hours', 0.25, [0, 0, 0], [0, 0, -1], hour);
  },
});

/** A tower with flat sides for windows to sit on: eight by default, its front one facing the road. */
export const turret = piece({
  id: 'turret',
  name: 'Round tower',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius to its flats', 1.5, 0.75, 8),
    h: size('Height', 6, 1, 60),
    sides: count('Sides', 8, 4, 12),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent'], 'wall_alt'),
  },
  build(o, m) {
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => prismY(t, ngon(o.sides, o.r), 0, o.h));
  },
});

/** A band round a round tower. */
export const turretBand = piece({
  id: 'turret_band',
  name: 'Round tower’s band',
  shelf: 'walls',
  sits: 'top',
  params: {
    r: size('Radius to its flats', 1.5, 0.75, 8),
    h: size('Height', 0.3, 0.1, 2, 0.05),
    out: size('Stands out', 0.15, 0.05, 1, 0.05),
    sides: count('Sides', 8, 4, 12),
    skin: pick('Colour', ['trim', 'accent', 'metal', 'wall', 'wall_alt', 'wood'], 'trim'),
  },
  build(o, m) {
    m.part('cornice', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r, 0],
          [o.r + o.out, 0],
          [o.r + o.out, o.h - o.out * 0.6],
          [o.r, o.h],
        ],
        o.sides,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    prismY(t, ngon(o.sides as number, o.r as number), -2, 6);
    return t;
  },
});

/** A straight flight of steps up to a door. */
export const stairs = piece({
  id: 'stairs',
  name: 'Steps',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 2, 0.75, 16),
    n: count('Steps', 2, 1, 6),
    rise: size('Height', 0.5, 0.25, 3),
    tread: size('Tread', 0.35, 0.25, 1, 0.05),
    skin: pick('Colour', ['paving', 'trim', 'accent', 'wood'], 'paving'),
  },
  build(o, m) {
    const p: P2[] = [[0, 0]];
    for (let k = o.n; k >= 1; k--) {
      const z = -k * o.tread;
      const y = ((o.n - k + 1) / o.n) * o.rise;
      p.push([z, ((o.n - k) / o.n) * o.rise], [z, y]);
    }
    p.push([0, o.rise]);
    m.part('step', o.skin, (t) =>
      prismX(t, p, -o.w / 2, o.w / 2, {
        skip: ([a, c], [b, d]) => (a === 0 && b === 0) || (c === 0 && d === 0),
      }),
    );
  },
  host: wallAndGround,
});

/** A simple pavilion post, for an open side. */
export const column = piece({
  id: 'column',
  name: 'Column',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 0.25, 0.25, 2),
    h: size('Height', 3, 1, 20),
    skin: pick('Colour', ['trim', 'wall', 'wall_alt', 'accent', 'metal', 'wood'], 'trim'),
  },
  build(o, m) {
    m.part('column', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r * 1.35, 0],
          [o.r * 1.35, 0.25],
          [o.r, 0.4],
          [o.r * 0.88, o.h - 0.35],
          [o.r * 1.3, o.h - 0.1],
          [o.r * 1.3, o.h],
          [0, o.h],
        ],
        6,
      ),
    );
  },
});
