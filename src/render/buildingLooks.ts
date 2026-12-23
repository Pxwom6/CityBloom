import type { ClientWorld } from '../client/world';
import { CELL } from '../data/zones';
import type { BakedModel } from '../models/baked';
import type { BuildingData } from '../sim/protocol';
import { assets, VARIANTS } from './assets/registry';

/** `BuildingData.state`: a burned-out lot, which has no model of its own. */
export const STATE_RUBBLE = 3;

/** Do two buildings' lots touch (side by side or back to back; generously, a lot's length apart)? */
export function touching(a: BuildingData, b: BuildingData): boolean {
  return Math.hypot(a.x - b.x, a.z - b.z) <= Math.max(a.w, a.d, b.w, b.d) * CELL + 1.5;
}

/**
 * Which of its type's looks each building wears: its own variant, moved on where a neighbour already looks
 * like that (no two alike side by side), and how that look appears. Chosen before anything is drawn, so a
 * city's page knows which models it needs (`worn`), and kept by the building renderer from then on.
 */
export class Looks {
  private looks = new Map<number, { look: number; key: string; seen: string }>();

  constructor(private world: ClientWorld) {}

  /**
   * The look a building wears: its variant, unless a neighbour already looks like that (the same
   * type and size in that look, or the same hand-made design painted and turned the same way on
   * a lot of another depth).
   */
  look(b: BuildingData): number {
    const key = `${b.def}|${b.w}x${b.d}`;
    const had = this.looks.get(b.id);
    if (had && had.key === key) return had.look;
    const taken = new Set<string>();
    // Lots are at most four cells a side.
    const reach = 4 * CELL + 2;
    const near = this.world.bldHash.query({
      minX: b.x - reach,
      minZ: b.z - reach,
      maxX: b.x + reach,
      maxZ: b.z + reach,
    });
    for (const id of near) {
      if (id === b.id) continue;
      const o = this.world.buildings.get(id);
      const l = this.looks.get(id);
      if (!o || !l) continue;
      // Side by side or back to back: their lots touch.
      if (touching(b, o)) taken.add(l.seen);
    }
    let look = b.variant % VARIANTS;
    let seen = assets.zonedAppearance(b.def, b.w, b.d, look);
    for (let k = 1; k < VARIANTS && taken.has(seen); k++) {
      const next = (b.variant + k) % VARIANTS;
      const s = assets.zonedAppearance(b.def, b.w, b.d, next);
      if (taken.has(s)) continue;
      look = next;
      seen = s;
    }
    this.looks.set(b.id, { look, key, seen });
    return look;
  }

  /** How a building appears (for telling alike neighbours): equal strings look the same. */
  appearance(b: BuildingData): string {
    const look = this.look(b);
    return this.looks.get(b.id)?.seen ?? assets.zonedAppearance(b.def, b.w, b.d, look);
  }

  forget(id: number): void {
    this.looks.delete(id);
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
