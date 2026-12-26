import type { Recipe, Use } from '../models/kit/recipe';
import { tileOfPiece, type Fit } from './catalogue';
import { fitted, moveIn, tidyIn } from './change';
import {
  baysOf,
  fitOver,
  hang,
  isBody,
  keepIn,
  restAt,
  roofOf,
  STOREY,
  storeysOf,
  wallsFacing,
  type Eye,
} from './place';
import { hostOf, hungOn, isBase, isRing, wallsOf, withDependants, type OnWall } from './site';
import {
  along,
  boxOf,
  cast,
  facesOf,
  facing,
  pieceOf,
  planeAt,
  settingsOf,
  shapeOf,
  snap,
  wrap8,
  type Ray,
} from './shapes';

/**
 * A piece carried by a finger: the finger's ray in, the building with the piece where it would sit out. It snaps to
 * what it sits on: a wall's face in line with its neighbours, a flat top, a slope, the ground. A ray that meets
 * nothing it could sit on still gives the nearest place that will do, so a piece never ends up nowhere.
 */

export interface Grip {
  /** The building as it was, the piece in it. */
  pieces: readonly Use[];
  i: number;
  /** It and all that is on it. */
  carried: ReadonlySet<number>;
  /** What goes along with an opening: its awning, its flowers. */
  along: ReadonlySet<number>;
  /** New from the tray: it takes its size from what it is put on. */
  fresh: boolean;
  /** It stands on the ground behind the building, and goes about there until it comes out into view (`behind`). */
  hidden?: boolean;
}

export interface Held {
  pieces: Use[];
  i: number;
  /** What it is on (−1: the ground), for the view to light up. */
  on: number;
}

const fitOf = (u: Use): Fit | null => tileOfPiece(u.p)?.fit ?? null;
const OPENS = new Set<Fit>(['foot', 'front', 'bay']);
const DRESSES = new Set<Fit>(['over', 'sill', 'shutter']);

export function grip(pieces: readonly Use[], i: number, fresh = false): Grip {
  const u = pieces[i]!;
  const with_ = new Set<number>();
  const fit = fitOf(u);
  if (!fresh && fit && OPENS.has(fit)) {
    const b = boxOf(u);
    pieces.forEach((v, k) => {
      const f = fitOf(v);
      if (k === i || !f || !DRESSES.has(f) || (v.turn ?? 0) !== (u.turn ?? 0)) return;
      const c = boxOf(v);
      const [mx, mz] = [(b.x0 + b.x1) / 2 - (c.x0 + c.x1) / 2, (b.z0 + b.z1) / 2 - (c.z0 + c.z1) / 2];
      const [ax, az] = along(u.turn ?? 0);
      const wide = Math.abs(mx * ax + mz * az);
      if (wide < 0.35 && c.y0 < b.y1 + 0.9 && c.y1 > b.y0 - 0.7) with_.add(k);
    });
  }
  return { pieces, i, carried: withDependants(pieces, [i]), along: with_, fresh };
}

/** What a standing piece's ray meets before the ground: something to put it on, or against. */
function met(r: Recipe, g: Grip, ray: Ray) {
  const uses = g.pieces;
  const u = uses[g.i]!;
  const fit = fitOf(u);
  const garden = pieceOf(u).shelf === 'garden' || fit === 'garden' || fit === 'pavement' || fit === 'path';
  return cast(
    uses,
    ray,
    (k) =>
      g.carried.has(k) ||
      pieceOf(uses[k]!).sits === 'wall' ||
      isBase(uses[k]!, r) ||
      isRing(uses[k]!) ||
      (garden && pieceOf(uses[k]!).shelf === 'garden') ||
      uses[k]!.p === 'ground',
  );
}

/**
 * Is its place on the ground hidden from here, the building between? Then the wall in front is not where the
 * finger means: a tree behind the house, taken by its crown over the roof, came out in front of the door.
 */
export function behind(r: Recipe, g: Grip, ray: Ray): boolean {
  const u = g.pieces[g.i]!;
  if (g.fresh || u.at[1] > 0.3 || pieceOf(u).sits === 'wall' || isRing(u) || u.p === 'ground') return false;
  return !!met(r, g, ray);
}

/** How near a line must be to pull a piece on to it (m); the view gives a finger's width of it. */
export const PULL = { least: 0.15, usual: 0.3, most: 0.7 };

