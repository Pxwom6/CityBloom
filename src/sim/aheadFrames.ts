/**
 * Frames of a shared city with what this player has just done already in them (net-smooth, part two). The worker
 * knows which commands the room has yet to answer (`add`, `done`) and lays what they come to (`foresee.ts`)
 * over every frame it sends the page. The page draws what it is sent, as ever: a road with its junctions, the
 * trees gone from under it, an undone street.
 *
 * What is laid over is kept by its ids, so the next frame puts the city's own back wherever the two differ:
 * when the room's word has come and the real thing is in the same frame, or when it said no. The sim is only
 * read here.
 *
 * On a machine that is late (`relay/late.ts`) the others' work is on its way for seconds, too: it is shown as
 * well, as much of it as there is time for (`theirs`).
 */
import { canForesee, speaksOfAhead } from './ahead';
import type { Command, CommandResult } from './commands';
import { foresee, meet, previewAfter, type Foreseen, type Part, type Waiting } from './foresee';
import type { BlockData, FrameDiff, NetDiff, TransitData } from './protocol';
import { blockData, type Sim } from './sim';
import { beachView } from './systems/waterLeisure';

const KINDS = ['nodes', 'segments', 'blocks', 'buildings', 'civics'] as const;
type Kind = (typeof KINDS)[number];

/** More than this many at once isn't a player's doing: the first of them are shown. */
const MOST = 24;
/** What may be spent on the others' (ms each time it is worked out), and how many are shown whatever it takes. */
const SPARE_MS = 40;
const LEAST = 3;

/** The same to look at? (Flat things of numbers and words, or arrays of them.) */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (ArrayBuffer.isView(a) || Array.isArray(a)) {
    const [x, y] = [a as unknown as ArrayLike<unknown>, b as unknown as ArrayLike<unknown>];
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i++) if (!same(x[i], y[i])) return false;
    return true;
  }
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  for (const k of keys) if (!same(x[k], y[k])) return false;
  return true;
}

export class AheadFrames {
  private waiting: Waiting[] = [];
  /** What the room has ordered and this city hasn't come to, in order: anybody's. */
  private ordered: Waiting[] = [];
  /** What one command takes to work out here (ms). */
  private each = 0;
  /** What is laid over the city now, and over the page's picture since the last frame. */
  private on: Foreseen | null = null;
  private shown: Part | null = null;
  private stale = false;
  private by = 0;

  constructor(
    private readonly onError: (err: unknown) => void = () => {},
    private readonly now: () => number = () => 0,
  ) {}

  /** A command sent to the room: from the next frame on it is on show. */
  add(ref: number, cmd: Command, by: number): void {
    this.by = by;
    if (this.waiting.some((w) => w.ref === ref)) return;
    this.waiting.push({ ref, cmd });
    this.stale = true;
  }

  /** The city has it, or the room said no: from the next frame on the city's own stands there. */
  done(ref: number): void {
    const i = this.waiting.findIndex((w) => w.ref === ref);
    if (i < 0) return;
    this.waiting.splice(i, 1);
    this.stale = true;
  }

  /**
   * What the room has ordered that this machine, being late, hasn't come to: from the next frame on the first
   * of it is on show. (A mate's undo waits for the city: their steps aren't kept here.) Empty: it isn't late.
   */
  theirs(list: readonly { seq: number; by: number; ref?: number; cmd: Command }[], me: number): void {
    if (!list.length && !this.ordered.length) return;
    this.by = me;
    const room = Math.max(LEAST, Math.min(MOST, Math.floor(SPARE_MS / this.each)));
    const next: Waiting[] = [];
    for (const { seq, by, ref, cmd } of list) {
      if (next.length >= room) break;
      const mine = by === me && ref !== undefined;
      if (!canForesee(cmd) || speaksOfAhead(cmd)) continue;
      if (!mine && (cmd.type === 'undo' || cmd.type === 'redo')) continue;
      next.push(mine ? { ref, cmd } : { ref: -1 - seq, cmd, by });
    }
    if (next.length === this.ordered.length && next.every((w, i) => w.ref === this.ordered[i]!.ref)) return;
    this.ordered = next;
    this.stale = true;
  }

