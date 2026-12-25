import { zonedDef } from '../data/buildings';
import { CELL, ROWS, ZONE_LETTERS, ZONE_NONE, type ZoneCode, type ZoneLetter } from '../data/zones';
import { dist, type Vec2 } from '../sim/geom';
import { keyBlock, keyIdx, type Network, type ZoneBlock } from '../sim/world/network';
import type { Game } from '../game';
import type { CommandResult } from '../sim/commands';
import { DragPath, STROKE_MOST, nextStroke } from './strokes';
import type { Tool, ToolPointer } from './tool';

const BRUSH_COLOURS: Record<ZoneLetter | 'none', string> = {
  R: '#58c27d',
  C: '#4d9bf5',
  I: '#f3b93a',
  none: '#ffffff',
};

/** The radius of the thin brush that paints cell by cell: a cell the line goes through, and none beside it. */
const THIN = CELL / 2 + 1;

/** The point of a line nearest to `p`. */
function nearestOn(line: readonly Vec2[], p: Vec2): Vec2 {
  let best = line[0]!;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const [dx, dz] = [line[i + 1]!.x - a.x, line[i + 1]!.z - a.z];
    const l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
    const q = { x: a.x + t * dx, z: a.z + t * dz };
    if (dist(q, p) < dist(best, p)) best = q;
  }
  return best;
}

/**
 * What a stroke needs painted besides for what it covers to grow (phase 6 end). Lots grow only from the row of cells
 * against the kerb, so a stroke painted a little way off a road (as a finger does, beside the street rather than on it,
 * or down the middle of a block) zoned the rows behind and left paint that never grew. For every column of cells the
 * stroke covers without its front, here are the cells between: as lines for a thin brush (`THIN`).
 *
 * A stroke that only just reaches the back of the next street's lots, with a street nearer to it, zones nothing in front
 * of them, and a column whose front has another zone, or a building, is left as it is. `done`: the columns seen to
 * already in this stroke.
 *
 * A stroke of Dezone leaves the front as it is (lots may be meant to be kept, only shallower), but for a front it makes
 * too shallow for the smallest lot: a row of homes by itself was paint that never grew.
 */
export function kerbLines(
  net: Network,
  line: readonly Vec2[],
  radius: number,
  zone: ZoneLetter | 'none',
  done: Set<number>,
): Vec2[][] {
  const { blocks, segments } = net.st;
  const code = zone === 'none' ? ZONE_NONE : ZONE_LETTERS[zone];
  const open = (b: ZoneBlock, i: number) => !!b.valid[i] && !b.bld[i];
  /** The rows the stroke covers of each column, the nearest to the kerb and how many. */
  const cols = new Map<number, { front: number; rows: number }>();
  for (const k of net.cellsNearPath([...line], radius)) {
    const i = keyIdx(k);
    if (!open(blocks.get(keyBlock(k))!, i)) continue;
    const row = i % ROWS;
    const c = cols.get(k - row);
    cols.set(k - row, { front: Math.min(row, c?.front ?? ROWS), rows: (c?.rows ?? 0) + 1 });
  }
  /** Is no street nearer to the stroke than this column's (give or take a cell)? */
  const nearest = (b: ZoneBlock, kerb: Vec2) => {
    const p = nearestOn(line, kerb);
    const hit = net.nearestSegment(p, radius + ROWS * CELL + 12, (id) => {
      const s = segments.get(id)!;
      return !!s.left || !!s.right;
    });
    return !hit || net.curve(b.seg).project(p).d <= hit.d + CELL;
  };
  const out: Vec2[][] = [];
  let last = NaN;
  for (const [k, { front, rows }] of [...cols].sort((a, b) => a[0] - b[0])) {
    if (!front || done.has(k)) continue;
    const b = blocks.get(keyBlock(k))!;
    const at = (row: number) => net.cellCenter(b.id, keyIdx(k) + row);
    const before = Array.from({ length: front }, (_, row) => keyIdx(k) + row);
    const now = b.zone[keyIdx(k)] as ZoneCode;
    const own = code || now;
    if (before.some((i) => !open(b, i) || (b.zone[i] !== ZONE_NONE && b.zone[i] !== own))) continue;
    if (!code && (!now || front >= zonedDef(now, 0, 0, 1).d)) continue;
    if (rows < 2 && !nearest(b, at(0))) continue;
    done.add(k);
    if (before.every((i) => b.zone[i] === code)) continue;
    // Up the column and back, and on to the next one along the kerb.
    const up = front > 1 ? [at(0), at(front - 1), at(0)] : [at(0)];
    const on = out[out.length - 1];
    if (on && k === last + ROWS && on.length + up.length <= STROKE_MOST) on.push(...up);
    else out.push(up);
    last = k;
  }
  return out;
}

