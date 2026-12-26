import { BufferAttribute, BufferGeometry, Color } from 'three';
import { IN_FAR, ModelBuilder, NEAR_ONLY, SEASONAL, SURF_GRASS, type ModelData } from './builder';

/**
 * Life on the water's models (City Life, feature 4), all made here in the game's toy-box shapes: the three
 * buildings on the shore (`buildWaterModel`, in the space every building has: x along the road, front −z, the
 * water behind it at +z), and what `src/render/waterLife.ts` sets moving or down on the sand, as instances.
 *
 * A thing drawn as instances is centred on the origin with y = 0 at the water or the sand and its bow at +x.
 * Parts of it can take the instance's own colour (`TINT`), a skin tone (`SKIN`), or glow after dark (`glow`).
 */
const C = (hex: string) => new Color(hex);
const WHITE = C('#f2f4f5');
const CREAM = C('#f3ead6');
const NAVY = C('#2b4a6f');
const TEAL = C('#1f9e8f');
const RED = C('#c9423a');
const YELLOW = C('#e8b53a');
const PLANK = C('#c09a6b');
const PLANK_DARK = C('#9a784f');
const PILE = C('#7d6243');
const STONE = C('#8d8a84');
const PAVING = C('#d8d2c4');
const GLASS = C('#3d5a73');
const STEEL = C('#9aa0a6');
const DARK = C('#3a3f45');
const ROPE = C('#e6dcc0');
const LEAF = C('#5f9a45');
const TRUNK = C('#6b4f36');
const GRASS = C('#8cc063');
SEASONAL.set(GRASS, SURF_GRASS);

type P3 = [number, number, number];

// ---------------------------------------------------------------- shapes

/** A flat piece seen from both sides (a sail, a flag). */
function sheet(m: ModelBuilder, a: P3, b: P3, c: P3, col: Color): void {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as P3;
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as P3;
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as P3;
  // (Cloth lets the light through: both its sides are lit from above, and neither is ever in the dark.)
  const l = (Math.hypot(...n) || 1) * 2.5;
  m.tri(a, b, c, n[0] / l, n[1] / l + 0.9, n[2] / l, col);
  m.tri(a, c, b, -n[0] / l, -n[1] / l + 0.9, -n[2] / l, col);
}

/** One slice across a hull: where along it, how wide at the deck and at the waterline, how high the deck is. */
interface Rib {
  x: number;
  deck: number;
  foot: number;
  top: number;
}

/** A hull through its ribs, from the stern to the bow: sides, a stripe along the top of them, and a deck. */
function hull(m: ModelBuilder, ribs: Rib[], keel: number, side: Color, deck: Color, stripe?: Color): void {
  const band = 0.72;
  for (let i = 0; i + 1 < ribs.length; i++) {
    const a = ribs[i]!;
    const b = ribs[i + 1]!;
    for (const s of [1, -1]) {
      const at = (r: Rib, k: number): P3 => [
        r.x,
        keel + (r.top - keel) * k,
        s * (r.foot + (r.deck - r.foot) * k),
      ];
      const face = (k0: number, k1: number, col: Color) =>
        s > 0
          ? m.quad(at(b, k0), at(b, k1), at(a, k1), at(a, k0), col)
          : m.quad(at(a, k0), at(a, k1), at(b, k1), at(b, k0), col);
      face(0, stripe ? band : 1, side);
      if (stripe) face(band, 1, stripe);
    }
    m.quad([a.x, a.top, -a.deck], [a.x, a.top, a.deck], [b.x, b.top, b.deck], [b.x, b.top, -b.deck], deck);
  }
  // The transom and the stem, where they have any width.
  for (const [r, out] of [
    [ribs[0]!, -1],
    [ribs[ribs.length - 1]!, 1],
  ] as const) {
    if (r.deck < 0.05) continue;
    const q: P3[] = [
      [r.x, keel, -r.foot],
      [r.x, r.top, -r.deck],
      [r.x, r.top, r.deck],
      [r.x, keel, r.foot],
    ];
    if (out > 0) m.quad(q[0]!, q[1]!, q[2]!, q[3]!, side);
    else m.quad(q[3]!, q[2]!, q[1]!, q[0]!, side);
  }
}

/** A handrail along x between two points, on posts. */
function rail(m: ModelBuilder, x0: number, x1: number, z: number, y: number, col = WHITE, gap = 2): void {
  m.box(x0, x1, y + 0.9, y + 1, z - 0.05, z + 0.05, col);
  m.detail(NEAR_ONLY, () => {
    m.box(x0, x1, y + 0.48, y + 0.54, z - 0.03, z + 0.03, col);
    const n = Math.max(1, Math.round((x1 - x0) / gap));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      m.box(x - 0.05, x + 0.05, y, y + 0.95, z - 0.05, z + 0.05, col);
    }
  });
}

/** The same along z. */
function railZ(m: ModelBuilder, z0: number, z1: number, x: number, y: number, col = WHITE, gap = 2): void {
  m.box(x - 0.05, x + 0.05, y + 0.9, y + 1, z0, z1, col);
  m.detail(NEAR_ONLY, () => {
    m.box(x - 0.03, x + 0.03, y + 0.48, y + 0.54, z0, z1, col);
    const n = Math.max(1, Math.round((z1 - z0) / gap));
    for (let i = 0; i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n;
      m.box(x - 0.05, x + 0.05, y, y + 0.95, z - 0.05, z + 0.05, col);
    }
  });
}

/** A deck of planks on piles going down to the sea bed, its boards drawn close up. */
function jetty(m: ModelBuilder, x0: number, x1: number, z0: number, z1: number, y: number): void {
  m.box(x0, x1, y - 0.35, y, z0, z1, PLANK_DARK, PLANK);
  m.detail(NEAR_ONLY, () => {
    for (let z = z0 + 0.8; z < z1 - 0.2; z += 1.1) m.ground(x0, x1, z, z + 0.09, y + 0.015, PLANK_DARK);
  });
  for (let z = z0 + 1.2; z <= z1 - 0.4; z += 4.6)
    for (const x of [x0 + 0.4, x1 - 0.4]) {
      m.cylinder(x, z, 0.28, -14, y - 0.3, PILE, 6);
      m.detail(IN_FAR, () => m.cylinder(x, z, 0.24, y - 0.3, y + 0.35, PILE, 6, PLANK));
    }
}

