import { cos, hypot, sin } from '../maths';
import type { Role } from '../roles';
import {
  box,
  cap,
  lathe,
  loft,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  sweep,
  type P2,
  type Tris,
  type V3,
} from './geometry';
import { ribbon, windowInto } from './openings';
import { count, pick, piece, size, yes, type Maker } from './piece';
import { CORNERS, WALL_SKINS, WHICH, outline, pitch } from './walls';

/**
 * Roofs. From above a roof is most of what you see of a building, so none is a plain slab: they have
 * thickness and eaves, and their tiles lie in broad courses, each one's edge standing over the next, which
 * draws lines of light and shade across them for 4 triangles a course.
 */

/** How far a course's lower edge stands over the one below (m). */
const LAP = 0.13;
/** A roof's thickness (m). */
const THICK = 0.24;

/** The way up one side of a roof, from the eave to the ridge, as [x, y] of its underside. */
function side(half: number, rise: number, eave: number, flared: boolean): P2[] {
  const p = pitch(half, rise, flared);
  const [a, b] = [p[0]!, p[1]!];
  const k = (b[1] - a[1]) / (a[0] - b[0]);
  return [[half + eave, -eave * k], ...(flared ? [p[1]!] : []), [0, rise]];
}

const heightAt = (line: P2[], x: number): number => {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    if (x <= a[0] + 1e-9 && x >= b[0] - 1e-9)
      return a[1] + ((b[1] - a[1]) * (a[0] - x)) / Math.max(1e-9, a[0] - b[0]);
  }
  return line[line.length - 1]![1];
};

/** The top of a tiled slope: its underside raised, in `n` lapping courses. */
function tiled(line: P2[], n: number): P2[] {
  const X = line[0]![0];
  const knee = line.length > 2 ? line[1]![0] : null;
  // Course edges, the knee of a flared roof always one of them.
  const stops: number[] = [X];
  const spread = (from: number, to: number, k: number) => {
    for (let i = 1; i <= k; i++) stops.push(from + ((to - from) * i) / k);
  };
  if (n < 1) return line.map(([x, y]) => [x, y + THICK]);
  if (knee === null) spread(X, 0, n);
  else {
    const low = Math.max(1, Math.round((n * (X - knee)) / X));
    spread(X, knee, low);
    spread(knee, 0, Math.max(1, n - low));
  }
  const out: P2[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    out.push([stops[i]!, heightAt(line, stops[i]!) + THICK + LAP]);
    out.push([stops[i + 1]!, heightAt(line, stops[i + 1]!) + THICK]);
  }
  return out;
}

const mirror = (p: P2[]): P2[] => p.map(([x, y]) => [-x, y] as P2).reverse();

export const gableRoof = piece({
  id: 'gable_roof',
  name: 'Pitched roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 6, 1, 24),
    d: size('Depth of the walls', 6, 1, 32),
    rise: size('Rise', 2.5, 0.5, 8),
    eave: size('Eaves', 0.5, 0, 2, 0.05),
    verge: size('Ends stand out', 0.4, 0, 2, 0.05),
    courses: count('Tile courses', 3, 0, 8),
    flared: yes('Flared', false),
    boards: pick('End boards', ['none', 'trim', 'wood', 'accent', 'wall_alt'], 'trim'),
    ridge: pick('Ridge', ['none', 'roof', 'trim', 'metal'], 'roof'),
  },
  build(o, m) {
    const line = side(o.w / 2, o.rise, o.eave, o.flared);
    const top = tiled(line, o.courses);
    const z = o.d / 2 + o.verge;
    m.part('roof', 'roof', (t) => prismZ(t, bothSides(top, line), -z, z));
    if (o.boards !== 'none') {
      // Under the tiles, as a real one is, its back against the roof's own end.
      const over = line.map(([x, y]) => [x, y + THICK - 0.02] as P2);
      // Two parts, front and back: a long thin one each, which the game leaves out of the skyline.
      m.part('barge_board', o.boards as Role, (t) =>
        prismZ(t, bothSides(over, line), -z - 0.16, -z, { open: 'end' }),
      );
      m.part('barge_board', o.boards as Role, (t) =>
        prismZ(t, bothSides(over, line), z, z + 0.16, { open: 'start' }),
      );
    }
    if (o.ridge !== 'none') {
      const k = (o.rise - heightAt(line, 0.3)) / 0.3;
      const y = o.rise + THICK;
      m.part('ridge', o.ridge as Role, (t) =>
        prismZ(
          t,
          [
            [0.3, y - 0.3 * k + 0.06],
            [0, y + 0.2],
            [-0.3, y - 0.3 * k + 0.06],
          ],
          -z - 0.2,
          z + 0.2,
        ),
      );
    }
  },
});

