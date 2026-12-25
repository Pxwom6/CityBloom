import { Color } from 'three';
import { ZONED_DEFS, type ZonedDef } from '../../data/buildings';
import { CIVIC, type CivicDef } from '../../data/civic';
import { CELL, ZONE_C, ZONE_I, ZONE_R } from '../../data/zones';
import type { DressId } from '../../data/dress';
import type { PaintId } from '../../data/paints';
import { ModelBuilder, type ModelData } from './builder';
import { PALETTES, buildZonedModel } from './models';
import { buildAnnexModel, buildCivicModel, buildRubbleModel } from './civicModels';
import { siteWorks } from './projectModels';
import {
  appearance,
  buildHandModel,
  clearPlace,
  copiesOn,
  handmade,
  HandLook,
  nearestClear,
  standing,
  useOf,
  VARIANTS,
  type Inset,
  type Stands,
  type Wheel,
} from './handmade';
import { DRESSING } from '../dress';
import type { BakedModel } from '../../models/baked';
import { REPAINTED } from '../../models/spec';

export { VARIANTS };

/** The chance a hand-made building's window is lit at night, as the generator's. */
// The chance a window is lit at night, by zone: offices and shops fewer than half (walk-through
// after M28: at three in four, glass towers whose windows run a floor wide glowed as cream slabs).
const LIT = { [ZONE_R]: 0.58, [ZONE_C]: 0.45, [ZONE_I]: 0.5 } as Record<number, number>;
const CIVIC_LIT = 0.6;
/** A civic building's signs and awnings say what it is: they keep their colours. */
const CIVIC_KEEPS = ['sign', 'awning'] as const;

/** The lot surface under a zoned building: what shows where a hand-made model leaves a yard. */
function lotSurface(def: ZonedDef): Color {
  if (def.zone === ZONE_R)
    return def.density === 0
      ? def.wealth === 2
        ? PALETTES.grassRich
        : PALETTES.grass
      : def.wealth >= 1
        ? PALETTES.grassRich
        : PALETTES.pave;
  if (def.zone === ZONE_I) return def.wealth === 2 ? PALETTES.grassRich : PALETTES.concrete;
  return PALETTES.pave;
}

/** A model drawn without a design that wasn't made yet, and now is: it is built again. */
const stale = (m: ModelData | undefined): boolean => !!m?.waiting?.every((d) => handmade.here(d));

/**
 * A lot or site whose building isn't made yet (a kit building the page has only just asked for): its ground, as
 * tall as what will stand there, for the moment it takes.
 */
function bareLot(model: BakedModel, o: Parameters<typeof buildHandModel>[1]): ModelData {
  const m = buildHandModel(model, o);
  m.height = model.h;
  m.waiting = [model];
  return m;
}

/**
 * Asset registry: every building model comes through here, keyed by archetype, lot size and
 * variant. A hand-made model (assets/models, converted at build time, phase 3) stands in wherever
 * one fits the lot; everything else is generated.
 */
type DressPart = NonNullable<typeof DRESSING.here>;
/** A zoned building's look and the set it is dressed up with. */
export type DressedLook = [def: string, w: number, d: number, variant: number, set: DressId];
/** The looks whose close-up dressing is kept: more than the blocks near a camera hold. */
const DRESSED_KEPT = 200;

export class AssetRegistry {
  private cache = new Map<string, ModelData>();
  private overrides = new Map<string, () => ModelData>();
  /** Each zoned look in every paint it is worn in: they differ in their colours alone. */
  private twins = new Map<string, Map<string, HandLook>>();
  /**
   * What the looks are dressed up with, by look and set: close up, the ones asked for last (most of a city is never
   * seen from near by), and what stands for each from afar.
   */
  private dressed = new Map<string, ModelData>();
  private dressedAfar = new Map<string, Float32Array>();
  private handVersion = handmade.version;

  key(def: string, w: number, d: number, variant: number): string {
    return `${def}|${w}x${d}|${variant % VARIANTS}`;
  }

  /** Register a replacement model source for an archetype (all sizes and variants). */
  override(def: string, make: () => ModelData): void {
    this.overrides.set(def, make);
    for (const k of [...this.cache.keys()])
      if (k.startsWith(`${def}|`) || k.startsWith(`civic:${def}|`)) this.cache.delete(k);
  }

  /** Models built before the hand-made ones arrived (or changed) are stale. */
  private fresh(): void {
    if (this.handVersion === handmade.version) return;
    this.handVersion = handmade.version;
    this.cache.clear();
    this.twins.clear();
    this.dressed.clear();
    this.dressedAfar.clear();
  }