/** A lamp on a post, its head lit after dark. */
function lamp(m: ModelBuilder, x: number, z: number, y: number, h = 3.6): void {
  m.cylinder(x, z, 0.08, y, y + h, DARK, 5);
  m.box(x - 0.28, x + 0.28, y + h, y + h + 0.42, z - 0.28, z + 0.28, YELLOW, DARK);
  for (const [dx, dz] of [
    [0.29, 0],
    [-0.29, 0],
    [0, 0.29],
    [0, -0.29],
  ] as const) {
    const w = 0.24;
    const a: P3 = dx
      ? [x + dx, y + h + 0.06, z + (dx > 0 ? -w : w)]
      : [x + (dz > 0 ? w : -w), y + h + 0.06, z + dz];
    const b: P3 = dx
      ? [x + dx, y + h + 0.06, z + (dx > 0 ? w : -w)]
      : [x + (dz > 0 ? -w : w), y + h + 0.06, z + dz];
    m.quad(a, [a[0], y + h + 0.38, a[2]], [b[0], y + h + 0.38, b[2]], b, C('#ffe9b0'), 1);
  }
}

/** A lifebelt on a white board. */
function lifebelt(m: ModelBuilder, x: number, z: number, y: number): void {
  m.detail(NEAR_ONLY, () => {
    m.box(x - 0.06, x + 0.06, y, y + 1.6, z - 0.06, z + 0.06, WHITE);
    m.box(x - 0.42, x + 0.42, y + 0.9, y + 1.74, z - 0.1, z - 0.02, WHITE);
    m.box(x - 0.34, x + 0.34, y + 0.98, y + 1.66, z - 0.16, z - 0.08, RED);
    m.box(x - 0.15, x + 0.15, y + 1.17, y + 1.47, z - 0.18, z - 0.1, WHITE);
  });
}

function bench(m: ModelBuilder, x: number, z: number, y: number, back: 1 | -1 = 1): void {
  m.detail(NEAR_ONLY, () => {
    m.box(x - 0.9, x + 0.9, y + 0.38, y + 0.48, z - 0.24, z + 0.24, PLANK);
    m.box(x - 0.9, x + 0.9, y + 0.55, y + 0.95, z + back * 0.24 - 0.04, z + back * 0.24 + 0.04, PLANK);
    for (const dx of [-0.7, 0.7]) m.box(x + dx - 0.05, x + dx + 0.05, y, y + 0.38, z - 0.2, z + 0.2, DARK);
  });
}

function tree(m: ModelBuilder, x: number, z: number, s: number): void {
  m.cylinder(x, z, 0.22 * s, 0, 1.8 * s, TRUNK, 5);
  m.dome(x, z, 1.6 * s, 1.4 * s, LEAF, 2, 7);
}

/** A striped awning sloping down from a wall towards the front (−z). */
function awning(m: ModelBuilder, x0: number, x1: number, z: number, y: number, col: Color): void {
  const n = Math.max(2, Math.round((x1 - x0) / 0.8));
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n;
    const b = x0 + ((x1 - x0) * (i + 1)) / n;
    const c = i % 2 ? WHITE : col;
    m.quad([a, y - 0.5, z - 1.3], [a, y, z], [b, y, z], [b, y - 0.5, z - 1.3], c);
    m.quad([b, y - 0.52, z - 1.3], [b, y - 0.02, z], [a, y - 0.02, z], [a, y - 0.52, z - 1.3], c);
  }
}

/** A flag flying from a pole. */
function flag(m: ModelBuilder, x: number, z: number, y: number, h: number, col: Color): void {
  m.cylinder(x, z, 0.07, y, y + h, WHITE, 5);
  m.box(x, x + 1.7, y + h - 1.1, y + h - 0.1, z - 0.03, z + 0.03, col);
  m.box(x, x + 1.7, y + h - 0.72, y + h - 0.48, z - 0.04, z + 0.04, WHITE);
}

/** A parasol over a café table, one colour and white by turns. */
function cafeTable(m: ModelBuilder, x: number, z: number, y: number, col: Color): void {
  m.detail(IN_FAR, () => {
    m.cylinder(x, z, 0.05, y, y + 2.2, WHITE, 5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = ((i + 1) / 8) * Math.PI * 2;
      const p: P3 = [x + Math.cos(a) * 1.3, y + 2, z + Math.sin(a) * 1.3];
      const q: P3 = [x + Math.cos(b) * 1.3, y + 2, z + Math.sin(b) * 1.3];
      sheet(m, p, [x, y + 2.5, z], q, i % 2 ? WHITE : col);
    }
  });
  m.detail(NEAR_ONLY, () => {
    m.cylinder(x, z, 0.5, y + 0.68, y + 0.75, WHITE, 8);
    for (const [dx, dz] of [
      [0.85, 0],
      [-0.85, 0],
    ] as const)
      m.box(x + dx - 0.2, x + dx + 0.2, y, y + 0.45, z + dz - 0.2, z + dz + 0.2, col);
  });
}

// ---------------------------------------------------------------- the buildings

/** The land side of a site: a stone quay down into the sea bed, its top `to` metres back from the front. */
function quay(m: ModelBuilder, W: number, D: number, to: number): void {
  m.box(-W / 2 + 0.2, W / 2 - 0.2, -14, 0.06, -D / 2 + 0.2, -D / 2 + to, STONE, PAVING);
}

