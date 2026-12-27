import { Group, type Vector3 } from 'three';
import type { ClientWorld } from '../client/world';
import type { CivicData } from '../sim/protocol';
import { CIVIC } from '../data/civic';
import { assets } from './assets/registry';
import type { ModelData } from './assets/builder';
import type { BakedModel } from '../models/baked';
import { buildingYaw } from './buildings';
import { leanOf } from '../home/plot';
import { leant } from './leaning';
import { LodChunks, type ChunkItem, type LodMaterials, type LodRange, type View } from './lodChunks';
import type { Dept } from '../data/economy';
import { TICKS_PER_HOUR } from '../sim/time';
import { civicRuns, Surroundings } from './running';
import { Tops } from './tops';

const NONE = new Float32Array();
/** Nothing at all. */
const LAWN: ModelData = { pos: NONE, nrm: NONE, col: NONE, emi: NONE, height: 0, shade: new Uint8Array() };

/** Civic buildings are merged per chunk of this many metres: drawn at every distance, near, far, skyline. */
const CHUNKS: [number, number, number, number] = [512, 128, 128, 512];

/**
 * Civic buildings (utilities, services, parks, landmarks): merged into meshes per 512 m chunk, so
 * a big city's hundreds of pumps, schools and stations cost a handful of draw calls. A chunk is
 * rebuilt only when something in it changes how it looks. Hand-made models (phase 3) are drawn at
 * three levels of detail, as zoned buildings are (LodChunks).
 */
export class CivicRenderer {
  readonly group = new Group();
  readonly heights = new Map<number, number>();
  /** Of a dig and its hall: how high each bit of the lot stands (`topAt`). */
  private readonly tops = new Map<number, Tops>();
  readonly chunks: LodChunks;
  /** What each civic's model depends on; unchanged means no rebuild. */
  private looks = new Map<number, string>();
  /** The first of its rows in the table of what turns, for each with something that does. */
  private rows = new Map<number, number>();
  /** Those of them with more on them than a flag, which flies whatever happens: asked every hour if they still run. */
  private machines = new Set<number>();
  private around: Surroundings;
  private asked = NaN;
  /** Those whose model isn't whole yet (`ModelData.waiting`). */
  private waiting = new Set<number>();
  /**
   * A player's own model by its hash (M46), or null: not on this device yet, or a friend's with
   * friends' buildings hidden. Set by the game.
   */
  customLook: ((hash: string, def: string) => BakedModel | null) | null = null;
  /** A pit's model by what is in it and its state (docs/plans/the-dig.md), once that part of the game is here. */
  pit: ((dig: NonNullable<CivicData['dig']>) => ModelData) | null = null;
  /** Told of a building drawn again though nothing about it changed: its garden trees go by its model. */
  onRedrawn: ((c: CivicData) => void) | null = null;

  constructor(
    private world: ClientWorld,
    private materials: LodMaterials,
  ) {
    this.around = new Surroundings(world);
    // (Its street's power goes and comes with the hour, and nobody says so of a city building.)
    world.on('stats', () => {
      const hour = Math.floor(world.stats.tick / TICKS_PER_HOUR);
      if (hour === this.asked) return;
      this.asked = hour;
      this.lookRound();
    });
    // Civic chunks rebuild as soon as they change (they change rarely, and a placed building
    // should appear at once).
    this.chunks = new LodChunks('civics', CHUNKS, materials, (id) => this.item(id), Infinity);
    this.chunks.gapScale = 0;
    this.group.add(this.chunks.group);
    world.onCivics((changed, removed) => {
      for (const id of removed) this.place(id);
      for (const id of changed) this.place(id);
    });
    // Ground cut away beside a site: its base goes further down.
    world.onTerrain((box) => {
      for (const id of world.civHash.query(box)) this.place(id);
    });
  }

  /** Put up everything that stands in the city (`GameRenderer.raise`). */
  raise(): void {
    for (const c of this.world.civics.values()) this.place(c.id);
  }

  private look(c: CivicData): string {
    // Fill by the steps the model has (a landfill's mound), so a truckload doesn't rebuild the chunk.
    const own = c.look && this.customLook?.(c.look, c.def) ? c.look : '';
    return `${c.def}:${c.variant}:${Math.round((c.fill ?? 0) * 4)}:${(c.modules ?? []).join('+')}:${c.stage ?? '-'}:${c.x}:${c.y}:${c.z}:${c.angle}:${c.side}:${this.world.civicFoot(c).toFixed(1)}:${own}:${c.dig ? c.dig.find + c.dig.state : ''}${c.home ? leanOf(c.home.straight) : ''}`;
  }

