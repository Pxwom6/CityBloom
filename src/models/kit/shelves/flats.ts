import { atan2, hypot } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  offset,
  tri,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  sweep,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { frame, pane, strip, windowInto } from '../openings';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from '../piece';
import { WALL_SKINS } from '../walls';

/**
 * What the terraces and the flats needed that the kit had not: balconies built into their walls (with a floor, a
 * front and a door behind), round and canted bays through several storeys, curved and wedge-shaped blocks with
 * their bands and rows of windows, a folded front, an outside stair, drawers, shipping boxes, tea cups, a hoist, a
 * way through, Venetian windows, a mansard for a row, and greenery for walls and balconies.
 */

const SKINS = ['trim', 'accent', 'wall', 'wall_alt', 'metal', 'wood', 'awning', 'sign', 'door'] as const;

/** How far round (in eighths) a thing must be turned to look out of a wall that runs from `a` to `b` in a plan. */
function facing(a: P2, b: P2): number {
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  return Math.round(((atan2(-n[0], -n[1]) * 4) / Math.PI) * 1e5) / 1e5;
}

const along = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const apart = (a: P2, b: P2): number => hypot(b[0] - a[0], b[1] - a[1]);

/** Things hung on the wall from `a` to `b`, `k` of the way along it and `y` up. */
function onWall(m: Maker, a: P2, b: P2, k: number, y: number, make: () => void): void {
  const [x, z] = along(a, b, k);
  m.at({ at: [x, y, z], turn: facing(a, b) }, make);
}

/** A thin upright bar, seen from both sides: from (x0, z0) to (x1, z1) across, two heights at each end. */
function slat(t: Tris, a: V3, b: V3, c: V3, d: V3, n: V3): void {
  const by = 0.025;
  const move = (p: V3, s: number): V3 => [p[0] + n[0] * by * s, p[1] + n[1] * by * s, p[2] + n[2] * by * s];
  quad(t, move(a, 1), move(b, 1), move(c, 1), move(d, 1));
  quad(t, move(b, -1), move(a, -1), move(d, -1), move(c, -1));
}

/** A plain sash: glass in a low frame, for walls with many windows. */
const sash = (w: number, h: number, bars = 'none', style = 'thin') => ({
  w,
  h,
  top: 'square',
  frame: style,
  bars,
  sill: false,
  shutters: false,
});

// ---------------------------------------------------------------- balconies

/**
 * A stack of balconies that belong to their building: each a floor on brackets (or between walls that run the whole
 * height, like a slot cut in the front), a front, and tall glass doors behind it.
 */
export const flatBalcony = piece({
  id: 'flat_balcony',
  name: 'Built-in balconies',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    w: size('Width', 3, 1.5, 12),
    out: size('Stands out', 1.25, 0.5, 3),
    h: size('Storey', 3, 2.5, 4.5),
    storeys: count('Storeys', 1, 1, 8),
    front: pick('Front', ['panel', 'bars', 'glass'], 'bars'),
    sides: pick('Sides', ['rail', 'walls'], 'rail'),
    skin: pick('Front’s colour', SKINS, 'metal'),
    slab: pick('Floor’s colour', ['trim', 'wood', 'paving', 'accent', 'wall', 'wall_alt'], 'trim'),
    cheeks: pick('Walls’ colour', ['trim', 'wall', 'wall_alt', 'accent', 'wood'], 'wall_alt'),
    roof: yes('Roof on top', false),
    doors: pick('Behind it', ['glass doors', 'door and window', 'nothing'], 'glass doors'),
    plants: yes('Plants', false),
    gap: size('Between bars', 0.6, 0.3, 1.5, 0.05),
  },
  build(o, m) {
    const x = o.w / 2;
    const thick = 0.2;
    const walled = o.sides === 'walls';
    const top = o.storeys * o.h;
    if (walled)
      for (const s of [-1, 1])
        m.part('balcony_wall', o.cheeks, (t) =>
          box(t, s < 0 ? -x : x - 0.2, s < 0 ? -x + 0.2 : x, 0, top, -o.out, 0, ['z+']),
        );
    const inner = walled ? x - 0.2 : x;
    for (let k = 0; k < o.storeys; k++) {
      const y = k * o.h;
      const lip = walled ? 0.06 : 0;
      m.part('balcony_floor', o.slab, (t) =>
        box(t, -x - lip, x + lip, y, y + thick, -o.out - 0.06, 0, ['z+']),
      );
      if (!walled)
        m.part('balcony_bracket', o.slab, (t) => {
          for (const s of [-1, 1]) {
            const c = s * (x - 0.3);
            prismX(
              t,
              [
                [0, y],
                [-o.out * 0.7, y],
                [0, y - 0.55],
              ],
              c - 0.09,
              c + 0.09,
              { skip: ([a], [b]) => a === 0 && b === 0 },
            );
          }
        });
      rail(m, inner, o.out, y + thick, o.front, o.skin, !walled, o.gap);
      if (o.plants)
        m.part('balcony_plants', 'hedge', (t) => {
          const [a, b] = [inner * 0.86, inner * 0.7];
          const [z0, z1] = [-o.out + 0.16, -Math.max(0.05, o.out - 0.6)];
          tuft(t, [-a, a, z0, z1], [-b, b, z0 + 0.06, z1 - 0.06], y + thick, y + 1.45);
        });
      const h = Math.min(2.2, o.h - 0.5);
      if (o.doors === 'nothing') continue;
      if (o.doors === 'glass doors' || o.w < 2.75) {
        m.at({ at: [0, y + thick, 0] }, () =>
          windowInto(m, sash(Math.min(2.75, inner * 2 - 0.4), h, inner > 0.8 ? 'middle' : 'none')),
        );
        continue;
      }
      const door = 1.05;
      const room = Math.min(inner * 2 - 0.5, 4.5);
      m.at({ at: [room / 2 - door / 2, y + thick, 0] }, () => leaf(m, door, h));
      m.at({ at: [-(door + 0.2) / 2, y + thick + 0.75, 0] }, () =>
        windowInto(m, sash(room - door - 0.2, h - 0.75)),
      );
    }
    if (o.roof)
      m.part('balcony_roof', o.slab, (t) =>
        box(t, -x - 0.1, x + 0.1, top, top + 0.22, -o.out - 0.12, 0, ['z+']),
      );
  },
});

/** A door leaf with a pane in it, in a low frame. */
function leaf(m: Maker, w: number, h: number): void {
  const inner = frame(
    m,
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h],
      [-w / 2, h],
    ],
    { style: 'thin', wide: 0.12, out: 0.2, name: 'door_frame', role: 'frame' },
  );
  pane(m, inner, 'door', 'door');
  m.part('door_light', 'shop_glass', (t) => strip(t, -w * 0.24, w * 0.24, h * 0.42, h - 0.32));
}

/** What keeps people on a balcony `2x` wide: its front, and its two ends unless walls close them. */
function rail(
  m: Maker,
  x: number,
  out: number,
  y: number,
  style: string,
  skin: Role,
  ends: boolean,
  gap = 0.5,
): void {
  const high = 0.95;
  const z = -out;
  if (style === 'panel') {
    m.part('balcony', skin, (t) => {
      box(t, -x, x, y, y + high, z, z + 0.12, ['y-']);
      if (ends)
        for (const s of [-1, 1])
          box(t, s < 0 ? -x : x - 0.12, s < 0 ? -x + 0.12 : x, y, y + high, z + 0.12, 0, ['y-', 'z-', 'z+']);
    });
    return;
  }
  const bar = 0.1;
  m.part('balcony_rail', style === 'glass' ? 'trim' : skin, (t) => {
    box(t, -x, x, y + high - bar, y + high, z, z + bar);
    if (ends)
      for (const s of [-1, 1])
        box(t, s < 0 ? -x : x - bar, s < 0 ? -x + bar : x, y + high - bar, y + high, z + bar, 0, [
          'z-',
          'z+',
        ]);
  });
  const c = z + bar / 2;
  if (style === 'glass') {
    m.part('balcony_glass', 'glass', (t) => {
      slat(t, [x, y, c], [-x, y, c], [-x, y + high - bar, c], [x, y + high - bar, c], [0, 0, -1]);
      if (ends)
        for (const s of [-1, 1]) {
          const [p, q] = s > 0 ? [0, c] : [c, 0];
          const e = s * (x - bar / 2);
          slat(t, [e, y, p], [e, y, q], [e, y + high - bar, q], [e, y + high - bar, p], [s, 0, 0]);
        }
    });
    return;
  }
  m.part('balcony_bars', skin, (t) => {
    const n = Math.max(2, Math.round((2 * x) / gap));
    for (let i = 0; i <= n; i++) {
      const u = -x + 0.05 + ((2 * x - 0.1) * i) / n;
      slat(
        t,
        [u + 0.05, y, c],
        [u - 0.05, y, c],
        [u - 0.05, y + high - bar, c],
        [u + 0.05, y + high - bar, c],
        [0, 0, -1],
      );
    }
    if (!ends) return;
    for (const s of [-1, 1]) {
      const e = s * (x - bar / 2);
      const k = Math.max(1, Math.round(out / (gap * 1.2)));
      for (let i = 1; i <= k; i++) {
        const w = z + ((out - 0.1) * i) / k;
        const [p, q] = s > 0 ? [w + 0.05, w - 0.05] : [w - 0.05, w + 0.05];
        slat(t, [e, y, p], [e, y, q], [e, y + high - bar, q], [e, y + high - bar, p], [s, 0, 0]);
      }
    }
  });
}

