import { nextStroke } from './strokes';
import { JUNCTION, TRAM } from '../data/balance';
import { ROAD_RULES, ROAD_TYPES, SNAP, isRail, type RoadTypeId } from '../data/roads';
import type { Command, CommandResult } from '../sim/commands';
import { compass, Curve, mid, type Vec2 } from '../sim/geom';
import type { Game } from '../game';
import { modKey } from '../client/platform';
import { fitFreeform, joinEnds, snapPoint, type SnapResult } from './snap';
import { touchScreen } from '../client/touchWords';
import { along, clickSlop, footprint, type Tool, type ToolPointer } from './tool';
import type { GhostProfile } from '../render/ghost';
import { percent } from '../data/percent';

/** What a road build preview reports (see buildRoad in src/sim/actions/roads.ts). */
interface PreviewInfo {
  pieces?: { a: Vec2; c: Vec2; b: Vec2 }[];
  /** Metres of road, along its curves. */
  length?: number;
  /** Buildings the road would demolish (P2). */
  demolished?: number[];
  grade?: {
    limit: number;
    max: number;
    ground: number;
    earth: { volume: number; cost: number } | null;
    viaduct: number;
    pieces: (GhostProfile | null)[];
  };
}

/** Buildings a road or an upgrade would demolish (P2), as a preview names them. */
function doomedOf(info: unknown): number[] {
  return (info as { demolished?: number[] } | undefined)?.demolished ?? [];
}

/** From how far off (px) a finger that comes down by the end of the highway means it: half a fingertip, and a little. */
const WAY_IN_PX = 28;

const articled = (name: string) =>
  /^[aeiou]/i.test(name) ? `an ${name.toLowerCase()}` : `a ${name.toLowerCase()}`;

/** The Upgrade mode's hint with no road under the pointer, and the message once a road is changed. */
export const makeItHint = (type: RoadTypeId) => `Click a road to make it ${articled(ROAD_TYPES[type].name)}`;
export const changedTo = (type: RoadTypeId) => `Road changed to ${articled(ROAD_TYPES[type].name)}`;

/** P1: a road that joins nothing, or only roads that can't reach the highway, says so. */
export function linkNotes(info: unknown): string[] {
  const link = (info as { link?: string } | undefined)?.link;
  return link === 'none'
    ? ["Doesn't join any road"]
    : link === 'island'
      ? ['Not connected to the highway']
      : [];
}

const demolishes = (n: number) => `demolishes ${n} building${n === 1 ? '' : 's'}`;

/** Upgrade hint notes (M13): regrading a road for a gentler type costs earthworks; P2: what goes. */
function upgradeNotes(info: unknown): string[] {
  const earth = (info as { earth?: { cost: number } | null } | undefined)?.earth;
  const n = doomedOf(info).length;
  return [
    ...(earth && earth.cost > 0 ? [`earthworks $${earth.cost.toLocaleString('en-US')}`] : []),
    ...(n ? [demolishes(n)] : []),
  ];
}

/** Hint notes on grading (M13): how steep it climbs against the limit, earthworks and viaducts. */
export function gradeNotes(info: PreviewInfo | undefined): string[] {
  const g = info?.grade;
  if (!g) return [];
  const out: string[] = [];
  if (g.max >= 0.02) out.push(`climbs ${percent(g.max)} (max ${percent(g.limit)})`);
  if (g.earth && g.earth.cost > 0) out.push(`earthworks $${g.earth.cost.toLocaleString('en-US')}`);
  if (g.viaduct > 0) out.push(`${g.viaduct} m on a viaduct`);
  return out;
}

/** One road of a chain drawn click by click (`RoadTool.links`). */
interface Link {
  from: SnapResult;
  /** The segments it made; null until the sim has answered. */
  segs: readonly number[] | null;
  on: Vec2 | null;
}

export type RoadMode = 'straight' | 'curve' | 'free' | 'upgrade' | 'oneway' | 'roundabout' | 'tram';

const MODES: RoadMode[] = ['straight', 'curve', 'free', 'upgrade', 'oneway', 'roundabout', 'tram'];

export { compass };

/** Four quadratic pieces round a circle (the ghost of a roundabout's ring). */
function ringPieces(c: Vec2, r: number): { a: Vec2; c: Vec2; b: Vec2 }[] {
  const out: { a: Vec2; c: Vec2; b: Vec2 }[] = [];
  const n = 8;
  for (let k = 0; k < n; k++) {
    const a0 = (Math.PI * 2 * k) / n;
    const a1 = (Math.PI * 2 * (k + 1)) / n;
    const am = (a0 + a1) / 2;
    const rc = r / Math.cos(Math.PI / n);
    out.push({
      a: { x: c.x + Math.cos(a0) * r, z: c.z + Math.sin(a0) * r },
      c: { x: c.x + Math.cos(am) * rc, z: c.z + Math.sin(am) * rc },
      b: { x: c.x + Math.cos(a1) * r, z: c.z + Math.sin(a1) * r },
    });
  }
  return out;
}

/**
 * Road drawing. Straight: drag or click–click (chains from the last end). Curve: click start,
 * click the bend, click the end. Free-form: press and draw. Ghost colour and cost come from sim
 * previews of the exact command that a click would send. Upgrade: click a road to change it to the
 * selected type in place.
 */
export class RoadTool implements Tool {
  readonly id = 'road';
  type: RoadTypeId = 'street';
  mode: RoadMode = 'straight';
  grid = false;
  /** New roads are one-way, in the direction they're drawn (M19; ramps always are). */
  oneWay = false;
  /** Roundabout mode: where the ring goes, and its radius while it's being dragged out. */
  private ring: { node?: number; at?: Vec2; centre: Vec2; radius?: number } | null = null;
  private ringDrag = false;
  private start: SnapResult | null = null;
  private control: Vec2 | null = null;
  private cursor: SnapResult | null = null;
  private dragging = false;
  private downAt: { x: number; y: number } | null = null;
  /** A press waiting to become a click (P3): done when the button comes up near where it went down. */
  private click: { x: number; y: number; ground: Vec2; run: (at: Vec2) => void; slides: boolean } | null =
    null;
  /** By touch: a road was let go and its question waits for the city's word on it. */
  private asking = false;
  private freePath: Vec2[] = [];
  /**
   * Where a free-form road would end if let go now, snapped as it will be (PR #14 review): the ghost
   * shows it while the button is down, and the road is built to it.
   */
  private freeEnd: SnapResult | null = null;
  /** Alt is held: ends go exactly where they're put, with no snapping (PR #14 review). */
  private loose = false;
  private previewSeq = 0;
  private inFlight = false;
  private queued: Command | null = null;
  /**
   * Bumped whenever the tool is entered, cancelled, left or changes mode (P11): the sim's answer to
   * anything sent before that is stale, and must not bring a chain or a hint back.
   */
  private epoch = 0;
  private lastResult: { seq: number; res: CommandResult } | null = null;
  private lastSentSeq = 0;
  private pointer = { x: 0, y: 0 };
  /** Upgrade mode: the road under the cursor. */
  private hoverSeg: number | null = null;
  /**
   * Tram mode (M20): while the button is held, every road the pointer passes gets the same change
   * as the first (laying or taking up track), as one undo step.
   */
  private tramPaint: { on: boolean; stroke: number; done: Set<number> } | null = null;
  /**
   * The roads built click by click in the chain being drawn, oldest first: where each was drawn from,
   * the segments it made and a spot in the middle of them, so that undoing one takes the pen back too.
   */
  private links: Link[] = [];
  /** The pen at the end of a road the room hasn't answered for: what is drawn from it joins that road. */
  private onItsWay: SnapResult | null = null;
  /** A preview has needed real earthworks or run into steep ground (drives a one-time tip). */
  sawEarthworks = false;