  /**
   * A zoned building's model, in the paint of the city or district it stands in (`src/render/paints.ts`) or, with
   * none, as built. (The generator's stand-ins, seen only if the models can't be had, take no paint.)
   */
  zoned(def: string, w: number, d: number, variant: number, paint: PaintId | null = null): ModelData {
    this.fresh();
    const own = this.key(def, w, d, variant);
    const k = paint ? `${own}|${paint}` : own;
    let m = this.cache.get(k);
    if (!m || stale(m)) {
      const o = this.overrides.get(def);
      const zd = ZONED_DEFS.get(def)!;
      const look = variant % VARIANTS;
      const hand = this.zonedDesign(def, w, d, look);
      m = o
        ? o()
        : hand
          ? (handmade.here(hand) ? buildHandModel : bareLot)(hand, {
              ...handLook(def, w, d, look),
              lit: LIT[zd.zone] ?? 0.6,
              base: lotSurface(zd),
              yard: zd.zone === ZONE_R ? 'R' : zd.zone === ZONE_C ? 'C' : 'I',
              paint,
            })
          : buildZonedModel(zd, w, d, look);
      this.cache.set(k, m);
      if (m instanceof HandLook) {
        let all = this.twins.get(own);
        if (!all) this.twins.set(own, (all = new Map()));
        m.twins = all;
        all.set(paint ?? '', m);
      }
    }
    return m;
  }

  /** What a look is dressed up with as `make` makes it, out of `kept` if it is there; null: nothing, or not yet. */
  private hang<T>(
    kept: Map<string, T>,
    [def, w, d, variant, set]: DressedLook,
    make: (part: DressPart, ...of: Parameters<DressPart['dressing']>) => T,
  ): T | null {
    this.fresh();
    const look = variant % VARIANTS;
    const hand = this.zonedDesign(def, w, d, look);
    const made = DRESSING.here;
    if (!made || !hand || hand.waiting) return null;
    const k = `${this.key(def, w, d, look)}|${set}`;
    let m = kept.get(k);
    if (m === undefined) {
      const o = handLook(def, w, d, look);
      m = make(made, hand, copiesOn(hand, o), useOf(def), set, o.rank);
    } else kept.delete(k);
    // (The one asked for last goes last, so the first is the one to let go.)
    kept.set(k, m);
    return m;
  }

  /**
   * What a zoned building of this look is dressed up with (`src/render/dress`), whatever paint it wears: a model to
   * be drawn with its own close up, or null for one the generator made, or that isn't here yet.
   */
  dress(...of: DressedLook): ModelData | null {
    const m = this.hang(this.dressed, of, (part, ...a) => part.dressing(...a));
    if (this.dressed.size > DRESSED_KEPT) this.dressed.delete(this.dressed.keys().next().value!);
    return m;
  }
  /** … and what stands for it from further off. */
  dressAfar(...of: DressedLook): Float32Array | null {
    return this.hang(this.dressedAfar, of, (part, ...a) => part.fromAfar(...a));
  }

  /** Let go of the sets nothing is dressed in any more. */
  keepDresses(worn: ReadonlySet<DressId>): void {
    for (const kept of [this.dressed, this.dressedAfar])
      for (const k of kept.keys()) if (!worn.has(k.slice(k.lastIndexOf('|') + 1) as DressId)) kept.delete(k);
  }

  /** Let go of the looks in paints nothing wears any more (null: as built). */
  keepPaints(worn: ReadonlySet<PaintId | null>): void {
    for (const [own, all] of this.twins)
      for (const paint of [...all.keys()]) {
        if (worn.has((paint || null) as PaintId | null)) continue;
        all.delete(paint);
        this.cache.delete(paint ? `${own}|${paint}` : own);
      }
  }

  /** The hand-made design a zoned building of this look wears, or null for a generated one. */
  zonedDesign(def: string, w: number, d: number, variant: number): BakedModel | null {
    return this.overrides.has(def) ? null : handmade.zoned(def, w * CELL, d * CELL, variant % VARIANTS);
  }

  /** Which design a zoned building of this look wears and how its copies stand; null for a generated one. */
  zonedStood(def: string, w: number, d: number, variant: number) {
    const look = variant % VARIANTS;
    const hand = this.zonedDesign(def, w, d, look);
    if (!hand) return null;
    const at = copiesOn(hand, handLook(def, w, d, look));
    return { design: hand.id, deep: hand.d, at };
  }