/** A clump that narrows upward, all round: [x0, x1, z0, z1] at its foot and at its top. */
function tuft(
  t: Tris,
  a: [number, number, number, number],
  b: [number, number, number, number],
  y0: number,
  y1: number,
  below = false,
): void {
  const ring = ([x0, x1, z0, z1]: [number, number, number, number], y: number): V3[] => [
    [x0, y, z1],
    [x1, y, z1],
    [x1, y, z0],
    [x0, y, z0],
  ];
  loft(t, [ring(a, y0), ring(b, y1)]);
  cap(t, ring(b, y1), [0, 1, 0]);
  if (below) cap(t, ring(a, y0), [0, -1, 0]);
}

/** Half of a tea cup on a saucer, its handle to one side: big enough for two chairs, with a glass door behind. */
export const flatTeacup = piece({
  id: 'flat_teacup',
  name: 'Tea-cup balcony',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    r: size('Radius', 1.25, 0.75, 2.5),
    h: size('Cup', 1.25, 0.75, 2),
    skin: pick('Colour', SKINS, 'trim'),
    stripe: pick('Stripe', SKINS, 'accent'),
    handle: pick('Handle', ['left', 'right', 'none'], 'left'),
    saucer: yes('Saucer', true),
    doors: yes('Glass doors behind', true),
  },
  build(o, m) {
    const n = 5;
    // From +x round the front to −x, so that every face looks out.
    const arc = (r: number, y: number): V3[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const [c, s] = cosSin((i * 2) / n);
        return [c * r, y, -s * r];
      });
    const skin = (t: Tris, a: V3[], b: V3[], out: boolean) => {
      for (let i = 0; i < n; i++)
        if (out) quad(t, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!);
        else quad(t, a[i + 1]!, a[i]!, b[i]!, b[i + 1]!);
    };
    const { r, h } = o;
    const floor = h * 0.3;
    // Between its shoulder and its lip a band of the other colour is part of its side.
    const at = (y: number) => r * (0.88 + (0.12 * (y - h * 0.36)) / (h * 0.64));
    const [y0, y1] = [h * 0.52, h * 0.8];
    m.part('balcony', o.skin, (t) => {
      const [foot, side, lip] = [arc(r * 0.5, 0), arc(r * 0.88, h * 0.36), arc(r, h)];
      skin(t, foot, side, true);
      skin(t, side, arc(at(y0), y0), true);
      skin(t, arc(at(y1), y1), lip, true);
      const [rim, low] = [arc(r - 0.12, h), arc(r * 0.84 - 0.1, floor)];
      skin(t, lip, rim, true);
      skin(t, low, rim, false);
      cap(t, low, [0, 1, 0]);
      cap(t, foot, [0, -1, 0]);
    });
    m.part('cup_stripe', o.stripe, (t) => skin(t, arc(at(y0), y0), arc(at(y1), y1), true));
    if (o.saucer)
      m.part('saucer', o.skin, (t) => {
        const [a, b, c] = [arc(r * 0.6, -0.2), arc(r * 1.32, -0.02), arc(r * 0.5, -0.02)];
        cap(t, a, [0, -1, 0]);
        skin(t, a, b, true);
        skin(t, b, c, true);
      });
    if (o.handle !== 'none') {
      const s = o.handle === 'left' ? 1 : -1;
      const line = (by: number): P2[] => [
        [s * r * 0.86, h * 0.34 - by],
        [s * (r * 1.28 + by), h * 0.4 - by * 0.6],
        [s * (r * 1.36 + by), h * 0.82 + by * 0.6],
        [s * r * 0.94, h * 0.86 + by],
      ];
      m.part('cup_handle', o.skin, (t) => {
        const [outer, inner] = [line(0.09), line(-0.07)];
        const z: P2 = [-0.34, -0.12];
        for (let i = 0; i < 3; i++) {
          const ring: P2[] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
          prismZ(t, ring, z[0], z[1], {
            skip: (a, b) => {
              const across = (p: P2, q: P2) => (a === p && b === q) || (a === q && b === p);
              return (
                (i > 0 && across(outer[i]!, inner[i]!)) || (i < 2 && across(outer[i + 1]!, inner[i + 1]!))
              );
            },
          });
        }
      });
    }
    if (o.doors)
      m.at({ at: [0, floor + 0.02, 0] }, () => windowInto(m, sash(Math.max(0.9, r * 1.2), 2.2, 'middle')));
  },
});

// ---------------------------------------------------------------- bays

/**
 * A bay that climbs through several storeys: canted, or round like a bow, on a stone foot, on the ground or on a
 * tapering bracket, with a window in every face.
 */
export const flatBow = piece({
  id: 'flat_bow',
  name: 'Tall bay',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 3.5, 2, 8),
    out: size('Stands out', 1.25, 0.5, 3),
    h: size('Storey', 3, 2.5, 4.5),
    storeys: count('Storeys', 3, 1, 6),
    shape: pick('Shape', ['canted', 'round'], 'canted'),
    foot: pick('Stands on', ['nothing', 'ground', 'bracket'], 'bracket'),
    lift: size('Foot’s height', 1, 0.25, 4),
    cap: pick('On top', ['nothing', 'roof', 'hat', 'terrace'], 'roof'),
    rise: size('Roof climbs', 1.25, 0.5, 4),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent', 'wood', 'metal'], 'wall_alt'),
    bands: pick('Bands', ['none', 'trim', 'accent', 'wall', 'wall_alt', 'metal'], 'trim'),
    panes: pick('Bars', ['none', 'cross', 'middle', 'rail', 'grid'], 'none'),
    sides: yes('Windows at the sides', true),
  },
  build(o, m) {
    const x = o.w / 2;
    const out = Math.min(o.out, x * 0.95);
    // From +x round the front to −x.
    const plain: P2[] =
      o.shape === 'canted'
        ? [
            [x, 0],
            [x - out * 0.72, -out],
            [-x + out * 0.72, -out],
            [-x, 0],
          ]
        : Array.from({ length: 6 }, (_, i) => {
            const [c, s] = cosSin((i * 2) / 5);
            return [c * x, -s * out] as P2;
          });
    const ring = (by: number, y: number, k = 1): V3[] =>
      offset(plain, by, false).map(([a, z], i, all) =>
        // The two ends stay on the wall.
        [a * k, y, i === 0 || i === all.length - 1 ? 0 : Math.min(0, z * k)],
      );
    const wrap = (t: Tris, rings: V3[][]) => {
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = 0; i + 1 < rings[j]!.length; i++)
          quad(t, rings[j]![i]!, rings[j]![i + 1]!, rings[j + 1]![i + 1]!, rings[j + 1]![i]!);
    };
    const y0 = o.foot === 'nothing' ? 0 : o.lift;
    const top = y0 + o.storeys * o.h;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      wrap(t, [ring(0, y0), ring(0, top)]);
      cap(t, ring(0, y0), [0, -1, 0]);
      cap(t, ring(0, top), [0, 1, 0]);
    });
    if (o.foot === 'ground')
      m.part('bay_foot', 'trim', (t) => {
        const f = ring(0.12, y0);
        wrap(t, [ring(0.12, 0), f, ring(0, y0 + 0.12)]);
      });
    if (o.foot === 'bracket')
      m.part('bay_bracket', 'trim', (t) => {
        const [a, b] = [ring(0.1, y0), ring(0, 0, 0.35)];
        wrap(t, [b, ring(0.1, y0 - 0.2), a]);
        cap(t, b, [0, -1, 0]);
        cap(t, a, [0, 1, 0]);
      });
    if (o.bands !== 'none')
      for (let k = 1; k < o.storeys + (o.cap === 'nothing' ? 0 : 1); k++)
        m.part('bay_band', o.bands, (t) => {
          const y = y0 + k * o.h;
          wrap(t, [ring(0, y - 0.3), ring(0.12, y - 0.3), ring(0.12, y - 0.05), ring(0, y)]);
        });
    const n = plain.length - 1;
    for (let k = 0; k < o.storeys; k++)
      for (let i = 0; i < n; i++) {
        if (!o.sides && (i === 0 || i === n - 1)) continue;
        const [a, b] = [plain[i]!, plain[i + 1]!];
        const w = apart(a, b) - 0.3;
        if (w < 0.45) continue;
        onWall(m, a, b, 0.5, y0 + k * o.h + 0.6, () =>
          windowInto(m, sash(Math.min(w, 2.75), o.h - 1.25, w > 0.9 ? o.panes : 'none', 'splayed')),
        );
      }
    if (o.cap === 'nothing') return;
    if (o.cap === 'terrace') {
      m.part('balcony', o.skin, (t) => {
        const [a, b, c, d] = [
          ring(0.05, top),
          ring(0.05, top + 0.85),
          ring(-0.15, top + 0.85),
          ring(-0.15, top + 0.02),
        ];
        wrap(t, [a, b, c, d]);
      });
      return;
    }
    m.part('bay_roof', 'roof', (t) => {
      const low = ring(0.28, top);
      const lip = ring(0.28, top + 0.16);
      const tip = o.cap === 'hat' ? 0.05 : 0.45;
      const high = lip.map(([a, , z]): V3 => [a * tip, top + 0.16 + o.rise, z * tip * 0.4]);
      wrap(t, [low, lip, high]);
      cap(t, low, [0, -1, 0]);
      cap(t, high, [0, 1, 0]);
    });
  },
  host: wallAndGround,
});