  constructor(private game: Game) {}

  /**
   * A drag draws, but for the two modes that only ever take a tap on a road already built: there one finger
   * moves the map, as with nothing in hand. (A mouse keeps its left button for the tool in every mode.)
   */
  get usesLeftDrag(): boolean {
    return !(touchScreen() && (this.mode === 'upgrade' || this.mode === 'oneway'));
  }

  /**
   * Tram track is laid from the press on, and with a question up a press answers no: a finger's waits until it
   * is known to be no pinch. (Two fingers to look closer laid track under the first one, or lost the road the
   * card was asking about.)
   */
  get brush(): 'drag' | undefined {
    return this.mode === 'tram' || this.game.question ? 'drag' : undefined;
  }

  activate(): void {
    this.abandon();
  }

  deactivate(): void {
    this.ringSize = undefined;
    this.abandon();
    this.game.renderer.ghost.clear();
    this.game.setHint(null);
  }

  /**
   * Drop everything in progress and make the sim's answers to anything already sent stale. Not part
   * of `reset()`: a built road resets the tool too, and two quick clicks can have two builds in
   * flight whose chain must still move on.
   */
  private abandon(): void {
    this.epoch++;
    this.queued = null;
    this.asking = false;
    // A press that was about to become a click (P3) must not fire after Escape. Not in `reset()`: a
    // road built while the next press is down must not eat that click.
    this.click = null;
    this.reset();
  }

  private reset(): void {
    // A question about the road being reset goes with it (P2).
    if (this.game.question) {
      this.game.question = null;
      this.game.notify();
    }
    this.hoverSeg = null;
    this.ring = null;
    this.ringDrag = false;
    this.game.renderer.ghost.highlightSegment(null, 0);
    this.start = null;
    this.control = null;
    this.dragging = false;
    this.freePath = [];
    this.freeEnd = null;
    this.links = [];
    this.lastResult = null;
    this.game.renderer.ghost.showRoad(null, this.type, 'ok');
    this.game.renderer.ghost.showMarker(null);
    this.game.renderer.ghost.showClear(null);
  }

  /**
   * Something was built by touch: put the road tool down, so that one finger moves the map again, and leave
   * its row open for the next road.
   */
  private putDown(): void {
    if (this.game.tools.active === this) this.game.tools.putDown();
  }

  /** What a command would build or change, as spots on the ground, for a question to stand beside. */
  private spots(cmd: Command): Vec2[] {
    const { net, netState } = this.game.world;
    if (cmd.type === 'upgradeRoad') return netState.segments.has(cmd.seg) ? along(net.curve(cmd.seg)) : [];
    if (cmd.type === 'roundabout') {
      const c = this.ring?.centre;
      const r = this.ring?.radius ?? this.ringSize ?? JUNCTION.minRadius + 2;
      return c ? footprint({ ...c, hw: r, hd: r, angle: 0 }) : [];
    }
    if (cmd.type !== 'buildRoad') return [];
    const pts =
      cmd.points.length === 2
        ? [cmd.points[0]!, mid(cmd.points[0]!, cmd.points[1]!), cmd.points[1]!]
        : cmd.points;
    const out: Vec2[] = [];
    // (Points come as a start, then a bend and an end for each piece.)
    for (let i = 0; i + 2 < pts.length; i += 2) {
      const [a, c, b] = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
      for (let t = 0; t <= 1; t += 1 / 16)
        out.push({
          x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * c.x + t * t * b.x,
          z: (1 - t) * (1 - t) * a.z + 2 * t * (1 - t) * c.z + t * t * b.z,
        });
    }
    return out;
  }

  /** A road is being drawn: a start tapped, or a chain carrying on from the last road's end (M49). */
  get drawing(): boolean {
    return !!this.start || this.freePath.length > 0;
  }

  cancel(): boolean {
    // A question about demolishing first (P2): Escape keeps the buildings, and the road stays drawn.
    if (this.game.question) {
      this.game.answer(false);
      return true;
    }
    const had = !!this.start || this.freePath.length > 0;
    this.abandon();
    this.refresh();
    return had;
  }

  private snapScale(): number {
    return Math.max(1, this.game.renderer.controller.current.distance / 500);
  }

  /**
   * Snap a point of the road being drawn; `arriving` is where the road comes to it from (its start
   * or bend), so an end that nearly reaches a road joins it (P1). With Alt held, nothing snaps.
   */
  private snap(p: Vec2, from: SnapResult | null, arriving: Vec2 | null = null): SnapResult {
    if (this.loose) return { x: p.x, z: p.z, kind: 'free' };
    const at = snapPoint(this.game.world.net, p, {
      from,
      grid: this.grid,
      scale: this.snapScale(),
      type: this.type,
      near: ROAD_TYPES[this.type].access,
      arriving,
    });
    return this.wayIn(p, from, at) ?? at;
  }

  /**
   * By touch, the end of the highway while no road leaves from it, for a finger that comes down as near it as fingers
   * do: every other loose end is joined from that far (`snapPoint`'s `near`), and this one, where each town's first
   * road begins, wanted hitting to seven pixels. (Behind it "roads join the regional highway only where it ends",
   * beside it a road that joins nothing: and the tutorial waited for one that does.)
   */
  private wayIn(p: Vec2, from: SnapResult | null, at: SnapResult): SnapResult | null {
    const { net, netState, highway } = this.game.world;
    if (this.game.pointerType !== 'touch' || isRail(this.type)) return null;
    if (at.kind === 'node' || at.kind === 'segment' || from?.node === highway.connect) return null;
    const end = netState.nodes.get(highway.connect);
    if (!end || net.segmentsAt(end.id).length !== 1) return null;
    const c = this.game.renderer.controller;
    const [a, b] = [c.groundToScreen(p.x, p.z), c.groundToScreen(end.x, end.z)];
    if (Math.hypot(a.x - b.x, a.y - b.y) > WAY_IN_PX) return null;
    return { x: end.x, z: end.z, kind: 'node', node: end.id };
  }

