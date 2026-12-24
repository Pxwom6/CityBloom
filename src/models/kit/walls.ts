import type { Role } from '../roles';
import {
  box,
  cap,
  offset,
  plan,
  prismY,
  prismZ,
  rect,
  softRect,
  sweep,
  tri,
  type Corners,
  type P2,
  type Tris,
  type V3,
} from './geometry';
import { count, pick, piece, size, yes, type Maker } from './piece';

/** Walls and what dresses them: blocks, gables, plinths, bands, cornices, piers, parapets. */

export const CORNERS = ['square', 'cut', 'round'] as const;
export const WHICH = ['all', 'front', 'back', 'left', 'right', 'front-left', 'front-right'] as const;
/** The colours a wall-like surface may wear. */
export const WALL_SKINS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood'] as const;

const shape = {
  w: size('Width', 6, 1, 32),
  d: size('Depth', 6, 1, 32),
  corner: pick('Corners', CORNERS, 'square'),
  which: pick('Which corners', WHICH, 'all'),
  r: size('Corner size', 1.5, 0.25, 6),
} as const;

/** How many flats a rounded corner has: enough to read as round, few enough to stay a toy. */
const flats = (r: number) => (r <= 2.25 ? 2 : r <= 4 ? 3 : 4);

export function outline(o: { w: number; d: number; corner: string; which: string; r: number }): P2[] {
  if (o.corner === 'square') return rect(o.w, o.d);
  return softRect(o.w, o.d, o.r, o.corner === 'cut' ? 1 : flats(o.r), o.which as Corners);
}

const solid = (o: { w: number; d: number; corner: string; which: string; r: number }) => {
  const t: number[] = [];
  prismY(t, outline(o), -2, 4);
  return t;
};

/** A straight run of storeys: the body of nearly every building. */
export const block = piece({
  id: 'block',
  name: 'Wall block',
  shelf: 'walls',
  sits: 'ground',
  params: {
    ...shape,
    h: size('Height', 3, 0.25, 90),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    top: pick('On top', ['wall', 'paving', 'metal', 'grass', 'wood'], 'wall'),
  },
  build(o, m) {
    const bare = o.top === 'wall';
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      if (o.corner === 'square') box(t, -o.w / 2, o.w / 2, 0, o.h, -o.d / 2, o.d / 2, bare ? [] : ['y+']);
      else prismY(t, outline(o), 0, o.h, bare ? {} : { open: 'end' });
    });
    // A flat roof or a terrace: the same face, in a colour of its own.
    if (!bare)
      m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top as Role, (t) =>
        cap(
          t,
          outline(o).map(([x, z]): V3 => [x, o.h, z]),
          [0, 1, 0],
        ),
      );
  },
});

/** The profile a pitched roof follows, from the wall's top corner to its ridge: straight, or flared. */
export function pitch(half: number, rise: number, flared: boolean): P2[] {
  return flared
    ? [
        [half, 0],
        [half * 0.62, rise * 0.27],
        [0, rise],
      ]
    : [
        [half, 0],
        [0, rise],
      ];
}

/** The gable's outline: both sides of the pitch. */
export function gableLine(w: number, rise: number, flared: boolean): P2[] {
  const side = pitch(w / 2, rise, flared);
  return [
    ...side,
    ...side
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as P2),
  ];
}

/** The three-cornered wall under a pitched roof. */
export const gable = piece({
  id: 'gable',
  name: 'Gable wall',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 6, 1, 24),
    d: size('Depth', 6, 0.25, 32),
    rise: size('Rise', 2.5, 0.5, 8),
    flared: yes('Flared', false),
    skin: pick('Colour', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    m.part('gable', o.skin, (t) => prismZ(t, gableLine(o.w, o.rise, o.flared), -o.d / 2, o.d / 2));
  },
});

