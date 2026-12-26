import type { Recipe, Setting, Use } from '../models/kit/recipe';
import { tileOfPiece, type Fit, type Tile } from './catalogue';
import { inOwnColours, keepColours } from './paint';
import {
  backInside,
  floorAt,
  hostOf,
  hungOn,
  inTheWay,
  isBase,
  isRing,
  onTheWall,
  open,
  pastOf,
  pointOn,
  topsOf,
  wallsOf,
  withSetting,
  type OnTop,
  type OnWall,
} from './site';
import {
  along,
  boxesMeet,
  boxOf,
  drop,
  facesOf,
  facing,
  hitUse,
  onWall,
  pieceOf,
  settingsOf,
  shapeOf,
  snap,
  type Box,
} from './shapes';

/**
 * Where a piece goes when it is tapped on the tray: a window in the first free bay of the wall that faces the
 * player, a roof on top, sized to what is under it, a tree on the grass. It always goes somewhere, and what it is
 * given to stand on decides its size, so the first tap is already right most of the time.
 */

export interface Placed {
  pieces: Use[];
  /** The new piece in them. */
  i: number;
}

/** From the building towards whoever looks at it: a direction on the ground, one long. */
export type Eye = readonly [number, number];

/** A storey, as "another floor" adds one (m). */
export const STOREY = 3;

const n = (o: Record<string, Setting>, k: string, or = 0) => (typeof o[k] === 'number' ? o[k] : or);
const has = (p: string, k: string) => k in pieceOf({ p }).params;
const fitOf = (u: Use): Fit | null => tileOfPiece(u.p)?.fit ?? null;

/** A new piece on its own, its settings in range. */
export function useOf(t: Pick<Tile, 'p' | 'o'>, change: Record<string, Setting> = {}): Use {
  return withSetting({ p: t.p, at: [0, 0, 0], o: { ...t.o } }, change);
}

const at = (u: Use, x: number, y: number, z: number, turn = u.turn ?? 0): Use => {
  const { turn: _t, ...rest } = u;
  return { ...rest, at: [snap(x), Math.max(0, snap(y)), snap(z)], ...(turn ? { turn } : {}) };
};

const setIn = (u: Use, change: Record<string, number>) => {
  const own: Record<string, Setting> = {};
  for (const [k, v] of Object.entries(change)) if (has(u.p, k)) own[k] = v;
  return withSetting(u, own);
};

/** The settings that make a thing bigger or smaller all round. */
const SIZES = 'w d r s l h size ring rise legs neck base cup thick span foot tall apart gap wide out'.split(
  ' ',
);
export function scaled(u: Use, k: number): Use {
  const o = settingsOf(u);
  const params = pieceOf(u).params;
  const out: Record<string, Setting> = {};
  for (const key of SIZES)
    if (params[key]?.kind === 'size' && typeof o[key] === 'number')
      out[key] = Math.round(o[key] * k * 20) / 20;
  return withSetting(u, out);
}

// ---- walls