/** Ferry pier: a waiting room with a blue roof on the quay, and a covered timber landing out over the water. */
function ferrypier(m: ModelBuilder, W: number, D: number, lit: (i: number) => number): void {
  const front = -D / 2;
  const back = D / 2;
  quay(m, W, D, 13);
  // The waiting room, glazed all round, under a hipped roof that oversails it.
  const x0 = -7.5;
  const x1 = 4;
  const z0 = front + 3.2;
  const z1 = front + 9.6;
  m.box(x0, x1, 0, 3.3, z0, z1, CREAM);
  for (const f of ['front', 'back', 'left', 'right'] as const)
    m.windows(f, x0, x1, z0, z1, 0.2, 1, 3, { col: GLASS, lit, spacing: 1.9, width: 1.4, height: 1.9 });
  m.hip(x0, x1, z0, z1, 3.3, 2, NAVY, 1);
  // Its clock, on a turret over the ridge.
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  m.box(cx - 0.9, cx + 0.9, 4.6, 7, cz - 0.9, cz + 0.9, CREAM);
  m.hip(cx - 0.9, cx + 0.9, cz - 0.9, cz + 0.9, 7, 1.1, NAVY, 0.3);
  m.detail(IN_FAR, () => {
    for (const s of [-1, 1]) {
      const z = cz + s * 0.93;
      m.box(cx - 0.6, cx + 0.6, 5.4, 6.6, Math.min(z, z + s * 0.05), Math.max(z, z + s * 0.05), WHITE);
      const y = cz + s * 1.0;
      m.box(cx - 0.05, cx + 0.05, 5.95, 6.5, Math.min(y, y + s * 0.04), Math.max(y, y + s * 0.04), DARK);
      m.box(cx, cx + 0.34, 5.95, 6.05, Math.min(y, y + s * 0.04), Math.max(y, y + s * 0.04), DARK);
    }
  });
  // The ticket booth, with its awning, and the board that says what stops here.
  m.box(6.2, 9.4, 0, 2.7, front + 5, front + 8.2, TEAL, WHITE);
  m.windows('front', 6.2, 9.4, front + 5, front + 8.2, 0.3, 1, 2.6, {
    col: GLASS,
    lit,
    spacing: 3,
    width: 2,
    height: 1.1,
  });
  awning(m, 6, 9.6, front + 5, 2.6, RED);
  m.box(9.6, 9.8, 0, 4.6, front + 1.4, front + 1.6, WHITE);
  m.box(8.4, 11, 3.2, 4.8, front + 1.42, front + 1.58, NAVY);
  m.detail(NEAR_ONLY, () => {
    // (A boat and a wave under it.)
    for (const s of [-1, 1]) {
      const z = front + 1.5 + s * 0.1;
      const [a, b] = s > 0 ? [z - 0.02, z] : [z, z + 0.02];
      m.box(9, 10.4, 3.85, 4.1, a, b, WHITE);
      m.box(9.3, 10, 4.1, 4.4, a, b, WHITE);
      m.box(8.8, 10.6, 3.5, 3.62, a, b, WHITE);
    }
  });
  // Out over the water: the landing, with a glass roof on white posts down the middle of it.
  jetty(m, -6, 6, front + 13, back, 0.06);
  for (const z of [front + 14, back - 4.6])
    for (const x of [-2.6, 2.6]) m.cylinder(x, z, 0.12, 0, 3, WHITE, 6);
  m.box(-3.4, 3.4, 3, 3.2, front + 13.2, back - 3.8, WHITE, C('#7fb4c9'));
  railZ(m, front + 13.2, back - 0.2, -5.8, 0.06);
  railZ(m, front + 13.2, back - 0.2, 5.8, 0.06);
  rail(m, -5.8, -2.2, back - 0.2, 0.06);
  rail(m, 2.2, 5.8, back - 0.2, 0.06);
  lamp(m, -5.2, back - 1, 0.06);
  lamp(m, 5.2, back - 1, 0.06);
  lamp(m, -10.6, front + 2, 0.06);
  bench(m, -1.6, front + 15.6, 0.06, 1);
  bench(m, 1.6, front + 15.6, 0.06, 1);
  lifebelt(m, 4.6, back - 0.6, 0.06);
  rail(m, -11.4, -6, front + 12.8, 0.06);
  rail(m, 6, 11.4, front + 12.8, 0.06);
  // Tubs of flowers by the door.
  m.detail(NEAR_ONLY, () => {
    for (const x of [-9.4, 5]) {
      m.box(x - 0.5, x + 0.5, 0, 0.55, front + 1.6, front + 2.6, PLANK_DARK);
      m.dome(x, front + 2.1, 0.55, 0.5, C('#d96a8f'), 2, 6);
    }
  });
}

/** Marina: a clubhouse with a balcony, café tables along the boardwalk, a hoist and boats out of the water. */
function marina(m: ModelBuilder, W: number, D: number, lit: (i: number) => number): void {
  const front = -D / 2;
  const back = D / 2;
  quay(m, W, D, 17);
  // Grass and trees along the road.
  m.ground(-W / 2 + 1, -7, front + 0.8, front + 4.2, 0.09, GRASS);
  for (const x of [-20, -13.5]) tree(m, x, front + 2.5, 1.1);
  // The clubhouse: two floors in white, the top one set back behind a balcony, under a teal roof.
  const x0 = -5;
  const x1 = 13;
  const z0 = front + 4;
  const z1 = front + 13;
  m.box(x0, x1, 0, 3.5, z0, z1, WHITE);
  m.windows('front', x0, x1, z0, z1, 0, 1, 3.5, { col: GLASS, lit, spacing: 3, width: 1.7, height: 1.8 });
  m.windows('back', x0, x1, z0, z1, 0, 1, 3.5, { col: GLASS, lit, band: true, height: 2.3 });
  m.windows('left', x0, x1, z0, z1, 0, 1, 3.5, { col: GLASS, lit, spacing: 3 });
  m.windows('right', x0, x1, z0, z1, 0, 1, 3.5, { col: GLASS, lit, spacing: 3 });
  m.box(x0 - 0.3, x1 + 0.3, 3.5, 3.75, z0 - 0.3, z1 + 1.6, CREAM, PLANK);
  m.box(x0 + 2, x1 - 2, 3.75, 6.6, z0 + 0.8, z1 - 1.6, WHITE);
  m.windows('back', x0 + 2, x1 - 2, z0 + 0.8, z1 - 1.6, 3.75, 1, 2.9, {
    col: GLASS,
    lit,
    band: true,
    height: 1.9,
  });
  m.windows('front', x0 + 2, x1 - 2, z0 + 0.8, z1 - 1.6, 3.75, 1, 2.9, { col: GLASS, lit, spacing: 2.6 });
  m.hip(x0 + 2, x1 - 2, z0 + 0.8, z1 - 1.6, 6.6, 2.2, TEAL, 0.9);
  rail(m, x0 - 0.2, x1 + 0.2, z1 + 1.5, 3.75);
  for (const x of [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2]) m.cylinder(x, z1 + 1.3, 0.12, 0, 3.5, WHITE, 6);
  // The harbour master's lookout, and the flag.
  m.box(14.5, 17.5, 0, 6.5, front + 5, front + 8, CREAM);
  m.box(14.1, 17.9, 6.5, 8.7, front + 4.6, front + 8.4, WHITE);
  for (const f of ['front', 'back', 'left', 'right'] as const)
    m.windows(f, 14.1, 17.9, front + 4.6, front + 8.4, 6.6, 1, 2, {
      col: GLASS,
      lit,
      band: true,
      height: 1.2,
    });
  m.hip(14.1, 17.9, front + 4.6, front + 8.4, 8.7, 1.3, TEAL, 0.5);
  flag(m, 20.6, front + 4, 0, 9.5, RED);
  // The boardwalk along the back, café tables on it.
  jetty(m, -W / 2 + 0.4, W / 2 - 0.4, front + 17, back - 6, 0.06);
  const cols = [RED, YELLOW, TEAL, NAVY];
  [-1, 3.6, 8.2, 12.8].forEach((x, i) => cafeTable(m, x, front + 18.6, 0.06, cols[i]!));
  rail(m, -W / 2 + 0.6, -14.4, back - 6.2, 0.06);
  rail(m, -9.6, 9.6, back - 6.2, 0.06);
  rail(m, 14.4, W / 2 - 0.6, back - 6.2, 0.06);
  for (const x of [-22, -7, 7, 22]) lamp(m, x, back - 6.8, 0.06);
  lifebelt(m, 0, back - 6.6, 0.06);
  // Boats laid up on their cradles, and the blue hoist that lifts them out.
  for (const [x, col] of [
    [-19.5, NAVY],
    [-14.5, RED],
  ] as const) {
    const at = new ModelBuilder();
    boatHull(at, col);
    const d = at.build();
    m.detail(IN_FAR, () => stand(m, d, x, 1.1, front + 10.5));
    for (const dz of [-1.8, 1.8])
      m.box(x - 1, x + 1, 0, 0.9, front + 10.5 + dz - 0.15, front + 10.5 + dz + 0.15, STEEL);
  }
  for (const x of [-10.8, -7.6]) {
    for (const z of [front + 8, front + 13]) m.box(x - 0.2, x + 0.2, 0, 5.4, z - 0.2, z + 0.2, C('#3c6ea8'));
    m.box(x - 0.25, x + 0.25, 5.4, 5.9, front + 7.6, front + 13.4, C('#3c6ea8'));
  }
  m.box(-11, -7.4, 5.4, 5.8, front + 10.2, front + 10.7, C('#3c6ea8'));
}

