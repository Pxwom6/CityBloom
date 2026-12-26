import { BEACH } from '../data/waterLife';
import { GRID_CELL, GRID_RES } from '../data/world';
import type { Game } from '../game';
import type { Command } from '../sim/commands';
import type { Vec2 } from '../sim/geom';
import { cellsNearPath } from '../sim/systems/districts';
import { builtUpon, sandyAt } from '../sim/systems/waterLeisure';
import { DragPath, nextStroke, thinned } from './strokes';
import type { Tool, ToolPointer, ToolQuestion } from './tool';

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const plots = (n: number) => `${n} stretch${n === 1 ? '' : 'es'} of sand`;

/**
 * The beach brush (City Life, feature 4): sand painted along a shore, or taken up again. While it is out,
 * every cell a beach could go on is marked, and those under the brush light up with their price. By mouse a
 * drag paints as it goes, one step to undo; by touch the stroke is drawn first, then priced and asked about,
 * so nothing is spent without a yes.
 */
export class BeachTool implements Tool {
  readonly id = 'beach';
  readonly usesLeftDrag = true;
  readonly brush = 'drag';
  /** Laying sand, or taking it up. */
  mode: 'paint' | 'take' = 'paint';
  radius = 32;
  private painting = false;
  private last: Vec2 | null = null;
  private stroke = 0;
  /** Where the mouse went down with nothing to change under it: said why if the whole drag changes nothing. */
  private idle: Vec2 | null = null;
  /** By mouse, the drag on its way to the city, and how many of its commands haven't been answered. */
  private readonly drag: DragPath;
  private sent = 0;
  /** This drag's bill, and the last refusal. */
  private spent = 0;
  private laid = 0;
  private pointer: ToolPointer | null = null;
  /** A finger's stroke, gathered until it lifts, and the question it put. */
  private path: Vec2[] | null = null;
  private asked: ToolQuestion | null = null;
  /** Counts strokes and the times the tool is left: an answer worked out for an earlier one is stale. */
  private seq = 0;
  /** Every cell a beach could go on, worked out as the tool is picked up and when the ground moves. */
  private sandy: { key: string; cells: Set<number> } | null = null;
  private held = 0;

  constructor(private game: Game) {
    this.drag = new DragPath(
      () => !!game.net,
      (points) => this.paint(points),
    );
  }

  activate(): void {
    this.show([]);
  }

  deactivate(): void {
    this.dropQuestion();
    this.stop();
    this.pointer = null;
    this.held++;
    this.game.renderer.life.water.showBrush(null);
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    if (this.asked && this.game.question === this.asked) {
      this.game.answer(false);
      return true;
    }
    const was = this.painting;
    this.stop();
    this.show([]);
    return was;
  }

  /** A second finger came down: the stroke was the start of a pinch, so nothing is painted. */
  pointerCancel(): void {
    this.stop();
    this.show([]);
  }

  setMode(m: 'paint' | 'take'): void {
    this.dropQuestion();
    this.drag.flush();
    this.mode = m;
    this.game.notify();
    if (this.pointer && this.pointer.type !== 'touch' && this.game.tools.active === this)
      this.pointerMove(this.pointer);
    else this.show([]);
  }

  private stop(): void {
    this.painting = false;
    this.path = null;
    this.idle = null;
    this.drag.end();
  }

  private dropQuestion(): void {
    this.seq++;
    if (this.asked && this.game.question === this.asked) {
      this.game.question = null;
      this.game.notify();
    }
    this.asked = null;
  }

  private sands(): Set<number> {
    const w = this.game.world;
    const key = `${w.terrainVersion}`;
    if (this.sandy?.key !== key) {
      const cells = new Set<number>();
      const h = (x: number, z: number) => w.heightAt(x, z);
      for (let k = 0; k < GRID_RES * GRID_RES; k++) if (sandyAt(h, k)) cells.add(k);
      this.sandy = { key, cells };
      // The marks on the ground are worked out again with it.
      this.game.renderer.life.water.showBrush(null);
    }
    return this.sandy.cells;
  }