/** The nearest of these lines to `v`, if one is within `pull`. */
function line(v: number, lines: readonly number[], pull: number): number | null {
  let best: number | null = null;
  let least = pull;
  for (const l of lines)
    if (Math.abs(l - v) < least) {
      least = Math.abs(l - v);
      best = l;
    }
  return best;
}
/** That line, else `v` on the grid. */
const pulled = (v: number, lines: readonly number[], pull: number, from = 0): number =>
  line(v, lines, pull) ?? snap(snap(v - from, 0.25) + from);

/** The piece where this ray points. */
export function carry(r: Recipe, g: Grip, ray: Ray, eye: Eye, pull = PULL.usual): Held {
  const u = g.pieces[g.i]!;
  const near = Math.min(PULL.most, Math.max(PULL.least, pull));
  const sits = pieceOf(u).sits;
  const to =
    sits === 'wall'
      ? onAWall(r, g, u, ray, eye, near)
      : isRing(u)
        ? round(g, u, ray)
        : stood(r, g, u, ray, near);
  if (!to) return { pieces: [...g.pieces], i: g.i, on: hostOf(g.pieces, g.i) };
  let pieces = moveIn(r, g.pieces, g.i, keepIn(r, to));
  const next = pieces[g.i]!;
  const [dx, dy, dz] = [next.at[0] - u.at[0], next.at[1] - u.at[1], next.at[2] - u.at[2]];
  if (g.along.size && (next.turn ?? 0) === (u.turn ?? 0))
    pieces = pieces.map((v, k) =>
      g.along.has(k) && !g.carried.has(k)
        ? { ...v, at: [snap(v.at[0] + dx), Math.max(0, snap(v.at[1] + dy)), snap(v.at[2] + dz)] }
        : v,
    );
  pieces = tidyIn(r, pieces);
  return { pieces, i: g.i, on: hostOf(pieces, g.i) };
}

// ---- on a wall

function onAWall(r: Recipe, g: Grip, u: Use, ray: Ray, eye: Eye, pull: number): Use | null {
  const uses = g.pieces;
  const away = (k: number) => g.carried.has(k) || g.along.has(k) || isBase(uses[k]!, r);
  const hit = cast(uses, ray, (k) => away(k) || !facesOf(uses[k]!).walls.length);
  const all = wallsOf(uses).filter((w) => !away(w.i));
  if (!all.length) return stoodAnyway(r, u, ray);
  let wall: OnWall | null = null;
  let [s, y] = [0, 0];
  if (hit && Math.abs(hit.n[1]) < 0.3) {
    const turn = wrap8(Math.atan2(-hit.n[0], -hit.n[2]) / (Math.PI / 4));
    const [nx, nz] = facing(turn);
    const c = hit.at[0] * nx + hit.at[2] * nz;
    wall =
      all
        .filter((w) => w.i === hit.i && w.turn === turn && Math.abs(planeAt(w, hit.at[1]) - c) < 0.4)
        .sort((a, b) => Math.abs(a.c - c) - Math.abs(b.c - c))[0] ?? null;
    if (wall) {
      const [ax, az] = along(turn);
      [s, y] = [hit.at[0] * ax + hit.at[2] * az, hit.at[1]];
    }
  }
  if (!wall) {
    // The nearest place on a wall that can be seen from here.
    let least = Infinity;
    for (const w of all) {
      const [nx, nz] = facing(w.turn);
      if (nx * eye[0] + nz * eye[1] < 0.12) continue;
      const down = nx * ray.dir[0] + nz * ray.dir[2];
      if (Math.abs(down) < 1e-6) continue;
      const t = (planeAt(w, (w.y0 + w.y1) / 2) - nx * ray.from[0] - nz * ray.from[2]) / down;
      if (t <= 0) continue;
      const [ax, az] = along(w.turn);
      const [x, h, z] = [0, 1, 2].map((k) => ray.from[k]! + ray.dir[k]! * t) as [number, number, number];
      const at = x * ax + z * az;
      const [cu, cy] = [Math.min(w.u1, Math.max(w.u0, at)), Math.min(w.y1, Math.max(w.y0, h))];
      // A wall behind the building counts as further off.
      const off = Math.hypot(at - cu, h - cy) + t * 0.02;
      if (off < least) [least, wall, s, y] = [off, w, cu, cy];
    }
  }
  if (!wall) return null;
  return placeOnWall(uses, u, wall, s, y, pull, away, g.fresh);
}