/** The walls that look at the player, the best to build on first. */
export function wallsFacing(uses: readonly Use[], eye: Eye, prefer = -1): OnWall[] {
  const score = (w: OnWall) => {
    const [nx, nz] = facing(w.turn);
    const look = nx * eye[0] + nz * eye[1];
    return look * Math.sqrt(Math.min(w.area, 90)) * (w.i === prefer ? 2.5 : 1) * (look > 0.3 ? 1 : 0.05);
  };
  return wallsOf(uses)
    .map((w) => ({ w, s: score(w) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.w);
}

/** The heights a wall's storeys begin at: three metres each, what is left over in the lowest. */
export function storeysOf(w: Pick<OnWall, 'y0' | 'y1'>): number[] {
  const h = w.y1 - w.y0;
  const k = Math.max(1, Math.round((h - 0.25) / (STOREY + 0.1)));
  return Array.from({ length: k }, (_, i) => (i ? w.y1 - STOREY * (k - i) : w.y0));
}

/** The middles of a wall's bays for something so wide, from the middle out. */
export function baysOf(w: Pick<OnWall, 'u0' | 'u1'>, wide: number, gap = 0.75): number[] {
  const width = w.u1 - w.u0;
  const mid = (w.u0 + w.u1) / 2;
  const k = Math.max(1, Math.floor((width - 0.3 + gap - 0.35) / (wide + gap)));
  let step = snap(width / k, 0.25);
  while (k > 1 && (k - 1) * step + wide > width - 0.3 && step > wide + 0.1) step -= 0.25;
  const out = Array.from({ length: k }, (_, i) => mid + (i - (k - 1) / 2) * step);
  // The middle first, then a pair at a time, the left one first.
  return out.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
}

/** Set a piece on a wall, the middle of its foot at (u, y). */
export const hang = (p: Use, w: Pick<OnWall, 'turn' | 'c'> & { lean?: number }, u: number, y: number): Use =>
  at(p, ...pointOn(w, u, y), w.turn);

interface Spot {
  w: OnWall;
  u: number;
  y: number;
}

/** The first of these places where the piece hangs on wall, in the open, over nothing else. */
function firstFree(uses: readonly Use[], p: Use, spots: Iterable<Spot>, gap = 0.1): Spot | null {
  const { box } = shapeOf(p);
  let lastWall: OnWall | null = null;
  let hung: ReturnType<typeof hungOn> = [];
  for (const s of spots) {
    if (s.w !== lastWall) [lastWall, hung] = [s.w, hungOn(uses, s.w)];
    const r = { u0: s.u + box.x0, u1: s.u + box.x1, y0: s.y + box.y0, y1: s.y + box.y1 };
    if (hung.some((v) => r.u0 < v.u1 + gap && r.u1 > v.u0 - gap && r.y0 < v.y1 + gap && r.y1 > v.y0 - gap))
      continue;
    const [ny0, ny1] = [Math.max(r.y0, s.w.y0 + 0.02), Math.min(r.y1, s.w.y1 - 0.02)];
    if (!onTheWall(s.w, r.u0, r.u1, ny0, ny1)) continue;
    if (!open(uses, s.w, s.u, (ny0 + ny1) / 2)) continue;
    return s;
  }
  return null;
}

/** As narrow as the wall lets it be. */
function toWall(p: Use, w: OnWall): Use {
  const { box } = shapeOf(p);
  const wide = box.x1 - box.x0;
  const room = w.u1 - w.u0 - 0.3;
  return wide > room && has(p.p, 'w') ? setIn(p, { w: n(settingsOf(p), 'w') - (wide - room) }) : p;
}

function inBays(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = wallsFacing(uses, eye, prefer);
  const { box } = shapeOf(p);
  const [wide, tall] = [box.x1 - box.x0, box.y1 - box.y0];
  function* spots(): Generator<Spot> {
    for (const w of walls)
      for (const [k, floor] of storeysOf(w).entries()) {
        const next = storeysOf(w)[k + 1] ?? w.y1;
        const sill = Math.min(0.9, Math.max(0.25, next - floor - tall - 0.4));
        // In line with what is in this storey already.
        const same = hungOn(uses, w).find((v) => uses[v.i]!.p === p.p && v.y0 >= floor && v.y0 < next);
        const y = same ? uses[same.i]!.at[1] : floor + sill - box.y0;
        for (const u of baysOf(w, wide)) yield { w, u, y };
      }
  }
  const s = firstFree(uses, p, spots());
  if (s) return hang(p, s.w, s.u, s.y);
  const w = walls[0];
  if (!w) return null;
  return hang(p, w, (w.u0 + w.u1) / 2, Math.min(w.y0 + 0.9, Math.max(w.y0, w.y1 - tall - 0.2)));
}

/** Walls that come down to the ground. */
const low = (walls: OnWall[]) => {
  const foot = walls.filter((w) => w.y0 < 0.5 && w.y1 - w.y0 >= 1.75);
  return foot.length ? foot : walls;
};

/** Doors, windows of a shop and what else is a way in or out at the foot of a wall. */
const OPENING = new Set<Fit>(['foot', 'front']);
const opensAt = (uses: readonly Use[], w: OnWall) =>
  hungOn(uses, w).filter((v) => OPENING.has(fitOf(uses[v.i]!)!));

function atFoot(uses: readonly Use[], given: Use, eye: Eye, prefer: number): Use | null {
  const walls = low(wallsFacing(uses, eye, prefer));
  function* spots(p: Use): Generator<Spot> {
    const { box } = shapeOf(p);
    const y = (w: OnWall) => Math.max(0.1, w.y0) - box.y0;
    for (const w of walls) {
      // The way in is in the middle; the next ones close beside it, on one side and the other.
      const [mid, step] = [(w.u0 + w.u1) / 2, snap(box.x1 - box.x0 + 0.75, 0.25)];
      for (let k = 0; k * step < (w.u1 - w.u0) / 2; k++)
        for (const s of k ? [-k, k] : [0]) yield { w, u: mid + s * step, y: y(w) };
      for (const u of baysOf(w, box.x1 - box.x0, 0.5)) yield { w, u, y: y(w) };
    }
  }
  const s = firstFree(uses, given, spots(given));
  if (s) return hang(given, s.w, s.u, s.y);
  const w = walls[0];
  return w ? hang(toWall(given, w), w, (w.u0 + w.u1) / 2, Math.max(0.1, w.y0)) : null;
}

/** What windows are, and what is put on them: they make way for a door. */
const MAKES_WAY = new Set<Fit>(['bay', 'sill', 'shutter']);

/** A row or a stack without those of its copies that are in the way: what is left of it, in as few pieces. */
function rowWithout(v: Use, inWay: (across: number, level: number) => boolean): Use[] {
  const [across, apart] = v.row ?? [1, 0];
  const [levels, storey] = v.up ?? [1, 0];
  const { row: _r, up: _u, ...one } = v;
  const [ax, az] = along(v.turn ?? 0);
  const f = v.flip ? -1 : 1;
  const out: Use[] = [];
  const add = (k0: number, k: number, j0: number, j: number) => {
    if (k < 1 || j < 1) return;
    const s = (k0 + (k - 1) / 2 - (across - 1) / 2) * apart * f;
    const [x, y, z] = v.at;
    out.push({
      ...one,
      at: [snap(x + ax * s, 0.05), snap(y + j0 * storey, 0.05), snap(z + az * s, 0.05)],
      ...(k > 1 ? { row: [k, apart] } : {}),
      ...(j > 1 ? { up: [j, storey] } : {}),
    });
  };
  for (let j = 0; j < levels; j++) {
    const hit = Array.from({ length: across }, (_, k) => inWay(k, j));
    if (!hit.includes(true)) {
      // Every level from here to the next one that is hit, in one piece.
      let to = j + 1;
      while (to < levels && !Array.from({ length: across }, (_, k) => inWay(k, to)).includes(true)) to++;
      add(0, across, j, to - j);
      j = to - 1;
      continue;
    }
    for (let k = 0; k < across; k++) {
      if (hit[k]) continue;
      let to = k + 1;
      while (to < across && !hit[to]) to++;
      add(k, to - k, j, 1);
      k = to;
    }
  }
  return out;
}

/**
 * A way in for a front that has none, and windows from end to end: the door takes the place of the one nearest
 * its middle (nobody wants the front door round the side). Null when there is room as it is.
 */
function doorInstead(uses: readonly Use[], given: Use, eye: Eye, prefer: number): Placed | null {
  const w = low(wallsFacing(uses, eye, prefer))[0];
  if (!w || opensAt(uses, w).length) return null;
  const p = toWall(given, w);
  const { box } = shapeOf(p);
  const y = Math.max(0.1, w.y0) - box.y0;
  const bays = baysOf(w, box.x1 - box.x0, 0.5);
  if (
    firstFree(
      uses,
      p,
      bays.map((u) => ({ w, u, y })),
    )
  )
    return null;
  const mid = (w.u0 + w.u1) / 2;
  const top = y + box.y1;
  // Each window at the foot of the wall, by the middle of every copy.
  const spots: number[] = [];
  const copyAt = (v: Use, k: number, j: number) => {
    const { row: _r, up: _u, ...one } = v;
    const [ax, az] = along(v.turn ?? 0);
    const s = (k - ((v.row?.[0] ?? 1) - 1) / 2) * (v.row?.[1] ?? 0) * (v.flip ? -1 : 1);
    return onWall({ ...one, at: [v.at[0] + ax * s, v.at[1] + j * (v.up?.[1] ?? 0), v.at[2] + az * s] });
  };
  const hung = new Set(hungOn(uses, w).map((v) => v.i));
  for (const i of hung) {
    const v = uses[i]!;
    if (fitOf(v) !== 'bay') continue;
    for (let k = 0; k < (v.row?.[0] ?? 1); k++) {
      const c = copyAt(v, k, 0);
      if (c.y0 < top) spots.push((c.u0 + c.u1) / 2);
    }
  }
  const u = spots.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b)[0];
  if (u === undefined) return null;
  const pieces = uses.flatMap((v, i) => {
    if (!hung.has(i) || !MAKES_WAY.has(fitOf(v)!)) return [v];
    const inWay = (k: number, j: number) => {
      const c = copyAt(v, k, j);
      return (
        c.u0 < u + box.x1 + 0.1 && c.u1 > u + box.x0 - 0.1 && c.y0 < top + 0.1 && c.y1 > y + box.y0 - 0.1
      );
    };
    return rowWithout(v, inWay);
  });
  return { pieces: [...pieces, hang(p, w, u, y)], i: pieces.length };
}

/** As wide as the wall: a shop window. One is there already: the next wall round. */
function acrossFront(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = low(wallsFacing(uses, eye, prefer));
  const w =
    walls.find((v) => !opensAt(uses, v).length && open(uses, v, (v.u0 + v.u1) / 2, v.y0 + 1)) ?? walls[0];
  if (!w) return null;
  // Beside the door that is there, or the whole wall.
  const wide = Math.min(16, snap(w.u1 - w.u0 - 0.6, 0.25));
  const panes = Math.max(1, Math.round(wide / 2.75));
  const h = Math.min(n(settingsOf(p), 'h', 2.75), w.y1 - w.y0 - 0.3);
  return hang(setIn(p, { w: wide, panes, h }), w, (w.u0 + w.u1) / 2, Math.max(0.1, w.y0));
}

/** Over an opening that has nothing over it yet. */
function overOpening(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = low(wallsFacing(uses, eye, prefer));
  const covers = (w: OnWall) => hungOn(uses, w).filter((v) => fitOf(uses[v.i]!) === 'over');
  for (const w of walls) {
    const over = covers(w);
    const spots = [
      ...opensAt(uses, w),
      ...hungOn(uses, w).filter((v) => fitOf(uses[v.i]!) === 'bay' && v.y0 < w.y0 + 2),
    ].filter((v) => !over.some((c) => c.u0 < v.u1 - 0.1 && c.u1 > v.u0 + 0.1));
    // A way in before a window, then the widest.
    const way = (v: { i: number }) => (OPENING.has(fitOf(uses[v.i]!)!) ? 1 : 0);
    const o = spots.sort((a, b) => way(b) - way(a) || b.u1 - b.u0 - (a.u1 - a.u0))[0];
    if (!o) continue;
    const mid = (o.u0 + o.u1) / 2;
    const wide = Math.min(16, w.u1 - w.u0, snap(o.u1 - o.u0 + 0.5, 0.25));
    const q = fitWidth(p, wide);
    const { box } = shapeOf(q);
    const y = Math.min(w.y1 - 0.02 - Math.max(0, box.y1), o.y1 + (box.y0 < -0.3 ? 0.65 : 0.1));
    return hang(q, w, mid, y);
  }
  // Every opening has one: in the middle of a wall that has none there, or above those there are.
  const places = walls.map((w) => {
    const q = fitWidth(p, Math.min(6, w.u1 - w.u0));
    const { box } = shapeOf(q);
    const [mid, half] = [(w.u0 + w.u1) / 2, (box.x1 - box.x0) / 2];
    const y = Math.min(w.y1 - box.y1, w.y0 + 3.4);
    const there = covers(w).filter((c) => c.u0 < mid + half - 0.1 && c.u1 > mid - half + 0.1);
    const above = Math.max(y, ...there.map((c) => c.y1 + 0.3 - box.y0));
    return { w, q, mid, y, above, free: !there.length, fits: above + box.y1 <= w.y1 };
  });
  const at = places.find((x) => x.free) ?? places.find((x) => x.fits) ?? places[0];
  return at ? hang(at.q, at.w, at.mid, at.free || !at.fits ? at.y : at.above) : null;
}

/** How many of what runs along a piece suit its width. */
const EVERY: Record<string, [key: string, metres: number, must?: 'odd' | 'even']> = {
  awning: ['stripes', 1, 'odd'],
  film_canopy: ['lamps', 1],
  icing: ['n', 1.1],
  bulbs: ['n', 0.9],
  bunting: ['n', 0.75],
  flat_trail: ['n', 1],
  timbers: ['bays', 1.4],
  flat_stripes: ['n', 0.6, 'odd'],
  // (An arch in the middle, and a gap between two pillars: that is where the door is.)
  arcade: ['n', 2.2, 'odd'],
  pillars: ['n', 2.75, 'even'],
  veranda: ['posts', 1.8],
  hs_street_verandah: ['posts', 2.5],
  fence: ['n', 1],
  saw_roof: ['teeth', 3.5],
  hs_grand_window: ['across', 1.5],
};
export function fitWidth(p: Use, w: number): Use {
  const e = EVERY[p.p];
  let count = e ? Math.max(1, Math.round(w / e[1])) : 0;
  if (e?.[2] && count % 2 === (e[2] === 'odd' ? 0 : 1)) count++;
  return setIn(p, { w, ...(e ? { [e[0]]: count } : {}) });
}

function signBoard(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const w = low(wallsFacing(uses, eye, prefer))[0];
  if (!w) return null;
  const hung = hungOn(uses, w);
  const mid = (w.u0 + w.u1) / 2;
  if (!has(p.p, 'w')) {
    // One that sticks out: at the wall's end, over people's heads.
    const { box } = shapeOf(p);
    const tall = box.y1 - box.y0;
    const y = tall > 2 ? Math.max(2.4, w.y1 - tall) : Math.min(w.y1 - 0.2, 3.3);
    const ends = [w.u1 - 0.4, w.u0 + 0.4];
    const free = ends.find((u) => !hung.some((v) => fitOf(uses[v.i]!) === 'board' && v.u0 < u && v.u1 > u));
    return hang(p, w, free ?? ends[0]!, y - Math.min(0, tall > 2 ? box.y0 : 0));
  }
  const q = setIn(p, { w: Math.min(n(settingsOf(p), 'w', 4), w.u1 - w.u0 - 0.5) });
  const h = n(settingsOf(q), 'h', 0.75);
  const under = hung.filter((v) => v.u0 < mid + 1 && v.u1 > mid - 1).map((v) => v.y1);
  const wanted = Math.max(w.y0 + 2.6, ...under.filter((y) => y < w.y0 + 4.5)) + 0.1;
  // No wall left over the awning: it stands on the wall's edge, as many a shop's does.
  const y = wanted + h > w.y1 - 0.05 ? (w.y1 - h > wanted - 0.15 ? w.y1 - h - 0.05 : w.y1 - 0.1) : wanted;
  return hang(q, w, mid, y);
}

function highUp(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = wallsFacing(uses, eye, prefer);
  const looks = (w: OnWall) => {
    const [nx, nz] = facing(w.turn);
    return nx * eye[0] + nz * eye[1] > 0.3;
  };
  const near = walls.filter(looks).sort((a, b) => b.y1 - a.y1);
  for (let k = 1; k >= 0.45; k -= 0.18) {
    const q = scaled(p, k);
    const { box } = shapeOf(q);
    function* spots(): Generator<Spot> {
      for (const w of near)
        for (let y = w.y1 - box.y1 - 0.3; y + box.y0 > w.y0 + 0.1; y -= 0.25)
          yield { w, u: (w.u0 + w.u1) / 2, y: snap(y, 0.05) };
    }
    const s = firstFree(uses, q, spots(), 0.05);
    if (s) return hang(q, s.w, s.u, s.y);
  }
  const w = walls[0];
  if (!w) return null;
  return hang(p, w, (w.u0 + w.u1) / 2, Math.max(w.y0 - shapeOf(p).box.y0, w.y1 - shapeOf(p).box.y1 - 0.3));
}

function acrossTop(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = wallsFacing(uses, eye, prefer);
  const w = walls.find((v) => !hungOn(uses, v).some((h) => uses[h.i]!.p === p.p)) ?? walls[0];
  if (!w) return null;
  const q = fitWidth(p, Math.min(32, w.u1 - w.u0 - (p.p === 'icing' ? 0 : 0.3)));
  const { box } = shapeOf(q);
  return hang(q, w, (w.u0 + w.u1) / 2, w.y1 - Math.max(0.02, box.y1 + (p.p === 'icing' ? 0 : 0.1)));
}

function allOver(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const walls = wallsFacing(uses, eye, prefer).filter((w) => w.y1 - w.y0 >= 1.5);
  const w = walls.find((v) => !hungOn(uses, v).some((h) => uses[h.i]!.p === p.p)) ?? walls[0];
  if (!w) return null;
  const h = w.y1 - w.y0;
  const q = setIn(fitWidth(p, w.u1 - w.u0), {
    h,
    rows: Math.max(1, Math.round(h / STOREY)),
    storeys: Math.max(1, Math.round(h / STOREY)),
  });
  return hang(q, w, (w.u0 + w.u1) / 2, w.y0);
}

/** At a window that has none: as wide as it, and in as many copies. */
function atWindow(uses: readonly Use[], p: Use, eye: Eye, prefer: number, sill: boolean): Use | null {
  const dressed = (v: Use) =>
    uses.some(
      (k) =>
        k.p === p.p &&
        (k.turn ?? 0) === (v.turn ?? 0) &&
        Math.hypot(k.at[0] - v.at[0], k.at[2] - v.at[2]) < 0.4 &&
        Math.abs(k.at[1] - v.at[1]) < 1.2,
    );
  const isWindow = (v: Use) => fitOf(v) === 'bay' && v.p !== 'panel';
  const pick = (list: number[]) => list.find((i) => isWindow(uses[i]!) && !dressed(uses[i]!));
  const i =
    (prefer >= 0 ? pick([prefer]) : undefined) ??
    pick(
      wallsFacing(uses, eye).flatMap((w) =>
        hungOn(uses, w)
          .sort((a, b) => a.y0 - b.y0 || Math.abs(a.u0 + a.u1) - Math.abs(b.u0 + b.u1))
          .map((v) => v.i),
      ),
    );
  if (i === undefined) return null;
  const v = uses[i]!;
  const o = settingsOf(v);
  const q = sill
    ? setIn(p, { w: n(o, 'w', 1.25) + 0.25 })
    : setIn(p, { w: n(o, 'w', 1.25), h: n(o, 'h', 1.5) });
  return {
    ...at(q, v.at[0], sill ? v.at[1] - 0.45 : v.at[1], v.at[2], v.turn ?? 0),
    ...(v.row ? { row: v.row } : {}),
    ...(v.up ? { up: v.up } : {}),
  };
}

function fromStorey(uses: readonly Use[], given: Use, eye: Eye, prefer: number): Use | null {
  // Upstairs first, wherever there is one: a wall of its own on top of another, or one of two floors and more.
  // (Of the walls that look at the player: nothing goes round the back while there is room in front.)
  const upstairs = (w: OnWall) => {
    const [nx, nz] = facing(w.turn);
    return nx * eye[0] + nz * eye[1] > 0.3 && (w.y0 > 2 || storeysOf(w).length > 1);
  };
  const faced = wallsFacing(uses, eye, prefer);
  const walls = [...faced.filter(upstairs), ...faced.filter((w) => !upstairs(w))];
  for (const w of walls) {
    const floors = storeysOf(w);
    const p = setIn(toWall(given, w), {
      floors: Math.max(1, floors.length - 1),
      n: Math.max(1, floors.length - 1),
    });
    const { box } = shapeOf(p);
    // Balconies may have windows and doors behind them: only another balcony is in the way.
    const hung = hungOn(uses, w).filter((v) => fitOf(uses[v.i]!) === 'storey');
    // (With one floor only, as high as the wall lets it be: its doors don't reach over the roof.)
    const high = Math.min(w.y1 - Math.max(1.2, box.y1 + 0.1), w.y0 + 2.4);
    const from = floors.length > 1 ? floors.slice(1) : [Math.max(w.y0 + 0.25, high)];
    for (const y of from)
      for (const u of baysOf(w, box.x1 - box.x0)) {
        const r = { u0: u + box.x0, u1: u + box.x1, y0: y, y1: y + Math.max(1, box.y1) };
        if (hung.some((v) => r.u0 < v.u1 && r.u1 > v.u0 && r.y0 < v.y1 && r.y1 > v.y0)) continue;
        if (!open(uses, w, u, y + 0.5)) continue;
        return hang(p, w, u, y);
      }
  }
  const w = walls[0];
  return w ? hang(toWall(given, w), w, (w.u0 + w.u1) / 2, Math.min(w.y1 - 1, w.y0 + 2.5)) : null;
}

/** At the front door, on the ground: a porch, steps; or along the wall: a veranda, arches, pillars. */
function atStep(uses: readonly Use[], given: Use, eye: Eye, prefer: number): Use | null {
  const walls = low(wallsFacing(uses, eye, prefer));
  const stands = pieceOf(given).sits !== 'wall';
  const wide = ['veranda', 'arcade', 'pillars'].includes(given.p);
  const taken = (w: OnWall, u: number) =>
    uses.some((v) => {
      if (v.p !== given.p || (v.turn ?? 0) !== w.turn) return false;
      const r = onWall(v);
      return u > r.u0 && u < r.u1;
    });
  for (const w of walls) {
    let p = given;
    if (wide)
      p = setIn(fitWidth(p, Math.min(16, w.u1 - w.u0 - 0.25)), {
        // (Pillars go up to the roof.)
        h: p.p === 'pillars' ? Math.min(6, w.y1 - w.y0) : Math.min(n(settingsOf(p), 'h'), w.y1 - w.y0 - 0.25),
      });
    if (p.p === 'flat_bow') p = setIn(p, { storeys: Math.max(1, storeysOf(w).length), h: STOREY });
    const door = opensAt(uses, w).find((v) => ['door', 'roll_door', 'barn_door'].includes(uses[v.i]!.p));
    const mid = (w.u0 + w.u1) / 2;
    const { box } = shapeOf(p);
    const spots =
      wide || !door || p.p === 'bay' || p.p === 'flat_bow'
        ? baysOf(w, box.x1 - box.x0)
        : [(door.u0 + door.u1) / 2, ...baysOf(w, box.x1 - box.x0)];
    const hung = p.p === 'bay' || p.p === 'flat_bow' ? hungOn(uses, w) : [];
    const u = spots.find(
      (s) => !taken(w, s) && !hung.some((v) => s + box.x0 < v.u1 && s + box.x1 > v.u0 && v.y0 < w.y0 + 2.5),
    );
    if (u === undefined) continue;
    const y = p.p === 'bay' ? Math.max(0.1, w.y0) : Math.max(0, w.y0 < 0.3 ? 0 : w.y0);
    if (!stands) return hang(p, w, u, y);
    // It stands clear of the wall: a row of pillars, a column.
    const [nx, nz] = facing(w.turn);
    const [x, , z] = pointOn(w, p.p === 'column' ? u : mid, 0);
    const off = 1;
    return at(p, x + nx * off, y, z + nz * off, w.turn);
  }
  const w = walls[0];
  return w ? hang(given, w, (w.u0 + w.u1) / 2, Math.max(0, w.y0)) : null;
}

function upWall(uses: readonly Use[], given: Use, eye: Eye, prefer: number): Use | null {
  const walls = wallsFacing(uses, eye, prefer);
  for (const w of walls) {
    const p = setIn(given, { h: Math.max(0.5, w.y1 - w.y0) });
    const { box } = shapeOf(p);
    const half = (box.x1 - box.x0) / 2;
    const hung = hungOn(uses, w);
    const wide = w.u1 - w.u0;
    const spots = [w.u0 + half, w.u1 - half];
    const inner = Math.max(0, Math.round(wide / 3) - 1);
    for (let k = 1; k <= inner; k++) spots.push(snap(w.u0 + half + ((wide - 2 * half) * k) / (inner + 1)));
    const u = spots.find((s) => !hung.some((v) => s - half < v.u1 - 0.05 && s + half > v.u0 + 0.05));
    if (u !== undefined) return hang(p, w, u, w.y0);
  }
  const w = walls[0];
  return w ? hang(setIn(given, { h: w.y1 - w.y0 }), w, (w.u0 + w.u1) / 2, w.y0) : null;
}

// ---- bodies and what lies over them

const plotOf = (r: Pick<Recipe, 'w' | 'd'>) => {
  const wide = r.w <= 10 ? r.w - 1 : r.w <= 18 ? r.w * 0.66 : r.w * 0.62;
  const [front, back] = r.d <= 10 ? [1.75, 0.75] : r.d <= 18 ? [3.25, 4.25] : [r.d * 0.17, r.d * 0.33];
  return { wide: snap(wide, 0.5), deep: snap(r.d - front - back, 0.5), front };
};

/** Walls to live in: the pieces a roof goes on. */
export const isBody = (u: Use) => {
  const f = fitOf(u);
  return (
    (f === 'body' || f === 'tower' || (pieceOf(u).shelf === 'walls' && pieceOf(u).sits === 'ground')) &&
    facesOf(u).tops.length > 0
  );
};

/** The top of a body: its highest wide one. */
export function roofOf(u: Use): OnTop | null {
  const t = facesOf(u).tops.filter((x) => x.area >= 1.5);
  const y = Math.max(...t.map((x) => x.y));
  const top = t.find((x) => x.y === y);
  return top ? { ...top, i: -1 } : null;
}

/** What lies over a body: its roof, or the next body, if it has one. */
export function overBody(uses: readonly Use[], i: number): number {
  const top = roofOf(uses[i]!);
  if (!top) return -1;
  const area = (top.x1 - top.x0) * (top.z1 - top.z0);
  return uses.findIndex((v, k) => {
    if (k === i || pieceOf(v).sits === 'wall' || isRing(v) || v.p === 'green_edge') return false;
    if (Math.abs(v.at[1] - top.y) > 0.3) return false;
    const b = boxOf(v);
    const over =
      Math.max(0, Math.min(b.x1, top.x1) - Math.max(b.x0, top.x0)) *
      Math.max(0, Math.min(b.z1, top.z1) - Math.max(b.z0, top.z0));
    return over > area * 0.55;
  });
}

const round = (u: Use): number => {
  const o = settingsOf(u);
  if (u.p === 'turret') return n(o, 'r');
  if (u.p === 'taper_tower') return Math.max(0.75, n(o, 'r') - n(o, 'lean') * n(o, 'h'));
  return 0;
};

function newBody(r: Recipe, uses: Use[], given: Use, prefer: number, tower: boolean): Use {
  const plot = plotOf(r);
  const bodies = uses.map((u, i) => (isBody(u) ? i : -1)).filter((i) => i >= 0);
  if (!bodies.length) {
    let p = given;
    if (!tower) {
      const tall = n(settingsOf(p), 'floors') > 1 || n(settingsOf(p), 'h') > 10;
      const [w, d] = tall ? [Math.min(plot.wide, 12), Math.min(plot.deep, 12)] : [plot.wide, plot.deep];
      p = setIn(p, {
        w,
        d: p.p === 'flat_archway' ? Math.min(d, 5) : d,
        h: p.p === 'block' ? 3.5 : n(settingsOf(p), 'h'),
      });
    } else if (r.w > 10) p = scaled(p, 1.35);
    const b = shapeOf(p).box;
    return at(p, 0, 0, -r.d / 2 + plot.front - b.z0);
  }
  if (tower) {
    // At a corner of the biggest: the front ones first, then the back.
    const big = bodies.reduce((a, b) => (area(uses[b]!) > area(uses[a]!) ? b : a));
    const b = boxOf(uses[prefer >= 0 && bodies.includes(prefer) ? prefer : big]!);
    const p = setIn(given, { h: Math.min(60, b.y1 - b.y0 + 2) });
    for (const [x, z] of [
      [b.x1, b.z0],
      [b.x0, b.z0],
      [b.x1, b.z1],
      [b.x0, b.z1],
    ] as const) {
      const q = at(p, x, 0, z);
      const [dx, dz] = backInside(boxOf(q), r) ?? [0, 0];
      const c = at(p, x + dx, 0, z + dz);
      const near = uses.some((v) => v.p === p.p && Math.hypot(v.at[0] - c.at[0], v.at[2] - c.at[2]) < 1);
      if (!near) return c;
    }
    return at(p, 0, b.y1, (b.z0 + b.z1) / 2);
  }
  // On top of one with nothing over it: the same size, so it reads as the next floor.
  const bare = [...(bodies.includes(prefer) ? [prefer] : []), ...bodies]
    // (A post or a slim tower has no top to speak of: nothing is built on it.)
    .filter((i) => roofOf(uses[i]!) && overBody(uses, i) < 0)
    .sort(
      (a, b) => (b === prefer ? 1 : 0) - (a === prefer ? 1 : 0) || boxOf(uses[b]!).y1 - boxOf(uses[a]!).y1,
    )[0];
  if (bare !== undefined) {
    const top = roofOf(uses[bare]!)!;
    const o = settingsOf(uses[bare]!);
    const size = round(uses[bare]!) ? round(uses[bare]!) * 1.4 : 0;
    const p = setIn(given, {
      w: size || top.x1 - top.x0,
      d: size || top.z1 - top.z0,
      h: given.p === 'block' ? STOREY : n(settingsOf(given), 'h'),
    });
    const same = given.p === 'block' && uses[bare]!.p === 'block' && settingsOf(given).corner === 'square';
    return at(
      same ? withSetting(p, { corner: o.corner!, which: o.which!, r: o.r! }) : p,
      (top.x0 + top.x1) / 2,
      top.y,
      (top.z0 + top.z1) / 2,
    );
  }
  // Beside what is there: a wing, lower and smaller, against its side.
  const big = boxOf(uses[bodies.reduce((a, b) => (area(uses[b]!) > area(uses[a]!) ? b : a))]!);
  const p = setIn(given, {
    w: 4,
    d: Math.min(5, big.z1 - big.z0),
    h: given.p === 'block' ? 3 : n(settingsOf(given), 'h'),
  });
  for (const side of [1, -1]) {
    const x = side > 0 ? big.x1 + 2 - 0.1 : big.x0 - 2 + 0.1;
    const q = at(p, x, 0, big.z1 - n(settingsOf(p), 'd', 5) / 2 - 0.25);
    const off = backInside(boxOf(q), r);
    if (
      off &&
      off[0] === 0 &&
      !inTheWay(
        uses,
        { ...boxOf(q), x0: side > 0 ? big.x1 + 0.2 : boxOf(q).x0, x1: side > 0 ? boxOf(q).x1 : big.x0 - 0.2 },
        0,
        (i) =>
          isBase(uses[i]!, r) || pieceOf(uses[i]!).sits === 'wall' || pieceOf(uses[i]!).shelf === 'garden',
      )
    )
      return q;
  }
  return inGarden(r, uses, setIn(given, { w: 3, d: 3, h: 2.75 }));
}
const area = (u: Use) => {
  const b = boxOf(u);
  return (b.x1 - b.x0) * (b.z1 - b.z0) * Math.sqrt(b.y1 - b.y0);
};

/** Laid over a body, as wide and as deep as it is. */
export function fitOver(p: Use, body: Use): Use {
  const top = roofOf(body);
  if (!top) return p;
  const o = settingsOf(body);
  const [w, d] = [top.x1 - top.x0, top.z1 - top.z0];
  const [x, z] = [(top.x0 + top.x1) / 2, (top.z0 + top.z1) / 2];
  const r = round(body);
  if (fitOf(p) === 'roundcap') {
    const own = r || Math.min(w, d) / 2;
    const q = setIn(p, {
      r: own,
      ...(p.p === 'dome' ? { h: own } : {}),
      sides: r ? n(o, 'sides', 8) : n(settingsOf(p), 'sides', 8),
    });
    return at(q, x, top.y, z);
  }
  if (r) {
    const q = setIn(p, { w: r * 2, d: r * 2 });
    const more: Record<string, Setting> = {};
    if (has(p.p, 'corner')) Object.assign(more, { corner: 'round', which: 'all', r: r * 0.98 });
    if (p.p === 'battlements') Object.assign(more, { round: n(o, 'sides', 8) });
    return at(withSetting(q, more), x, top.y, z);
  }
  // A ridge runs the long way.
  const turn =
    has(p.p, 'corner') || ['battlements', 'saw_roof', 'off_crown', 'gift_ribbon', 'lean_roof'].includes(p.p)
      ? 0
      : w > d * 1.25
        ? 2
        : 0;
  let q = turn ? fitWidth(p, d) : fitWidth(p, w);
  q = setIn(q, { d: turn ? w : d, ...(p.p === 'gift_ribbon' ? { h: Math.min(10, top.y) } : {}) });
  if (has(p.p, 'corner') && 'corner' in o)
    q = withSetting(q, { corner: o.corner!, which: o.which!, r: o.r! });
  // Wider than this roof is made: a plainer one that is.
  const got = settingsOf(q);
  if (p.p === 'house_roof' && (n(got, 'w') < (turn ? d : w) - 0.3 || n(got, 'd') < (turn ? w : d) - 0.3))
    q = withSetting(useOf({ p: 'fac_shed_roof', o: { shape: 'pitched', rise: 3 } }), {
      w: turn ? d : w,
      d: turn ? w : d,
    });
  return at(q, x, top.y, z, turn);
}

function roofOn(uses: Use[], p: Use, prefer: number): Placed | null {
  const bodies = uses.map((u, i) => (isBody(u) ? i : -1)).filter((i) => i >= 0);
  if (!bodies.length) return null;
  // The one in hand, or its body; else the highest bare one; else the biggest, whose roof is changed for this.
  const own =
    prefer < 0
      ? -1
      : bodies.includes(prefer)
        ? prefer
        : (bodies.find((b) => overBody(uses, b) === prefer) ?? -1);
  const bare = bodies
    .filter((i) => overBody(uses, i) < 0)
    .sort((a, b) => boxOf(uses[b]!).y1 - boxOf(uses[a]!).y1);
  const tallest = bodies.filter((i) => {
    const c = overBody(uses, i);
    return c >= 0 && !isBody(uses[c]!);
  });
  const i =
    own >= 0 && !(overBody(uses, own) >= 0 && isBody(uses[overBody(uses, own)]!))
      ? own
      : (bare[0] ?? tallest.sort((a, b) => area(uses[b]!) - area(uses[a]!))[0] ?? bodies[0]!);
  const roof = fitOver(p, uses[i]!);
  const had = overBody(uses, i);
  if (had < 0 || isBody(uses[had]!)) return { pieces: [...uses, roof], i: uses.length };
  return newRoof(uses, had, roof);
}

/** One roof in another's place: what stood on the old one is set down on the new. */
export function newRoof(uses: readonly Use[], had: number, roof: Use): Placed {
  const on = uses.map((_, k) => (hostOf(uses, k) === had ? k : -1)).filter((k) => k >= 0);
  // (In the old one's colours, if it had its own.)
  const top = keepColours(roof, uses[had]!);
  const kept = uses.map((u, k) => (k === had ? top : u));
  const out = kept.map((u, k) => (on.includes(k) ? reseat(kept, k) : u));
  const gone = new Set(on.filter((k) => pieceOf(uses[k]!).sits === 'wall'));
  const list = out.filter((_, k) => !gone.has(k));
  return { pieces: list, i: list.indexOf(top) };
}

/** The roof this one was put down on top of, if there is one: two roofs on one body are one too many. */
export function roofUnder(uses: readonly Use[], i: number): number {
  const u = uses[i]!;
  const lies = (v: Use) => /cap$/.test(fitOf(v) ?? '');
  if (!lies(u)) return -1;
  const b = boxOf(u);
  return uses.findIndex((v, k) => {
    if (k === i || !lies(v) || Math.abs(v.at[1] - u.at[1]) > 0.3) return false;
    const c = boxOf(v);
    const over =
      Math.max(0, Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0)) *
      Math.max(0, Math.min(b.z1, c.z1) - Math.max(b.z0, c.z0));
    return over > (c.x1 - c.x0) * (c.z1 - c.z0) * 0.55;
  });
}