/** Adds a point unless it repeats the one before. */
const join = (list: P2[], p: P2): P2[] => {
  const q = list[list.length - 1];
  if (!q || hypot(q[0] - p[0], q[1] - p[1]) > 1e-6) list.push(p);
  return list;
};

/** An outline without a point given twice running. */
const once = (p: P2[]): P2[] => p.reduce(join, []);

/** A roof's outline from its right side: the top up to the ridge and down again, then back underneath. */
const bothSides = (over: P2[], under: P2[]): P2[] =>
  once([...over, ...mirror(over), ...under.map(([x, y]) => [-x, y] as P2), ...[...under].reverse()]);

/** A roof that slopes in from every side: hipped, flared like a bell, or a steep mansard with a flat top. */
export const hipRoof = piece({
  id: 'hip_roof',
  name: 'Hipped roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 6, 1, 32),
    d: size('Depth of the walls', 6, 1, 32),
    corner: pick('Corners', CORNERS, 'square'),
    which: pick('Which corners', WHICH, 'all'),
    r: size('Corner size', 1.5, 0.25, 6),
    style: pick('Style', ['hip', 'bell', 'mansard'], 'hip'),
    rise: size('Rise', 2, 0.5, 8),
    eave: size('Eaves', 0.5, 0, 2, 0.05),
    courses: count('Tile courses', 3, 1, 8),
    lean: size('Mansard leans in', 1, 0.25, 4),
  },
  build(o, m) {
    const line = outline(o);
    const inward = o.style === 'mansard' ? o.lean : Math.min(o.w, o.d) / 2;
    const flared = o.style === 'bell';
    // Measured from the point it leans in to, as a pitched roof's side is from its ridge.
    const under = side(inward, o.rise, o.eave, flared).map(([x, y]) => [x - inward, y] as P2);
    const base = under[0]![1];
    const top = tiled(
      under.map(([x, y]) => [x + inward, y] as P2),
      o.courses,
    ).map(([x, y]) => [x - inward, y - base] as P2);
    m.part('roof', 'roof', (t) => {
      const prof = once([[0, 0], [o.eave, 0], ...top]);
      if (o.style === 'mansard') return sweep(t, line, prof);
      // Every point of the walls' outline climbs to the nearest point of the ridge.
      const [rx, rz] = [Math.max(0, (o.w - o.d) / 2), Math.max(0, (o.d - o.w) / 2)];
      const p = plan(line);
      loft(
        t,
        prof.map(([by, y]) =>
          (by >= 0 ? offset(p, by) : p).map(([x, z]) => {
            const k = by >= 0 ? 0 : -by / inward;
            const to = [Math.min(rx, Math.max(-rx, x)), Math.min(rz, Math.max(-rz, z))] as const;
            return [x + (to[0] - x) * k, y, z + (to[1] - z) * k] as V3;
          }),
        ),
      );
    });
    if (o.style === 'mansard') {
      const [by, y] = top[top.length - 1]!;
      m.part('roof_deck', 'paving', (t) =>
        cap(
          t,
          offset(plan(line), by).map(([x, z]) => [x, y, z] as V3),
          [0, 1, 0],
        ),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    prismY(t, outline(o as never), -2, 0.001);
    return t;
  },
});

/** A single slope: over a garage, a lean-to, a bay of a factory. High at the back. */
export const leanRoof = piece({
  id: 'lean_roof',
  name: 'Lean-to roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 3, 1, 24),
    d: size('Depth of the walls', 3, 1, 16),
    rise: size('Rise', 1, 0.25, 6),
    eave: size('Eaves', 0.35, 0, 2, 0.05),
    courses: count('Tile courses', 2, 0, 8),
    gables: pick('Side walls', ['none', ...WALL_SKINS], 'wall'),
  },
  build(o, m) {
    const line = side(o.d, o.rise, o.eave, false);
    const top = tiled(line, o.courses);
    const z = (x: number) => o.d / 2 - x;
    const x = o.w / 2;
    m.part('roof', 'roof', (t) =>
      prismX(
        t,
        [...top, ...line.slice().reverse()].map(([a, y]) => [z(a), y] as P2),
        -x - Math.min(o.eave, 0.25),
        x + Math.min(o.eave, 0.25),
      ),
    );
    if (o.gables !== 'none')
      m.part('gable', o.gables as Role, (t) =>
        prismX(
          t,
          [
            [-o.d / 2, 0],
            [o.d / 2, 0],
            [o.d / 2, o.rise],
          ],
          -x,
          x,
        ),
      );
  },
});

