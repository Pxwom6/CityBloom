import { TERRAFORM, TERRAFORM_MODES, type TerraformMode } from '../data/terraform';
import { SHORE_HEIGHT } from '../data/world';
import type { Command, CommandResult } from '../sim/commands';
import type { Vec2 } from '../sim/geom';
import type { Game } from '../game';
import { ROOM_GAP_MS, nextStroke, thinned } from './strokes';
import type { Tool, ToolPointer, ToolQuestion } from './tool';

const COLOUR: Record<TerraformMode, string> = {
  raise: '#f0c36a',
  lower: '#8fb8e8',
  level: '#ffffff',
  smooth: '#a8e0a0',
};

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/**
 * Terraforming (M24): raise, lower, level or smooth the ground with a round brush. Holding the
 * button keeps working the ground under it; a drag is one undo step. The level tool flattens to
 * the height where the drag began. The hint shows what a pass costs, or why the ground won't move.
 */
export class TerrainTool implements Tool {
  readonly id = 'terrain';
  readonly usesLeftDrag = true;
  readonly brush = 'drag';
  mode: TerraformMode = 'raise';
  radius: number = TERRAFORM.radius.initial;
  private painting = false;
  private at: Vec2 | null = null;
  private last: Vec2 | null = null;
  private level = 0;
  private stroke = 0;
  private busy = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Spent this drag, and the last refusal (shown in the hint). */
  private spent = 0;
  private note: string | null = null;
  private preview: { key: string; text: string; bad: boolean } | null = null;
  private previewing = false;
  private lastSound = 0;
  private pointer: ToolPointer | null = null;
  /**
   * By touch (M49) a stroke is gathered, not dug as the finger goes: its path is shown, then priced
   * and asked about when the finger lifts, so nothing is spent without a yes.
   */
  private path: Vec2[] | null = null;
  /** The question a finger's stroke put (its price), while it is open. */
  private asked: ToolQuestion | null = null;
  /** Counts the strokes and the times the tool is left: a price worked out for an earlier one asks nothing. */
  private seq = 0;

  constructor(private game: Game) {}

  activate(): void {
    this.note = null;
  }

  /** Take back the question a stroke put: the tool was left, or another stroke begun. */
  private dropQuestion(): void {
    this.seq++;
    if (this.asked && this.game.question === this.asked) {
      this.game.question = null;
      this.game.notify();
    }
    this.asked = null;
  }

  deactivate(): void {
    this.dropQuestion();
    this.stop();
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    const was = this.painting;
    this.stop();
    this.path = null;
    return was;
  }

  /** A second finger came down: the stroke was the start of a pinch, so nothing is dug (M49). */
  pointerCancel(): void {
    this.stop();
    this.path = null;
  }

  setMode(m: TerraformMode): void {
    this.mode = m;
    this.preview = null;
    this.game.notify();
    if (this.pointer && this.game.tools.active === this) this.pointerMove(this.pointer);
  }

  private stop(): void {
    this.painting = false;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private command(points: Vec2[]): Command {
    return {
      type: 'terraform',
      mode: this.mode,
      points,
      radius: this.radius,
      ...(this.mode === 'level' ? { level: this.level } : {}),
      stroke: this.stroke,
    };
  }

  private apply(points: Vec2[]): void {
    if (this.busy) return;
    this.busy = true;
    const sent = performance.now();
    void this.game.dispatch(this.command(points)).then((r: CommandResult) => {
      const now = performance.now();
      // (A room that answers at once still takes only so many passes a second.)
      const wait = this.game.net ? sent + ROOM_GAP_MS - now : 0;
      if (wait > 0) setTimeout(() => (this.busy = false), wait);
      else this.busy = false;
      if (r.ok) {
        this.spent += r.cost;
        this.note = null;
        if (now - this.lastSound > 260) {
          this.game.audio?.play('earth');
          this.lastSound = now;
        }
      } else {
        this.note = r.reason;
        if (r.reason === 'Not enough money') {
          this.stop();
          this.game.toast('Not enough money to move more earth', 'bad');
          this.game.audio?.play('error');
        }
      }
      if (this.pointer) this.showHint(this.pointer);
    });
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground) return;
    this.dropQuestion();
    const at = { x: p.ground.x, z: p.ground.z };
    this.stroke = nextStroke();
    this.level = Math.max(SHORE_HEIGHT + 0.1, this.game.world.heightAt(at.x, at.z));
    this.painting = true;
    this.spent = 0;
    this.note = null;
    this.at = at;
    this.last = at;
    if (p.type === 'touch') {
      this.path = [at];
      this.showHint(p);
      return;
    }
    this.apply([at]);
    // Holding still keeps working the ground under the brush.
    this.timer = setInterval(() => {
      if (this.painting && this.at && !this.busy) {
        this.apply([this.at]);
        this.last = this.at;
      }
    }, 160);
  }