/** On this wall at (s, y), its middle there: in line with what is near. */
export function placeOnWall(
  uses: readonly Use[],
  given: Use,
  w: OnWall,
  s: number,
  y: number,
  pull: number,
  skip: (k: number) => boolean,
  fresh = true,
): Use {
  const fit = fitOf(given);
  let u = given;
  if (fresh || (given.turn ?? 0) !== w.turn)
    u = fresh && fit === 'front' ? wide(fitted(given, w), w) : fitted(given, w);
  if (fresh && (fit === 'span' || fit === 'sheet')) u = fitted(wide(u, w), w);
  const box = shapeOf(u).box;
  const half = (box.x1 - box.x0) / 2;
  const mid = (w.u0 + w.u1) / 2;
  const hung = hungOn(uses, w, skip);
  const lines = [mid];
  for (const v of hung) {
    const c = (v.u0 + v.u1) / 2;
    lines.push(c, 2 * mid - c);
    // End to end with its own kind.
    if (uses[v.i]!.p === u.p) lines.push(v.u1 + half, v.u0 - half);
  }
  const bays = baysOf(w, half * 2);
  let at = line(s, lines, pull * 1.2) ?? pulled(s, bays, pull, mid);
  at = half * 2 >= w.u1 - w.u0 ? mid : Math.min(w.u1 - half, Math.max(w.u0 + half, at));

  // Its foot: the finger holds it by its middle.
  const foot = y - (box.y0 + box.y1) / 2;
  const floors = storeysOf(w);
  const ground = Math.max(w.y0 < 0.3 ? 0.1 : 0, w.y0);
  let h: number;
  if (fit === 'foot' || fit === 'front' || fit === 'step') {
    const steps = fit === 'step' && w.y0 < 0.3 && u.p !== 'bay' ? 0 : ground;
    // (Upstairs it goes no higher than its wall.)
    const top = Math.max(steps, w.y1 - box.y1);
    h = foot < ground + 1.1 ? steps : Math.min(top, pulled(foot, floors.slice(1), pull * 2));
  } else if (fit === 'span') h = w.y1 - Math.max(0.02, box.y1 + (u.p === 'icing' ? 0 : 0.1));
  else if (fit === 'sheet' || fit === 'pier') h = w.y0;
  else {
    const same = hung.flatMap((v) => {
      const o = uses[v.i]!;
      const f = fitOf(o);
      return o.p === u.p || (f === fit && f !== 'high') ? [o.at[1], o.at[1] + STOREY, o.at[1] - STOREY] : [];
    });
    const over =
      fit === 'over'
        ? hung
            .filter((v) => OPENS.has(fitOf(uses[v.i]!) ?? 'high'))
            .map((v) => v.y1 + (box.y0 < -0.3 ? 0.65 : 0.1))
        : [];
    const sills =
      fit === 'bay' ? floors.map((f) => f + 0.9 - box.y0) : fit === 'storey' ? floors.slice(1) : [];
    h = pulled(foot, [...same, ...over, ...sills], pull * 1.3, w.y0);
    const [low, high] = [
      w.y0 - box.y0 + (fit === 'board' ? 0 : 0.05),
      w.y1 - box.y1 - (fit === 'board' ? -0.4 : 0.05),
    ];
    h = high < low ? low : Math.min(high, Math.max(low, h));
  }
  return hang(u, w, at, h);
}

/** As wide as the wall. */
function wide(u: Use, w: OnWall): Use {
  const o = settingsOf(u);
  if (typeof o.w !== 'number') return u;
  const box = shapeOf(u).box;
  const more = w.u1 - w.u0 - 0.3 - (box.x1 - box.x0);
  return more > 0.3 ? fitted({ ...u, o: { ...o, w: Math.min(16, o.w + more) } }, w) : u;
}

// ---- on the ground, on a roof

/** A ray's place on a level so high. */
const onLevel = (ray: Ray, y: number): [number, number] | null => {
  const t = (y - ray.from[1]) / ray.dir[1];
  return ray.dir[1] < -1e-4 && t > 0 ? [ray.from[0] + ray.dir[0] * t, ray.from[2] + ray.dir[2] * t] : null;
};

