import { HOME } from '../data/home';
import {
  fetches,
  fitsThere,
  HOME_KIND,
  ROOM_FULL,
  roomFor,
  SOLD_ON,
  type HomeKind,
  type HomeThing,
} from '../data/homeThings';
import type { Game } from '../game';
import { carriedOver, type Carried } from '../inside/carried';
import { openSite, type Opened, type Site } from '../inside/site';
import type { Built, RoomRecipe } from '../inside/recipe';
import type { RoomSound } from '../inside/sounds';
import type { Rect, RoomView } from '../inside/view';
import type { Command, CommandResult } from '../sim/commands';
import type { CivicData } from '../sim/protocol';
import type { FurnishRoom } from '../ui/home/Furnish';
import { NEW, ready, type Arranger } from './arrange';
import { furnished, homeRecipe } from './rooms';
import { middleOf, settle, type Stand } from './settle';

/** What of the room's screen a room of the mayor's house works on (`RoomStage`). */
export interface HomeStage {
  readonly view: RoomView | null;
  /** The room is another now: what is drawn, walked on and tapped. `was`: what of it was there before. */
  redo(opened: Opened, was: Carried): void;
  /** The player's hands and feet rest. */
  settle(): void;
  play(sound: RoomSound, note?: number): void;
  /** A toy is touched: on or off, for everybody in the room. */
  press(toy: number): void;
  /** The picture has its usual place on the screen again. */
  refit(): void;
  notify(): void;
}

/**
 * One of the two rooms of the mayor's house (docs/plans/mayors-house.md) while somebody is in it: what stands in it is
 * the city's to say, so it is made anew whenever that changes, whoever changed it; and while this player arranges it,
 * what they have just done is shown before the city has heard of it.
 */
export class HomeRoom implements FurnishRoom {
  readonly room: number;
  /** Things are being put about: the room's own hands rest. */
  arranging = false;
  /** (Set by the screen that draws the tray: `Furnish`.) */
  arranger: Arranger | null = null;
  private readonly civic: number;
  private last: CivicData['home'];
  private mine: HomeThing[];
  /** Commands on their way: until they are answered, what is shown is this player's own. */
  private waiting = 0;
  /** The last number given to something that has only just been bought. */
  private fresh = -10;
  /** The room as it was last made: its recipe's piece for each thing, and how many of its pieces are nobody's. */
  private piece = new Map<number, number>();
  private own = 0;
  private built: Built | null = null;
  private did = '';
  private slid = false;
  /** What this player has sold since they began to put things about, where it stood, and which of its toys were on. */
  private sold: { t: HomeThing; on: boolean[] }[] = [];
  private warm = false;
  /** For how long there has been no such house (s). */
  private gone = 0;

  constructor(
    private readonly game: Game,
    private readonly stage: HomeStage,
    private readonly site: Site,
    private readonly base: RoomRecipe,
  ) {
    this.civic = site.home!.civic;
    this.room = site.home!.room;
    this.last = this.now;
    this.mine = [...(this.last?.things ?? [])];
  }

  private get now(): CivicData['home'] {
    return this.game.world.civics.get(this.civic)?.home;
  }

  /** The room as it is, with `more` in it that nobody has bought yet. */
  open(more?: HomeThing | null): Opened {
    const { home } = this.site;
    const did = this.now?.did ?? [];
    const empty = homeRecipe(this.base, this.room, did, home!.shelf);
    const { recipe, piece } = furnished(empty, this.room, more ? [...this.mine, more] : this.mine);
    this.piece = piece;
    this.own = empty.pieces.length;
    this.did = did.join();
    const opened = openSite(this.site, recipe, true);
    this.built = opened.built;
    return opened;
  }

  /** May this player move things about? (Whoever only looks at the city can't.) */
  get may(): boolean {
    return !this.game.readOnly && !!this.now;
  }
  get money(): number | null {
    const { world } = this.game;
    return world.options.sandbox ? null : world.stats.treasury;
  }
  /** Why one of these can't be bought, or null. */
  whyNot(k: HomeKind): string | null {
    const { money } = this;
    if (money !== null && money < k.cost) return 'Not enough money for that yet.';
    return roomFor(this.mine, this.room, k) ? null : `${ROOM_FULL}.`;
  }