/** A front folded like a paper fan: a row of points standing out of the wall, two colours by turns, windows in all. */
export const flatFolds = piece({
  id: 'flat_folds',
  name: 'Folded front',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 8, 2, 24),
    h: size('Height', 15, 2.5, 30),
    folds: count('Folds', 3, 1, 8),
    out: size('Stands out', 1, 0.25, 2.5),
    storeys: count('Storeys', 5, 1, 10),
    left: pick('One side', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    right: pick('The other side', ['wall', 'wall_alt', 'trim', 'accent'], 'wall_alt'),
    lid: pick('Edge', WALL_SKINS, 'trim'),
    glass: yes('Windows', true),
  },
  build(o, m) {
    const n = o.folds * 2;
    const way: P2[] = Array.from({ length: n + 1 }, (_, i) => [o.w / 2 - (o.w * i) / n, i % 2 ? -o.out : 0]);
    for (const [odd, skin] of [
      [0, o.left],
      [1, o.right],
    ] as const)
      m.part(skin === 'wall_alt' ? 'wall_alt' : 'wall', skin, (t) => {
        for (let i = odd; i < n; i += 2) {
          const [a, b] = [way[i]!, way[i + 1]!];
          quad(t, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], o.h, b[1]], [a[0], o.h, a[1]]);
        }
      });
    // Under it and over it, a lid whose edge runs in and out with it: a part to each fold, which the skyline
    // leaves out, and the plain tops beneath, which it doesn't.
    m.part('roof_deck', o.lid, (t) => {
      for (let i = 0; i < n; i += 2)
        cap(
          t,
          way.slice(i, i + 3).map(([x, z]): V3 => [x, o.h, z]),
          [0, 1, 0],
        );
    });
    const lid = (by: number, y0: number, y1: number, name: string) => {
      const edge = offset(way, by, false).map(([x, z], i): P2 => [i === 0 || i === n ? way[i]![0] : x, z]);
      for (let i = 0; i < n; i += 2)
        m.part(name, o.lid, (t) =>
          prismY(t, [[way[i + 2]![0], 0], [way[i]![0], 0], ...edge.slice(i, i + 3)], y0, y1, {
            skip: ([p, u], [q, v]) => (u === 0 && v === 0) || (p === q && Math.abs(p) < o.w / 2 - 1e-6),
          }),
        );
    };
    lid(0.08, -0.2, 0, 'fold_foot');
    lid(0.16, o.h, o.h + 0.35, 'cornice');
    if (!o.glass) return;
    const storey = o.h / o.storeys;
    const w = apart(way[0]!, way[1]!) - 0.45;
    if (w < 0.5 || storey < 2) return;
    for (let k = 0; k < o.storeys; k++)
      for (let i = 0; i < n; i++)
        onWall(m, way[i]!, way[i + 1]!, 0.5, k * storey + 0.65, () =>
          windowInto(m, sash(Math.min(w, 3), storey - 1.2, 'none', 'splayed')),
        );
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    // Behind the folds nothing is seen: they are walls themselves.
    const n = (o.folds as number) * 2;
    const [w, out] = [o.w as number, o.out as number];
    for (let i = 0; i < n; i += 2)
      prismY(
        t,
        [
          [w / 2 - (w * i) / n, 0],
          [w / 2 - (w * (i + 1)) / n, -out],
          [w / 2 - (w * (i + 2)) / n, 0],
        ],
        0,
        o.h as number,
      );
    return t;
  },
});

// ---------------------------------------------------------------- blocks that aren't square

const SHAPES = ['hollow', 'bowed', 'wedge'] as const;
const shaped = {
  shape: pick('Shape', SHAPES, 'hollow'),
  w: size('Width', 16, 4, 32),
  d: size('Depth', 9, 8, 32),
  curve: size('Curve, or half the nose', 2.5, 0.5, 6),
  facets: count('Flats', 8, 2, 12),
} as const;
interface Shaped {
  shape: string;
  w: number;
  d: number;
  curve: number;
  facets: number;
}
type Stretch = 'front' | 'left' | 'right' | 'back';

/**
 * A plan that isn't a rectangle, and what each of its sides is: a crescent (its front hollowed or bowed), or a wedge
 * whose rounded nose points at the road and whose sides run back to the full width.
 */
function shapePlan(o: Shaped): { p: P2[]; side: Stretch[] } {
  const [x, z] = [o.w / 2, o.d / 2];
  const n = o.facets;
  if (o.shape === 'wedge') {
    const r = Math.min(o.curve, x - 0.5, o.d - 1);
    const nose = Array.from({ length: n + 1 }, (_, i): P2 => {
      const [c, s] = cosSin((i * 2) / n);
      return [c * r, -z + r - s * r];
    });
    return {
      p: [[x, z], ...nose, [-x, z]],
      side: ['left', ...Array.from({ length: n }, (): Stretch => 'front'), 'right', 'back'],
    };
  }
  const deep = Math.min(o.curve, o.d / 2 - 0.5);
  const front = Array.from({ length: n + 1 }, (_, i): P2 => {
    const t = 1 - (2 * i) / n;
    return [t * x, -z + deep * (o.shape === 'hollow' ? 1 - t * t : t * t)];
  });
  return {
    p: [...front, [-x, z], [x, z]],
    side: [...Array.from({ length: n }, (): Stretch => 'front'), 'right', 'back', 'left'],
  };
}

export const flatShape = piece({
  id: 'flat_shape',
  name: 'Curved or wedge block',
  shelf: 'walls',
  sits: 'ground',
  params: {
    ...shaped,
    h: size('Height', 9, 0.25, 40),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    top: pick('On top', ['wall', 'paving', 'metal', 'grass', 'wood'], 'paving'),
  },
  build(o, m) {
    const { p } = shapePlan(o);
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismY(t, p, 0, o.h, o.top === 'wall' ? {} : { open: 'end' }),
    );
    if (o.top !== 'wall')
      m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top, (t) =>
        cap(
          t,
          p.map(([x, z]): V3 => [x, o.h, z]),
          [0, 1, 0],
        ),
      );
  },
});

export const flatShapeBand = piece({
  id: 'flat_shape_band',
  name: 'Band round a shaped block',
  shelf: 'walls',
  sits: 'top',
  params: {
    ...shaped,
    style: pick('Style', ['line', 'plinth', 'cornice', 'ledge', 'parapet'], 'line'),
    h: size('Height', 0.35, 0.1, 2, 0.05),
    out: size('Stands out', 0.15, 0.05, 1.5, 0.05),
    round: pick('Goes round', ['all', 'front'], 'all'),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const { p, side } = shapePlan(o);
    const { h, out } = o;
    const all = o.round === 'all';
    // The front alone: from one end of it to the other.
    const first = side.indexOf('front');
    const way = all ? p : p.slice(first, first + side.filter((s) => s === 'front').length + 1);
    const line: Record<string, P2[]> = {
      plinth: [
        [-0.05, 0],
        [out, 0],
        [out, h - Math.min(out, h * 0.5)],
        [-0.05, h],
      ],
      line: [
        [-0.05, 0],
        [out, 0],
        [out, h - Math.min(out, h) * 0.6],
        [-0.05, h],
      ],
      cornice: [
        [-0.05, 0],
        [out, h * 0.55],
        [out, h],
        [-0.05, h],
      ],
      ledge: [
        [-0.05, 0],
        [out, 0],
        [out, h],
        [-0.05, h],
      ],
      parapet: [
        [out, 0],
        [out, h],
        [out - 0.3, h],
        [out - 0.3, 0],
      ],
    };
    const name = o.style === 'plinth' ? 'plinth' : 'cornice';
    if (all) {
      m.part(name, o.skin, (t) => sweep(t, way, line[o.style]!, { closed: true, ring: true }));
      return;
    }
    // Along the front, a part to each flat: a line in short lengths, which the skyline does without.
    const rings = line[o.style]!.map(([by, y]) => offset(way, by, false).map(([x, z]): V3 => [x, y, z]));
    const end = (i: number) => rings.map((r) => r[i]!);
    for (let i = 0; i + 1 < way.length; i++)
      m.part(name, o.skin, (t) => {
        rings.forEach((a, j) => {
          const b = rings[(j + 1) % rings.length]!;
          quad(t, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!);
        });
        const [p, q] = [way[i]!, way[i + 1]!];
        const along: V3 = [q[0] - p[0], 0, q[1] - p[1]];
        if (i === 0) cap(t, end(0), [-along[0], 0, -along[2]]);
        if (i + 2 === way.length) cap(t, end(i + 1), along);
      });
  },
  host(o) {
    const t: Tris = [];
    prismY(t, shapePlan(o as never).p, -2, 6);
    box(t, -99, 99, -2, 0, -99, 99);
    return t;
  },
});

