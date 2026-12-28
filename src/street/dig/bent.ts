import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { PIT_STATES, type FindId } from '../../data/dig';
import { FIND_WORDS } from '../../data/digs/all';
import { pitWords } from '../../data/digWords';
import { toCity, toLot } from '../../render/dig/hole';
import { aside, type DigEffects } from '../../render/dig/show';
import { nextPiece, piecesOf, standBy } from '../../render/dig/where';
import { digPrice, dugOut } from '../../sim/systems/dig';
import type { Lens, StreetHost } from '../parts';
import { before } from './company';

/**
 * Somebody bent over a piece of a find (docs/plans/the-dig.md): the view leans in to it, the whole picture takes a
 * finger, and when it is out the city hears of it, a few words are said, and the next one comes. What the finger does
 * is each find's own (`brushing.ts` is the gnomes').
 */

/** The view leans in for so long (s); and what it says when a piece is out stands for so long before the next. */
const LEAN = { in: 0.4, out: 0.3, rest: 1.7 };

/**
 * All of a hole is out: so long after the last word (s) there is the next one to be ordered from down there. The thumb that
 * has just pressed "Next" in the same place has gone by then.
 */
const DIG_ON = 0.6;

/** What a player has had out themselves, by the game they did it in: whoever has done it once is told no more how. */
const KNOWN = new WeakMap<object, Set<FindId>>();

/** Where the view would like to be, and what it looks at, in the lot's own metres. */
export interface Sight {
  eye: Vector3;
  at: Vector3;
}

export abstract class Bent implements Lens {
  /** What the part draws over it (`part.tsx`). */
  readonly View: Lens['View'];
  piece = -1;
  /** The piece is out, and what is said of it. */
  said: string | null = null;
  /** Nothing is left to do in this state. */
  over = false;
  /** Space, or a button of the mouse, is held: it goes by itself, for whoever has no finger on the picture. */
  held = false;
  /** How wide the picture is to its height. */
  aspect = 1;
  /** Two at the same piece get on faster with it: then nobody goes to another one (a rope, a kettle's steam). */
  protected readonly together: boolean = false;
  protected freed = 0;
  protected outFor = 0;
  protected lean = 0;
  protected leaving = false;
  /** The view as it was last drawn: for whoever wants to know what a finger is on. */
  protected readonly camera = new PerspectiveCamera();
  private readonly eye = new Vector3();
  private readonly look = new Quaternion();
  private set = false;
  private readonly whose: DigEffects['find'];
  /** They have said to dig on: once there is the next hole they stand before what is in it. */
  private onward = false;
  /** From where to where one looks, in the lot's own metres. */
  line: DigEffects['line'] = null;

  constructor(
    protected readonly street: StreetHost,
    protected readonly effects: DigEffects,
    view: Lens['View'],
  ) {
    this.View = view;
    this.whose = effects.find;
  }

  // ---------------------------------------------------------------- what each find does

  /** Take up this piece: it has earth on it. */
  protected abstract begin(piece: number): void;
  /** Put away whatever `begin` made. */
  protected abstract end(): void;
  /** Where to look at it from. */
  protected abstract sight(cam: PerspectiveCamera): Sight | null;
  /** A finger is put on the picture, goes over it, and is taken off: x and y each from −1 to 1, y up. */
  abstract press(x: number, y: number): void;
  abstract drag(x: number, y: number): void;
  lift(): void {}
  /** `held`: a frame's worth of it. */
  protected abstract byItself(dt: number): void;
  /** What is said when this piece is out (left out: the find's own words for it, `FindWords.pieces`). */
  protected words(): string | undefined {
    const d = this.effects.pit!.dig!;
    return FIND_WORDS[d.find].pieces[d.state - 1]?.[this.piece];
  }

  // ---------------------------------------------------------------- the same for all of them

  /** Is it theirs to do something about: the view is there, and it isn't out? */
  protected get ready(): boolean {
    return !this.leaving && !this.said && this.lean >= 0.6;
  }

  /** Pieces out in this state, and all there are of them. */
  get count(): { out: number; all: number } {
    const d = this.effects.pit?.dig;
    const all = d ? piecesOf(d) : 0;
    const free = (d?.free ?? 0) | this.freed;
    let out = 0;
    for (let k = 0; k < all; k++) if (free & (1 << k)) out++;
    return { out, all };
  }

  /** What a finger does here, until they have had one out: whatever the diggers have done is no lesson. */
  get hint(): string | null {
    const d = this.effects.pit?.dig;
    if (!d || this.freed || KNOWN.get(this.street.game)?.has(d.find)) return null;
    return FIND_WORDS[d.find].doing.how;
  }

  /** What the next hole costs, once this one is empty and the city can pay for it; null: there is none to be had here. */
  get further(): number | null {
    const d = this.effects.pit?.dig;
    if (!d || !this.over || this.leaving || this.outFor < DIG_ON || !this.count.all) return null;
    if (d.state >= PIT_STATES || !dugOut(d)) return null;
    const { stats, options } = this.street.game.world;
    const cost = digPrice(d);
    return cost !== null && (options.sandbox || stats.treasury >= cost) ? cost : null;
  }

