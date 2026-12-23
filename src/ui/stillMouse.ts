/**
 * Did the mouse come to a button, or the button to the mouse? A city opens with the mouse still where "Build"
 * was pressed, which is over the tool bar: a tooltip nobody asked for was the first thing on a new map. Browsers
 * say `pointerenter` either way; only a mouse that has moved since it was last heard of came of itself.
 */
export interface At {
  x: number;
  y: number;
}

export class StillMouse {
  private last: At | null = null;

  /** The mouse moved or pressed here. */
  heard(at: At): void {
    this.last = at;
  }

  /** Whether an `enter` here is the mouse's own doing. (Never heard of on this page: not yet.) */
  came(at: At): boolean {
    return !!this.last && (this.last.x !== at.x || this.last.y !== at.y);
  }
}

export const stillMouse = new StillMouse();
if (typeof window !== 'undefined')
  for (const type of ['pointermove', 'pointerdown', 'pointerup'] as const)
    window.addEventListener(
      type,
      (e) => e.pointerType === 'mouse' && stillMouse.heard({ x: e.clientX, y: e.clientY }),
      { capture: true, passive: true },
    );
