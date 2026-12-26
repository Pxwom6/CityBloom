import { SNAP, type Recipe, type Setting, type Use } from '../models/kit/recipe';
import { tileOfPiece, type Fit } from './catalogue';
import {
  baysOf,
  fitOver,
  fitWidth,
  hang,
  isBody,
  keepIn,
  overBody,
  reseat,
  restAt,
  roofOf,
  scaled,
  settle,
  STOREY,
  storeysOf,
  useOf,
  wallsFacing,
} from './place';
import {
  backInside,
  baseOf,
  hostOf,
  hungOn,
  inTheWay,
  isBase,
  isRing,
  onPlot,
  onTheWall,
  open,
  pastOf,
  pointOn,
  withDependants,
  withSetting,
  type OnWall,
} from './site';
import {
  along,
  boxOf,
  facesOf,
  facing,
  onWall,
  pieceOf,
  planeAt,
  settingsOf,
  shapeOf,
  snap,
  wrap8,
} from './shapes';

/**
 * What the builder's buttons do to a building: each takes the pieces as they are and gives back new ones, with
 * whatever hung or stood on the piece still hanging and standing. Nothing here is ever left in mid-air: a roof
 * follows its walls, windows follow their wall, and a brick taken out of a stack lets the rest down.
 */

export interface Changed {
  pieces: Use[];
  /** Which piece is in hand now (−1: none). */
  i: number;
  /** Something worth a word to the player. */
  say?: string;
}

const fitOf = (u: Use): Fit | null => tileOfPiece(u.p)?.fit ?? null;
const n = (o: Record<string, Setting>, k: string, or = 0) => (typeof o[k] === 'number' ? o[k] : or);
const has = (u: Use, k: string) => k in pieceOf(u).params;
const moved = (u: Use, dx: number, dy: number, dz: number): Use =>
  dx || dy || dz
    ? { ...u, at: [snap(u.at[0] + dx), Math.max(0, snap(u.at[1] + dy)), snap(u.at[2] + dz)] }
    : u;

/** The wall a hung piece is on, among its host's. */
export function wallOf(uses: readonly Use[], i: number, host = hostOf(uses, i)): OnWall | null {
  if (host < 0) return null;
  const u = uses[i]!;
  const turn = u.turn ?? 0;
  const [nx, nz] = facing(turn);
  const c = u.at[0] * nx + u.at[2] * nz;
  const y = u.at[1];
  let best: OnWall | null = null;
  for (const w of facesOf(uses[host]!).walls)
    if (w.turn === turn && (!best || Math.abs(planeAt(w, y) - c) < Math.abs(planeAt(best, y) - c)))
      best = { ...w, i: host };
  return best;
}

// ---- a piece swapped for another like it, and all that is on it with it

/** Kinds as wide as the wall they are on. */
const AS_WIDE = new Set<Fit>(['front', 'span', 'sheet']);
/** Kinds as tall as it. */
const AS_TALL = new Set<Fit>(['sheet', 'pier']);

