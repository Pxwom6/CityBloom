import type { Vector3 } from 'three';
import type { ClientWorld } from '../client/world';
import type { DressChoice, DressId } from '../data/dress';
import type { PaintId } from '../data/paints';
import type { BuildingData } from '../sim/protocol';
import { DRESSING } from './dress';

/** A paint being tried on this page alone, before it is chosen: over the whole city, or over one district. */
export interface Trial {
  /** null: as built. */
  paint: PaintId | null;
  /** The district it is tried on; none: the whole city. */
  district?: number;
}

/** … and something to dress up in being tried (src/data/dress.ts). */
export interface DressTrial {
  /** null: nothing put up. */
  dress: DressChoice | null;
  district?: number;
}

/** Buildings are painted a block at a time (m), and those too far off to be seen one by one, by the district. */
const BLOCK = 128;
const FAR_BLOCK = 512;
const FAR = 700;

/** What painting asks of the buildings' renderer. */
export interface Painter {
  /** Has this building's look in this paint been made ready to draw? Makes some of it if not. */
  ready: (b: BuildingData, paint: PaintId | null, away: number, dress: DressId | null) => void;
  /** These wear their new paint now. */
  done: (ids: number[]) => void;
  /** Meshes on show still waiting to be built again. */
  behind: () => number;
  /** All of it is painted; these are the paints worn now, and the sets put up. */
  finished: (worn: ReadonlySet<PaintId | null>, dressed: ReadonlySet<DressId>) => void;
}

/**
 * Which paint each building is drawn in (src/data/paints.ts): its district's, or the city's, or the one being tried;
 * and what it is dressed up with (src/data/dress.ts), which is chosen the same way beside it. When either changes the
 * town is painted a few blocks a frame, the nearest first: a building goes on wearing the old paint until its block's
 * turn comes, so a slow phone never stops for it. A city as built keeps nothing here.
 */
export class Paintwork {
  /** What each building is drawn in where that isn't as built. */
  private worn = new Map<number, PaintId>();
  /** … and what each is dressed up with, where it is. */
  private hung = new Map<number, DressId>();
  /** The blocks still to paint, nearest first, and how far the first of them has come. */
  private queue: { ids: number[]; away: number; at: number }[] = [];
  private seen = -1;
  private seenTrial: Trial | null = null;
  private seenDress: DressTrial | null = null;
  private seenSeason: DressId | null = null;
  trial: Trial | null = null;
  /** The trial has been chosen: it stays on show until the city itself says so, and then there is none. */
  keeping = false;
  /** The same for dressing up. */
  dressTrial: DressTrial | null = null;
  keepingDress = false;
  /** What a place that dresses by the season wears now (`seasonDress`), which the renderer says every frame. */
  season: DressId = 'winter';
  /** Some place on show goes by the season, so another season is news. */
  private bySeason = false;
  /** Some place wants dressing up, and what does it isn't here yet: it is on its way. */
  private waitsForIt = false;
  /** The longest a frame may go on painting (ms). */
  frameMs = 4;

  constructor(
    private world: ClientWorld,
    private painter: Painter,
  ) {}

  /** The paint a place wears, as the city has it or as the player is trying it. */
  at(x: number, z: number): PaintId | null {
    const { world, trial } = this;
    const id = world.districts.size ? world.districtAt(x, z) : 0;
    if (trial && trial.district !== undefined && trial.district === id) return trial.paint;
    const own = id ? world.districts.get(id)?.paint : undefined;
    if (own) return own === 'built' ? null : own;
    return trial && trial.district === undefined ? trial.paint : world.paint;
  }

  /** What a place is dressed up with, as the city has it or as the player is trying it. */
  dressAt(x: number, z: number): DressId | null {
    const { world, dressTrial: trial } = this;
    const id = world.districts.size ? world.districtAt(x, z) : 0;
    let choice: DressChoice | 'none' | null;
    if (trial && trial.district !== undefined && trial.district === id) choice = trial.dress;
    else {
      const own = id ? world.districts.get(id)?.dress : undefined;
      choice = own ?? (trial && trial.district === undefined ? trial.dress : world.dress);
    }
    if (!choice || choice === 'none') return null;
    if (!DRESSING.here) {
      this.waitsForIt = true;
      void DRESSING.load();
      return null;
    }
    if (choice !== 'season') return choice;
    this.bySeason = true;
    return this.season;
  }

  /** What a building is drawn in now. */
  of(b: BuildingData): PaintId | null {
    return this.worn.get(b.id) ?? null;
  }
  /** What it is dressed up with now. */
  dressOf(b: BuildingData): DressId | null {
    return this.hung.get(b.id) ?? null;
  }