/** Fishing pier: a long, narrow timber pier with a bait hut at its root and a shelter at its end. */
function fishingpier(m: ModelBuilder, W: number, D: number, lit: (i: number) => number): void {
  const front = -D / 2;
  const end = D / 2 + 12;
  quay(m, W, D, 9);
  m.ground(-W / 2 + 0.6, -3, front + 0.8, front + 3, 0.09, GRASS);
  tree(m, -6, front + 2, 0.9);
  // The bait hut: red boards, a white gable, and a hatch with an awning over it.
  m.box(3.2, 7.2, 0, 2.6, front + 2.6, front + 7, RED);
  m.gable(3.2, 7.2, front + 2.6, front + 7, 2.6, 1.5, C('#5a4636'), WHITE, false, 0.35);
  m.windows('left', 3.2, 7.2, front + 2.6, front + 7, 0.4, 1, 2.4, {
    col: GLASS,
    lit,
    spacing: 4,
    width: 2.2,
    height: 1.1,
  });
  m.detail(IN_FAR, () => {
    // (A fish on a board over the hatch.)
    m.box(2.9, 3.15, 2.9, 3.5, front + 3.9, front + 5.4, WHITE);
    m.box(2.8, 2.9, 3.05, 3.35, front + 4.1, front + 4.9, TEAL);
    m.box(2.8, 2.9, 3.0, 3.4, front + 4.95, front + 5.2, TEAL);
  });
  m.detail(NEAR_ONLY, () => {
    m.box(1.4, 2.2, 0, 0.8, front + 6.6, front + 7.4, C('#4c86b8'), WHITE);
    m.box(5, 5.9, 0, 0.6, front + 7.3, front + 8.2, PLANK);
  });
  jetty(m, -2.2, 2.2, front + 8, end - 6, 0.06);
  jetty(m, -5, 5, end - 6, end, 0.06);
  railZ(m, front + 9, end - 6, -2.05, 0.06, WHITE, 2.4);
  railZ(m, front + 9, end - 6, 2.05, 0.06, WHITE, 2.4);
  railZ(m, end - 5.8, end - 0.2, -4.8, 0.06);
  railZ(m, end - 5.8, end - 0.2, 4.8, 0.06);
  rail(m, -4.8, 4.8, end - 0.15, 0.06);
  rail(m, -4.8, -2.2, end - 5.85, 0.06);
  rail(m, 2.2, 4.8, end - 5.85, 0.06);
  // The shelter at the end, and lamps on the way out.
  for (const x of [-1.6, 1.6])
    for (const z of [end - 4.4, end - 1.8]) m.cylinder(x, z, 0.1, 0, 2.5, WHITE, 6);
  m.hip(-1.6, 1.6, end - 4.4, end - 1.8, 2.5, 1.1, NAVY, 0.7);
  bench(m, 0, end - 3, 0.06, 1);
  for (const z of [front + 12, front + 22, end - 7]) lamp(m, z === front + 22 ? 1.9 : -1.9, z, 0.06, 3);
  lifebelt(m, 1.7, end - 6.6, 0.06);
}

/** The shore's buildings by their model's name; false for any other. */
export function buildWaterModel(
  name: string,
  m: ModelBuilder,
  W: number,
  D: number,
  r: () => number,
): boolean {
  // Which panes are lit is each window's own chance, drawn as they are built.
  const lit = () => (r() < 0.75 ? 0.6 + r() * 0.4 : 0);
  if (name === 'ferrypier') ferrypier(m, W, D, lit);
  else if (name === 'marina') marina(m, W, D, lit);
  else if (name === 'fishingpier') fishingpier(m, W, D, lit);
  else return false;
  return true;
}

/** Set another model down inside this one, turned to lie across it (its bow to the road). */
function stand(m: ModelBuilder, d: ModelData, x: number, y: number, z: number): void {
  const col = new Color();
  for (let i = 0; i < d.pos.length; i += 9) {
    const p = (k: number): P3 => [
      x + d.pos[i + k * 3 + 2]!,
      y + d.pos[i + k * 3 + 1]!,
      z - d.pos[i + k * 3]!,
    ];
    m.tri(
      p(0),
      p(1),
      p(2),
      d.nrm[i + 2]!,
      d.nrm[i + 1]!,
      -d.nrm[i]!,
      col.setRGB(d.col[i]!, d.col[i + 1]!, d.col[i + 2]!).clone(),
    );
  }
}