export const flatShapeRow = piece({
  id: 'flat_shape_row',
  name: 'Row round a shaped block',
  shelf: 'windows',
  sits: 'top',
  params: {
    ...shaped,
    of: pick('What of', ['windows', 'glass doors', 'doors', 'piers', 'railing'], 'windows'),
    on: pick('Which sides', ['front', 'left', 'right', 'back', 'sides', 'all'], 'front'),
    n: count('On each flat', 1, 1, 8),
    which: pick('Which flats', ['all', 'odd', 'even'], 'all'),
    iw: size('Their width', 1.25, 0.5, 4),
    ih: size('Their height', 1.75, 0.5, 12),
    from: size('Out from the wall', 0, 0, 1.5, 0.05),
    top: pick('Head', ['square', 'arch', 'round'], 'square'),
    look: pick('Frame', ['splayed', 'moulded', 'deep', 'thin', 'flat'], 'splayed'),
    bars: pick('Bars', ['none', 'cross', 'middle', 'rail', 'grid'], 'none'),
    skin: pick('Piers’ colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const { p, side } = shapePlan(o);
    // Out from the front alone, a row keeps within the building's sides, for its neighbours to stand against.
    const line = o.from ? offset(p, o.from) : [...p];
    if (o.from && o.on === 'front') {
      const first = side.indexOf('front');
      const way = p.slice(first, first + side.filter((s) => s === 'front').length + 1);
      offset(way, o.from, false).forEach(([x, z], i) => {
        line[first + i] = [i === 0 || i === way.length - 1 ? way[i]![0] : x, z];
      });
    }
    let k = 0;
    side.forEach((s, i) => {
      const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
      const here = o.on === 'all' || o.on === s || (o.on === 'sides' && (s === 'left' || s === 'right'));
      if (!here) return;
      k++;
      if ((o.which === 'odd' && k % 2 === 0) || (o.which === 'even' && k % 2 === 1)) return;
      const long = apart(a, b);
      if (o.of === 'railing')
        return onWall(m, a, b, 0.5, 0, () => rail(m, long / 2, 0, 0, 'bars', o.skin, false));
      // No more of them than there is room for.
      const n = Math.max(1, Math.min(o.n, Math.floor(long / 0.7)));
      const w = Math.max(0.25, Math.min(o.iw, long / n - 0.15));
      if (o.of === 'piers') {
        // One at each joint: a flat starts with its own, and the last of a run ends with one.
        const last = side[(i + 1) % side.length] !== s;
        const [e0, e1] = [w / 2 / long, 1 - w / 2 / long];
        for (let j = 0; j < n + (last ? 1 : 0); j++)
          onWall(m, a, b, k === 1 || last ? Math.min(e1, Math.max(e0, j / n)) : j / n, 0, () =>
            m.part('pier', o.skin, (t) => box(t, -w / 2, w / 2, 0, o.ih, -0.22, 0.05)),
          );
        return;
      }
      for (let j = 0; j < n; j++)
        onWall(m, a, b, (j + 0.5) / n, 0, () => {
          if (o.of === 'doors') return leaf(m, w, Math.max(1.75, o.ih));
          windowInto(m, {
            ...sash(w, o.ih, o.of === 'glass doors' ? 'middle' : o.bars, o.look),
            top: o.top,
          });
        });
    });
  },
  host(o) {
    const t: Tris = [];
    prismY(t, offset(shapePlan(o as never).p, o.from as number), -2, 20);
    return t;
  },
});

// ---------------------------------------------------------------- stairs, ways in and ways through

/** An iron stair zigzagging up the outside from landing to landing, with a ladder at its foot. */
export const flatFireStair = piece({
  id: 'flat_fire_stair',
  name: 'Zigzag outside stair',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 5, 3, 10),
    out: size('Stands out', 1.25, 1, 3),
    h: size('Storey', 3, 2.5, 4.5),
    storeys: count('Landings', 4, 1, 8),
    ladder: size('Ladder', 1.5, 0, 3),
    skin: pick('Colour', ['metal', 'accent', 'trim', 'awning', 'sign', 'door'], 'metal'),
  },
  build(o, m) {
    const x = o.w / 2;
    for (let k = 0; k < o.storeys; k++) {
      const y = k * o.h;
      m.part('landing', o.skin, (t) => box(t, -x, x, y - 0.14, y, -o.out, 0, ['z+']));
      rail(m, x, o.out, y, 'bars', o.skin, true, 1);
      if (k + 1 === o.storeys) continue;
      const s = k % 2 ? -1 : 1;
      const [a, b] = [s * (x - 0.35), -s * (x - 1.1)];
      const [z0, z1] = [-o.out + 0.14, -o.out + 0.8];
      m.part('stair_flight', o.skin, (t) => {
        prismZ(
          t,
          [
            [a, y],
            [b, y + o.h],
            [b, y + o.h - 0.32],
            [a - s * 0.32, y],
          ],
          z0,
          z1,
        );
        const up = 0.85;
        const [p, q] = s > 0 ? [a, b] : [b, a];
        const [yp, yq] = s > 0 ? [y, y + o.h] : [y + o.h, y];
        slat(
          t,
          [p, yp + up - 0.1, z0],
          [q, yq + up - 0.1, z0],
          [q, yq + up, z0],
          [p, yp + up, z0],
          [0, 0, -1],
        );
      });
    }
    if (!o.ladder) return;
    m.part('ladder', o.skin, (t) => {
      const c = x - 0.7;
      const z = -o.out + 0.05;
      for (const s of [-1, 1]) {
        const u = c + s * 0.3;
        slat(
          t,
          [u + 0.05, -o.ladder, z],
          [u - 0.05, -o.ladder, z],
          [u - 0.05, 0, z],
          [u + 0.05, 0, z],
          [0, 0, -1],
        );
      }
      const n = Math.max(2, Math.round(o.ladder / 0.45));
      for (let i = 0; i < n; i++) {
        const y = -o.ladder + 0.2 + (i * (o.ladder - 0.3)) / n;
        slat(t, [c + 0.3, y, z], [c - 0.3, y, z], [c - 0.3, y + 0.08, z], [c + 0.3, y + 0.08, z], [0, 0, -1]);
      }
    });
  },
  host() {
    // The wall; and the flights and the ladder pass through the landings, as paint does on a toy.
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    return t;
  },
});

/** Front steps between two low walls, up to a landing before the door. */
export const flatStoop = piece({
  id: 'flat_stoop',
  name: 'Front steps with sides',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 1.5, 0.75, 6),
    n: count('Steps', 5, 1, 10),
    rise: size('Height', 1.25, 0.25, 3),
    tread: size('Tread', 0.35, 0.25, 0.75, 0.05),
    landing: size('Landing', 0.75, 0, 3),
    side: size('Sides stand over', 0.5, 0.1, 1.25, 0.05),
    skin: pick('Steps’ colour', ['paving', 'trim', 'accent', 'wood', 'wall_alt'], 'paving'),
    walls: pick('Sides’ colour', ['trim', 'paving', 'accent', 'wall', 'wall_alt', 'wood'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const long = o.landing + o.n * o.tread;
    m.part('step', o.skin, (t) => {
      const p: P2[] = [[0, 0]];
      for (let k = 0; k < o.n; k++)
        p.push([-long + k * o.tread, (k * o.rise) / o.n], [-long + k * o.tread, ((k + 1) * o.rise) / o.n]);
      p.push([0, o.rise]);
      prismX(t, p, -x, x, {
        skip: ([a, c], [b, d]) => (a === 0 && b === 0) || (c === 0 && d === 0),
      });
    });
    for (const s of [-1, 1])
      m.part('stoop_wall', o.walls, (t) =>
        prismX(
          t,
          [
            [0, 0],
            [-long - 0.12, 0],
            [-long - 0.12, o.side + 0.1],
            [-o.landing - 0.05, o.rise + o.side],
            [0, o.rise + o.side],
          ],
          s > 0 ? x : -x - 0.25,
          s > 0 ? x + 0.25 : -x,
          { skip: ([a, c], [b, d]) => (a === 0 && b === 0) || (c === 0 && d === 0) },
        ),
      );
  },
  host: wallAndGround,
});

