import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { hypot } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  cosSin,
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
  sweep,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from '../piece';
import { WALL_SKINS } from '../walls';
import { FINE, arc, ball, fireInto, leant, rod, spun } from './factories';

/**
 * What the small works and the farms needed that the kit had not: crops in rows, beasts, and one thing for each
 * workshop to be known by from above: an anvil, a boat on its blocks, a box of eggs, a quilt for a roof. Whatever
 * has many sides says itself what a plainer one looks like from afar (`drawn`), so a town of them stays cheap.
 */

/** The colours a toy may wear. */
const SKINS = ['accent', 'awning', 'sign', 'metal', 'trim', 'wood', 'roof', 'wall', 'wall_alt'] as const;

type Make = (t: Tris) => void;

/** One part, and what is drawn in its place from afar and on the skyline, where it says (null: nothing). */
function drawn(m: Maker, name: string, role: Role, near: Make, far?: Make, sky?: Make | null): void {
  if (!m.levels || (!far && sky === undefined)) return m.part(name, role, near);
  m.only(TRI_NEAR | (far ? 0 : TRI_FAR) | (sky === undefined ? TRI_SKY : 0), () => m.part(name, role, near));
  // (Smoke rises from each part called a smoke stack: from the one close up, and not from its stand-ins too.)
  const as = name === 'smoke_stack' ? 'stack' : name;
  if (far) m.only(TRI_FAR, () => m.part(as, role, far), true);
  if (sky) m.only(TRI_SKY, () => m.part(as, role, sky), true);
}

/** Close up and from afar, and not on the skyline: a pixel there, and dear for one. */
const nearer = (m: Maker, name: string, role: Role, make: Make): void =>
  drawn(m, name, role, make, undefined, null);

/** Close up only: what nobody misses from afar. */
const fine = (m: Maker, role: Role, make: Make): void => m.part(FINE, role, make);

/** A round solid, foot and top closed: [radius, y] going up. */
const drum = (t: Tris, line: readonly P2[], n: number, x = 0, z = 0): void =>
  lathe(t, [[0, line[0]![1]], ...line, [0, line[line.length - 1]![1]]], n, x, z);

/** An upright ring (a wheel's rim): its middle, outer and inner radius, from z0 back to z1, in `n` flats. */
function hoop(
  t: Tris,
  [cx, cy]: P2,
  R: number,
  r: number,
  z0: number,
  z1: number,
  n: number,
  thin = false,
): void {
  const at = (q: number, i: number, z: number): V3 => {
    const [c, s] = cosSin(((i + 0.5) * 4) / n);
    return [cx + c * q, cy + s * q, z];
  };
  for (let i = 0; i < n; i++) {
    quad(t, at(R, i, z1), at(R, i + 1, z1), at(r, i + 1, z1), at(r, i, z1));
    quad(t, at(R, i + 1, z0), at(R, i, z0), at(r, i, z0), at(r, i + 1, z0));
    if (thin) continue;
    quad(t, at(R, i, z1), at(R, i, z0), at(R, i + 1, z0), at(R, i + 1, z1));
    quad(t, at(r, i, z0), at(r, i, z1), at(r, i + 1, z1), at(r, i + 1, z0));
  }
}

/** A bent pipe in the upright plane facing the road: its middle line [x, y], its radius at each point (0: a tip). */
function pipe(t: Tris, way: readonly P2[], r: readonly number[], n: number, z = 0): void {
  const last = way.length - 1;
  const rings = way.map(([x, y], i): V3[] => {
    if (!r[i]) return [[x, y, z]];
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(last, i + 1)]!];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return Array.from({ length: n }, (_, k): V3 => {
      const [c, s] = cosSin(((k + 0.5) * 4) / n);
      return [x + ux * c * r[i]!, y + uy * c * r[i]!, z + s * r[i]!];
    });
  });
  loft(t, rings);
  const dir = (a: P2, b: P2): V3 => [b[0] - a[0], b[1] - a[1], 0];
  if (r[0]) cap(t, rings[0]!, dir(way[1]!, way[0]!));
  if (r[last]) cap(t, rings[last]!, dir(way[last - 1]!, way[last]!));
}

/** A flat shape [x, z] between two sloping faces, its foot and top at heights of their own at each point. */
function slab(t: Tris, line: readonly P2[], y0: (p: P2) => number, y1: (p: P2) => number): void {
  const p = plan(line);
  const [low, high] = [y0, y1].map((y) => p.map((q): V3 => [q[0], y(q), q[1]])) as [V3[], V3[]];
  loft(t, [low, high]);
  cap(t, low, [0, -1, 0]);
  cap(t, high, [0, 1, 0]);
}

/** Both sides of a shape given down its left side (+x), from the back to the front. */
const mirrored = (half: readonly P2[]): P2[] => [
  ...half,
  ...half
    .filter(([x]) => x !== 0)
    .reverse()
    .map(([x, y]): P2 => [-x, y]),
];

// ---------------------------------------------------------------- the smoky trades

/** The great square chimney of a forge: a broad hearth with a fire in it, shoulders, and a shaft. */
export const forgeStack = piece({
  id: 'work_forge_stack',
  name: 'Forge chimney',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 3.5, 1.5, 6),
    d: size('Depth', 2.5, 1.25, 5),
    h: size('Height', 10, 5, 24),
    fire: yes('Fire', true),
    skin: pick('Colour', WALL_SKINS, 'wall_alt'),
    top: pick('Top', ['trim', 'metal', 'accent', 'wall', 'wood'], 'trim'),
    hood: pick('Round the fire', ['trim', 'metal', 'accent', 'wall', 'wood'], 'metal'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [y1, y2] = [h * 0.36, h * 0.5];
    const [sw, sd] = [w * 0.46, d * 0.55];
    const ring = (a: number, b: number, y: number): V3[] => rect(a, b).map(([x, z]) => [x, y, z]);
    m.part('smoke_stack', o.skin, (t) => {
      loft(t, [ring(w, d, 0), ring(w, d, y1), ring(sw, sd, y2), ring(sw, sd, h)]);
      cap(t, ring(sw, sd, h), [0, 1, 0]);
    });
    nearer(m, 'stack_top', o.top, (t) =>
      sweep(t, rect(sw, sd), [
        [0, h - 1.1],
        [0.24, h - 0.8],
        [0.24, h - 0.4],
        [0, h - 0.3],
      ]),
    );
    fine(m, 'metal', (t) => box(t, -sw * 0.3, sw * 0.3, h - 0.1, h + 0.05, -sd * 0.3, sd * 0.3, ['y-']));
    if (o.fire)
      m.at({ at: [0, 0, -d / 2] }, () => fireInto(m, w * 0.5, Math.max(y1 * 0.8, w * 0.4), 0.3, o.hood));
  },
});

/** A blacksmith's anvil, on the stump of a tree. */
export const anvil = piece({
  id: 'work_anvil',
  name: 'Giant anvil',
  shelf: 'industry',
  sits: 'ground',
  params: {
    s: size('Length', 3.5, 1, 10),
    stump: yes('Stump', true),
    skin: pick('Colour', SKINS, 'metal'),
  },
  build(o, m) {
    const s = o.s;
    const y = o.stump ? 0.28 * s : 0;
    if (o.stump)
      m.part('stump', 'wood', (t) =>
        drum(
          t,
          [
            [0.31 * s, 0],
            [0.27 * s, y],
          ],
          8,
        ),
      );
    const whole: Make = (t) => {
      const line: P2[] = [
        [-0.26, 0],
        [0.26, 0],
        [0.26, 0.09],
        [0.12, 0.17],
        [0.12, 0.28],
        [0.27, 0.36],
        [0.27, 0.55],
        [-0.5, 0.55],
        [-0.5, 0.45],
        [-0.27, 0.38],
        [-0.12, 0.28],
        [-0.12, 0.17],
        [-0.26, 0.09],
      ];
      prismZ(
        t,
        line.map(([x, v]): P2 => [x * s, y + v * s]),
        -0.14 * s,
        0.14 * s,
      );
      pipe(
        t,
        [
          [0.24 * s, y + 0.45 * s],
          [0.4 * s, y + 0.47 * s],
          [0.56 * s, y + 0.52 * s],
        ],
        [0.115 * s, 0.085 * s, 0],
        6,
      );
    };
    drawn(m, 'anvil', o.skin, whole, undefined, (t) => {
      box(t, -0.5 * s, 0.27 * s, y + 0.36 * s, y + 0.55 * s, -0.14 * s, 0.14 * s, ['y-']);
      box(t, -0.16 * s, 0.16 * s, y, y + 0.36 * s, -0.12 * s, 0.12 * s, ['y-', 'y+']);
      tri(
        t,
        [0.27 * s, y + 0.55 * s, -0.12 * s],
        [0.27 * s, y + 0.55 * s, 0.12 * s],
        [0.56 * s, y + 0.52 * s, 0],
      );
      tri(
        t,
        [0.27 * s, y + 0.38 * s, -0.12 * s],
        [0.27 * s, y + 0.55 * s, -0.12 * s],
        [0.56 * s, y + 0.52 * s, 0],
      );
    });
  },
});

/** How far down each drip of wax has run, of ten round the rim. */
const DRIPS = [1, 0.25, 0.7, 0.2, 0.85, 0.3, 0.6, 0.2, 0.95, 0.3];

/** A candle, wax running down it, with a flame that burns by night. A works' tall one smokes. */
export const candle = piece({
  id: 'work_candle',
  name: 'Giant candle',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.25, 0.25, 4),
    h: size('Height', 9, 0.75, 30),
    drip: size('Wax runs down', 1.5, 0, 6),
    saucer: yes('In a holder', true),
    smokes: yes('Smokes', true),
    skin: pick('Colour', SKINS, 'wall_alt'),
    wax: pick('Wax', SKINS, 'trim'),
    holder: pick('Holder', SKINS, 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const small = r < 0.75;
    const stick = (n: number) => (t: Tris) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h],
          [0, h],
        ],
        n,
      );
    drawn(
      m,
      o.smokes ? 'smoke_stack' : 'candle',
      o.skin,
      stick(small ? 6 : 10),
      undefined,
      stick(small ? 4 : 6),
    );
    const drip = Math.min(o.drip, h * 0.8);
    if (drip)
      drawn(
        m,
        'candle_wax',
        o.wax,
        (t) => {
          // One ring round the rim and down, closed on itself, its lower edge as long as each drip.
          const n = 10;
          const ring = (q: number, y: (k: number) => number): V3[] =>
            ngon(n, q).map(([x, z], k) => [x, y(k), z]);
          const low = (k: number) => h - drip * DRIPS[k]!;
          loft(t, [
            ring(r * 0.99, (k) => low(k) + 0.12),
            ring(r + 0.14, low),
            ring(r + 0.14, () => h + 0.02),
            ring(r * 0.7, () => h + 0.1),
            ring(r * 0.99, (k) => low(k) + 0.12),
          ]);
        },
        undefined,
        (t) =>
          lathe(
            t,
            [
              [r + 0.14, h - drip * 0.6],
              [r + 0.14, h + 0.1],
              [0, h + 0.1],
            ],
            6,
          ),
      );
    // Its flame is named as a door's light is: the game lights those, nine nights of ten.
    const flame = (n: number) => (t: Tris) =>
      drum(
        t,
        [
          [r * 0.22, h + r * 0.3],
          [r * 0.46, h + r * 0.95],
          [0, h + r * 2.4],
        ],
        n,
      );
    drawn(m, 'flame_door', 'shop_glass', flame(small ? 4 : 6), undefined, small ? null : flame(4));
    if (!small)
      fine(m, 'metal', (t) => box(t, -r * 0.08, r * 0.08, h - 0.1, h + r * 0.4, -r * 0.08, r * 0.08));
    if (!o.saucer) return;
    drawn(
      m,
      'candle_holder',
      o.holder,
      (t) => {
        lathe(
          t,
          [
            [r * 1.45, 0],
            [r * 2, r * 0.45],
            [r * 1.4, r * 0.18],
            [0, r * 0.18],
          ],
          10,
        );
        hoop(t, [-r * 2.3, r * 0.62], r * 0.55, r * 0.3, -r * 0.16, r * 0.16, 6);
      },
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 1.9, 0],
            [r * 1.9, r * 0.4],
            [0, r * 0.4],
          ],
          6,
        ),
    );
  },
});

/** An oast house's kiln: a round tower, a tall tiled hat, and the white cowl that lets the steam out. */
export const oast = piece({
  id: 'work_oast',
  name: 'Hop kiln',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 2.5, 1.25, 5),
    h: size('Height of the walls', 5, 2, 14),
    rise: size('Height of the roof', 5, 2, 12),
    skin: pick('Colour', WALL_SKINS, 'wall_alt'),
    roof: pick('Roof', ['roof', 'accent', 'metal', 'wood', 'awning'], 'roof'),
    cowl: pick('Cowl', ['trim', 'metal', 'awning', 'sign'], 'trim'),
  },
  build(o, m) {
    const { r, h, rise } = o;
    const top = r * 0.26;
    const n = 10;
    const walls = (n: number) => (t: Tris) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h],
          [0, h],
        ],
        n,
      );
    drawn(m, 'kiln', o.skin, walls(n), undefined, walls(6));
    /** The roof's radius at a share of its height. */
    const at = (k: number) => r + 0.3 + (top - r - 0.3) * k;
    drawn(
      m,
      'roof',
      o.roof,
      (t) => {
        const line: P2[] = [[0, h - 0.3]];
        // Two steps in the tiles are enough to read as a tiled roof.
        for (let k = 0; k < 2; k++) {
          line.push([at(k / 2) + (k ? 0.2 : 0), h + 0.12 + rise * (k / 2)]);
          line.push([at((k + 1) / 2), h + 0.12 + rise * ((k + 1) / 2)]);
        }
        line.push([0, h + 0.12 + rise]);
        lathe(t, line, n);
      },
      (t) =>
        drum(
          t,
          [
            [at(0), h - 0.1],
            [at(0), h + 0.12],
            [at(1), h + 0.12 + rise],
          ],
          n,
        ),
      (t) =>
        lathe(
          t,
          [
            [at(0), h],
            [at(1), h + rise],
          ],
          6,
        ),
    );
    nearer(m, 'kiln_band', 'trim', (t) =>
      lathe(
        t,
        [
          [r - 0.02, h - 0.55],
          [r + 0.16, h - 0.4],
          [r - 0.02, h - 0.05],
        ],
        n,
      ),
    );
    // The cowl: a hood that leans back from the wind, open in front, with a finger to turn it by.
    const y = h + rise;
    const c = top * 1.35;
    const lean = (q: number, up: number, back: number): V3[] =>
      ngon(6, q).map(([x, z]) => [x, y + up, z + back]);
    drawn(
      m,
      'smoke_stack',
      o.cowl,
      (t) => {
        const rings = [lean(c, 0, 0), lean(c * 1.05, c * 0.5, 0), lean(c * 0.28, c * 3.4, c * 0.55)];
        loft(t, rings);
        cap(t, rings[0]!, [0, -1, 0]);
        cap(t, rings[2]!, [0, 1, 0]);
      },
      undefined,
      (t) => {
        const ring = (q: number, up: number, back: number) =>
          rect(q * 2, q * 2).map(([x, z]): V3 => [x, y + up, z + back]);
        const rings = [ring(c * 0.9, 0, 0), ring(c * 0.25, c * 3.4, c * 0.55)];
        loft(t, rings);
        cap(t, rings[1]!, [0, 1, 0]);
      },
    );
    fine(m, 'metal', (t) => {
      const [low, high] = [y + c * 0.55, y + c * 2.3];
      prismX(
        t,
        [
          [-c * 1.08, low],
          [-c * 0.42, high],
          [-c * 0.2, high],
          [-c * 0.8, low],
        ],
        -c * 0.36,
        c * 0.36,
      );
    });
  },
});