// ---------------------------------------------------------------- things drawn as instances

/** What a part takes its colour from, besides its own. */
type Part = 'own' | 'tint' | 'skin' | 'glow';
const PART: Record<Part, number> = { own: 0, tint: 1, skin: 2, glow: 3 };

/** An instanced thing: its triangles, and per vertex which part each belongs to (`aPart`). */
export function instanced(build: (part: (p: Part) => ModelBuilder) => void): BufferGeometry {
  const parts = new Map<Part, ModelBuilder>();
  build((p) => {
    let m = parts.get(p);
    if (!m) parts.set(p, (m = new ModelBuilder()));
    return m;
  });
  const built = [...parts].map(([p, m]) => [PART[p], m.build()] as const);
  const count = built.reduce((n, [, d]) => n + d.pos.length / 3, 0);
  const pos = new Float32Array(count * 3);
  const nrm = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const which = new Float32Array(count);
  let at = 0;
  for (const [p, d] of built) {
    pos.set(d.pos, at * 3);
    nrm.set(d.nrm, at * 3);
    col.set(d.col, at * 3);
    which.fill(p, at, at + d.pos.length / 3);
    at += d.pos.length / 3;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nrm, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aPart', new BufferAttribute(which, 1));
  return g;
}

const TINT = C('#ffffff');
const BODY = C('#ffffff');

/** Half a ferry's length and its beam (m): it is the same at both ends, and leaves a pier the way it came. */
export const FERRY_HALF = 10;
export const FERRY_BEAM = 5.8;

/** The ferry: a little double-ender with a glazed saloon, an open top deck and a wheelhouse in the middle. */
export function ferryBoat(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    const glow = part('glow');
    const b = FERRY_BEAM / 2;
    const ribs: Rib[] = [
      { x: -10, deck: 1.1, foot: 0.5, top: 1.55 },
      { x: -8.6, deck: 2.2, foot: 1.5, top: 1.35 },
      { x: -6, deck: b - 0.1, foot: 2.3, top: 1.2 },
      { x: 0, deck: b, foot: 2.45, top: 1.15 },
      { x: 6, deck: b - 0.1, foot: 2.3, top: 1.2 },
      { x: 8.6, deck: 2.2, foot: 1.5, top: 1.35 },
      { x: 10, deck: 1.1, foot: 0.5, top: 1.55 },
    ];
    hull(m, ribs, -0.7, TEAL, C('#cdb48c'), WHITE);
    // A dark rubbing strake along each side.
    for (const s of [-1, 1]) {
      const z = s * (b + 0.02);
      m.box(-6, 6, 0.78, 0.92, Math.min(z, z + s * 0.12), Math.max(z, z + s * 0.12), DARK);
    }
    // The saloon: white, windows all round, and the top deck on it.
    m.box(-6, 6, 1.15, 3.05, -2.3, 2.3, WHITE);
    glow.box(-5.6, 5.6, 1.85, 2.7, -2.34, 2.34, GLASS);
    glow.box(-6.04, 6.04, 1.85, 2.7, -1.9, 1.9, GLASS);
    for (let x = -4.2; x <= 4.3; x += 1.4)
      for (const s of [-1, 1]) {
        const z = s * 2.36;
        m.box(x - 0.09, x + 0.09, 1.8, 2.75, Math.min(z, z + s * 0.02), Math.max(z, z + s * 0.02), WHITE);
      }
    m.box(-6.5, 6.5, 3.05, 3.2, -2.6, 2.6, WHITE, C('#e3d2ae'));
    // Seats and rails up there, and red lifebelts along the sides.
    for (const x of [-5, -3.8, 3.8, 5]) m.box(x - 0.2, x + 0.2, 3.2, 3.55, -1.8, 1.8, TEAL);
    for (const s of [-1, 1]) {
      const z = s * 2.5;
      m.box(-6.4, 6.4, 3.9, 3.98, z - 0.04, z + 0.04, WHITE);
      for (let x = -6.2; x <= 6.3; x += 2.05) m.box(x - 0.04, x + 0.04, 3.2, 3.9, z - 0.04, z + 0.04, WHITE);
      for (const x of [-2.8, 2.8]) {
        const y = s * 2.56;
        m.box(x - 0.32, x + 0.32, 3.3, 3.82, Math.min(y, y + s * 0.08), Math.max(y, y + s * 0.08), RED);
      }
    }
    for (const x of [-6.4, 6.4]) m.box(x - 0.04, x + 0.04, 3.9, 3.98, -2.5, 2.5, WHITE);
    // A few people out in the air.
    [
      [-5, -1.1, RED],
      [-5, 0.7, YELLOW],
      [-3.8, 1.3, NAVY],
      [3.8, -1.3, WHITE],
      [3.8, 0.2, RED],
      [5, 1.1, NAVY],
      [-2.4, -2, YELLOW],
      [2.2, 2.05, WHITE],
    ].forEach(([x, z, coat], i) => {
      const [px, pz] = [x as number, z as number];
      // (The last two are on their feet at the rail.)
      const y = i > 5 ? 3.95 : 3.5;
      if (i > 5) m.box(px - 0.12, px + 0.12, 3.2, 3.95, pz - 0.16, pz + 0.16, DARK);
      m.box(px - 0.15, px + 0.15, y, y + 0.58, pz - 0.21, pz + 0.21, coat as Color);
      m.box(
        px - 0.11,
        px + 0.11,
        y + 0.6,
        y + 0.88,
        pz - 0.11,
        pz + 0.11,
        i % 3 ? C('#c98f68') : C('#6d4a34'),
      );
    });
    // The wheelhouse amidships (it sees both ways), with a yellow band and a light each side of it.
    m.box(-1.5, 1.5, 3.2, 4.4, -1.25, 1.25, WHITE, TEAL);
    glow.box(-1.54, 1.54, 3.65, 4.2, -1.1, 1.1, GLASS);
    glow.box(-1.35, 1.35, 3.65, 4.2, -1.29, 1.29, GLASS);
    m.box(-1.7, 1.7, 4.4, 4.52, -1.45, 1.45, YELLOW);
    // Its mast, for the white light on top.
    m.box(-0.07, 0.07, 4.52, 5.6, -0.07, 0.07, WHITE);
    // Gates at both ends, where people walk off.
    for (const x of [-7.7, 7.7]) m.box(x - 0.07, x + 0.07, 1.25, 2.2, -1.6, 1.6, YELLOW);
    glow.box(-9.5, -9.2, 1.62, 1.9, -0.15, 0.15, C('#fff1c4'));
    glow.box(9.2, 9.5, 1.62, 1.9, -0.15, 0.15, C('#fff1c4'));
  });
}

