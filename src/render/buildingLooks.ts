import type { ClientWorld } from '../client/world';
import { sightOf } from '../data/showpieces';
import { CELL } from '../data/zones';
import type { BakedModel } from '../models/baked';
import type { BuildingData } from '../sim/protocol';
import { assets, VARIANTS } from './assets/registry';

/** `BuildingData.state`: a burned-out lot, which has no model of its own. */
export const STATE_RUBBLE = 3;

type Lot = Pick<BuildingData, 'x' | 'z' | 'w' | 'd'>;

/** (`Math.hypot` may differ in its last digit from browser to browser; a square root may not.) */
const apart = (a: Lot, b: Lot): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z));

/** Do two buildings' lots touch (side by side or back to back; generously, a lot's length apart)? */
export function touching(a: Lot, b: Lot): boolean {
  return apart(a, b) <= Math.max(a.w, a.d, b.w, b.d) * CELL + 1.5;
}

type Placed = Pick<BuildingData, 'id' | 'def' | 'x' | 'z' | 'w' | 'd' | 'variant'>;

/** Is it still the building it was, as far as its look goes? */
const same = (a: Placed, b: Placed): boolean =>
  a.def === b.def && a.w === b.w && a.d === b.d && a.x === b.x && a.z === b.z && a.variant === b.variant;

/** Lots are at most four cells a side. */
const LOT_REACH = 4 * CELL + 2;

/** What a building looks like, and why others of its kind may not. */
interface Kept {
  at: Placed;
  look: number;
  seen: string;
  /** The character or showpiece it is, and from how far another of them would be one too many. */
  show: { id: string; sight: number } | null;
  /** What stood there when `settle` last looked, where that has changed since. */
  was?: Kept;
}

/**
 * Which of its type's looks each building wears, and how that look appears: its own variant, but
 *
 * - no two of one character, or of one showpiece, stand in sight of each other (src/data/showpieces.ts): the
 *   younger takes one of its type's everyday looks, or, where all its type can be is a show, another of them;
 * - and a building that would look like an older one it touches moves on to the next everyday look (no two
 *   alike side by side: the same type and size in the same look, or the same hand-made design painted and
 *   turned the same way on a lot of another depth).
 *
 * That makes a look a matter of which buildings stand where, and nothing else: everyone who sees a city sees
 * the same one, whether they watched it grow or came a moment ago. When buildings come, change or go, `settle`
 * says which others that changes. (Chosen before anything is drawn, so a city's page knows which models it
 * needs: `worn`.)
 */
export class Looks {
  private looks = new Map<number, Kept>();

  constructor(private world: ClientWorld) {}

  private near(at: Lot, reach: number): BuildingData[] {
    const box = { minX: at.x - reach, minZ: at.z - reach, maxX: at.x + reach, maxZ: at.z + reach };
    const out: BuildingData[] = [];
    for (const id of this.world.bldHash.query(box)) {
      const o = this.world.buildings.get(id);
      if (o) out.push(o);
    }
    return out;
  }

  /** Hangs on older buildings alone, so every city has one answer. */
  private get(b: BuildingData): Kept {
    const had = this.looks.get(b.id);
    if (had && same(had.at, b)) return had;
    const { looks, calm } = assets.zonedWheel(b.def, b.w, b.d);
    let look = b.variant % VARIANTS;
    if (looks[look]!.show) {
      const worn = new Set<string>();
      const reach = Math.max(
        ...looks.map(({ show, design }) => (show && design ? sightOf(show, design.h) : 0)),
      );
      for (const o of this.near(b, reach)) {
        const { show } = o.id < b.id ? this.get(o) : { show: null };
        if (show && apart(o, b) < show.sight) worn.add(show.id);
      }
      if (worn.has(looks[look]!.design!.id)) {
        const from = Math.floor(b.variant / VARIANTS) % calm;
        // The everyday looks first (which make no show, so the first will do), then the rest.
        const next = looks.map((_, k) => (k < calm ? (from + k) % calm : k));
        look = next.find((n) => !looks[n]!.show || !worn.has(looks[n]!.design!.id)) ?? from;
      }
    }
    // Side by side or back to back: their lots touch.
    const taken = new Set<string>();
    for (const o of this.near(b, LOT_REACH)) if (o.id < b.id && touching(b, o)) taken.add(this.get(o).seen);
    let seen = assets.zonedAppearance(b.def, b.w, b.d, look);
    for (let k = 1; k < VARIANTS && taken.has(seen); k++) {
      const next = (look + k) % calm;
      const s = assets.zonedAppearance(b.def, b.w, b.d, next);
      if (taken.has(s)) continue;
      look = next;
      seen = s;
    }
    const { id, def, x, z, w, d, variant } = b;
    const { show, design } = looks[look]!;
    const kept: Kept = {
      at: { id, def, x, z, w, d, variant },
      look,
      seen,
      show: show && design ? { id: design.id, sight: sightOf(show, design.h) } : null,
      was: had?.was ?? had,
    };
    this.looks.set(id, kept);
    return kept;
  }