/** A wooden boat on the blocks it was built on, its bow to the road. */
export const hull = piece({
  id: 'work_hull',
  name: 'Boat on blocks',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 13, 4, 28),
    b: size('Width', 4.5, 1.5, 9),
    h: size('Depth', 3, 1, 7),
    up: size('Height of the blocks', 1, 0.25, 4),
    cabin: yes('Cabin', true),
    skin: pick('Topsides', SKINS, 'awning'),
    under: pick('Under water', SKINS, 'accent'),
    rail: pick('Rail', SKINS, 'trim'),
  },
  build(o, m) {
    const { l, h, up } = o;
    const b = o.b / 2;
    // Six ribs from the stern to the bow: how wide at the keel's side, the waterline and the rail, how high the
    // rail runs, and how far aft each of the lower two lies (the bow rakes forward).
    const RIBS: [z: number, keel: number, water: number, deck: number, high: number][] = [
      [0.5, 0.1, 0.6, 0.82, 1.06],
      [0.24, 0.16, 0.86, 1, 0.98],
      [-0.04, 0.16, 0.86, 1, 0.96],
      [-0.27, 0.1, 0.58, 0.8, 1.04],
      [-0.42, 0.04, 0.24, 0.44, 1.18],
      [-0.5, 0, 0, 0, 1.34],
    ];
    const bow = (i: number, k: number) => (i === 5 ? k : i === 4 ? k * 0.4 : 0);
    const point = (i: number, row: number, s: number): V3 => {
      const [z, keel, water, deck, high] = RIBS[i]!;
      const wide = [keel, water, deck * 0.98, deck][row]!;
      const y = [0, 0.42, high - 0.16, high][row]!;
      const rake = [0.12, 0.06, 0.012, 0][row]!;
      return [s * wide * b, up + y * h, (z + bow(i, rake)) * l];
    };
    const strake = (row: number) => (t: Tris) => {
      for (const s of [1, -1])
        for (let i = 0; i < 5; i++) {
          const [p, q, u, v] = [
            point(i, row, s),
            point(i + 1, row, s),
            point(i + 1, row + 1, s),
            point(i, row + 1, s),
          ];
          if (s > 0) quad(t, p, q, u, v);
          else quad(t, q, p, v, u);
        }
      // The flat stern.
      quad(t, point(0, row, -1), point(0, row, 1), point(0, row + 1, 1), point(0, row + 1, -1));
    };
    const across = (row: number): V3[] => [
      ...RIBS.map((_, i) => point(i, row, 1)),
      ...RIBS.map((_, i) => point(5 - i, row, -1)).slice(1),
    ];
    m.part('hull', o.under, (t) => {
      strake(0)(t);
      cap(t, across(0), [0, -1, 0]);
      cap(t, across(1), [0, 1, 0]);
    });
    m.part('hull', o.skin, strake(1));
    m.part('hull_rail', o.rail, strake(2));
    m.part('deck', 'wood', (t) => cap(t, across(3), [0, 1, 0]));
    nearer(m, 'rudder', o.under, (t) =>
      box(t, -0.1, 0.1, up - 0.02, up + h * 0.6, l * 0.49, l * 0.49 + h * 0.3),
    );
    m.part('hull_blocks', 'wood', (t) => {
      for (const z of [-0.26, 0.02, 0.3])
        box(t, -b * 0.75, b * 0.75, 0, up + 0.05, z * l - 0.3, z * l + 0.3, ['y-']);
    });
    fine(m, 'wood', (t) => {
      for (const s of [-1, 1])
        for (const z of [-0.12, 0.17])
          rod(t, [s * b * 1.35, 0, z * l], [s * b * 0.95, up + h * 0.55, z * l], 0.12);
    });
    if (!o.cabin) return;
    const y = up + h * 0.96;
    const [c, z0, z1, top] = [b * 0.5, -0.02 * l, 0.22 * l, y + h * 0.55];
    m.part('cabin', 'trim', (t) => box(t, -c, c, y, top, z0, z1));
    m.part('cabin_roof', o.rail, (t) => box(t, -c - 0.2, c + 0.2, top, top + 0.22, z0 - 0.3, z1 + 0.2));
    m.part('cabin_glass', 'glass', (t) => {
      const [a, d] = [y + h * 0.2, y + h * 0.45];
      quad(
        t,
        [c * 0.8, a, z0 - 0.04],
        [-c * 0.8, a, z0 - 0.04],
        [-c * 0.8, d, z0 - 0.04],
        [c * 0.8, d, z0 - 0.04],
      );
      for (const s of [-1, 1]) {
        const x = s * (c + 0.04);
        const [p, q] = s > 0 ? [z1 - 0.3, z0 + 0.3] : [z0 + 0.3, z1 - 0.3];
        quad(t, [x, a, p], [x, a, q], [x, d, q], [x, d, p]);
      }
    });
  },
});

/** A pot-bellied stove as big as a house, its fire behind bars, its pipe the works' own chimney. */
export const giantStove = piece({
  id: 'work_giant_stove',
  name: 'Giant stove',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 4, 1, 7),
    h: size('Height', 7, 2, 14),
    pipe: size('Height of the pipe', 5, 1, 16),
    skin: pick('Colour', SKINS, 'wall'),
    iron: pick('Iron', ['metal', 'accent', 'trim', 'wood'], 'metal'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const belly: P2[] = [
      [r * 0.72, h * 0.17],
      [r, h * 0.4],
      [r, h * 0.65],
      [r * 0.76, h * 0.9],
    ];
    drawn(
      m,
      'stove',
      o.skin,
      (t) => drum(t, belly, n),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 0.72, h * 0.15],
            [r, h * 0.42],
            [r, h * 0.65],
            [r * 0.74, h * 0.95],
            [0, h],
          ],
          8,
        ),
    );
    // It stands on four bowed legs, as they do.
    drawn(
      m,
      'stove_leg',
      o.iron,
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const ring = (q: number, y: number, w: number) =>
              rect(w * 2, w * 2).map(([x, z]): V3 => [a * q + x, y, b * q + z]);
            const rings = [ring(r * 0.68, 0, r * 0.12), ring(r * 0.5, h * 0.2, r * 0.1)];
            loft(t, rings);
            cap(t, rings[1]!, [0, 1, 0]);
          }
      },
      undefined,
      (t) => box(t, -r * 0.7, r * 0.7, 0, h * 0.2, -r * 0.7, r * 0.7, ['y-', 'y+']),
    );
    nearer(m, 'stove_ash', o.iron, (t) =>
      lathe(
        t,
        [
          [0, h * 0.12],
          [r * 0.82, h * 0.13],
          [r * 0.82, h * 0.19],
          [0, h * 0.24],
        ],
        n,
      ),
    );
    const lid = (t: Tris) =>
      lathe(
        t,
        [
          [0, h * 0.89],
          [r * 0.96, h * 0.915],
          [r * 0.96, h * 0.965],
          [0, h * 1.01],
        ],
        n,
      );
    nearer(m, 'stove_top', o.iron, lid);
    for (const y of [0.4, 0.65])
      nearer(m, 'stove_band', o.iron, (t) =>
        lathe(
          t,
          [
            [r * 0.98, h * (y - 0.022)],
            [r + 0.16, h * y],
            [r * 0.98, h * (y + 0.022)],
          ],
          n,
        ),
      );
    // The fire, named as a door is so that it glows most nights, and the bars before it.
    const [x, y0, y1, z] = [r * 0.25, h * 0.435, h * 0.615, -r];
    m.part('stove_door', o.iron, (t) => box(t, -x - 0.3, x + 0.3, y0 - 0.1, y1 + 0.1, z - 0.2, z + 0.1));
    m.part('fire_door', 'shop_glass', (t) =>
      quad(t, [x, y0, z - 0.24], [-x, y0, z - 0.24], [-x, y1, z - 0.24], [x, y1, z - 0.24]),
    );
    fine(m, o.iron, (t) => {
      for (const k of [-0.5, 0, 0.5])
        box(t, k * x - 0.07, k * x + 0.07, y0, y1, z - 0.32, z - 0.22, ['y-', 'y+']);
    });
    // Its latch, a knob of a colour that can be held.
    fine(m, 'accent', (t) => ball(t, [-x - 0.3, (y0 + y1) / 2, z - 0.4], [0.3, 0.3, 0.3], 5, 2));
    // The pipe, a collar and a hat against the rain.
    const [q, top] = [r * 0.2, h + o.pipe];
    const pipework = (n: number) => (t: Tris) => {
      drum(
        t,
        [
          [q, h * 0.97],
          [q, top - q * 1.2],
        ],
        n,
      );
      drum(
        t,
        [
          [q * 2, top - q * 0.9],
          [0, top],
        ],
        n,
      );
    };
    drawn(m, 'smoke_stack', o.iron, pipework(8), undefined, pipework(5));
    const [from, span] = [h * 0.97, top - q * 1.2 - h * 0.97];
    fine(m, o.iron, (t) => {
      const [low, high] = [from + span * 0.4, from + span * 0.4 + Math.min(0.5, span * 0.2)];
      lathe(
        t,
        [
          [q, low],
          [q * 1.3, (low + high) / 2],
          [q, high],
        ],
        8,
      );
      box(t, -q * 0.7, q * 0.7, top - q * 1.3, top - q * 0.7, -0.05, 0.05);
    });
  },
});

/** The top of a coffee mill: the bowl the beans go in, and the handle that grinds them. */
export const millTop = piece({
  id: 'work_mill_top',
  name: 'Coffee mill’s bowl and handle',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Bowl’s width', 5.5, 1, 14),
    turned: count('Handle turned', 1, 0, 7),
    skin: pick('Bowl', SKINS, 'metal'),
    arm: pick('Handle', SKINS, 'trim'),
    knob: pick('Knob', SKINS, 'accent'),
  },
  build(o, m) {
    const s = o.w / 2;
    const bowl = (n: number) => (t: Tris) =>
      drum(
        t,
        [
          [s * 0.5, 0],
          [s * 0.56, s * 0.16],
          [s, s * 0.66],
          [s, s * 0.8],
        ],
        n,
      );
    drawn(m, 'mill_bowl', o.skin, bowl(12), undefined, bowl(7));
    // Heaped with beans; a few on top are whole ones.
    const beans = (n: number) => (t: Tris) =>
      lathe(
        t,
        [
          [s * 0.9, s * 0.8],
          [s * 0.55, s * 1.12],
          [0, s * 1.22],
        ],
        n,
      );
    drawn(m, 'mill_beans', 'wood', beans(9), undefined, beans(6));
    for (const [x, z, turned] of [
      [-0.3, -0.5, 1],
      [0.38, -0.36, 7],
    ] as const)
      m.at({ at: [x * s, s * 1.02, z * s], turn: turned }, () => {
        fine(m, 'wood', (t) => ball(t, [0, s * 0.08, 0], [s * 0.28, s * 0.14, s * 0.18], 6, 3));
        fine(m, o.arm, (t) => box(t, -s * 0.18, s * 0.18, s * 0.16, s * 0.22, -s * 0.02, s * 0.02));
      });
    m.at({ turn: o.turned }, () => {
      m.stay(() =>
        m.part('mill_handle', o.arm, (t) => {
          const w = Math.max(0.1, s * 0.075);
          pipe(
            t,
            [
              [0, s * 1.1],
              [0, s * 1.62],
              [-s * 0.4, s * 1.8],
              [-s * 1.4, s * 1.8],
            ],
            [w, w, w, w],
            4,
          );
        }),
      );
      m.part('mill_knob', o.knob, (t) =>
        drum(
          t,
          [
            [s * 0.14, s * 1.72],
            [s * 0.25, s * 2.02],
            [s * 0.2, s * 2.26],
            [0, s * 2.34],
          ],
          7,
          -s * 1.32,
        ),
      );
    });
  },
});

/** A match as tall as a chimney, burnt at the top: a works' own smokes. */
export const giantMatch = piece({
  id: 'work_giant_match',
  name: 'Giant match',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 13, 1, 30),
    r: size('Thickness', 0.5, 0.25, 2, 0.05),
    burnt: yes('Burnt', true),
    skin: pick('Head', SKINS, 'accent'),
    stick: pick('Stick', ['wood', 'trim', 'sign'], 'wood'),
  },
  build(o, m) {
    const { h, r } = o;
    const cut = o.burnt ? h * 0.72 : h - r * 3;
    m.part('match', o.stick, (t) => box(t, -r, r, 0, cut, -r, r, o.burnt ? ['y-', 'y+'] : ['y-']));
    if (o.burnt)
      drawn(
        m,
        'smoke_stack',
        'metal',
        (t) => {
          // Burnt sticks shrink and curl.
          const [b, d] = [cut + (h - cut) * 0.5, r * 0.5];
          const ring = (q: number, y: number, x: number): V3[] =>
            rect(q * 2, q * 2).map(([a, z]) => [a + x, y, z]);
          loft(t, [ring(r, cut, 0), ring(r * 0.75, b, 0), ring(r * 0.6, h - r * 2.6, -d)]);
          ball(t, [-d, h - r * 1.4, 0], [r * 1.25, r * 1.5, r * 1.25], 6, 4);
        },
        undefined,
        (t) => {
          box(t, -r * 0.8, r * 0.8, cut, h - r * 2.4, -r * 0.8, r * 0.8, ['y-', 'y+']);
          ball(t, [-r * 0.5, h - r * 1.4, 0], [r * 1.25, r * 1.5, r * 1.25], 4, 2);
        },
      );
    else m.part('match_head', o.skin, (t) => ball(t, [0, h - r * 2, 0], [r * 1.7, r * 2.1, r * 1.7], 6, 4));
  },
});

/** A box of matches as big as a shed, its tray pushed out toward the road. */
export const matchbox = piece({
  id: 'work_matchbox',
  name: 'Giant matchbox',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 11, 3, 24),
    l: size('Length', 13, 3, 26),
    h: size('Height', 5.5, 1.5, 12),
    out: size('Pushed out', 5, 1, 14),
    n: count('Matches', 6, 1, 12),
    skin: pick('Box', SKINS, 'awning'),
    strike: pick('Striking strip', SKINS, 'metal'),
    tray: pick('Tray', SKINS, 'trim'),
    head: pick('Heads', SKINS, 'accent'),
    lid: pick('Label', SKINS, 'sign'),
  },
  build(o, m) {
    const { w, l, h, out } = o;
    const [x, z] = [w / 2, l / 2];
    m.part('matchbox', o.skin, (t) => box(t, -x, x, 0, h, -z, z, ['y-']));
    m.part('matchbox_strip', o.strike, (t) => {
      for (const s of [-1, 1])
        box(t, Math.min(s * x, s * (x + 0.08)), Math.max(s * x, s * (x + 0.08)), h * 0.26, h * 0.74, -z, z);
    });
    // On the lid, a picture of a flame.
    m.part('matchbox_label', o.lid, (t) => {
      const y = h + 0.08;
      const [a, b] = [x * 0.74, z * 0.74];
      box(t, -a, a, h, y, -b, b, ['y-']);
    });
    m.part('matchbox_flame', o.head, (t) => {
      const s = Math.min(x, z) * 0.6;
      const line: P2[] = [
        [0, 1],
        [0.42, 0.72],
        [0.5, 0.3],
        [0.3, -0.1],
        [0.1, -0.9],
        [-0.16, -0.3],
        [-0.42, 0.02],
        [-0.5, 0.45],
        [-0.34, 0.8],
      ];
      prismY(
        t,
        line.map(([a, b]): P2 => [a * s, b * s]),
        h + 0.02,
        h + 0.16,
      );
    });
    // The tray: three walls round a bed of matches.
    const [a, th, rim] = [x - 0.35, 0.3, h * 0.56];
    m.part('match_tray', o.tray, (t) =>
      prismY(
        t,
        [
          [-a, -z],
          [-a, -z - out],
          [a, -z - out],
          [a, -z],
          [a - th, -z],
          [a - th, -z - out + th],
          [-a + th, -z - out + th],
          [-a + th, -z],
        ],
        0,
        rim,
      ),
    );
    const bed = h * 0.42;
    m.part('match_bed', o.strike, (t) => box(t, -a + 0.1, a - 0.1, 0, bed, -z - out + 0.1, -z, ['y-', 'z+']));
    const step = (2 * (a - th)) / o.n;
    const r = Math.min(step * 0.28, h * 0.14);
    for (let k = 0; k < o.n; k++) {
      const c = -a + th + step * (k + 0.5);
      // Not one of them lies quite as the next.
      const from = Math.min(-z - 0.1, -z - out + th + r * (3.4 + (k % 3) * 0.7));
      m.part('match', 'wood', (t) => box(t, c - r, c + r, bed, bed + r * 2, from, -z, ['y-', 'z+']));
      drawn(
        m,
        'match_head',
        o.head,
        (t) => ball(t, [c, bed + r, from - r * 0.6], [r * 1.6, r * 1.6, r * 2.1], 7, 4),
        undefined,
        (t) => ball(t, [c, bed + r, from - r * 0.6], [r * 1.6, r * 1.6, r * 2.1], 4, 2),
      );
    }
  },
});

/** Half round a fish from its tail, under it, to its nose: how far along from the nose, and how far down. */
const FISH: readonly P2[] = [
  [0.8, 0.045],
  [0.67, 0.12],
  [0.5, 0.195],
  [0.3, 0.19],
  [0.12, 0.11],
  [0, 0],
];