/** Set down again where it stands, on whatever is under it now. */
export function reseat(uses: readonly Use[], k: number): Use {
  const u = uses[k]!;
  if (pieceOf(u).sits === 'wall') return u;
  return { ...u, at: [u.at[0], restAt(uses, u, (i) => i === k), u.at[2]] };
}

/**
 * How high a piece stands at its place: on a flat top, or sunk in a slope so that no gap shows under it. `below`: what
 * is higher than that is over it, not under it.
 */
export function restAt(uses: readonly Use[], u: Use, skip?: (i: number) => boolean, below?: number): number {
  const [x, , z] = u.at;
  const solid = (i: number) =>
    !!skip?.(i) || pieceOf(uses[i]!).sits === 'wall' || pieceOf(uses[i]!).shelf === 'garden';
  if (u.p === 'dormer') return Math.max(0, snap(floorAt(uses, x, z, solid, below) - 0.05));
  const b = boxOf(u);
  // Its foot, not its brim: half of what it covers.
  const [hx, hz] = [Math.min(1.2, ((b.x1 - b.x0) / 2) * 0.6), Math.min(1.2, ((b.z1 - b.z0) / 2) * 0.6)];
  const here = floorAt(uses, x, z, solid, below);
  const round_ = [
    [x - hx, z - hz],
    [x + hx, z - hz],
    [x - hx, z + hz],
    [x + hx, z + hz],
  ].map(([a, c]) => floorAt(uses, a!, c!, solid, below));
  const least = Math.min(here, ...round_);
  // Half over an edge: it stands on what its middle is on. On a slope: at the lowest corner of its foot.
  const y = here - least > 2.2 ? here : least;
  return snap(y < 0.13 ? 0 : y);
}