/** The foot of a building with an arched way through it, from the road to the court behind. */
export const flatArchway = piece({
  id: 'flat_archway',
  name: 'Way through',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 10, 2, 24),
    d: size('Depth', 7, 1, 24),
    h: size('Height', 6.5, 2.5, 20),
    aw: size('Way through, width', 4.5, 1, 12),
    ah: size('Way through, height', 5, 1.5, 16),
    head: pick('Head', ['round', 'shallow', 'square'], 'round'),
    skin: pick('Colour', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const a = Math.min(o.aw / 2, o.w / 2 - 0.25);
    const h = Math.min(o.ah, o.h - 0.25);
    const rise = o.head === 'square' ? 0 : Math.min(o.head === 'round' ? a : a * 0.5, h * 0.7);
    const n = 6;
    const arch: P2[] = rise
      ? Array.from({ length: n + 1 }, (_, i) => {
          const [c, s] = cosSin(2 - (i * 2) / n);
          return [c * a, h - rise + s * rise];
        })
      : [
          [-a, h],
          [a, h],
        ];
    const x = o.w / 2;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismZ(t, [[-x, 0], [-a, 0], ...arch, [a, 0], [x, 0], [x, o.h], [-x, o.h]], -o.d / 2, o.d / 2, {
        skip: ([, p], [, q]) => p === 0 && q === 0,
      }),
    );
  },
});

/** A bridge between two buildings, arched beneath, for the windows of a room to hang on. */
export const flatBridge = piece({
  id: 'flat_bridge',
  name: 'Bridge',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Span', 7, 2, 20),
    d: size('Depth', 3.5, 1, 12),
    h: size('Height', 3.25, 1, 8),
    arch: size('Arch beneath', 1, 0, 3),
    skin: pick('Colour', WALL_SKINS, 'wall_alt'),
    top: pick('On top', ['paving', 'grass', 'metal', 'wood', 'trim'], 'paving'),
  },
  build(o, m) {
    const x = o.w / 2;
    const n = o.arch ? 6 : 1;
    // The arch hangs down at its two ends and climbs to the floor in the middle.
    const under: P2[] = Array.from({ length: n + 1 }, (_, i) => {
      const t = (2 * i) / n - 1;
      return [t * x, -o.arch * t * t];
    });
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismZ(t, [...under, [x, o.h], [-x, o.h]], -o.d / 2, o.d / 2),
    );
    m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top, (t) =>
      box(t, -x, x, o.h, o.h + 0.08, -o.d / 2 + 0.3, o.d / 2 - 0.3, ['y-']),
    );
  },
  host() {
    // Its own top, and a building at either end.
    const t: Tris = [];
    box(t, -99, 99, -2, 9, -99, 99);
    return t;
  },
});

/** A beam high on a wall with a load swinging from it: how furniture goes up to a flat with a narrow stair. */
export const flatHoist = piece({
  id: 'flat_hoist',
  name: 'Hoist',
  shelf: 'industry',
  sits: 'wall',
  params: {
    out: size('Beam', 1.75, 0.75, 4),
    drop: size('Rope', 3.5, 0.5, 14),
    load: pick('Load', ['crate', 'sofa', 'hook'], 'crate'),
    skin: pick('Beam’s colour', ['wood', 'metal', 'accent', 'trim'], 'wood'),
    colour: pick('Load’s colour', ['wood', 'accent', 'awning', 'sign'], 'wood'),
  },
  build(o, m) {
    m.part('hoist_beam', o.skin, (t) => {
      box(t, -0.14, 0.14, 0, 0.3, -o.out, 0, ['z+']);
      prismX(
        t,
        [
          [0, 0],
          [-o.out * 0.55, 0],
          [0, -o.out * 0.5],
        ],
        -0.1,
        0.1,
        { skip: ([a, p], [b, q]) => (a === 0 && b === 0) || (p === 0 && q === 0) },
      );
    });
    const z = -o.out + 0.3;
    m.part('hoist_wheel', 'metal', (t) => box(t, -0.09, 0.09, -0.42, 0, z - 0.2, z + 0.2, ['y+']));
    m.part('hoist_rope', 'trim', (t) =>
      // (A sofa is tied round its seat.)
      box(t, -0.04, 0.04, o.load === 'sofa' ? -o.drop - 0.7 : -o.drop, -0.42, z - 0.04, z + 0.04, [
        'y+',
        'y-',
      ]),
    );
    const y = -o.drop;
    if (o.load === 'hook')
      m.part('hoist_hook', 'metal', (t) => box(t, -0.16, 0.16, y - 0.3, y, z - 0.08, z + 0.08));
    if (o.load === 'crate') {
      m.part('crate', o.colour, (t) => box(t, -0.6, 0.6, y - 1.3, y - 0.1, z - 0.6, z + 0.6));
      m.part('crate_strap', 'trim', (t) => {
        box(t, -0.09, 0.09, y - 1.34, y, z - 0.64, z + 0.64);
      });
    }
    if (o.load === 'sofa')
      m.part('sofa', o.colour, (t) => {
        box(t, -0.95, 0.95, y - 1.15, y - 0.7, z - 0.45, z + 0.45);
        box(t, -0.95, 0.95, y - 0.7, y - 0.15, z + 0.12, z + 0.45, ['y-']);
        for (const s of [-1, 1])
          box(t, s < 0 ? -1.2 : 0.95, s < 0 ? -0.95 : 1.2, y - 1.15, y - 0.45, z - 0.45, z + 0.45);
      });
  },
  host() {
    const t: Tris = [];
    box(t, -20, 20, -40, 20, 0, 2);
    return t;
  },
});

// ---------------------------------------------------------------- toys to live in

/** A drawer of a giant chest: shut, with windows in its face, or pulled out for a balcony with glass doors behind. */
export const flatDrawer = piece({
  id: 'flat_drawer',
  name: 'Drawer',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 6, 2, 16),
    h: size('Height', 2.75, 2.25, 5),
    out: size('Pulled out', 0, 0, 2.5),
    knobs: count('Knobs', 2, 1, 4),
    panes: count('Windows', 3, 0, 8),
    skin: pick('Colour', SKINS, 'wall_alt'),
    knob: pick('Knobs’ colour', ['sign', 'accent', 'metal', 'trim', 'wood'], 'sign'),
    spill: pick('Hanging out', ['nothing', 'blanket', 'flowers'], 'nothing'),
  },
  build(o, m) {
    const x = o.w / 2 - 0.12;
    const [y0, y1] = [0.12, o.h - 0.12];
    const knobs = (y: number, z: number) => {
      for (let k = 0; k < o.knobs; k++) {
        const c = o.knobs === 1 ? 0 : -x + 0.8 + ((2 * x - 1.6) * k) / (o.knobs - 1);
        m.part('knob', o.knob, (t) => {
          const ring = (r: number, d: number): V3[] =>
            Array.from({ length: 6 }, (_, i): V3 => {
              const [a, b] = cosSin((-(i + 0.5) * 4) / 6);
              return [c + a * r, y + b * r, z - d];
            });
          loft(t, [ring(0.18, 0), ring(0.36, 0.25), ring(0.26, 0.5)]);
          cap(t, ring(0.26, 0.5), [0, 0, -1]);
        });
      }
    };
    if (o.out < 0.5) {
      const z = -0.3;
      m.part('drawer', o.skin, (t) => {
        const face = (by: number, d: number): V3[] => [
          [-x + by, y1 - by, d],
          [x - by, y1 - by, d],
          [x - by, y0 + by, d],
          [-x + by, y0 + by, d],
        ];
        loft(t, [face(0, 0), face(0.12, z)]);
        cap(t, face(0.12, z), [0, 0, -1]);
      });
      const cell = o.panes ? (2 * x - 0.5) / o.panes : 0;
      const w = Math.min(1.75, cell - 0.35);
      if (o.panes && w >= 0.5)
        for (let k = 0; k < o.panes; k++)
          m.at({ at: [-x + 0.25 + cell * (k + 0.5), y0 + 0.75, z] }, () =>
            windowInto(m, sash(w, Math.min(1.75, y1 - y0 - 1), 'none', 'splayed')),
          );
      knobs(y0 + 0.4, z);
      return;
    }
    // Pulled out: a tray whose face is tall enough to lean on, the opening behind it.
    const face = Math.min(1.35, (y1 - y0) * 0.55);
    const z = -o.out;
    m.part('drawer_box', 'trim', (t) => {
      box(t, -x + 0.15, x - 0.15, y0 + 0.05, y0 + 0.25, z + 0.2, 0, ['z-', 'z+']);
      for (const s of [-1, 1])
        box(
          t,
          s < 0 ? -x + 0.15 : x - 0.35,
          s < 0 ? -x + 0.35 : x - 0.15,
          y0 + 0.25,
          y0 + face - 0.2,
          z + 0.2,
          0,
          ['z-', 'z+', 'y-'],
        );
    });
    m.part('drawer', o.skin, (t) => box(t, -x, x, y0, y0 + face, z, z + 0.2));
    knobs(y0 + face * 0.5, z);
    m.at({ at: [0, y0 + 0.25, 0] }, () => {
      const wide = Math.min(2 * x - 0.8, 3.9);
      m.part('balcony_dark', 'trim', (t) => box(t, -x + 0.1, x - 0.1, -0.1, y1 - y0 - 0.3, -0.06, 0, ['z+']));
      m.at({ at: [0, 0, -0.06] }, () =>
        windowInto(m, sash(wide, Math.min(2.2, y1 - y0 - 0.45), wide > 2.4 ? 'grid' : 'middle')),
      );
    });
    if (o.spill === 'blanket')
      m.part('blanket', 'awning', (t) => {
        const [a, b, y] = [x * 0.15, x * 0.62, y0 + face];
        box(t, a, b, y - 0.8, y + 0.07, z - 0.07, z, ['z+']);
        box(t, a, b, y, y + 0.07, z, z + 0.27, ['z-', 'y-']);
      });
    if (o.spill === 'flowers')
      m.part('flowers', 'awning', (t) =>
        tuft(
          t,
          [-x + 0.5, x - 0.5, z + 0.2, z + 0.6],
          [-x + 0.7, x - 0.7, z + 0.25, z + 0.5],
          y0 + 0.25,
          y0 + face + 0.4,
        ),
      );
  },
});