/** Big fish hung on a rail to smoke, one behind the other, as if they swam along it. */
export const fishRack = piece({
  id: 'work_fish_rack',
  name: 'Fish hung to smoke',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Fish', 2, 1, 6),
    l: size('Length of a fish', 6, 1, 14),
    h: size('Height of the rail', 5, 1.75, 14),
    skin: pick('Colour', SKINS, 'metal'),
    second: pick('Every other one', SKINS, 'awning'),
    fin: pick('Fins', SKINS, 'accent'),
    frame: pick('Rail', ['wood', 'metal', 'trim', 'accent'], 'wood'),
  },
  build(o, m) {
    const l = Math.min(o.l, o.h * 1.5);
    const x = (o.n * l * 1.08) / 2 + 0.2;
    const y = Math.max(l * 0.24, o.h - l * 0.34);
    m.part('fish_rail', o.frame, (t) => {
      for (const s of [-1, 1]) box(t, s * x - 0.15, s * x + 0.15, 0, o.h, -0.15, 0.15, ['y-']);
      box(t, -x - 0.5, x + 0.5, o.h, o.h + 0.3, -0.18, 0.18);
    });
    for (let k = 0; k < o.n; k++) {
      const c = (k - (o.n - 1) / 2) * l * 1.08;
      const skin = k % 2 ? o.second : o.skin;
      const at = ([u, v]: P2): P2 => [c + (u - 0.5) * l, y + v * l];
      const round = (half: readonly P2[]): P2[] => [
        ...half.map(([u, v]) => at([u, v])),
        ...half
          .slice(0, -1)
          .reverse()
          .map(([u, v]) => at([u, -v])),
      ];
      const flat = (t: Tris, line: readonly P2[], fat: number) =>
        prismZ(
          t,
          line.map((q) => at(q)),
          -fat * l,
          fat * l,
        );
      // Fat in the middle, thin at its edge.
      drawn(
        m,
        'fish',
        skin,
        (t) => {
          const line = round(FISH);
          const ring = (q: number, z: number) =>
            line.map(([a, b]): V3 => [c - l * 0.08 + (a - c + l * 0.08) * q, y + (b - y) * q, z * l]);
          const rings = [ring(0.6, -0.09), ring(1, 0), ring(0.6, 0.09)];
          loft(t, rings);
          cap(t, rings[0]!, [0, 0, -1]);
          cap(t, rings[2]!, [0, 0, 1]);
        },
        undefined,
        (t) =>
          prismZ(
            t,
            round([
              [1, 0.17],
              [0.78, 0.03],
              [0.4, 0.2],
              [0, 0],
            ]),
            -l * 0.06,
            l * 0.06,
          ),
      );
      nearer(m, 'fish_tail', o.fin, (t) => {
        const TAIL: P2[] = [
          [0.76, 0.05],
          [0.76, -0.05],
          [1, -0.19],
          [0.93, 0],
          [1, 0.19],
        ];
        flat(t, TAIL, 0.025);
        const BACK: P2[] = [
          [0.28, 0.16],
          [0.62, 0.13],
          [0.6, 0.26],
          [0.42, 0.29],
        ];
        flat(t, BACK, 0.02);
        const BELLY: P2[] = [
          [0.4, -0.18],
          [0.52, -0.26],
          [0.58, -0.15],
        ];
        flat(t, BELLY, 0.02);
      });
      // The gill behind the head, an eye on either side, and the hooks it hangs by.
      fine(m, o.fin, (t) =>
        flat(
          t,
          [
            [0.26, -0.13],
            [0.3, -0.13],
            [0.34, 0],
            [0.3, 0.13],
            [0.26, 0.13],
            [0.3, 0],
          ],
          0.085,
        ),
      );
      fine(m, 'metal', (t) =>
        spun(
          t,
          'z',
          [
            [0, -l * 0.1],
            [l * 0.032, -l * 0.1],
            [l * 0.032, l * 0.1],
            [0, l * 0.1],
          ],
          6,
          [c - l * 0.33, y + l * 0.045, 0],
        ),
      );
      fine(m, 'metal', (t) => {
        for (const u of [0.24, 0.7]) {
          const [a, b] = at([u, 0.08]);
          box(t, a - 0.05, a + 0.05, b, o.h + 0.05, -0.05, 0.05);
        }
      });
    }
  },
});

/** A kettle on the boil, steam coming out of its spout. */
export const giantKettle = piece({
  id: 'work_giant_kettle',
  name: 'Giant kettle',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 3, 0.75, 7),
    smokes: yes('Steams', true),
    skin: pick('Colour', SKINS, 'awning'),
    band: pick('Foot and lid', SKINS, 'trim'),
    grip: pick('Handle', SKINS, 'wood'),
  },
  build(o, m) {
    const r = o.r;
    const body: P2[] = [
      [r * 0.86, 0.1 * r],
      [r, r * 0.34],
      [r * 0.97, r * 0.72],
      [r * 0.76, r * 1.1],
      [r * 0.44, r * 1.3],
    ];
    drawn(
      m,
      'kettle',
      o.skin,
      (t) => drum(t, body, 12),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 0.86, 0],
            [r, r * 0.34],
            [r * 0.76, r * 1.1],
            [0, r * 1.4],
          ],
          8,
        ),
    );
    m.part('kettle_foot', o.band, (t) =>
      drum(
        t,
        [
          [r * 0.92, 0],
          [r * 0.92, r * 0.14],
        ],
        12,
      ),
    );
    m.part('kettle_lid', o.band, (t) =>
      drum(
        t,
        [
          [r * 0.5, r * 1.26],
          [r * 0.5, r * 1.34],
          [r * 0.12, r * 1.44],
          [r * 0.1, r * 1.5],
          [r * 0.17, r * 1.6],
          [0, r * 1.7],
        ],
        8,
      ),
    );
    const spout: [P2[], number[]] = [
      [
        [-r * 0.75, r * 0.42],
        [-r * 1.18, r * 0.62],
        [-r * 1.42, r * 1.08],
        [-r * 1.66, r * 1.34],
      ],
      [r * 0.34, r * 0.24, r * 0.17, r * 0.15],
    ];
    // (The smoke rises from the middle of what is called a smoke stack: only the spout's tip is.)
    m.part('kettle_spout', o.skin, (t) => pipe(t, spout[0], spout[1], 6));
    m.part(o.smokes ? 'smoke_stack' : 'kettle_tip', o.band, (t) =>
      pipe(
        t,
        [
          [-r * 1.6, r * 1.27],
          [-r * 1.76, r * 1.45],
        ],
        [r * 0.2, r * 0.21],
        6,
      ),
    );
    m.part('kettle_handle', o.grip, (t) => {
      const [outer, inner] = [arc(r * 0.92, 0, 2, 6, 0, r * 1.15), arc(r * 0.74, 0, 2, 6, 0, r * 1.15)];
      prismZ(t, [...outer, ...inner.reverse()], -r * 0.13, r * 0.13);
    });
  },
});

// ---------------------------------------------------------------- farms

/** A slatted crate as big as a barn, heaped with apples. */
export const fruitCrate = piece({
  id: 'work_fruit_crate',
  name: 'Giant crate of apples',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 10, 2, 24),
    d: size('Depth', 8, 2, 24),
    h: size('Height', 5, 1, 14),
    slats: count('Boards', 3, 1, 6),
    across: count('Apples across', 3, 1, 6),
    deep: count('Apples deep', 2, 1, 6),
    skin: pick('Boards', SKINS, 'wood'),
    inside: pick('Behind the boards', SKINS, 'wall'),
    fruit: pick('Apples', SKINS, 'accent'),
    second: pick('Every other one', [...SKINS, 'hedge'], 'hedge'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    m.part(o.inside === 'wall_alt' ? 'wall_alt' : 'wall', o.inside, (t) =>
      box(t, -x + 0.2, x - 0.2, 0, h * 0.94, -z + 0.2, z - 0.2, ['y-']),
    );
    const high = h / (o.slats + (o.slats - 1) * 0.34);
    for (let k = 0; k < o.slats; k++) {
      const y = k * high * 1.34;
      m.part('crate_board', o.skin, (t) => {
        for (const s of [-1, 1]) {
          box(t, -x, x, y, y + high, s > 0 ? z - 0.22 : -z, s > 0 ? z : -z + 0.22);
          box(t, s > 0 ? x - 0.22 : -x, s > 0 ? x : -x + 0.22, y, y + high, -z + 0.22, z - 0.22, [
            'z-',
            'z+',
          ]);
        }
      });
    }
    m.part('crate_post', o.skin, (t) => {
      const p = 0.32;
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          box(
            t,
            s > 0 ? x - p - 0.2 : -x + 0.2,
            s > 0 ? x - 0.2 : -x + p + 0.2,
            0,
            h + 0.25,
            e > 0 ? z - p - 0.2 : -z + 0.2,
            e > 0 ? z - 0.2 : -z + p + 0.2,
            ['y-'],
          );
    });
    const [sx, sz] = [(w - 1) / o.across, (d - 1) / o.deep];
    const r = Math.min(sx, sz) * 0.52;
    const apple = (cx: number, y: number, cz: number, odd: boolean) => {
      const line: P2[] = [
        [0, 0.1 * r],
        [r * 0.92, r * 0.55],
        [r, r * 1.1],
        [r * 0.6, r * 1.68],
        [0, r * 1.45],
      ];
      const skin = odd ? o.second : o.fruit;
      drawn(
        m,
        'apple',
        skin,
        (t) =>
          drum(
            t,
            line.map(([a, b]): P2 => [a, b + y]),
            7,
            cx,
            cz,
          ),
        (t) =>
          drum(
            t,
            line.map(([a, b]): P2 => [a, b + y]),
            6,
            cx,
            cz,
          ),
        (t) =>
          lathe(
            t,
            [
              [r, y + r * 0.6],
              [0, y + r * 1.6],
            ],
            5,
            cx,
            cz,
          ),
      );
      fine(m, 'wood', (t) =>
        box(t, cx - r * 0.06, cx + r * 0.06, y + r * 1.4, y + r * 1.9, cz - r * 0.06, cz + r * 0.06, ['y-']),
      );
    };
    for (let i = 0; i < o.across; i++)
      for (let j = 0; j < o.deep; j++)
        apple(
          (i - (o.across - 1) / 2) * sx,
          h * 0.94 - r * (0.75 + ((i * 2 + j) % 3) * 0.16),
          (j - (o.deep - 1) / 2) * sz,
          (i * 2 + j) % 4 === 1,
        );
    // One more on top of the heap.
    if (o.across > 1) apple(sx * 0.5 * (o.across % 2 ? 1 : 0.2), h * 0.94 + r * 0.3, 0, false);
  },
});

/** An orchard tree with fruit in it. */
export const fruitTree = piece({
  id: 'work_fruit_tree',
  name: 'Apple tree',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1.4, 0.5, 3.5),
    h: size('Height', 3.25, 1.25, 8),
    n: count('Fruit', 6, 0, 10),
    fruit: pick('Fruit’s colour', SKINS, 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const low = h * 0.3;
    const mid = (h + low) / 2;
    const tall = (h - low) / 2;
    m.part('trunk', 'wood', (t) => box(t, -r * 0.13, r * 0.13, 0, mid, -r * 0.13, r * 0.13, ['y-', 'y+']));
    drawn(
      m,
      'crown',
      'hedge',
      (t) => ball(t, [0, mid, 0], [r, tall, r], 7, 3),
      undefined,
      (t) => ball(t, [0, mid, 0], [r, tall, r], 5, 2),
    );
    for (let k = 0; k < o.n; k++) {
      // Round and round, a third of the way up and two thirds.
      const [c, s] = cosSin((k * 4) / 2.62 + 2.7);
      const up = k % 2 ? 0.52 : -0.2;
      const q = r * Math.sqrt(1 - up * up) * 0.94;
      fine(m, o.fruit, (t) => ball(t, [c * q, mid + up * tall, s * q], [r * 0.15, r * 0.16, r * 0.15], 4, 2));
    }
  },
  host(o) {
    // The trunk goes up into the leaves.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -r * 0.2, r * 0.2, 0, h * 0.7, -r * 0.2, r * 0.2);
    return t;
  },
});

/** A sheet along a line [x, y] from its left eave to its right, as thick as asked, from the front to the back. */
function sheet(t: Tris, under: readonly P2[], over: readonly P2[], z: number): void {
  const n = under.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [over[i]!, over[i + 1]!, under[i]!, under[i + 1]!];
    quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
    quad(t, [c[0], c[1], -z], [c[0], c[1], z], [e[0], e[1], z], [e[0], e[1], -z]);
    quad(t, [c[0], c[1], z], [a[0], a[1], z], [b[0], b[1], z], [e[0], e[1], z]);
    quad(t, [a[0], a[1], -z], [c[0], c[1], -z], [e[0], e[1], -z], [b[0], b[1], -z]);
  }
  const [a, c, b, e] = [over[0]!, under[0]!, over[n]!, under[n]!];
  quad(t, [c[0], c[1], z], [c[0], c[1], -z], [a[0], a[1], -z], [a[0], a[1], z]);
  quad(t, [e[0], e[1], -z], [e[0], e[1], z], [b[0], b[1], z], [b[0], b[1], -z]);
}

/** The walls under a sheet's two ends. */
function ends(m: Maker, skin: Role, w: number, d: number, under: readonly P2[]): void {
  m.part('gable', skin, (t) => {
    const face: P2[] = [[-w / 2, 0], [w / 2, 0], ...under.slice(1, -1)];
    for (const s of [-1, 1])
      cap(
        t,
        face.map(([x, y]) => [x, y, (s * d) / 2] as V3),
        [0, 0, s],
      );
  });
}

/** A shape [along the roof's own surface, z] laid on a sheet, folded wherever the sheet is, a hand's breadth off it. */
function laidOn(t: Tris, over: readonly P2[], shape: readonly P2[], lift: number): void {
  let from = 0;
  for (let i = 0; i + 1 < over.length; i++) {
    const [a, b] = [over[i]!, over[i + 1]!];
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    // What of the shape lies on this fold: cut at one edge of it, then at the other.
    let line = [...shape];
    for (const [edge, side] of [
      [from, 1],
      [from + l, -1],
    ] as const) {
      const out: P2[] = [];
      line.forEach((p, k) => {
        const q = line[(k + 1) % line.length]!;
        const [dp, dq] = [(p[0] - edge) * side, (q[0] - edge) * side];
        if (dp >= 0) out.push(p);
        if (dp * dq < 0) out.push([edge, p[1] + ((q[1] - p[1]) * dp) / (dp - dq)]);
      });
      line = out;
    }
    if (line.length > 2) {
      const n: V3 = [(b[1] - a[1]) / l, (a[0] - b[0]) / l, 0];
      cap(
        t,
        line.map(([u, z]): V3 => {
          const k = (u - from) / l;
          return [a[0] + (b[0] - a[0]) * k + n[0] * lift, a[1] + (b[1] - a[1]) * k + n[1] * lift, z];
        }),
        n,
      );
    }
    from += l;
  }
}

/** A blot, not quite round, about a place: `w` along the roof's surface by `d` along its ridge. */
const blot = (u: number, z: number, w: number, d: number, turn: number): P2[] =>
  [1, 0.82, 1.05, 0.78, 1, 0.9, 0.74].map((r, k): P2 => {
    const [c, s] = cosSin(((k + turn) * 4) / 7);
    return [u + c * r * w, z + s * r * d];
  });

/** A barn's roof from its left eave to its right: steep, then shallow. The eaves run on down the steep part. */
const BARN = (w: number, rise: number, eave: number): P2[] => {
  const h = w / 2;
  const k = (rise * 0.62) / (h * 0.38);
  const e = Math.min(eave, 1.2 / k);
  return [
    [h + e, -e * k],
    [h * 0.62, rise * 0.62],
    [0, rise],
    [-h * 0.62, rise * 0.62],
    [-h - e, -e * k],
  ];
};

/** A barn’s roof, white with black patches: whose barn it is can be seen from the hills. */
export const cowRoof = piece({
  id: 'work_cow_roof',
  name: 'Cowhide roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 9, 3, 24),
    d: size('Depth of the walls', 11, 3, 30),
    rise: size('Rise', 4, 1, 10),
    eave: size('Eaves', 0.4, 0, 1.5, 0.05),
    verge: size('Ends stand out', 0.4, 0, 1.5, 0.05),
    skin: pick('Hide', SKINS, 'trim'),
    patch: pick('Patches', SKINS, 'metal'),
    walls: pick('End walls', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const under = BARN(o.w, o.rise, o.eave);
    const over = offset(under, -0.25, false);
    const z = o.d / 2 + o.verge;
    drawn(
      m,
      'roof',
      o.skin,
      (t) => sheet(t, under, over, z),
      undefined,
      (t) => {
        for (let i = 0; i < 4; i++) {
          const [a, b] = [over[i]!, over[i + 1]!];
          quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
        }
      },
    );
    ends(m, o.walls, o.w, o.d, under);
    const long = over.slice(1).reduce((s, p, i) => s + hypot(p[0] - over[i]![0], p[1] - over[i]![1]), 0);
    // Where each patch lies, in shares of the way over the roof and along it, and its size in shares of the smaller.
    const s = Math.min(long / 2, o.d);
    m.part('hide_patch', o.patch, (t) => {
      for (const [u, v, a, b, turn] of [
        [0.17, -0.27, 0.2, 0.15, 0],
        [0.3, 0.2, 0.17, 0.2, 2],
        [0.52, -0.1, 0.18, 0.13, 4],
        [0.78, -0.3, 0.2, 0.14, 1],
        [0.86, 0.1, 0.15, 0.17, 3],
        [0.66, 0.31, 0.19, 0.12, 5],
        [0.06, 0.36, 0.13, 0.11, 6],
      ] as const)
        laidOn(
          t,
          over,
          blot(u * long, v * o.d, a * s, b * s, turn).map(([x, y]): P2 => [
            Math.min(long - 0.02, Math.max(0.02, x)),
            Math.min(z - 0.04, Math.max(-z + 0.04, y)),
          ]),
          0.04,
        );
    });
  },
  host(o) {
    const t: Tris = [];
    const [w, d] = [(o.w as number) / 2, (o.d as number) / 2];
    box(t, -w, w, -9, 0, -d, d);
    return t;
  },
});