/**
 * Zone painting with a round brush along the drag path; shift-click fills both sides of a road.
 * Only empty, valid cells change. Each drag is one undo step.
 */
export class ZoneTool implements Tool {
  readonly id = 'zone';
  readonly usesLeftDrag = true;
  readonly brush = 'drag';
  zone: ZoneLetter | 'none' = 'R';
  radius = 24;
  private painting = false;
  private last: Vec2 | null = null;
  private stroke = 0;
  private readonly path: DragPath;
  /** The columns of cells whose front this stroke has painted (`kerbLines`). */
  private kerbs = new Set<number>();
  /** The stroke whose refusal has been shown (a drag paints every few metres: say it once). */
  private told = 0;

  constructor(private game: Game) {
    this.path = new DragPath(
      () => !!game.net,
      (points) => this.paint(points),
    );
  }

  activate(): void {
    this.game.renderer.zones.setGridVisible(true);
    // Zone paint shows while painting, over a data map too (see `OverlayController.set`).
    this.game.renderer.zones.group.visible = true;
  }

  deactivate(): void {
    this.stop();
    this.game.renderer.zones.setGridVisible(false);
    this.game.renderer.zones.group.visible = !this.game.overlay.active;
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    const was = this.painting;
    this.stop();
    return was;
  }

  private stop(): void {
    this.painting = false;
    this.path.end();
  }

  /** Paint along a line, with the cells between it and the kerb (`kerbLines`). Returns the commands that took. */
  private paint(points: Vec2[]): number {
    const { zone, stroke } = this;
    const send = (line: Vec2[], radius: number) =>
      this.game.dispatch({ type: 'zone', zone, area: { kind: 'brush', points: line, radius }, stroke });
    void send(points, this.radius).then((r) => this.report(r, stroke));
    const kerbs = kerbLines(this.game.world.net, points, this.radius, zone, this.kerbs);
    for (const line of kerbs) void send(line, THIN);
    return 1 + kerbs.length;
  }

  /**
   * Say why a brush painted nothing, or only part (M40: fallout closes ground to building, and the
   * sim's words give the years left), once for a drag; a click on a road (`stroke` 0) says it each time.
   */
  private report(r: CommandResult, stroke: number): void {
    if (stroke !== 0 && this.told === stroke) return;
    const closed = r.ok ? (r.info?.closed as number | undefined) : 0;
    if (r.ok && !closed) return;
    const why = r.ok ? (r.info?.closedWhy as string | undefined) : r.reason;
    if (!why) return;
    if (stroke !== 0) this.told = stroke;
    this.game.audio?.play('error');
    this.game.toast(r.ok ? `Part of this ground is closed and was left unpainted. ${why}` : why, 'bad', 5000);
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground) return;
    if (p.shift) {
      const hit = this.game.world.net.nearestSegment(p.ground, 20);
      if (hit)
        void this.game
          .dispatch({ type: 'zone', zone: this.zone, area: { kind: 'segment', id: hit.seg } })
          .then((r) => this.report(r, 0));
      return;
    }
    this.path.end();
    this.painting = true;
    this.kerbs.clear();
    this.stroke = nextStroke();
    this.last = { x: p.ground.x, z: p.ground.z };
    this.path.start(this.last);
    this.game.audio?.play('zone');
  }

  pointerMove(p: ToolPointer): void {
    const g = this.game.renderer.ghost;
    g.showBrush(p.ground, this.radius, BRUSH_COLOURS[this.zone]);
    const name =
      this.zone === 'none'
        ? 'Dezone'
        : `${{ R: 'Residential', C: 'Commercial', I: 'Industrial' }[this.zone]} zone`;
    this.game.setHint({
      x: p.clientX,
      y: p.clientY,
      text: `${name} · brush ${this.radius} m ([ ]) · shift-click fills a road`,
      tone: 'info',
    });
    if (!this.painting || !p.ground || !this.last) return;
    if (Math.hypot(p.ground.x - this.last.x, p.ground.z - this.last.z) < this.radius / 3) return;
    this.last = { x: p.ground.x, z: p.ground.z };
    this.path.to(this.last);
  }

  pointerUp(p?: ToolPointer): void {
    this.stop();
    // A finger that has lifted is nowhere: its brush and what it said go with it.
    if (p?.type !== 'touch') return;
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  /** The press was taken over (a pinch, a system gesture): no further. */
  pointerCancel(): void {
    this.stop();
  }

  key(e: KeyboardEvent): boolean {
    this.path.flush();
    if (e.code === 'BracketLeft') this.radius = Math.max(8, this.radius - 8);
    else if (e.code === 'BracketRight') this.radius = Math.min(96, this.radius + 8);
    else return false;
    this.game.notify();
    return true;
  }

  setZone(z: ZoneLetter | 'none'): void {
    this.path.flush();
    this.zone = z;
    this.game.notify();
  }
}