/** Is a spot in the middle of something solid: covered on every side of it, and above? */
function within(u: Use, x: number, y: number, z: number): boolean {
  const b = boxOf(u);
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || y < b.y0 || y > b.y1) return false;
  return (
    [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
    ] as const
  ).every(([dx, dy, dz]) => {
    const h = hitUse(u, { from: [x + dx * 400, y + dy * 400, z + dz * 400], dir: [-dx, -dy, -dz] });
    return !!h && h.t < 400;
  });
}

/**
 * A piece that has gone a step to one side, as high as it stands there: on what it stood on, as deep in it as it was,
 * or down on what is under it now, or up on what it has met. (What is over it is no floor: a column under a dome went
 * to the top of it, and a storey of a tower on to its roof.)
 */
export function settle(uses: readonly Use[], was: Use, to: Use, skip: (i: number) => boolean): Use {
  const [x, y, z] = to.at;
  const set = (h: number): Use => ({ ...to, at: [x, Math.max(0, snap(h)), z] });
  const met = uses.some(
    (v, k) =>
      !skip(k) &&
      pieceOf(v).sits !== 'wall' &&
      pieceOf(v).shelf !== 'garden' &&
      within(v, x, y + 0.3, z) &&
      !within(v, was.at[0], y + 0.3, was.at[2]),
  );
  if (met) return set(restAt(uses, to, skip));
  const [from, under] = [restAt(uses, was, skip, y + HEAD), restAt(uses, to, skip, y + HEAD)];
  // (What stood on nothing, a part of a design set in among others, stays as high as it was.)
  if (Math.abs(from - y) > 1) return to;
  return set(Math.abs(under - from) < 1 ? y + under - from : under);
}
/** A roof's slope under a wide thing may be this much higher than its foot (m). */
const HEAD = 2.4;

