import type { Game } from '../game';
import { clickSlop, type Tool, type ToolPointer } from './tool';

/** Default tool: left-drag pans the camera; a click selects a building for the inspector. */
export class SelectTool implements Tool {
  readonly id = 'select';
  readonly usesLeftDrag = false;
  private down: { x: number; y: number } | null = null;
  private pointing = false;
  constructor(private game: Game) {}
  activate(): void {}
  deactivate(): void {
    this.point(false);
  }
  cancel(): boolean {
    if (this.game.selected === null) return false;
    this.game.select(null);
    return true;
  }
  pointerDown(p: ToolPointer): void {
    if (p.button === 0) this.down = { x: p.clientX, y: p.clientY };
  }
  pointerMove(p: ToolPointer): void {
    this.game.setHint(null);
    const { life, dig } = this.game;
    const { clientX: x, clientY: y } = p;
    this.point(p.type !== 'touch' && (!!life.people?.tagAt(x, y) || dig.hit(x, y, false)));
  }
  /** A hand over what can be pressed on the map itself: a resident's name, a flag. */
  private point(on: boolean): void {
    if (on === this.pointing) return;
    this.pointing = on;
    this.game.renderer.canvas.style.cursor = on ? 'pointer' : '';
  }
  pointerCancel(): void {
    this.down = null;
  }
  pointerUp(p: ToolPointer): void {
    const d = this.down;
    this.down = null;
    if (!d || p.button !== 0 || Math.hypot(p.clientX - d.x, p.clientY - d.y) > clickSlop(p.type)) return;
    // A finger's tap just beside something small still means it.
    const r = this.game.renderer;
    // A name over somebody's head is theirs, whatever street is behind it.
    const named = this.game.life.people?.tagAt(p.clientX, p.clientY);
    if (named) this.game.select(named, p.ground);
    else if (this.game.dig.hit(p.clientX, p.clientY, p.type === 'touch'))
      this.game.select({ kind: 'dig', id: 0 });
    else if (p.type === 'touch') this.game.selectByTouch(r.pickNear(p.clientX, p.clientY), p.ground);
    else this.game.select(r.pick(p.clientX, p.clientY), p.ground);
  }
}
