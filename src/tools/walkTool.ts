import { STREET } from '../client/streetPart';
import { touchScreen } from '../client/touchWords';
import type { Game } from '../game';
import type { Tool, ToolPointer } from './tool';

/** Step inside: a click or a tap on the map is where the player goes down into the city (src/street). */
export class WalkTool implements Tool {
  readonly id = 'walk';
  readonly usesLeftDrag = false;
  readonly clickOnly = true;

  constructor(private game: Game) {}

  activate(): void {
    // On its way while they choose where.
    void STREET.load();
    // (By its screen: somebody may press the button before they have touched the map at all.)
    if (touchScreen() || this.game.pointerType === 'touch')
      this.game.toast('Tap a street to go down there', 'info', 3500);
    this.game.notify();
  }

  deactivate(): void {
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    return false;
  }

  pointerMove(p: ToolPointer): void {
    this.game.renderer.ghost.showBrush(p.ground, 4, '#ffd257');
    this.game.setHint({ x: p.clientX, y: p.clientY, text: 'Walk here', tone: 'ok' });
  }

  pointerDown(p: ToolPointer): void {
    if (p.button === 0 && p.ground) void this.game.goDown({ x: p.ground.x, z: p.ground.z });
  }

  pointerUp(): void {}
}
