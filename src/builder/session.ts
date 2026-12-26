import type { Colour } from '../models/kit/colours';
import type { Recipe, Setting } from '../models/kit/recipe';
import type { Role } from '../models/roles';
import { TILE, type Tile } from './catalogue';
import {
  addFloor,
  bigger,
  copy,
  dropFloor,
  fillWall,
  mirror,
  nudge,
  onNewPlot,
  remove,
  repeat,
  setOne,
  takeApart,
  toMiddle,
  turnPiece,
  type Changed,
} from './change';
import { hasRoom, History, meterOf, type Meter, type Step } from './doc';
import { behind, carry, grip, type Grip, type Held } from './drag';
import { inSet, nameOf, paintAll, paintOne, pour, type PaintSet } from './paint';
import { autoPlace, isBody, keepIn, newRoof, roofUnder, type Eye } from './place';
import { baseOf, isBase, onPlot, withSetting } from './site';
import { cast, pieceOf, type Ray } from './shapes';
import { recipeText } from './text';

/**
 * One building being made: what the screen's buttons and the player's fingers do, one step after another, with
 * undo. No screen in here: the view is told by `onChange`, and shows `recipe` with the piece `i` in hand.
 */

export interface Said {
  text: string;
  /** Counts up, so the same words twice are told twice. */
  n: number;
}

export class BuilderSession {
  private history: History;
  private grip: Grip | null = null;
  private held: Held | null = null;
  /** The new piece's tile while it is carried from the tray. */
  private fresh: Tile | null = null;
  said: Said | null = null;
  /** The last change put this piece down: it bounces. */
  landed = -1;
  onChange: (() => void) | null = null;
  private measured: { r: Recipe; m: Meter } | null = null;

  constructor(r: Recipe) {
    this.history = new History({ recipe: r, i: -1 });
  }

  /** The building as it is shown: with the carried piece where it is held. */
  get recipe(): Recipe {
    const { recipe } = this.history.now;
    return this.held ? { ...recipe, pieces: this.held.pieces } : recipe;
  }
  /** The building as it is kept. */
  get kept(): Recipe {
    return this.history.now.recipe;
  }
  /** The piece in hand, or −1. */
  get i(): number {
    return this.held ? this.held.i : this.history.now.i;
  }
  get carrying(): boolean {
    return !!this.grip;
  }
  get canUndo() {
    return this.history.canUndo;
  }
  get canRedo() {
    return this.history.canRedo;
  }
  get meter(): Meter {
    const r = this.recipe;
    if (this.measured?.r !== r) this.measured = { r, m: meterOf(r) };
    return this.measured.m;
  }
  /** Is there anything on the plot but the plot? */
  get empty(): boolean {
    const r = this.kept;
    return r.pieces.every((u) => isBase(u, r));
  }

  private say(text: string): void {
    this.said = { text, n: (this.said?.n ?? 0) + 1 };
  }
  private tell(): void {
    this.onChange?.();
  }

  /**
   * The building as it is, where this is no other: the colour it has pressed again, a thing already in the middle sent
   * there. That is no step, or the next undo would seem to do nothing, and what could be done again would be gone.
   */
  private orAsItIs(next: Recipe): Recipe {
    const was = this.kept;
    const { pieces } = was;
    const all = next.pieces.length === pieces.length && next.pieces.every((u, k) => u === pieces[k]);
    if (all && next.w === was.w && next.d === was.d && next.paint === was.paint) return was;
    return recipeText(next) === recipeText(was) ? was : next;
  }

  private take(c: Changed, tag = '', landed = false): boolean {
    const was = this.kept;
    if (c.say) this.say(c.say);
    // (What was changed is on the plot: past its edge, a friend's page would not make the building.)
    const before = new Set(was.pieces);
    const pieces = c.pieces.map((u) => (before.has(u) || onPlot(u, was) ? u : keepIn(was, u)));
    const next = this.orAsItIs({ ...was, pieces });
    const same = next === was;
    if (!same && !hasRoom(next, was)) {
      this.say('The plot is full: take something away first');
      this.tell();
      return false;
    }
    this.landed = landed && !same ? c.i : -1;
    this.history.push({ recipe: next, i: c.i }, tag);
    this.tell();
    return !same;
  }

