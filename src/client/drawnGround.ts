import { HEIGHT_RES, HEIGHT_STEP, MAP_SIZE, SCENERY_MARGIN } from '../data/world';

/** The scenery round the map is drawn this coarsely (m). */
export const SCENERY_STEP = 32;
/** The scenery's first grid line and how many it has each way. */
export const SCENERY_START = -Math.ceil(SCENERY_MARGIN / SCENERY_STEP) * SCENERY_STEP;
export const SCENERY_RES = (MAP_SIZE - 2 * SCENERY_START) / SCENERY_STEP + 1;

/**
 * A shore beyond the map, near it, is drawn finer than the rest of the scenery where the land is all shore (the
 * islands) or its one river has steep banks (the desert): 32 m triangles cut both into teeth. Each cell of the
 * scenery the waterline may cross within `reach` metres of the map is cut into `cut` × `cut`.
 */
export const FINE_SHORE = { cut: 4, reach: { islands: 360, desert: 1_100 }, low: -1.6, high: 1.5 };

/** Ground that things are laid on: its height, and the size of the cells it is drawn in there. */
export interface Ground {
  /** Height at a point (m). */
  h(x: number, z: number): number;
  /**
   * The ground is flat triangles, two a cell, cut from (x + 1, z) to (x, z + 1): it can fold only
   * along x = k·cell, z = k·cell and x + z = k·cell. 0: it doesn't fold.
   */
  cell(x: number, z: number): number;
}

/** Where the lawn is cut open (a dig, docs/plans/the-dig.md): how deep it goes at a place; null: not here. */
export interface GroundHole {
  under(x: number, z: number): number | null;
}

/**
 * The ground exactly as it is drawn (render/terrain.ts): two flat triangles to each 8 m cell of the
 * map and each 32 m cell of the scenery round it (finer along the islands' shores: `FINE_SHORE`). `ClientWorld.heightAt` runs a smooth (bilinear)
 * surface through the same samples, as the sim does; between them the two differ by up to a metre on
 * a steep hill, so anything that must lie on the lawn and not under it asks here.
 */
export class DrawnGround implements Ground {
  private scenery = new Float32Array(SCENERY_RES * SCENERY_RES).fill(NaN);
  /** Heights worked out between the scenery's grid points, by their place in the finer grid. */
  private readonly between = new Map<number, number>();
  /** Where it is cut open: none, in most cities. */
  holes: readonly GroundHole[] = [];
  /** Trodden bare there: no grass grows on it. Nowhere, in most cities. */
  bare: ((x: number, z: number) => boolean) | null = null;

  constructor(
    private heights: Float32Array,
    /** The height off the map; `k`: at this point of the scenery's grid. */
    private beyond: (x: number, z: number, k?: number) => number,
    /** How far beyond the map this land's shores are drawn finer (m): not at all, on most. */
    private readonly reach = 0,
  ) {}

  /** Is a cell of the scenery (by its first corner) drawn finer? */
  isFine(i: number, j: number): boolean {
    if (!this.reach || i < 0 || j < 0 || i >= SCENERY_RES - 1 || j >= SCENERY_RES - 1) return false;
    const x = SCENERY_START + i * SCENERY_STEP;
    const z = SCENERY_START + j * SCENERY_STEP;
    const off = (v: number) => Math.max(0, -v - SCENERY_STEP, v - MAP_SIZE);
    if (Math.max(off(x), off(z)) > this.reach) return false;
    if (x >= 0 && x < MAP_SIZE && z >= 0 && z < MAP_SIZE) return false;
    const a = this.sceneryAt(i, j);
    const b = this.sceneryAt(i + 1, j);
    const c = this.sceneryAt(i, j + 1);
    const d = this.sceneryAt(i + 1, j + 1);
    return Math.min(a, b, c, d) < FINE_SHORE.high && Math.max(a, b, c, d) > FINE_SHORE.low;
  }