  /** Has the city got other things in here by now? */
  private look(): void {
    const { now } = this;
    if (now === this.last || this.waiting) return;
    this.last = now;
    const was = this.mine;
    this.mine = [...(now?.things ?? [])];
    // (What this player has done comes back from the city: it is shown already.)
    if (this.inHere(was) === this.inHere(this.mine) && this.did === (now?.did ?? []).join()) return;
    if (this.arranger) this.arranger.others();
    else this.remake();
    this.stage.notify();
  }
  private inHere(things: readonly HomeThing[]): string {
    const here = things.filter((t) => t.room === this.room).sort((a, b) => a.n - b.n);
    return here.map(({ n, kind, x, z, turn }) => [n, kind, x, z, turn].join()).join(';');
  }

  /** For the tests: what stands in here, and where on the canvas. */
  seen(): (HomeThing & { at: [number, number] })[] {
    const out: (HomeThing & { at: [number, number] })[] = [];
    for (const t of this.mine) {
      const mover = t.room === this.room ? this.moverOf(t.n) : -1;
      const box = mover < 0 ? null : this.view.boxOf(mover);
      if (!box) continue;
      const [x0, y0, x1, y1] = this.view.frameOf(box.min, box.max);
      out.push({ ...t, at: [(x0 + x1) / 2, (y0 + y1) / 2] });
    }
    return out;
  }

  // ---- arranging

  begin(): void {
    const { view } = this;
    this.arranging = true;
    this.stage.settle();
    view.setPose({ yaw: 0.2, tilt: 0.86, near: 1 });
    // (The room is what is looked at, not whoever walked about in it.)
    view.follow(0, 0);
    this.stage.notify();
  }
  end(): void {
    this.arranging = false;
    this.sold = [];
    this.remake();
    this.stage.refit();
    this.stage.notify();
  }
  /** The part of the screen the room has while the tray is out. */
  fit(w: number, h: number, free: Rect): void {
    this.view.resize(w, h, free);
  }
  /** Every frame, whether things are being put about or not. */
  frame(dt: number): void {
    if (!this.warm) {
      this.warm = true;
      ready(this.view);
    }
    // Somebody has cleared the whole house away: nobody stays behind in a room of it. (A moment's grace, for a city that
    // is only being put right.)
    if (!this.now) {
      if (this.gone < 1 && (this.gone += dt) >= 1) {
        this.arranger?.lost();
        this.game.toast('The house has been cleared away, so you’re outside.', 'info');
        this.game.comeOut();
      }
      return;
    }
    this.gone = 0;
    this.look();
    this.arranger?.frame(dt);
  }

  // ---- as the arranger's host

  get view(): RoomView {
    return this.stage.view!;
  }
  things(): readonly HomeThing[] {
    return this.mine;
  }
  remake(more?: HomeThing | null): void {
    const { piece, own, built } = this;
    const opened = this.open(more);
    if (!built) return;
    // Which piece each one was: the room's own by their order, the things by their numbers.
    const pieces = opened.recipe.pieces.map((_, i) => (i < own && i < this.own ? i : -1));
    for (const [n, i] of this.piece) pieces[i] = piece.get(n) ?? -1;
    this.stage.redo(opened, carriedOver(built, opened.built, pieces));
  }
  moverOf(n: number): number {
    return this.view.room?.loose?.[this.piece.get(n) ?? -1]?.mover ?? -1;
  }
  play(sound: RoomSound, note = 0): void {
    this.stage.play(sound, note);
  }
  changed(): void {
    this.stage.notify();
  }

  move(n: number, to: Stand): void {
    const { x, z, turn } = to;
    this.mine = this.mine.map((t) => (t.n === n ? { ...t, x, z, turn } : t));
    // (Not yet bought, as far as the city knows: it is told once it is.)
    if (n < 0) return;
    void this.send({ type: 'homePut', civic: this.civic, n, room: this.room, x, z, turn });
  }