/** A shipping box made into a home: ribbed sides, a wall of glass at one end or both, its doors folded back. */
export const flatContainer = piece({
  id: 'flat_container',
  name: 'Shipping-box home',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 3, 2, 5),
    d: size('Length', 9, 3, 16),
    h: size('Height', 2.75, 2.25, 4),
    ribs: count('Ribs a side', 5, 0, 12),
    skin: pick('Colour', ['wall', 'wall_alt', 'accent', 'awning', 'sign', 'metal', 'trim', 'door'], 'wall'),
    front: pick('Front', ['balcony', 'glass', 'shut'], 'balcony'),
    back: pick('Back', ['glass', 'shut'], 'glass'),
    rib: pick('Ribs on', ['both sides', 'left', 'right'], 'both sides'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const name = o.skin === 'wall_alt' ? 'wall_alt' : 'wall';
    m.part(name, o.skin, (t) => box(t, -x, x, 0, o.h, -z, z));
    for (const s of [-1, 1]) {
      if ((s > 0 && o.rib === 'right') || (s < 0 && o.rib === 'left')) continue;
      const step = (o.d - 0.4) / Math.max(1, o.ribs);
      for (let k = 0; k < o.ribs; k++)
        m.part('box_rib', o.skin, (t) => {
          const c = -z + 0.2 + step * (k + 0.5);
          const e = Math.min(0.32, step * 0.35);
          prismY(
            t,
            [
              [s * x, c - e],
              [s * (x + 0.11), c],
              [s * x, c + e],
            ],
            0.3,
            o.h - 0.5,
            { skip: (a, b) => Math.abs(a[0]) === x && Math.abs(b[0]) === x },
          );
        });
    }
    // Its frame of steel: a lip round the front.
    if (o.front !== 'shut')
      m.part('door_frame', 'trim', (t) => {
        const line: P2[] = [
          [-x, 0],
          [x, 0],
          [x, o.h],
          [-x, o.h],
        ];
        const ring = (by: number, d: number): V3[] => {
          return offset(plan(line), by).map(([a, b]): V3 => [a, b, -d]);
        };
        loft(t, [ring(0, z), ring(0, z + 0.1), ring(-0.18, z + 0.1), ring(-0.18, z)]);
      });
    const glazed = (turn: number) =>
      m.at({ at: [0, 0.22, turn ? z : -z], turn }, () =>
        windowInto(
          m,
          sash(o.w - 0.6, o.h - 0.5, o.w > 2.5 && !turn ? 'grid' : 'middle', turn ? 'thin' : 'splayed'),
        ),
      );
    if (o.front !== 'shut') glazed(0);
    if (o.back !== 'shut') glazed(4);
    if (o.front !== 'balcony') return;
    const out = 1.15;
    m.part('balcony_floor', 'trim', (t) => box(t, -x, x, 0, 0.16, -z - out, -z - 0.1, ['z+']));
    // The doors it came with, folded back for walls.
    for (const s of [-1, 1])
      m.part('box_door', o.skin, (t) =>
        box(t, s < 0 ? -x : x - 0.12, s < 0 ? -x + 0.12 : x, 0.16, o.h - 0.06, -z - out, -z - 0.1, ['y-']),
      );
    m.at({ at: [0, 0, -z] }, () => rail(m, x - 0.12, out - 0.02, 0.16, 'bars', 'trim', false, 0.75));
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    box(
      t,
      -(o.w as number) / 2,
      (o.w as number) / 2,
      0,
      o.h as number,
      -(o.d as number) / 2,
      (o.d as number) / 2,
    );
    return t;
  },
});

// ---------------------------------------------------------------- grand windows and tops

/** Tall windows with pointed heads side by side in one stone surround, small round lights between their points. */
export const flatLancets = piece({
  id: 'flat_lancets',
  name: 'Pointed windows',
  shelf: 'windows',
  sits: 'wall',
  params: {
    n: count('How many', 3, 1, 8),
    w: size('Width of each', 0.9, 0.5, 2.5, 0.05),
    h: size('Height', 2.5, 1.25, 6),
    gap: size('Between them', 0.25, 0.1, 1, 0.05),
    eyes: yes('Round lights', true),
    skin: pick('Surround', ['trim', 'wall', 'wall_alt', 'accent'], 'trim'),
  },
  build(o, m) {
    const step = o.w + o.gap;
    const wide = o.n * step + 0.2;
    const high = o.h + (o.eyes ? 0.35 : 0.2);
    const face = 0.1;
    m.part('window_surround', o.skin, (t) => box(t, -wide / 2, wide / 2, -0.12, high, -face, 0, ['z+']));
    const spring = o.h - Math.min(o.w * 0.95, o.h * 0.5);
    const line: P2[] = [
      [-o.w / 2, 0],
      [o.w / 2, 0],
      [o.w / 2, spring],
      [o.w * 0.3, spring + (o.h - spring) * 0.55],
      [0, o.h],
      [-o.w * 0.3, spring + (o.h - spring) * 0.55],
      [-o.w / 2, spring],
    ];
    for (let k = 0; k < o.n; k++) {
      const c = (k - (o.n - 1) / 2) * step;
      m.at({ at: [c, 0, -face] }, () =>
        m.in('window', () => {
          const glass = frame(m, line, {
            style: 'thin',
            wide: Math.min(0.1, o.w * 0.14),
            out: 0.16,
            name: 'window_frame',
            role: 'frame',
          });
          pane(m, glass, 'window_glass', 'glass');
        }),
      );
    }
    if (o.eyes)
      m.part('window_eye', 'glass', (t) => {
        const r = Math.min(0.17, step * 0.2);
        for (let k = 0; k + 1 < o.n; k++) {
          const c = (k + 1 - o.n / 2) * step;
          cap(
            t,
            Array.from({ length: 4 }, (_, i): V3 => {
              const [a, b] = cosSin(i);
              return [c + a * r, o.h - 0.12 + b * r * 1.25, -face - 0.03];
            }),
            [0, 0, -1],
          );
        }
      });
  },
});

/**
 * A cornice along one wall alone, its ends square: for a building in a row, whose neighbours stand against its
 * sides. With blocks under it, as a grand one has.
 */
export const flatCornice = piece({
  id: 'flat_cornice',
  name: 'Straight cornice',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 8, 1, 32),
    h: size('Height', 0.75, 0.1, 2, 0.05),
    out: size('Stands out', 0.5, 0.05, 1.5, 0.05),
    style: pick('Style', ['crown', 'line', 'shelf'], 'crown'),
    blocks: count('Blocks beneath', 0, 0, 24),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const { h, out } = o;
    const line: P2[] =
      o.style === 'crown'
        ? [
            [0, 0],
            [-out * 0.4, h * 0.12],
            [-out * 0.4, h * 0.4],
            [-out, h * 0.62],
            [-out, h],
            [0, h],
          ]
        : o.style === 'line'
          ? [
              [0, 0],
              [-out, 0],
              [-out, h - Math.min(out, h) * 0.6],
              [0, h],
            ]
          : [
              [0, 0],
              [-out, h * 0.3],
              [-out, h],
              [0, h],
            ];
    // In lengths too short for the skyline to keep: a street of them would cost it a good deal.
    const n = Math.ceil(o.w / 7.75 - 1e-6);
    for (let k = 0; k < n; k++)
      m.part('cornice', o.skin, (t) => {
        const [x0, x1] = [-o.w / 2 + (o.w * k) / n, -o.w / 2 + (o.w * (k + 1)) / n];
        prismX(t, line, x0, x1, { skip: ([a], [b]) => a === 0 && b === 0 });
      });
    // Under a metre tall, or the game would think they hold the cornice up and keep them from far away.
    const drop = Math.min(h * 0.6, 0.95 - h * 0.3);
    for (let k = 0; k < o.blocks; k++)
      m.part('cornice_block', o.skin, (t) => {
        const c = ((k + 0.5) / o.blocks - 0.5) * o.w;
        prismX(
          t,
          [
            [0, h * 0.3],
            [-out * 0.75, h * 0.3],
            [-out * 0.75, 0],
            [-out * 0.3, -drop],
            [0, -drop],
          ],
          c - 0.12,
          c + 0.12,
          { skip: ([a], [b]) => a === 0 && b === 0 },
        );
      });
  },
});

/**
 * A low wall round a flat roof, a side at a time: whole streets of flat roofs cost the skyline nothing, since the
 * game leaves each side out there, and the roof beneath is the block's own top.
 */