  look(b: BuildingData): number {
    return this.get(b).look;
  }

  /** How a building appears (for telling alike neighbours): equal strings look the same. */
  appearance(b: BuildingData): string {
    return this.get(b).seen;
  }

  /** Some buildings came, changed or went: which others look different for it. */
  settle(ids: Iterable<number>): number[] {
    const these = new Set(ids);
    const again = new Set<number>();
    /** Those a building's look may matter to: younger ones that touch it, or that make a show in sight of it. */
    const tell = ({ at, show }: Kept) => {
      for (const o of this.near(at, Math.max(show?.sight ?? 0, LOT_REACH)))
        if (
          o.id > at.id &&
          this.looks.has(o.id) &&
          (touching(at, o) || (show && assets.zonedWheel(o.def, o.w, o.d).looks[o.variant % VARIANTS]!.show))
        )
          again.add(o.id);
    };
    for (const id of these) {
      const had = this.looks.get(id);
      const b = this.world.buildings.get(id);
      if (b && had && same(had.at, b) && !had.was) continue;
      if (b) again.add(id);
      else if (had) {
        this.looks.delete(id);
        tell(had.was ?? had);
      }
    }
    const changed: number[] = [];
    // Oldest first.
    while (again.size) {
      const id = Math.min(...again);
      again.delete(id);
      const b = this.world.buildings.get(id)!;
      const kept = this.looks.get(id);
      const had = kept?.was ?? kept;
      this.looks.delete(id);
      const now = this.get(b);
      if (had && same(had.at, b) && now.look === had.look && now.seen === had.seen) continue;
      if (!these.has(id)) changed.push(id);
      if (had) tell(had);
      tell(now);
    }
    return changed;
  }

  /** The models changed: every building chooses again. */
  clear(): void {
    this.looks.clear();
  }
}

/** In id order, so which of two alike neighbours moves on is the same every time. */
export const inOrder = (world: ClientWorld): BuildingData[] =>
  [...world.buildings.values()].sort((a, c) => a.id - c.id);

/** The nearest to the middle of the town first: that is what a city opens on (`client/townPose.ts`). */
function fromTheMiddle<T extends { x: number; z: number }>(all: readonly T[]): T[] {
  const middle = (of: number[]) => of.sort((a, b) => a - b)[of.length >> 1] ?? 0;
  const [x, z] = [middle(all.map((b) => b.x)), middle(all.map((b) => b.z))];
  const off = (b: T) => (b.x - x) ** 2 + (b.z - z) ** 2;
  return [...all].sort((a, b) => off(a) - off(b));
}

/** Every hand-made design a city wears, as `looks` has it: the middle of the town's first. */
export function worn(world: ClientWorld, looks: Looks): Set<BakedModel> {
  const out = new Set<BakedModel>();
  // (Looks are chosen in id order, whatever order they are asked for in here.)
  for (const b of inOrder(world)) if (b.state !== STATE_RUBBLE) looks.look(b);
  for (const b of fromTheMiddle([...world.buildings.values()])) {
    const m = b.state === STATE_RUBBLE ? null : assets.zonedDesign(b.def, b.w, b.d, looks.look(b));
    if (m) out.add(m);
  }
  for (const c of world.civics.values())
    for (const m of assets.civicDesigns(c.def, c.variant, c.modules ?? [])) out.add(m);
  return out;
}

/**
 * The designs a saved city is likely to wear, from its save alone: every building in its own look, before any
 * of them moves on from its neighbour's. A head start while the city is opened, never the last word.
 */
export function likelyWorn(state: unknown): Set<BakedModel> {
  const out = new Set<BakedModel>();
  // (A map in a save: { $m: [[id, thing], …] }, `src/sim/save.ts`. Anything else counts as nothing.)
  const list = (v: unknown): Record<string, unknown>[] => {
    const m = (v as { $m?: unknown } | undefined)?.$m;
    return Array.isArray(m)
      ? m.flatMap((e: unknown) =>
          Array.isArray(e) && e[1] && typeof e[1] === 'object' ? [e[1] as Record<string, unknown>] : [],
        )
      : [];
  };
  const s = (state ?? {}) as { buildings?: unknown; civics?: unknown };
  const placed = list(s.buildings).flatMap((b) =>
    typeof b.x === 'number' && typeof b.z === 'number'
      ? [b as Record<string, unknown> & { x: number; z: number }]
      : [],
  );
  for (const b of fromTheMiddle(placed)) {
    const { def, w, d, variant } = b as unknown as { def: string; w: number; d: number; variant: number };
    const m = typeof def === 'string' && variant >= 0 ? assets.zonedDesign(def, w, d, variant) : null;
    if (m) out.add(m);
  }
  for (const c of list(s.civics)) {
    const { def, variant, modules } = c as { def: string; variant: number; modules?: string[] };
    if (typeof def === 'string' && variant >= 0)
      for (const m of assets.civicDesigns(def, variant, Array.isArray(modules) ? modules : [])) out.add(m);
  }
  return out;
}