/** The pads of a quilt in turn, so that no two alike touch. */
const QUILT: readonly Role[] = ['sign', 'awning', 'trim', 'accent', 'wall_alt'];

/** A patchwork quilt laid over the roof, each patch puffed up. */
export const quiltRoof = piece({
  id: 'work_quilt_roof',
  name: 'Patchwork quilt roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 11, 3, 24),
    d: size('Depth of the walls', 11, 3, 30),
    rise: size('Rise', 4, 1, 10),
    eave: size('Hangs over', 0.7, 0, 2, 0.05),
    across: count('Patches up each side', 3, 1, 6),
    along: count('Patches along', 5, 1, 10),
    hem: pick('Hem', SKINS, 'trim'),
    walls: pick('End walls', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const h = o.w / 2;
    const k = o.rise / h;
    const under: P2[] = [
      [h + o.eave, -o.eave * k],
      [0, o.rise],
      [-h - o.eave, -o.eave * k],
    ];
    const over = offset(under, -0.3, false);
    const z = o.d / 2 + 0.45;
    drawn(
      m,
      'roof',
      o.hem,
      (t) => sheet(t, under, over, z),
      undefined,
      (t) => {
        for (let i = 0; i < 2; i++) {
          const [a, b] = [over[i]!, over[i + 1]!];
          quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
        }
      },
    );
    ends(m, o.walls, o.w, o.d, under);
    const margin = 0.22;
    const step = (2 * (z - margin)) / o.along;
    /** The pads of one colour: a pyramid each, low as a cushion, or flat. */
    const pads = (colour: number, puff: number) => (t: Tris) => {
      for (const side of [0, 1])
        for (let i = 0; i < o.across; i++)
          for (let j = 0; j < o.along; j++) {
            if ((i * 2 + j + side * 3) % QUILT.length !== colour) continue;
            // From the eave (0) up to the ridge (1).
            const [a, b] = side ? [over[2]!, over[1]!] : [over[0]!, over[1]!];
            const l = hypot(b[0] - a[0], b[1] - a[1]);
            const n: P2 = side
              ? [(a[1] - b[1]) / l, (b[0] - a[0]) / l]
              : [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
            const at = (u: number, v: number, up: number): V3 => [
              a[0] + (b[0] - a[0]) * u + n[0] * up,
              a[1] + (b[1] - a[1]) * u + n[1] * up,
              v,
            ];
            const e = margin / l;
            const [u0, u1] = [e + ((1 - 2 * e) * i) / o.across, e + ((1 - 2 * e) * (i + 1)) / o.across];
            const [v0, v1] = [-z + margin + j * step, -z + margin + (j + 1) * step];
            const ring = [at(u0, v1, 0.03), at(u0, v0, 0.03), at(u1, v0, 0.03), at(u1, v1, 0.03)];
            if (side) ring.reverse();
            if (!puff) quad(t, ring[0]!, ring[1]!, ring[2]!, ring[3]!);
            else
              for (let q = 0; q < 4; q++)
                tri(t, ring[q]!, ring[(q + 1) % 4]!, at((u0 + u1) / 2, (v0 + v1) / 2, puff));
          }
    };
    QUILT.forEach((skin, c) => drawn(m, 'quilt_patch', skin, pads(c, 0.3), pads(c, 0), pads(c, 0)));
  },
  host(o) {
    const t: Tris = [];
    const [w, d] = [(o.w as number) / 2, (o.d as number) / 2];
    box(t, -w, w, -9, 0, -d, d);
    return t;
  },
});

/** A milk churn as tall as the barn. */
export const churn = piece({
  id: 'work_churn',
  name: 'Milk churn',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.5, 0.25, 4),
    h: size('Height', 5, 0.75, 14),
    skin: pick('Colour', SKINS, 'metal'),
    band: pick('Bands', SKINS, 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = r < 0.6 ? 6 : 10;
    const body = (n: number) => (t: Tris) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h * 0.62],
          [r * 0.56, h * 0.8],
          [0, h * 0.92],
        ],
        n,
      );
    drawn(m, 'churn', o.skin, body(n), undefined, body(6));
    nearer(m, 'churn_lid', o.band, (t) =>
      lathe(
        t,
        [
          [0, h * 0.85],
          [r * 0.74, h * 0.87],
          [r * 0.74, h * 0.94],
          [0, h],
        ],
        n,
      ),
    );
    nearer(m, 'churn_band', o.band, (t) =>
      lathe(
        t,
        [
          [r - 0.01, h * 0.24],
          [r * 1.06, h * 0.33],
          [r - 0.01, h * 0.42],
        ],
        n,
      ),
    );
    fine(m, o.skin, (t) => {
      for (const s of [-1, 1])
        box(t, s * r * 0.86 - r * 0.09, s * r * 0.86 + r * 0.09, h * 0.63, h * 0.82, -r * 0.2, r * 0.2);
    });
  },
});

/** A beast of the farm, looking at the road. */
export const beast = piece({
  id: 'work_beast',
  name: 'Farm animal',
  shelf: 'garden',
  sits: 'ground',
  params: {
    of: pick('Which', ['cow', 'sheep', 'hen'], 'cow'),
    s: size('Height', 1.5, 0.5, 6),
    skin: pick('Colour', SKINS, 'trim'),
    second: pick('Head and patches', SKINS, 'metal'),
  },
  build(o, m) {
    const s = o.s;
    const b = (t: Tris, x: number, y: V3, z: P2) =>
      box(t, (y[2] - x) * s, (y[2] + x) * s, y[0] * s, y[1] * s, z[0] * s, z[1] * s);
    const legs = (x: number, w: number, high: number, zs: readonly number[]) => (t: Tris) => {
      for (const e of [-1, 1])
        for (const z of zs)
          box(t, (e * x - w) * s, (e * x + w) * s, 0, high * s, (z - w) * s, (z + w) * s, ['y-', 'y+']);
    };
    if (o.of === 'cow') {
      drawn(
        m,
        'beast',
        o.skin,
        (t) => {
          b(t, 0.25, [0.36, 0.88, 0], [-0.5, 0.55]);
          legs(0.17, 0.075, 0.4, [-0.38, 0.43])(t);
          b(t, 0.15, [0.7, 1, 0], [-0.85, -0.48]);
        },
        undefined,
        (t) => b(t, 0.25, [0, 0.9, 0], [-0.7, 0.55]),
      );
      nearer(m, 'beast_patch', o.second, (t) => {
        b(t, 0.262, [0.55, 0.9, 0], [-0.18, 0.28]);
        b(t, 0.262, [0.4, 0.7, 0], [0.4, 0.562]);
        b(t, 0.162, [0.82, 1.012, 0], [-0.7, -0.47]);
      });
      fine(m, 'wood', (t) => {
        for (const e of [-1, 1]) b(t, 0.03, [0.98, 1.13, e * 0.13], [-0.62, -0.55]);
        b(t, 0.13, [0.68, 0.82, 0], [-0.9, -0.84]);
      });
    } else if (o.of === 'sheep') {
      drawn(
        m,
        'beast',
        o.skin,
        (t) => ball(t, [0, 0.62 * s, 0.06 * s], [0.36 * s, 0.34 * s, 0.5 * s], 7, 4),
        undefined,
        null,
      );
      nearer(m, 'beast_head', o.second, (t) => {
        b(t, 0.13, [0.55, 0.88, 0], [-0.68, -0.3]);
        legs(0.17, 0.05, 0.42, [-0.2, 0.32])(t);
      });
    } else {
      drawn(
        m,
        'beast',
        o.skin,
        (t) => {
          ball(t, [0, 0.46 * s, 0], [0.28 * s, 0.28 * s, 0.42 * s], 6, 3);
          prismX(
            t,
            [
              [0.18 * s, 0.55 * s],
              [0.5 * s, 0.95 * s],
              [0.62 * s, 0.86 * s],
              [0.4 * s, 0.42 * s],
            ],
            -0.07 * s,
            0.07 * s,
          );
          b(t, 0.12, [0.6, 0.98, 0], [-0.42, -0.18]);
        },
        undefined,
        null,
      );
      nearer(m, 'beast_comb', o.second, (t) => {
        b(t, 0.035, [0.96, 1.1, 0], [-0.42, -0.2]);
        legs(0.12, 0.03, 0.25, [0])(t);
      });
      fine(m, 'wood', (t) => b(t, 0.04, [0.74, 0.84, 0], [-0.56, -0.4]));
    }
  },
  host(o) {
    // The legs go up into the body.
    const t: Tris = [];
    const s = o.s as number;
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -0.26 * s, 0.26 * s, 0.24 * s, 0.6 * s, -0.5 * s, 0.55 * s);
    return t;
  },
});

/** A field's fence: two rails between posts. */
export const railFence = piece({
  id: 'work_rail_fence',
  name: 'Field fence',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 6, 1, 24),
    h: size('Height', 1.25, 0.75, 3),
    n: count('Posts', 4, 2, 12),
    skin: pick('Colour', ['trim', 'wood', 'accent', 'metal'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2 - 0.12;
    m.part('rail_fence', o.skin, (t) => {
      for (let k = 0; k < o.n; k++) {
        const c = -x + (2 * x * k) / (o.n - 1);
        box(t, c - 0.12, c + 0.12, 0, o.h, -0.12, 0.12, ['y-']);
      }
      for (const y of [0.4, 0.78]) box(t, -x, x, y * o.h - 0.09, y * o.h + 0.09, -0.06, 0.06);
    });
  },
});

/** Crops in rows that run back from the road: flowers in stripes, berries, hops on poles, pumpkins. */
export const crops = piece({
  id: 'work_crops',
  name: 'Rows of crops',
  shelf: 'garden',
  sits: 'ground',
  params: {
    of: pick('What', ['flowers', 'berries', 'hops', 'pumpkins'], 'flowers'),
    n: count('Rows', 5, 1, 12),
    l: size('Length', 8, 2, 24),
    apart: size('Apart', 1.5, 0.75, 4),
    h: size('Height', 0.75, 0.25, 5),
    a: pick('First colour', SKINS, 'sign'),
    b: pick('Second', SKINS, 'awning'),
    c: pick('Third', SKINS, 'accent'),
  },
  build(o, m) {
    const { l, h, apart } = o;
    const colours: Role[] = [o.a, o.b, o.c];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * apart;
      const skin = colours[i % 3]!;
      if (o.of === 'hops') {
        const k = Math.max(1, Math.round(l / 2));
        // Up poles, with a wire along their tops.
        fine(m, 'wood', (t) => {
          if (i && i < o.n - 1) return;
          box(t, x - 0.1, x + 0.1, 0, h * 1.15, -0.1, 0.1, ['y-']);
          if (!i && o.n > 1) box(t, x, -x, h * 1.04, h * 1.1, -0.05, 0.05);
        });
        m.part('hop_plant', 'hedge', (t) => {
          for (let j = 0; j < k; j++) {
            const z = ((j + 0.5) / k - 0.5) * l;
            lathe(
              t,
              [
                [apart * 0.14, 0],
                [apart * 0.26, h * 0.7],
                [0, h],
              ],
              5,
              x,
              z,
            );
          }
        });
        continue;
      }
      // The leaves: a low ridge, and what grows on it.
      const [w, y] = [apart * 0.36, h * (o.of === 'pumpkins' ? 0.3 : o.of === 'berries' ? 0.75 : 0.5)];
      m.part('crop_leaves', 'hedge', (t) =>
        prismZ(
          t,
          [
            [x + w, 0],
            [x + w * 0.9, y],
            [x - w * 0.9, y],
            [x - w, 0],
          ],
          -l / 2,
          l / 2,
          { skip: (a, b) => a[1] === 0 && b[1] === 0 },
        ),
      );
      if (o.of === 'flowers') {
        const k = Math.max(2, Math.round(l / (apart * 0.7)));
        const step = l / k;
        const tips = (t: Tris) => {
          for (let j = 0; j < k; j++) {
            const z = (j - (k - 1) / 2) * step;
            const [a, b] = [w * 0.88, step * 0.48];
            const ring: V3[] = [
              [x + a, y - 0.04, z + b],
              [x + a, y - 0.04, z - b],
              [x - a, y - 0.04, z - b],
              [x - a, y - 0.04, z + b],
            ];
            for (let q = 0; q < 4; q++) tri(t, ring[q]!, ring[(q + 1) % 4]!, [x, h, z]);
          }
        };
        const ridge = (t: Tris) => {
          const z = l / 2 - 0.05;
          quad(
            t,
            [x + w * 0.88, y - 0.04, z],
            [x + w * 0.88, y - 0.04, -z],
            [x, h * 0.9, -z],
            [x, h * 0.9, z],
          );
          quad(
            t,
            [x, h * 0.9, z],
            [x, h * 0.9, -z],
            [x - w * 0.88, y - 0.04, -z],
            [x - w * 0.88, y - 0.04, z],
          );
        };
        // From afar a row is a stripe; so it is on the skyline, where nobody counts the tulips.
        drawn(m, 'flowers', skin, tips, ridge, (t) =>
          quad(
            t,
            [x + w, h * 0.7, l / 2],
            [x + w, h * 0.7, -l / 2],
            [x - w, h * 0.7, -l / 2],
            [x - w, h * 0.7, l / 2],
          ),
        );
      } else if (o.of === 'berries') {
        const k = Math.max(2, Math.round(l / 1.1));
        fine(m, skin, (t) => {
          for (let j = 0; j < k; j++) {
            const z = ((j + 0.5) / k - 0.5) * l;
            const s = j % 2 ? 1 : -1;
            const r = Math.min(0.36, apart * 0.2);
            ball(t, [x + s * w * 0.72, y * 0.8, z], [r, r, r], 4, 2);
          }
        });
      } else {
        const k = Math.max(1, Math.round(l / (apart * 1.15)));
        for (let j = 0; j < k; j++) {
          const z = ((j + 0.5) / k - 0.5) * l;
          // Some have grown more than others.
          const r = apart * (0.3 + ((i * 5 + j * 3) % 4) * 0.035);
          drawn(
            m,
            'pumpkin',
            skin,
            (t) => ball(t, [x, r * 0.76, z], [r, r * 0.76, r], 7, 3),
            (t) => ball(t, [x, r * 0.76, z], [r, r * 0.76, r], 5, 2),
            null,
          );
          fine(m, 'wood', (t) => box(t, x - 0.07, x + 0.07, r * 1.35, r * 1.75, z - 0.07, z + 0.07, ['y-']));
        }
      }
    }
  },
});