  /** Command for the current geometry, or null if there is nothing to build yet. */
  private currentCommand(): Command | null {
    const c = this.cursor;
    if (this.mode === 'upgrade')
      return this.hoverSeg !== null ? { type: 'upgradeRoad', seg: this.hoverSeg, road: this.type } : null;
    if (this.mode === 'oneway') {
      const seg = this.hoverSeg !== null ? this.game.world.netState.segments.get(this.hoverSeg) : undefined;
      return seg ? { type: 'setOneWay', seg: seg.id, dir: this.nextDir(seg.oneway ?? 0, seg.type) } : null;
    }
    if (this.mode === 'tram') {
      const seg = this.hoverSeg !== null ? this.game.world.netState.segments.get(this.hoverSeg) : undefined;
      if (!seg) return null;
      const on = this.tramPaint ? this.tramPaint.on : !seg.tram;
      return {
        type: 'setTram',
        seg: seg.id,
        on,
        ...(this.tramPaint ? { stroke: this.tramPaint.stroke } : {}),
      };
    }
    if (this.mode === 'roundabout') {
      const r = this.ring;
      if (!r) return null;
      return {
        type: 'roundabout',
        ...(r.node !== undefined ? { node: r.node } : { at: r.at! }),
        ...(r.radius !== undefined
          ? { radius: r.radius }
          : this.ringSize !== undefined
            ? { radius: this.ringSize }
            : {}),
      };
    }
    const way = this.asksOneWay ? { oneway: true } : {};
    if (this.mode === 'free') {
      const path = this.freeEnd ? joinEnds(this.freePath, this.freeEnd) : this.freePath;
      if (path.length < 2) return null;
      return { type: 'buildRoad', road: this.type, points: fitFreeform(path), ...way };
    }
    if (!this.start || !c) return null;
    if (Math.hypot(c.x - this.start.x, c.z - this.start.z) < 1) return null;
    if (this.mode === 'curve' && this.control)
      return { type: 'buildRoad', road: this.type, points: [this.start, this.control, c], ...way };
    return { type: 'buildRoad', road: this.type, points: [this.start, c], ...way };
  }

  /** The one-way switch is on for a road that it changes: ramps always are, railways never (M20). */
  private get asksOneWay(): boolean {
    return this.oneWay && !ROAD_TYPES[this.type].oneWay && !isRail(this.type);
  }

  /** One-way mode cycles two-way → one way → the other way → two-way (ramps skip two-way). */
  private nextDir(cur: number, type: RoadTypeId): 0 | 1 | -1 {
    if (ROAD_TYPES[type].oneWay) return cur === 1 ? -1 : 1;
    return cur === 0 ? 1 : cur === 1 ? -1 : 0;
  }

  /** Where a roundabout would go under the cursor: a junction, or a point on a road. */
  private ringSite(p: Vec2): { node?: number; at?: Vec2; centre: Vec2 } | null {
    const net = this.game.world.net;
    const n = net.nearestNode(p, 14);
    if (n) return { node: n.id, centre: { x: n.x, z: n.z } };
    const hit = net.nearestSegment(p, 10, (id) => ROAD_TYPES[net.segment(id).type].access);
    if (!hit) return null;
    // Near a junction the road ends at, the ring goes on the junction, not a few metres along (P5).
    const seg = net.segment(hit.seg);
    for (const id of [seg.a, seg.b]) {
      const j = net.node(id);
      if (net.segmentsAt(id).length >= 3 && Math.hypot(j.x - p.x, j.z - p.z) < 24)
        return { node: id, centre: { x: j.x, z: j.z } };
    }
    return { at: { x: hit.x, z: hit.z }, centre: { x: hit.x, z: hit.z } };
  }

  /**
   * Roundabout mode (P5): the ring size asked for with [ and ] or the bar's buttons, as a
   * centre-line radius; undefined for the largest that fits.
   */
  ringSize: number | undefined = undefined;

  /** What roundabout mode shows now (test API `getRing`). */
  ringPreview(): {
    size: number | null;
    radius: number | null;
    ok: boolean | null;
    short: number[];
    at: { x: number; z: number } | null;
  } {
    const res = this.lastResult?.res;
    const info = (res?.info ?? {}) as { radius?: number; short?: { segs: number[] } };
    return {
      size: this.ringSize ?? null,
      radius: info.radius ?? null,
      ok: res ? res.ok : null,
      short: res && !res.ok ? (info.short?.segs ?? []) : [],
      at: this.ring ? { ...this.ring.centre } : null,
    };
  }

  /** Step the ring a size larger (1) or smaller (−1), or back to the size that fits (0). */
  stepRing(dir: 1 | -1 | 0): void {
    if (dir === 0) this.ringSize = undefined;
    else {
      const res = this.lastResult?.res;
      const info = (res?.info ?? {}) as { radius?: number; minRadius?: number; fits?: number };
      let next =
        (this.ring?.radius ?? this.ringSize ?? info.radius ?? JUNCTION.minRadius + 2) +
        dir * JUNCTION.sizeStep;
      // Refused at this size: smaller goes straight to the largest that fits.
      if (dir < 0 && res && !res.ok && info.fits) next = info.fits;
      this.ringSize = Math.min(JUNCTION.maxRadius, Math.max(info.minRadius ?? JUNCTION.miniRadius, next));
    }
    if (this.ring?.radius !== undefined) {
      this.ring = { ...this.ring };
      delete this.ring.radius;
    }
    this.lastResult = null;
    this.refresh();
    this.game.notify();
  }

  /** Send a command; `live` is false if Escape, a mode change or leaving the tool came before the reply. */
  private async send(cmd: Command, epoch = this.epoch): Promise<{ res: CommandResult; live: boolean }> {
    // (A new road's answer says which segments it is made of; a change to one is done once it is on show.)
    const res = await (cmd.type === 'buildRoad' ? this.game.dispatch(cmd) : this.game.act(cmd));
    return { res, live: epoch === this.epoch };
  }

  private requestPreview(cmd: Command | null): void {
    const seq = ++this.previewSeq;
    if (!cmd) return;
    if (this.inFlight) {
      this.queued = cmd;
      return;
    }
    this.inFlight = true;
    this.lastSentSeq = seq;
    const epoch = this.epoch;
    void this.game.client.preview(cmd).then((res) => {
      this.inFlight = false;
      // A stale reply draws nothing, but it still frees the line for what the current session queued.
      if (epoch === this.epoch) {
        this.lastResult = { seq: this.lastSentSeq, res };
        this.drawGhost();
      }
      if (this.queued) {
        const q = this.queued;
        this.queued = null;
        this.requestPreview(q);
      }
    });
  }