  /** The model a civic building is drawn with: a player's own (M46) when it's here and shown. */
  model(c: CivicData): ModelData {
    const own = c.look ? this.customLook?.(c.look, c.def) : null;
    if (c.look && own) return assets.civicLook(c.def, c.variant, c.look, own);
    // (A hole nobody can draw yet is a lawn.)
    if (c.dig && CIVIC.get(c.def)?.dig === 'pit') return this.pit?.(c.dig) ?? LAWN;
    const m = assets.civic(c.def, c.variant, c.fill, c.modules ?? [], c.stage);
    return c.home ? leant(m, leanOf(c.home.straight)) : m;
  }

  /** Draw again the buildings wearing players' own models (one arrived, or friends' were shown or hidden). */
  redrawLooks(): void {
    for (const c of this.world.civics.values()) if (c.look) this.again(c);
  }

  private again(c: CivicData): void {
    this.looks.delete(c.id);
    this.place(c.id);
    this.onRedrawn?.(c);
  }

  private item(id: number): ChunkItem | null {
    const c = this.world.civics.get(id);
    if (!c) return null;
    const def = CIVIC.get(c.def);
    return {
      x: c.x,
      y: c.y,
      z: c.z,
      yaw: buildingYaw(c),
      model: this.model(c),
      look: false,
      seed: c.id,
      reach: def ? Math.hypot(def.w, def.d) / 2 + 2 : 30,
      row0: this.rows.get(id),
      foot: this.world.civicFoot(c),
    };
  }

  private place(id: number): void {
    const c = this.world.civics.get(id);
    if (!c) {
      this.heights.delete(id);
      this.tops.delete(id);
      this.looks.delete(id);
      this.waiting.delete(id);
      this.turn(id, null, null);
      this.chunks.set(id, null);
      return;
    }
    const look = this.look(c);
    if (this.looks.get(id) === look) {
      this.run(c);
      return;
    }
    this.looks.set(id, look);
    const model = this.model(c);
    this.turn(id, c, model);
    this.heights.set(id, model.height);
    const def = CIVIC.get(c.def);
    if (def?.dig) this.tops.set(id, new Tops(model, def.w, def.d));
    if (model.waiting) this.waiting.add(id);
    else this.waiting.delete(id);
    this.chunks.set(id, c);
  }

  /**
   * How high it stands over a place of its lot, for whoever points at it: a dig and its hall have a lawn round them, with
   * the neighbours' houses right behind it.
   */
  topAt(c: CivicData, x: number, z: number): number {
    const tops = this.tops.get(c.id);
    if (!tops) return this.heights.get(c.id) ?? 8;
    const yaw = buildingYaw(c);
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const [dx, dz] = [x - c.x, z - c.z];
    return tops.at(dx * cos - dz * sin, dx * sin + dz * cos);
  }

  /** Rows of its own for what turns on a site, where it stands now; or its old ones given back. */
  private turn(id: number, c: CivicData | null, m: ModelData | null): void {
    const table = this.materials.turning?.table;
    if (!table) return;
    const was = this.rows.get(id);
    const row =
      c && m?.turns
        ? table.take(m.turns, { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c), seed: ~c.id }, civicRuns(c, this.around.of(c)), was) // prettier-ignore
        : 0;
    if (was) table.drop(was);
    if (row) this.rows.set(id, row);
    else this.rows.delete(id);
    if (row && m!.turns!.some((t) => t.by !== 'vane')) this.machines.add(id);
    else this.machines.delete(id);
  }

  /** Does it work now? What turns on it winds down, or goes on. */
  private run(c: CivicData): void {
    if (this.machines.has(c.id))
      this.materials.turning?.table.run(this.rows.get(c.id)!, civicRuns(c, this.around.of(c)));
  }

  /** The first of a building's rows in the table of what turns, or 0 (tests). */
  row(id: number): number {
    return this.rows.get(id) ?? 0;
  }

  private lookRound(): void {
    for (const id of this.machines) {
      const c = this.world.civics.get(id);
      if (c) this.run(c);
    }
  }

  /** The departments' funding, as the page has read or set it: what gets none stands still. */
  paid(funding: Partial<Record<Dept, number>>): void {
    Object.assign(this.around.funding, funding);
    this.lookRound();
  }

  /**
   * Draw again the civic buildings whose model may have changed though nothing about them did
   * (the war models arriving in a city with war on, M34): those whose def passes `which`.
   */
  redraw(which: (def: string) => boolean): void {
    for (const c of this.world.civics.values()) if (which(c.def)) this.again(c);
  }

  /** As `BuildingRenderer.modelsCame`: the sites that stood waiting for a kit building are drawn again. */
  modelsCame(all = false): void {
    for (const c of this.world.civics.values()) if (all || this.waiting.has(c.id)) this.again(c);
  }

  /** Once a frame: the levels of detail for where the camera is, and any rebuilds. */
  update(eye: Vector3, range: LodRange, all = false, view: View | null = null): void {
    this.chunks.update(eye, range, all, view);
  }

  data(id: number): CivicData | undefined {
    return this.world.civics.get(id);
  }
}