/** Six eggs in an open box, its lid up behind them. */
export const eggBox = piece({
  id: 'work_egg_box',
  name: 'Giant box of eggs',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 8.5, 2, 24),
    h: size('Depth of the cups', 1.5, 0.5, 6),
    across: count('Eggs across', 3, 1, 6),
    deep: count('Eggs deep', 2, 1, 4),
    lid: yes('Lid', true),
    skin: pick('Card', SKINS, 'wall_alt'),
    egg: pick('Eggs', SKINS, 'trim'),
    second: pick('Every other one', SKINS, 'wood'),
    label: pick('Label', SKINS, 'sign'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    m.part('egg_tray', o.skin, (t) => {
      const ring = (by: number, y: number) => rect(w - by, d - by).map(([a, b]): V3 => [a, y, b]);
      loft(t, [ring(0.6, 0), ring(0, h), ring(0.5, h + 0.02), ring(0.7, h * 0.7)]);
      cap(t, ring(0.7, h * 0.7), [0, 1, 0]);
      cap(t, ring(0.6, 0), [0, -1, 0]);
    });
    const [sx, sz] = [(w - 0.7) / o.across, (d - 0.7) / o.deep];
    const r = Math.min(sx, sz) * 0.42;
    // The points of card between the eggs.
    if (o.across > 1 && o.deep > 1)
      fine(m, o.skin, (t) => {
        for (let i = 1; i < o.across; i++)
          for (let j = 1; j < o.deep; j++)
            lathe(
              t,
              [
                [r * 0.42, h * 0.7],
                [r * 0.16, h * 0.7 + r * 1.15],
                [0, h * 0.7 + r * 1.15],
              ],
              4,
              -x + 0.35 + i * sx,
              -z + 0.35 + j * sz,
            );
      });
    for (let i = 0; i < o.across; i++)
      for (let j = 0; j < o.deep; j++) {
        const [cx, cz] = [-x + 0.35 + (i + 0.5) * sx, -z + 0.35 + (j + 0.5) * sz];
        const y = h * 0.7;
        const line: P2[] = [
          [0, y + r * 0.1],
          [r * 0.98, y + r * 0.55],
          [r * 0.9, y + r * 1.15],
          [r * 0.64, y + r * 1.62],
          [r * 0.3, y + r * 1.9],
          [0, y + r * 1.98],
        ];
        const plain: P2[] = [
          [r, y],
          [r * 0.95, y + r * 0.9],
          [0, y + r * 1.9],
        ];
        const skin = (i + j) % 2 ? o.second : o.egg;
        drawn(
          m,
          'egg',
          skin,
          (t) => lathe(t, line, 9, cx, cz),
          undefined,
          (t) => lathe(t, plain, 5, cx, cz),
        );
      }
    if (!o.lid) return;
    // The lid leans back a little, as they do.
    const tall = d * 0.72;
    const deep = Math.min(1.5, d * 0.22);
    const lean = (t: Tris, from: Tris) => leant(t, from, 'x', 0.16, [0, h, z]);
    m.part('egg_lid', o.skin, (t) => {
      const one: Tris = [];
      box(one, -x, x, h, h + tall, z - 0.05, z + deep * 0.35);
      lean(t, one);
    });
    nearer(m, 'egg_lid_cup', o.skin, (t) => {
      const one: Tris = [];
      for (let i = 0; i < o.across; i++) {
        const cx = -x + 0.35 + (i + 0.5) * sx;
        const ring = (q: number, zz: number): V3[] => [
          [cx + sx * q, h + tall * 0.12, zz],
          [cx - sx * q, h + tall * 0.12, zz],
          [cx - sx * q, h + tall * 0.88, zz],
          [cx + sx * q, h + tall * 0.88, zz],
        ];
        const [low, high] = [ring(0.42, z + deep * 0.3), ring(0.28, z + deep)];
        loft(
          one,
          [low, high].map((r) => r.reverse()),
        );
        cap(one, high, [0, 0, 1]);
        cap(one, low, [0, 0, -1]);
      }
      lean(t, one);
    });
    nearer(m, 'egg_label', o.label, (t) => {
      const one: Tris = [];
      box(one, -x * 0.62, x * 0.62, h + tall * 0.34, h + tall * 0.8, z - 0.15, z);
      lean(t, one);
    });
  },
});

/** A pumpkin as big as a barn; it may have a face, lit from inside. */
export const giantPumpkin = piece({
  id: 'work_giant_pumpkin',
  name: 'Giant pumpkin',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 0.75, 10),
    h: size('Height', 7, 1, 16),
    ribs: count('Ribs', 9, 6, 12),
    face: yes('Face', true),
    skin: pick('Colour', SKINS, 'accent'),
    stalk: pick('Stalk', ['wood', 'hedge', 'accent'], 'hedge'),
  },
  build(o, m) {
    const { r, h } = o;
    const LINE: [q: number, y: number, dip: number][] = [
      [0.66, 0, 0.92],
      [0.93, 0.16, 0.85],
      [1, 0.42, 0.82],
      [0.92, 0.7, 0.82],
      [0.6, 0.93, 0.84],
      [0.2, 0.94, 1],
    ];
    // The crown of a rib to the front (the first corner is the one before it, in a dip).
    const ring = (n: number, q: number, y: number, dip: number): V3[] =>
      ngon(n * 2, 1, 0).map(([a, b], k) => {
        const l = hypot(a, b);
        const u = r * q * (k % 2 ? 1 : dip);
        return [(b / l) * u, y * h, (-a / l) * u];
      });
    const make = (n: number, line: typeof LINE) => (t: Tris) => {
      const rings = line.map(([q, y, dip]) => ring(n, q, y, dip));
      loft(t, rings);
      cap(t, rings[0]!, [0, -1, 0]);
      cap(t, rings[rings.length - 1]!, [0, 1, 0]);
    };
    drawn(
      m,
      'giant_pumpkin',
      o.skin,
      make(o.ribs, LINE),
      make(o.ribs, [LINE[0]!, LINE[2]!, LINE[3]!, LINE[5]!]),
      (t) =>
        lathe(
          t,
          [
            [r * 0.68, 0],
            [r * 0.95, h * 0.42],
            [r * 0.6, h * 0.92],
            [0, h * 0.9],
          ],
          7,
        ),
    );
    m.part('pumpkin_stalk', o.stalk, (t) =>
      pipe(
        t,
        [
          [0, h * 0.86],
          [-r * 0.02, h * 1.02],
          [-r * 0.2, h * 1.18],
        ],
        [r * 0.19, r * 0.1, r * 0.12],
        6,
      ),
    );
    if (!o.face) return;
    /** A place on its skin: how many half ribs from the front, how high, and a hand's breadth out. */
    const skin = (a: number, y: number): V3 => {
      const row = Math.max(
        1,
        LINE.findIndex(([, v]) => v >= y),
      );
      const [p, q] = [LINE[row - 1]!, LINE[row]!];
      const k = (y - p[1]) / (q[1] - p[1]);
      const [wide, dip] = [p[0] + (q[0] - p[0]) * k, p[2] + (q[2] - p[2]) * k];
      const at = (i: number): P2 => {
        const [c, e] = cosSin((i * 2) / o.ribs);
        const u = r * (wide * (i % 2 ? dip : 1) + 0.05);
        return [e * u, -c * u];
      };
      const from = Math.floor(a);
      const [b, c] = [at(from), at(from + 1)];
      return [b[0] + (c[0] - b[0]) * (a - from), y * h, b[1] + (c[1] - b[1]) * (a - from)];
    };
    // Named as a door is: the lamp inside it is lit most nights. Each eye folds into the dip between two ribs.
    nearer(m, 'pumpkin_door', 'shop_glass', (t) => {
      for (const e of [-1, 1]) {
        const [inner, mid, outer, top] = [
          skin(e * 0.3, 0.48),
          skin(e, 0.5),
          skin(e * 1.7, 0.48),
          skin(e, 0.7),
        ];
        const [left, right] = e > 0 ? [outer, inner] : [inner, outer];
        tri(t, left, mid, top);
        tri(t, mid, right, top);
      }
      // A grin with one tooth in it: strips [from, low, high, to, low, high], each inside one side of a rib.
      for (const [a, a0, a1, b, b0, b1] of [
        [-2, 0.42, 0.42, -1, 0.22, 0.36],
        [-1, 0.22, 0.36, -0.4, 0.19, 0.345],
        [-0.4, 0.19, 0.27, 0, 0.175, 0.265],
        [0, 0.175, 0.265, 0.2, 0.18, 0.268],
        [0.2, 0.18, 0.34, 1, 0.22, 0.36],
        [1, 0.22, 0.36, 2, 0.42, 0.42],
      ] as const) {
        // (Its left, seen from the road, is +x.)
        const [p, q, u, v] = [skin(b, b0), skin(a, a0), skin(a, a1), skin(b, b1)];
        if (a0 !== a1) tri(t, p, q, u);
        if (b0 !== b1) tri(t, p, u, v);
      }
    });
  },
  host(o) {
    // The face lies on the ribs.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, 0],
        [r * 1.1, 0],
        [r * 1.1, h * 0.8],
        [0, h * 0.8],
      ],
      16,
    );
    return t;
  },
});

/** A beehive of coiled straw, big enough to walk into. */
export const skep = piece({
  id: 'work_skep',
  name: 'Straw beehive',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 0.75, 9),
    h: size('Height', 8, 1, 16),
    coils: count('Coils', 7, 3, 10),
    skin: pick('Straw', SKINS, 'wood'),
    second: pick('Every other coil', SKINS, 'sign'),
  },
  build(o, m) {
    const { r, h } = o;
    /** The hive's own line: upright at the foot, round at the top. */
    const at = (k: number): number => {
      const u = Math.max(0, k * 1.08 - 0.2);
      return r * Math.sqrt(Math.max(0, 1 - (u / 0.98) * (u / 0.98)));
    };
    const step = h / o.coils;
    const fat = Math.min(0.3, step * 0.3);
    [o.skin, o.second].forEach((skin, odd) => {
      const coil = (n: number, round: boolean) => (t: Tris) => {
        for (let k = odd; k < o.coils; k += 2) {
          const [y0, y1] = [k * step, (k + 1) * step];
          const [a, b] = [at(k / o.coils), at((k + 1) / o.coils)];
          const last = k + 1 === o.coils;
          const line: P2[] = round
            ? [
                [a, y0],
                [(a + b) / 2 + fat, y0 + step * 0.45],
                [b, y1],
              ]
            : [
                [a, y0],
                [b, y1],
              ];
          if (last) line[line.length - 1] = [0, h];
          lathe(t, line, n);
        }
      };
      drawn(m, 'beehive', skin, coil(10, true), coil(10, false), coil(6, false));
    });
  },
});

/** A bee at rest, on a hive or on its way to one. */
export const bee = piece({
  id: 'work_bee',
  name: 'Giant bee',
  shelf: 'industry',
  sits: 'top',
  params: {
    l: size('Length', 3, 0.5, 9),
    skin: pick('Colour', SKINS, 'sign'),
    stripe: pick('Stripes', SKINS, 'metal'),
    wing: pick('Wings', SKINS, 'trim'),
  },
  build(o, m) {
    const l = o.l;
    const r = l * 0.24;
    const at: V3 = [0, r * 0.97, 0];
    const LINE: P2[] = [
      [0, -0.5],
      [0.56, -0.4],
      [0.62, -0.27],
      [0.9, -0.16],
      [1, 0],
      [0.9, 0.18],
      [0.6, 0.34],
      [0, 0.52],
    ];
    const strip = (from: number, to: number) => (t: Tris) =>
      spun(
        t,
        'z',
        // Closed at each end, so that every stripe is whole. Laid along z, what was up points away from the road.
        [
          [0, LINE[from]![1] * l],
          ...LINE.slice(from, to + 1).map(([q, z]): P2 => [q * r, z * l]),
          [0, LINE[to]![1] * l],
        ],
        8,
        at,
      );
    nearer(m, 'bee_head', o.stripe, strip(0, 2));
    nearer(m, 'bee', o.skin, strip(2, 3));
    nearer(m, 'bee_stripe', o.stripe, strip(3, 4));
    // On the skyline a bee is a yellow thing with wings.
    drawn(m, 'bee', o.skin, strip(4, 5), undefined, (t) => ball(t, at, [r, r, l * 0.5], 5, 3));
    nearer(m, 'bee_stripe', o.stripe, strip(5, 6));
    nearer(m, 'bee', o.skin, strip(6, 7));
    m.part('bee_wing', o.wing, (t) => {
      for (const s of [-1, 1]) {
        const line: P2[] = [
          [s * l * 0.04, -l * 0.12],
          [s * l * 0.3, -l * 0.2],
          [s * l * 0.52, -l * 0.02],
          [s * l * 0.46, l * 0.18],
          [s * l * 0.2, l * 0.16],
        ];
        slab(
          t,
          line,
          ([x]) => at[1] + r * 0.8 + Math.abs(x) * 0.42,
          ([x]) => at[1] + r * 0.8 + Math.abs(x) * 0.42 + l * 0.035,
        );
      }
    });
    fine(m, o.wing, (t) => {
      for (const s of [-1, 1])
        ball(t, [s * r * 0.38, at[1] + r * 0.16, -l * 0.42], [r * 0.2, r * 0.26, r * 0.16], 5, 2);
    });
    fine(m, o.stripe, (t) => {
      for (const s of [-1, 1])
        rod(
          t,
          [s * r * 0.25, at[1] + r * 0.4, -l * 0.42],
          [s * r * 0.6, at[1] + r * 1.15, -l * 0.6],
          l * 0.018,
        );
    });
  },
});

/** Little wooden hives in a row, each painted its own colour so that the bees know their door. */
export const hives = piece({
  id: 'work_hives',
  name: 'Row of beehives',
  shelf: 'garden',
  sits: 'ground',
  params: {
    n: count('Hives', 4, 1, 12),
    apart: size('Apart', 1.75, 0.75, 6),
    s: size('Size', 1, 0.5, 4),
    a: pick('First colour', SKINS, 'sign'),
    b: pick('Second', SKINS, 'awning'),
    c: pick('Third', SKINS, 'wall'),
  },
  build(o, m) {
    const s = o.s;
    const skins: Role[] = [o.a, o.b, o.c];
    for (let k = 0; k < o.n; k++) {
      const x = (k - (o.n - 1) / 2) * o.apart;
      m.part('hive', skins[k % 3]!, (t) =>
        box(t, x - 0.42 * s, x + 0.42 * s, 0.15 * s, 1.05 * s, -0.42 * s, 0.42 * s),
      );
      m.part('hive_lid', 'trim', (t) =>
        loft(
          t,
          [
            [0, 1.03],
            [0.5, 1.03],
            [0.5, 1.15],
            [0, 1.32],
          ].map(([q, y]): V3[] =>
            q ? rect(2 * q * s, 2 * q * s).map(([a, b]) => [a + x, y! * s, b]) : [[x, y! * s, 0]],
          ),
        ),
      );
      fine(m, 'wood', (t) => {
        box(t, x - 0.34 * s, x + 0.34 * s, 0, 0.16 * s, -0.34 * s, 0.34 * s, ['y-', 'y+']);
        box(t, x - 0.24 * s, x + 0.24 * s, 0.26 * s, 0.34 * s, -0.56 * s, -0.4 * s, ['z+']);
      });
    }
  },
});

/** A strawberry big enough to keep shop in. */
export const giantStrawberry = piece({
  id: 'work_giant_strawberry',
  name: 'Giant strawberry',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 3, 0.5, 7),
    h: size('Height', 6, 1, 14),
    skin: pick('Colour', SKINS, 'accent'),
    seed: pick('Seeds', SKINS, 'sign'),
  },
  build(o, m) {
    const { r, h } = o;
    const LINE: P2[] = [
      [0.58, 0],
      [0.82, 0.2],
      [1, 0.52],
      [0.94, 0.76],
      [0.62, 0.94],
      [0, 0.98],
    ];
    const n = 10;
    const line = LINE.map(([q, y]): P2 => [q * r, y * h]);
    drawn(
      m,
      'strawberry',
      o.skin,
      (t) => drum(t, line, n),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [0.6 * r, 0],
            [r, h * 0.55],
            [r * 0.7, h * 0.9],
            [0, h],
          ],
          7,
        ),
    );
    // A seed in the middle of every other flat, row by row.
    fine(m, o.seed, (t) => {
      for (let j = 0; j < 4; j++)
        for (let k = j % 2; k < n; k += 2) {
          const [a, b] = [line[j]!, line[j + 1]!];
          const [q, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const l = hypot(b[0] - a[0], b[1] - a[1]);
          const s = Math.min(r * 0.085, h * 0.03);
          // Out from the flat, and up it.
          const [no, ny] = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
          const [c, e] = cosSin(((k + 1) * 4) / n);
          const p = (side: number, up: number): V3 => {
            const out = q + ((b[0] - a[0]) / l) * up * s + no * 0.05;
            return [
              c * out - e * side * s,
              y + ((b[1] - a[1]) / l) * up * s + ny * 0.05,
              e * out + c * side * s,
            ];
          };
          tri(t, p(0, -1.5), p(-0.75, 1), p(0.75, 1));
        }
    });
    m.part('strawberry_leaf', 'hedge', (t) => {
      const k = 7;
      for (let i = 0; i < k; i++) {
        const dir = (a: number, q: number, y: number): V3 => {
          const [c, s] = cosSin(((i + a) * 4) / k);
          return [c * q, y, s * q];
        };
        const [a, b] = [dir(-0.5, r * 0.34, h * 1.02), dir(0.5, r * 0.34, h * 1.02)];
        const tip = dir(0, r * 1.18, h * 0.8);
        const [c, e] = [dir(-0.34, r * 0.82, h * 0.97), dir(0.34, r * 0.82, h * 0.97)];
        const top: V3 = [0, h * 1.05, 0];
        // Both faces: a leaf stands clear of the fruit at its tip.
        for (const [p, q, s] of [
          [top, b, a],
          [a, b, e],
          [a, e, c],
          [c, e, tip],
        ] as [V3, V3, V3][]) {
          tri(t, p, q, s);
          tri(t, [p[0], p[1] - 0.1, p[2]], [s[0], s[1] - 0.1, s[2]], [q[0], q[1] - 0.1, q[2]]);
        }
        const edge = [a, c, tip, e, b];
        for (let j = 0; j + 1 < edge.length; j++) {
          const [p, q] = [edge[j]!, edge[j + 1]!];
          quad(t, [p[0], p[1] - 0.1, p[2]], p, q, [q[0], q[1] - 0.1, q[2]]);
        }
      }
    });
    m.part('strawberry_stalk', 'hedge', (t) =>
      pipe(
        t,
        [
          [0, h * 1.0],
          [-r * 0.06, h * 1.12],
          [-r * 0.22, h * 1.22],
        ],
        [r * 0.09, r * 0.07, r * 0.08],
        5,
      ),
    );
  },
});