/** The floating stage boats lie at: 16 m across, bow to it. Its near side is at −x. */
export function pontoon(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(-3, 3, -0.6, 0.7, -8, 8, C('#8f959b'), PLANK);
    m.box(2.9, 3.25, 0.1, 0.66, -7.6, 7.6, DARK);
    for (let z = -7; z < 7.6; z += 1.3) m.ground(-3, 3, z, z + 0.1, 0.72, PLANK_DARK);
    // Piles that hold it, with white caps, and yellow edges by the gates.
    for (const z of [-7.4, 7.4])
      for (const x of [-2.2, 2.2]) {
        m.cylinder(x, z, 0.3, -12, 3.4, PILE, 7);
        m.cylinder(x, z, 0.36, 3.4, 3.65, WHITE, 7);
      }
    m.box(2.2, 2.9, 0.7, 0.76, -7.6, 7.6, YELLOW);
    for (const z of [-7.2, 7.2]) {
      m.box(-2.6, 2.4, 1.6, 1.7, z - 0.05, z + 0.05, WHITE);
      for (const x of [-2.6, 0, 2.4]) m.box(x - 0.05, x + 0.05, 0.7, 1.65, z - 0.05, z + 0.05, WHITE);
    }
    // Red to one side and green to the other, on the outer piles.
    part('glow').box(1.98, 2.42, 3.65, 4.05, 7.18, 7.62, C('#ff8a7a'));
    part('glow').box(1.98, 2.42, 3.65, 4.05, -7.62, -7.18, C('#8affa0'));
  });
}

/** A gangway one metre long from the pier's end (−x) down to the stage: stretched and tipped to fit. */
export function gangway(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(0, 1, -0.14, 0, -1.3, 1.3, STEEL, PLANK);
    for (const z of [-1.3, 1.3]) {
      m.box(0, 1, 0.95, 1.05, z - 0.05, z + 0.05, WHITE);
      m.box(0, 1, 0.45, 0.52, z - 0.04, z + 0.04, WHITE);
      for (const x of [0.02, 0.27, 0.5, 0.73, 0.98])
        m.box(x - 0.008, x + 0.008, 0, 1, z - 0.05, z + 0.05, WHITE);
    }
  });
}

/** A marina's finger pontoon, one metre long and 2.2 m wide: stretched to fit. */
export function finger(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(0, 1, -0.5, 0.5, -1.1, 1.1, C('#a9adb1'), PLANK);
  });
}

function boatHull(m: ModelBuilder, col: Color): void {
  hull(
    m,
    [
      { x: -3.6, deck: 0.95, foot: 0.6, top: 0.75 },
      { x: -1.5, deck: 1.25, foot: 0.8, top: 0.7 },
      { x: 1, deck: 1.15, foot: 0.65, top: 0.78 },
      { x: 2.8, deck: 0.6, foot: 0.25, top: 0.92 },
      { x: 3.9, deck: 0.03, foot: 0.02, top: 1.05 },
    ],
    -0.5,
    col,
    C('#dcc59a'),
    WHITE,
  );
}

/**
 * A sailing boat, at its moorings with the sail stowed on the boom, or out with everything set and the boom
 * over its right side (`lee` 1) or its left.
 */
export function sailingBoat(set: boolean, lee: 1 | -1): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    const sail = set ? part('tint') : m;
    boatHull(set ? m : part('tint'), set ? WHITE : TINT);
    m.box(-1.2, 1.5, 0.72, 1.25, -0.6, 0.6, WHITE);
    m.box(-1, 1.3, 0.9, 1.12, -0.63, 0.63, GLASS);
    m.cylinder(0.9, 0, 0.07, 0.7, 9.4, C('#d8dde2'), 5);
    if (set) {
      // The boom out to one side, the main and a jib drawing.
      const out = 0.9 * lee;
      sheet(sail, [0.8, 1.8, 0], [0.85, 9.2, 0], [-1.05, 4.9, out * 1.15], BODY);
      sheet(sail, [0.8, 1.8, 0], [-1.05, 4.9, out * 1.15], [-2.8, 1.8, out], BODY);
      sheet(m, [0.9, 1.6, 0], [0.9, 1.75, 0], [-2.85, 1.7, out], C('#d8dde2'));
      sheet(m, [3.8, 1.15, 0], [1, 8.1, 0], [0.9, 1.9, 0.75 * lee], WHITE);
      const p = part('skin');
      // (Sitting out on the high side.)
      const z = lee > 0 ? -0.75 : 0.4;
      p.box(-2.5, -2.1, 1.35, 1.75, z, z + 0.35, BODY);
      m.box(-2.6, -2, 0.75, 1.35, z - 0.1, z + 0.45, NAVY);
    } else {
      m.box(-2.7, 0.9, 1.7, 2.05, -0.17, 0.17, C('#3d6fa8'));
      for (const x of [3.8, -3.6]) sheet(m, [x, 1, -0.012], [0.9, 9.3, 0], [x, 1, 0.012], C('#c9ced3'));
    }
  });
}

/** A motor boat: a raked screen, a cream seat and an outboard. */
export function motorBoat(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    hull(
      part('tint'),
      [
        { x: -2.9, deck: 1.05, foot: 0.8, top: 0.75 },
        { x: -0.5, deck: 1.15, foot: 0.85, top: 0.78 },
        { x: 1.6, deck: 0.85, foot: 0.45, top: 0.88 },
        { x: 3.1, deck: 0.04, foot: 0.02, top: 1.05 },
      ],
      -0.45,
      TINT,
      WHITE,
      WHITE,
    );
    m.box(-2.1, -0.4, 0.78, 1.15, -0.75, 0.75, CREAM);
    m.quad([0.2, 0.8, -0.85], [-0.25, 1.45, -0.7], [-0.25, 1.45, 0.7], [0.2, 0.8, 0.85], GLASS);
    m.quad([0.2, 0.8, 0.85], [-0.25, 1.45, 0.7], [-0.25, 1.45, -0.7], [0.2, 0.8, -0.85], GLASS);
    m.box(-3.4, -2.85, 0.1, 1.25, -0.25, 0.25, DARK);
  });
}