  /** The cells a stroke would change: sand without a beach, or beach. */
  private take(points: Vec2[]): number[] {
    const sands = this.sands();
    const w = this.game.world;
    const { beach } = w;
    const on = this.mode === 'paint';
    return cellsNearPath(points, this.radius).filter((k) =>
      on ? sands.has(k) && !beach?.[k] && !builtUpon(w, k) : beach?.[k],
    );
  }

  private show(points: Vec2[]): number {
    const cells = points.length ? this.take(points) : [];
    this.sands();
    this.game.renderer.life.water.showBrush({ cells: new Set(cells), on: this.mode === 'paint' });
    return cells.length;
  }

  private command(points: Vec2[]): Command {
    return {
      type: 'paintBeach',
      on: this.mode === 'paint',
      area: { kind: 'brush', points, radius: this.radius },
      stroke: this.stroke,
    };
  }

  /** Paint along a line. Returns the commands it took. */
  private paint(points: Vec2[]): number {
    // (Nothing there to change: the drag is off the sand, which is no mistake.)
    if (!this.take(points).length) return 0;
    this.idle = null;
    const held = this.held;
    this.sent++;
    void this.game.act(this.command(points)).then((r) => {
      this.sent--;
      if (r.ok) {
        this.spent += r.cost;
        this.laid += (r.info?.cells as number) ?? 0;
        this.game.audio?.play(this.mode === 'paint' ? 'zone' : 'bulldoze');
        if (!this.painting && !this.sent && held === this.held) this.bill();
      } else if (r.reason !== 'Already a beach' && r.reason !== 'No beach here') {
        this.game.audio?.play('error');
        this.game.toast(r.reason, 'bad', 2500);
        this.drag.drop();
        this.stop();
      }
      if (held === this.held && this.pointer) this.hint(this.pointer);
    });
    return 1;
  }