/** The same piece changed (bigger, elsewhere, turned): what hangs and stands on it goes along. */
export function change(uses: readonly Use[], i: number, next: Use): Use[] {
  const host = uses.map((_, k) => hostOf(uses, k));
  const out = [...uses];
  /** What stands on something of another shape now. */
  const loose = new Set<number>();
  const visit = (k: number, to: Use) => {
    const was = uses[k]!;
    out[k] = to;
    const on = host.map((h, j) => (h === k && j !== i ? j : -1)).filter((j) => j >= 0);
    if (!on.length) return;
    const quarter = wrap8((to.turn ?? 0) - (was.turn ?? 0));
    const flipped = !!to.flip !== !!was.flip;
    // Turned or mirrored: everything on it goes round with it first, as if it were one thing.
    const rigid = (j: number): Use => {
      const u = uses[j]!;
      let [x, z] = [u.at[0] - was.at[0], u.at[2] - was.at[2]];
      let turn = u.turn ?? 0;
      let flip = !!u.flip;
      if (flipped) {
        const [ax, az] = along(was.turn ?? 0);
        const [nx, nz] = facing(was.turn ?? 0);
        const [a, f] = [x * ax + z * az, x * nx + z * nz];
        [x, z] = [-a * ax + f * nx, -a * az + f * nz];
        turn = wrap8(2 * (was.turn ?? 0) - turn);
        flip = !flip;
      }
      if (quarter) {
        const a = (quarter * Math.PI) / 4;
        [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
        turn = wrap8(turn + quarter);
      }
      const { turn: _t, flip: _f, ...rest } = u;
      return {
        ...rest,
        at: [snap(x + to.at[0]), Math.max(0, snap(u.at[1] + to.at[1] - was.at[1])), snap(z + to.at[2])],
        ...(turn ? { turn } : {}),
        ...(flip ? { flip } : {}),
      };
    };
    const same = JSON.stringify(settingsOf(was)) === JSON.stringify(settingsOf(to)) && was.p === to.p;
    if (same && JSON.stringify([was.row, was.up]) === JSON.stringify([to.row, to.up])) {
      for (const j of on) visit(j, rigid(j));
      return;
    }
    // Another size: the walls moved outwards, the top went up.
    const then: Use = { ...was, at: to.at, ...(to.turn ? { turn: to.turn } : { turn: 0 }), flip: !!to.flip };
    const [oldWalls, newWalls] = [facesOf(then).walls, facesOf(to).walls];
    const [oldBox, newBox] = [boxOf(then), boxOf(to)];
    const [oldTop, newTop] = [roofOf(then), roofOf(to)];
    const lift = (oldTop && newTop ? newTop.y - oldTop.y : newBox.y1 - oldBox.y1) || 0;
    for (const j of on) {
      loose.add(j);
      const u = rigid(j);
      visit(
        j,
        pieceOf(u).sits === 'wall'
          ? onNewWall(u, oldWalls, newWalls)
          : isRing(u)
            ? aroundNew(u, then, to, lift)
            : onNewTop(u, then, to, lift),
      );
    }
  };
  visit(i, next);
  // What stands on a slope that changed under it is set down again.
  return out.map((u, k) => (loose.has(k) && pieceOf(u).sits === 'slope' ? reseat(out, k) : u));
}

function onNewWall(u: Use, before: ReturnType<typeof facesOf>['walls'], after: typeof before): Use {
  const turn = u.turn ?? 0;
  const [nx, nz] = facing(turn);
  const [ax, az] = along(turn);
  const c = u.at[0] * nx + u.at[2] * nz;
  const at = u.at[0] * ax + u.at[2] * az;
  const near = (list: typeof before, to: number) =>
    list
      .filter((w) => w.turn === turn)
      .sort((a, b) => Math.abs(planeAt(a, u.at[1]) - to) - Math.abs(planeAt(b, u.at[1]) - to))[0];
  const w0 = near(before, c);
  if (!w0) return u;
  // The wall that was the k-th from outside is still the k-th. (Taller, it may have more of them, those of a hedge
  // round its top: then the one most like it.)
  const order = (list: typeof before) => list.filter((w) => w.turn === turn).sort((a, b) => b.c - a.c);
  const [was, is] = [order(before), order(after)];
  const unlike = (w: typeof w0) =>
    Math.abs(w.lean - w0.lean) * 20 + Math.abs(w.y0 - w0.y0) + Math.abs(w.c - w0.c) * 0.5;
  const w1 = was.length === is.length ? is[was.indexOf(w0)] : is.sort((a, b) => unlike(a) - unlike(b))[0];
  if (!w1) return u;
  const fit = fitOf(u);
  const own = onWall(u);
  const [wide0, wide1] = [w0.u1 - w0.u0, w1.u1 - w1.u0];
  let q = u;
  if (fit && AS_WIDE.has(fit) && own.u1 - own.u0 > wide0 * 0.55 && Math.abs(wide1 - wide0) > 0.01) {
    const w = Math.max(1, n(settingsOf(u), 'w', wide0) + wide1 - wide0);
    q = fit === 'front' ? withSetting(u, { w, panes: Math.max(1, Math.round(w / 2.75)) }) : fitWidth(u, w);
  }
  const [h0, h1] = [w0.y1 - w0.y0, w1.y1 - w1.y0];
  const tall = !!fit && AS_TALL.has(fit) && own.y1 - own.y0 > h0 * 0.6;
  if (tall && Math.abs(h1 - h0) > 0.01 && has(q, 'h'))
    q = withSetting(q, {
      h: Math.max(0.5, n(settingsOf(q), 'h') + h1 - h0),
      ...(has(q, 'rows') ? { rows: Math.max(1, Math.round(h1 / STOREY)) } : {}),
      ...(has(q, 'storeys') ? { storeys: Math.max(1, Math.round(h1 / STOREY)) } : {}),
    });
  // Things at the wall's top edge stay there, the rest keep their height, and nothing is left past the edge.
  // (What is over a door or a shop window stays with it, though a low wall ends there.)
  const over = (fit === 'over' || fit === 'board') && own.y0 < w0.y0 + 4.5;
  const high = !tall && !over && own.y1 > w0.y1 - 0.45 && own.y0 > w0.y0 + 1.5;
  const box = shapeOf(q).box;
  let y = u.at[1] + (high ? w1.y1 - w0.y1 : 0) + (w1.y0 - w0.y0);
  if (!high && y + box.y1 > w1.y1 && y + box.y0 > w1.y0 + 0.2)
    y = Math.max(w1.y0 - box.y0, Math.min(y, w1.y1 - box.y1 - 0.1));
  // Along the wall: from its middle, brought in when the wall ends sooner.
  const [m0, m1] = [(w0.u0 + w0.u1) / 2, (w1.u0 + w1.u1) / 2];
  const half = Math.min((box.x1 - box.x0) / 2, wide1 / 2);
  const s = Math.min(w1.u1 - half, Math.max(w1.u0 + half, m1 + (at - m0)));
  return hang(q, w1, Math.abs(at - m0) < 0.02 ? m1 : s, y);
}

function aroundNew(u: Use, was: Use, to: Use, lift: number): Use {
  const b = boxOf(was);
  const o = settingsOf(to);
  const y = u.at[1] > (b.y0 + b.y1) / 2 && u.at[1] > b.y1 - 1.2 ? u.at[1] + lift : u.at[1];
  const own = settingsOf(u);
  const set: Record<string, Setting> = {};
  for (const k of ['w', 'd', 'r', 'corner', 'which', 'sides'])
    if (has(u, k) && k in o && own[k] === settingsOf(was)[k]) set[k] = o[k]!;
  return { ...withSetting(u, set), at: [u.at[0], snap(y), u.at[2]] };
}

function onNewTop(u: Use, was: Use, to: Use, lift: number): Use {
  const [t0, t1] = [roofOf(was), roofOf(to)];
  const up = moved(u, 0, lift, 0);
  if (!t0 || !t1) return up;
  const [w0, d0, w1, d1] = [t0.x1 - t0.x0, t0.z1 - t0.z0, t1.x1 - t1.x0, t1.z1 - t1.z0];
  const [cx0, cz0] = [(t0.x0 + t0.x1) / 2, (t0.z0 + t0.z1) / 2];
  const [cx1, cz1] = [(t1.x0 + t1.x1) / 2, (t1.z0 + t1.z1) / 2];
  if (Math.abs(w1 - w0) < 0.01 && Math.abs(d1 - d0) < 0.01) return moved(up, cx1 - cx0, 0, cz1 - cz0);
  const b = boxOf(u);
  const over =
    Math.max(0, Math.min(b.x1, t0.x1) - Math.max(b.x0, t0.x0)) *
    Math.max(0, Math.min(b.z1, t0.z1) - Math.max(b.z0, t0.z0));
  const fit = fitOf(u);
  if (
    over > w0 * d0 * 0.7 &&
    (fit === 'cap' || fit === 'roundcap' || fit === 'deck' || pieceOf(u).shelf === 'roofs')
  ) {
    // A roof keeps lying over its walls, by as much more or less as they grew.
    const o = settingsOf(u);
    const across = (u.turn ?? 0) % 4 === 2;
    const set: Record<string, Setting> = {};
    const [dw, dd] = across ? [d1 - d0, w1 - w0] : [w1 - w0, d1 - d0];
    if (has(u, 'w')) set.w = n(o, 'w') + dw;
    if (has(u, 'd')) set.d = n(o, 'd') + dd;
    if (has(u, 'r') && !has(u, 'w')) set.r = Math.max(0.5, n(o, 'r') + Math.min(dw, dd) / 2);
    for (const k of ['corner', 'which'])
      if (has(u, k) && k in settingsOf(to) && o[k] === settingsOf(was)[k]) set[k] = settingsOf(to)[k]!;
    const q =
      has(u, 'w') && fit === 'cap' ? withSetting(fitWidth(u, set.w as number), set) : withSetting(u, set);
    return moved({ ...q, at: up.at }, cx1 - cx0, 0, cz1 - cz0);
  }
  // Anything else keeps its place from the middle, as far as there is roof.
  const [hw, hd] = [Math.max(0, w1 / 2 - 0.4), Math.max(0, d1 / 2 - 0.4)];
  const x = cx1 + Math.min(hw, Math.max(-hw, u.at[0] - cx0));
  const z = cz1 + Math.min(hd, Math.max(-hd, u.at[2] - cz0));
  return { ...up, at: [snap(x), up.at[1], snap(z)] };
}

// ---- taking away

/** Kinds that make no sense without what they were on. */
const GOES = new Set<Fit>(['slope', 'roof', 'deck', 'cap', 'roundcap', 'ring']);

/** A piece taken out: what hung on it goes too, and what stood on it is let down on to what was under it. */
export function remove(uses: readonly Use[], i: number): Changed {
  const host = uses.map((_, k) => hostOf(uses, k));
  const gone = new Set([i]);
  const drop = new Map<number, number>();
  const b = boxOf(uses[i]!);
  const body = isBody(uses[i]!);
  const along_ = (k: number, dy: number) => {
    drop.set(k, dy);
    host.forEach((h, j) => {
      if (h === k && !gone.has(j)) along_(j, dy);
    });
  };
  const away = (k: number) => {
    gone.add(k);
    host.forEach((h, j) => {
      if (h === k && !gone.has(j)) away(j);
    });
  };
  host.forEach((h, k) => {
    if (h !== i || gone.has(k)) return;
    const u = uses[k]!;
    const fit = fitOf(u);
    const roof = fit === 'cap' || fit === 'roundcap' || pieceOf(u).shelf === 'roofs';
    if (pieceOf(u).sits === 'wall' || isRing(u)) return away(k);
    if (body && !isBody(u) && (roof || !fit || GOES.has(fit))) return away(k);
    if (isBody(u)) {
      // (On another as well, a deck on two blocks: it stays where it is.)
      const others = uses.filter(
        (v, j) => j === k || (j !== i && host[j] !== i && host[j] !== k && isBody(v)),
      );
      if (hostOf(others, others.indexOf(u)) >= 0) return;
      return along_(k, b.y0 - boxOf(u).y0);
    }
    // Something on a roof that went: down to what the roof was on, or away with it if that is the grass.
    const left = uses.filter((_, j) => j === k || !gone.has(j));
    const y = reseat(left, left.indexOf(u)).at[1];
    if (y < 0.3 && fit && GOES.has(fit)) return away(k);
    along_(k, y - u.at[1]);
  });
  const pieces = uses.flatMap((u, k) =>
    gone.has(k) ? [] : [drop.has(k) ? moved(u, 0, drop.get(k)!, 0) : u],
  );
  return { pieces, i: -1 };
}

// ---- turning, copying, repeating

/** A quarter turn (an eighth for small things); a window goes round the corner to the next wall. */
export function turnPiece(r: Recipe, i: number): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  const piece = pieceOf(u);
  if (piece.sits === 'wall') {
    const w = wallOf(uses, i);
    if (!w) return { pieces: [...uses], i };
    const here = onWall(u);
    for (let k = 1; k <= 7; k++) {
      const turn = wrap8(w.turn + k);
      const next = facesOf(uses[w.i]!)
        .walls.filter((v) => v.turn === turn && v.u1 - v.u0 >= Math.min(1.2, here.u1 - here.u0))
        .sort((a, b) => b.area - a.area)[0];
      if (!next) continue;
      const q = fitted(u, next);
      const box = shapeOf(q).box;
      const half = (box.x1 - box.x0) / 2;
      const mid = (next.u0 + next.u1) / 2;
      const s = (here.u0 + here.u1) / 2 - (w.u0 + w.u1) / 2;
      const at = Math.min(next.u1 - half, Math.max(next.u0 + half, mid + s));
      const c = keepIn(r, hang(q, next, half * 2 > next.u1 - next.u0 ? mid : at, u.at[1]));
      return { pieces: uses.map((v, j) => (j === i ? c : v)), i };
    }
    return { pieces: [...uses], i };
  }
  const step = isBody(u) || isRing(u) || pieceOf(u).shelf === 'roofs' ? 2 : 1;
  const turn = wrap8((u.turn ?? 0) + step);
  const { turn: _t, ...rest } = u;
  let q: Use = { ...rest, ...(turn ? { turn } : {}) };
  // A roof goes on covering its walls: its ridge runs the other way. (And a cornice goes on round them.)
  if ((fitOf(u) === 'cap' || isRing(u)) && has(u, 'w') && has(u, 'd') && isBody(uses[hostOf(uses, i)] ?? u)) {
    const [w, d] = [n(settingsOf(u), 'w'), n(settingsOf(u), 'd')];
    const over = withSetting(fitWidth(q, d), { w: d, d: w });
    if (n(settingsOf(over), 'w') === d && n(settingsOf(over), 'd') === w) q = over;
  }
  return { pieces: moveIn(r, uses, i, keepIn(r, q)), i };
}