/** A rowing boat with somebody at the oars. */
export function rowingBoat(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    hull(
      part('tint'),
      [
        { x: -1.9, deck: 0.5, foot: 0.3, top: 0.5 },
        { x: -0.4, deck: 0.75, foot: 0.5, top: 0.42 },
        { x: 1, deck: 0.6, foot: 0.35, top: 0.46 },
        { x: 2, deck: 0.03, foot: 0.02, top: 0.62 },
      ],
      -0.3,
      TINT,
      C('#a87f52'),
      WHITE,
    );
    // Rowing: facing the stern, the oars out to both sides.
    m.box(-0.35, 0.05, 0.45, 0.62, -0.3, 0.3, NAVY);
    m.box(-0.2, 0.15, 0.62, 1.2, -0.24, 0.24, RED);
    part('skin').box(-0.14, 0.1, 1.24, 1.52, -0.12, 0.12, BODY);
    m.box(-0.18, 0.14, 1.5, 1.58, -0.17, 0.17, ROPE);
    for (const s of [-1, 1]) {
      const z = (k: number) => s * k;
      const lo = Math.min(z(0.6), z(2.5));
      const hi = Math.max(z(0.6), z(2.5));
      m.box(-0.62, -0.55, 0.42, 0.49, lo, hi, PLANK);
      m.box(-0.75, -0.45, 0.3, 0.5, Math.min(z(2.3), z(2.9)), Math.max(z(2.3), z(2.9)), PLANK);
    }
  });
}

/** A beach parasol, its colour and white by turns, leaning a little. */
export function parasol(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.cylinder(0, 0, 0.05, 0, 2.2, WHITE, 5);
    const tint = part('tint');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = ((i + 1) / 8) * Math.PI * 2;
      const p: P3 = [Math.cos(a) * 1.6, 1.9, Math.sin(a) * 1.6];
      const q: P3 = [Math.cos(b) * 1.6, 1.9, Math.sin(b) * 1.6];
      sheet(i % 2 ? m : tint, p, [0, 2.55, 0], q, i % 2 ? WHITE : TINT);
    }
  });
}

/** Somebody lying on their towel. */
export function sunbather(): BufferGeometry {
  return instanced((part) => {
    part('tint').box(-1.05, 1.05, 0, 0.06, -0.5, 0.5, TINT);
    const skin = part('skin');
    skin.box(-0.85, -0.1, 0.06, 0.24, -0.2, -0.03, BODY);
    skin.box(-0.85, -0.1, 0.06, 0.24, 0.03, 0.2, BODY);
    skin.box(0.12, 0.55, 0.06, 0.29, -0.22, 0.22, BODY);
    skin.box(0.62, 0.86, 0.08, 0.32, -0.12, 0.12, BODY);
    part('own').box(-0.14, 0.14, 0.05, 0.3, -0.23, 0.23, NAVY);
  });
}

/** Somebody sitting up on theirs, under a hat. */
export function sitter(): BufferGeometry {
  return instanced((part) => {
    part('tint').box(-0.95, 0.75, 0, 0.06, -0.45, 0.45, TINT);
    const skin = part('skin');
    skin.box(-0.8, 0.05, 0.06, 0.24, -0.2, -0.03, BODY);
    skin.box(-0.8, 0.05, 0.06, 0.24, 0.03, 0.2, BODY);
    skin.box(0.04, 0.3, 0.3, 0.72, -0.21, 0.21, BODY);
    skin.box(0.06, 0.3, 0.76, 1.02, -0.12, 0.12, BODY);
    const m = part('own');
    m.box(0, 0.32, 0.06, 0.34, -0.23, 0.23, RED);
    m.cylinder(0.18, 0, 0.3, 1, 1.05, ROPE, 8);
    m.cylinder(0.18, 0, 0.15, 1.05, 1.16, ROPE, 7);
  });
}

/** Somebody on their feet in a swimming costume. */
export function bather(): BufferGeometry {
  return instanced((part) => {
    const skin = part('skin');
    skin.box(-0.1, 0.1, 0, 0.75, -0.17, -0.02, BODY);
    skin.box(-0.1, 0.1, 0, 0.75, 0.02, 0.17, BODY);
    skin.box(-0.11, 0.11, 1.1, 1.42, -0.2, 0.2, BODY);
    skin.box(-0.07, 0.07, 0.75, 1.4, -0.3, -0.21, BODY);
    skin.box(-0.07, 0.07, 0.75, 1.4, 0.21, 0.3, BODY);
    skin.box(-0.11, 0.11, 1.46, 1.72, -0.11, 0.11, BODY);
    part('tint').box(-0.12, 0.12, 0.72, 1.14, -0.19, 0.19, TINT);
    part('own').box(-0.13, 0.1, 1.6, 1.77, -0.125, 0.125, C('#5a4030'));
  });
}

/** A swimmer from the shoulders up; one in three has a rubber ring (drawn as its own). */
export function swimmer(ring: boolean): BufferGeometry {
  return instanced((part) => {
    const skin = part('skin');
    skin.box(-0.14, 0.14, -0.3, ring ? 0.35 : 0.1, -0.2, 0.2, BODY);
    skin.box(-0.1, 0.16, ring ? 0.4 : 0.14, ring ? 0.68 : 0.42, -0.12, 0.12, BODY);
    if (ring) {
      const m = part('tint');
      const white = part('own');
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const x = Math.cos(a) * 0.5;
        const z = Math.sin(a) * 0.5;
        (i % 2 ? white : m).box(x - 0.17, x + 0.17, -0.05, 0.22, z - 0.17, z + 0.17, i % 2 ? WHITE : TINT);
      }
    } else {
      part('tint').box(-0.12, 0.14, 0.32, 0.48, -0.14, 0.14, TINT);
      skin.box(0.1, 0.72, -0.08, 0.05, -0.34, -0.22, BODY);
      skin.box(0.1, 0.72, -0.08, 0.05, 0.22, 0.34, BODY);
    }
  });
}