/** A front that climbs in steps to a flat top, each step under a pale coping. */
export const stepGable = piece({
  id: 'step_gable',
  name: 'Stepped gable',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 7, 3, 16),
    h: size('Height', 2.5, 1, 6),
    steps: count('Steps', 3, 2, 5),
    d: size('Thickness', 0.5, 0.25, 1),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    coping: pick('Coping', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const step = o.h / o.steps;
    const top = o.w * 0.28;
    const lid = 0.18;
    const half = (k: number) => (o.w - ((o.w - top) * k) / (o.steps - 1)) / 2;
    // All the steps in one part: whole, they are tall enough to stay on the skyline.
    m.part('gable', o.skin, (t) => {
      for (let k = 0; k < o.steps; k++)
        box(t, -half(k), half(k), k * step, (k + 1) * step - lid, -o.d / 2, o.d / 2, ['y-', 'y+']);
    });
    m.part('coping', o.coping, (t) => {
      const [y, z] = [(k: number) => (k + 1) * step, o.d / 2 + 0.12];
      for (let k = 0; k < o.steps; k++) box(t, -half(k) - 0.12, half(k) + 0.12, y(k) - lid, y(k), -z, z);
    });
  },
});

/** What runs round a block: its foot, the line between storeys, the cornice under its roof. */
export const band = piece({
  id: 'band',
  name: 'Band',
  shelf: 'walls',
  sits: 'top',
  params: {
    ...shape,
    style: pick('Style', ['plinth', 'line', 'cornice', 'crown'], 'line'),
    h: size('Height', 0.3, 0.1, 2, 0.05),
    out: size('Stands out', 0.15, 0.05, 1, 0.05),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const { h, out } = o;
    const prof: P2[] =
      o.style === 'plinth'
        ? [
            [out, 0],
            [out, h - out],
            [0, h],
          ]
        : o.style === 'line'
          ? [
              [0, 0],
              [out, 0],
              [out, h - out * 0.6],
              [0, h],
            ]
          : o.style === 'cornice'
            ? [
                [0, 0],
                [out, h * 0.55],
                [out, h],
                [0, h],
              ]
            : [
                [0, 0],
                [out * 0.45, h * 0.18],
                [out * 0.45, h * 0.42],
                [out, h * 0.62],
                [out, h],
                [0, h],
              ];
    m.part(o.style === 'plinth' ? 'plinth' : 'cornice', o.skin, (t) => sweep(t, outline(o), prof));
  },
  host(o) {
    const t = solid(o);
    if (o.style === 'plinth') box(t, -99, 99, -2, 0, -99, 99);
    return t;
  },
});

/** The low wall round a flat roof, with its coping, and the roof's own floor. */
export const parapet = piece({
  id: 'parapet',
  name: 'Flat roof and parapet',
  shelf: 'roofs',
  sits: 'top',
  params: {
    ...shape,
    h: size('Height', 0.75, 0.25, 2),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    coping: pick('Coping', WALL_SKINS, 'trim'),
    floor: pick('Floor', ['paving', 'metal', 'grass', 'wood', 'none'], 'paving'),
  },
  build(o, m) {
    const line = outline(o);
    const lid = 0.2;
    const lip = 0.12;
    const thick = 0.3;
    m.part('parapet', o.skin, (t) => {
      sweep(t, line, [
        [0, 0],
        [0, o.h - lid],
      ]);
      sweep(t, line, [
        [-thick, o.h - lid],
        [-thick, 0],
      ]);
    });
    m.part('coping', o.coping, (t) =>
      sweep(
        t,
        line,
        [
          [lip, o.h - lid],
          [lip, o.h],
          [-thick - lip, o.h],
          [-thick - lip, o.h - lid],
        ],
        { ring: true },
      ),
    );
    if (o.floor !== 'none')
      m.part(o.floor === 'grass' ? 'roof_garden' : 'roof_deck', o.floor as Role, (t) => {
        prismY(t, offset(plan(line), -thick), 0, 0.06, { open: 'start' });
      });
  },
});