  /** The same of a civic building, which has one. */
  civicStood(def: string, variant: number) {
    const [hand] = this.civicDesigns(def, variant);
    const site = CIVIC.get(def);
    if (!hand || !site) return null;
    const at = copiesOn(hand, { W: site.w, D: site.d, seed: variant % 4, mirror: false });
    return { design: hand.id, deep: hand.d, at };
  }

  /** The looks a zoned type has on a lot of this size (`HandmadeModels.wheel`). */
  zonedWheel(def: string, w: number, d: number): Wheel {
    return handmade.wheel(def, w * CELL, d * CELL);
  }

  /** The hand-made designs a civic building wears: its own and its add-ons'. */
  civicDesigns(def: string, variant: number, modules: readonly string[] = []): BakedModel[] {
    const own = this.overrides.has(def) ? null : handmade.civic(def, variant % 4);
    // (A generated building's add-ons are generated too.)
    if (!own) return [];
    return [own, ...modules.flatMap((id, k) => handmade.annex(id, (variant % 4) + k) ?? [])];
  }

  /**
   * How a zoned building of this look appears, as a string, without building it: equal strings
   * look the same. A hand-made design's copies, paint and mirroring (the same on a deeper lot); a
   * generated look is its own.
   */
  zonedAppearance(def: string, w: number, d: number, variant: number, paint: PaintId | null = null): string {
    const look = variant % VARIANTS;
    const hand = this.zonedDesign(def, w, d, look);
    if (hand) return appearance(hand, { ...handLook(def, w, d, look), paint });
    return `${this.key(def, w, d, variant)}`;
  }

  /** How each copy of the design a zoned building wears stands there: its colours (a paint's too), and mirrored or not. */
  zonedStanding(def: string, w: number, d: number, variant: number, paint: PaintId | null): Stands[] {
    const look = variant % VARIANTS;
    const hand = this.zonedDesign(def, w, d, look);
    return hand ? standing(hand, { ...handLook(def, w, d, look), paint }) : [];
  }

  /** The same for a civic building's own design. */
  civicStanding(def: string, variant: number): Stands[] {
    const hand = handmade.civic(def, variant % 4);
    const d = CIVIC.get(def)!;
    return hand ? standing(hand, { W: d.w, D: d.d, seed: variant % 4, mirror: false, own: CIVIC_KEEPS }) : [];
  }

  /**
   * A civic building's model: `modules` are its add-ons (each an annex in a back corner), `fill`
   * how full a landfill is, `stage` the stage a big project is at while it's built.
   */
  civic(def: string, variant: number, fill = 0, modules: readonly string[] = [], stage?: number): ModelData {
    this.fresh();
    const q = Math.round(fill * 4);
    const k = `civic:${def}|${variant % 4}|${q}|${modules.join('+')}|${stage ?? '-'}`;
    let m = this.cache.get(k);
    if (!m || stale(m)) {
      const o = this.overrides.get(def);
      m = o ? o() : civicModel(CIVIC.get(def)!, variant % 4, q / 4, modules, stage);
      this.cache.set(k, m);
    }
    return m;
  }

  /**
   * A civic building wearing a player's own model (M46): the model on the building's site through the
   * hand-made path (the lot base, lights and levels of detail are the game's), every colour its own.
   */
  civicLook(def: string, variant: number, hash: string, model: BakedModel): ModelData {
    this.fresh();
    const k = `look:${def}|${variant % 4}|${hash}`;
    let m = this.cache.get(k);
    if (!m) {
      const d = CIVIC.get(def)!;
      m = buildHandModel(model, {
        W: d.w,
        D: d.d,
        seed: variant,
        lit: CIVIC_LIT,
        mirror: false,
        base: PALETTES.pave,
        own: REPAINTED,
      });
      this.cache.set(k, m);
    }
    return m;
  }

  /** Burned-out lot: a pile of charred debris. */
  rubble(w: number, d: number, variant: number): ModelData {
    const k = `rubble|${w}x${d}|${variant % 4}`;
    let m = this.cache.get(k);
    if (!m) {
      m = buildRubbleModel(w, d, variant % 4);
      this.cache.set(k, m);
    }
    return m;
  }

  get size(): number {
    return this.cache.size;
  }
}

/** What makes a hand-made zoned look itself: its lot, its seed and rank, and mirroring allowed. */
function handLook(def: string, w: number, d: number, look: number) {
  return {
    W: w * CELL,
    D: d * CELL,
    seed: look,
    rank: handmade.rank(def, w * CELL, d * CELL, look),
    mirror: true,
  };
}

