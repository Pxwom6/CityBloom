/**
 * What this player does in a shared city, on show before the room has answered (net-smooth). Every command
 * goes to the room, which orders it for all the games alike, and comes back a moment later: on a good line a
 * tenth of a second, on a phone out of doors half a second or more. Meanwhile the page's own picture of the
 * city has it already: the building stands, the zone is painted, the bulldozed house is gone, the road lies
 * there and the money has left the purse.
 *
 * That is the quick sketch of it, made here at the press. The worker works the same out in full (`foresee.ts`:
 * junctions, felled trees, whatever else a command touches) and sends it in its next frame, whose `ahead` says
 * whose work is in it: the sketch gives way to that.
 *
 * Only the picture: the sim knows nothing of it. This page's sim is asked first (a preview, as the tools ask
 * all the time) and only what it would take is shown; once the room's answer is in, the picture is the city's
 * own again, whether it took it or not.
 */
import { CIVIC } from '../data/civic';
import type { RoadTypeId } from '../data/roads';
import { ZONE_LETTERS, ZONE_NONE } from '../data/zones';
import type { Command, CommandResult } from '../sim/commands';
import type { Vec2 } from '../sim/geom';
import type { BlockData, BuildingData, CivicData, FrameDiff } from '../sim/protocol';
import { keyBlock, keyIdx } from '../sim/world/network';
import { STAND_IN, type ClientWorld } from './world';

export interface RoadPiece {
  a: Vec2;
  c: Vec2;
  b: Vec2;
}

/** Where roads on their way are drawn (`render/aheadRoads.ts`). */
export interface AheadRoads {
  show(key: number, pieces: RoadPiece[], type: RoadTypeId): void;
  drop(key: number): void;
}

/** The sound each makes, heard at once. */
export type AheadSound = 'build' | 'place' | 'bulldoze';

interface Entry {
  cost: number;
  /** The room has it and this sim has done it: the next frame brings the real thing. */
  done: boolean;
  /** Take the picture back (`took`: the city has the real thing by now). */
  end(took: boolean): void;
  /** The city's own news came meanwhile: put this on top of it again. */
  over?(diff: FrameDiff): void;
}

const NOTHING = { removed: [], upserts: [] };

export class Ahead {
  private entries = new Map<number, Entry>();
  /** What the city's own frames show of it by now, and what that costs. */
  private inFrame = new Set<number>();
  private frameCost = 0;
  /** What was in each cell the zoning on show was painted over (block, cell, zone), a stroke each, in their order. */
  private strokes: Map<number, Map<number, number>>[] = [];
  private nextId = STAND_IN;

  constructor(
    private readonly world: ClientWorld,
    private readonly roads: AheadRoads,
  ) {}

  /** Is it something the page can show by itself? */
  static can(cmd: Command): boolean {
    return ['buildRoad', 'placeBuilding', 'bulldoze', 'zone'].includes(cmd.type);
  }

  /** Money for what is on its way, already off the treasury on show. */
  get spent(): number {
    let sum = this.frameCost;
    for (const e of this.entries.values()) sum += e.cost;
    return sum;
  }

  /** Is this command's work on show? */
  shows(key: number): boolean {
    return this.entries.has(key) || this.inFrame.has(key);
  }

  get size(): number {
    return this.entries.size + this.inFrame.size;
  }

  /** Show what `cmd` does, if the sim's preview of it (`r`) would take it; the sound it makes. */
  show(key: number, cmd: Command, r: CommandResult): AheadSound | null {
    if (!r.ok || this.inFrame.has(key)) return null;
    const cost = Math.max(0, r.cost);
    const add = (e: Omit<Entry, 'cost' | 'done'>) => void this.entries.set(key, { ...e, cost, done: false });
    switch (cmd.type) {
      case 'buildRoad': {
        const pieces = (r.info?.pieces as RoadPiece[] | undefined) ?? piecesOf(cmd.points);
        this.roads.show(key, pieces, cmd.road);
        add({ end: () => this.roads.drop(key) });
        return 'build';
      }
      case 'placeBuilding': {
        const def = CIVIC.get(cmd.def);
        if (!def) return null;
        const id = this.nextId++;
        const c: CivicData = {
          id,
          def: cmd.def,
          x: cmd.x,
          z: cmd.z,
          // (Not the ground at its middle: under a pier that is the bed of the river.)
          y: (r.info?.y as number | undefined) ?? this.world.heightAt(cmd.x, cmd.z),
          angle: cmd.angle,
          side: cmd.side,
          access: true,
          fill: 0,
          out: 0,
          variant: 0,
          damage: 0,
          flooded: false,
          modules: [],
          ...(def.project ? { stage: 0 } : {}),
          ...(cmd.look ? { look: cmd.look } : {}),
        };
        this.apply({ civics: { upserts: [c], removed: [] } });
        add({ end: () => this.apply({ civics: { upserts: [], removed: [id] } }) });
        return 'place';
      }
      case 'bulldoze':
        return this.clear(cmd.target, add);
      case 'zone': {
        this.paint(cmd, add);
        return null;
      }
      default:
        return null;
    }
  }

  /** The room's answer is in. What it took stays until the city's next frame brings it. */
  answer(key: number, ok: boolean): void {
    const e = this.entries.get(key);
    if (!e) return;
    if (ok) e.done = true;
    else {
      this.entries.delete(key);
      e.end(false);
    }
  }