/** Narrower where the wall is (and a shop window wider), as it is set down on another one. */
export function fitted(u: Use, w: Pick<OnWall, 'u0' | 'u1' | 'y0' | 'y1'>): Use {
  const box = shapeOf(u).box;
  const [wide, room] = [box.x1 - box.x0, w.u1 - w.u0];
  const fit = fitOf(u);
  let q = u;
  if (u.row && wide > room) {
    const one = shapeOf({ ...u, row: [1, 0] }).box;
    const k = Math.max(1, Math.floor((room - (one.x1 - one.x0)) / Math.max(0.5, Math.abs(u.row[1]))) + 1);
    q = { ...u, row: [Math.min(k, u.row[0]), u.row[1]] };
  } else if (has(u, 'w') && wide > room - 0.1) {
    const w1 = Math.max(
      0.5,
      n(settingsOf(u), 'w') - (wide - room) - (fit === 'span' || fit === 'sheet' ? 0 : 0.3),
    );
    q = fitWidth(u, w1);
  }
  if (fit && AS_TALL.has(fit) && has(q, 'h')) q = withSetting(q, { h: Math.max(0.5, w.y1 - w.y0) });
  return q;
}

/** How far these must go to be on the plot, all of them together (an awning that can reach less far is no reason). */
function inTogether(r: Pick<Recipe, 'w' | 'd'>, uses: readonly Use[]): [number, number] {
  const room = { x0: -Infinity, x1: Infinity, z0: -Infinity, z1: Infinity };
  for (const u of uses) {
    if (keepIn(r, u).at === u.at) continue;
    const b = boxOf(u);
    const [hw, hd] = [r.w / 2 + pastOf(u), r.d / 2 + pastOf(u)];
    room.x0 = Math.max(room.x0, -hw - b.x0);
    room.x1 = Math.min(room.x1, hw - b.x1);
    room.z0 = Math.max(room.z0, -hd - b.z0);
    room.z1 = Math.min(room.z1, hd - b.z1);
  }
  const by = (lo: number, hi: number) =>
    lo > hi + 1e-6
      ? 0
      : lo > 1e-6
        ? Math.ceil(lo / SNAP - 1e-6) * SNAP
        : hi < -1e-6
          ? Math.floor(hi / SNAP + 1e-6) * SNAP
          : 0;
  return [by(room.x0, room.x1), by(room.z0, room.z1)];
}