// ---------------------------------------------------------------- workshops

/** A water wheel against a wall at its back, a trough pouring on to it. It turns with its face to the road. */
export const waterWheel = piece({
  id: 'work_water_wheel',
  name: 'Water wheel',
  shelf: 'industry',
  sits: 'wall',
  params: {
    r: size('Radius', 3.5, 1, 8),
    wide: size('Width', 1.5, 0.5, 4),
    paddles: count('Paddles', 10, 6, 16),
    trough: yes('Trough', true),
    skin: pick('Colour', SKINS, 'wood'),
    rim: pick('Rims', SKINS, 'trim'),
  },
  build(o, m) {
    const { r, wide } = o;
    const y = r * 1.05;
    const n = o.paddles;
    const [z0, z1] = [-wide - 0.35, -0.35];
    for (const [a, b] of [
      [z0, z0 + 0.16],
      [z1 - 0.16, z1],
    ] as const)
      drawn(
        m,
        'wheel_rim',
        o.rim,
        (t) => hoop(t, [0, y], r * 0.96, r * 0.78, a, b, n),
        undefined,
        a === z0
          ? (t) => hoop(t, [0, y], r, r * 0.72, a, b, 8, true)
          : (t) => box(t, -0.2, 0.2, y - 0.2, y + 0.2, a, b),
      );
    m.part('wheel_paddle', o.skin, (t) => {
      for (let k = 0; k < n; k++) {
        const [c, s] = cosSin((k * 4) / n);
        const at = (q: number, side: number): P2 => [c * q - s * side, y + s * q + c * side];
        prismZ(
          t,
          [at(r * 0.7, -0.07), at(r * 1.04, -0.07), at(r * 1.04, 0.07), at(r * 0.7, 0.07)],
          z0 + 0.1,
          z1 - 0.1,
        );
      }
    });
    m.part('wheel_spoke', o.skin, (t) => {
      for (const k of [0, 1, 2]) {
        const [c, s] = cosSin((k * 2) / 3 + 0.2);
        const [a, w] = [r * 0.86, r * 0.045];
        prismZ(
          t,
          [
            [c * a - s * w, y + s * a + c * w],
            [-c * a - s * w, y - s * a + c * w],
            [-c * a + s * w, y - s * a - c * w],
            [c * a + s * w, y + s * a - c * w],
          ],
          z0 + 0.02,
          z0 + 0.14,
        );
      }
    });
    m.part('wheel_axle', o.rim, (t) =>
      spun(
        t,
        'z',
        [
          [0, z0 - 0.3],
          [r * 0.13, z0 - 0.3],
          [r * 0.13, 0],
          [0, 0],
        ],
        6,
        [0, y, 0],
      ),
    );
    if (!o.trough) return;
    // Water comes along a trough from the left, and falls over the wheel's near side.
    const [top, w] = [y + r * 1.12, wide * 0.42];
    const mid = (z0 + z1) / 2;
    m.part('mill_trough', o.skin, (t) => {
      box(t, r * 0.25, r * 1.5, top, top + 0.16, mid - w, mid + w);
      for (const s of [-1, 1])
        box(
          t,
          r * 0.25,
          r * 1.5,
          top + 0.16,
          top + 0.55,
          mid + s * w - (s > 0 ? 0.14 : 0),
          mid + s * w + (s > 0 ? 0 : 0.14),
          ['y-'],
        );
      box(t, r * 1.3, r * 1.42, 0, top, mid - w, mid - w + 0.2, ['y-', 'y+']);
    });
    m.part('mill_race', 'water', (t) => {
      box(t, r * 0.2, r * 1.5, top + 0.16, top + 0.4, mid - w + 0.14, mid + w - 0.14, ['y-']);
      prismZ(
        t,
        [
          [r * 0.2, top + 0.4],
          [r * 0.2, top + 0.1],
          [-r * 0.12, top - r * 0.05],
          [-r * 0.2, top + 0.02],
          [0, top + 0.34],
        ],
        mid - w + 0.14,
        mid + w - 0.14,
      );
    });
  },
  host: wallAndGround,
});

/** A bicycle for a giant, side on to the road. */
export const bicycle = piece({
  id: 'work_bicycle',
  name: 'Giant bicycle',
  shelf: 'industry',
  sits: 'top',
  params: {
    l: size('Length', 8, 2, 20),
    skin: pick('Frame', SKINS, 'awning'),
    tyre: pick('Tyres', SKINS, 'metal'),
    seat: pick('Saddle and grips', SKINS, 'accent'),
    rim: pick('Spokes', SKINS, 'trim'),
  },
  build(o, m) {
    const l = o.l;
    const r = l * 0.205;
    // Its front wheel to the right, seen from the road (−x).
    const [front, back]: [P2, P2] = [
      [-l * 0.295, r],
      [l * 0.295, r],
    ];
    const w = l * 0.016;
    for (const c of [front, back]) {
      drawn(
        m,
        'cycle_tyre',
        o.tyre,
        (t) => hoop(t, c, r, r * 0.84, -l * 0.024, l * 0.024, 12),
        (t) => hoop(t, c, r, r * 0.82, -l * 0.024, l * 0.024, 10),
        (t) => hoop(t, c, r, r * 0.76, -l * 0.01, l * 0.01, 6, true),
      );
      m.stay(() =>
        m.part('cycle_spoke', o.rim, (t) => {
          for (const k of [0.33, 1, 1.67]) {
            const [a, b] = cosSin(k);
            const [q, h] = [r * 0.85, l * 0.006];
            prismZ(
              t,
              [
                [c[0] + a * q - b * h, c[1] + b * q + a * h],
                [c[0] - a * q - b * h, c[1] - b * q + a * h],
                [c[0] - a * q + b * h, c[1] - b * q - a * h],
                [c[0] + a * q + b * h, c[1] + b * q - a * h],
              ],
              -l * 0.006,
              l * 0.006,
            );
          }
        }),
      );
    }
    const at = (x: number, y: number, z = 0): V3 => [x * l, y * l, z * l];
    const [crank, seat, head, fork] = [at(0.05, 0.19), at(0.115, 0.46), at(-0.2, 0.46), at(-0.225, 0.4)];
    const bars: Make = (t) => {
      rod(t, crank, seat, w);
      rod(t, at(0.1, 0.42), head, w);
      rod(t, crank, fork, w * 1.15);
      rod(t, crank, [back[0], back[1], 0], w * 0.8);
      rod(t, at(0.1, 0.42), [back[0], back[1], 0], w * 0.8);
      rod(t, at(-0.185, 0.51), [front[0], front[1], 0], w * 1.1);
    };
    // (The frame is what makes two wheels a bicycle, so the skyline has its three main bars.)
    m.stay(() =>
      drawn(m, 'cycle_frame', o.skin, bars, undefined, (t) => {
        rod(t, crank, seat, w * 1.2);
        rod(t, at(0.1, 0.42), head, w * 1.2);
        rod(t, crank, fork, w * 1.3);
        rod(t, at(-0.185, 0.51), [front[0], front[1], 0], w * 1.2);
      }),
    );
    m.part('cycle_saddle', o.seat, (t) =>
      slab(
        t,
        [
          [0.02 * l, -0.012 * l],
          [0.02 * l, 0.012 * l],
          [0.17 * l, 0.045 * l],
          [0.17 * l, -0.045 * l],
        ],
        () => 0.455 * l,
        () => 0.485 * l,
      ),
    );
    m.part('cycle_bar', o.seat, (t) => {
      const y = 0.52 * l;
      box(t, -0.2 * l, -0.17 * l, y - 0.015 * l, y + 0.015 * l, -0.11 * l, 0.11 * l);
      for (const s of [-1, 1])
        box(
          t,
          -0.17 * l,
          -0.1 * l,
          y - 0.015 * l,
          y + 0.015 * l,
          s * 0.11 * l - (s > 0 ? 0.03 * l : 0),
          s * 0.11 * l + (s > 0 ? 0 : 0.03 * l),
          ['x-'],
        );
    });
    fine(m, o.rim, (t) => {
      spun(
        t,
        'z',
        [
          [0, -0.02 * l],
          [0.045 * l, -0.02 * l],
          [0.045 * l, 0.02 * l],
          [0, 0.02 * l],
        ],
        8,
        crank,
      );
      box(t, 0.02 * l, 0.08 * l, 0.115 * l, 0.13 * l, -0.05 * l, -0.02 * l);
    });
  },
});

/** Half of a guitar's outline: how wide at each share of its body's length, from the bottom up. */
const GUITAR: readonly P2[] = [
  [0.21, 0],
  [0.41, 0.055],
  [0.5, 0.17],
  [0.5, 0.33],
  [0.41, 0.47],
  [0.34, 0.57],
  [0.355, 0.68],
  [0.4, 0.78],
  [0.38, 0.9],
  [0.24, 1],
];

/** A guitar to work in, lying on its back: its body toward the road, its neck behind. */
export const guitar = piece({
  id: 'work_guitar',
  name: 'Giant guitar',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 12, 3, 24),
    l: size('Length', 22, 6, 32),
    h: size('Height', 4.5, 0.5, 12),
    skin: pick('Sides', SKINS, 'wall'),
    top: pick('Top', SKINS, 'wood'),
    edge: pick('Edge', SKINS, 'trim'),
    neck: pick('Neck', SKINS, 'accent'),
    rose: pick('Rose', SKINS, 'awning'),
  },
  build(o, m) {
    const { w, l, h } = o;
    const long = Math.min(l * 0.66, w * 1.35);
    const foot = -l / 2;
    const half = (list: readonly P2[]) =>
      mirrored(list.map(([x, k]): P2 => [x * w, foot + k * long]).reverse());
    const line = half(GUITAR);
    const plain = half([GUITAR[0]!, GUITAR[2]!, GUITAR[3]!, GUITAR[5]!, GUITAR[7]!, GUITAR[9]!]);
    drawn(
      m,
      'wall',
      o.skin,
      (t) => prismY(t, line, 0, h, { open: 'both' }),
      undefined,
      (t) => prismY(t, plain, 0, h, { open: 'both' }),
    );
    const deck = (p: P2[]) => (t: Tris) =>
      cap(
        t,
        plan(p).map(([x, z]): V3 => [x, h, z]),
        [0, 1, 0],
      );
    drawn(m, 'soundboard', o.top, deck(line), undefined, deck(plain));
    fine(m, o.edge, (t) =>
      sweep(
        t,
        line,
        [
          [0.12, h - 0.35],
          [0.12, h + 0.12],
          [-0.3, h + 0.12],
          [-0.3, h - 0.02],
          [0, h - 0.35],
        ],
        { ring: true },
      ),
    );
    // The hole is a round roof light, a painted rose about it.
    const hole = foot + long * 0.66;
    const r = Math.min(w * 0.125, long * 0.12);
    m.part('rose', o.rose, (t) =>
      lathe(
        t,
        [
          [r * 1.5, h - 0.02],
          [r * 1.5, h + 0.14],
          [r, h + 0.24],
          [r, h - 0.02],
        ],
        10,
        0,
        hole,
      ),
    );
    m.part('soundhole', 'glass', (t) =>
      cap(
        t,
        ngon(10, r).map(([x, z]): V3 => [x, h + 0.1, z + hole]),
        [0, 1, 0],
      ),
    );
    const saddle = foot + long * 0.25;
    m.part('bridge', o.neck, (t) =>
      box(t, -w * 0.2, w * 0.2, h - 0.02, h + 0.45, saddle - w * 0.03, saddle + w * 0.03),
    );
    // The neck, a long low shed, and the head with its pegs.
    const [nw, n0, n1] = [w * 0.085, foot + long * 0.83, l / 2 - l * 0.135];
    m.part('neck', o.neck, (t) => box(t, -nw, nw, 0, h + 0.3, n0, n1, ['y-']));
    m.part('headstock', o.top, (t) =>
      prismY(
        t,
        [
          [nw, n1 - 0.02],
          [nw * 1.75, n1 + (l / 2 - n1) * 0.25],
          [nw * 1.55, l / 2],
          [-nw * 1.55, l / 2],
          [-nw * 1.75, n1 + (l / 2 - n1) * 0.25],
          [-nw, n1 - 0.02],
        ],
        0,
        h + 0.3,
      ),
    );
    fine(m, o.edge, (t) => {
      for (let k = 1; k < 7; k++) {
        const z = n0 + ((n1 - n0) * k) / 7;
        box(t, -nw, nw, h + 0.3, h + 0.36, z - 0.07, z + 0.07, ['y-']);
      }
      for (const s of [-1, 1])
        for (const k of [0.32, 0.58, 0.84]) {
          const z = n1 + (l / 2 - n1) * k;
          box(
            t,
            Math.min(s * nw * 1.5, s * nw * 2.3),
            Math.max(s * nw * 1.5, s * nw * 2.3),
            h - 0.1,
            h + 0.25,
            z - 0.18,
            z + 0.18,
          );
        }
    });
    m.stay(() =>
      m.part('string', 'metal', (t) => {
        const q = Math.max(0.04, w * 0.004);
        for (const k of [-0.75, -0.25, 0.25, 0.75])
          box(t, k * nw * 0.9 - q, k * nw * 0.9 + q, h + 0.42, h + 0.48, saddle, n1 + 0.4);
      }),
    );
  },
});

/** A pair of spectacles worn by a building: two great round windows, and arms back along its sides. */
export const spectacles = piece({
  id: 'work_spectacles',
  name: 'Giant spectacles',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width of the wall', 13, 5, 24),
    r: size('Radius of a lens', 2.5, 0.75, 6),
    arm: size('Length of the arms', 8, 1, 20),
    out: size('Stand out', 0.6, 0.25, 1.5, 0.05),
    skin: pick('Frame', SKINS, 'awning'),
    lens: pick('Lenses', ['shop_glass', 'glass'], 'shop_glass'),
  },
  build(o, m) {
    const { w, out } = o;
    const r = Math.min(o.r, w * 0.23);
    const [fat, y] = [r * 0.2, r * 1.2];
    const x = Math.min(w * 0.5 - r - fat, r * 1.55 + fat);
    for (const s of [-1, 1]) {
      drawn(
        m,
        'spectacle_frame',
        o.skin,
        (t) => hoop(t, [s * x, y], r + fat, r, -out, 0, 14),
        undefined,
        (t) => hoop(t, [s * x, y], r + fat, r * 0.95, -out, 0, 8, true),
      );
      const face = (n: number) => (t: Tris) =>
        cap(
          t,
          Array.from({ length: n }, (_, k): V3 => {
            const [c, e] = cosSin(((k + 0.5) * 4) / n);
            return [s * x + c * r, y + e * r, -0.12];
          }),
          [0, 0, -1],
        );
      // Named as a shop's is: the lenses glow most nights.
      m.part('shop_lens', o.lens, face(14));
      // A glint across each.
      fine(m, 'trim', (t) => {
        const q = r * 0.09;
        prismZ(
          t,
          [
            [s * x + r * 0.62, y + r * 0.2],
            [s * x + r * 0.2, y + r * 0.62],
            [s * x + r * 0.2 - q, y + r * 0.62 - q],
            [s * x + r * 0.62 - q, y + r * 0.2 - q],
          ],
          -0.17,
          -0.1,
        );
      });
      // The hinge, and the arm back along the side with its hook behind the ear.
      const e = w / 2;
      m.part('spectacle_arm', o.skin, (t) => {
        const [a, b] = [y + r * 0.42, y + r * 0.42 + fat * 1.6];
        box(t, Math.min(s * (x + r), s * (e + 0.4)), Math.max(s * (x + r), s * (e + 0.4)), a, b, -out, -0.02);
        const one: Tris = [];
        prismX(
          one,
          [
            [-0.04, a],
            [-0.04, b],
            [o.arm * 0.82, b],
            [o.arm, b - r * 0.8],
            [o.arm - fat, b - r * 0.95],
            [o.arm * 0.78, a],
          ],
          Math.min(s * (e + 0.02), s * (e + 0.4)),
          Math.max(s * (e + 0.02), s * (e + 0.4)),
        );
        t.push(...one);
      });
    }
    m.part('spectacle_bridge', o.skin, (t) => {
      const b = x - r - fat * 0.4;
      const [y0, y1] = [y + r * 0.12, y + r * 0.42];
      prismZ(
        t,
        [
          [b, y0 - fat * 0.7],
          [b, y0 + fat * 0.7],
          [0, y1 + fat * 0.7],
          [-b, y0 + fat * 0.7],
          [-b, y0 - fat * 0.7],
          [0, y1 - fat * 0.7],
        ],
        -out,
        -0.02,
      );
    });
  },
});