export const flatRim = piece({
  id: 'flat_rim',
  name: 'Roof edge',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 8, 1.5, 32),
    d: size('Depth', 6, 1.5, 32),
    h: size('Height', 0.75, 0.25, 2),
    thick: size('Thickness', 0.3, 0.2, 1, 0.05),
    sides: pick('Which sides', ['all', 'front and back', 'all but the front', 'all but the back'], 'all'),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const [x, z, k] = [o.w / 2, o.d / 2, o.thick];
    const part = (x0: number, x1: number, z0: number, z1: number) => {
      // No stretch is long enough to be kept as a line from far away.
      const n = Math.ceil((x1 - x0) / 7.75 - 1e-6);
      for (let i = 0; i < n; i++)
        m.part('roof_rim', o.skin, (t) =>
          box(t, x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, 0, o.h, z0, z1, ['y-']),
        );
    };
    if (o.sides !== 'all but the front') part(-x, x, -z, -z + k);
    if (o.sides !== 'all but the back') part(-x, x, z - k, z);
    if (o.sides === 'front and back') return;
    const long = 2 * (z - k);
    const n = Math.ceil(long / 7.75 - 1e-6);
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++)
        m.part('roof_rim', o.skin, (t) => {
          const [z0, z1] = [-z + k + (long * i) / n, -z + k + (long * (i + 1)) / n];
          box(t, s < 0 ? -x : x - k, s < 0 ? -x + k : x, 0, o.h, z0, z1, ['y-']);
        });
  },
});

/**
 * A gable that climbs in stairs, for whole streets of them: each step's coping is a part of its own, which the
 * skyline does without.
 */
export const flatStepGable = piece({
  id: 'flat_step_gable',
  name: 'Stair gable',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 8, 3, 16),
    h: size('Height', 5, 1.5, 10),
    steps: count('Steps', 4, 2, 7),
    peak: size('Top step’s width', 2, 0.5, 6),
    d: size('Thickness', 0.5, 0.25, 1.5),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    coping: pick('Coping', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const step = o.h / o.steps;
    const lid = Math.min(0.24, step * 0.4);
    const peak = Math.min(o.peak, o.w * 0.8);
    const half = (k: number) => (o.w - ((o.w - peak) * k) / (o.steps - 1)) / 2;
    const z = o.d / 2;
    m.part('gable', o.skin, (t) => {
      for (let k = 0; k < o.steps; k++)
        box(t, -half(k), half(k), k * step, (k + 1) * step - (k + 1 === o.steps ? lid : 0), -z, z, ['y-']);
    });
    for (let k = 0; k < o.steps; k++) {
      // The coping of a step is what the next one leaves bare: a piece either side, and the last one whole.
      const y = (k + 1) * step - (k + 1 === o.steps ? lid : 0);
      const cap = (x0: number, x1: number) =>
        m.part('coping', o.coping, (t) => box(t, x0, x1, y, y + lid, -z - 0.12, z + 0.12));
      if (k + 1 === o.steps) cap(-half(k) - 0.1, half(k) + 0.1);
      else
        for (const s of [-1, 1])
          cap(Math.min(s * half(k), s * half(k + 1)), Math.max(s * half(k), s * half(k + 1)));
    }
  },
});

/** Green that grows along an edge and hangs down over it, in tails of every length. */
export const flatTrail = piece({
  id: 'flat_trail',
  name: 'Hanging plants',
  shelf: 'garden',
  sits: 'wall',
  params: {
    w: size('Width', 4, 0.75, 16),
    drop: size('Longest tail', 1.75, 0.5, 6),
    n: count('Tails', 4, 1, 16),
    h: size('Stands up', 0.5, 0.25, 1.5),
    skin: pick('Colour', ['hedge', 'accent', 'sign', 'awning'], 'hedge'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('plants', o.skin, (t) =>
      tuft(t, [-x, x, -0.52, 0.3], [-x + 0.18, x - 0.18, -0.36, 0.16], -0.1, o.h, true),
    );
    m.part('trail', o.skin, (t) => {
      const step = o.w / o.n;
      const LONG = [0.7, 1, 0.45, 0.85, 0.6];
      for (let k = 0; k < o.n; k++) {
        const c = -x + (k + 0.5) * step;
        const e = Math.min(step * 0.42, 0.6);
        const tip: V3 = [c + (k % 2 ? 0.1 : -0.1) * e, -Math.max(0.3, o.drop * LONG[k % LONG.length]!), 0];
        const [a, b]: V3[] = [
          [c - e, -0.05, -0.46],
          [c + e, -0.05, -0.46],
        ];
        const [p, q]: V3[] = [
          [c - e, -0.05, 0],
          [c + e, -0.05, 0],
        ];
        tri(t, b!, tip, a!);
        tri(t, a!, tip, p!);
        tri(t, q!, tip, b!);
        quad(t, a!, p!, q!, b!);
      }
    });
  },
});

/** A pair of shutters for a window as wide as this, in a colour the game paints anew for each building. */
export const flatShutters = piece({
  id: 'flat_shutters',
  name: 'Painted shutters',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Window’s width', 1.25, 0.75, 4),
    h: size('Height', 2.25, 0.75, 4),
    leaf: size('Each one’s width', 0.5, 0.25, 1, 0.05),
    skin: pick('Colour', ['awning', 'roof', 'sign', 'accent', 'door'], 'awning'),
  },
  build(o, m) {
    for (const s of [-1, 1])
      m.part('shutter', o.skin, (t) => {
        const x = s * (o.w / 2 + 0.02 + o.leaf / 2);
        box(t, x - o.leaf / 2, x + o.leaf / 2, 0.02, o.h - 0.02, -0.12, 0, ['z+']);
      });
  },
});

/** A row of pointed stones along the top of a palace. */
export const flatCrest = piece({
  id: 'flat_crest',
  name: 'Pointed crest',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 8, 1, 32),
    n: count('Points', 7, 1, 24),
    h: size('Height', 1, 0.5, 3),
    d: size('Thickness', 0.3, 0.25, 1),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const step = o.w / o.n;
    const a = step * 0.36;
    for (let k = 0; k < o.n; k++)
      m.part('crest', o.skin, (t) => {
        const c = -o.w / 2 + step * (k + 0.5);
        const p: P2[] = [
          [c - a * 0.7, 0],
          [c + a * 0.7, 0],
          [c + a, o.h * 0.5],
          [c, o.h],
          [c - a, o.h * 0.5],
        ];
        prismZ(t, p, -o.d / 2, o.d / 2, { skip: ([, u], [, v]) => u === 0 && v === 0 });
      });
  },
});

/**
 * A mansard for a building in a row: steep tiles at the front (and at the back), a flat top, and plain walls at
 * its two ends for the neighbours to stand against.
 */
export const flatMansard = piece({
  id: 'flat_mansard',
  name: 'Mansard in a row',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 8, 2, 32),
    d: size('Depth of the walls', 10, 3, 24),
    rise: size('Rise', 3, 1, 8),
    lean: size('Leans in', 1, 0.25, 3),
    eave: size('Eaves', 0.25, 0, 1, 0.05),
    courses: count('Tile courses', 3, 1, 8),
    back: pick('At the back', ['tiles', 'wall'], 'tiles'),
    ends: pick('End walls', WALL_SKINS, 'wall'),
    deck: pick('Top', ['paving', 'metal', 'grass', 'wood'], 'paving'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const lean = Math.min(o.lean, z * 0.6);
    const tiled = o.back === 'tiles';
    const body: P2[] = [
      [-z, 0],
      [-z + lean, o.rise],
      [tiled ? z - lean : z, o.rise],
      [z, 0],
    ];
    m.part('gable', o.ends, (t) => prismX(t, body, -x, x));
    m.part('roof_deck', o.deck, (t) =>
      box(t, -x, x, o.rise, o.rise + 0.05, -z + lean + 0.1, (tiled ? z - lean : z) - 0.1, ['y-']),
    );
    const e = o.eave;
    for (const s of tiled ? [-1, 1] : [-1]) {
      m.part('roof', 'roof', (t) => {
        const p: P2[] = [
          [s * z, 0],
          [s * (z + e), 0],
          [s * (z + e), 0.18],
          [s * (z - lean + 0.14), o.rise + 0.2],
          [s * (z - lean - 0.2), o.rise + 0.2],
          [s * (z - lean - 0.2), o.rise],
          [s * (z - lean), o.rise],
        ];
        prismX(t, p, -x, x);
      });
      // Courses of tiles, each a part of its own no longer than the skyline leaves out.
      const [low, high]: [P2, P2] = [
        [s * (z + e), 0.18],
        [s * (z - lean + 0.14), o.rise + 0.2],
      ];
      const l = apart(low, high);
      const n: P2 = [(s * (high[1] - low[1])) / l, (s * (low[0] - high[0])) / l];
      const lap = 0.12;
      const parts = Math.max(1, Math.ceil(o.w / 7.8 - 1e-6));
      for (let k = 0; k < o.courses; k++) {
        const a = along(low, high, k / o.courses);
        const b = along(low, high, (k + 0.96) / o.courses);
        const c: P2 = [a[0] + n[0] * lap, a[1] + n[1] * lap];
        for (let j = 0; j < parts; j++)
          m.part('roof_tiles', 'roof', (t) =>
            prismX(t, [a, c, b], -x + (o.w * j) / parts, -x + (o.w * (j + 1)) / parts, {
              skip: (p, q) => (p === a && q === b) || (p === b && q === a),
            }),
          );
      }
    }
  },
});