/**
 * A piece put somewhere, and all that is on it with it. At the plot's edge they stop together: a roof reaches further
 * than its walls, and pushed back on to the plot by itself it stood askew on them, and was no longer theirs.
 */
export function moveIn(
  r: Pick<Recipe, 'w' | 'd'>,
  uses: readonly Use[],
  i: number,
  next: Use,
  /** Another plot: what is over its edge comes in with the rest, and gets no smaller till its own turn comes. */
  fresh = false,
): Use[] {
  const to = change(uses, i, next);
  const all = withDependants(uses, [i]);
  const tidy = (list: Use[]) =>
    fresh ? list : list.map((u, k) => (all.has(k) && !onPlot(u, r) ? keepIn(r, u) : u));
  // (What hangs on a wall stays on it.)
  if (pieceOf(next).sits === 'wall') return tidy(to);
  const by = inTogether(
    r,
    to.filter((_, k) => all.has(k) && (k === i || fresh || onPlot(uses[k]!, r))),
  );
  // (But not past the other edge for the sake of what is on it.)
  const back = backInside(boxOf(moved(next, by[0], 0, by[1])), r, pastOf(next)) ?? [0, 0];
  const [dx, dz] = [by[0] + back[0], by[1] + back[1]];
  return tidy(dx || dz ? change(uses, i, moved(next, dx, 0, dz)) : to);
}

/** Everything in the plot again, where turning or growing took something past its edge. */
export const tidyIn = (r: Pick<Recipe, 'w' | 'd'>, uses: readonly Use[]): Use[] =>
  uses.map((u) => (onPlot(u, r) ? u : keepIn(r, u)));

/** One more like it, beside it: in the next free bay of its wall, or next to it on the ground or the roof. */
export function copy(r: Recipe, i: number): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  const none = (say: string): Changed => ({ pieces: [...uses], i, say });
  if (pieceOf(u).sits === 'wall') {
    const spot = freeBay(uses, i);
    if (spot) return { pieces: [...uses, spot], i: uses.length };
    const w = wallOf(uses, i);
    const { box } = shapeOf(u);
    const step = box.x1 - box.x0 + 0.25;
    const at = onWall(u);
    const mid = (at.u0 + at.u1) / 2;
    const half = Math.min(step - 0.25, w ? w.u1 - w.u0 : 0) / 2;
    const to = w && Math.min(w.u1 - half, Math.max(w.u0 + half, mid + step > w.u1 ? mid - step : mid + step));
    // (As wide as its wall: there is no beside it.)
    if (to !== null && Math.abs(to - mid) < 0.3) return none('There is no room for another on its walls');
    const c = w ? hang(u, w, to!, u.at[1]) : moved(u, 0.5, 0, 0);
    return { pieces: [...uses, keepIn(r, c)], i: uses.length };
  }
  const h = hostOf(uses, i);
  if (h >= 0 && /cap$|^deck$/.test(fitOf(u) ?? '')) return none('Copy the walls: their roof comes along');
  if (h >= 0 && isRing(u)) {
    const [c, own] = [boxOf(uses[h]!), boxOf(u)];
    for (const k of [1, -1, 2, -2, 3, -3]) {
      const [y0, y1] = [own.y0 + k * STOREY, own.y1 + k * STOREY];
      if (y0 < c.y0 || y1 > c.y1 + 0.05) continue;
      if (uses.some((v) => isRing(v) && Math.abs(v.at[1] - u.at[1] - k * STOREY) < 0.3 && ringOf(v, u)))
        continue;
      return { pieces: [...uses, moved(u, 0, k * STOREY, 0)], i: uses.length };
    }
    return none('There is no room for another round it');
  }
  const group = [...withDependants(uses, [i])].sort((a, b) => a - b);
  const mine = (k: number) => group.includes(k);
  const b = boxOf(u);
  const [w, d] = [b.x1 - b.x0, b.z1 - b.z0];
  const skip = (k: number) => k === h || isBase(uses[k]!, r) || (uses[k]!.p === 'ground' && u.p !== 'ground');
  // What is on a roof stays on it if it can; past its edge it stands on what is under it there, never half over it.
  const holds = (c: Use) => h < 0 || c.at[1] <= 0.3 || hostOf([...uses, c], uses.length) >= 0;
  const stood = (c: Use): Use => {
    if (h < 0) return c;
    const q = isBody(u) ? c : settle(uses, u, c, mine);
    if (!isBody(u) && holds(q)) return q;
    return { ...c, at: [c.at[0], restAt(uses, c, mine), c.at[2]] };
  };
  let best: Use | null = null;
  let least = 1000;
  for (const far of [1, 2, 3])
    for (const [dx, dz] of [
      [w + 0.25, 0],
      [-w - 0.25, 0],
      [0, d + 0.25],
      [0, -d - 0.25],
    ] as const) {
      const c = stood(moved(u, dx * far, 0, dz * far));
      if (!onPlot(c, r) || !holds(c)) continue;
      const up = Math.abs(c.at[1] - u.at[1]);
      const cost = inTheWay(uses, boxOf(c), 0.02, skip) * 10 + up * 4 + far;
      if (cost < least) [least, best] = [cost, c];
    }
  // No room beside it: half across it, inside the plot, for the player to take from there.
  best ??= stood(moved(u, b.x1 + 1 < r.w / 2 ? 1 : -1, 0, 0));
  const by = [0, 1, 2].map((k) => best!.at[k]! - u.at[k]!) as [number, number, number];
  const beside = group.map((k) => moved(uses[k]!, ...by));
  const [sx, sz] = inTogether(r, beside);
  const made = beside.map((v) => moved(v, sx, 0, sz));
  const pieces = tidyIn(r, [...uses, ...made]);
  return { pieces, i: uses.length + group.indexOf(i) };
}
/** Do two of them go round the same body? */
const ringOf = (a: Use, b: Use) => Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) < 0.3;