/** Round a body: at its foot, between two storeys, or under its roof. */
function roundBody(uses: readonly Use[], given: Use, prefer: number): Use | null {
  const bodies = uses.map((u, i) => (isBody(u) ? i : -1)).filter((i) => i >= 0);
  const host = prefer >= 0 ? (bodies.includes(prefer) ? prefer : hostOf(uses, prefer)) : -1;
  const i = bodies.includes(host) ? host : bodies.sort((a, b) => area(uses[b]!) - area(uses[a]!))[0];
  if (i === undefined) return null;
  const u = uses[i]!;
  const o = settingsOf(u);
  const b = boxOf(u);
  const s = settingsOf(given);
  const h = n(s, 'h', 0.3);
  const levels = storeysOf({ y0: b.y0, y1: b.y1 });
  const used = (y: number) =>
    uses.some(
      (v) =>
        isRing(v) && Math.abs(v.at[1] - y) < 0.2 && Math.hypot(v.at[0] - u.at[0], v.at[2] - u.at[2]) < 0.3,
    );
  const lines = [...levels.slice(1).map((y) => y - h / 2), b.y1 - h, b.y1 - h - STOREY];
  const y =
    s.style === 'plinth'
      ? b.y0
      : s.style === 'crown'
        ? b.y1 - h
        : (lines.find((v) => v > b.y0 + 0.5 && !used(v)) ?? b.y1 - h);
  const r = round(u);
  if (r)
    return at(
      withSetting(
        { p: 'turret_band', at: [0, 0, 0] },
        { r: n(o, 'r'), sides: n(o, 'sides', 8), h, out: n(s, 'out', 0.15), skin: s.skin! },
      ),
      u.at[0],
      y,
      u.at[2],
    );
  const q =
    'corner' in o
      ? withSetting(given, {
          w: o.w!,
          d: o.d!,
          corner: ['square', 'cut', 'round'].includes(o.corner as string) ? o.corner! : 'square',
          which: o.which!,
          r: o.r!,
        })
      : setIn(given, { w: b.x1 - b.x0, d: b.z1 - b.z0 });
  return at(q, u.at[0], y, u.at[2], u.turn ?? 0);
}