/** A microscope as tall as a house, side on to the road. */
export const microscope = piece({
  id: 'work_microscope',
  name: 'Giant microscope',
  shelf: 'industry',
  sits: 'top',
  params: {
    s: size('Height', 9, 2, 20),
    skin: pick('Colour', SKINS, 'trim'),
    second: pick('Tube and knobs', SKINS, 'metal'),
    band: pick('Bands', SKINS, 'awning'),
  },
  build(o, m) {
    const s = o.s;
    m.part('microscope_foot', o.skin, (t) =>
      slab(
        t,
        [
          [-0.26, -0.2],
          [0.16, -0.2],
          [0.3, -0.1],
          [0.3, 0.1],
          [0.16, 0.2],
          [-0.26, 0.2],
        ].map(([x, z]): P2 => [x! * s, z! * s]),
        () => 0,
        ([x]) => (x < 0 ? 0.075 : 0.1) * s,
      ),
    );
    // The limb: up from the back of the foot, over, and forward to the tube.
    const limb: P2[] = [
      [0.27, 0.06],
      [0.33, 0.3],
      [0.31, 0.52],
      [0.22, 0.7],
      [0.09, 0.76],
      [0.03, 0.64],
      [0.13, 0.58],
      [0.19, 0.46],
      [0.18, 0.3],
      [0.11, 0.06],
    ];
    m.part('microscope_limb', o.skin, (t) =>
      prismZ(
        t,
        limb.map(([x, y]): P2 => [x * s, y * s]),
        -0.055 * s,
        0.055 * s,
      ),
    );
    m.part('microscope_stage', o.second, (t) =>
      box(t, -0.24 * s, 0.2 * s, 0.27 * s, 0.31 * s, -0.17 * s, 0.17 * s),
    );
    // Something to look at.
    m.part('microscope_slide', 'shop_glass', (t) =>
      box(t, -0.17 * s, 0.05 * s, 0.31 * s, 0.33 * s, -0.06 * s, 0.06 * s, ['y-']),
    );
    const tube = (line: readonly P2[], n: number) => (t: Tris) => {
      const one: Tris = [];
      drum(
        one,
        line.map(([r, y]): P2 => [r * s, y * s]),
        n,
        -0.06 * s,
      );
      t.push(...one);
    };
    drawn(
      m,
      'microscope_tube',
      o.skin,
      tube(
        [
          [0.075, 0.55],
          [0.075, 0.9],
        ],
        10,
      ),
      undefined,
      tube(
        [
          [0.075, 0.4],
          [0.075, 1],
        ],
        5,
      ),
    );
    m.part(
      'microscope_nose',
      o.second,
      tube(
        [
          [0.022, 0.39],
          [0.04, 0.45],
          [0.055, 0.47],
          [0.055, 0.56],
        ],
        8,
      ),
    );
    m.part(
      'microscope_eye',
      o.second,
      tube(
        [
          [0.055, 0.89],
          [0.055, 0.96],
          [0.085, 0.975],
          [0.085, 1],
        ],
        10,
      ),
    );
    m.part(
      'microscope_band',
      o.band,
      tube(
        [
          [0.083, 0.63],
          [0.083, 0.7],
        ],
        10,
      ),
    );
    for (const [y, r] of [
      [0.42, 0.065],
      [0.25, 0.045],
    ] as const)
      m.part('microscope_knob', o.band, (t) =>
        spun(
          t,
          'z',
          [
            [0, -0.11 * s],
            [r * s, -0.11 * s],
            [r * s, 0.11 * s],
            [0, 0.11 * s],
          ],
          8,
          [0.255 * s, y * s, 0],
        ),
      );
  },
});

/** A game controller lying on a building, tipped toward the road as if in somebody's hands. */
export const gamepad = piece({
  id: 'work_gamepad',
  name: 'Giant game controller',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 15, 4, 28),
    d: size('Depth', 10, 3, 20),
    h: size('Thickness', 1.5, 0.5, 4),
    tilt: size('Tipped up', 2.25, 0, 8),
    skin: pick('Colour', SKINS, 'trim'),
    dark: pick('Sticks and cross', SKINS, 'metal'),
    a: pick('First button', SKINS, 'awning'),
    b: pick('Second button', SKINS, 'sign'),
    c: pick('Third button', SKINS, 'accent'),
    e: pick('Fourth button', [...SKINS, 'hedge'], 'hedge'),
  },
  build(o, m) {
    const { w, d, h } = o;
    // Down the left side from the back to the grip and round to the middle of the front.
    const HALF: P2[] = [
      [0.16, 0.42],
      [0.3, 0.5],
      [0.42, 0.42],
      [0.485, 0.12],
      [0.5, -0.3],
      [0.44, -0.5],
      [0.35, -0.44],
      [0.26, -0.13],
      [0.12, -0.08],
    ];
    const line = mirrored(HALF.map(([x, z]): P2 => [x * w, z * d]));
    const lift = ([, z]: P2) => (z / d + 0.5) * o.tilt;
    const at = (x: number, z: number, up: number): V3 => [x * w, lift([0, z * d]) + h + up, z * d];
    const lip = Math.min(h * 0.4, w * 0.03);
    drawn(
      m,
      'gamepad',
      o.skin,
      (t) => {
        const p = plan(line);
        const ring = (by: number, y: (q: P2) => number) => offset(p, by).map((q): V3 => [q[0], y(q), q[1]]);
        const rings = [
          ring(-lip, lift),
          ring(0, (q) => lift(q) + lip),
          ring(0, (q) => lift(q) + h - lip),
          ring(-lip, (q) => lift(q) + h),
        ];
        loft(t, rings);
        cap(t, rings[0]!, [0, -1, 0]);
        cap(t, rings[3]!, [0, 1, 0]);
      },
      undefined,
      (t) =>
        slab(
          t,
          mirrored(HALF.filter((_, k) => k !== 0 && k !== 2 && k !== 7).map(([x, z]): P2 => [x * w, z * d])),
          lift,
          (q) => lift(q) + h,
        ),
    );
    // What it leans on, if the roof under it is flat.
    if (o.tilt)
      m.part('gamepad_stand', o.dark, (t) =>
        slab(
          t,
          [
            [-w * 0.3, -d * 0.05],
            [w * 0.3, -d * 0.05],
            [w * 0.3, d * 0.36],
            [-w * 0.3, d * 0.36],
          ],
          () => 0,
          (q) => lift(q) + h * 0.3,
        ),
      );
    const puck = (t: Tris, x: number, z: number, r: number, up: number, n: number) => {
      const y = at(x, z, 0)[1];
      drum(
        t,
        [
          [r, y - 0.25],
          [r, y + up * 0.7],
          [r * 0.8, y + up],
        ],
        n,
        x * w,
        z * d,
      );
    };
    // The cross on the left thumb's side (+x), four buttons on the right.
    m.stay(() =>
      m.part('pad_cross', o.dark, (t) => {
        const [x, z, a, b] = [0.31, 0.2, 0.026, 0.085];
        const cross: P2[] = [
          [a, b],
          [a, a * 1.4],
          [b * 0.75, a * 1.4],
          [b * 0.75, -a * 1.4],
          [a, -a * 1.4],
          [a, -b],
        ];
        slab(
          t,
          [...cross, ...cross.map(([p, q]): P2 => [-p, -q])].map(([p, q]): P2 => [
            (x + p) * w,
            z * d + q * w,
          ]),
          (q) => lift(q) + h - 0.2,
          (q) => lift(q) + h + 0.35,
        );
      }),
    );
    const q = w * 0.058;
    (
      [
        [o.a, 0, 1],
        [o.b, 1, 0],
        [o.c, 0, -1],
        [o.e, -1, 0],
      ] as [Role, number, number][]
    ).forEach(([skin, x, z]) =>
      m.stay(() =>
        m.part('pad_button', skin, (t) => puck(t, -0.31 + (x * q) / w, 0.2 + (z * q) / d, w * 0.034, 0.4, 8)),
      ),
    );
    for (const s of [-1, 1])
      m.part('pad_stick', o.dark, (t) => {
        puck(t, s * 0.14, 0.01, w * 0.055, 0.12, 8);
        puck(t, s * 0.14, 0.01, w * 0.036, 0.75, 8);
      });
    fine(m, o.dark, (t) => {
      for (const s of [-1, 1]) {
        const [a, b] = [at(s * 0.045 - 0.018, 0.27, -0.1), at(s * 0.045 + 0.018, 0.31, 0.12)];
        box(t, a[0], b[0], a[1] - 0.1, b[1], a[2], b[2]);
      }
    });
  },
});

/** A printer that makes houses, one half done: its frame, its nozzle, and the layers it has laid. */
export const housePrinter = piece({
  id: 'work_house_printer',
  name: 'House printer',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 10, 3, 24),
    d: size('Depth', 8, 3, 24),
    h: size('Height', 9, 3, 20),
    done: count('Layers laid', 6, 1, 10),
    frame: pick('Frame', SKINS, 'metal'),
    skin: pick('Walls', SKINS, 'awning'),
    second: pick('Roof', SKINS, 'sign'),
    head: pick('Print head', SKINS, 'accent'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z, p] = [w / 2, d / 2, Math.min(0.28, w * 0.04)];
    m.part('printer_post', o.frame, (t) => {
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          box(t, s * (x - p) - p, s * (x - p) + p, 0, h, e * (z - p) - p, e * (z - p) + p, ['y-']);
    });
    m.part('printer_frame', o.frame, (t) => {
      for (const e of [-1, 1]) {
        box(t, -x + p * 2, x - p * 2, h - p * 2.4, h, e * (z - p) - p, e * (z - p) + p, ['x-', 'x+']);
        box(t, e * (x - p) - p, e * (x - p) + p, h - p * 2.4, h, -z + p * 2, z - p * 2, ['z-', 'z+']);
      }
    });
    m.part('printer_plate', 'trim', (t) =>
      box(t, -x + p * 2.4, x - p * 2.4, 0, 0.3, -z + p * 2.4, z - p * 2.4, ['y-']),
    );
    // The house so far: six layers of wall, then its roof in steps, the last layer only as far as the nozzle.
    const [a, b] = [x * 0.6, z * 0.58];
    const step = (h * 0.7) / 10;
    const top = 0.3 + step * o.done;
    const layer = (k: number) => (t: Tris) => {
      const roofs = k - 5;
      const wide = k < 6 ? a : (a + 0.3) * (1 - roofs * 0.21);
      const fat = k < 6 ? (k % 2 ? 0 : 0.12) : 0.25;
      const end = k === o.done - 1 ? -wide * 0.1 : -wide;
      box(t, end - fat, wide + fat, 0.3 + k * step, 0.3 + (k + 1) * step, -b - fat, b + fat);
    };
    for (let k = 0; k < o.done; k++) m.part('print_layer', k < 6 ? o.skin : o.second, layer(k));
    if (o.done > 3)
      fine(m, 'metal', (t) => {
        box(t, a * 0.3, a * 0.72, 0.3, 0.3 + step * 2.9, -b - 0.16, -b, ['z+', 'y-']);
        if (o.done > 4)
          box(t, -a * 0.72, -a * 0.12, 0.3 + step * 1.1, 0.3 + step * 2.8, -b - 0.16, -b, ['z+']);
      });
    // The bridge the nozzle runs along, and the nozzle just over its work.
    const y = Math.min(h - p * 4, top + Math.max(0.9, h * 0.12));
    m.part('printer_bridge', o.frame, (t) => {
      box(t, -x + p * 2, x - p * 2, y, y + p * 1.6, -p, p, ['x-', 'x+']);
      for (const s of [-1, 1])
        box(t, s * (x - p) - p * 1.3, s * (x - p) + p * 1.3, y - p, y + p * 2.6, -z + p * 2, z - p * 2);
    });
    m.part('printer_head', o.head, (t) => {
      const c = -a * 0.1;
      box(t, c - w * 0.07, c + w * 0.07, y - h * 0.03, y + h * 0.1, -w * 0.075, w * 0.075);
      drum(
        t,
        [
          [w * 0.012, Math.min(top + 0.04, y - h * 0.05)],
          [w * 0.045, y - h * 0.02],
        ],
        6,
        c,
      );
    });
    // Its thread, on a reel on top.
    const reel = (r: number, from: number, to: number) => (t: Tris) =>
      spun(
        t,
        'x',
        [
          [0, from * w],
          [h * r, from * w],
          [h * r, to * w],
          [0, to * w],
        ],
        10,
        [-x * 0.5, h + h * 0.13, z - p],
      );
    nearer(m, 'printer_reel', o.frame, reel(0.14, -0.1, -0.075));
    nearer(m, 'printer_reel', o.frame, reel(0.14, 0.075, 0.1));
    m.part('printer_thread', o.skin, reel(0.11, -0.076, 0.076));
  },
});

/** A wristwatch buckled over a building, its straps running down to the ground on either side. */
export const wristwatch = piece({
  id: 'work_wristwatch',
  name: 'Giant wristwatch',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 15.5, 5, 32),
    wide: size('Width of the strap', 5, 1, 14),
    r: size('Radius of the face', 4.75, 1.5, 12),
    h: size('Height', 5, 1.5, 16),
    skin: pick('Strap', SKINS, 'awning'),
    metal: pick('Case', SKINS, 'metal'),
    face: pick('Face', ['shop_glass', ...SKINS], 'trim'),
    hand: pick('Hands', SKINS, 'accent'),
  },
  build(o, m) {
    const { h } = o;
    const x = o.l / 2;
    const r = Math.min(o.r, x * 0.72);
    const w = Math.min(o.wide / 2, r * 0.75);
    const t0 = Math.min(0.5, h * 0.12);
    for (const s of [-1, 1]) {
      const over: P2[] = [
        [x, 0],
        [x - (x - r) * 0.16, h * 0.55],
        [x - (x - r) * 0.55, h * 0.9],
        [r * 0.8, h],
      ];
      const under: P2[] = [
        [r * 0.8, h - t0],
        [x - (x - r) * 0.6, h * 0.9 - t0],
        [x - (x - r) * 0.2 - t0, h * 0.52],
        [x - t0, 0],
      ];
      m.part('watch_strap', o.skin, (t) =>
        prismZ(
          t,
          [...over, ...under].map(([a, y]): P2 => [s * a, y]),
          -w,
          w,
        ),
      );
      const [p, q] = [over[1]!, over[2]!];
      const l = hypot(q[0] - p[0], q[1] - p[1]);
      const no: P2 = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
      const on = (k: number, z: number, up: number): V3 => [
        s * (p[0] + (q[0] - p[0]) * k + no[0] * up),
        p[1] + (q[1] - p[1]) * k + no[1] * up,
        z,
      ];
      fine(m, s > 0 ? 'trim' : o.metal, (t) => {
        const pad = (k0: number, k1: number, z0: number, z1: number) => {
          const ring = [on(k0, z0, 0.05), on(k0, z1, 0.05), on(k1, z1, 0.05), on(k1, z0, 0.05)];
          if (s > 0) ring.reverse();
          quad(t, ring[0]!, ring[1]!, ring[2]!, ring[3]!);
        };
        // Stitching on one side, holes for the buckle on the other.
        if (s > 0)
          for (const z of [-0.84, 0.84])
            for (const k of [0.05, 0.4, 0.75]) pad(k, k + 0.2, z * w - 0.06, z * w + 0.06);
        else for (const k of [0.1, 0.42, 0.74]) pad(k, k + 0.16, -0.2, 0.2);
      });
    }
    const n = 14;
    drawn(
      m,
      'watch_case',
      o.metal,
      (t) =>
        drum(
          t,
          [
            [r * 0.86, h - t0 * 1.6],
            [r, h - t0 * 0.6],
            [r, h + t0],
            [r * 0.88, h + t0 * 2],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r, h - t0],
            [r, h + t0],
            [r * 0.88, h + t0 * 2],
          ],
          8,
        ),
    );
    const y = h + t0 * 2;
    const dial = (k: number) => (t: Tris) =>
      drum(
        t,
        [
          [r * 0.88, y - 0.05],
          [r * 0.84, y + 0.05],
        ],
        k,
      );
    drawn(m, o.face === 'shop_glass' ? 'shop_face' : 'watch_face', o.face, dial(n), undefined, dial(8));
    fine(m, o.metal, (t) => {
      for (let k = 0; k < 12; k++) {
        const [c, s] = cosSin(k / 3);
        const [a, b] = [r * (k % 3 ? 0.7 : 0.6), r * 0.78];
        const q = r * (k % 3 ? 0.022 : 0.045);
        prismY(
          t,
          [
            [c * a - s * q, s * a + c * q],
            [c * b - s * q, s * b + c * q],
            [c * b + s * q, s * b - c * q],
            [c * a + s * q, s * a - c * q],
          ],
          y,
          y + 0.12,
          { open: 'start' },
        );
      }
    });
    const hand = (turn: number, long: number, q: number, up: number) => (t: Tris) => {
      const [c, s] = cosSin(turn);
      prismY(
        t,
        [
          [-c * r * 0.12 - s * q, -s * r * 0.12 + c * q],
          [c * long, s * long],
          [-c * r * 0.12 + s * q, -s * r * 0.12 - c * q],
        ],
        y + up,
        y + up + 0.14,
      );
    };
    m.part('watch_hands', o.hand, hand(3.42, r * 0.46, r * 0.06, 0.08));
    m.part('watch_hands', o.hand, hand(0.667, r * 0.7, r * 0.045, 0.2));
    m.part('watch_crown', o.metal, (t) =>
      spun(
        t,
        'z',
        [
          [0, r * 0.9],
          [r * 0.1, r * 0.98],
          [r * 0.13, r * 1.02],
          [r * 0.13, r * 1.14],
          [0, r * 1.14],
        ],
        8,
        [0, h + t0 * 0.2, 0],
      ),
    );
  },
});