  /** What a drag came to, once it is over. */
  private bill(): void {
    if (this.laid <= 0) return;
    this.game.toast(
      this.mode === 'paint'
        ? `Beach laid: ${plots(this.laid)}, ${money(this.spent)}`
        : `Beach taken up: ${plots(this.laid)}`,
      'ok',
      2500,
    );
    this.laid = this.spent = 0;
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground) return;
    this.dropQuestion();
    this.pointer = p;
    const at = { x: p.ground.x, z: p.ground.z };
    this.stroke = nextStroke();
    this.spent = this.laid = 0;
    this.painting = true;
    this.last = at;
    if (p.type === 'touch') {
      this.path = [at];
      this.pointerMove(p);
      return;
    }
    this.idle = at;
    this.drag.start(at);
  }

  pointerMove(p: ToolPointer): void {
    this.pointer = p;
    const g = p.ground;
    this.game.renderer.ghost.showBrush(g, this.radius, this.mode === 'paint' ? '#ffd766' : '#e8654f');
    if (!g) {
      this.show([]);
      return;
    }
    const at = { x: g.x, z: g.z };
    if (this.painting && this.last && Math.hypot(at.x - this.last.x, at.z - this.last.z) >= this.radius / 4) {
      if (this.path) this.path = thinned([...this.path, at]);
      else this.drag.to(at);
      this.last = at;
    }
    this.hint(p);
  }

  pointerUp(): void {
    if (!this.painting) return;
    const path = this.path;
    this.drag.flush();
    const idle = this.idle;
    this.stop();
    if (path) void this.ask(path);
    else if (idle) this.refuse([idle]);
    else if (!this.sent) this.bill();
  }

  /** What the brush would do here, or why it can't: said beside the pointer. */
  private hint(p: ToolPointer): void {
    if (!p.ground) return;
    const at = { x: p.ground.x, z: p.ground.z };
    const points = this.path ?? [at];
    const n = this.show(points);
    const size = this.path ? '' : ` · brush ${this.radius} m ([ ])`;
    if (n) {
      this.game.setHint({
        x: p.clientX,
        y: p.clientY,
        text:
          this.mode === 'paint'
            ? `Beach here: ${money(n * BEACH.cost)}${size}`
            : `Take up ${plots(n)}${size}`,
        tone: 'ok',
      });
      return;
    }
    this.game.setHint({
      x: p.clientX,
      y: p.clientY,
      text: this.why(at),
      tone: this.game.world.beach?.[cellAt(at)] && this.mode === 'paint' ? 'info' : 'bad',
    });
  }

  /** Why nothing under the brush would change, in the sim's own words. */
  private why(at: Vec2): string {
    const w = this.game.world;
    if (this.mode === 'take') return 'No beach here to take up';
    if (cellsNearPath([at], this.radius).some((k) => w.beach?.[k])) return 'Already a beach';
    return this.reasons.get(cellAt(at)) ?? this.askWhy(at);
  }

  private reasons = new Map<number, string>();
  private askWhy(at: Vec2): string {
    const k = cellAt(at);
    this.reasons.set(k, 'No sand here');
    if (this.reasons.size > 400) this.reasons.clear();
    void this.game.client.preview(this.command([at])).then((r) => {
      if (r.ok) return;
      this.reasons.set(k, r.reason);
      const p = this.pointer;
      if (p?.ground && cellAt(p.ground) === k && this.game.tools.activeId === 'beach' && !this.asked)
        this.hint(p);
    });
    return 'No sand here';
  }

  /** Nothing to paint where the mouse went down, nor along the drag: say why, out loud. */
  private refuse(points: Vec2[]): void {
    void this.game.client.preview(this.command(points)).then((r) => {
      if (r.ok) return;
      this.game.audio?.play('error');
      this.game.toast(r.reason, 'bad', 2500);
    });
  }

  /** A finger lifted: price the stroke it drew, and lay it if the player says yes. */
  private async ask(path: Vec2[]): Promise<void> {
    const cmd = this.command(path);
    const seq = this.seq;
    const pre = await this.game.client.preview(cmd);
    if (seq !== this.seq) return;
    this.game.setHint(null);
    if (!pre.ok) {
      this.game.audio?.play('error');
      this.game.toast(pre.reason, 'bad', 3000);
      this.show([]);
      return;
    }
    this.show(path);
    const n = (pre.info?.cells as number) ?? 0;
    const at = this.pointer ?? { clientX: innerWidth / 2, clientY: innerHeight / 2 };
    const paint = this.mode === 'paint';
    const q: ToolQuestion = {
      x: at.clientX,
      y: at.clientY,
      text: paint ? `Lay ${plots(n)} for ${money(pre.cost)}?` : `Take up ${plots(n)}? Nothing is paid back.`,
      yes: paint ? 'Lay it' : 'Take it up',
      no: 'Cancel',
      danger: !paint,
      about: path,
      onYes: () => {
        this.asked = null;
        void this.game.act(cmd).then((r) => {
          this.game.audio?.play(r.ok ? 'zone' : 'error');
          if (r.ok) {
            this.spent = r.cost;
            this.laid = (r.info?.cells as number) ?? 0;
            this.bill();
          } else this.game.toast(r.reason, 'bad', 3000);
          if (this.game.tools.activeId === 'beach') this.clear();
        });
      },
      onNo: () => {
        this.asked = null;
        this.clear();
      },
    };
    this.asked = q;
    this.game.ask(q);
  }

  /** Put a finished stroke's marks away. */
  private clear(): void {
    this.show([]);
    this.game.renderer.ghost.showBrush(null, 1);
  }

  setRadius(m: number): void {
    this.drag.flush();
    this.radius = Math.max(BEACH.brush.min, Math.min(BEACH.brush.max, m));
    this.game.notify();
    if (this.pointer && this.pointer.type !== 'touch') this.pointerMove(this.pointer);
  }

  key(e: KeyboardEvent): boolean {
    if (e.code === 'BracketLeft') this.setRadius(this.radius - 8);
    else if (e.code === 'BracketRight') this.setRadius(this.radius + 8);
    else if (e.code === 'Tab') this.setMode(this.mode === 'paint' ? 'take' : 'paint');
    else return false;
    return true;
  }
}

function cellAt(p: Vec2): number {
  const i = Math.max(0, Math.min(GRID_RES - 1, Math.floor(p.x / GRID_CELL)));
  const j = Math.max(0, Math.min(GRID_RES - 1, Math.floor(p.z / GRID_CELL)));
  return j * GRID_RES + i;
}