  /** All that is on its way, in the order it will come to pass. */
  private all(): Waiting[] {
    if (!this.ordered.length) return this.waiting.slice(0, MOST);
    const has = new Set(this.ordered.map((w) => w.ref));
    return [...this.ordered, ...this.waiting.filter((w) => !has.has(w.ref))].slice(0, MOST);
  }

  /** A fresh copy of the city, or no room any more: nobody will say of any of them. */
  drop(): void {
    this.waiting = this.ordered = [];
    this.stale = true;
  }

  /** Another city on the page: nothing of the last one is on show. */
  reset(): void {
    this.waiting = this.ordered = [];
    this.on = this.shown = null;
    this.stale = false;
  }

  get size(): number {
    return this.waiting.length + this.ordered.length;
  }

  /** What the city says of a command, with those waiting done first where they are in its way. */
  preview(city: Sim, cmd: Command, by: number): CommandResult {
    const seen = new Set(this.on?.seen.map(([ref]) => ref));
    const before = this.all().filter((w) => seen.has(w.ref));
    if (before.length && meet(city, before, cmd))
      try {
        return previewAfter(city, before, cmd, by);
      } catch (err) {
        this.onError(err);
      }
    return city.preview(cmd, by);
  }

  /** The city's next frame, with what is on its way laid over it. */
  lay(city: Sim, diff: FrameDiff): FrameDiff {
    if (!this.size && !this.shown) return diff;
    if (this.stale || (this.on && this.touches(diff, this.on))) {
      this.on = null;
      const all = this.all();
      const t0 = this.now();
      try {
        this.on = foresee(city, all, this.by, diff.stats);
        if (all.length) this.each = this.each * 0.5 + ((this.now() - t0) / all.length) * 0.5;
      } catch (err) {
        this.onError(err);
      }
      this.stale = false;
    }
    const [now, was] = [this.on?.part ?? null, this.shown];
    this.shown = now;
    const out: FrameDiff = { ...diff };
    if (now || was) {
      this.things(city, diff, out, now, was);
      this.ground(city, diff, out, now, was);
      this.rest(city, diff, out, now, was);
    }
    if (this.on) {
      const { seen, cost, undo } = this.on;
      out.ahead = { seen: seen.filter(([ref]) => ref >= 0), cost };
      out.stats = { ...diff.stats, undoAvailable: undo !== null, undoLabel: undo };
    }
    return out;
  }

  /** Has the city changed where the piece was taken from? */
  private touches(diff: FrameDiff, on: Foreseen): boolean {
    const n = diff.net;
    if (diff.terrain || n?.segments.length || n?.removedSegments.length) return true;
    const { from } = on;
    return (
      !!n?.blocks.some((b) => from.blocks.has(b.id)) ||
      !!diff.buildings?.removed.some((id) => from.buildings.has(id)) ||
      !!diff.civics?.removed.some((id) => from.civics.has(id)) ||
      // News of a house or a school that would be gone, or stands elsewhere.
      !!diff.buildings?.upserts.some((b) => on.part.buildings.has(b.id)) ||
      !!diff.civics?.upserts.some((c) => on.part.civics.has(c.id) || !from.civics.has(c.id)) ||
      (!!diff.districts && !!on.part.districts) ||
      (diff.beach !== undefined && on.part.beach !== undefined) ||
      (diff.park !== undefined && on.part.park !== undefined)
    );
  }

