import { SILLY } from '../data/silly';
import type { Game } from '../game';
import type { Tool, ToolPointer } from './tool';

/** How wide a spread of bread stalls is, for the ring (m). */
const RING = 14;

/**
 * Put out bread for a giant duck: one click (or a tap and a yes) and the stalls are up. The tool comes from the
 * duck's own card, and goes away again when the bread is out, on Escape, or when the card's button is pressed again.
 */
export class BreadTool implements Tool {
  readonly id = 'bread';
  readonly usesLeftDrag = false;
  readonly clickOnly = true;
  private pointer = { x: 0, y: 0 };
  private seq = 0;
  private asked = false;

  constructor(private game: Game) {}

  activate(): void {}

  deactivate(): void {
    this.seq++;
    this.dropQuestion();
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    if (!this.asked) return false;
    this.dropQuestion();
    return true;
  }

  private dropQuestion(): void {
    if (!this.asked) return;
    this.asked = false;
    this.game.answer(false);
  }

  private look(p: ToolPointer, then: (at: { x: number; z: number }, cost: number) => void): void {
    this.pointer = { x: p.clientX, y: p.clientY };
    if (!p.ground) return;
    const seq = ++this.seq;
    const at = { x: p.ground.x, z: p.ground.z };
    void this.game.client.preview({ type: 'layBread', at }).then((r) => {
      if (seq !== this.seq || this.game.tools.activeId !== 'bread') return;
      this.game.renderer.ghost.showBrush(at, RING, r.ok ? '#f2b84b' : '#d2493b');
      if (r.ok) then(at, r.cost);
      else this.game.setHint({ ...this.pointer, text: r.reason, tone: 'bad' });
    });
  }

  pointerMove(p: ToolPointer): void {
    // (A finger's question stands until it is answered.)
    if (this.asked) return;
    this.look(p, (_at, cost) =>
      this.game.setHint({
        ...this.pointer,
        text: `Bread for the duck · $${cost.toLocaleString('en-US')}`,
        tone: 'ok',
      }),
    );
  }

  /** By touch: where it would stand and what it costs, and the bakers wait for a yes. */
  tap(p: ToolPointer): void {
    this.dropQuestion();
    this.look(p, (at) => {
      this.game.setHint(null);
      this.asked = true;
      this.game.ask({
        ...this.pointer,
        text: `Bread stalls here cost $${SILLY.bread.cost.toLocaleString('en-US')}. The duck will come to them.`,
        yes: 'Put out bread',
        no: 'Cancel',
        about: [at],
        onYes: () => {
          this.asked = false;
          this.lay(at);
        },
        onNo: () => {
          this.asked = false;
          this.game.renderer.ghost.showBrush(null, 1);
        },
      });
    });
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground) return;
    this.pointer = { x: p.clientX, y: p.clientY };
    this.lay({ x: p.ground.x, z: p.ground.z });
  }

  private lay(at: { x: number; z: number }): void {
    void this.game.dispatch({ type: 'layBread', at }).then((r) => {
      if (r.ok) {
        this.game.audio?.play('place');
        if (this.game.tools.activeId === 'bread') this.game.tools.use('select');
      } else {
        this.game.audio?.play('error');
        if (this.game.tools.activeId === 'bread')
          this.game.setHint({ ...this.pointer, text: r.reason, tone: 'bad' });
        else this.game.toast(r.reason, 'bad');
      }
    });
  }

  pointerUp(): void {}
}