function stoodAnyway(r: Pick<Recipe, 'd'>, u: Use, ray: Ray): Use {
  const p = onLevel(ray, 0) ?? [0, 0];
  const { turn: _t, ...rest } = u;
  return { ...rest, at: [snap(p[0], 0.25), 0, snap(Math.min(r.d / 2 - 0.5, p[1]), 0.25)] };
}

function stood(r: Recipe, g: Grip, u: Use, ray: Ray, pull: number): Use | null {
  const uses = g.pieces;
  const fit = fitOf(u);
  const body = isBody(u);
  const flat = u.p === 'ground';
  const garden = pieceOf(u).shelf === 'garden' || fit === 'garden' || fit === 'pavement' || fit === 'path';
  const gone = (k: number) =>
    g.carried.has(k) || pieceOf(uses[k]!).sits === 'wall' || isBase(uses[k]!, r) || isRing(uses[k]!);
  const plane = onLevel(ray, 0);
  let [x, z] = plane ?? [u.at[0], u.at[2]];
  let under = -1;
  if (!flat) {
    const hit = met(r, g, ray);
    // (Under the building itself is no place for it: there it comes out in front after all.)
    const inside = uses.some((v, k) => {
      const c = boxOf(v);
      return !gone(k) && isBody(v) && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1;
    });
    if (hit && (!g.hidden || !plane || inside)) {
      const steep = Math.abs(hit.n[1]) < 0.3;
      if (steep && body) {
        // A block goes behind a wall it is held against only when it is held over the ground there.
      } else if (steep && garden) {
        // Against the wall, on the ground.
        const b = shapeOf(u).box;
        const out = Math.max(0.2, (b.z1 - b.z0) / 2 + 0.1);
        [x, z] = [hit.at[0] + hit.n[0] * out, hit.at[2] + hit.n[2] * out];
      } else if (steep) {
        // Over the wall's edge: on the roof above it.
        [x, z, under] = [hit.at[0] - hit.n[0] * 0.5, hit.at[2] - hit.n[2] * 0.5, hit.i];
      } else if (!body || roofOf(uses[hit.i]!)) [x, z, under] = [hit.at[0], hit.at[2], hit.i];
    }
  }
  const at = (px: number, py: number, pz: number): Use => ({
    ...u,
    at: [snap(px), Math.max(0, snap(py)), snap(pz)],
  });

  if (fit === 'cap' || fit === 'roundcap') {
    // A roof goes over a whole body: the one under the finger, or the nearest. It never lies on the grass.
    let best = -1;
    let least = Infinity;
    let held = under;
    for (let k = 0; k < 9 && held >= 0 && !isBody(uses[held]!); k++) held = hostOf(uses, held);
    uses.forEach((v, k) => {
      const top = !gone(k) && isBody(v) ? roofOf(v) : null;
      if (!top) return;
      const p = onLevel(ray, top.y) ?? [x, z];
      const off = Math.max(top.x0 - p[0], p[0] - top.x1, 0) + Math.max(top.z0 - p[1], p[1] - top.z1, 0);
      const other = uses.some(
        (c, j) =>
          j !== k &&
          !gone(j) &&
          Math.abs(c.at[1] - top.y) < 0.3 &&
          Math.hypot(c.at[0] - v.at[0], c.at[2] - v.at[2]) < 0.6 &&
          boxOf(c).x1 - boxOf(c).x0 > (top.x1 - top.x0) * 0.7,
      );
      const cost = (k === held ? 0 : off + 1) + (other ? 1.2 : 0) - top.y * 0.01;
      if (cost < least) [least, best] = [cost, k];
    });
    if (best >= 0) {
      const home = g.fresh ? -1 : hostOf(uses, g.i);
      if (best === home) {
        const top = roofOf(uses[best]!)!;
        const p = onLevel(ray, top.y);
        const [cx, cz] = [(top.x0 + top.x1) / 2, (top.z0 + top.z1) / 2];
        // Still over its own walls: one that covers them sits square on them, a smaller one slides about on
        // them, and is pulled to their middle.
        const own = boxOf(u);
        const over = (v: number, mid: number, wall: number, roof: number) => {
          const room = Math.max(0, (wall - roof) / 2);
          return pulled(Math.min(mid + room, Math.max(mid - room, v)), [mid], pull * 2.5);
        };
        return p
          ? at(
              over(p[0], cx, top.x1 - top.x0, own.x1 - own.x0),
              top.y,
              over(p[1], cz, top.z1 - top.z0, own.z1 - own.z0),
            )
          : null;
      }
      return fitOver(u, uses[best]!);
    }
  }

  // Lines worth keeping to: the middle of what it is on, the plot's, its neighbours', and their edges.
  const b = boxOf(at(0, 0, 0));
  const [lx, lz]: [number[], number[]] = [[0], []];
  if (under >= 0) {
    const h = boxOf(uses[under]!);
    lx.push((h.x0 + h.x1) / 2);
    lz.push((h.z0 + h.z1) / 2);
  }
  const mid = under >= 0 ? lx[1]! : 0;
  uses.forEach((v, k) => {
    if (gone(k)) return;
    const c = boxOf(v);
    if (v.p === u.p) {
      lx.push(v.at[0], 2 * mid - v.at[0]);
      lz.push(v.at[2]);
    }
    if (body && isBody(v)) {
      lx.push(c.x1 - b.x0, c.x0 - b.x1, c.x0 - b.x0, c.x1 - b.x1, (c.x0 + c.x1) / 2);
      lz.push(c.z1 - b.z0, c.z0 - b.z1, c.z0 - b.z0, c.z1 - b.z1, (c.z0 + c.z1) / 2);
    } else if (v.p === u.p && garden) {
      lx.push(c.x1 - b.x0, c.x0 - b.x1);
      lz.push(c.z1 - b.z0, c.z0 - b.z1);
    }
  });
  if (garden || body || under < 0) {
    lx.push(-r.w / 2 - b.x0, r.w / 2 - b.x1);
    lz.push(-r.d / 2 - b.z0, r.d / 2 - b.z1);
  }
  x = pulled(x, lx, pull);
  z = pulled(z, lz, pull);
  if (flat) return at(x, 0, z);
  const top = under >= 0 && body ? roofOf(uses[under]!) : null;
  if (body) return at(x, top ? top.y : 0, z);
  if (fit === 'slope' && u.p === 'dormer') return dormer(uses, at(x, 0, z), gone) ?? null;
  const q = at(x, 0, z);
  // On a wall's head or a roof when the finger is there; otherwise the ground, even when it is under an eave.
  return under < 0 ? q : at(x, restAt(uses, q, gone), z);
}

