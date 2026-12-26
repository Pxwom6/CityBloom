import { PULL } from '../../builder/drag';
import { TILES, tileOfPiece, type ShelfId } from '../../builder/catalogue';
import { inOwnColours } from '../../builder/paint';
import { useOf } from '../../builder/place';
import { plainName } from '../../builder/named';
import { readText, recipeText } from '../../builder/text';
import { BuilderSession } from '../../builder/session';
import { boxOf, forgetShapes, pieceOf, shapeOf, type Ray } from '../../builder/shapes';
import { onNewPlot } from '../../builder/change';
import { isBase, withDependants } from '../../builder/site';
import type { SoundName } from '../../audio/sounds';
import { prefersReducedMotion } from '../../client/settings';
import { cleanModelName, type StoredModel } from '../../client/myBuildings';
import { modelOfWork } from '../../client/ownWork';
import type { Work } from '../../client/works';
import type { BuilderState, Game } from '../../game';
import { siteOf, suggestTargets, type CustomTarget } from '../../models/customCheck';
import { buildRecipe, type Recipe } from '../../models/kit/recipe';
import { BuilderView, type Rect, type TilePicture } from '../../render/builderView';

/** What the tray shows in place of its shelves. */
export type PanelId = 'size' | 'colour' | 'repeat' | 'move' | 'paint' | 'plot';

/** The sizes of picture kept for a building's card (px). */
const CARD = { w: 360, h: 270 };
/** The database is written this long after the last change (ms). */
const KEEP_AFTER = 900;
const NOWHERE = { x: 0, y: 0, w: 0, h: 0 };

/**
 * The builder's desk: the building in hand (`BuilderSession`), the view of it, what the tray shows, and the
 * keeping of it all on the device. The components draw this and call it; it draws nothing itself.
 */
export class Studio {
  session: BuilderSession | null = null;
  view: BuilderView | null = null;
  work: Work | null = null;
  /** The building in the city this was opened from: it may wear what is made (`Finish`). */
  civic: number | null = null;
  shelf: ShelfId = 'walls';
  panel: PanelId | null = null;
  /** A colour is for all pieces like the one in hand, not for it alone. */
  allLike = false;
  /** A friend's, only looked at: nothing of it is kept, and no piece of it can be taken, until the player says so. */
  looking = false;
  /** The front page's box for a friend's code is open, or (words) what was wrong with one a link brought. */
  code: boolean | string = false;
  /** The last sheet: name it, place it. */
  finishing = false;
  night = false;
  /** The device can't draw it. */
  blind = false;
  /** Words over the tray for a moment. */
  note: { text: string; n: number } | null = null;
  private noteTimer = 0;
  private said = 0;
  private keepTimer = 0;
  private listeners = new Set<() => void>();
  private rect: Rect = { x: 0, y: 0, w: 2, h: 2 };
  /** The tray pulled up by its grip (a screen held upright). */
  roomy = false;
  private size = { w: 2, h: 2 };
  private framed = false;
  private paintedWith = '';

  constructor(readonly game: Game) {
    game.builderProbe = () => this.probe();
    game.builderNow = () => this.now();
    game.builderBack = () => this.back();
  }

  /** For Learn's lesson about it: what is on the plot, by the tray's shelves. */
  private now(): ReturnType<NonNullable<Game['builderNow']>> {
    const s = this.session;
    if (!s || this.looking) return null;
    const shelves: Partial<Record<ShelfId, number>> = {};
    for (const u of s.kept.pieces) {
      if (isBase(u, s.kept)) continue;
      const shelf = tileOfPiece(u.p)?.shelf;
      if (shelf) shelves[shelf] = (shelves[shelf] ?? 0) + (u.row?.[0] ?? 1) * (u.up?.[0] ?? 1);
    }
    return { shelves, painted: s.painted };
  }