  private drawUpgrade(): void {
    const g = this.game.renderer.ghost;
    g.showRoad(null, this.type, 'ok');
    const id = this.hoverSeg;
    const net = this.game.world.net;
    if (id === null || !this.game.world.netState.segments.has(id)) {
      g.highlightSegment(null, 0);
      g.showMarker(null);
      this.game.setHint({
        ...this.pointer,
        text: makeItHint(this.type),
        tone: 'info',
      });
      return;
    }
    const res = this.lastResult?.res;
    const from = ROAD_TYPES[net.segment(id).type].name;
    const half = ROAD_TYPES[this.type].width / 2 + ROAD_TYPES[this.type].sidewalk;
    g.highlightSegment(net.curve(id), half, res && !res.ok ? 'bad' : 'ok');
    g.showMarker(res && !res.ok && res.at ? res.at : null);
    this.showDoomed(res?.ok ? doomedOf(res.info) : []);
    if (this.game.question) return;
    if (!res)
      this.game.setHint({ ...this.pointer, text: `${from} → ${ROAD_TYPES[this.type].name}`, tone: 'info' });
    else if (res.ok)
      this.game.setHint({
        ...this.pointer,
        text: [
          `${from} → ${ROAD_TYPES[this.type].name} · $${res.cost.toLocaleString('en-US')}`,
          ...upgradeNotes(res.info),
        ].join(' · '),
        tone: 'ok',
      });
    else this.game.setHint({ ...this.pointer, text: res.reason, tone: 'bad' });
  }

  /** Tram mode (M20): the road under the pointer and what a click would do to its track. */
  private drawTram(): void {
    const g = this.game.renderer.ghost;
    g.showRoad(null, this.type, 'ok');
    const id = this.hoverSeg;
    const w = this.game.world;
    const seg = id !== null ? w.netState.segments.get(id) : undefined;
    if (!seg) {
      g.highlightSegment(null, 0);
      g.showMarker(null);
      this.game.setHint({
        ...this.pointer,
        text: 'Click a street, avenue or boulevard to lay tram track (click again to take it up); drag along roads to lay a line',
        tone: 'info',
      });
      return;
    }
    const res = this.lastResult?.res;
    g.highlightSegment(
      w.net.curve(seg.id),
      ROAD_TYPES[seg.type].width / 2 + ROAD_TYPES[seg.type].sidewalk,
      res && !res.ok ? 'bad' : 'ok',
    );
    g.showMarker(res && !res.ok && res.at ? res.at : null);
    const on = this.tramPaint ? this.tramPaint.on : !seg.tram;
    if (res && !res.ok) this.game.setHint({ ...this.pointer, text: res.reason, tone: 'bad' });
    else
      this.game.setHint({
        ...this.pointer,
        text: on
          ? `Lay tram track · ${res ? `$${res.cost.toLocaleString('en-US')}` : `$${TRAM.trackCost}/m`}`
          : 'Take up the tram track · free',
        tone: 'ok',
      });
  }

  private drawOneWay(): void {
    const g = this.game.renderer.ghost;
    g.showRoad(null, this.type, 'ok');
    const id = this.hoverSeg;
    const w = this.game.world;
    const seg = id !== null ? w.netState.segments.get(id) : undefined;
    if (!seg) {
      g.highlightSegment(null, 0);
      g.showMarker(null);
      this.game.setHint({
        ...this.pointer,
        text: 'Click a road to make it one-way, then click again to turn it round',
        tone: 'info',
      });
      return;
    }
    const res = this.lastResult?.res;
    const curve = w.net.curve(seg.id);
    g.highlightSegment(
      curve,
      ROAD_TYPES[seg.type].width / 2 + ROAD_TYPES[seg.type].sidewalk,
      res && !res.ok ? 'bad' : 'ok',
    );
    g.showMarker(null);
    const next = this.nextDir(seg.oneway ?? 0, seg.type);
    const a = w.net.node(seg.a);
    const b = w.net.node(seg.b);
    const heading = (d: number) => compass((b.x - a.x) * d, (b.z - a.z) * d);
    const now = seg.oneway ? `one-way ${heading(seg.oneway)}` : 'two-way';
    const then = next ? `one-way ${heading(next)}` : 'two-way';
    if (res && !res.ok) this.game.setHint({ ...this.pointer, text: res.reason, tone: 'bad' });
    else this.game.setHint({ ...this.pointer, text: `${now} → ${then} · free`, tone: 'ok' });
  }

  private drawRoundabout(): void {
    const g = this.game.renderer.ghost;
    g.highlightSegment(null, 0);
    const r = this.ring;
    if (!r) {
      g.showRoad(null, 'street', 'ok');
      g.showMarker(null);
      this.game.setHint({
        ...this.pointer,
        text: 'Click a junction or a road for a roundabout; drag out, or press [ and ], to size the ring',
        tone: 'info',
      });
      return;
    }
    const res = this.lastResult?.res;
    const info = (res?.info ?? {}) as {
      radius?: number;
      minRadius?: number;
      demolish?: number;
      short?: { segs: number[] };
    };
    const radius = info.radius ?? r.radius ?? this.ringSize ?? JUNCTION.minRadius + 2;
    g.showRoad(ringPieces(r.centre, radius), 'street', !res ? 'pending' : res.ok ? 'ok' : 'bad');
    // Refused for room: the road that's too short, out to what's in the way (the marker) (P5).
    const net = this.game.world.net;
    const short =
      res && !res.ok
        ? (info.short?.segs ?? []).filter((id) => this.game.world.netState.segments.has(id))
        : [];
    g.highlightSegment(short.length ? short.map((id) => net.curve(id)) : null, 6);
    g.showMarker(res && !res.ok && res.at ? res.at : null);
    // Red boxes over the buildings it would take, as for roads (P2).
    if (this.lastResult?.seq === this.previewSeq) this.showDoomed(res?.ok ? doomedOf(res.info) : []);
    if (this.game.question) return;
    const what = res?.ok && info.radius === info.minRadius ? 'Mini roundabout' : 'Roundabout';
    if (!res) this.game.setHint({ ...this.pointer, text: 'Roundabout', tone: 'info' });
    else if (res.ok)
      this.game.setHint({
        ...this.pointer,
        text: [
          `${what} · $${res.cost.toLocaleString('en-US')}`,
          `${Math.round(radius * 2)} m across`,
          ...(info.demolish ? [`replaces ${info.demolish} building${info.demolish === 1 ? '' : 's'}`] : []),
        ].join(' · '),
        tone: 'ok',
      });
    else this.game.setHint({ ...this.pointer, text: res.reason, tone: 'bad' });
  }