/** A little submarine, half out of the water. */
export const submarine = piece({
  id: 'work_submarine',
  name: 'Submarine',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 14, 4, 30),
    r: size('Radius', 2.25, 0.75, 6),
    deep: size('Under water', 1, 0, 4),
    skin: pick('Colour', SKINS, 'sign'),
    second: pick('Stripe and fins', SKINS, 'awning'),
    rim: pick('Rims', SKINS, 'trim'),
  },
  build(o, m) {
    const { l } = o;
    const r = Math.min(o.r, l * 0.24);
    const y = r - Math.min(o.deep, r * 0.9);
    // Its nose to the right, seen from the road (−x).
    const BODY: P2[] = [
      [0, -0.5],
      [0.5, -0.475],
      [0.86, -0.4],
      [1, -0.27],
      [1, 0.16],
      [0.72, 0.36],
      [0.24, 0.47],
      [0, 0.47],
    ];
    // (Only what is over the water: what is below the ground is nobody's to see.)
    const hullOf = (line: readonly P2[], n: number) => (t: Tris) => {
      const one: Tris = [];
      spun(
        one,
        'x',
        line.map(([q, u]): P2 => [q * r, u * l]),
        n,
        [0, y, 0],
      );
      for (let i = 1; i < one.length; i += 3) one[i] = Math.max(0, one[i]!);
      for (let i = 0; i < one.length; i += 9) {
        // What was pressed flat on the water is left out.
        if (one[i + 1] === 0 && one[i + 4] === 0 && one[i + 7] === 0) continue;
        tri(
          t,
          [one[i]!, one[i + 1]!, one[i + 2]!],
          [one[i + 3]!, one[i + 4]!, one[i + 5]!],
          [one[i + 6]!, one[i + 7]!, one[i + 8]!],
        );
      }
    };
    drawn(
      m,
      'submarine',
      o.skin,
      hullOf(BODY, 12),
      undefined,
      hullOf(
        BODY.filter((_, k) => k !== 1 && k !== 6),
        6,
      ),
    );
    const top = y + r;
    m.part('sub_tower', o.skin, (t) => {
      const ring = (q: number, up: number): V3[] =>
        [
          [-0.13, 0],
          [-0.08, -0.3],
          [0.05, -0.3],
          [0.13, 0],
          [0.05, 0.3],
          [-0.08, 0.3],
        ].map(([a, b]) => [(a! * q - 0.03) * l, up, b! * q * r]);
      const rings = [ring(1.1, y + r * 0.7), ring(1, top + r * 0.75)];
      loft(
        t,
        rings.map((q) => plan(q.map(([a, , b]): P2 => [a, b])).map(([a, b], k): V3 => [a, q[k]![1], b])),
      );
      cap(t, rings[1]!, [0, 1, 0]);
      cap(t, rings[0]!, [0, -1, 0]);
    });
    m.part('sub_rail', o.second, (t) =>
      slab(
        t,
        [
          [-0.17, 0],
          [-0.11, -0.36],
          [0.03, -0.36],
          [0.11, 0],
          [0.03, 0.36],
          [-0.11, 0.36],
        ].map(([a, b]): P2 => [a! * l, b! * r]),
        () => top + r * 0.72,
        () => top + r * 0.72 + Math.min(0.3, r * 0.14),
      ),
    );
    m.stay(() =>
      m.part('sub_periscope', o.second, (t) =>
        pipe(
          t,
          [
            [0.01 * l, top + r * 0.7],
            [0.01 * l, top + r * 1.55],
            [-0.015 * l, top + r * 1.72],
            [-0.06 * l, top + r * 1.72],
          ],
          [r * 0.08, r * 0.08, r * 0.1, r * 0.11],
          6,
        ),
      ),
    );
    m.part('sub_fin', o.second, (t) => {
      const w = Math.min(0.15, r * 0.07);
      prismZ(
        t,
        [
          [0.3 * l, y],
          [0.47 * l, y],
          [0.49 * l, y + r * 1.25],
          [0.41 * l, y + r * 1.25],
        ],
        -w,
        w,
      );
    });
    m.part('sub_band', o.second, (t) =>
      hullOf(
        [
          [1.0, -0.3],
          [1.035, -0.3],
          [1.035, -0.24],
          [1.0, -0.24],
        ],
        12,
      )(t),
    );
    // Round windows down each side, on the flat of the hull that looks up and out.
    for (const s of [-1, 1])
      for (const u of [-0.17, 0, 0.17]) {
        const q = r * 0.3;
        const [c, e] = cosSin(1 / 3);
        const disc = (a: number, out: number): V3[] =>
          Array.from({ length: 8 }, (_, k): V3 => {
            const [p, v] = cosSin((((s > 0 ? k : 7 - k) + 0.5) * 4) / 8);
            return [u * l + p * a, y + e * out + c * v * a, s * (c * out - e * v * a)];
          });
        m.part('port_rim', o.rim, (t) => {
          const rings = [disc(q, r * 0.85), disc(q, r + 0.1)];
          loft(t, rings);
          cap(t, rings[0]!, [0, -e, -s * c]);
          cap(t, rings[1]!, [0, e, s * c]);
        });
        m.part('port_window', 'glass', (t) => cap(t, disc(q * 0.68, r + 0.13), [0, e, s * c]));
      }
  },
  host() {
    const t: Tris = [];
    box(t, -99, 99, -2, 0.02, -99, 99);
    return t;
  },
});

/** A round-bottomed idea in a pointed flask: something bright in it, bubbling. */
export const flask = piece({
  id: 'work_flask',
  name: 'Giant flask',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1, 9),
    h: size('Height', 9, 2, 20),
    full: count('Tenths full', 5, 2, 8),
    skin: pick('What is in it', SKINS, 'sign'),
    rim: pick('Rim', SKINS, 'trim'),
    glass: pick('Glass', ['shop_glass', 'glass'], 'shop_glass'),
  },
  build(o, m) {
    const { r, h } = o;
    const neck = r * 0.27;
    const at = (y: number): number => {
      const k = Math.min(1, Math.max(0, (y / h - 0.06) / 0.6));
      return r + (neck - r) * k;
    };
    const level = 0.06 * h + 0.6 * h * (o.full / 10);
    drawn(
      m,
      'flask_drink',
      o.skin,
      (t) =>
        drum(
          t,
          [
            [r * 0.93, 0],
            [r, h * 0.06],
            [at(level), level],
          ],
          12,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r, 0],
            [at(level), level],
          ],
          7,
        ),
    );
    // Named as a shop's glass is, so that it glows most nights.
    drawn(
      m,
      'flask_shop',
      o.glass,
      (t) =>
        drum(
          t,
          [
            [at(level), level],
            [neck, h * 0.66],
            [neck, h * 0.95],
          ],
          12,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [at(level), level],
            [neck, h * 0.66],
            [neck, h * 0.95],
          ],
          7,
        ),
    );
    m.part('flask_rim', o.rim, (t) =>
      drum(
        t,
        [
          [neck * 1.35, h * 0.94],
          [neck * 1.35, h * 0.985],
          [neck * 1.1, h],
        ],
        12,
      ),
    );
    // Marks up the side, and the froth over the top.
    fine(m, o.rim, (t) => {
      for (const k of [0.16, 0.26, 0.36, 0.46]) {
        const y = k * h;
        const w = Math.min(at(y) * 0.24, r * (k === 0.26 || k === 0.46 ? 0.2 : 0.12));
        const [z0, z1] = [-at(y) - 0.06, -at(y + 0.2) - 0.06];
        quad(t, [w, y, z0], [-w, y, z0], [-w, y + 0.2, z1], [w, y + 0.2, z1]);
      }
    });
    m.part('flask_bubble', o.skin, (t) => {
      ball(t, [neck * 0.3, h + neck * 0.55, 0], [neck * 0.8, neck * 0.8, neck * 0.8], 9, 5);
      ball(t, [-neck * 0.8, h + neck * 1.55, neck * 0.2], [neck * 0.55, neck * 0.55, neck * 0.55], 8, 4);
      ball(t, [neck * 0.55, h + neck * 2.35, -neck * 0.2], [neck * 0.38, neck * 0.38, neck * 0.38], 7, 4);
    });
  },
  host(o) {
    // The marks lie on the glass and on what is in it.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, 0],
        [r + 0.1, 0],
        [r + 0.1, h * 0.06],
        [r * 0.27 + 0.1, h * 0.66],
        [0, h * 0.66],
      ],
      12,
    );
    return t;
  },
});

/** A seedling just up: a stalk and two fat leaves. */
export const sprout = piece({
  id: 'work_sprout',
  name: 'Giant seedling',
  shelf: 'industry',
  sits: 'top',
  params: {
    h: size('Height', 6, 1, 16),
    leaf: size('Length of a leaf', 5, 1, 12),
    skin: pick('Leaves', ['hedge', ...SKINS], 'hedge'),
    stalk: pick('Stalk', ['grass', 'hedge', ...SKINS], 'grass'),
  },
  build(o, m) {
    const { h, leaf } = o;
    const w = Math.max(0.12, leaf * 0.055);
    m.part('sprout_stalk', o.stalk, (t) =>
      pipe(
        t,
        [
          [0, 0],
          [leaf * 0.05, h * 0.35],
          [-leaf * 0.02, h * 0.66],
          [0, h * 0.76],
        ],
        [w * 1.5, w * 1.2, w, w * 1.2],
        6,
      ),
    );
    // Each leaf folds along its rib and curls over at the tip; the left one has grown a little more.
    for (const [s, k] of [
      [1, 1],
      [-1, 0.86],
    ] as const)
      m.part('sprout_leaf', o.skin, (t) => {
        const RIB: [out: number, up: number, wide: number][] = [
          [0, 0, 0.05],
          [0.26, 0.2, 0.25],
          [0.62, 0.3, 0.31],
          [0.88, 0.24, 0.17],
          [1, 0.13, 0],
        ];
        const y = h * 0.74;
        const at = (i: number, side: number, low: number): V3 => {
          const [out, up, wide] = RIB[i]!;
          return [
            s * out * leaf * k,
            y + (up + Math.abs(side) * wide * 0.32) * leaf * k - low,
            side * wide * leaf * k,
          ];
        };
        const thick = leaf * 0.035;
        for (let i = 0; i + 1 < RIB.length; i++)
          for (const side of [-1, 1]) {
            const top = [at(i, 0, 0), at(i, side, 0), at(i + 1, side, 0), at(i + 1, 0, 0)];
            const under = [at(i, 0, thick), at(i, side, thick), at(i + 1, side, thick), at(i + 1, 0, thick)];
            const face = (q: V3[], up: boolean) => {
              const p = s * side > 0 === up ? q : [...q].reverse();
              quad(t, p[0]!, p[1]!, p[2]!, p[3]!);
            };
            face(top, true);
            face(under, false);
            // The leaf's edge.
            face([top[1]!, under[1]!, under[2]!, top[2]!], true);
            if (!i) face([top[0]!, under[0]!, under[1]!, top[1]!], true);
          }
      });
  },
});

/** A flowerpot as big as a room, its earth ready. */
export const giantPot = piece({
  id: 'work_giant_pot',
  name: 'Giant flowerpot',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 4, 0.75, 10),
    h: size('Height', 5.5, 1, 14),
    skin: pick('Colour', SKINS, 'accent'),
    earth: pick('Earth', SKINS, 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    const lip = h * 0.74;
    m.part('giant_pot', o.skin, (t) =>
      drum(
        t,
        [
          [r * 0.72, 0],
          [r * 0.9, lip],
        ],
        12,
      ),
    );
    m.part('pot_rim', o.skin, (t) =>
      lathe(
        t,
        [
          [r * 0.88, lip - 0.02],
          [r, lip],
          [r, h],
          [r * 0.86, h],
          [r * 0.85, h - 0.45],
        ],
        12,
      ),
    );
    m.part('pot_earth', o.earth, (t) =>
      lathe(
        t,
        [
          [r * 0.85, h - 0.45],
          [r * 0.4, h - 0.1],
          [0, h],
        ],
        12,
      ),
    );
  },
});

/** A telescope on three legs, looking up over the roofs. */
export const telescope = piece({
  id: 'work_telescope',
  name: 'Giant telescope',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 14, 3, 30),
    r: size('Radius', 1.75, 0.5, 5),
    h: size('Height of the legs', 7, 1.5, 20),
    lean: size('Leans over', 0.55, 0.2, 0.9, 0.05),
    spread: size('Legs apart', 5, 1, 14),
    skin: pick('Colour', SKINS, 'trim'),
    band: pick('Bands', SKINS, 'accent'),
    leg: pick('Legs', SKINS, 'wood'),
  },
  build(o, m) {
    const { l, h } = o;
    const r = Math.min(o.r, l * 0.2);
    const hip: V3 = [0, h, 0];
    const w = Math.max(0.12, r * 0.13);
    m.part('telescope_leg', o.leg, (t) => {
      for (const k of [0, 1, 2]) {
        const [c, s] = cosSin(((k + 0.25) * 4) / 3);
        rod(t, [c * o.spread, w, s * o.spread], [c * w * 1.5, h - r * 0.5, s * w * 1.5], w * 1.5);
      }
    });
    m.part('telescope_mount', o.band, (t) =>
      drum(
        t,
        [
          [r * 0.42, h - r * 1.1],
          [r * 0.5, h - r * 0.2],
        ],
        8,
      ),
    );
    /** Along the tube from its eyepiece, below, to its lens. */
    const tube = (line: readonly P2[], n: number) => (t: Tris) => {
      const one: Tris = [];
      drum(
        one,
        line.map(([q, u]): P2 => [q * r, h + r * 0.5 + u * l]),
        n,
      );
      leant(t, one, 'z', o.lean, [0, hip[1] + r * 0.5, 0]);
    };
    const lens = l * 0.62;
    drawn(
      m,
      'telescope_tube',
      o.skin,
      tube(
        [
          [1, 0.12],
          [1, 0.6],
        ],
        12,
      ),
      undefined,
      tube(
        [
          [1, 0],
          [1, 0.62],
        ],
        6,
      ),
    );
    m.part(
      'telescope_tube',
      o.skin,
      tube(
        [
          [0.72, -0.2],
          [0.72, 0.14],
        ],
        10,
      ),
    );
    m.part(
      'telescope_eye',
      o.band,
      tube(
        [
          [0.62, -0.4],
          [0.34, -0.37],
          [0.44, -0.18],
        ],
        8,
      ),
    );
    for (const [q, a, b] of [
      [1.14, 0.56, 0.62],
      [1.12, 0.1, 0.15],
      [0.84, -0.21, -0.17],
    ] as const)
      m.part(
        'telescope_band',
        o.band,
        tube(
          [
            [q, a],
            [q, b],
          ],
          12,
        ),
      );
    // The lens, named as a shop's glass is, so that it shines most nights.
    m.part('shop_lens', 'shop_glass', (t) => {
      const one: Tris = [];
      drum(
        one,
        [
          [r * 0.92, h + r * 0.5 + lens - 0.05],
          [r * 0.92, h + r * 0.5 + lens + 0.03],
          [r * 0.5, h + r * 0.5 + lens + r * 0.2],
        ],
        10,
      );
      leant(t, one, 'z', o.lean, [0, h + r * 0.5, 0]);
    });
  },
});