/** A beach hut, its boards in its own colour, white gable and door; its door is at −x. */
export function beachHut(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    const wall = part('tint');
    m.box(-1.5, 1.35, -1, 0.22, -1.15, 1.15, PLANK_DARK, PLANK);
    wall.box(-1.1, 1.3, 0.22, 2.2, -1.05, 1.05, TINT);
    // The gable end takes the same colour; the roof is white and oversails it.
    wall.tri([-1.1, 2.2, -1.05], [-1.1, 2.2, 1.05], [-1.1, 3.15, 0], -1, 0, 0, TINT);
    wall.tri([1.3, 2.2, 1.05], [1.3, 2.2, -1.05], [1.3, 3.15, 0], 1, 0, 0, TINT);
    for (const s of [1, -1]) {
      const a: P3 = [-1.45, 2.02, s * 1.25];
      const b: P3 = [1.5, 2.02, s * 1.25];
      const c: P3 = [1.5, 3.25, 0];
      const d: P3 = [-1.45, 3.25, 0];
      if (s > 0) m.quad(a, b, c, d, WHITE);
      else m.quad(b, a, d, c, WHITE);
    }
    m.box(-1.14, -1.1, 0.24, 1.95, -0.45, 0.45, WHITE);
    m.box(-1.17, -1.13, 0.4, 1.8, -0.32, 0.32, C('#d9e6ee'));
    m.box(-1.2, -1.14, 1, 1.1, 0.22, 0.3, DARK);
  });
}

/** The lifeguard's chair: high, white and red, looking out to sea (+x), with the flag's pole (its flag is `beachFlag`). */
export function lifeguard(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    for (const x of [-0.8, 0.8])
      for (const z of [-0.7, 0.7]) m.box(x - 0.08, x + 0.08, 0, 2.2, z - 0.08, z + 0.08, WHITE);
    m.box(-1, 1, 2.2, 2.35, -0.9, 0.9, WHITE);
    m.box(-0.9, -0.75, 2.35, 3.7, -0.8, 0.8, RED);
    m.box(-0.8, 0.1, 2.75, 2.85, -0.7, 0.7, RED);
    for (const z of [-0.85, 0.85]) m.box(-0.95, 0.5, 3.95, 4.05, z - 0.05, z + 0.05, WHITE);
    m.quad([-1.1, 4.25, -1], [-1.1, 4.25, 1], [0.9, 4, 1], [0.9, 4, -1], RED);
    m.quad([0.9, 3.98, -1], [0.9, 3.98, 1], [-1.1, 4.23, 1], [-1.1, 4.23, -1], WHITE);
    for (const z of [-0.9, 0.9]) m.box(-1, -0.9, 2.35, 4.2, z - 0.05, z + 0.05, WHITE);
    for (let k = 0; k < 5; k++) m.box(0.78, 0.92, 0.3 + k * 0.4, 0.38 + k * 0.4, -0.6, 0.6, WHITE);
    m.box(-0.5, -0.2, 2.85, 3.35, -0.2, 0.2, YELLOW);
    part('skin').box(-0.47, -0.23, 3.4, 3.66, -0.12, 0.12, BODY);
    m.cylinder(-1.4, 1.5, 0.06, 0, 5.4, WHITE, 5);
  });
}

/** Its flag, on the pole's own place, in the instance's colour. */
export function beachFlag(): BufferGeometry {
  return instanced((part) => {
    part('tint').box(-1.4, 0.2, 4.4, 5.3, 1.47, 1.53, TINT);
  });
}

/** An angler with a long rod out over the rail (+x), and a bucket nobody has looked in for a while. */
export function angler(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(-0.12, 0.12, 0, 0.82, -0.18, 0.18, C('#4d5a45'));
    part('tint').box(-0.15, 0.15, 0.82, 1.42, -0.22, 0.22, TINT);
    part('skin').box(-0.11, 0.11, 1.44, 1.7, -0.11, 0.11, BODY);
    m.cylinder(0, 0, 0.24, 1.66, 1.71, C('#6d7a4e'), 7);
    m.cylinder(0, 0, 0.13, 1.71, 1.86, C('#6d7a4e'), 6);
    const tip: P3 = [3.4, 3, 0];
    sheet(m, [0.2, 1.05, -0.03], tip, [0.2, 1.05, 0.03], PLANK_DARK);
    sheet(m, [0.2, 1.02, 0], tip, [0.2, 1.09, 0], PLANK_DARK);
    sheet(m, tip, [3.55, -1.2, 0.012], [3.55, -1.2, -0.012], C('#e8eef2'));
    m.cylinder(-0.6, 0.3, 0.17, 0, 0.32, C('#4c86b8'), 7);
  });
}

/** Somebody waiting for the boat, in a coat, some with a bag. */
export function passenger(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(-0.12, 0.12, 0, 0.85, -0.17, 0.17, C('#3a3f4a'));
    part('tint').box(-0.15, 0.15, 0.85, 1.45, -0.22, 0.22, TINT);
    part('skin').box(-0.11, 0.11, 1.47, 1.75, -0.11, 0.11, BODY);
    m.box(-0.13, 0.08, 1.64, 1.79, -0.125, 0.125, C('#5a4030'));
    m.box(-0.1, 0.1, 0.45, 0.8, 0.24, 0.42, C('#8a5a3c'));
  });
}

/** A duck: brown, green-headed or white, as its colour says. */
export function duck(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    m.box(-0.34, 0.26, -0.02, 0.2, -0.17, 0.17, C('#8a6f52'));
    m.box(-0.5, -0.3, 0.12, 0.28, -0.08, 0.08, C('#6d5540'));
    m.box(-0.26, 0.14, 0.18, 0.27, -0.19, 0.19, C('#a68a69'));
    part('tint').box(0.18, 0.4, 0.16, 0.5, -0.09, 0.09, TINT);
    m.box(0.4, 0.55, 0.32, 0.39, -0.06, 0.06, YELLOW);
  });
}

/** A sandcastle, for the little ones. */
export function sandcastle(): BufferGeometry {
  return instanced((part) => {
    const m = part('own');
    const s = C('#d9bf80');
    m.box(-0.5, 0.5, 0, 0.3, -0.5, 0.5, s);
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) m.frustum(x, z, 0.2, 0.15, 0, 0.55, s, 6);
    m.frustum(0, 0, 0.26, 0.18, 0.3, 0.8, s, 7);
    part('tint').box(0, 0.24, 0.95, 1.12, -0.01, 0.01, TINT);
    m.box(-0.015, 0.015, 0.8, 1.12, -0.015, 0.015, WHITE);
  });
}