  private drawGhost(): void {
    if (this.mode === 'upgrade') {
      this.drawUpgrade();
      return;
    }
    if (this.mode === 'oneway') {
      this.drawOneWay();
      return;
    }
    if (this.mode === 'tram') {
      this.drawTram();
      return;
    }
    if (this.mode === 'roundabout') {
      this.drawRoundabout();
      return;
    }
    const g = this.game.renderer.ghost;
    const cmd = this.currentCommand();
    if (!cmd || cmd.type !== 'buildRoad') {
      g.showRoad(null, this.type, 'ok');
      g.showMarker(null);
      this.hintIdle();
      return;
    }
    const pts =
      cmd.points.length === 2
        ? [cmd.points[0]!, mid(cmd.points[0]!, cmd.points[1]!), cmd.points[1]!]
        : cmd.points;
    const pieces: { a: Vec2; c: Vec2; b: Vec2 }[] = [];
    for (let i = 0; i + 2 < pts.length; i += 2) pieces.push({ a: pts[i]!, c: pts[i + 1]!, b: pts[i + 2]! });
    const res = this.lastResult?.res;
    const fresh = this.lastResult && this.lastResult.seq === this.previewSeq;
    // P1: a road that joins nothing, or only cut-off roads, says so (from the last answer, so the
    // hint doesn't flicker while a fresh one comes back).
    const links = this.start && this.start === this.onItsWay ? [] : res?.ok ? linkNotes(res.info) : [];
    const state = !res ? 'pending' : res.ok ? (links.length ? 'unlinked' : 'ok') : 'bad';
    // A fresh preview carries the planned pieces (split at junctions) and their graded profiles.
    const info = fresh ? (res?.info as PreviewInfo | undefined) : undefined;
    const earth = info?.grade?.earth?.cost ?? 0;
    if ((res?.ok && earth > 0.25 * res.cost) || (res && !res.ok && /steep/i.test(res.reason)))
      this.sawEarthworks = true;
    const planned = info?.grade && info.pieces?.length === info.grade.pieces.length ? info : undefined;
    g.showRoad(planned?.pieces ?? pieces, this.type, state, planned ? planned.grade : null);
    g.showMarker(res && !res.ok && res.at ? res.at : null);
    if (fresh) this.showDoomed(res?.ok ? doomedOf(info) : []);
    if (this.game.question) return;
    const doomed = res?.ok ? doomedOf(info).length : 0;
    // (The length the price is for, once there is one: along the curves, not from end to end.)
    const len =
      (res?.info as PreviewInfo | undefined)?.length ??
      pieces.reduce((s, p) => s + new Curve(p.a, p.c, p.b).length, 0);
    if (!res)
      this.game.setHint({ x: this.pointer.x, y: this.pointer.y, text: `${Math.round(len)} m`, tone: 'info' });
    else if (res.ok)
      this.game.setHint({
        x: this.pointer.x,
        y: this.pointer.y,
        text: [
          `$${res.cost.toLocaleString('en-US')} · ${Math.round(len)} m`,
          ...this.wayNotes(pieces),
          ...gradeNotes(info),
          ...(doomed ? [demolishes(doomed)] : []),
          ...links,
          ...(this.loose ? ['no snapping'] : []),
        ].join(' · '),
        tone: links.length ? 'warn' : 'ok',
      });
    else this.game.setHint({ x: this.pointer.x, y: this.pointer.y, text: res.reason, tone: 'bad' });
  }

  /** One-way roads and ramps say which way they'll run (M19). */
  private wayNotes(pieces: { a: Vec2; b: Vec2 }[]): string[] {
    if (!this.asksOneWay && !ROAD_TYPES[this.type].oneWay) return [];
    const a = pieces[0]!.a;
    const b = pieces[pieces.length - 1]!.b;
    return [`one-way ${compass(b.x - a.x, b.z - a.z)}`];
  }

  private hintIdle(): void {
    const rt = ROAD_TYPES[this.type];
    const what =
      this.mode === 'curve'
        ? this.start
          ? this.control
            ? 'Click to finish the curve'
            : 'Click to set the bend'
          : 'Click to start a curve'
        : this.mode === 'free'
          ? 'Press and draw'
          : this.start
            ? touchScreen()
              ? 'Tap where it ends'
              : 'Click or release to place'
            : 'Click or drag to draw';
    const way = this.asksOneWay ? ' · one-way (O)' : rt.oneWay ? ' · one-way, as drawn' : '';
    // A left-drag draws with this tool out, so say how to move the map instead (P3).
    const pan = !this.start && this.freePath.length === 0 ? ' · pan with middle-drag, WASD or a swipe' : '';
    this.game.setHint({
      x: this.pointer.x,
      y: this.pointer.y,
      text: `${rt.name}${way} · $${rt.costPerMetre}/m — ${what}${pan}`,
      tone: 'info',
    });
  }

  private refresh(): void {
    this.drawGhost();
    this.requestPreview(this.currentCommand());
    this.game.renderer.ghost.showSnap(
      this.cursor && (this.cursor.kind === 'node' || this.cursor.kind === 'segment') ? this.cursor : null,
      Math.max(1, this.game.renderer.controller.current.distance / 250),
    );
  }

  /** Red boxes over the buildings the road would demolish (P2). */
  private showDoomed(ids: readonly number[]): void {
    const w = this.game.world;
    const rects = [];
    for (const id of ids) {
      const b = w.buildings.get(id);
      if (b) rects.push({ x: b.x, z: b.z, hw: b.w * 4, hd: b.d * 4, angle: b.angle });
    }
    this.game.renderer.ghost.showClear(rects.length ? rects : null);
  }

  /**
   * A road or upgrade that would demolish buildings asks first (P2), as bulldozing does: 'asked' while
   * the question is open, and `go` runs if the player says yes. The road stays drawn meanwhile; a
   * no keeps a click–click road's start (pick another end) and drops a dragged one (`drop`).
   * Otherwise it is to be sent as it is, and the answer is what the sim thinks of it now.
   */
  private async askFirst(cmd: Command, go: () => void, drop = false): Promise<'asked' | 'fits' | 'refused'> {
    const epoch = this.epoch;
    // By touch (M49), anything that costs money waits for a yes: a finger can't hover to see the
    // price first, and a slip shouldn't spend.
    const touch = this.game.pointerType === 'touch';
    // (In a shared city the road stands at the press: what the sim said within the last second will do.)
    const { client, net } = this.game;
    if (touch) this.asking = true;
    const pre = (net && client.justLooked(cmd, 1000)) || (await client.preview(cmd));
    if (epoch === this.epoch) this.asking = false;
    const ids = pre.ok ? doomedOf(pre.info) : [];
    const cost = pre.ok ? pre.cost : 0;
    // Nothing to demolish (and nothing to pay by touch): built as clicked, even if Escape came
    // meanwhile (P11). A road that can't be built is sent as it is, for the sim's reason.
    if (!ids.length && !(touch && cost > 0)) return pre.ok ? 'fits' : 'refused';
    // A yes is needed, and Escape, a mode change or leaving the tool came first: nothing.
    if (epoch !== this.epoch || this.game.tools.activeId !== 'road') return 'asked';
    const n = ids.length;
    const what =
      cmd.type === 'upgradeRoad'
        ? `Making this road ${articled(ROAD_TYPES[cmd.road].name)}`
        : cmd.type === 'roundabout'
          ? 'This roundabout'
          : 'This road';
    const price = '$' + cost.toLocaleString('en-US');
    // (Its label said so while the finger was down, in orange, and went with the finger: a first road that missed the
    // highway asked for its price and nothing else.)
    const link = pre.ok ? (pre.info as { link?: string } | undefined)?.link : undefined;
    const misses =
      link === 'none'
        ? `${what} doesn’t join any other yet. It costs ${price}.`
        : link === 'island'
          ? `${what} doesn’t reach the highway yet. It costs ${price}.`
          : null;
    const undoWith = touch ? 'the undo arrow' : modKey('Z');
    this.showDoomed(ids);
    this.game.setHint(null);
    this.game.ask({
      ...this.pointer,
      text: n
        ? `${what} demolishes ${n} building${n === 1 ? '' : 's'} beside it${touch ? ' and costs ' + price : ''}. Undo (${undoWith}) brings ${n === 1 ? 'it' : 'them'} back.`
        : (misses ?? `${what} costs ${price}.`),
      yes: cmd.type === 'upgradeRoad' ? 'Change it' : 'Build it',
      no: n ? (n === 1 ? 'Keep it' : 'Keep them') : 'Cancel',
      danger: n > 0,
      about: this.spots(cmd),
      onYes: go,
      onNo: () => {
        if (drop) this.reset();
        this.lastResult = null;
        this.refresh();
      },
    });
    return 'asked';
  }