  /** On with it, from down there: the floor goes down under them, and they are told what there is to be seen of it now. */
  async digOn(): Promise<void> {
    const { street, effects } = this;
    const pit = effects.pit;
    if (!pit?.dig || this.further === null) return;
    const { find, state } = pit.dig;
    this.onward = true;
    const r = await street.game.dispatch({ type: 'digOn', civic: pit.id });
    this.onward &&= r.ok;
    if (r.ok) street.sounds.play('wellDone');
    street.say(r.ok ? pitWords(find, state + 1).digging : r.reason);
  }

  /** The next piece with earth on it; false: there is none. */
  next(): boolean {
    this.end();
    const d = this.effects.pit?.dig;
    const nth = this.together ? 0 : before(this.street, this.effects);
    const piece = d ? nextPiece({ ...d, free: d.free | this.freed }, nth) : null;
    this.said = null;
    this.outFor = 0;
    if (!d || piece === null) {
      this.over = true;
      this.said = d ? pitWords(d.find, d.state).done : null;
      return false;
    }
    this.piece = piece;
    this.begin(piece);
    return true;
  }

  /** It is out: the city hears of it. */
  protected out(): void {
    const { effects, street } = this;
    const pit = effects.pit;
    if (!pit?.dig || this.said) return;
    this.freed |= 1 << this.piece;
    const known = KNOWN.get(street.game) ?? new Set();
    KNOWN.set(street.game, known.add(pit.dig.find));
    effects.find?.set(pit.dig.free | this.freed);
    this.said = this.words() ?? 'It’s out!';
    street.sounds.play('liftDing', { pitch: 1.3, gain: 0.8 });
    street.sounds.play('stepGrass', { how: 1, after: 0.08, pitch: 0.7 });
    void street.game.dispatch({ type: 'digBrush', civic: pit.id, piece: this.piece });
    const { out, all } = this.count;
    if (out >= all) street.sounds.play('wellDone', { after: 0.35 });
    street.game.drawNow();
  }

  frame(dt: number): void {
    const pit = this.effects.pit?.dig;
    // (Filled in, or dug on: there is another pit there now.)
    if (!pit || this.effects.find !== this.whose) {
      if (this.onward && pit && this.effects.find) this.street.setDown(standBy(this.effects.pit!));
      this.onward = false;
      return this.leave();
    }
    if (this.held && !this.said && this.lean > 0.9) this.byItself(dt);
    // Somebody else had it out first: that is as good.
    if (!this.said && !this.over && pit.free & (1 << this.piece)) this.out();
    if (!this.said || this.leaving) return;
    this.outFor += dt;
    if (this.over && this.outFor >= DIG_ON && this.outFor - dt < DIG_ON) this.street.game.drawNow();
    if (!this.over && this.outFor > LEAN.rest) {
      this.next();
      this.street.game.drawNow();
    }
  }

  leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.held = false;
    this.street.game.drawNow();
  }

  aim(cam: PerspectiveCamera, dt: number): void {
    // (Known before the first finger: which way round a picture is looked at goes by it.)
    this.aspect = cam.aspect;
    const still = this.street.game.lessMotion;
    const step = dt / (this.leaving ? LEAN.out : LEAN.in);
    this.lean = still
      ? this.leaving
        ? 0
        : 1
      : Math.max(0, Math.min(1, this.lean + (this.leaving ? -step : step)));
    if (this.leaving && this.lean <= 0) {
      this.dispose();
      this.street.lens = null;
      this.street.game.drawNow();
      return;
    }
    this.toward(cam, still ? 1 : 1 - Math.exp(-dt / 0.14));
    const k = this.lean * this.lean * (3 - 2 * this.lean);
    cam.position.lerp(this.eye, k);
    cam.quaternion.slerp(this.look, k);
    cam.updateMatrixWorld();
    this.camera.copy(cam);
  }

  private toward(cam: PerspectiveCamera, ease: number): void {
    const group = this.whose?.group;
    const sight = this.sight(cam);
    if (!sight || !group) return;
    const { eye, at } = sight;
    // (Whoever stands between the two steps aside.)
    this.line = { eye: { x: eye.x, z: eye.z }, at: { x: at.x, z: at.z } };
    group.updateWorldMatrix(true, false);
    group.localToWorld(at);
    group.localToWorld(eye);
    const look = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye, at, new Vector3(0, 1, 0)));
    if (!this.set) {
      this.set = true;
      this.eye.copy(eye);
      this.look.copy(look);
    } else {
      this.eye.lerp(eye, ease);
      this.look.slerp(look, ease);
    }
  }

  /** A friend with their back to it stood right before the lens, and filled the picture: they step aside, as the diggers do. */
  past(x: number, z: number): { x: number; z: number } | null {
    const { at, pit } = this.effects;
    if (!at || !pit?.dig || !this.line || this.leaving) return { x, z };
    const p = toLot(at, x, z);
    const to = aside(this.line, p.x, p.z, pit.dig.state, pit.dig.find);
    return to && toCity(at, ...to);
  }

  /** Where a finger points: from where, and which way, in the lot's own metres. */
  protected ray(x: number, y: number): { from: Vector3; way: Vector3 } | null {
    const group = this.whose?.group;
    if (!group) return null;
    const to = new Vector3(x, y, 0.5).unproject(this.camera);
    const from = this.camera.position.clone();
    group.updateWorldMatrix(true, false);
    const into = group.matrixWorld.clone().invert();
    to.applyMatrix4(into);
    from.applyMatrix4(into);
    return { from, way: to.sub(from).normalize() };
  }

  dispose(): void {
    this.end();
  }
}