function freeBay(uses: readonly Use[], i: number): Use | null {
  const u = uses[i]!;
  const w = wallOf(uses, i);
  if (!w) return null;
  const { box } = shapeOf(u);
  const here = onWall(u);
  const free = (v: OnWall, s: number, y: number) => {
    const c = { u0: s + box.x0, u1: s + box.x1, y0: y + box.y0, y1: y + box.y1 };
    return (
      onTheWall(v, c.u0, c.u1, Math.max(v.y0 + 0.02, c.y0), Math.min(v.y1 - 0.02, c.y1)) &&
      open(uses, v, s, (c.y0 + c.y1) / 2) &&
      !hungOn(uses, v).some(
        (x) => c.u0 < x.u1 + 0.08 && c.u1 > x.u0 - 0.08 && c.y0 < x.y1 + 0.08 && c.y1 > x.y0 - 0.08,
      )
    );
  };
  const mid = (here.u0 + here.u1) / 2;
  const across = baysOf(w, here.u1 - here.u0)
    .filter((s) => free(w, s, u.at[1]))
    .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  if (across.length) return hang(u, w, across[0]!, u.at[1]);
  // This storey is full: straight up, or the next wall round. (A way in is of no use upstairs.)
  const fit = fitOf(u);
  for (const k of fit === 'foot' || fit === 'front' || fit === 'step' ? [] : [1, 2, -1])
    if (free(w, mid, u.at[1] + STOREY * k)) return hang(u, w, mid, u.at[1] + STOREY * k);
  for (let k = 1; k < 8; k++)
    for (const v of facesOf(uses[w.i]!).walls)
      if (v.turn === wrap8(w.turn + k))
        for (const s of baysOf(v, here.u1 - here.u0))
          if (free({ ...v, i: w.i }, s, u.at[1])) return hang(u, v, s, u.at[1]);
  return null;
}

/** One like it in every free bay of its wall, storey by storey. */
export function fillWall(r: Recipe, i: number): Changed {
  let pieces: Use[] = [...r.pieces];
  const u = pieces[i]!;
  const w = wallOf(pieces, i);
  if (!w || u.row || u.up) return { pieces, i };
  const { box } = shapeOf(u);
  const here = onWall(u);
  const levels = storeysOf(w);
  const own = levels.filter((y) => y <= u.at[1] + 0.05).length - 1;
  const rise = u.at[1] - levels[Math.max(0, own)]!;
  let made = 0;
  for (const [k, floor] of levels.entries()) {
    const y = k === own ? u.at[1] : floor + (k === 0 && own > 0 ? Math.max(rise, 0.25) : rise);
    for (const s of baysOf(w, here.u1 - here.u0)) {
      if (made >= 60) break;
      const c = { u0: s + box.x0, u1: s + box.x1, y0: y + box.y0, y1: y + box.y1 };
      if (!onTheWall(w, c.u0, c.u1, Math.max(w.y0 + 0.02, c.y0), Math.min(w.y1 - 0.02, c.y1))) continue;
      if (
        hungOn(pieces, w).some(
          (x) => c.u0 < x.u1 + 0.08 && c.u1 > x.u0 - 0.08 && c.y0 < x.y1 + 0.08 && c.y1 > x.y0 - 0.08,
        )
      )
        continue;
      if (!open(pieces, w, s, (c.y0 + c.y1) / 2)) continue;
      pieces = [...pieces, hang(u, w, s, y)];
      made++;
    }
  }
  return { pieces, i, say: made ? undefined : 'That wall is full already' };
}

/** Its twin on the other side of what it is on; something in the middle is turned over where it is. */
export function mirror(r: Recipe, i: number): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  const flip = (v: Use): Use => {
    const { flip: f, ...rest } = v;
    return f ? rest : { ...rest, flip: true };
  };
  let twin: Use;
  if (pieceOf(u).sits === 'wall') {
    const w = wallOf(uses, i);
    if (!w) return { pieces: uses.map((v, k) => (k === i ? flip(v) : v)), i };
    const [ax, az] = along(w.turn);
    const s = u.at[0] * ax + u.at[2] * az - (w.u0 + w.u1) / 2;
    if (Math.abs(s) < 0.2) return { pieces: uses.map((v, k) => (k === i ? flip(v) : v)), i };
    const [x, y, z] = pointOn(w, (w.u0 + w.u1) / 2 - s, u.at[1]);
    twin = flip({ ...u, at: [snap(x), snap(y), snap(z)] });
  } else {
    const h = hostOf(uses, i);
    const b = h >= 0 ? boxOf(uses[h]!) : null;
    const mid = b ? (b.x0 + b.x1) / 2 : 0;
    if (Math.abs(u.at[0] - mid) < 0.2) return { pieces: uses.map((v, k) => (k === i ? flip(v) : v)), i };
    const t = wrap8(-(u.turn ?? 0));
    const { turn: _t, ...rest } = flip(u);
    twin = keepIn(r, { ...rest, at: [snap(2 * mid - u.at[0]), u.at[1], u.at[2]], ...(t ? { turn: t } : {}) });
  }
  const there = uses.findIndex(
    (v) =>
      v.p === twin.p && Math.hypot(v.at[0] - twin.at[0], v.at[1] - twin.at[1], v.at[2] - twin.at[2]) < 0.3,
  );
  if (there >= 0) return { pieces: [...uses], i, say: 'It has its twin already' };
  return { pieces: [...uses, twin], i: uses.length };
}