  /** Lay or take up tram track on the road under the pointer (M20); part of a drag's stroke. */
  private async commitTram(): Promise<void> {
    const cmd = this.currentCommand();
    if (!cmd || cmd.type !== 'setTram') return;
    this.tramPaint?.done.add(cmd.seg);
    const { res, live } = await this.send(cmd);
    // Painting along a line skips roads that already have (or can't take) track quietly.
    const quiet = !res.ok && !!this.tramPaint && this.tramPaint.done.size > 1;
    if (!quiet) this.game.audio?.play(res.ok ? 'build' : 'error');
    if (!live) return;
    if (res.ok) this.lastResult = null;
    else if (!quiet) this.lastResult = { seq: this.previewSeq, res };
    this.refresh();
  }

  /**
   * One-way switch or roundabout (M19). A roundabout that takes buildings asks first, as roads do
   * (PR #14 review); `confirmed` is the one the player said yes to.
   */
  private async commitEdit(confirmed?: Command): Promise<void> {
    const cmd = confirmed ?? this.currentCommand();
    if (!cmd || (cmd.type !== 'setOneWay' && cmd.type !== 'roundabout')) return;
    // Replies count from the click, not from after the question (P11).
    const epoch = this.epoch;
    const touch = this.game.pointerType === 'touch';
    if (
      !confirmed &&
      cmd.type === 'roundabout' &&
      (await this.askFirst(cmd, () => void this.commitEdit(cmd))) === 'asked'
    )
      return;
    const { res, live } = await this.send(cmd, epoch);
    if (res.ok) {
      this.game.audio?.play('build');
      if (cmd.type === 'roundabout') this.game.toast('Roundabout built', 'ok', 2000);
    } else {
      this.game.audio?.play('error');
      if (cmd.type === 'roundabout')
        this.game.toast(
          /roundabout/i.test(res.reason)
            ? res.reason
            : `Can't build a roundabout here: ${res.reason.charAt(0).toLowerCase()}${res.reason.slice(1)}.`,
          'bad',
          4000,
        );
    }
    if (!live) return;
    if (res.ok) {
      if (cmd.type === 'roundabout' && touch) return this.putDown();
      if (cmd.type === 'roundabout') this.ring = null;
      this.lastResult = null;
    } else this.lastResult = { seq: this.previewSeq, res };
    this.refresh();
  }

  /** `confirmed`: the command the player said yes to (P2), run as it was counted. */
  private async commitUpgrade(confirmed?: Command): Promise<void> {
    const cmd = confirmed ?? this.currentCommand();
    if (!cmd || cmd.type !== 'upgradeRoad') return;
    // Replies count from the click, not from after the question (P11).
    const epoch = this.epoch;
    if (!confirmed && (await this.askFirst(cmd, () => void this.commitUpgrade(cmd))) === 'asked') return;
    const { res, live } = await this.send(cmd, epoch);
    if (res.ok) {
      this.game.audio?.play('build');
      this.game.toast(changedTo(cmd.road), 'ok', 2000);
    } else this.game.audio?.play('error');
    if (!live) return;
    this.lastResult = res.ok ? null : { seq: this.previewSeq, res };
    this.refresh();
  }

  /**
   * Build the road being drawn. Click–click drawing keeps going from where the road ends (`chain`);
   * a drag draws one road, so the next drag starts wherever the player presses. By touch either way the
   * tool is put down once the road is built (`putDown`). A drag that can't be
   * built starts over too, with the reason in a toast (the ghost showed it red while dragging).
   *
   * The pen goes on, or is lifted, as the road is sent, not when the answer comes: a shared city takes up
   * to a second over that, and until then the next click was drawn from the old start and the next drag was
   * lost. The answer touches only what is its own, whatever has been begun since.
   */
  private async commit(chain = true, confirmed?: Command): Promise<boolean> {
    const cmd = confirmed ?? this.currentCommand();
    if (!cmd || cmd.type !== 'buildRoad') return false;
    // Replies count from the click (P11): an Escape while it was counted still ends the chain.
    const epoch = this.epoch;
    const touch = this.game.pointerType === 'touch';
    const { start: from, control, freePath: path } = this;
    const pre = confirmed ? 'fits' : await this.askFirst(cmd, () => void this.commit(chain, cmd), !chain);
    if (pre === 'asked') return false;
    // (The end carries how it was snapped, if it was.)
    const pen: SnapResult | null = chain ? { kind: 'free', ...cmd.points[cmd.points.length - 1]! } : null;
    const link: Link | null = pen && from && { from, segs: null, on: null };
    const goOn = () => {
      this.start = pen;
      this.control = null;
      this.freePath = [];
      this.freeEnd = null;
      this.links = link ? [...this.links, link] : [];
      this.queued = null;
      this.lastResult = null;
    };
    // (One that can't be built as things stand leaves a chain's pen where it is, to pick another end.)
    const moved =
      epoch === this.epoch && this.start === from && this.freePath === path && (pre === 'fits' || !chain);
    if (moved) goOn();
    // In a shared city the road is on show from now on (`ahead.ts`), so its ghost goes; and a finger moves
    // the map again at once.
    const shown = moved && pre === 'fits' && !!this.game.net;
    if (shown) {
      this.onItsWay = pen;
      this.game.renderer.ghost.showRoad(null, this.type, 'ok');
      this.game.renderer.ghost.showClear(null);
      if (touch) this.putDown();
    }
    const { res, live } = await this.send(cmd, epoch);
    // Whether the pen is where this road left it.
    const mine = live && this.start === (moved ? pen : from);
    if (this.onItsWay === pen) this.onItsWay = null;
    if (res.ok) this.game.audio?.play('build');
    else {
      this.game.audio?.play('error');
      // The ghost showed a chained road red; a dragged one, one given up on or one that stood there already
      // needs saying.
      if (!chain || !mine || shown) {
        const why = res.reason.charAt(0).toLowerCase() + res.reason.slice(1);
        this.game.toast(`Can't build that road: ${why}.`, 'bad', 3000);
      }
    }
    // Escape, a mode change or leaving the tool came first: the road is built (or refused) as sent,
    // but the chain does not come back and nothing is redrawn (P11).
    if (!live) return res.ok;
    if (res.ok && touch) {
      this.putDown();
      return true;
    }
    if (res.ok) {
      if (!moved && mine) goOn();
      if (pen) {
        // Its end is a junction now, to carry straight on from.
        Object.assign(pen, { node: undefined, seg: undefined }, this.snap(pen, null));
        if (link) {
          const { net, netState } = this.game.world;
          link.segs = res.created ?? [];
          const seg = link.segs.find((id) => netState.segments.has(id));
          const curve = seg === undefined ? null : net.curve(seg);
          link.on = curve && curve.pointAt(curve.length / 2);
          // (Taken back already: in a shared city an Undo can come in the same breath.)
          if (!curve) this.gone();
        }
      }
    } else {
      this.links = this.links.filter((l) => l !== link);
      if (chain && mine) {
        this.start = from;
        this.control = control;
        this.lastResult = { seq: this.previewSeq, res };
      }
    }
    if (!this.drawing) this.reset();
    else if (res.ok) this.game.renderer.ghost.showClear(null);
    this.refresh();
    return res.ok;
  }