  /** Roads, lots, houses and civic buildings. */
  private things(city: Sim, diff: FrameDiff, out: FrameDiff, now: Part | null, was: Part | null): void {
    const s = city.state;
    const real: Record<Kind, (id: number) => { id: number } | null> = {
      nodes: (id) => copy(s.net.nodes.get(id)),
      segments: (id) => copy(s.net.segments.get(id)),
      blocks: (id) => {
        const b = s.net.blocks.get(id);
        return b ? blockData(b) : null;
      },
      buildings: (id) => {
        const b = s.buildings.get(id);
        return b ? city.buildingData(b) : null;
      },
      civics: (id) => {
        const c = s.civics.get(id);
        return c ? city.civicData(c) : null;
      },
    };
    const theirs: Record<Kind, [readonly { id: number }[] | undefined, readonly number[] | undefined]> = {
      nodes: [diff.net?.nodes, diff.net?.removedNodes],
      segments: [diff.net?.segments, diff.net?.removedSegments],
      blocks: [diff.net?.blocks, diff.net?.removedBlocks],
      buildings: [diff.buildings?.upserts, diff.buildings?.removed],
      civics: [diff.civics?.upserts, diff.civics?.removed],
    };
    const laid = {} as Record<Kind, { upserts: { id: number }[]; removed: number[] } | null>;
    for (const k of KINDS) {
      const mine: ReadonlyMap<number, { id: number } | null> = now?.[k] ?? NONE;
      const last: ReadonlyMap<number, { id: number } | null> = was?.[k] ?? NONE;
      if (!mine.size && !last.size) {
        laid[k] = null;
        continue;
      }
      const [upserts, removed] = theirs[k];
      const up = new Map<number, { id: number }>((upserts ?? []).map((x) => [x.id, x]));
      const gone = new Set<number>(removed ?? []);
      // What was laid over the page's picture and isn't any more: the city's own again.
      for (const id of last.keys()) {
        if (mine.has(id) || up.has(id) || gone.has(id)) continue;
        const x = real[k](id);
        if (x) up.set(id, x);
        else gone.add(id);
      }
      for (const [id, x] of mine) {
        const news = up.delete(id) || gone.delete(id);
        // (On show already, and the city has said nothing of it: nothing to draw again.)
        if (!news && last.has(id) && (mine === last || same(last.get(id), x))) continue;
        if (x) up.set(id, x);
        else gone.add(id);
      }
      laid[k] = { upserts: [...up.values()], removed: [...gone] };
    }
    if (laid.nodes || laid.segments || laid.blocks) {
      const pick = <T>(k: Kind, plain: readonly T[] | undefined): T[] =>
        (laid[k] ? (laid[k].upserts as unknown as T[]) : (plain ?? [])) as T[];
      const net: NetDiff = {
        nodes: pick('nodes', diff.net?.nodes),
        segments: pick('segments', diff.net?.segments),
        blocks: pick<BlockData>('blocks', diff.net?.blocks),
        removedNodes: laid.nodes?.removed ?? diff.net?.removedNodes ?? [],
        removedSegments: laid.segments?.removed ?? diff.net?.removedSegments ?? [],
        removedBlocks: laid.blocks?.removed ?? diff.net?.removedBlocks ?? [],
      };
      if (Object.values(net).some((l: unknown[]) => l.length)) out.net = net;
    }
    const put = (k: 'buildings' | 'civics') => {
      const l = laid[k];
      if (!l) return;
      if (l.upserts.length || l.removed.length) Object.assign(out, { [k]: l });
      else delete out[k];
    };
    put('buildings');
    put('civics');
  }