/** More or fewer of it in a row, or one above another. */
export function repeat(r: Recipe, i: number, way: 'row' | 'up', by: number): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  const single = shapeOf({ ...u, row: [1, 0], up: [1, 0] }).box;
  const now = u[way]?.[0] ?? 1;
  const count = Math.min(20, Math.max(1, now + by));
  if (count === now) return { pieces: [...uses], i };
  const w = pieceOf(u).sits === 'wall' ? wallOf(uses, i) : null;
  const rest: Use = { ...u };
  delete rest[way];
  let q: Use;
  if (way === 'up') {
    const tall = single.y1 - single.y0;
    const apart = u.up?.[0] && u.up[0] > 1 ? u.up[1] : tall <= STOREY - 0.2 ? STOREY : snap(tall + 0.1);
    if (w && by > 0 && u.at[1] + (count - 1) * apart + single.y1 > w.y1 + 0.3)
      return { pieces: [...uses], i, say: 'The wall stops there: another floor makes it taller' };
    q = count > 1 ? { ...rest, up: [count, apart] } : rest;
  } else {
    const wide = single.x1 - single.x0;
    const room = w ? w.u1 - w.u0 : (u.turn ?? 0) % 4 === 2 ? r.d : r.w;
    let apart =
      now > 1 ? u.row![1] : snap(wide + (w ? Math.max(0.5, wide * 0.5) : wide < 1.5 ? 0 : 0.25), 0.05);
    if ((count - 1) * apart + wide > room - 0.1) apart = snap((room - 0.1 - wide) / (count - 1) - 0.025);
    if (count > 1 && apart < wide * 0.6) return { pieces: [...uses], i, say: 'No room for more in this row' };
    q = count > 1 ? { ...rest, row: [count, apart] } : rest;
    // The end that is nearer an edge stays, so the row grows towards the middle.
    const [ax, az] = along(u.turn ?? 0);
    const s = u.at[0] * ax + u.at[2] * az;
    const mid = w ? (w.u0 + w.u1) / 2 : 0;
    const half = (k: number, a: number) => ((k - 1) * a) / 2;
    const [was, is] = [half(now, u.row?.[1] ?? 0), half(count, apart)];
    let to = Math.abs(s - mid) < 0.3 ? s : s < mid ? s - was + is : s + was - is;
    if (w) to = Math.min(w.u1 - is - wide / 2, Math.max(w.u0 + is + wide / 2, to));
    q = { ...q, at: [snap(u.at[0] + ax * (to - s)), u.at[1], snap(u.at[2] + az * (to - s))] };
  }
  q = pieceOf(u).sits === 'wall' ? q : keepIn(r, q);
  return { pieces: moveIn(r, uses, i, q), i };
}

/** A row or a stack made into pieces of their own. */
export function takeApart(uses: readonly Use[], i: number): Changed {
  const u = uses[i]!;
  const [across, apart] = u.row ?? [1, 0];
  const [levels, storey] = u.up ?? [1, 0];
  if (across * levels < 2) return { pieces: [...uses], i };
  const { row: _r, up: _u, ...one } = u;
  const [ax, az] = along(u.turn ?? 0);
  const f = u.flip ? -1 : 1;
  const made: Use[] = [];
  for (let j = 0; j < levels; j++)
    for (let k = 0; k < across; k++) {
      const s = (k - (across - 1) / 2) * apart * f;
      made.push(moved(one, ax * s, j * storey, az * s));
    }
  return { pieces: [...uses.slice(0, i), ...made, ...uses.slice(i + 1)], i };
}

/** A step to the side or up, as the player sees it (`eye`: from the building towards them). */
export function nudge(
  r: Recipe,
  i: number,
  right: number,
  up: number,
  eye: readonly [number, number],
): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  const step = 0.25;
  let next: Use;
  if (pieceOf(u).sits === 'wall') {
    const w = wallOf(uses, i);
    if (!w) return { pieces: [...uses], i };
    const [ax, az] = along(w.turn);
    const { box } = shapeOf(u);
    const half = (box.x1 - box.x0) / 2;
    const s = u.at[0] * ax + u.at[2] * az - right * step;
    const y = u.at[1] + up * step;
    const at = half * 2 >= w.u1 - w.u0 ? (w.u0 + w.u1) / 2 : Math.min(w.u1 - half, Math.max(w.u0 + half, s));
    next = hang(
      u,
      w,
      at,
      Math.min(Math.max(w.y1 - 0.2, u.at[1]), Math.max(Math.min(w.y0 - box.y0, u.at[1]), y)),
    );
  } else {
    // Along the plot's own sides, whichever is nearest to what the player sees as right and away.
    const ahead =
      Math.abs(eye[0]) > Math.abs(eye[1]) ? [-Math.sign(eye[0]), 0] : [0, -Math.sign(eye[1]) || 1];
    const side = [-ahead[1]!, ahead[0]!];
    const [dx, dz] = [side[0]! * right + ahead[0]! * up, side[1]! * right + ahead[1]! * up];
    next = keepIn(r, moved(u, dx * step, 0, dz * step));
    if (pieceOf(u).sits !== 'ground' || u.at[1] > 0.3) {
      const alone = withDependants(uses, [i]);
      if (!isRing(u) && fitOf(u) !== 'cap' && fitOf(u) !== 'roundcap' && !isBody(u))
        next = settle(uses, u, next, (k) => alone.has(k));
    }
  }
  return { pieces: moveIn(r, uses, i, next), i };
}

/** To the middle of what it is on. */
export function toMiddle(r: Recipe, i: number): Changed {
  const uses = r.pieces;
  const u = uses[i]!;
  let next: Use;
  if (pieceOf(u).sits === 'wall') {
    const w = wallOf(uses, i);
    if (!w) return { pieces: [...uses], i };
    next = hang(u, w, (w.u0 + w.u1) / 2, u.at[1]);
  } else {
    const h = hostOf(uses, i);
    const b = h >= 0 ? boxOf(uses[h]!) : { x0: 0, x1: 0, z0: u.at[2], z1: u.at[2] };
    next = moved(u, (b.x0 + b.x1) / 2 - u.at[0], 0, (b.z0 + b.z1) / 2 - u.at[2]);
    if (h >= 0 && !isBody(u) && !isRing(u) && !/cap$/.test(fitOf(u) ?? '')) {
      const alone = withDependants(uses, [i]);
      next = settle(uses, u, next, (k) => alone.has(k));
    }
  }
  return { pieces: moveIn(r, uses, i, next), i };
}

// ---- floors

/** The body a new floor goes on: the one in hand (or what it is on), else the biggest, at the top of its stack. */
export function bodyFor(uses: readonly Use[], prefer = -1): number {
  const raises = (k: number) =>
    k >= 0 && isBody(uses[k]!) && ['h', 'floors', 'rows'].some((p) => has(uses[k]!, p));
  let i = -1;
  for (let k = prefer, step = 0; k >= 0 && step < 4 && i < 0; step++) {
    if (raises(k)) i = k;
    else k = hostOf(uses, k);
  }
  if (i < 0) {
    let most = 0;
    uses.forEach((u, k) => {
      if (!raises(k)) return;
      const b = boxOf(u);
      const size = (b.x1 - b.x0) * (b.z1 - b.z0) + (b.y1 - b.y0) * 0.5;
      if (size > most) [most, i] = [size, k];
    });
    for (let step = 0; i >= 0 && step < 6; step++) {
      const over = overBody(uses, i);
      if (over < 0 || !raises(over)) break;
      i = over;
    }
  }
  return i;
}