  // ---- picking and carrying
  //
  // While a finger carries a piece, another may land on any button there is. The piece in hand isn't in the building
  // yet, so there is nothing for a button to change: it does nothing, and undo and "cancel" let go of the piece.

  select(i: number): void {
    if (this.grip) return;
    const recipe = this.kept;
    const u = recipe.pieces[i];
    const to = u && !isBase(u, recipe) ? i : -1;
    if (to === this.history.now.i) return;
    this.landed = -1;
    this.history.rest();
    this.history.now = { recipe, i: to };
    this.tell();
  }

  /** What a finger or the mouse points at; `near` are rays round it, for a finger is wider than a window. */
  pick(ray: Ray, near: readonly Ray[] = []): number {
    const r = this.kept;
    const at = (q: Ray): number => {
      const h = cast(r.pieces, q, (i) => isBase(r.pieces[i]!, r));
      // Behind the ground: under the plot's own lawn from here.
      if (!h || h.at[1] < -0.01) return -1;
      return h.i;
    };
    const i = at(ray);
    const big = (k: number) => k < 0 || isBody(r.pieces[k]!) || pieceOf(r.pieces[k]!).shelf === 'roofs';
    if (!big(i)) return i;
    for (const q of near) {
      const k = at(q);
      if (k >= 0 && !big(k)) return k;
    }
    return i;
  }

  /**
   * Take hold of a piece that is there, `ray` to where it stands. (One at a time: the second finger to take one takes
   * nothing.)
   */
  lift(i: number, ray?: Ray): boolean {
    if (this.grip || !this.kept.pieces[i]) return false;
    this.grip = grip(this.kept.pieces, i);
    this.grip.hidden = !!ray && behind(this.kept, this.grip, ray);
    this.held = null;
    return true;
  }

  /** Take a new one from the tray. */
  liftNew(tile: string, eye: Eye): boolean {
    const t = TILE.get(tile);
    if (!t || this.grip) return false;
    const { pieces } = this.kept;
    const put = autoPlace(this.kept, t, eye, this.i);
    // (A roof takes the old one's place only when it is put down.)
    this.fresh = t;
    this.grip = grip([...pieces, put.pieces[put.i]!], pieces.length, true);
    this.held = null;
    return true;
  }

  carry(ray: Ray, eye: Eye, pull: number): void {
    if (!this.grip) return;
    this.grip.hidden &&= behind(this.kept, this.grip, ray);
    this.held = carry(this.kept, this.grip, ray, eye, pull);
    this.landed = -1;
    this.tell();
  }

  /** Put down what is carried, where it is. (False: nothing was in the air, or it was never carried off.) */
  drop(): boolean {
    const { held, fresh } = this;
    this.grip = this.held = this.fresh = null;
    if (!held) {
      this.tell();
      return false;
    }
    const old = fresh ? roofUnder(held.pieces, held.i) : -1;
    if (old >= 0) {
      const roof = held.pieces[held.i]!;
      const without = held.pieces.filter((_, k) => k !== held.i);
      this.take(newRoof(without, old - (old > held.i ? 1 : 0), roof), '', true);
    } else this.take({ pieces: held.pieces, i: held.i }, '', true);
    this.history.rest();
    return true;
  }

  /** Let go of it: it is where it was, or back in the tray. */
  cancel(): void {
    this.grip = this.held = this.fresh = null;
    this.tell();
  }

  // ---- the tray and the bar

  /** A tile tapped: the piece appears where it makes sense, in hand. */
  tap(tile: string, eye: Eye): boolean {
    const t = TILE.get(tile);
    if (!t || this.grip) return false;
    this.history.rest();
    const put = autoPlace(this.kept, t, eye, this.i);
    return this.take({ pieces: put.pieces, i: put.i }, '', true);
  }