// ---- on the roof

function onSlope(uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use | null {
  const all = uses.flatMap((u, i) => facesOf(u).slopes.map((s) => ({ ...s, i })));
  if (p.p === 'dormer') {
    const seen = all
      .filter((s) => s.turn % 2 === 0)
      .map((s) => {
        const [nx, nz] = facing(s.turn);
        return { s, k: (nx * eye[0] + nz * eye[1] + 0.2) * Math.sqrt(s.area) * (s.i === prefer ? 2 : 1) };
      })
      .sort((a, b) => b.k - a.k);
    for (const { s } of seen) {
      // Along the slope, a little below the middle of it.
      const [ax, az] = along(s.turn);
      const [nx, nz] = facing(s.turn);
      let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let k = 0; k < s.tris.length; k += 3) {
        const u = s.tris[k]! * ax + s.tris[k + 2]! * az;
        const v = s.tris[k]! * nx + s.tris[k + 2]! * nz;
        [u0, u1, v0, v1] = [Math.min(u0, u), Math.max(u1, u), Math.min(v0, v), Math.max(v1, v)];
      }
      const wide = shapeOf(p).box.x1 * 2;
      for (const u of baysOf({ u0: u0 + 0.4, u1: u1 - 0.4 }, wide, 0.9)) {
        const v = v0 + (v1 - v0) * 0.68;
        const [x, z] = [ax * u + nx * v, az * u + nz * v];
        const h = drop(uses, x, z);
        if (!h || h.i !== s.i || h.n[1] > 0.97) continue;
        const q = at(p, x, h.at[1] - 0.05, z, s.turn);
        if (
          inTheWay(
            uses,
            boxOf(q),
            -0.1,
            (i) => i === s.i || pieceOf(uses[i]!).sits === 'wall' || isBody(uses[i]!),
          )
        )
          continue;
        return q;
      }
    }
  }
  const top = highest(uses, prefer);
  if (!top) return null;
  const [w, d] = [top.x1 - top.x0, top.z1 - top.z0];
  const [cx, cz] = [(top.x0 + top.x1) / 2, (top.z0 + top.z1) / 2];
  // (What stands on the roof is no roof: a second chimney doesn't go on top of the first, nor through a tank.)
  const other = onTop(uses, top.i);
  for (const [kx, kz] of [
    [0.28, 0.2],
    [-0.28, 0.2],
    [0.28, -0.2],
    [-0.28, -0.2],
    [0, 0.1],
    [0.4, 0.36],
    [-0.4, 0.36],
    [0.4, -0.36],
    [-0.4, -0.36],
  ] as const) {
    const q = at(p, snap(cx + kx * w, 0.25), 0, snap(cz + kz * d, 0.25), 0);
    const c = at(q, q.at[0], restAt(uses, q, other), q.at[2]);
    if (!inTheWay(uses, boxOf(c), 0.05, (v) => !other(v) || isRing(uses[v]!))) return c;
  }
  return at(p, cx, restAt(uses, at(p, cx, 0, cz)), cz);
}

/** The highest roof there is, flat or not, as the rectangle it covers. */
function highest(uses: readonly Use[], prefer = -1): (OnTop & { flat: boolean }) | null {
  let best: (OnTop & { flat: boolean }) | null = null;
  let score = -Infinity;
  uses.forEach((u, i) => {
    if (pieceOf(u).sits === 'wall') return;
    const f = facesOf(u);
    if (!f.tops.length && !f.slopes.length) return;
    const b = boxOf(u);
    const size = (b.x1 - b.x0) * (b.z1 - b.z0);
    const shelf = pieceOf(u).shelf;
    if (size < 3 || !(shelf === 'roofs' || isBody(u))) return;
    const deck = f.tops.filter((t) => t.area > size * 0.35).sort((a, c) => c.area - a.area)[0];
    const s = b.y1 * 0.5 + Math.sqrt(size) + (i === prefer ? 50 : 0) - (overBody(uses, i) >= 0 ? 1000 : 0);
    if (s <= score) return;
    score = s;
    best = deck
      ? { ...deck, i, flat: true }
      : { y: b.y1, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, area: size, tris: [], i, flat: false };
  });
  return best;
}

/** The ground something covers (m²). */
const spread = (b: { x0: number; x1: number; z0: number; z1: number }) => (b.x1 - b.x0) * (b.z1 - b.z0);

/** Kept with the roofs on their shelf, but no roof: chimneys, dormers, tanks. */
const PERCHED = new Set<Fit>(['slope', 'roof', 'crown']);
/** Which pieces stand on a roof, rather than being one or the walls under it. */
const onTop =
  (uses: readonly Use[], roof: number) =>
  (i: number): boolean =>
    i !== roof && !isBody(uses[i]!) && (pieceOf(uses[i]!).shelf !== 'roofs' || PERCHED.has(fitOf(uses[i]!)!));

/** How far the middles of two boxes are apart, seen from above. */
const off = (a: Box, b: Box) => Math.hypot(a.x0 + a.x1 - b.x0 - b.x1, a.z0 + a.z1 - b.z0 - b.z1) / 2;

/** The flat roof something rests on, standing just there. */
const roofAt = (uses: readonly Use[], [x, y, z]: Use['at']) =>
  topsOf(uses)
    .filter((t) => Math.abs(t.y - y) < 0.3 && x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1)
    .sort((a, b) => b.area - a.area)[0];