/** Where add-on annex `k` stands on a W×D site (a back corner), and how much of its 9×8 m it gets. */
export function annexPlace(W: number, D: number, k: number): { x: number; z: number; scale: number } {
  const w = Math.min(9, W / 3);
  const d = Math.min(8, D / 3);
  const step = (w + 0.6) * Math.floor(k / 2);
  const x0 = k % 2 === 0 ? W / 2 - 1 - w - step : -W / 2 + 1 + step;
  return { x: x0 + w / 2, z: D / 2 - 1 - d / 2, scale: Math.min(w / 9, d / 8) };
}

function civicModel(
  def: CivicDef,
  variant: number,
  fill: number,
  modules: readonly string[],
  stage: number | undefined,
): ModelData {
  const hand = handmade.civic(def.id, variant);
  // A generated building keeps its generated annexes, in the corners it leaves free.
  if (!hand) return buildCivicModel(def, variant, fill, modules.length, stage);
  const W = def.w;
  const D = def.d;
  const o = {
    W,
    D,
    seed: variant,
    lit: CIVIC_LIT,
    mirror: false,
    base: PALETTES.pave,
    fill: def.garbage?.storage ? fill : undefined,
    own: CIVIC_KEEPS,
  };
  if (!handmade.here(hand)) return bareLot(hand, o);
  const insets: Inset[] = [];
  const extra: ModelData[] = [];
  /** Add-ons that aren't made yet: built on a moment later. */
  const waiting: BakedModel[] = [];
  const taken: { x: number; z: number; w: number; d: number }[] = [];
  modules.forEach((id, k) => {
    const annex = handmade.annex(id, variant + k);
    if (annex && !handmade.here(annex)) return void waiting.push(annex);
    // The clear spot nearest its back corner, just clear of the ground it is set on.
    const corner = annexPlace(W, D, k);
    const p = clearPlace(hand, corner, taken);
    if (!annex) {
      // No model for this add-on: the generator's wing, moved to the same clear spot.
      taken.push({ x: p.x, z: p.z, w: 9 * p.scale, d: 8 * p.scale });
      const gen = annexPlace(W, D, k % 2);
      extra.push(moveModel(buildAnnexModel(W, D, k), gen, p));
      return;
    }
    taken.push({ x: p.x, z: p.z, w: annex.w * p.scale, d: annex.d * p.scale });
    insets.push({
      model: annex,
      x: p.x,
      z: p.z,
      y: 0.03,
      scale: p.scale,
      seed: variant * 31 + k,
      turn: p.turn,
    });
  });
  const drawn = (m: ModelData): ModelData => {
    if (waiting.length) m.waiting = waiting;
    return m;
  };
  if (stage === undefined || !def.project) return drawn(buildHandModel(hand, o, insets, extra));
  // A big project being built: the finished model raised stage by stage, inside the generator's
  // hoarding and under its cranes.
  const n = def.project.stages.length;
  const reveal = (stage + 0.3) / n;
  const works = new ModelBuilder();
  siteWorks(works, W, D, stage, hand.h * reveal, (x, z, w, d) => nearestClear(hand, x, z, w, d));
  extra.push(works.build());
  return drawn(buildHandModel(hand, { ...o, reveal, bare: stage < n - 1 }, insets, extra));
}

/**
 * A generated piece moved from where it was drawn (`from`, at its scale) to another spot, scaled
 * and perhaps turned half round (an annex's clear spot on a hand-made site).
 */
function moveModel(
  m: ModelData,
  from: { x: number; z: number; scale: number },
  to: { x: number; z: number; scale: number; turn?: boolean },
): ModelData {
  const r = to.scale / from.scale;
  const t = to.turn ? -1 : 1;
  const pos = new Float32Array(m.pos.length);
  const nrm = new Float32Array(m.nrm.length);
  for (let i = 0; i < m.pos.length; i += 3) {
    pos[i] = to.x + (m.pos[i]! - from.x) * r * t;
    pos[i + 1] = m.pos[i + 1]! * r;
    pos[i + 2] = to.z + (m.pos[i + 2]! - from.z) * r * t;
    nrm[i] = m.nrm[i]! * t;
    nrm[i + 1] = m.nrm[i + 1]!;
    nrm[i + 2] = m.nrm[i + 2]! * t;
  }
  return {
    ...m,
    pos,
    nrm,
    height: m.height * r,
    // Its distant versions moved the same way (M28).
    far: m.far ? moveModel(m.far, from, to) : undefined,
    sky: m.sky ? moveModel(m.sky, from, to) : undefined,
  };
}

export const assets = new AssetRegistry();