  private wear(b: BuildingData): void {
    const paint = this.at(b.x, b.z);
    if (paint) this.worn.set(b.id, paint);
    else this.worn.delete(b.id);
    const dress = this.dressAt(b.x, b.z);
    if (dress) this.hung.set(b.id, dress);
    else this.hung.delete(b.id);
  }

  /** A building that has come (or grown into another) is painted before it is drawn. */
  came(b: BuildingData): void {
    this.wear(b);
  }
  went(id: number): void {
    this.worn.delete(id);
    this.hung.delete(id);
  }

  /** The whole city, before any of it is drawn. */
  begin(): void {
    this.settle();
    for (const b of this.world.buildings.values()) this.came(b);
  }

  private settle(): void {
    this.seen = this.world.districtsVersion;
    this.seenTrial = this.trial;
    this.seenDress = this.dressTrial;
    this.seenSeason = this.season;
    this.bySeason = this.waitsForIt = false;
    this.queue = [];
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  /** Is the town on show in a paint only being tried, or that is still coming off it? Nobody else sees it so. */
  get trying(): boolean {
    return !!this.trial || this.trial !== this.seenTrial || this.busy;
  }

  /** Does the city wear a trial's paint by now? */
  private agreed({ paint, district }: Trial): boolean {
    const own = district === undefined ? undefined : this.world.districts.get(district)?.paint;
    return (own === 'built' ? null : (own ?? this.world.paint)) === paint;
  }

  private agreedDress({ dress, district }: DressTrial): boolean {
    const own = district === undefined ? undefined : this.world.districts.get(district)?.dress;
    return (own === 'none' ? null : (own ?? this.world.dress)) === dress;
  }

  /** Once a frame. */
  update(eye: Vector3, all = false): void {
    if (this.keeping && (!this.trial || this.agreed(this.trial))) {
      this.trial = null;
      this.keeping = false;
    }
    if (this.keepingDress && (!this.dressTrial || this.agreedDress(this.dressTrial))) {
      this.dressTrial = null;
      this.keepingDress = false;
    }
    if (
      this.seen !== this.world.districtsVersion ||
      this.seenTrial !== this.trial ||
      this.seenDress !== this.dressTrial ||
      (this.bySeason && this.seenSeason !== this.season) ||
      (this.waitsForIt && DRESSING.here)
    ) {
      this.plan(eye);
      // (Taken off before a block of it was done: what was made ready for it goes too.)
      if (!this.queue.length) this.finish();
    }
    if (!this.queue.length || (!all && this.painter.behind() > 1)) return;
    const from = performance.now();
    while (this.queue.length) {
      const block = this.queue[0]!;
      for (; block.at < block.ids.length; block.at++) {
        if (!all && performance.now() - from > this.frameMs) return;
        const b = this.world.buildings.get(block.ids[block.at]!);
        if (b) this.painter.ready(b, this.at(b.x, b.z), block.away, this.dressAt(b.x, b.z));
      }
      this.queue.shift();
      for (const id of block.ids) {
        const b = this.world.buildings.get(id);
        if (b) this.wear(b);
      }
      this.painter.done(block.ids);
      if (!all) break;
    }
    if (!this.queue.length) this.finish();
  }

  /** Nothing is waiting for its paint: only what is worn need be kept. */
  private finish(): void {
    const worn = new Set<PaintId | null>(this.worn.values());
    if (this.worn.size < this.world.buildings.size || !worn.size) worn.add(null);
    this.painter.finished(worn, new Set(this.hung.values()));
  }

  /** Which buildings wear another paint now, by the block, the nearest first. */
  private plan(eye: Vector3): void {
    this.settle();
    const blocks = new Map<string, { ids: number[]; away: number; at: number }>();
    for (const b of this.world.buildings.values()) {
      if (this.at(b.x, b.z) === this.of(b) && this.dressAt(b.x, b.z) === this.dressOf(b)) continue;
      const near = Math.hypot(b.x - eye.x, b.z - eye.z, eye.y) < FAR;
      const size = near ? BLOCK : FAR_BLOCK;
      const [i, j] = [Math.floor(b.x / size), Math.floor(b.z / size)];
      const k = `${size}:${i}:${j}`;
      let block = blocks.get(k);
      if (!block) {
        const away = Math.hypot((i + 0.5) * size - eye.x, (j + 0.5) * size - eye.z, eye.y);
        blocks.set(k, (block = { ids: [], away, at: 0 }));
      }
      block.ids.push(b.id);
    }
    this.queue = [...blocks.values()].sort((a, b) => a.away - b.away);
  }
}