  /**
   * A height on the finer grid (its points are `FINE_SHORE.cut` to a scenery cell each way). Along the edge of a
   * cell that isn't cut the point is on the straight line between its corners, so no crack opens there.
   */
  fineAt(fi: number, fj: number): number {
    const { cut } = FINE_SHORE;
    const i = Math.floor(fi / cut);
    const j = Math.floor(fj / cut);
    const u = fi - i * cut;
    const v = fj - j * cut;
    if (!u && !v) return this.sceneryAt(i, j);
    if (!u && !(this.isFine(i, j) && this.isFine(i - 1, j)))
      return lerp(this.sceneryAt(i, j), this.sceneryAt(i, j + 1), v / cut);
    if (!v && !(this.isFine(i, j) && this.isFine(i, j - 1)))
      return lerp(this.sceneryAt(i, j), this.sceneryAt(i + 1, j), u / cut);
    const key = fj * (SCENERY_RES * cut) + fi;
    let y = this.between.get(key);
    if (y === undefined) {
      const step = SCENERY_STEP / cut;
      y = Math.fround(this.beyond(SCENERY_START + fi * step, SCENERY_START + fj * step));
      this.between.set(key, y);
    }
    return y;
  }

  /** The scenery's height at one of its grid points, worked out once: the scenery is built once too. */
  sceneryAt(i: number, j: number): number {
    const k = j * SCENERY_RES + i;
    let v = this.scenery[k]!;
    if (v !== v) {
      v = this.beyond(SCENERY_START + i * SCENERY_STEP, SCENERY_START + j * SCENERY_STEP, k);
      v = this.scenery[k] = Math.fround(v);
    }
    return v;
  }

  h(x: number, z: number): number {
    const inside = x >= 0 && z >= 0 && x <= MAP_SIZE && z <= MAP_SIZE;
    if (!inside) return this.outside(x, z);
    const y = this.inside(x, z);
    for (const o of this.holes) {
      const under = o.under(x, z);
      if (under !== null) return under;
    }
    // Along the city limit both grounds end, each with its own edge: what lies there clears them both.
    return x === 0 || z === 0 || x === MAP_SIZE || z === MAP_SIZE ? Math.max(y, this.outside(x, z)) : y;
  }

  cell(x: number, z: number): number {
    if (x >= 0 && z >= 0 && x <= MAP_SIZE && z <= MAP_SIZE) return HEIGHT_STEP;
    const at = (v: number) => Math.floor((v - SCENERY_START) / SCENERY_STEP);
    return this.isFine(at(x), at(z)) ? SCENERY_STEP / FINE_SHORE.cut : SCENERY_STEP;
  }

  private inside(x: number, z: number): number {
    const H = this.heights;
    const i = Math.min(HEIGHT_RES - 2, Math.floor(x / HEIGHT_STEP));
    const j = Math.min(HEIGHT_RES - 2, Math.floor(z / HEIGHT_STEP));
    const k = j * HEIGHT_RES + i;
    return inCell(
      H[k]!,
      H[k + 1]!,
      H[k + HEIGHT_RES]!,
      H[k + HEIGHT_RES + 1]!,
      x / HEIGHT_STEP - i,
      z / HEIGHT_STEP - j,
    );
  }

  private outside(x: number, z: number): number {
    const fx = Math.max(0, Math.min(SCENERY_RES - 1, (x - SCENERY_START) / SCENERY_STEP));
    const fz = Math.max(0, Math.min(SCENERY_RES - 1, (z - SCENERY_START) / SCENERY_STEP));
    const i = Math.min(SCENERY_RES - 2, Math.floor(fx));
    const j = Math.min(SCENERY_RES - 2, Math.floor(fz));
    if (this.isFine(i, j)) {
      const { cut } = FINE_SHORE;
      const gi = Math.min(i * cut + cut - 1, Math.floor(fx * cut));
      const gj = Math.min(j * cut + cut - 1, Math.floor(fz * cut));
      return inCell(
        this.fineAt(gi, gj),
        this.fineAt(gi + 1, gj),
        this.fineAt(gi, gj + 1),
        this.fineAt(gi + 1, gj + 1),
        fx * cut - gi,
        fz * cut - gj,
      );
    }
    return inCell(
      this.sceneryAt(i, j),
      this.sceneryAt(i + 1, j),
      this.sceneryAt(i, j + 1),
      this.sceneryAt(i + 1, j + 1),
      fx - i,
      fz - j,
    );
  }
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Height in a cell of corners a (0, 0), b (1, 0), d (0, 1) and e (1, 1), drawn as a-d-b and b-d-e. */
function inCell(a: number, b: number, d: number, e: number, u: number, v: number): number {
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