const TALLEST = 90;
const taller = (u: Use, by: 1 | -1): Use | null => {
  const o = settingsOf(u);
  if (has(u, 'floors')) return withSetting(u, { floors: n(o, 'floors') + by });
  if (has(u, 'rows') && has(u, 'h')) {
    const each = n(o, 'h') / Math.max(1, n(o, 'rows'));
    return withSetting(u, { rows: n(o, 'rows') + by, h: n(o, 'h') + each * by });
  }
  if (has(u, 'h')) return withSetting(u, { h: n(o, 'h') + STOREY * by });
  return null;
};

/** What every storey has again. */
const BAYS = new Set<Fit | null>(['bay', 'storey', 'sill', 'shutter']);

/** What a storey's piece becomes in the storey above it: a door or a shop window turns into windows. */
function above(u: Use, w: OnWall): { u: Use; s: number; rise: number }[] {
  const fit = fitOf(u);
  const own = onWall(u);
  const mid = (own.u0 + own.u1) / 2;
  if (BAYS.has(fit)) return [{ u: u.up ? (({ up: _u, ...rest }) => rest)(u) : u, s: mid, rise: NaN }];
  if (fit !== 'foot' && fit !== 'front') return [];
  const plain = useOf({ p: 'window', o: { w: 1.25, h: 1.5 } });
  const wide = own.u1 - own.u0;
  if (wide < 2.75) return [{ u: plain, s: mid, rise: 0.9 }];
  return baysOf({ u0: own.u0, u1: own.u1 }, 1.25, 1).flatMap((s) =>
    s - 0.7 > w.u0 && s + 0.7 < w.u1 ? [{ u: plain, s, rise: 0.9 }] : [],
  );
}

/** Another floor: the roof and all above it go up, and the storey under it is made again. */
export function addFloor(r: Recipe, prefer = -1): Changed {
  const uses = r.pieces;
  const i = bodyFor(uses, prefer);
  if (i < 0) return { pieces: [...uses], i: prefer, say: 'Put down a wall block first' };
  const body = uses[i]!;
  const next = taller(body, 1)!;
  const [was, is] = [boxOf(body), boxOf(next)];
  const up = snap(is.y1 - was.y1);
  if (up < 0.5 || is.y1 > TALLEST) return { pieces: [...uses], i: prefer, say: 'That is as tall as it goes' };
  const pieces = change(uses, i, next);
  // What was in the top storey, once more a storey up. (Towers with windows of their own need none.)
  const added: Use[] = [];
  uses.forEach((u, k) => {
    if (pieceOf(u).sits !== 'wall' || hostOf(uses, k) !== i) return;
    const w = wallOf(uses, k, i);
    if (!w || w.y1 < was.y1 - 0.5) return;
    const levels = storeysOf(w);
    const top = levels[levels.length - 1]!;
    const own = onWall(u);
    const last = u.up ? u.at[1] + (u.up[0] - 1) * u.up[1] : u.at[1];
    if (Math.max(own.y0, last) < top - 0.35 && own.y1 < top + 1.2) return;
    // One that went up with the top edge is the new storey's: where it was there is another.
    if (pieces[k]!.at[1] > u.at[1] + 0.1) {
      const { up: _u, ...one } = u;
      if (BAYS.has(fitOf(u))) added.push(one);
      return;
    }
    for (const a of above(u, w)) {
      const y = Number.isNaN(a.rise) ? last + up : top + up + a.rise;
      const c = hang(a.u, w, a.s, y);
      const box = onWall(c);
      if (box.y1 > w.y1 + up + 0.05) continue;
      if (
        added.some(
          (v) => v.turn === c.turn && Math.hypot(v.at[0] - c.at[0], v.at[2] - c.at[2]) < 0.9 && v.p === c.p,
        )
      )
        continue;
      if (
        hungOn(pieces, { ...w, y1: w.y1 + up }).some(
          (x) =>
            fitOf(pieces[x.i]!) !== 'pier' &&
            box.u0 < x.u1 &&
            box.u1 > x.u0 &&
            box.y0 < x.y1 &&
            box.y1 > x.y0,
        )
      )
        continue;
      added.push(c);
    }
  });
  return { pieces: [...pieces, ...added], i: prefer };
}

/** The last floor of what stands on another block: it comes off that, and its roof comes down. */
function offTheTop(r: Recipe, i: number, prefer: number): Changed {
  const uses = r.pieces;
  const under = hostOf(uses, i);
  if (under < 0 || !isBody(uses[under]!) || !roofOf(uses[under]!))
    return { pieces: [...uses], i: prefer, say: 'That is the last floor' };
  // What is on its walls goes with it. (Something else on the block below: the roof stays as wide as it is.)
  const host = uses.map((_, k) => hostOf(uses, k));
  const gone = new Set(
    uses.flatMap((u, k) => (host[k] === i && (pieceOf(u).sits === 'wall' || isRing(u)) ? [k] : [])),
  );
  const left = uses.filter((_, k) => !gone.has(k));
  const at = left.indexOf(uses[i]!);
  const [a, b] = [boxOf(uses[i]!), boxOf(uses[under]!)];
  const alone = !host.some(
    (h, k) =>
      h === under && k !== i && !gone.has(k) && pieceOf(uses[k]!).sits !== 'wall' && !isRing(uses[k]!),
  );
  const to = alone ? { ...uses[under]! } : moved(uses[i]!, 0, b.y1 - a.y1, 0);
  const pieces = change(left, at, to).filter((_, k) => k !== at);
  const held = prefer < 0 || prefer === i ? -1 : left.indexOf(uses[prefer]!);
  const hand = held > at ? held - 1 : held;
  return { pieces, i: hand };
}

/** A floor off: its windows go, and the roof comes down. */
export function dropFloor(r: Recipe, prefer = -1): Changed {
  const uses = r.pieces;
  const i = bodyFor(uses, prefer);
  if (i < 0) return { pieces: [...uses], i: prefer, say: 'There are no floors yet' };
  const body = uses[i]!;
  const o = settingsOf(body);
  const least = pieceOf(body).params.floors;
  const few = has(body, 'floors')
    ? n(o, 'floors') <= (least && 'min' in least ? least.min : 1)
    : has(body, 'rows')
      ? n(o, 'rows') <= 1
      : n(o, 'h') < STOREY + 2;
  if (few) return offTheTop(r, i, prefer);
  const next = taller(body, -1)!;
  const top = boxOf(next).y1;
  const gone = new Set<number>();
  const kept = uses.map((u, k) => {
    if (pieceOf(u).sits !== 'wall' || hostOf(uses, k) !== i) return u;
    const own = onWall(u);
    const fit = fitOf(u);
    if (u.up) {
      const single = shapeOf({ ...u, up: [1, 0] }).box;
      const fits = Math.floor((top - 0.1 - u.at[1] - single.y1) / u.up[1]) + 1;
      if (fits >= u.up[0]) return u;
      if (fits < 1) gone.add(k);
      const { up: _u, ...rest } = u;
      return fits > 1 ? { ...rest, up: [fits, u.up[1]] as [number, number] } : rest;
    }
    if ((BAYS.has(fit) || !fit) && own.y1 > top + 0.05 && own.y0 > boxOf(body).y0 + 1.5) gone.add(k);
    return u;
  });
  const left = kept.filter((_, k) => !gone.has(k));
  const at = left.indexOf(kept[i]!);
  const hand = prefer >= 0 && !gone.has(prefer) ? left.indexOf(kept[prefer]!) : -1;
  return { pieces: change(left, at, next), i: hand };
}