  /** The city's news has just been taken in, with what of this player's is in it already. */
  frame(diff: FrameDiff): void {
    this.inFrame = new Set(diff.ahead?.seen.map(([key]) => key));
    this.frameCost = diff.ahead?.cost ?? 0;
    for (const key of this.inFrame) {
      const e = this.entries.get(key);
      if (e) e.done = true;
    }
    for (const [key, e] of [...this.entries]) {
      if (e.done) {
        this.entries.delete(key);
        e.end(true);
      } else e.over?.(diff);
    }
  }

  private clear(
    target: Extract<Command, { type: 'bulldoze' }>['target'],
    add: (e: Omit<Entry, 'cost' | 'done'>) => void,
  ): AheadSound | null {
    const { kind } = target;
    if (kind !== 'building' && kind !== 'civic') return null;
    const id = target.id;
    const buildings = kind === 'building';
    let was: BuildingData | CivicData | undefined = buildings
      ? this.world.buildings.get(id)
      : this.world.civics.get(id);
    if (!was) return null;
    const put = (b: BuildingData | CivicData) =>
      this.apply(
        buildings
          ? { buildings: { upserts: [b as BuildingData], removed: [] } }
          : { civics: { upserts: [b as CivicData], removed: [] } },
      );
    const take = () =>
      this.apply(
        buildings
          ? { buildings: { upserts: [], removed: [id] } }
          : { civics: { upserts: [], removed: [id] } },
      );
    take();
    add({
      end: (took) => {
        if (!took && was) put(was);
      },
      over: (diff) => {
        const d = (buildings ? diff.buildings : diff.civics) ?? NOTHING;
        // Gone by itself, or by a mate's hand: there is nothing to put back.
        if (d.removed.includes(id)) was = undefined;
        const now = (d.upserts as { id: number }[]).find((b) => b.id === id);
        if (!now) return;
        was = now as BuildingData | CivicData;
        take();
      },
    });
    return 'bulldoze';
  }

  private paint(
    cmd: Extract<Command, { type: 'zone' }>,
    add: (e: Omit<Entry, 'cost' | 'done'>) => void,
  ): void {
    const { net, netState } = this.world;
    const code = cmd.zone === 'none' ? ZONE_NONE : ZONE_LETTERS[cmd.zone];
    const cells = new Map<number, Map<number, number>>();
    const note = (block: number, i: number, was: number) => {
      let m = cells.get(block);
      if (!m) cells.set(block, (m = new Map()));
      m.set(i, was);
    };
    const free = (b: BlockData | undefined, i: number): b is BlockData =>
      !!b && !!b.valid[i] && !b.bld[i] && b.zone[i] !== code;
    if (cmd.area.kind === 'brush') {
      for (const key of net.cellsNearPath(cmd.area.points, cmd.area.radius)) {
        const [id, i] = [keyBlock(key), keyIdx(key)];
        const b = netState.blocks.get(id);
        if (free(b, i)) note(id, i, b.zone[i]!);
      }
    } else {
      const seg = netState.segments.get(cmd.area.id);
      for (const id of [seg?.left, seg?.right]) {
        const b = id ? netState.blocks.get(id) : undefined;
        for (let i = 0; b && i < b.zone.length; i++) if (free(b, i)) note(b.id, i, b.zone[i]!);
      }
    }
    if (!cells.size) return;
    const set = (value: (i: number, was: number, now: number) => number, only?: Set<number>) => {
      const blocks: BlockData[] = [];
      for (const [id, m] of cells) {
        const b = netState.blocks.get(id);
        if (!b || (only && !only.has(id))) continue;
        const zone = b.zone.slice();
        let changed = false;
        for (const [i, was] of m) {
          const to = value(i, was, zone[i]!);
          if (to === zone[i]) continue;
          zone[i] = to as (typeof zone)[number];
          changed = true;
        }
        if (changed) blocks.push({ ...b, zone });
      }
      if (blocks.length)
        this.apply({
          net: { nodes: [], segments: [], blocks, removedNodes: [], removedSegments: [], removedBlocks: [] },
        });
    };
    set(() => code);
    this.strokes.push(cells);
    add({
      end: (took) => {
        const at = this.strokes.indexOf(cells);
        const later = this.strokes.slice(at + 1);
        this.strokes.splice(at, 1);
        if (took) return;
        // Painted over by another stroke since: that one stays on show, and is over what was here before this one.
        for (const [id, m] of cells)
          for (const [i, was] of m) {
            const next = later.find((c) => c.get(id)?.has(i));
            if (!next) continue;
            next.get(id)!.set(i, was);
            m.delete(i);
          }
        set((_i, was, now) => (now === code ? was : now));
      },
      over: (diff) => {
        const fresh = new Set<number>();
        for (const b of diff.net?.blocks ?? []) {
          const m = cells.get(b.id);
          if (!m) continue;
          fresh.add(b.id);
          for (const i of [...m.keys()]) {
            if (!b.valid[i] || b.bld[i]) m.delete(i);
            else m.set(i, b.zone[i]!);
          }
        }
        if (fresh.size) set(() => code, fresh);
      },
    });
  }

  private apply(part: Partial<FrameDiff>): void {
    const { stats } = this.world;
    this.world.applyFrame({ tick: stats.tick, stats, ...part });
  }
}

/** A road's points as pieces, when the preview brought none. */
export function piecesOf(points: Vec2[]): RoadPiece[] {
  if (points.length === 2) {
    const [a, b] = points as [Vec2, Vec2];
    return [{ a, c: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, b }];
  }
  const out: RoadPiece[] = [];
  for (let i = 0; i + 2 < points.length; i += 2)
    out.push({ a: points[i]!, c: points[i + 1]!, b: points[i + 2]! });
  return out;
}