  pointerMove(p: ToolPointer): void {
    this.pointer = p;
    this.at = p.ground ? { x: p.ground.x, z: p.ground.z } : null;
    this.game.renderer.ghost.showBrush(p.ground, this.radius, COLOUR[this.mode]);
    if (this.path && this.painting && this.at && this.last) {
      if (Math.hypot(this.at.x - this.last.x, this.at.z - this.last.z) >= this.radius / 4) {
        this.path = thinned([...this.path, this.at]);
        this.last = this.at;
      }
      this.showHint(p);
      return;
    }
    if (this.painting && this.at && this.last && !this.busy) {
      if (Math.hypot(this.at.x - this.last.x, this.at.z - this.last.z) >= this.radius / 4) {
        this.apply([this.last, this.at]);
        this.last = this.at;
      }
    }
    if (!this.painting) this.requestPreview();
    this.showHint(p);
  }

  pointerUp(): void {
    if (!this.painting) return;
    this.stop();
    if (this.path) {
      const path = this.path;
      this.path = null;
      void this.askStroke(path);
      return;
    }
    if (this.spent > 0) this.game.toast(`Landscaping: ${money(this.spent)}`, 'info', 2000);
  }

  /** A finger lifted (M49): price the stroke it drew, and dig it if the player says yes. */
  private async askStroke(path: Vec2[]): Promise<void> {
    const cmd = this.command(path);
    const seq = this.seq;
    const pre = await this.game.client.preview(cmd);
    if (seq !== this.seq) return;
    if (!pre.ok) {
      this.game.audio?.play('error');
      this.game.toast(pre.reason, 'bad', 3000);
      return;
    }
    const name = TERRAFORM_MODES.find((m) => m.id === this.mode)!.name;
    const at = this.pointer ?? { clientX: innerWidth / 2, clientY: innerHeight / 2 };
    const q: ToolQuestion = {
      x: at.clientX,
      y: at.clientY,
      text: `${name}: this stroke costs ${money(pre.cost)}.`,
      yes: 'Do it',
      no: 'Cancel',
      about: path,
      onYes: () => {
        this.asked = null;
        void this.game.dispatch(cmd).then((r) => {
          if (r.ok) {
            this.game.audio?.play('earth');
            this.game.toast(`Landscaping: ${money(r.cost)}`, 'info', 2000);
          } else {
            this.game.audio?.play('error');
            this.game.toast(r.reason, 'bad', 3000);
          }
        });
      },
      onNo: () => {
        this.asked = null;
      },
    };
    this.asked = q;
    this.game.ask(q);
  }

  /** What one pass here would cost, or why the ground won't move (asked of the sim, throttled). */
  private requestPreview(): void {
    if (!this.at || this.previewing) return;
    const level = Math.max(SHORE_HEIGHT + 0.1, this.game.world.heightAt(this.at.x, this.at.z));
    const key = `${this.mode}|${this.radius}|${Math.round(this.at.x / 8)}|${Math.round(this.at.z / 8)}`;
    if (this.preview?.key === key) return;
    this.previewing = true;
    const cmd: Command = {
      type: 'terraform',
      mode: this.mode,
      points: [this.at],
      radius: this.radius,
      ...(this.mode === 'level' ? { level } : {}),
    };
    void this.game.client.preview(cmd).then((r) => {
      this.previewing = false;
      // Levelling at the height under the cursor changes nothing there; the first pass of a drag
      // is what counts, so a level preview only says what holds the ground.
      const text = r.ok
        ? this.mode === 'level'
          ? 'Drag to flatten to the height where you start'
          : `about ${money(r.cost)} a pass`
        : r.reason === 'Already level'
          ? 'Drag to flatten to the height where you start'
          : r.reason;
      this.preview = { key, text, bad: !r.ok && r.reason !== 'Already level' };
      if (this.pointer && !this.painting) this.showHint(this.pointer);
      if (this.pointer && !this.painting) this.requestPreview();
    });
  }

  private showHint(p: ToolPointer): void {
    const name = TERRAFORM_MODES.find((m) => m.id === this.mode)!.name;
    let text: string;
    let tone: 'info' | 'bad' = 'info';
    if (this.painting && this.path) {
      text = `${name} · lift your finger to see the price`;
    } else if (this.painting) {
      const what = this.mode === 'level' ? `Levelling to ${this.level.toFixed(1)} m` : name;
      text = `${what} · ${money(this.spent)} so far`;
      if (this.note) {
        text += ` · ${this.note}`;
        tone = 'bad';
      }
    } else {
      text = `${name} · brush ${this.radius} m ([ ]) · Tab: next tool`;
      if (this.preview) {
        text += ` · ${this.preview.text}`;
        if (this.preview.bad) tone = 'bad';
      }
    }
    this.game.setHint({ x: p.clientX, y: p.clientY, text, tone });
  }

  key(e: KeyboardEvent): boolean {
    if (e.code === 'BracketLeft') this.radius = Math.max(TERRAFORM.radius.min, this.radius - 16);
    else if (e.code === 'BracketRight') this.radius = Math.min(TERRAFORM.radius.max, this.radius + 16);
    else if (e.code === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const i = TERRAFORM_MODES.findIndex((m) => m.id === this.mode);
      const n = TERRAFORM_MODES.length;
      this.setMode(TERRAFORM_MODES[(i + (e.shiftKey ? n - 1 : 1)) % n]!.id);
      return true;
    } else return false;
    this.preview = null;
    this.game.notify();
    if (this.pointer) this.pointerMove(this.pointer);
    return true;
  }
}
