import type { ORect, Vec2 } from '../sim/geom';

export interface ToolPointer {
  clientX: number;
  clientY: number;
  /** Ground point under the pointer (null when pointing at the sky). */
  ground: Vec2 | null;
  button: number;
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  /** The pointer's id and kind ('mouse', 'touch' or 'pen'). */
  id: number;
  type: string;
  /**
   * The second press of a double click (or a later one of a burst) on this spot of the map: for a tool
   * whose click there would do something else each time (`src/client/presses.ts`).
   */
  again?: boolean;
}

/** How far (px) a mouse may travel between pressing and releasing and still count as a click. */
export const CLICK_SLOP = 5;
/** A finger or a pen wobbles more: a tap may travel this far (PR #14 review). */
export const TAP_SLOP = 10;

/** How far a pointer of this kind may travel and still click. */
export function clickSlop(type: string): number {
  return type === 'touch' || type === 'pen' ? TAP_SLOP : CLICK_SLOP;
}

export interface Tool {
  readonly id: string;
  /** When true, left-drag goes to the tool instead of panning the camera. */
  readonly usesLeftDrag: boolean;
  /**
   * The tool acts on a click, not a drag (P3): the manager calls `pointerDown` when the left button
   * comes up within a click's slop (`clickSlop`) of where it went down, and a longer drag pans the
   * camera. Needs `usesLeftDrag = false`.
   */
  readonly clickOnly?: boolean;
  /**
   * A brush that paints from the press on. By touch it has its press once the finger has moved, or come up: a second
   * finger before that makes it a pinch, and nothing is painted. A 'hold' brush, which works on the ground it is held
   * over, has it after a moment held still too (`BRUSH_HOLD_MS`).
   */
  readonly brush?: 'drag' | 'hold';
  activate(): void;
  deactivate(): void;
  /** Esc / right-click: abandon the current action. Returns true if something was cancelled. */
  cancel(): boolean;
  pointerDown(p: ToolPointer): void;
  pointerMove(p: ToolPointer): void;
  pointerUp(p: ToolPointer): void;
  /**
   * A second finger came down (PR #14 review): the press is a pinch, so a click it was waiting to
   * make is dropped, and anything it began. The first finger's release still arrives. Or the browser took
   * the touch away, and nothing more of it comes.
   */
  pointerCancel?(): void;
  /**
   * A finger's tap, where a mouse would click (a `clickOnly` tool; a real phone): a finger can't
   * hover to see where the thing would go or what it costs, and covers the spot as it taps, so the
   * tool shows what would happen there and asks before it builds or clears (`game.ask`). Without
   * it a tap is a click.
   */
  tap?(p: ToolPointer): void;
  key?(e: KeyboardEvent): boolean;
}

/** The corners and the middle of a footprint, for a question's `about`. */
export function footprint(r: ORect): Vec2[] {
  const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)];
  const at = (u: number, v: number): Vec2 => ({
    x: r.x + c * u * r.hw - s * v * r.hd,
    z: r.z + s * u * r.hw + c * v * r.hd,
  });
  return [at(0, 0), at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
}

/** Spots every 8 m or so along a road, for a question's `about`. */
export function along(curve: { length: number; pointAt(s: number): Vec2 }): Vec2[] {
  const n = Math.max(1, Math.ceil(curve.length / 8));
  return Array.from({ length: n + 1 }, (_, k) => curve.pointAt((curve.length * k) / n));
}

export interface ToolHint {
  x: number;
  y: number;
  text: string;
  tone: 'ok' | 'bad' | 'info' | 'warn';
}

/**
 * A question a tool asks at the pointer before it acts (P2: a road or an upgrade that would
 * demolish buildings), answered with its two buttons or Escape.
 */
export interface ToolQuestion {
  x: number;
  y: number;
  text: string;
  yes: string;
  no: string;
  /** Yes takes something away: red, where a yes that only builds is not. */
  danger?: boolean;
  /**
   * What it is about, as spots on the ground: by touch the card stands beside them, never over them (the
   * finger's own spot, when a tool gives none).
   */
  about?: readonly Vec2[];
  onYes: () => void;
  onNo: () => void;
}