  /** The trees, and the lie of the land. */
  private ground(city: Sim, diff: FrameDiff, out: FrameDiff, now: Part | null, was: Part | null): void {
    const again = now === was;
    if (now?.trees.size || was?.trees.size) {
      const val = new Map<number, number>();
      diff.trees?.idx.forEach((i, k) => val.set(i, diff.trees!.val[k]!));
      for (const i of was?.trees.keys() ?? []) val.set(i, city.state.trees[i]!);
      for (const [i, x] of now?.trees ?? []) val.set(i, x);
      if (!again || diff.trees) out.trees = { idx: [...val.keys()], val: [...val.values()] };
    }
    if (now?.terrain.size || was?.terrain.size) {
      if (again && !diff.terrain) return;
      const at = new Map<number, readonly [number, number]>();
      diff.terrain?.idx.forEach((i, k) => at.set(i, [diff.terrain!.h[k]!, diff.terrain!.d[k]!]));
      for (const i of was?.terrain.keys() ?? [])
        if (!same(was!.terrain.get(i), now?.terrain.get(i)))
          at.set(i, [city.terrain.heights[i]!, city.state.terrainDelta[i]!]);
      for (const [i, x] of now?.terrain ?? []) if (at.has(i) || !same(was?.terrain.get(i), x)) at.set(i, x);
      if (!at.size) return;
      const idx = [...at.keys()];
      out.terrain = { idx, h: idx.map((i) => at.get(i)![0]), d: idx.map((i) => at.get(i)![1]) };
    }
  }

  /** Stops, districts, the beach and the theme park. */
  private rest(city: Sim, diff: FrameDiff, out: FrameDiff, now: Part | null, was: Part | null): void {
    const again = now === was;
    const moves = (p: Part | null) => !!p && (p.stops.size > 0 || p.cuts.length > 0);
    if ((moves(now) || moves(was)) && (!again || diff.transit)) {
      const own = diff.transit ?? city.transitData();
      out.transit = now ? withStops(own, now) : own;
    }
    if ((now?.districts || was?.districts) && (!again || diff.districts))
      out.districts = now?.districts ?? diff.districts ?? city.districtData();
    if ((now?.beach !== undefined || was?.beach !== undefined) && (!again || diff.beach !== undefined))
      out.beach = now?.beach !== undefined ? now.beach : city.state.beach ? beachView(city) : null;
    if ((now?.park !== undefined || was?.park !== undefined) && (!again || diff.park !== undefined))
      out.park = now?.park !== undefined ? now.park : city.parkData();
  }
}

const NONE: ReadonlyMap<number, { id: number } | null> = new Map();
const copy = <T extends { id: number }>(x: T | undefined): T | null => (x ? { ...x } : null);

/** The stops as they would be; the lines go on as they run, over both halves of a road cut in two. */
function withStops(own: TransitData, part: Part): TransitData {
  const cut = new Map(part.cuts.map((c) => [c.was, c]));
  const recut = (l: TransitData['lines'][number]['legs'][number]): typeof l | (typeof l)[] => {
    const c = cut.get(l.seg);
    if (!c) return l;
    const on = (x: number) => (x <= c.at ? { seg: c.first, s: x } : { seg: c.second, s: x - c.at });
    const [a, b] = [on(l.s0), on(l.s1)];
    const halves =
      a.seg === b.seg
        ? [{ seg: a.seg, s0: a.s, s1: b.s }]
        : l.s0 < l.s1
          ? [
              { seg: c.first, s0: a.s, s1: c.at },
              { seg: c.second, s0: 0, s1: b.s },
            ]
          : [
              { seg: c.second, s0: a.s, s1: 0 },
              { seg: c.first, s0: c.at, s1: b.s },
            ];
    // (A half may have been cut again.)
    return halves.flatMap(recut);
  };
  const stops = new Map(own.stops.map((st) => [st.id, st]));
  for (const [id, st] of part.stops) {
    if (st) stops.set(id, st);
    else stops.delete(id);
  }
  return {
    ...own,
    stops: [...stops.values()].sort((a, b) => a.id - b.id),
    lines: own.lines.map((line) => {
      const still = line.stops.map((id) => part.stops.get(id) !== null);
      const cutUp = line.legs.some((l) => cut.has(l.seg));
      if (!cutUp && still.every(Boolean)) return line;
      return {
        ...line,
        legs: cutUp ? line.legs.flatMap(recut) : line.legs,
        stops: line.stops.filter((_id, k) => still[k]),
        stopDist: line.stopDist.filter((_d, k) => still[k]),
      };
    }),
  };
}