function onRoof(uses: readonly Use[], p: Use, prefer: number, middle: boolean): Use | null {
  let top = highest(uses, prefer);
  if (!top) return null;
  // (The widest roof has a tower standing in the middle of it: that is the top, then.)
  const mid = [(top.x0 + top.x1) / 2, 0, (top.z0 + top.z1) / 2] as Use['at'];
  const up = middle ? roofAt(uses, [mid[0], restAt(uses, at(p, mid[0], 0, mid[2])), mid[2]]) : undefined;
  if (up && up.y > top.y + 1) top = { ...up, flat: true };
  const [w, d] = [top.x1 - top.x0, top.z1 - top.z0];
  const [cx, cz] = [(top.x0 + top.x1) / 2, (top.z0 + top.z1) / 2];
  const b0 = shapeOf(p).box;
  const own = Math.max(b0.x1 - b0.x0, (b0.z1 - b0.z0) * 0.8);
  if (middle) {
    // A showpiece is as big as its roof can carry.
    const k = Math.min(1.9, Math.max(0.5, (Math.min(w, d * 1.2) * 0.62) / own));
    const q = own > 1.8 ? scaled(p, k) : p;
    const b = shapeOf(q).box;
    const c = at(q, cx - (Math.abs(b.x0 + b.x1) > 0.6 ? (b.x0 + b.x1) / 2 : 0), 0, cz, 0);
    // (A flag or a chimney there steps aside: `stepAside`. A roof of teeth or a gable is stood on in its dips.)
    const under = top.flat ? top.y : boxOf(uses[top.i]!).y0;
    const taken = uses.some(
      (v, i) =>
        i !== top.i &&
        !/cap$/.test(fitOf(v) ?? '') &&
        spread(boxOf(v)) > spread(b) * 0.4 &&
        pieceOf(v).sits !== 'wall' &&
        v.at[1] > under - 1.5 &&
        !isRing(v) &&
        off(boxOf(v), boxOf(c)) < Math.max(0.8, (b.x1 - b.x0) * 0.35) &&
        boxOf(v).y1 > top.y + 0.6 &&
        !isBody(v),
    );
    const slim = (i: number) => {
      const v = uses[i]!;
      return !isBody(v) && pieceOf(v).shelf !== 'roofs' && spread(boxOf(v)) <= spread(b) * 0.4;
    };
    if (!taken) return at(c, c.at[0], restAt(uses, c, slim), c.at[2]);
  }
  const asBig = own > Math.min(w, d) * 0.8 ? scaled(p, Math.max(0.5, (Math.min(w, d) * 0.7) / own)) : p;
  const onIt = onTop(uses, top.i);
  const spot = (q: Use): [number, Use] => {
    const b = shapeOf(q).box;
    const [mx, mz] = [w / 2 - (b.x1 - b.x0) / 2 - 0.45, d / 2 - (b.z1 - b.z0) / 2 - 0.45];
    let best = q;
    let least = Infinity;
    for (let i = -2; i <= 2; i++)
      for (let k = -2; k <= 2; k++) {
        const [x, z] = [
          snap(cx + (Math.max(0, mx) * i) / 2, 0.25),
          snap(cz + (Math.max(0, mz) * k) / 2, 0.25),
        ];
        const c = at(q, x, top.flat ? top.y : restAt(uses, at(q, x, 0, z), onIt), z);
        const hit = inTheWay(
          uses,
          { ...boxOf(c), y0: c.at[1] + 0.15 },
          0.15,
          (j) => j === top.i || isRing(uses[j]!),
        );
        // The back first, then to the sides, so the front keeps its face.
        const cost = hit * 100 + (2 - k) + Math.abs(Math.abs(i) - 1) * 0.6 + (i < 0 ? 0.1 : 0);
        if (cost < least) [least, best] = [cost, c];
      }
    return [least, best];
  };
  const [cost, best] = spot(asBig);
  if (cost < 100 || !middle || own <= 1.8) return best;
  // No room beside the showpiece that is there: smaller beside it, or else a tower of the two.
  for (const k of [0.75, 0.55]) {
    const [less, small] = spot(scaled(asBig, k));
    if (less < 100) return small;
  }
  const there = boxOf(best);
  const big = uses
    .map((v, i) => ({ i, b: boxOf(v) }))
    .filter(
      ({ i, b }) =>
        onIt(i) &&
        !isRing(uses[i]!) &&
        pieceOf(uses[i]!).sits !== 'wall' &&
        boxesMeet(there, b) &&
        spread(b) > spread(there) * 0.3,
    )
    .sort((v, u) => u.b.y1 - v.b.y1)[0];
  if (!big) return best;
  const { b } = big;
  // Its highest place: a duck's head, not its back.
  let [x, y, z] = [0, -Infinity, 0];
  for (let i = 1; i < 8; i++)
    for (let k = 1; k < 8; k++) {
      const [px, pz] = [b.x0 + ((b.x1 - b.x0) * i) / 8, b.z0 + ((b.z1 - b.z0) * k) / 8];
      const h = drop(uses, px, pz, (j) => j !== big.i)?.at[1] ?? -Infinity;
      if (h > y + 0.05) [x, y, z] = [px, h, pz];
    }
  // (No wider than what carries it.)
  const small = scaled(asBig, Math.min(0.75, Math.max(b.x1 - b.x0, b.z1 - b.z0) / own));
  return y > top.y ? at(small, snap(x, 0.25), snap(y - 0.15), snap(z, 0.25)) : best;
}

/** What a showpiece came down on, a flag or a chimney, steps aside to a corner of the roof that is free. */
function stepAside(uses: readonly Use[], big: Use): Use[] {
  const top = roofAt(uses, big.at);
  if (!top) return [...uses];
  const b = boxOf(big);
  const inside = (x: number, z: number) =>
    x > b.x0 - 0.25 && x < b.x1 + 0.25 && z > b.z0 - 0.25 && z < b.z1 + 0.25;
  const out = [...uses];
  uses.forEach((v, i) => {
    if (i === top.i || pieceOf(v).sits === 'wall' || isRing(v) || isBody(v)) return;
    if (v.at[1] < top.y - 0.5 || v.row || v.up || !inside(v.at[0], v.at[2])) return;
    if (spread(boxOf(v)) > spread(b) * 0.4) return;
    const [x0, x1, z0, z1] = [top.x0 + 0.75, top.x1 - 0.75, top.z0 + 0.75, top.z1 - 0.75];
    const free = [
      [x0, z1],
      [x1, z1],
      [x0, z0],
      [x1, z0],
    ].find(
      ([x, z]) =>
        !inside(x!, z!) && !out.some((o, k) => k !== i && Math.hypot(o.at[0] - x!, o.at[2] - z!) < 1),
    );
    if (free) out[i] = at(v, free[0]!, v.at[1], free[1]!);
  });
  return out;
}

function onDeck(uses: readonly Use[], p: Use, prefer: number): Use | null {
  const top = highest(uses, prefer);
  if (!top) return null;
  const q = setIn(p, { w: top.x1 - top.x0, d: top.z1 - top.z0 });
  return at(q, (top.x0 + top.x1) / 2, top.y, (top.z0 + top.z1) / 2);
}

// ---- in the garden

export function inGarden(r: Recipe, uses: readonly Use[], given: Use): Use {
  let p = given;
  // As big as the plot can take beside a building.
  for (let k = 0; k < 6; k++) {
    const b = shapeOf(p).box;
    if (b.x1 - b.x0 <= r.w - 0.5 && b.z1 - b.z0 <= r.d - 0.5) break;
    p = scaled(p, 0.8);
  }
  const ground = p.p === 'ground';
  const skip = (i: number) =>
    isBase(uses[i]!, r) || (!ground && uses[i]!.p === 'ground' && settingsOf(uses[i]!).of !== 'water');
  let best: Use | null = null;
  let least = Infinity;
  const thin = (b: { x0: number; x1: number; z0: number; z1: number }) =>
    Math.min(b.x1 - b.x0, b.z1 - b.z0) < 1.2;
  const step = Math.max(0.5, Math.min(r.w, r.d) / 24);
  // What is tall doesn't stand before the building's face, if there is somewhere else.
  const faces = shapeOf(p).box.y1 > 2.2 ? uses.filter(isBody).map(boxOf) : [];
  const hides = (b: { x0: number; x1: number; z0: number }) =>
    Math.max(
      0,
      ...faces
        .filter((f) => b.z0 < f.z0)
        .map((f) => (Math.min(b.x1, f.x1) - Math.max(b.x0, f.x0)) / (b.x1 - b.x0)),
    );
  for (const turn of thin(shapeOf(p).box) ? [0, 2] : [0]) {
    const b = boxOf(at(p, 0, 0, 0, turn));
    const [x0, x1] = [-r.w / 2 - b.x0 + 0.1, r.w / 2 - b.x1 - 0.1];
    const [z0, z1] = [-r.d / 2 - b.z0 + 0.1, r.d / 2 - b.z1 - 0.1];
    for (let z = z0; z <= z1 + 1e-6; z += step)
      for (let x = x0; x <= x1 + 1e-6; x += step) {
        const q = at(p, x, 0, z, turn);
        const hit = inTheWay(uses, boxOf(q), 0.12, skip);
        // By the plot's edge, the front before the back, and not across the way to the door.
        const edge = Math.min(x - x0, x1 - x, (z - z0) * 0.9, z1 - z);
        const cost =
          hit * 100 +
          edge * 1.4 +
          (z - z0) * 0.12 +
          (Math.abs(x) < 1.4 && z < 0 ? 6 : 0) +
          (turn ? 0.5 : 0) +
          hides(boxOf(q)) * 3 +
          (x > 0 ? 0.05 : 0);
        if (cost < least) [least, best] = [cost, q];
      }
  }
  return best ?? at(p, 0, 0, 0);
}

