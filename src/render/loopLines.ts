import type { ClientWorld } from '../client/world';
import type { Leg } from '../sim/systems/graph';
import { GAP, Mover, type RoadFlow } from './roadFlow';
import type { Join, Line } from './roadShape';
import { turnRound } from './turnRound';

/** What runs round the loops: which lines, and what each vehicle is like. */
export interface LoopKind {
  mode: 'bus' | 'tram';
  line: Line;
  half: number;
  axle: number;
  /** Top speed, metres a tick. */
  top: number;
  /** Ticks it stands at each stop. */
  dwell: number;
}

/** One depot's loop, with the vehicles running it. */
interface Loop {
  key: string;
  depot: number;
  legs: Leg[];
  joins: Join[];
  dwells: number[];
  short: number[];
  /** Metres round the loop to the start of each leg, and all the way round. */
  at: number[];
  length: number;
  want: number;
  movers: Mover[];
}

/**
 * The buses and trams going round each depot's loop (M6, M20). They start evenly spaced and then keep
 * their own place among the traffic, calling at every stop; one that has caught up with the next
 * waits a little longer at its stop. A line that changes keeps its vehicles where they are.
 */
export class LoopLines {
  readonly loops: Loop[] = [];
  private transit = -1;
  private roads = -1;
  private nextId = 1;
  /** Vehicles of a line whose road has just changed, by depot, till the sim sends its new way round. */
  private lost = new Map<number, Mover[]>();
  /** How many of a depot's the player has for a while (`lend`). */
  private readonly lent = new Map<number, number>();

  constructor(
    private world: ClientWorld,
    private flow: RoadFlow,
    private kind: LoopKind,
  ) {}

  /** Follow the city's lines: new loops, more or fewer vehicles, roads that changed under them. */
  sync(tick: number): void {
    const w = this.world;
    if (this.transit !== w.transitVersion || this.roads !== w.roadsVersion) {
      const roads = this.roads !== w.roadsVersion;
      this.transit = w.transitVersion;
      this.roads = w.roadsVersion;
      this.rebuild(roads);
    }
    for (const loop of this.loops) {
      const want = loop.want - (this.lent.get(loop.depot) ?? 0);
      while (loop.movers.length > want) this.flow.remove(loop.movers.pop()!);
      for (let i = loop.movers.length - 1; i >= 0; i--) if (loop.movers[i]!.gone) loop.movers.splice(i, 1);
      if (loop.movers.length < want) this.start(loop, tick, want);
      this.spread(loop);
    }
  }

  /** The player takes one out (Step Inside): its line runs one short until what this returns is called. */
  lend(m: Mover): { line: Readonly<Loop>; back: () => void } | null {
    const line = this.loops.find((l) => l.movers.includes(m));
    if (!line) return null;
    const { depot } = line;
    line.movers.splice(line.movers.indexOf(m), 1);
    this.flow.remove(m);
    this.lent.set(depot, (this.lent.get(depot) ?? 0) + 1);
    return { line, back: () => this.lent.set(depot, this.lent.get(depot)! - 1) };
  }

  private rebuild(roads: boolean): void {
    const w = this.world;
    this.flow.follow();
    const old = this.loops.splice(0);
    for (const l of w.lines) {
      if (l.mode !== this.kind.mode || !l.legs.length) continue;
      if (!l.legs.every((x) => w.netState.segments.has(x.seg))) continue;
      const key = JSON.stringify([l.legs, l.stopDist]);
      const same = old.find((o) => o.key === key && o.depot === l.depot);
      if (same && !roads) {
        // Only its figures changed (the riders, how many run).
        same.want = l.buses;
        old.splice(old.indexOf(same), 1);
        this.loops.push(same);
        continue;
      }
      const loop = this.make(l, key);
      this.loops.push(loop);
      const from = same ?? old.find((o) => o.depot === l.depot);
      if (from) old.splice(old.indexOf(from), 1);
      for (const m of from?.movers ?? this.lost.get(l.depot) ?? [])
        if (!this.keep(m, loop)) this.move(m, loop);
      this.lost.delete(l.depot);
    }
    for (const o of old) {
      for (const m of o.movers) this.flow.remove(m);
      if (o.movers.length) this.lost.set(o.depot, o.movers);
    }
  }

  private make(l: ClientWorld['lines'][number], key: string): Loop {
    let raw = 0;
    const calls = turnRound(
      this.world,
      l.legs.map((leg) => {
        raw += Math.abs(leg.s1 - leg.s0);
        return { leg, stop: l.stopDist.some((x) => Math.abs(x - raw) < 0.5) };
      }),
      l.mode === 'tram',
    );
    const legs = calls.map((c) => c.leg);
    const s = this.flow.shape;
    const joins = legs.map((a, i) => s.join(a, legs[(i + 1) % legs.length]!, this.kind.line));
    const at: number[] = [];
    const dwells = legs.map(() => 0);
    const short = legs.map(() => 0);
    let d = 0;
    legs.forEach((leg, i) => {
      const len = Math.abs(leg.s1 - leg.s0);
      at.push(d);
      const j = joins[i]!;
      d += len - j.cut - joins[(i - 1 + legs.length) % legs.length]!.lead + j.length - j.flip;
      if (!calls[i]!.stop) return;
      dwells[i] = this.kind.dwell;
      // By a corner it draws up short of the stop, with its nose behind the line.
      const next = legs[(i + 1) % legs.length]!;
      // Before turning back it stands straight along the kerb.
      if (j.kind === 'back') short[i] = Math.min(this.kind.half - 1, Math.max(0, len - 1));
      if (j.kind !== 'through') return;
      const node = s.endNode(next);
      if (node < 0) return;
      const stop = s.node(node).stop.get(next.seg) ?? 0;
      const over = this.kind.half - (Math.abs(next.s1 - next.s0) - stop);
      if (over > 0) short[i] = Math.min(over, Math.max(0, len - 1));
    });
    return { key, depot: l.depot, legs, joins, dwells, short, at, length: d, want: l.buses, movers: [] };
  }