/** A witch's hat for a round or eight-sided tower. */
export const coneRoof = piece({
  id: 'cone_roof',
  name: 'Tower roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius of the tower', 1.5, 0.5, 8),
    rise: size('Rise', 3, 0.5, 12),
    eave: size('Eaves', 0.35, 0, 2, 0.05),
    courses: count('Tile courses', 3, 1, 6),
    sides: count('Sides', 8, 4, 12),
    flared: yes('Flared', true),
    finial: pick('On the tip', ['none', 'accent', 'metal', 'sign', 'trim'], 'accent'),
    skin: pick('Colour', ['roof', 'metal', 'accent', 'wood', 'trim'], 'roof'),
  },
  build(o, m) {
    const under = side(o.r, o.rise, o.eave, o.flared);
    const base = under[0]![1];
    const top = tiled(under, o.courses).map(([x, y]) => [x, y - base] as P2);
    m.part('roof', o.skin, (t) => {
      lathe(t, once([[o.r, 0], [o.r + o.eave, 0], ...top]), o.sides);
    });
    if (o.finial === 'none') return;
    const y = top[top.length - 1]![1] - 0.25;
    m.part('finial', o.finial, (t) =>
      lathe(
        t,
        [
          [0.11, y],
          [0.11, y + 0.4],
          [0.27, y + 0.68],
          [0, y + 1.05],
        ],
        4,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    lathe(
      t,
      [
        [0, -2],
        [o.r as number, -2],
        [o.r as number, 0],
        [0, 0],
      ],
      o.sides as number,
    );
    // The tip's foot is sunk in the roof itself.
    lathe(
      t,
      [
        [0, 0],
        [0.2, 0],
        [0.2, (o.rise as number) + 1],
        [0, (o.rise as number) + 1],
      ],
      4,
    );
    return t;
  },
});

/** A dome in flat facets. */
export const dome = piece({
  id: 'dome',
  name: 'Dome',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 2, 0.5, 12),
    h: size('Height', 2, 0.5, 12),
    sides: count('Sides', 10, 6, 16),
    skin: pick('Colour', ['roof', 'metal', 'trim', 'accent', 'wall', 'sign', 'awning'], 'roof'),
  },
  build(o, m) {
    m.part('dome', o.skin, (t) => {
      const prof: P2[] = [];
      const n = o.r > 3 ? 4 : 3;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * (Math.PI / 2);
        prof.push([i === n ? 0 : o.r * cos(a), o.h * sin(a)]);
      }
      lathe(t, prof, o.sides);
    });
  },
});

/** Factory teeth: each a slope with a wall of glass on its −x side, lit from inside at night. */
export const sawRoof = piece({
  id: 'saw_roof',
  name: 'Saw-tooth roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 12, 3, 32),
    d: size('Depth of the walls', 12, 3, 32),
    teeth: count('Teeth', 3, 1, 8),
    rise: size('Rise', 3, 1, 6),
    skin: pick('Walls', WALL_SKINS, 'wall'),
    courses: count('Sheet courses', 2, 0, 5),
    boards: pick('End boards', ['none', 'trim', 'metal', 'accent', 'wall_alt'], 'trim'),
  },
  build(o, m) {
    const p = o.w / o.teeth;
    const low = 0.3;
    const left = (k: number) => -o.w / 2 + k * p;
    const z = o.d / 2;
    const zig: P2[] = [
      [-o.w / 2, 0],
      [o.w / 2, 0],
    ];
    for (let k = o.teeth - 1; k >= 0; k--) zig.push([left(k) + p, low], [left(k), o.rise]);
    // Every valley is met twice, by the slope into it and the glass wall up from it: once is enough.
    m.part('saw_wall', o.skin, (t) => prismZ(t, once(zig), -z, z));
    const line: P2[] = [
      [p, low],
      [0, o.rise],
    ];
    const top = tiled(line, o.courses);
    const lip = 0.35;
    const slope = (o.rise - low) / p;
    for (let k = 0; k < o.teeth; k++) {
      const x0 = left(k);
      const over: P2[] = [
        ...top.slice(0, -1),
        [-lip, o.rise + THICK + lip * slope * 0.4],
        [-lip, o.rise + lip * slope * 0.4],
        [0, o.rise],
        [p, low],
      ];
      const v = 0.12;
      m.part('roof', 'roof', (t) =>
        prismZ(
          t,
          over.map(([x, y]) => [x + x0, y] as P2),
          -z - v,
          z + v,
        ),
      );
      if (o.boards !== 'none') {
        const board: P2[] = [
          [p, low],
          [p, low + THICK + LAP + 0.06],
          [-lip - 0.06, o.rise + THICK + lip * slope * 0.4 + 0.08],
          [-lip - 0.06, o.rise - 0.1],
          [0, o.rise - 0.1],
        ];
        const at = board.map(([x, y]) => [x + x0, y] as P2);
        m.part('barge_board', o.boards as Role, (t) => prismZ(t, at, -z - v - 0.14, -z - v));
        m.part('barge_board', o.boards as Role, (t) => prismZ(t, at, z + v, z + v + 0.14));
      }
      const h = o.rise - low - 0.35;
      if (h < 0.75) continue;
      m.at({ at: [x0, low + 0.1, 0], turn: 2 }, () =>
        ribbon.build(
          {
            w: o.d - 0.6,
            h,
            runs: Math.max(1, Math.round((o.d - 0.6) / 3.6)),
            bars: 'none',
            frame: 'thin',
            role: 'glass',
          },
          m,
        ),
      );
    }
  },
});

