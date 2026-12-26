import { RECIPE_LIMITS, type Recipe, type Use } from '../models/kit/recipe';
import { plotRoom } from '../models/plotRoom';
import { REACH } from '../models/kit/theirs';
import { boxOf, settingsOf, shapeOf } from './shapes';
import { recipeText } from './text';

/** The building being made: every step of it, for undo and redo, and how much room is left. */

export interface Step {
  recipe: Recipe;
  /** What was in hand then (−1: nothing). */
  i: number;
}

const KEPT = 300;

export class History {
  private past: Step[] = [];
  private next: Step[] = [];
  private tag = '';

  constructor(public now: Step) {}

  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.next.length > 0;
  }

  /** A new state. Steps with the same `tag` running on from one another (a held +, a slider) count as one. */
  push(to: Step, tag = ''): void {
    // (The very same building again isn't a step: “undo” would seem to do nothing, and “redo” be gone for it.)
    if (to.recipe === this.now.recipe || recipeText(to.recipe) === recipeText(this.now.recipe)) {
      this.now = to;
      return;
    }
    if (!tag || tag !== this.tag) {
      this.past.push(this.now);
      if (this.past.length > KEPT) this.past.shift();
    }
    this.tag = tag;
    this.next = [];
    this.now = to;
  }
  /** The next push starts a step of its own, whatever its tag. */
  rest(): void {
    this.tag = '';
  }
  undo(): Step | null {
    const was = this.past.pop();
    if (!was) return null;
    this.next.push(this.now);
    this.tag = '';
    return (this.now = was);
  }
  redo(): Step | null {
    const to = this.next.pop();
    if (!to) return null;
    this.past.push(this.now);
    this.tag = '';
    return (this.now = to);
  }
}

/** The same piece in the same place, whatever its colours. */
export const alike = (a: Use, b: Use): boolean =>
  a.p === b.p &&
  (a.turn ?? 0) === (b.turn ?? 0) &&
  a.at.every((v, k) => Math.abs(v - b.at[k]!) < 0.01) &&
  !a.row === !b.row &&
  !a.up === !b.up &&
  JSON.stringify(settingsOf(a)) === JSON.stringify(settingsOf(b));

/** Pieces made, copies counted. */
export const madeOf = (uses: readonly Use[]): number =>
  uses.reduce((s, u) => s + (u.row?.[0] ?? 1) * (u.up?.[0] ?? 1), 0);

export interface Meter {
  tris: number;
  most: number;
  /** 0 to 1 (and past it): whichever runs out first. */
  full: number;
}

export function meterOf(r: Recipe): Meter {
  const tris = r.pieces.reduce((s, u) => s + shapeOf(u).tris, 0);
  const most = plotRoom(r.w, r.d);
  return {
    tris,
    most,
    full: Math.max(tris / most, r.pieces.length / RECIPE_LIMITS.uses, madeOf(r.pieces) / RECIPE_LIMITS.made),
  };
}

/** Is there room for this version of it? One that is smaller than before always is. */
export function hasRoom(r: Recipe, before: Recipe): boolean {
  const m = meterOf(r);
  return m.full <= 1 || m.full <= meterOf(before).full;
}

/**
 * Is it no taller than a building may be? Of a taller one the top would be gone the next time it is opened, and a
 * friend's page would not make it. (One that is over it already may be changed, but not get taller still.)
 */
export function lowEnough(r: Recipe, before: Recipe): boolean {
  const foot = (q: Recipe) => q.pieces.reduce((m, u) => Math.max(m, u.at[1]), RECIPE_LIMITS.height);
  const top = (q: Recipe) => q.pieces.reduce((m, u) => Math.max(m, boxOf(u).y1), REACH.high);
  return foot(r) <= foot(before) && top(r) <= top(before);
}