  /**
   * Roads have gone: an undo or a redo, or somebody else in the city. If the last road of the chain is one,
   * the pen goes back to where it was drawn from: it stayed at the end of a road that wasn't there any
   * more, and the next click built a loose piece out in the open. A pen left on any other is lifted.
   */
  gone(): void {
    const { net, netState } = this.game.world;
    let at = this.start;
    for (let l = this.links.at(-1); l; l = this.links.at(-1)) {
      // (One still on its way isn't one of them.)
      if (!l.segs || l.segs.some((id) => netState.segments.has(id))) break;
      if (l.on && net.nearestSegment(l.on, 1.5)) break;
      this.links.pop();
      at = l.from;
    }
    if (!at) return;
    const lifted = (at.kind === 'node' || at.kind === 'segment') && !net.nearestSegment(at, 2);
    if (at === this.start && !lifted) return;
    if (this.game.question) this.game.answer(false);
    const links = this.links;
    this.reset();
    if (!lifted) {
      this.start = at;
      this.links = links;
    }
    this.refresh();
    this.game.notify();
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground) return;
    this.loose = p.alt;
    // A click elsewhere on the map while asking keeps the buildings (P2). (Not one that was on its way before the
    // question could be read: on a slow phone the finger is back by then, to draw the road again.)
    if (this.game.question) {
      if (!this.game.unread) this.game.answer(false);
      return;
    }
    if (this.asking) return;
    this.pointer = { x: p.clientX, y: p.clientY };
    this.downAt = { x: p.clientX, y: p.clientY };
    this.click = null;
    // (A finger comes down without having hovered: find the road under it first.)
    if (p.type === 'touch' && (this.mode === 'upgrade' || this.mode === 'oneway' || this.mode === 'tram'))
      this.hoverAt(p.ground);
    if (this.mode === 'upgrade') {
      this.onClick(p, () => void this.commitUpgrade());
      return;
    }
    if (this.mode === 'oneway') {
      this.onClick(p, () => void this.commitEdit());
      return;
    }
    if (this.mode === 'tram') {
      const seg = this.hoverSeg !== null ? this.game.world.netState.segments.get(this.hoverSeg) : undefined;
      // (The second click of a double click would take up the track the first one laid.)
      if (!seg || p.again) return;
      this.tramPaint = { on: !seg.tram, stroke: nextStroke(), done: new Set() };
      void this.commitTram();
      return;
    }
    if (this.mode === 'roundabout') {
      const site = this.ringSite(p.ground);
      this.ring = site;
      this.ringDrag = !!site;
      this.lastResult = null;
      this.refresh();
      return;
    }
    if (this.mode === 'free') {
      const s = this.snap(p.ground, null);
      this.freePath = [s];
      this.freeEnd = null;
      this.dragging = true;
      this.refresh();
      return;
    }
    // The second press of a double click on a start, a bend or an end is not the next one of them.
    if (this.start && p.again) return;
    if (this.mode === 'curve') {
      if (!this.start) {
        this.start = this.snap(p.ground, null);
        this.cursor = this.snap(p.ground, this.start, this.start);
        this.refresh();
      } else {
        // The bend and the end are clicks: dragged away from, a press is a pan.
        this.onPoint(p, (ground) => {
          const bend = !this.control;
          if (bend) {
            // Straight on from the start (or on the grid) where the line shown was; a road near it is no
            // place for a bend to snap to.
            const at = this.snap(ground, this.start, this.start);
            this.control = at.kind === 'angle' || at.kind === 'grid' ? { x: at.x, z: at.z } : ground;
          }
          // The end joins a road it nearly reaches, arriving from the bend (P1).
          this.cursor = this.snap(ground, null, this.control ?? this.start);
          if (!bend) void this.commit();
          this.refresh();
        });
      }
      return;
    }
    if (!this.start) {
      this.start = this.snap(p.ground, null);
      this.dragging = true;
    } else {
      // Mid-chain a press is a click, not the start of a drag: pulled away from it is a pan (P3).
      this.onPoint(p, (ground) => {
        this.cursor = this.snap(ground, this.start, this.start);
        void this.commit();
      });
    }
  }

  /**
   * Do something when the button comes up within a click's reach of where it went down. A road tool
   * keeps drag-to-draw for a first press, but anything else a press would do (finish a road, change one
   * already built) waits for the release, so a left-drag meant to pan the map builds nothing (P3).
   */
  private onClick(p: ToolPointer, run: (at: Vec2) => void, slides = false): void {
    this.click = { x: p.clientX, y: p.clientY, ground: { x: p.ground!.x, z: p.ground!.z }, run, slides };
  }

  /**
   * The next point of a road begun with a click: where the press was. One finger never moves the map here, so it may
   * also slide to the point, with the road and its price following it: let go there, that is the point. (The start
   * tapped and the end drawn to, the finger lifted off the price it had been shown, and nothing came.)
   */
  private onPoint(p: ToolPointer, run: (at: Vec2) => void): void {
    this.onClick(p, run, p.type === 'touch');
  }

  pointerMove(p: ToolPointer): void {
    // While asking about demolishing, the road stays where it was drawn (P2).
    if (this.game.question || this.asking) return;
    this.pointer = { x: p.clientX, y: p.clientY };
    this.loose = p.alt;
    if (!p.ground) return;
    if (this.mode === 'roundabout') {
      if (this.ringDrag && this.ring) {
        // Dragging out from the middle draws the ring at that size; a click's few pixels of jitter
        // never set one (P5).
        const moved = this.downAt ? Math.hypot(p.clientX - this.downAt.x, p.clientY - this.downAt.y) : 0;
        const d = Math.hypot(p.ground.x - this.ring.centre.x, p.ground.z - this.ring.centre.z);
        const radius =
          moved > clickSlop(p.type) && d > 8
            ? Math.round(Math.min(JUNCTION.maxRadius, Math.max(JUNCTION.miniRadius, d)))
            : undefined;
        if (radius !== this.ring.radius) {
          this.ring = { ...this.ring, ...(radius !== undefined ? { radius } : {}) };
          if (radius === undefined) delete this.ring.radius;
          this.lastResult = null;
        }
      } else {
        const site = this.ringSite(p.ground);
        const same =
          site &&
          this.ring &&
          site.node === this.ring.node &&
          site.at?.x === this.ring.at?.x &&
          site.at?.z === this.ring.at?.z;
        if (!same) {
          this.ring = site;
          this.lastResult = null;
        }
      }
      this.refresh();
      return;
    }
    if (this.mode === 'upgrade' || this.mode === 'oneway' || this.mode === 'tram') {
      const tram = this.mode === 'tram';
      if (this.hoverAt(p.ground)) {
        const id = this.hoverSeg;
        const seg = id !== null ? this.game.world.netState.segments.get(id) : undefined;
        // Dragging lays (or takes up) track on every road passed that still needs it.
        if (
          tram &&
          this.tramPaint &&
          seg &&
          !this.tramPaint.done.has(seg.id) &&
          !!seg.tram !== this.tramPaint.on
        )
          void this.commitTram();
      }
      this.refresh();
      return;
    }
    if (this.mode === 'free' && this.dragging) {
      const last = this.freePath[this.freePath.length - 1]!;
      if (Math.hypot(p.ground.x - last.x, p.ground.z - last.z) >= 6)
        this.freePath.push({ x: p.ground.x, z: p.ground.z });
      // The end snaps while drawing, so a join shows before the button comes up (PR #14 review).
      this.freeEnd = this.snapFreeEnd(p.ground);
      this.cursor = this.freeEnd;
      this.refresh();
      return;
    }
    const from = this.mode === 'curve' && this.control ? null : this.start;
    this.cursor = this.snap(
      p.ground,
      from,
      this.mode === 'curve' && this.control ? this.control : this.start,
    );
    this.refresh();
  }

  /** Upgrade, one-way and tram modes: the road under the pointer; true when that has changed. */
  private hoverAt(ground: Vec2): boolean {
    const net = this.game.world.net;
    const tram = this.mode === 'tram';
    const hit = net.nearestSegment(ground, 14, (id) =>
      tram ? !!ROAD_TYPES[net.segment(id).type].tram : ROAD_TYPES[net.segment(id).type].buildable,
    );
    const id = hit ? hit.seg : null;
    if (id === this.hoverSeg) return false;
    this.hoverSeg = id;
    this.lastResult = null;
    return true;
  }

  /** Where a free-form road let go at `p` ends: where it began, if it has come round to there, or where it snaps. */
  private snapFreeEnd(p: Vec2): SnapResult {
    const start = this.freePath[0]!;
    const far = (q: Vec2) => Math.hypot(q.x - start.x, q.z - start.z);
    const reach = SNAP.node * this.snapScale();
    // (Round: it has been further off than the tightest bend and back, and isn't just a short road.)
    const round = Math.max(2 * ROAD_RULES.minRadius, 2 * reach);
    if (!this.loose && far(p) <= reach && this.freePath.some((q) => far(q) > round))
      return { x: start.x, z: start.z, kind: 'node' };
    return this.snap(p, null, this.freeArriving(p));
  }

  /**
   * Which way a free-form road arrives at `end`: from a point at least 15 m back along it (the last
   * point drawn can be the end itself, and a road drawn alongside another would seem to meet it
   * square on).
   */
  private freeArriving(end: Vec2): Vec2 | null {
    for (let i = this.freePath.length - 1; i >= 0; i--) {
      const q = this.freePath[i]!;
      if (Math.hypot(q.x - end.x, q.z - end.z) >= 15) return q;
    }
    return this.freePath[0] ?? null;
  }

  /**
   * A second finger came down (PR #14 review): the press began a pinch, so a click it was waiting
   * to make goes, and so does anything it started (a dragged road, ring or stroke of track). A
   * chain's start from an earlier click stays.
   */
  pointerCancel(): void {
    this.click = null;
    this.tramPaint = null;
    if (this.ringDrag) {
      this.ringDrag = false;
      this.ring = null;
      this.lastResult = null;
    }
    if (this.dragging) this.reset();
    this.refresh();
  }

  pointerUp(p: ToolPointer): void {
    if (p.button !== 0) return;
    this.pointer = { x: p.clientX, y: p.clientY };
    const c = this.click;
    this.click = null;
    if (c) {
      if (Math.hypot(p.clientX - c.x, p.clientY - c.y) <= clickSlop(p.type)) c.run(c.ground);
      else if (c.slides) {
        // (Let go over the sky or the edge of the screen: where the road last followed it to.)
        const at = p.ground ?? this.cursor;
        if (at) c.run({ x: at.x, z: at.z });
      }
      return;
    }
    if (this.tramPaint) {
      this.tramPaint = null;
      this.refresh();
      return;
    }
    if (this.mode === 'roundabout' && this.ringDrag) {
      this.ringDrag = false;
      void this.commitEdit();
      return;
    }
    if (this.mode === 'free' && this.dragging) {
      this.dragging = false;
      // Built to the end the ghost showed (PR #14 review); snapped here if the pointer never moved.
      this.loose = p.alt;
      this.freeEnd ??= p.ground ? this.snapFreeEnd(p.ground) : null;
      // (A stroke let go can't be carried on: refused or turned down it goes, as a dragged road does.)
      void this.commit(false);
      return;
    }
    if (this.mode === 'straight' && this.dragging) {
      this.dragging = false;
      const moved = this.downAt ? Math.hypot(p.clientX - this.downAt.x, p.clientY - this.downAt.y) : 0;
      if (moved > Math.max(8, clickSlop(p.type))) void this.commit(false);
      else if (p.type === 'touch') {
        // A start tapped: marked where it is, and what to do next (a mouse shows both as it moves).
        this.cursor = this.start;
        this.refresh();
      }
    }
  }

  key(e: KeyboardEvent): boolean {
    if (this.mode === 'roundabout' && (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
      this.stepRing(e.code === 'BracketRight' ? 1 : -1);
      return true;
    }
    if (e.code === 'KeyG' && !e.shiftKey) {
      this.grid = !this.grid;
      // (The ghost goes to the grid, or off it, now: a click would build there.)
      this.game.tools.nudge();
      this.game.notify();
      return true;
    }
    if (e.code === 'Tab') {
      this.mode = MODES[(MODES.indexOf(this.mode) + 1) % MODES.length]!;
      this.game.tools.dragging();
      this.abandon();
      this.game.notify();
      return true;
    }
    if (e.code === 'KeyO' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this.oneWay = !this.oneWay;
      this.refresh();
      this.game.notify();
      return true;
    }
    return false;
  }

  setType(t: RoadTypeId): void {
    // The question was about the road as it was (P2).
    if (this.game.question) this.game.answer(false);
    this.type = t;
    // Picked from the row left open after a road was built by touch: the tool is in hand again.
    if (this.game.tools.active !== this) this.game.tools.use('road');
    this.refresh();
    this.game.notify();
  }

  setMode(m: RoadMode): void {
    this.mode = m;
    // Which of the two has the drag (`usesLeftDrag`); and a mode picked from the row left open takes the tool up.
    if (this.game.tools.active !== this) this.game.tools.use('road');
    else this.game.tools.dragging();
    this.abandon();
    this.refresh();
    this.game.notify();
  }
}