  private create(loop: Loop): Mover {
    const k = this.kind;
    const m = new Mover(this.nextId++, k.mode, loop.legs, k.line, k.half, k.axle);
    m.top = k.top;
    // They keep up with the traffic, no more: the pace is the road's, the top speed their own.
    m.pace = 1.1;
    m.loop = true;
    this.fit(m, loop);
    return m;
  }

  private fit(m: Mover, loop: Loop): void {
    m.legs = loop.legs;
    m.joins = loop.joins;
    m.dwells = loop.dwells;
    m.short = loop.short;
  }

  /**
   * A vehicle whose own bit of the line is as it was stays as it is there, halfway round a corner or standing at
   * its stop: most of what is built in a city is nowhere near it.
   */
  private keep(m: Mover, loop: Loop): boolean {
    if (m.gone) return false;
    const n = loop.legs.length;
    const is = (i: number, l: Leg) => {
      const k = loop.legs[i % n]!;
      return k.seg === l.seg && k.s0 === l.s0 && k.s1 === l.s1;
    };
    const here = m.legs[m.leg]!;
    const next = m.legs[(m.leg + 1) % m.legs.length]!;
    for (let k = 0; k < n; k++) {
      // (From where it was round the line, in case it runs along here twice.)
      const i = (m.leg + k) % n;
      if (!is(i, here) || (m.join && !is(i + 1, next))) continue;
      this.fit(m, loop);
      m.leg = i;
      if (!this.flow.carryOn(m)) return false;
      if (!m.join) m.t = Math.max(m.start, Math.min(m.end, m.t));
      loop.movers.push(m);
      return true;
    }
    return false;
  }

  /** Put a vehicle of a line that has changed on to it as it now runs, near where it is. */
  private move(m: Mover, loop: Loop): void {
    let best: { leg: number; t: number; d: number } | null = null;
    const hx = Math.cos(m.heading);
    const hz = Math.sin(m.heading);
    for (let i = 0; i < loop.legs.length; i++) {
      const l = loop.legs[i]!;
      const c = this.world.net.curve(l.seg);
      const p = c.project(m);
      if (p.d > 14) continue;
      const dir = l.s1 >= l.s0 ? 1 : -1;
      const tan = c.tangentAt(p.s);
      if ((tan.x * hx + tan.z * hz) * dir < 0.5) continue;
      const t = (p.s - l.s0) * dir;
      if (t < -0.5 || t > Math.abs(l.s1 - l.s0) + 0.5) continue;
      if (!best || p.d < best.d) best = { leg: i, t: Math.max(0, t), d: p.d };
    }
    this.flow.remove(m);
    if (!best) return;
    const n = this.create(loop);
    n.v = m.v;
    n.side = m.side;
    loop.movers.push(n);
    this.flow.add(n, best.leg, best.t);
    n.t = Math.max(n.start, Math.min(n.end, n.t));
    this.flow.place(n);
  }

  /** Put out the vehicles a line is short of, evenly round it, where there is room for them. */
  private start(loop: Loop, tick: number, want: number): void {
    if (loop.length < 1) return;
    for (let k = loop.movers.length; k < want; k++) {
      const d = (tick * this.kind.top + (k * loop.length) / want) % loop.length;
      let i = 0;
      while (i < loop.legs.length - 1 && loop.at[i + 1]! <= d) i++;
      const lead = loop.joins[(i - 1 + loop.legs.length) % loop.legs.length]!.lead;
      const l = loop.legs[i]!;
      const end = Math.abs(l.s1 - l.s0) - loop.joins[i]!.cut;
      // (Not with its nose out in the junction ahead.)
      const line = this.flow.beforeLine(l, this.kind.half);
      const t = Math.max(lead, Math.min(end, line, lead + d - loop.at[i]!));
      if (!this.flow.free(l, t, this.kind.line, this.kind.half)) return;
      if (this.flow.nearCrossing(l, t, this.kind.half + 10)) return;
      const m = this.create(loop);
      loop.movers.push(m);
      this.flow.add(m, i, t);
    }
  }

  /** Metres round the loop a vehicle has got to. */
  private placeOf(loop: Loop, m: Mover): number {
    return loop.at[m.leg]! + (m.join ? m.end - m.start + m.jt - m.join.flip : m.t - m.start);
  }

  /** One that has closed up on the next waits longer at its stop, so they spread out again. */
  private spread(loop: Loop): void {
    if (loop.movers.length < 2) return;
    for (const m of loop.movers) {
      if (m.dwell <= 0 || m.spread) continue;
      m.spread = true;
      const at = this.placeOf(loop, m);
      let gap = Infinity;
      for (const o of loop.movers)
        if (o !== m) gap = Math.min(gap, (this.placeOf(loop, o) - at + 2 * loop.length) % loop.length);
      if (gap < (loop.length / loop.movers.length) * 0.5 && gap > 2 * m.half + GAP)
        m.dwell += this.kind.dwell;
    }
  }
}
