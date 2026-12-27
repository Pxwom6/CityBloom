import { HOME_KIND, type HomeThing } from '../data/homeThings';
import type { Game } from '../game';
import { openSite, type Opened, type Site } from '../inside/site';
import type { RoomRecipe } from '../inside/recipe';
import type { RoomSound } from '../inside/sounds';
import type { Rect, RoomView } from '../inside/view';
import type { Command, CommandResult } from '../sim/commands';
import type { CivicData } from '../sim/protocol';
import type { FurnishRoom } from '../ui/home/Furnish';
import { NEW, type Arranger } from './arrange';
import { nextPictures, pictureOf } from './pictures';
import { furnished, homeRecipe } from './rooms';
import type { Stand } from './settle';

/** What of the room's screen a room of the mayor's house works on (`RoomStage`). */
export interface HomeStage {
  readonly view: RoomView | null;
  /** The room is another now: what is drawn, walked on and tapped. */
  redo(opened: Opened): void;
  play(sound: RoomSound, note?: number): void;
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
  private piece = new Map<number, number>();
  private slid = false;
  private rest = 0;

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
    const empty = homeRecipe(this.base, this.room, this.now?.did ?? [], home!.shelf);
    const { recipe, piece } = furnished(empty, this.room, more ? [...this.mine, more] : this.mine);
    this.piece = piece;
    return openSite(this.site, recipe, true);
  }

  /** May this player move things about? (Whoever only looks at the city can't.) */
  get may(): boolean {
    return !this.game.readOnly && !!this.now;
  }
  get money(): number | null {
    const { world } = this.game;
    return world.options.sandbox ? null : world.stats.treasury;
  }
  picture(kind: string): string | undefined {
    return pictureOf(kind);
  }

  /** Every frame: has the city got other things in here by now? */
  look(): void {
    const { now } = this;
    if (now === this.last || this.waiting || this.arranger?.busy) return;
    const was = JSON.stringify([this.last?.things, this.last?.did]);
    this.last = now;
    if (was === JSON.stringify([now?.things, now?.did])) return;
    this.mine = [...(now?.things ?? [])];
    this.remake();
    this.stage.notify();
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
    this.stage.redo(this.open());
    view.setPose({ yaw: 0.2, tilt: 0.86, near: 1 });
    this.stage.notify();
  }
  end(): void {
    this.arranging = false;
    this.stage.redo(this.open());
    this.stage.refit();
    this.stage.notify();
  }
  /** The part of the screen the room has while the tray is out. */
  fit(w: number, h: number, free: Rect): void {
    this.view.resize(w, h, free);
  }
  frame(dt: number): void {
    this.look();
    // (The tray's pictures, a few at a time, between two pictures of the room and while no thumb is at work.)
    if ((this.rest += dt) > 0.12 && this.arranger && !this.arranger.busy) {
      this.rest = 0;
      if (nextPictures(this.view)) {
        this.remake();
        this.stage.notify();
      }
    }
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
    this.stage.redo(this.open(more));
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
        return this.arranger?.bought(null, n0);
      }
      this.game.audio?.play('place');
      // (Sold again while the shop was wrapping it; or turned, or moved.)
      if (!put) return this.sell(n);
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
      this.mine = this.mine.filter((t) => t.n !== n);
      this.remake();
      this.play(HOME_KIND.get(was.kind)?.cost ? 'till' : 'swish');
    }
    if (n >= 0) void this.send({ type: 'homeSell', civic: this.civic, n });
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