/** A broad chimney stack with a row of pots, as terraces share. */
export const flatStack = piece({
  id: 'flat_stack',
  name: 'Chimney stack',
  shelf: 'roofs',
  sits: 'slope',
  params: {
    w: size('Width', 2.25, 0.75, 5),
    d: size('Depth', 0.9, 0.5, 2, 0.05),
    h: size('Height', 3, 1, 12),
    pots: count('Pots', 4, 0, 8),
    skin: pick('Colour', WALL_SKINS, 'accent'),
    pot: pick('Pots’ colour', ['accent', 'metal', 'roof', 'trim', 'sign'], 'metal'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const lid = 0.3;
    m.part('chimney', o.skin, (t) => box(t, -x, x, 0, o.h - lid, -z, z, ['y+', 'y-']));
    m.part('chimney_lid', 'trim', (t) => box(t, -x - 0.12, x + 0.12, o.h - lid, o.h, -z - 0.12, z + 0.12));
    for (let k = 0; k < o.pots; k++)
      m.part('chimney_pot', o.pot, (t) =>
        lathe(
          t,
          [
            [0.17, o.h],
            [0.14, o.h + 0.55],
            [0, o.h + 0.55],
          ],
          4,
          ((k + 0.5) / o.pots - 0.5) * o.w,
          0,
        ),
      );
  },
});

/** Painted stripes on a wall, as a beach hut has, following it up into its gable. */
export const flatStripes = piece({
  id: 'flat_stripes',
  name: 'Painted stripes',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 4, 1, 16),
    h: size('Height', 6, 1, 20),
    n: count('Stripes', 4, 1, 16),
    peak: size('Climbs into a gable', 0, 0, 8),
    way: pick('Run', ['up', 'across'], 'up'),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const z = 0.035;
    m.part('stripe', o.skin, (t) => {
      if (o.way === 'across') {
        const step = o.h / o.n;
        for (let k = 0; k < o.n; k++) strip(t, -o.w / 2, o.w / 2, (k + 0.25) * step, (k + 0.75) * step, z);
        return;
      }
      const step = o.w / o.n;
      const top = (u: number) => o.h + o.peak * (1 - Math.abs(u) / (o.w / 2));
      for (let k = 0; k < o.n; k++) {
        const [a, b] = [-o.w / 2 + (k + 0.25) * step, -o.w / 2 + (k + 0.75) * step];
        const ring: V3[] = [
          [b, 0, -z],
          [a, 0, -z],
          [a, top(a), -z],
          ...(o.peak && a < 0 && b > 0 ? [[0, top(0), -z] as V3] : []),
          [b, top(b), -z],
        ];
        cap(t, ring, [0, 0, -1]);
      }
    });
  },
});

// ---------------------------------------------------------------- green things

/** Ivy, or a wisteria in flower, that has climbed a wall by itself. */
export const flatIvy = piece({
  id: 'flat_ivy',
  name: 'Climbing plant',
  shelf: 'garden',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 0.75, 10),
    h: size('Height', 6, 1.5, 24),
    blooms: pick('In flower', ['none', 'sign', 'awning', 'accent', 'trim'], 'none'),
    n: count('Flowers', 5, 1, 12),
  },
  build(o, m) {
    const at = (p: P2): P2 => [p[0] * o.w, p[1] * o.h];
    const LINE: P2[] = [
      [0.1, 0],
      [0.16, 0.24],
      [0.42, 0.34],
      [0.5, 0.52],
      [0.3, 0.66],
      [0.36, 0.86],
      [0.08, 1],
      [-0.14, 0.84],
      [-0.4, 0.78],
      [-0.5, 0.58],
      [-0.26, 0.46],
      [-0.12, 0.26],
      [-0.1, 0],
    ];
    m.part('ivy', 'hedge', (t) => prismZ(t, LINE.map(at), -0.15, 0, { open: 'end' }));
    if (o.blooms === 'none') return;
    const SPOTS: P2[] = [
      [0.2, 0.42],
      [-0.24, 0.62],
      [0.1, 0.86],
      [0.14, 0.62],
      [-0.3, 0.72],
      [0.32, 0.5],
      [-0.02, 0.74],
      [0.02, 0.44],
      [0.22, 0.78],
      [-0.12, 0.54],
      [-0.4, 0.62],
      [0.0, 0.93],
    ];
    m.part('blooms', o.blooms, (t) => {
      const r = Math.min(0.32, o.w * 0.12);
      for (const p of SPOTS.slice(0, o.n)) {
        const [x, y] = at(p);
        const ring: V3[] = [
          [x + r, y, -0.19],
          [x, y - r * 1.5, -0.19],
          [x - r, y, -0.19],
          [x, y + r * 0.8, -0.19],
        ];
        cap(t, ring, [0, 0, -1]);
      }
    });
  },
});

/** A small tree for a balcony or a roof, in a tub. */
export const flatTree = piece({
  id: 'flat_tree',
  name: 'Tree in a tub',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 0.75, 0.25, 2.5),
    h: size('Height', 2.25, 0.75, 7),
    shape: pick('Shape', ['round', 'tall', 'broad'], 'round'),
    trunk: size('Trunk', 0.5, 0, 3),
    tub: pick('Tub', ['none', 'trim', 'wood', 'accent', 'metal', 'sign'], 'trim'),
  },
  build(o, m) {
    const y0 = o.tub === 'none' ? 0 : 0.42;
    const trunk = Math.min(o.trunk, Math.max(0, o.h - y0 - 0.3));
    if (o.tub !== 'none')
      m.part('planter', o.tub, (t) => {
        const b = Math.max(0.22, o.r * 0.55);
        box(t, -b, b, 0, y0, -b, b, ['y-']);
      });
    if (trunk > 0)
      m.part('trunk', 'wood', (t) => box(t, -0.09, 0.09, y0, y0 + trunk + 0.15, -0.09, 0.09, ['y+', 'y-']));
    const high = o.h - y0 - trunk;
    const SHAPES: Record<string, P2[]> = {
      round: [
        [0, 0],
        [0.95, 0.3],
        [0.8, 0.74],
        [0, 1],
      ],
      tall: [
        [0, 0],
        [1, 0.16],
        [0.62, 0.62],
        [0, 1],
      ],
      broad: [
        [0, 0],
        [1, 0.45],
        [0.62, 0.86],
        [0, 1],
      ],
    };
    m.part('crown', 'hedge', (t) =>
      lathe(
        t,
        SHAPES[o.shape]!.map(([a, b]): P2 => [a * o.r, y0 + trunk + b * high]),
        5,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    const b = Math.max(0.22, (o.r as number) * 0.55);
    box(t, -b, b, 0, o.tub === 'none' ? 0.05 : 0.42, -b, b);
    // The trunk goes up into the leaves.
    box(t, -0.12, 0.12, 0, o.h as number, -0.12, 0.12);
    return t;
  },
});

/** Four posts and a roof of slats with something growing over it: shade on a roof. */
export const flatPergola = piece({
  id: 'flat_pergola',
  name: 'Pergola',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 4, 1.5, 12),
    d: size('Depth', 3, 1.5, 10),
    h: size('Height', 2.5, 1.75, 4),
    slats: count('Slats', 5, 2, 12),
    skin: pick('Colour', ['wood', 'trim', 'metal', 'accent'], 'wood'),
    green: yes('Grown over', true),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.part('pergola_post', o.skin, (t) => {
          const [p, q] = [a * (x - 0.15), b * (z - 0.15)];
          box(t, p - 0.1, p + 0.1, 0, o.h - 0.2, q - 0.1, q + 0.1, ['y-', 'y+']);
        });
    for (const b of [-1, 1])
      m.part('pergola_beam', o.skin, (t) =>
        box(t, -x, x, o.h - 0.2, o.h, b * (z - 0.15) - 0.1, b * (z - 0.15) + 0.1),
      );
    for (let k = 0; k < o.slats; k++)
      m.part('pergola_slat', o.skin, (t) => {
        const c = -x + 0.2 + ((o.w - 0.4) * k) / (o.slats - 1);
        box(t, c - 0.08, c + 0.08, o.h, o.h + 0.16, -z - 0.2, z + 0.2, ['y-']);
      });
    if (o.green)
      m.part('pergola_green', 'hedge', (t) =>
        tuft(
          t,
          [-x * 0.35, x + 0.05, -z * 0.9, z * 0.55],
          [-x * 0.2, x * 0.86, -z * 0.7, z * 0.35],
          o.h + 0.05,
          o.h + 0.5,
          true,
        ),
      );
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -99, 99, (o.h as number) - 0.2, o.h as number, -99, 99);
    return t;
  },
});