function onPavement(r: Recipe, uses: readonly Use[], p: Use, eye: Eye, prefer: number): Use {
  const w = low(wallsFacing(uses, eye, prefer))[0];
  if (!w) return inGarden(r, uses, p);
  const [nx, nz] = facing(w.turn);
  const { box } = shapeOf(p);
  const skip = (i: number) => uses[i]!.p === 'ground' || pieceOf(uses[i]!).sits === 'wall';
  const doors = opensAt(uses, w).filter((v) => uses[v.i]!.p === 'door');
  const out = 0.75 - box.z0;
  const wide = box.x1 - box.x0;
  const ends = [w.u0 + wide / 2 + 0.2, w.u1 - wide / 2 - 0.2];
  for (const u of [...ends, ...baysOf(w, wide, 0.3)]) {
    if (doors.some((v) => u - wide / 2 < v.u1 && u + wide / 2 > v.u0)) continue;
    const [x, , z] = pointOn(w, u, 0);
    const q = at(p, x + nx * out, 0, z + nz * out, w.turn);
    const off = backInside(boxOf(q), r);
    if (!off) continue;
    const c = at(q, q.at[0] + off[0], 0, q.at[2] + off[1], w.turn);
    if (!inTheWay(uses, boxOf(c), 0.1, skip)) return c;
  }
  return inGarden(r, uses, p);
}

function pathToRoad(r: Recipe, uses: readonly Use[], p: Use): Use {
  const door = uses.find((u) => u.p === 'door' && (u.turn ?? 0) === 0) ?? uses.find((u) => opensOut(u));
  const x = door ? door.at[0] : 0;
  const z1 = door ? Math.min(door.at[2], r.d / 2) : 0;
  const long = Math.max(0.5, z1 + r.d / 2);
  return at(setIn(p, { d: long }), x, 0, -r.d / 2 + long / 2);
}
const opensOut = (u: Use) => OPENING.has(fitOf(u)!) && (u.turn ?? 0) === 0;

// ---- all of it

/** A piece put where it makes sense: the pieces as they are with it, and which it is. */
export function autoPlace(r: Recipe, t: Tile, eye: Eye, prefer = -1): Placed {
  const uses = r.pieces;
  const p = inOwnColours(useOf(t), r.paint);
  const wall = (): Use | null => {
    switch (t.fit) {
      case 'bay':
        return inBays(uses, p, eye, prefer);
      case 'foot':
        return atFoot(uses, p, eye, prefer);
      case 'front':
        return acrossFront(uses, p, eye, prefer);
      case 'over':
        return overOpening(uses, p, eye, prefer);
      case 'board':
        return signBoard(uses, p, eye, prefer);
      case 'high':
        return highUp(uses, p, eye, prefer);
      case 'span':
        return acrossTop(uses, p, eye, prefer);
      case 'sheet':
        return allOver(uses, p, eye, prefer);
      case 'sill':
        return atWindow(uses, p, eye, prefer, true) ?? inBays(uses, p, eye, prefer);
      case 'shutter':
        return atWindow(uses, p, eye, prefer, false) ?? inBays(uses, p, eye, prefer);
      case 'storey':
        return fromStorey(uses, p, eye, prefer);
      case 'step':
        return atStep(uses, p, eye, prefer);
      case 'pier':
        return upWall(uses, p, eye, prefer);
      case 'ring':
        return roundBody(uses, p, prefer);
      case 'slope':
        return onSlope(uses, p, eye, prefer);
      case 'roof':
        return onRoof(uses, p, prefer, false);
      case 'crown':
        return onRoof(uses, p, prefer, true);
      case 'deck':
        return onDeck(uses, p, prefer);
      case 'pavement':
        return onPavement(r, uses, p, eye, prefer);
      case 'path':
        return pathToRoad(r, uses, p);
      default:
        return null;
    }
  };
  if (t.fit === 'cap' || t.fit === 'roundcap') {
    const on = roofOn(uses, p, prefer);
    if (on) return { ...on, pieces: on.pieces.map((u, i) => (i === on.i ? keepIn(r, u) : u)) };
  }
  if (t.fit === 'foot') {
    const on = doorInstead(uses, p, eye, prefer);
    if (on) return { ...on, pieces: on.pieces.map((u, i) => (i === on.i ? keepIn(r, u) : u)) };
  }
  const made =
    t.fit === 'body' || t.fit === 'tower'
      ? newBody(r, uses, p, prefer, t.fit === 'tower')
      : (wall() ?? inGarden(r, uses, bare(p, r)));
  const put = keepIn(r, made);
  return { pieces: [...(t.fit === 'crown' ? stepAside(uses, put) : uses), put], i: uses.length };
}

/** With nothing to stand on yet, a roof or a sign stands on the grass, no bigger than the plot. */
const bare = (p: Use, r: Recipe): Use =>
  setIn(p, {
    w: Math.min(n(settingsOf(p), 'w', 4), r.w - 1),
    d: Math.min(n(settingsOf(p), 'd', 4), r.d - 2),
  });

/** Inside the plot: moved in, reaching out less, or made smaller, whichever is enough first. */
export function keepIn(r: Pick<Recipe, 'w' | 'd'>, u: Use): Use {
  let q = u;
  const past = pastOf(u);
  if (isBase(u, r)) {
    // The plot's own ground. (A slab laid on a bigger plot would run on under the road and the neighbours.)
    if (backInside(boxOf(u), r, 0.3)?.every((v) => Math.abs(v) < 0.01)) return u;
    const o = settingsOf(u);
    return { ...setIn(u, { w: Math.min(n(o, 'w'), r.w), d: Math.min(n(o, 'd'), r.d) }), at: [0, u.at[1], 0] };
  }
  // A row longer than the plot: as many as there is room for. (Smaller ones as far apart would be as long.)
  while (q.row && !backInside(boxOf(q), r, past)) {
    const { row, ...rest } = q;
    q = row[0] > 2 ? { ...rest, row: [row[0] - 1, row[1]] } : rest;
  }
  if (pieceOf(u).sits === 'wall') {
    // It hangs where it hangs: what reaches past the edge reaches less far.
    for (let k = 0; k < 12; k++) {
      const off = backInside(boxOf(q), r, past);
      if (off && Math.abs(off[0]) < 0.01 && Math.abs(off[1]) < 0.01) return q;
      const o = settingsOf(q);
      if (has(q.p, 'out') && n(o, 'out') > 0.3) q = setIn(q, { out: n(o, 'out') * 0.8 });
      else break;
    }
  }
  for (let k = 0; k < 14; k++) {
    const off = backInside(boxOf(q), r, past);
    if (off) return off[0] || off[1] ? at(q, q.at[0] + off[0], q.at[1], q.at[2] + off[1]) : q;
    const o = settingsOf(q);
    if (n(o, 'eave') > 0.1 || n(o, 'verge') > 0.1)
      q = setIn(q, { eave: n(o, 'eave') * 0.6, verge: n(o, 'verge') * 0.6 });
    else q = cut(q, r, past) ?? scaled(q, 0.88);
  }
  return q;
}

/** A little too wide or too deep: as wide and as deep as there is room for, and the rest of it as it was. */
function cut(u: Use, r: Pick<Recipe, 'w' | 'd'>, past: number): Use | null {
  if ((u.turn ?? 0) % 2 || u.row) return null;
  const b = boxOf(u);
  const over = [b.x1 - b.x0 - r.w - 2 * past, b.z1 - b.z0 - r.d - 2 * past];
  if ((u.turn ?? 0) % 4 === 2) over.reverse();
  const params = pieceOf(u).params;
  const o = settingsOf(u);
  const by: [key: string, over: number][] =
    'w' in params || 'd' in params
      ? [
          ['w', over[0]!],
          ['d', over[1]!],
        ]
      : [['r', Math.max(...over) / 2]];
  const to: Record<string, number> = {};
  for (const [key, off] of by) {
    if (off <= 1e-6) continue;
    const p = params[key];
    if (p?.kind !== 'size' || off > n(o, key) * 0.15) return null;
    to[key] = Math.floor((n(o, key) - off) / p.step + 1e-6) * p.step;
  }
  return setIn(u, to);
}