/** A window standing up out of a slope, under a little roof of its own. Its back runs into the roof. */
export const dormer = piece({
  id: 'dormer',
  name: 'Dormer',
  shelf: 'roofs',
  sits: 'slope',
  params: {
    w: size('Width', 1.75, 1, 6),
    h: size('Height of the walls', 1.25, 0.75, 4),
    d: size('Runs back', 2, 0.5, 6),
    style: pick('Roof', ['gable', 'lean', 'flat'], 'gable'),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'roof'], 'wall'),
    top: pick('Window head', ['square', 'arch', 'round'], 'square'),
  },
  build(o, m) {
    dormerInto(m, o);
  },
  host(o) {
    // A slope steep enough that everything open at the back is inside it.
    const [w, h, d] = [o.w as number, o.h as number, o.d as number];
    const t: Tris = [];
    prismX(
      t,
      [
        [-2, -4],
        [d + 4, -4],
        [d + 4, h + w + 3],
        [d - 0.05, h + w + 3],
        [d - 0.05, 0],
        [-2, 0],
      ],
      -w,
      w,
    );
    return t;
  },
});

function dormerInto(
  m: Maker,
  o: { w: number; h: number; d: number; style: string; skin: Role; top: string },
): void {
  const x = o.w / 2;
  const rise = o.style === 'gable' ? o.w * 0.42 : 0;
  const face: P2[] = [[-x, 0], [x, 0], [x, o.h], ...(rise ? ([[0, o.h + rise]] as P2[]) : []), [-x, o.h]];
  m.part('dormer', o.skin, (t) =>
    prismZ(t, face, 0, o.d, { open: 'end', skip: (a, b) => a[1] === 0 && b[1] === 0 }),
  );
  m.part('dormer_roof', o.style === 'flat' ? 'trim' : 'roof', (t) => {
    const e = 0.2;
    if (o.style === 'gable') {
      const k = rise / x;
      const y = o.h - e * k;
      prismZ(
        t,
        [
          [x + e, y],
          [x + e, y + 0.2],
          [0, o.h + rise + 0.22],
          [-x - e, y + 0.2],
          [-x - e, y],
          [0, o.h + rise],
        ],
        -e,
        o.d,
        { open: 'end' },
      );
    } else {
      const back = o.style === 'lean' ? 0.45 : 0;
      prismX(
        t,
        [
          [-e, o.h],
          [o.d, o.h],
          [o.d, o.h + 0.2 + back],
          [-e, o.h + 0.2],
        ],
        -x - e,
        x + e,
        { skip: ([a], [b]) => a === o.d && b === o.d },
      );
    }
  });
  m.at({ at: [0, 0.15, 0] }, () =>
    windowInto(m, {
      w: o.w - 0.4,
      h: o.h - 0.2,
      top: o.top,
      frame: 'splayed',
      bars: 'none',
      sill: false,
      shutters: false,
    }),
  );
}

/** A brick chimney with a corbelled head and pots. A house's: it gives no smoke. */
export const chimney = piece({
  id: 'chimney',
  name: 'Chimney',
  shelf: 'roofs',
  sits: 'slope',
  params: {
    w: size('Width', 0.75, 0.5, 2),
    d: size('Depth', 0.75, 0.5, 2),
    h: size('Height', 3, 1, 14),
    pots: count('Pots', 1, 0, 3),
    skin: pick('Colour', WALL_SKINS, 'accent'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const lid = 0.35;
    m.part('chimney', o.skin, (t) => {
      box(t, -x, x, 0, o.h - lid, -z, z, ['y+', 'y-']);
      sweep(t, outline({ w: o.w, d: o.d, corner: 'square', which: 'all', r: 0 }), [
        [0, o.h - lid],
        [0.14, o.h - lid + 0.14],
        [0.14, o.h],
      ]);
      box(t, -x - 0.14, x + 0.14, 0, o.h, -z - 0.14, z + 0.14, ['x-', 'x+', 'z-', 'z+', 'y-']);
    });
    m.stay(() => {
      for (let k = 0; k < o.pots; k++) {
        const at = ((k + 0.5) / o.pots - 0.5) * o.w;
        m.part('chimney_pot', 'metal', (t) =>
          lathe(
            t,
            [
              [0.19, o.h],
              [0.15, o.h + 0.45],
              [0, o.h + 0.45],
            ],
            4,
            at,
            0,
          ),
        );
      }
    });
  },
});