  buy(kind: string, at: Stand): void {
    const { x, z, turn } = at;
    const { room, civic } = this;
    // It stands there under a number of this page's until the city has given it one.
    const n0 = --this.fresh;
    this.mine = [...this.mine, { n: n0, kind, room, x, z, turn }];
    this.known(NEW, n0);
    this.arranger?.bought(n0);
    void this.send({ type: 'homePut', civic, kind, room, x, z, turn }).then((r) => {
      const put = this.mine.find((t) => t.n === n0);
      const n = r.ok ? (r.info!.n as number) : null;
      if (n === null) {
        this.mine = this.mine.filter((t) => t !== put);
        this.forget(n0);
        return this.arranger?.bought(null, n0);
      }
      this.game.audio?.play('place');
      // (Sold again while the shop was wrapping it; or turned, or moved.)
      if (!put) {
        this.sold = this.sold.map((s) => (s.t.n === n0 ? { ...s, t: { ...s.t, n } } : s));
        return this.sell(n);
      }
      this.mine = this.mine.map((t) => (t === put ? { ...put, n } : t));
      this.known(n0, n);
      this.arranger?.bought(n, n0);
      if (put.x !== x || put.z !== z || put.turn !== turn) this.move(n, put);
    });
  }
  /** The picture's piece that was known by one number is known by another. */
  private known(was: number, n: number): void {
    const p = this.piece.get(was);
    if (p !== undefined) this.piece.set(n, p);
  }

  sell(n: number): void {
    const was = this.mine.find((t) => t.n === n);
    if (was) {
      this.sold = [...this.sold, { t: was, on: this.toysOf(n).map((i) => this.view.isOn(i)) }].slice(
        -HOME.back,
      );
      this.mine = this.mine.filter((t) => t.n !== n);
      this.remake();
      this.play(HOME_KIND.get(was.kind)?.cost ? 'till' : 'swish');
    }
    if (n < 0) return;
    void this.send({ type: 'homeSell', civic: this.civic, n }).then((r) => {
      // (A friend was quicker: it was theirs to sell, and is theirs to have back.)
      if (!r.ok) this.forget(n);
    });
  }
  private forget(n: number): void {
    this.sold = this.sold.filter((s) => s.t.n !== n);
    this.stage.notify();
  }
  /** Where a thing's toys are among the room's. */
  private toysOf(n: number): number[] {
    const [a, b] = this.view.room?.loose?.[this.piece.get(n) ?? -1]?.toys ?? [0, 0];
    return Array.from({ length: b - a }, (_, k) => a + k);
  }

  /** What was sold last can be had back for what it fetched, as long as things are being put about. */
  get back(): { name: string; price: number } | null {
    const kind = HOME_KIND.get(this.sold.at(-1)?.t.kind ?? '');
    return kind ? { name: kind.name, price: this.money === null ? 0 : fetches(kind) } : null;
  }
  putBack(): void {
    const last = this.sold.at(-1);
    if (!last) return;
    const { t, on } = last;
    const kind = HOME_KIND.get(t.kind)!;
    if (!roomFor(this.mine, this.room, kind)) return this.arranger?.say(`${ROOM_FULL}.`);
    // Where it stood, or, if a friend has put something there, as near as it fits.
    const { room, mine } = this;
    const at = fitsThere(room, kind, t, mine)
      ? t
      : settle(room, kind, middleOf(room, kind, t), t.turn, mine, { last: t });
    if (!at) return this.arranger?.say('There’s no room for that in here.');
    const { x, z, turn } = at;
    this.sold = this.sold.slice(0, -1);
    this.mine = [...mine, { ...t, x, z, turn }];
    if (this.arranger) this.arranger.comes(t.n);
    else this.remake();
    // (A lamp that was on is on.)
    this.toysOf(t.n).forEach((i, k) => {
      if (this.view.room!.toys[i]!.kind === 'switch' && this.view.isOn(i) !== on[k]) this.stage.press(i);
    });
    // (Sold before the shop had given it a number: the shop has never heard of it.)
    if (t.n < 0) return;
    const { civic } = this;
    void this.send({ type: 'homePut', civic, n: t.n, back: true, room, x, z, turn }).then((r) => {
      if (r.ok || r.reason === SOLD_ON) return;
      this.sold = [...this.sold, last];
      this.stage.notify();
    });
  }

  private async send(cmd: Command): Promise<CommandResult> {
    this.waiting++;
    const r = await this.game.order(cmd);
    this.waiting--;
    // (Somebody else was there first, or the money is gone: as the city has it, then.)
    if (!r.ok) this.last = undefined;
    return r;
  }

  // ---- the way down

  /** A thing of the house's own was tapped: is that all there is to it? */
  tapped(name: string): boolean {
    if (name !== 'the slide' || this.slid) return false;
    this.slid = true;
    this.play('slide');
    this.play('whee');
    this.game.home.slide(this.civic);
    return true;
  }
}