/** A dormer looks out of the slope it is on, whichever way that falls. */
function dormer(uses: readonly Use[], u: Use, gone: (k: number) => boolean): Use {
  const h = cast(uses, { from: [u.at[0], 400, u.at[2]], dir: [0, -1, 0] }, gone);
  if (!h) return u;
  const { turn: _t, ...rest } = u;
  const turn =
    h.n[1] > 0.97 ? (u.turn ?? 0) : wrap8(Math.round(Math.atan2(-h.n[0], -h.n[2]) / (Math.PI / 2)) * 2);
  return { ...rest, at: [u.at[0], Math.max(0, snap(h.at[1] - 0.05)), u.at[2]], ...(turn ? { turn } : {}) };
}

/** A band slides up and down its body. */
function round(g: Grip, u: Use, ray: Ray): Use | null {
  const uses = g.pieces;
  const host = hostOf(uses, g.i);
  const hit = cast(uses, ray, (k) => g.carried.has(k) || !isBody(uses[k]!));
  const k = hit?.i ?? host;
  if (k < 0) return stoodAnyway({ d: 48 }, u, ray);
  const v = uses[k]!;
  const b = boxOf(v);
  const o = settingsOf(v);
  const own = settingsOf(u);
  const h = typeof own.h === 'number' ? own.h : 0.3;
  const y = hit ? hit.at[1] : u.at[1];
  const lines = [
    b.y0,
    b.y1 - h,
    ...storeysOf(b)
      .slice(1)
      .map((l) => l - h / 2),
  ];
  const set: Record<string, number | string | boolean> = {};
  if (k !== host || g.fresh)
    for (const key of ['w', 'd', 'r', 'corner', 'which', 'sides'])
      if (key in own && key in o && typeof own[key] === typeof o[key]) set[key] = o[key]!;
  const at = Math.min(b.y1 - h, Math.max(b.y0, pulled(y - h / 2, lines, 0.5)));
  return { ...u, o: { ...own, ...set }, at: [v.at[0], snap(at), v.at[2]] };
}

export { wallsFacing };