  private act(fn: (r: Recipe, i: number) => Changed, tag = '', landed = false): boolean {
    const i = this.i;
    if (i < 0 || this.grip) return false;
    return this.take(fn(this.kept, i), tag ? `${tag}:${i}` : '', landed);
  }

  turn = () => this.act(turnPiece);
  copy = () => this.act(copy, '', true);
  mirror = () => this.act(mirror, '', true);
  fill = () => this.act(fillWall);
  repeat = (way: 'row' | 'up', by: number) => this.act((r, i) => repeat(r, i, way, by));
  apart = () => this.act((r, i) => takeApart(r.pieces, i));
  scale = (k: number) => this.act((r, i) => bigger(r, i, k), 'scale');
  set = (key: string, v: Setting) => this.act((r, i) => setOne(r, i, key, v), `set-${key}`);
  nudge = (right: number, up: number, eye: Eye) => this.act((r, i) => nudge(r, i, right, up, eye), 'nudge');
  middle = () => this.act(toMiddle);
  /** Mirrored where it is, left to right. */
  flip = () =>
    this.act((r, i) => ({
      pieces: r.pieces.map((u, k) => (k === i ? { ...u, flip: !u.flip } : u)),
      i,
    }));
  remove = () => this.act((r, i) => remove(r.pieces, i));

  floor(by: 1 | -1): boolean {
    if (this.grip) return false;
    this.history.rest();
    return this.take((by > 0 ? addFloor : dropFloor)(this.kept, this.i));
  }

  // ---- paint

  /** The player has chosen a colour of it. */
  painted = false;
  private paintTo(r: Recipe, tag = ''): void {
    if (this.grip) return;
    this.landed = -1;
    this.painted = true;
    this.history.push({ recipe: this.orAsItIs(r), i: this.i }, tag);
    this.tell();
  }
  /** A part of the piece in hand in another colour: this one alone, or all like it. */
  colour(part: string, c: Colour, all = false): void {
    if (this.i < 0 || this.grip) return;
    this.paintTo((all ? paintAll : paintOne)(this.kept, this.i, part, c));
  }
  /** Everything in one pot. */
  pot(role: Role, c: Colour): void {
    this.paintTo(pour(this.kept, role, c));
  }
  paintSet(s: PaintSet): void {
    this.paintTo(inSet(this.kept, s));
  }

  // ---- all of it

  /** Another building in its place (a start, a surprise), or the same on another plot. */
  replace(r: Recipe): void {
    if (this.grip) return;
    this.history.rest();
    this.landed = -1;
    this.history.push({ recipe: this.orAsItIs(r), i: -1 });
    this.tell();
  }
  plot(w: number, d: number): void {
    this.replace(onNewPlot(this.kept, w, d));
  }
  /** What the plot is covered with. */
  cover(of: string): void {
    const r = this.kept;
    const k = baseOf(r);
    const base = { p: 'ground', at: [0, 0, 0] as [number, number, number], o: { w: r.w, d: r.d, of } };
    this.replace({
      ...r,
      pieces: k < 0 ? [base, ...r.pieces] : r.pieces.map((u, i) => (i === k ? withSetting(u, { of }) : u)),
    });
  }

  private go(s: Step | null): void {
    this.landed = -1;
    if (s) this.tell();
  }
  undo = () => (this.grip ? this.cancel() : this.go(this.history.undo()));
  redo = () => (this.grip ? undefined : this.go(this.history.redo()));

  /** What a piece sits on. */
  sits(i: number): string {
    const u = this.recipe.pieces[i];
    return u ? pieceOf(u).sits : '';
  }

  /** What the piece in hand is called. */
  nameOf(i = this.i): string {
    const u = this.recipe.pieces[i];
    return u ? nameOf(u) : '';
  }
}