  private probe(): BuilderState | null {
    const { session: s, view: v, work: w } = this;
    if (!s) return null;
    return {
      recipe: s.recipe,
      hand: s.i,
      pieces: s.recipe.pieces.map((u, i) => ({
        p: u.p,
        name: s.nameOf(i),
        ...(v?.rectOf(boxOf(u)) ?? NOWHERE),
      })),
      meter: s.meter,
      free: this.rect,
      view: v ? { ...v.stats } : null,
      work: w && { id: w.id, name: w.name, hash: w.hash, ...(w.made ? { made: w.made } : {}) },
    };
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  /** Learn's lesson about the builder is being played. (The menu's page has no lessons in it: there is no `tutorial`.) */
  get lesson(): boolean {
    const t = this.game.tutorial as Game['tutorial'] | undefined;
    return t?.lesson?.id === 'buildings';
  }
  notify(): void {
    for (const fn of this.listeners) fn();
    // (A lesson's next step comes as this one is done, not at the game's next look round.)
    if (this.lesson) this.game.tutorial.check();
  }
  play(name: SoundName): void {
    this.game.audio?.play(name);
  }

  // ---- opening and closing a building

  /** A new building, or one of the game's or a friend's to change: the player's own from here on. */
  begin(r: Recipe, name: string, target: CustomTarget | null, civic: number | null = null): void {
    const to = target ?? this.targetFor(r);
    const site = siteOf(to) ?? { w: r.w, d: r.d };
    this.work = {
      id: this.game.works.newId(),
      name,
      target: to,
      text: '',
      picture: '',
      at: Date.now(),
      hash: null,
    };
    this.civic = civic;
    this.set(onNewPlot(r, site.w, site.d));
  }

  /** A building somebody sent: on its plot to be looked at, called what it is. */
  look(r: Recipe): void {
    this.begin(r, plainName(r, buildRecipe(r)), null);
    this.looking = true;
    this.code = false;
    this.notify();
  }
  /** The player's own from here on, to change. */
  keepIt(): void {
    this.looking = false;
    this.keepAsIs();
    this.play('place');
    this.tell('It’s yours now. Change what you like');
  }

  /** One of the player's own again. */
  resume(w: Work, civic: number | null = null): boolean {
    const { recipe: r, whole } = readText(w.text);
    if (!r) {
      this.game.toast('This building was made by another version of the game. It is kept as it is', 'bad');
      return false;
    }
    // (One kept before every setting was written out is, now.)
    const text = recipeText(r);
    const { made, ...rest } = w;
    this.work = { ...rest, text, hash: text === w.text ? w.hash : null, ...(made ? { made } : {}) };
    // With pieces this version of the game hasn't got: what can be shown is a copy, and the whole one stays.
    if (!whole) this.work = { ...rest, id: this.game.works.newId(), text, hash: null, picture: '' };
    this.civic = civic;
    this.set(r);
    if (!whole)
      this.tell('Some of its pieces aren’t in this version of the game. This is a copy without them');
    return true;
  }

  /** One off the shelf, to go on with. */
  carryOn(w: Work, civic: number | null = null): void {
    if (this.resume(w, civic)) void this.catchUp();
  }

  /**
   * Another tab may have been at the shelf meanwhile: it is read again, and a building in hand that was changed there,
   * and not here, is on its plot as it is now.
   */
  async catchUp(): Promise<void> {
    await this.game.works.again();
    const { work: w, session: s } = this;
    const now = w && this.game.works.get(w.id);
    if (now && s && !s.carrying && now.at > w.at) {
      if (now.text === w.text) this.work = now;
      else if (this.resume(now, this.civic))
        this.tell('You changed it in another tab. This is how it is now');
    }
    this.notify();
  }

  /** What it was last made for on each size of plot it has stood on. */
  private aims = new Map<string, CustomTarget>();
  /**
   * What it is made for goes with its plot: undone, a plot chosen by mistake is no longer what will be placed (a
   * plaza as big as that plot stood in the city, and no building).
   */
  private aimAtPlot(): void {
    const { session: s, work: w } = this;
    if (!s || !w) return;
    const key = `${s.kept.w}x${s.kept.d}`;
    const site = siteOf(w.target);
    if (site?.w === s.kept.w && site.d === s.kept.d) this.aims.set(key, w.target);
    else this.work = { ...w, target: this.aims.get(key) ?? this.targetFor(s.kept), hash: null };
  }

  private set(r: Recipe): void {
    const s = new BuilderSession(r);
    this.session = s;
    this.aims.clear();
    this.aimAtPlot();
    s.onChange = () => this.changed();
    this.panel = null;
    this.finishing = false;
    this.framed = false;
    this.shelf = s.empty ? 'walls' : this.shelf;
    this.draw();
    this.notify();
  }

  /** The smallest landmark's plot it fits on, or the building there is of just its size. */
  private targetFor(r: Pick<Recipe, 'w' | 'd'>): CustomTarget {
    const same = suggestTargets(r).find((t) => {
      const s = siteOf(t);
      return s && s.w === r.w && s.d === r.d;
    });
    if (same) return same;
    const n = Math.min(4, Math.max(1, Math.ceil(Math.max(r.w, r.d) / 8 - 0.01)));
    return { kind: 'landmark', size: n as 1 | 2 | 3 | 4 };
  }

  /** Back to the front page, the building kept as it is. */
  async leave(): Promise<void> {
    const left = this.session;
    this.letGo();
    await this.keepNow();
    // (Pressed twice, and another building opened between: that one stays.)
    if (this.session !== left) return;
    void this.makeModel();
    this.session = null;
    this.work = null;
    this.looking = false;
    this.panel = null;
    this.finishing = false;
    this.notify();
  }

  /** Escape, or a phone's Back (a swipe in from the edge of the view): one step out, whatever is open. */
  back(): boolean {
    const { session: s } = this;
    if (s?.carrying) this.letGo();
    else if (this.code) this.code = false;
    else if (!s) return false;
    else if (this.finishing) this.finishing = false;
    else if (this.panel) this.panel = null;
    else if (s.i >= 0) s.select(-1);
    else void this.leave();
    this.notify();
    return true;
  }

  dispose(): void {
    this.game.builderProbe = null;
    this.game.builderNow = null;
    this.game.builderBack = null;
    clearTimeout(this.noteTimer);
    this.letGo();
    if (this.session && this.work) {
      void this.keepNow();
      void this.makeModel();
    }
    clearTimeout(this.keepTimer);
    this.view?.dispose();
    this.view = null;
    forgetShapes();
  }

  // ---- the view

  /** Times the phone has given the graphics back: what couldn't be drawn meanwhile is drawn then. */
  backs = 0;
  attach(canvas: HTMLCanvasElement): void {
    const phone = Math.min(window.innerWidth, window.innerHeight) < 600;
    try {
      this.view = new BuilderView(canvas, {
        pixelRatio: Math.min(phone ? 2 : 2, window.devicePixelRatio || 1),
        shadows: true,
      });
      this.view.calm = prefersReducedMotion();
      this.view.setNight(this.night);
      this.view.onBack = () => {
        this.backs++;
        void this.keepNow();
        this.notify();
      };
    } catch (e) {
      console.warn('The builder can’t draw here', e);
      this.blind = true;
    }
    this.framed = false;
    this.draw();
  }
  detach(): void {
    this.view?.dispose();
    this.view = null;
  }

  /** The canvas's size, and the part of it nothing covers (CSS px). */
  place(w: number, h: number, free: Rect): void {
    const first = !this.framed;
    const turned = this.size.w < this.size.h !== w < h;
    this.size = { w, h };
    this.rect = free;
    this.view?.resize(w, h, free);
    if (first && this.session && this.view) {
      this.framed = true;
      this.view.frame(this.session.recipe.pieces, { yaw: 0.5, tilt: 0.4 }, true);
    }
    // A phone was turned: what filled the screen one way runs off its sides the other way.
    else if (turned) this.frame();
  }
  get free(): Rect {
    return this.rect;
  }

  frame(): void {
    if (this.session) this.view?.frame(this.session.recipe.pieces);
  }

  draw(): void {
    const s = this.session;
    if (!s || !this.view) return;
    this.view.show(s.recipe, {
      hand: s.i >= 0 ? new Set([s.i]) : undefined,
      carried: s.carrying,
      over: s.meter.full > 1,
      pop: s.landed >= 0 && s.landed === s.i && !s.carrying,
    });
    if (!this.framed && this.size.w > 2) this.place(this.size.w, this.size.h, this.rect);
  }

  private changed(): void {
    const s = this.session;
    if (!s) return;
    this.draw();
    if (s.carrying) return;
    // One put on by a tap may have gone to a wall that looks away: the view comes round to it.
    const put = s.landed >= 0 && s.landed === s.i ? s.recipe.pieces[s.landed] : undefined;
    s.landed = -1;
    this.view?.keepInView(s.recipe.pieces);
    if (put && pieceOf(put).sits === 'wall') this.view?.seeWall(put.turn ?? 0);
    if (s.said && s.said.n !== this.said) {
      this.said = s.said.n;
      this.tell(s.said.text);
    }
    this.aimAtPlot();
    if (s.i < 0 && this.panel && !['paint', 'plot'].includes(this.panel)) this.panel = null;
    this.keepSoon();
    this.notify();
  }

  tell(text: string): void {
    this.note = { text, n: (this.note?.n ?? 0) + 1 };
    clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      this.note = null;
      this.notify();
    }, 3_600);
    this.notify();
  }

  // ---- fingers

  /** Is this spot on the piece in hand, give or take a finger? */
  onHand(x: number, y: number, near: number): boolean {
    const s = this.session;
    const v = this.view;
    if (!s || !v || s.i < 0 || this.looking) return false;
    const u = s.recipe.pieces[s.i];
    if (!u) return false;
    if (s.pick(v.ray(x, y), this.round(x, y, near)) === s.i) return true;
    // A small one is taken by the space round it.
    const r = v.rectOf(boxOf(u));
    const [gx, gy] = [Math.max(near, 22 - r.w / 2), Math.max(near, 22 - r.h / 2)];
    return r.w * r.h < 90 * 90 && x > r.x - gx && x < r.x + r.w + gx && y > r.y - gy && y < r.y + r.h + gy;
  }
  private round(x: number, y: number, near: number): Ray[] {
    const v = this.view;
    if (!v || near <= 0) return [];
    return [0, 1, 2, 3, 4, 5].map((k) =>
      v.ray(x + Math.cos((k * Math.PI) / 3) * near, y + Math.sin((k * Math.PI) / 3) * near),
    );
  }
  /** What is under a finger (or the mouse, `near` 0). */
  pickAt(x: number, y: number, near: number): number {
    if (!this.session || !this.view || this.looking) return -1;
    return this.session.pick(this.view.ray(x, y), this.round(x, y, near));
  }

  private offset: [number, number] = [0, 0];
  /** Where a piece is held by: its foot, or on a wall its middle. */
  private anchor(): [number, number] {
    const s = this.session!;
    const u = s.recipe.pieces[s.i]!;
    const b = shapeOf(u).box;
    const wall = b.z1 < 0.4 && b.z0 > -4 && this.hangs(s.i);
    return this.view!.toScreen(u.at[0], u.at[1] + (wall ? (b.y0 + b.y1) / 2 : 0), u.at[2]);
  }
  private hangs(i: number): boolean {
    const s = this.session!;
    return s.sits(i) === 'wall';
  }

  /** Take hold of the piece in hand where the finger is. (It stays where it is until it is carried off.) */
  lift(x: number, y: number): boolean {
    const s = this.session!;
    if (!s.recipe.pieces[s.i]) return false;
    const [ax, ay] = this.anchor();
    if (!s.lift(s.i, this.view!.ray(ax, ay))) return false;
    this.offset = [ax - x, ay - y];
    this.draw();
    return true;
  }
  /** Take one from the tray: it hangs over the finger, to be seen. */
  liftTile(tile: string, x: number, y: number, touch: boolean): boolean {
    const s = this.session;
    if (!s || !this.view || !s.liftNew(tile, this.view.eye())) return false;
    this.offset = [0, touch ? -46 : 0];
    this.panel = null;
    this.carryTo(x, y);
    return true;
  }
  carryTo(x: number, y: number): void {
    const v = this.view;
    if (!this.session || !v) return;
    const pull = Math.min(PULL.most, Math.max(PULL.least, v.metres() * 11));
    this.session.carry(v.ray(x + this.offset[0], y + this.offset[1]), v.eye(), pull);
  }
  drop(): void {
    const down = this.session?.drop();
    if (down) this.play('place');
  }
  cancel(): void {
    this.session?.cancel();
  }
  /**
   * What is carried goes back where it was, if anything is: the finger that has it may never be heard of again (the
   * tray it came from is gone, the page is put away), and nothing is kept while a piece is in the air.
   */
  letGo(): void {
    if (this.session?.carrying) this.session.cancel();
  }

  // ---- buttons

  tap(tile: string): void {
    const s = this.session;
    if (!s) return;
    if (s.tap(tile, this.view?.eye() ?? [0, -1])) this.play('place');
    else this.play('error');
  }
  /** When the panel on show was opened. */
  private opened = 0;
  open(panel: PanelId | null): void {
    // (The second press of a double click doesn't put away what the first brought out.)
    if (panel && this.panel === panel && this.game.presses.notFor(this.opened)) return;
    this.panel = this.panel === panel ? null : panel;
    this.opened = performance.now();
    this.notify();
  }
  setAllLike(on: boolean): void {
    this.allLike = on;
    this.notify();
  }
  setNight(on: boolean): void {
    this.night = on;
    this.view?.setNight(on);
    this.notify();
  }
  undo(): void {
    this.session?.undo();
  }
  redo(): void {
    this.session?.redo();
  }
  /** What goes along when the piece in hand is deleted, for the words on the button. */
  goesWith(): number {
    const s = this.session;
    if (!s || s.i < 0) return 0;
    return withDependants(s.recipe.pieces, [s.i]).size - 1;
  }

  // ---- the tray's pictures

  /** Draw these tiles' pictures in the building's own paint (drawn already in this paint: nothing to do). */
  pictures(shelf: ShelfId, canvases: Map<string, HTMLCanvasElement>, px: number): void {
    const s = this.session;
    if (!s || !this.view || this.view.lost) return;
    const key = JSON.stringify(s.recipe.paint ?? {}) + px;
    const list: TilePicture[] = [];
    for (const t of TILES) {
      if (t.shelf !== shelf) continue;
      const into = canvases.get(t.id);
      if (!into || into.dataset.drawn === key) continue;
      into.dataset.drawn = key;
      list.push({ use: inOwnColours(useOf(t), s.recipe.paint), into });
    }
    this.view.tiles(list, s.recipe.paint, px);
    this.paintedWith = key;
  }
  get paintKey(): string {
    return this.paintedWith;
  }

  // ---- keeping it

  /** Done: it is on the shelf from here on, though nothing was changed since it was opened. */
  finish(): void {
    const { session: s, work: w } = this;
    if (!s || !w) return;
    this.letGo();
    s.select(-1);
    if (!w.text) this.work = { ...w, text: recipeText(s.kept), at: Date.now() };
    this.panel = null;
    this.finishing = true;
    this.notify();
  }

  /** On the shelf at once: a surprise can't be asked for again. */
  keepAsIs(): void {
    this.keepSoon();
  }

  /** Written down at once; its picture and the database a moment after the last change. */
  private keepSoon(): void {
    const { session: s, work: w } = this;
    if (!s || !w) return;
    const text = recipeText(s.kept);
    if (text === w.text) return;
    if (s.empty && !w.text) return;
    this.write({ ...w, text, hash: null });
  }
  /** (Later than the one before it, always: by that it is known for the newer when the page is opened again.) */
  private write(w: Work): void {
    this.work = { ...w, at: Math.max(Date.now(), w.at + 1) };
    if (w.text) this.game.works.jot(this.work);
    clearTimeout(this.keepTimer);
    this.keepTimer = window.setTimeout(() => void this.keepNow(), KEEP_AFTER);
  }

  async keepNow(): Promise<void> {
    clearTimeout(this.keepTimer);
    const { session: s, work: w } = this;
    if (!s || !w?.text || s.carrying) return;
    if (s.empty && !w.picture) return;
    // (None can be taken while the phone has the graphics: the last one is better than a blank.)
    const picture = this.view?.picture(s.kept, CARD.w, CARD.h) || w.picture;
    this.draw();
    this.work = { ...this.work!, picture };
    await this.game.works.keep(this.work);
  }

  /** (As it will read when it is opened again: with nothing typed it still has a name.) */
  rename(name: string): void {
    if (!this.work) return;
    this.write({ ...this.work, name: cleanModelName(name) });
    this.notify();
  }
  aim(target: CustomTarget): void {
    if (!this.work || !this.session) return;
    this.work = { ...this.work, target, hash: null };
    const site = siteOf(target);
    if (site && (site.w !== this.session.kept.w || site.d !== this.session.kept.d)) {
      this.session.plot(site.w, site.d);
      this.frame();
    } else {
      this.aimAtPlot();
      this.write(this.work);
      this.notify();
    }
  }

  private making: Promise<StoredModel | null> | null = null;
  /** The building as the city draws it, made of the recipe as it is now. */
  async makeModel(): Promise<StoredModel | null> {
    const w = this.work;
    const s = this.session;
    if (!w?.text || !s || s.empty) return null;
    // (There already: only its name may be new.)
    if (w.hash && this.game.buildings.get(w.hash)) return modelOfWork(this.game, w);
    await this.making;
    const work = modelOfWork(this.game, w);
    this.making = work;
    const m = await work;
    this.making = null;
    if (m && this.work?.id === w.id)
      this.work = { ...this.work, made: m.hash, ...(this.work.text === w.text ? { hash: m.hash } : {}) };
    this.notify();
    return m;
  }
}