// ---- the plot

/** The same building on another plot: its front stays at the front, and what doesn't fit is brought in. */
export function onNewPlot(r: Recipe, w: number, d: number): Recipe {
  if (r.w === w && r.d === d) return r;
  const to = { ...r, w, d };
  let room = { w, d };
  let best = to;
  let least = Infinity;
  for (let k = 0; k < 3; k++) {
    const pieces = brought(r, to, room);
    const tidy = tidyIn(to, pieces);
    const free = tidy.flatMap((u, j) => (pieceOf(u).sits === 'wall' && hostOf(tidy, j) < 0 ? [j] : []));
    if (free.length < least) [least, best] = [free.length, { ...to, pieces: tidy }];
    // An awning has no room before a wall brought to the very edge, and went into it: then the walls stop short.
    const pushed = free.filter((j) => tidy[j] !== pieces[j] && hostOf(pieces, j) >= 0);
    if (!pushed.length) break;
    const short = (a: 0 | 2) =>
      Math.max(...pushed.map((j) => Math.ceil(Math.abs(tidy[j]!.at[a] - pieces[j]!.at[a]) * 4 - 0.01) / 2));
    room = { w: Math.max(w * 0.75, room.w - short(0)), d: Math.max(d * 0.75, room.d - short(2)) };
  }
  return best;
}

/** The pieces on the plot `to`, the walls no nearer its edge than `room` has it. */
function brought(r: Recipe, to: Recipe, room: Pick<Recipe, 'w' | 'd'>): Use[] {
  const { w, d } = to;
  const base = baseOf(r);
  const dz = snap((r.d - d) / 2);
  let pieces = r.pieces.map((u, k) =>
    k === base
      ? { ...withSetting(u, { w, d }), at: [0, u.at[1], 0] as [number, number, number] }
      : moved(u, 0, 0, dz),
  );
  // (Wider than the whole plot however small it is made, as the solar array's tower is on a landmark's: it isn't
  // brought. Left where it was, far off the plot, it would be gone the next time the building is opened.)
  const huge: number[] = [];
  for (let k = 0; k < pieces.length; k++) {
    const u = pieces[k]!;
    const its = isBody(u) ? room : to;
    if (k === base || onPlot(u, its) || (pieceOf(u).sits === 'wall' && hostOf(pieces, k) >= 0)) continue;
    const inside = keepIn(its, u);
    pieces = moveIn(to, pieces, k, inside, true);
    if (!backInside(boxOf(inside), to, pastOf(u))) huge.push(k);
  }
  // (Nor is what hangs on a wall and is longer than the plot now that its wall has shrunk, a cow's spots; nor what
  // was made so far from its own place that it would be gone the next time too.)
  pieces.forEach((u, k) => {
    const q = keepIn(to, u);
    if (pieceOf(u).sits === 'wall' && !backInside(boxOf(q), to, pastOf(u))) huge.push(k);
    else if (Math.abs(q.at[0]) > w / 2 + 1 || Math.abs(q.at[2]) > d / 2 + 1) huge.push(k);
  });
  const gone = withDependants(pieces, huge);
  return huge.length ? pieces.filter((_, k) => !gone.has(k)) : pieces;
}

const AS_BIG = 'That is as big as this plot takes';

/** Bigger or smaller all round. */
export function bigger(r: Recipe, i: number, k: number): Changed {
  const u = r.pieces[i]!;
  const to = scaled(u, k);
  if (k > 1 && pieceOf(u).sits !== 'wall' && !backInside(boxOf(to), r, pastOf(u)))
    return { pieces: [...r.pieces], i, say: AS_BIG };
  const next = keepIn(r, to);
  const pieces = moveIn(r, r.pieces, i, next);
  if (k > 1 && crowded(r, i, next, pieces)) return { pieces: [...r.pieces], i, say: AS_BIG };
  return { pieces, i };
}
/** Grown to the plot's edge, has it left something of its own no room: the awning before it, the dome over it? */
const crowded = (r: Recipe, i: number, next: Use, is: readonly Use[]): boolean => {
  const off = r.pieces.flatMap((u, k) =>
    k !== i && is[k] !== u && hostOf(r.pieces, k) >= 0 && hostOf(is, k) < 0 ? [k] : [],
  );
  // (It would have stayed where it is with nothing but grass round the plot.)
  const open = off.length ? change(r.pieces, i, next) : [];
  return off.some((k) => hostOf(open, k) >= 0);
};

/** One setting of a piece changed. */
export function setOne(r: Recipe, i: number, key: string, v: Setting): Changed {
  const next = keepIn(r, withSetting(r.pieces[i]!, { [key]: v }));
  // As big as the plot already: it stays as it is, and doesn't get lower to be wider.
  const [was, is] = [settingsOf(r.pieces[i]!), settingsOf(next)];
  const sizes = Object.entries(pieceOf(next).params).flatMap(([k, p]) =>
    p.kind === 'size' && !/^(eave|verge|out)$/.test(k) ? [k] : [],
  );
  if (typeof v === 'number' && v > n(was, key))
    if (n(is, key) <= n(was, key) || sizes.some((k) => n(is, k) < n(was, k)))
      return { pieces: [...r.pieces], i, say: AS_BIG };
  // (Nor is it wider than the plot by a size nothing else brings it back from: how far out a ring of flowers goes.)
  const fits = (u: Use) => backInside(boxOf(u), r, pastOf(u)) !== null;
  if (!fits(next) && fits(r.pieces[i]!)) return { pieces: [...r.pieces], i, say: AS_BIG };
  const pieces = moveIn(r, r.pieces, i, next);
  if (typeof v === 'number' && v > n(was, key) && crowded(r, i, next, pieces))
    return { pieces: [...r.pieces], i, say: AS_BIG };
  return { pieces, i };
}

export { fitOver, wallsFacing };