/** Clipped greenery round the edge of a roof or a terrace. */
export const greenEdge = piece({
  id: 'green_edge',
  name: 'Roof hedge',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    ...shape,
    h: size('Height', 0.75, 0.25, 2),
    wide: size('Thickness', 0.75, 0.25, 2),
    from: size('In from the edge', 0.25, 0, 3, 0.05),
  },
  build(o, m) {
    // However far in it is set, the ring keeps a middle to go round.
    const room = Math.min(o.w, o.d) / 2 - 0.1;
    const wide = Math.min(o.wide, room - 0.1);
    const from = Math.min(o.from, room - wide);
    m.part('roof_hedge', 'hedge', (t) =>
      sweep(t, outline(o), [
        [-from, 0],
        [-from - wide * 0.15, o.h],
        [-from - wide * 0.85, o.h],
        [-from - wide, 0],
      ]),
    );
  },
});

/** An upright strip standing out of a wall: a row of them gives a flat front its depth. */
export const pier = piece({
  id: 'pier',
  name: 'Pier',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 0.75, 0.25, 4),
    h: size('Height', 3, 0.5, 90),
    out: size('Stands out', 0.25, 0.05, 2, 0.05),
    top: pick('Top', ['sloped', 'flat', 'between'], 'sloped'),
    skin: pick('Colour', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    pierInto(m, o.w, o.h, o.out, o.top, o.skin);
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 199, 0, 2);
    box(t, -99, 99, -2, 0, -99, 99);
    if (o.top === 'between') box(t, -99, 99, o.h as number, 199, -99, 99);
    return t;
  },
});

/** `between` runs from a ledge to a cornice: its ends are never seen, so they aren't made. */
export function pierInto(
  m: Maker,
  w: number,
  h: number,
  out: number,
  top: 'sloped' | 'flat' | 'between',
  skin: Role,
): void {
  m.part('pier', skin, (t) => {
    const x = w / 2;
    if (top === 'between') return box(t, -x, x, 0, h, -out, 0, ['z+', 'y+', 'y-']);
    if (top === 'flat') return box(t, -x, x, 0, h, -out, 0, ['z+']);
    const y = h - out;
    box(t, -x, x, 0, y, -out, 0, ['z+', 'y+']);
    // The sloped top and its two cheeks.
    t.push(x, y, -out, -x, y, -out, -x, h, 0, x, y, -out, -x, h, 0, x, h, 0);
    t.push(x, y, -out, x, h, 0, x, y, 0, -x, y, -out, -x, y, 0, -x, h, 0);
  });
}

/** Icing: a row of points hanging from the underside of a cornice, each three triangles. */
export const icing = piece({
  id: 'icing',
  name: 'Icing drips',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 6, 1, 32),
    drop: size('Drop', 0.75, 0.25, 3),
    out: size('Stands out', 0.4, 0.1, 1.5, 0.05),
    n: count('Points', 5, 1, 24),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    m.part('icing', o.skin, (t) => {
      const step = o.w / o.n;
      for (let k = 0; k < o.n; k++) {
        const x = -o.w / 2 + k * step;
        const [a, b, tip]: V3[] = [
          [x, 0, -o.out],
          [x + step, 0, -o.out],
          [x + step / 2, -o.drop, 0],
        ];
        tri(t, b!, tip!, a!);
        tri(t, a!, tip!, [x, 0, 0]);
        tri(t, [x + step, 0, 0], tip!, b!);
      }
    });
  },
  host() {
    // The wall, and the cornice it hangs from.
    const t: Tris = [];
    box(t, -99, 99, -99, 99, 0, 2);
    box(t, -99, 99, 0, 2, -99, 2);
    return t;
  },
});

/** A flat panel on a wall, with a sloped edge: spandrels, painted panels. */
export const panel = piece({
  id: 'panel',
  name: 'Wall panel',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 1.5, 0.25, 12),
    h: size('Height', 1, 0.25, 12),
    out: size('Stands out', 0.1, 0.05, 0.5, 0.05),
    skin: pick('Colour', WALL_SKINS, 'wall_alt'),
  },
  build(o, m) {
    m.part('panel', o.skin, (t) => box(t, -o.w / 2, o.w / 2, 0, o.h, -o.out, 0, ['z+']));
  },
});
