import type { Game } from '../game';
import { PARK_PART } from '../render/parkShow';
import type { ParkHands } from './parkHands';
import type { Tool, ToolPointer } from './tool';

/**
 * The theme park's tool (docs/plans/theme-park.md): the gate, the rides, the paths and the field. All of it is in the
 * park's own part of the game (`ParkHands`), which comes the first time the tool is taken out, or with a park.
 */
export class ParkTool implements Tool {
  readonly id = 'park';
  private made: ParkHands | null = null;

  constructor(private game: Game) {}

  /** What there is of it, once its part of the game is here. */
  get hands(): ParkHands | null {
    const { here } = PARK_PART;
    if (!this.made && here) this.made = new here.ParkHands(this.game);
    return this.made;
  }

  get usesLeftDrag(): boolean {
    return this.made?.usesLeftDrag ?? false;
  }
  get clickOnly(): boolean {
    return this.made?.clickOnly ?? true;
  }

  activate(): void {
    if (this.hands) return this.hands.activate();
    void PARK_PART.load().then(() => {
      if (this.game.tools.active !== this) return;
      this.hands?.activate();
      this.game.drawNow();
    });
  }
  deactivate(): void {
    this.made?.deactivate();
  }
  cancel(): boolean {
    return this.made?.cancel() ?? false;
  }
  pointerDown(p: ToolPointer): void {
    this.made?.pointerDown(p);
  }
  pointerMove(p: ToolPointer): void {
    this.made?.pointerMove(p);
  }
  pointerUp(p: ToolPointer): void {
    this.made?.pointerUp(p);
  }
  pointerCancel(): void {
    this.made?.pointerCancel();
  }
  tap(p: ToolPointer): void {
    this.made?.tap(p);
  }
  key(e: KeyboardEvent): boolean {
    return this.made?.key(e) ?? false;
  }
}
