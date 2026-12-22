import { HEIGHT_RES, HEIGHT_STEP, MAP_SIZE, SCENERY_MARGIN } from '../data/world';

/** The scenery round the map is drawn this coarsely (m). */
export const SCENERY_STEP = 32;
/** The scenery's first grid line and how many it has each way. */
export const SCENERY_START = -Math.ceil(SCENERY_MARGIN / SCENERY_STEP) * SCENERY_STEP;
export const SCENERY_RES = (MAP_SIZE - 2 * SCENERY_START) / SCENERY_STEP + 1;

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

/**
 * The ground exactly as it is drawn (render/terrain.ts): two flat triangles to each 8 m cell of the
 * map and each 32 m cell of the scenery round it. `ClientWorld.heightAt` runs a smooth (bilinear)
 * surface through the same samples, as the sim does; between them the two differ by up to a metre on
 * a steep hill, so anything that must lie on the lawn and not under it asks here.
 */
export class DrawnGround implements Ground {
  private scenery = new Float32Array(SCENERY_RES * SCENERY_RES).fill(NaN);

  constructor(
    private heights: Float32Array,
    private beyond: (x: number, z: number) => number,
  ) {}

  /** The scenery's height at one of its grid points, worked out once: the scenery is built once too. */
  sceneryAt(i: number, j: number): number {
    const k = j * SCENERY_RES + i;
    let v = this.scenery[k]!;
    if (v !== v) {
      v = this.beyond(SCENERY_START + i * SCENERY_STEP, SCENERY_START + j * SCENERY_STEP);
      v = this.scenery[k] = Math.fround(v);
    }
    return v;
  }

  h(x: number, z: number): number {
    const inside = x >= 0 && z >= 0 && x <= MAP_SIZE && z <= MAP_SIZE;
    if (!inside) return this.outside(x, z);
    const y = this.inside(x, z);
    // Along the city limit both grounds end, each with its own edge: what lies there clears them both.
    return x === 0 || z === 0 || x === MAP_SIZE || z === MAP_SIZE ? Math.max(y, this.outside(x, z)) : y;
  }

  cell(x: number, z: number): number {
    return x >= 0 && z >= 0 && x <= MAP_SIZE && z <= MAP_SIZE ? HEIGHT_STEP : SCENERY_STEP;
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

/** Height in a cell of corners a (0, 0), b (1, 0), d (0, 1) and e (1, 1), drawn as a-d-b and b-d-e. */
function inCell(a: number, b: number, d: number, e: number, u: number, v: number): number {
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
