import { touchScreen } from '../client/touchWords';
import { Vector3 } from 'three';
import { openYaw } from '../client/openView';
import {
  bent,
  fromLine,
  landed,
  offer,
  ownOf,
  pulled,
  runAt,
  settled as settle,
  siteOfOwn,
  type Drawn,
  type Landing,
  type Own,
} from '../client/parkSketch';
import { several } from '../sim/words';
import { START_R } from '../render/parkChalk';
import { bestSpot, fieldBox, gateOffers, roomier, type Spot, type ToPlace } from '../client/parkPlaces';
import {
  COASTER_FIRST,
  COASTER_LAST,
  coasterName,
  FUNFAIR,
  PARK,
  PARK_NAMES,
  PARK_THING,
  READY_COASTERS,
  type CoasterLookId,
  type ParkKind,
} from '../data/park';
import type { Game } from '../game';
import type { ParkPicture } from '../render/parkPicture';
import type { Command, CommandResult } from '../sim/commands';
import type { ORect, Vec2 } from '../sim/geom';
import {
  boxOf,
  brushOf,
  frameOf,
  gateOf,
  landOf,
  lineOf,
  nameOf,
  billOf,
  passageOf,
  pathFits,
  rectOf,
  siteOf,
  snapTo,
  spin,
  squaresOf,
  standing,
  toPark,
  toWorld,
  whyNot,
  type ParkFrame,
  type ParkThing,
  type Turn,
} from '../sim/park/plan';
import { readRing, type Mood, type P2, type Ring, type Trick } from '../sim/park/ring';
import { openMap } from '../ui/onMap';
import { POOR, gateNo, gateRisk } from './parkRisk';
import { nextStroke } from './strokes';
import type { ToolPointer } from './tool';

/** What the row shows, and what a finger on the map does: look round, put something down, draw a path or the field. */
export type ParkTab = 'coasters' | 'rides' | 'stalls' | 'path' | 'field';
/** Something picked from the row. */
export type Wish = { kind: ParkKind } | { kind: 'coaster'; ready: CoasterLookId };

interface InHand {
  /** What was picked from the row; null for one that is moved, and for a coaster of the player's own. */
  wish: Wish | null;
  /** The thing being moved, or null for a new one. */
  moving: number | null;
  /** What it is, for its site and its picture. */
  what: ToPlace & { look?: CoasterLookId };
  spot: Spot;
  /** A coaster of one's own, to be pulled about; `rev` when it stands already (as it was when it was picked up). */
  own?: Own;
  rev?: number;
}
interface Said {
  key: string;
  ok: boolean;
  why: string;
  cost: number;
  way: number[];
  joined: boolean;
  /** What people couldn't get to any more. */
  cut: number[];
  /** The travelling fair's present. */
  gift?: true;
}

const OK = '#5fdc93';
const BAD = '#ff5f6b';
const WAY = '#ffe08a';
const GROW = '#8be07c';
/** The park is looked at from rather higher than a street: over the houses across the road. */
const TILT = 0.32;
/** A finger that presses this near a thing in hand has hold of it (m). */
const GRAB = 8;
/** … and this near a bead, or the track of a coaster of one's own (px). */
const BEAD = 30;
const TRACK_PX = 34;
/** A press that moves less than this is a tap (px). */
const STILL = 9;
/** A drawn coaster is moved at most so far to where it fits (m). */
const NUDGE = 24;
/** Drawing: the camera looks down on the park as steeply as it goes. */
const DOWN = 0.6;
/** What is said when a dot is let go and that isn't simply where it stays. */
const LANDED: Record<Exclude<Landing, 'fine'>, string> = {
  one: 'Two dots made one',
  less: 'Took a bit out, so that it all fits',
  far: 'No further: the train couldn’t get round',
};
const siteWhat = (own: Own): InHand['what'] => ({
  kind: 'coaster',
  ring: own.ring,
  look: own.look,
  ...siteOfOwn(own),
});

const rings = new Map<CoasterLookId, Ring>();
/** A ready-made coaster's ring as the city will have it (so that its picture is the one made already). */
function ringOf(id: CoasterLookId): Ring {
  let r = rings.get(id);
  if (!r) rings.set(id, (r = readRing(READY_COASTERS.find((c) => c.id === id)!.ring)!));
  return r;
}
const points = (l: readonly Vec2[]): P2[] => l.map((p) => [p.x, p.z]);
const bills = new Map<CoasterLookId, number>();
/** What the row says a thing costs (the ground made level and its path come to it where it is put). */
export function priceOfWish(w: Wish): number {
  if (w.kind !== 'coaster') return PARK_THING.get(w.kind)!.cost;
  if (!bills.has(w.ready)) bills.set(w.ready, billOf(ringOf(w.ready)).cost);
  return bills.get(w.ready)!;
}
/** What is said of a thing in the park that has just been built: whether guests can come to it. */
export function parkReady(name: string, joined: boolean): string {
  const [is, it] = several(name) ? ['are', 'them'] : ['is', 'it'];
  return joined ? `${name} ${is} open` : `${name} ${is} built, but no path goes to ${it}: draw one`;
}
export const nameOfWish = (w: Wish): string =>
  w.kind === 'coaster' ? READY_COASTERS.find((r) => r.id === w.ready)!.name : PARK_THING.get(w.kind)!.name;

/**
 * The theme park by touch and by mouse. With a mouse what is picked follows the pointer and a click builds it. With a
 * finger the best place is offered at once; the thing can be dragged about by itself, a tap elsewhere brings it there,
 * and the row at the bottom has the three buttons that matter: put it back, turn it, build it.
 */
export class ParkHands {
  tab: ParkTab = 'rides';
  /** Laying, or taking up again (paths and the field). */
  on = true;
  hand: InHand | null = null;
  /** What the city says to it: its price, or why not. */
  said: Said | null = null;
  private busy = false;
  /** The gate before there is a park: where it would stand. */
  gate: {
    x: number;
    z: number;
    ok: boolean;
    why: string;
    cost: number;
    at: ParkFrame | null;
    /** How much field it would have, and how many buildings would go. */
    squares: number;
    homes: number;
    /** The travelling fair leaves a ride behind for it. */
    present: boolean;
  } | null = null;
  private gateSeq = 0;
  /** A finger has hold of what is in hand: how far from its middle. */
  private grab: Vec2 | null = null;
  private line: Vec2[] | null = null;
  /** Drawing a coaster: the mood it will be in, and what was wrong with the last line. */
  sketch: { mood: Mood; say: string | null } | null = null;
  private mood: Mood = 'classic';
  /** The corner a finger has hold of; and where the finger came down. */
  private bead = -1;
  /** The coaster as it was when that corner was taken hold of. */
  private before: Own | null = null;
  private pressed: { x: number; y: number; moved: boolean } | null = null;
  private pointer: ToolPointer | null = null;
  private seq = 0;

  constructor(private game: Game) {
    game.world.on('park', () => this.changed());
    game.world.on('stats', () => this.paid());
  }

  // ---------------------------------------------------------------- what kind of tool it is just now

  private get drawing(): boolean {
    return (
      !!this.game.world.park && (this.tab === 'path' || this.tab === 'field' || !!this.sketch) && !this.hand
    );
  }
  get usesLeftDrag(): boolean {
    return this.drawing || !!this.grab || this.bead >= 0;
  }
  get clickOnly(): boolean {
    return !this.usesLeftDrag;
  }
  private get out(): boolean {
    return this.game.tools.activeId === 'park';
  }
  get treasury(): number {
    return this.game.world.stats.treasury;
  }
  /** Is it played with a finger? (A phone's first tap may be on the row, before the map has felt one.) */
  private get byTouch(): boolean {
    return this.game.pointerType === 'touch' || touchScreen();
  }
  private get picture(): ParkPicture | null {
    return this.game.renderer.life.park.picture;
  }
  private get frame(): ParkFrame | null {
    return frameOf(this.game.world.park);
  }

  activate(): void {
    window.addEventListener('pointerdown', this.onPress, true);
    this.game.renderer.ghost.showSelection(null);
    if (!this.game.world.park) {
      if (this.byTouch) void this.offerGate();
      return;
    }
    this.game.tools.dragging();
    this.look();
  }

  deactivate(): void {
    window.removeEventListener('pointerdown', this.onPress, true);
    this.letGo();
    this.gate = null;
    this.gateSeq++;
    this.line = null;
    this.game.renderer.ghost.showFootprint(null, 'ok');
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
    if (this.tab === 'path' || this.tab === 'field') this.tab = 'rides';
  }

  cancel(): boolean {
    if (this.hand) {
      this.letGo();
      return true;
    }
    if (this.line) {
      this.pointerCancel();
      return true;
    }
    if (this.sketch) {
      this.letGo();
      return true;
    }
    return false;
  }

  /** The park in the middle of the view, seen from its gate, if it isn't on the screen. */
  look(always = false): void {
    const { park } = this.game.world;
    const f = this.frame;
    if (!park || !f) return;
    const b = fieldBox(park);
    const mid = toWorld(f, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2);
    const c = this.game.renderer.controller;
    const at = c.groundToScreen(mid.x, mid.z);
    const { free } = openMap();
    const seen = at.x > free.left && at.x < free.right && at.y > free.top && at.y < free.bottom;
    if (seen && !always && c.current.distance < 900) return;
    const wide = Math.max(b.u1 - b.u0, (b.v1 - b.v0) * 1.5);
    const distance = Math.max(190, wide * 1.55);
    c.setPose({ x: mid.x, z: mid.z, distance, yaw: this.openTo(f, b, distance), tilt: TILT });
  }

  /** The way to look at the park with the least in between (a camera's yaw). */
  get openWay(): number {
    const { park } = this.game.world;
    const f = this.frame;
    return park && f ? this.openTo(f, fieldBox(park), 260) : 0;
  }

  /** From the gate into a stretch of the park, or a little to the side where a tower stands in the way. */
  private openTo(f: ParkFrame, b: ReturnType<typeof fieldBox>, distance: number, tilt = TILT): number {
    const { controller: c, silly } = this.game.renderer;
    const yaw = Math.PI - f.angle;
    if (!silly.town) return yaw;
    const places = [0.15, 0.5, 0.85].flatMap((k) =>
      [0.2, 0.75].map((l) => {
        const p = toWorld(f, b.u0 + (b.u1 - b.u0) * k, b.v0 + (b.v1 - b.v0) * l);
        return { ...p, y: this.game.world.ground.h(p.x, p.z) };
      }),
    );
    return openYaw(silly.town.highest, places, yaw, c.pitchFor({ ...c.goal, distance, tilt }));
  }

  setTab(t: ParkTab): void {
    this.letGo();
    this.tab = t;
    this.on = true;
    this.game.select(null);
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
    this.game.tools.dragging();
    this.game.drawNow();
  }
  setOn(on: boolean): void {
    this.on = on;
    this.game.drawNow();
  }

  /** What a thing is called in a question, and its site (for the clearing tool). */
  about(id: number): { name: string; rect: ORect } | null {
    const f = this.frame;
    const t = this.game.world.park?.things.get(id);
    if (!f || !t) return null;
    const name =
      t.kind === 'gate'
        ? 'the whole theme park'
        : t.kind === 'coaster'
          ? coasterName(t.called ?? [0, 0])
          : `the ${nameOf(t).toLowerCase()}`;
    return { name, rect: rectOf(f, t) };
  }

  /** A spot of the park's on the screen (tests). */
  toScreen(u: number, v: number): Vec2 | null {
    const f = this.frame;
    if (!f) return null;
    const at = toWorld(f, u, v);
    const { x, y } = this.game.renderer.controller.groundToScreen(at.x, at.z);
    return { x, z: y };
  }

  // ---------------------------------------------------------------- something in hand

  private whatIs(w: Wish): InHand['what'] {
    if (w.kind !== 'coaster') return { kind: w.kind };
    const r = READY_COASTERS.find((c) => c.id === w.ready)!;
    return { kind: 'coaster', ring: ringOf(w.ready), look: w.ready, w: r.w, d: r.d };
  }

  /** The middle of what the player is looking at, on the park's own metres. */
  private looking(): Vec2 {
    const { free } = openMap();
    const g = this.game.renderer.controller.screenToGround(
      (free.left + free.right) / 2,
      free.top + (free.bottom - free.top) * 0.55,
    );
    const f = this.frame!;
    const b = fieldBox(this.game.world.park!);
    const p = g ? toPark(f, g.x, g.z) : { x: 0, z: 40 };
    return { x: Math.min(b.u1, Math.max(b.u0, p.x)), z: Math.min(b.v1, Math.max(b.v0, p.z)) };
  }

  holds(w: Wish): boolean {
    const h = this.hand?.wish;
    return !!h && h.kind === w.kind && (h.kind !== 'coaster' || h.ready === (w as { ready?: string }).ready);
  }

  /** Pick something from the row: by touch it stands where there is room for it, at once. */
  async pick(w: Wish): Promise<void> {
    const { park } = this.game.world;
    if (!park) return;
    if (this.holds(w)) return this.letGo();
    this.letGo();
    this.game.select(null);
    const what = this.whatIs(w);
    const seq = ++this.seq;
    const b = fieldBox(park);
    // (A coaster goes at the back, where it hides nothing.)
    const at =
      what.kind === 'coaster' ? { x: (b.u0 + b.u1) / 2, z: b.v1 - siteOf(what)[1] / 2 } : this.looking();
    const spot = bestSpot(park, what, at);
    if (!spot) return this.makeRoom(w, what, seq);
    this.hand = { wish: w, moving: null, what, spot };
    // (The mouse is on the row still: its hint waits until it is over the map.)
    this.pointer = null;
    this.shown();
    if (this.byTouch) this.bringIn();
  }

  /** No room for it: the field is made big enough, if the player likes. */
  private async makeRoom(w: Wish, what: InHand['what'], seq: number): Promise<void> {
    const { game } = this;
    for (const o of roomier(game.world.park!, what).slice(0, 14)) {
      if (!o.squares.length) continue;
      const cmd: Command = { type: 'paintPark', on: true, squares: o.squares };
      const r = await game.client.preview(cmd);
      if (seq !== this.seq || !this.out) return;
      if (!r.ok || r.info?.squares !== o.squares.length) {
        if (!r.ok && r.reason === POOR) break;
        continue;
      }
      const homes = (r.info?.demolish as number) ?? 0;
      const f = this.frame!;
      this.picture?.marks.show(f, [{ keys: o.squares, land: true, colour: GROW }]);
      const mid = toWorld(f, o.spot.u, o.spot.v);
      game.renderer.controller.setPose({
        x: mid.x,
        z: mid.z,
        distance: Math.max(260, siteOf(what)[0] * 2.3),
      });
      const [x, y] = [innerWidth / 2, innerHeight / 2];
      const done = () => this.picture?.marks.show(null, []);
      game.ask({
        x,
        y,
        text: `${nameOfWish(w)} needs more room. Make the park bigger for $${r.cost.toLocaleString('en-US')}?${homes ? ` ${homes} building${homes > 1 ? 's' : ''} would have to go.` : ''}`,
        yes: 'Make room',
        no: 'Not now',
        danger: homes > 0,
        about: [mid],
        onYes: () => {
          done();
          void game.act(cmd).then((res): void => {
            if (!res.ok) return void game.toast(res.reason, 'bad', 4000);
            game.audio?.play('zone');
            this.hand = { wish: w, moving: null, what, spot: o.spot };
            this.shown();
          });
        },
        onNo: done,
      });
      return;
    }
    game.audio?.play('error');
    game.toast(`No room for ${nameOfWish(w)}: make the park bigger with Field, or move something`, 'bad', 5000); // prettier-ignore
  }

  /** Take something that stands up, to put it somewhere else. */
  move(id: number): void {
    const t = this.game.world.park?.things.get(id);
    if (!t || t.kind === 'gate') return;
    this.letGo();
    this.game.select(null);
    if (!this.out) this.game.tools.use('park');
    this.hand = {
      wish: null,
      moving: id,
      what: { kind: t.kind, ring: t.ring, look: t.look, w: t.w, d: t.d },
      spot: { u: t.u, v: t.v, turn: t.turn },
    };
    this.shown();
    if (this.byTouch) this.bringIn();
  }

  letGo(): void {
    this.seq++;
    this.said = null;
    this.grab = null;
    this.bead = -1;
    this.sketch = null;
    this.picture?.chalk.clear();
    if (this.hand) {
      this.hand = null;
      this.game.setHint(null);
    }
    this.picture?.hold(null);
    this.picture?.marks.show(null, []);
    this.game.tools.dragging();
    this.game.drawNow();
  }

  turn(): void {
    const { hand } = this;
    if (!hand) return;
    const turn = ((hand.spot.turn + 1) % 4) as Turn;
    // (About its middle, as near as the squares let it.)
    const at = snapTo({ ...hand.what, turn }, hand.spot.u, hand.spot.v);
    hand.spot = { u: at.x, v: at.z, turn };
    this.shown();
  }

  /** Bring what is in hand into the open part of the screen. */
  private bringIn(): void {
    const { hand } = this;
    const f = this.frame;
    if (!hand || !f) return;
    const c = this.game.renderer.controller;
    const at = toWorld(f, hand.spot.u, hand.spot.v);
    const { free } = openMap();
    const p = c.groundToScreen(at.x, at.z);
    const [mx, my] = [(free.right - free.left) * 0.2, (free.bottom - free.top) * 0.3];
    const most = Math.max(...siteOf(hand.what));
    const far = c.current.distance > Math.max(420, most * 4);
    const near = c.current.distance < most * 1.7;
    const seen = p.x > free.left + mx && p.x < free.right - mx && p.y > free.top + my && p.y < free.bottom - my * 0.5; // prettier-ignore
    if (seen && !far && !near) return;
    c.setPose({ x: at.x, z: at.z, ...(far || near ? { distance: Math.max(180, most * 2.4) } : {}) });
  }

  command(): Command | null {
    const { hand } = this;
    if (!hand) return null;
    const { u, v, turn } = hand.spot;
    if (hand.own) {
      const { ring, look, called } = hand.own;
      return hand.rev === undefined
        ? { type: 'placeRide', kind: 'coaster', u, v, turn, coaster: { ring, look, called } }
        : { type: 'setCoaster', id: hand.moving!, rev: hand.rev, ring, look, called };
    }
    if (hand.moving !== null) return { type: 'moveRide', id: hand.moving, u, v, turn };
    const w = hand.wish!;
    return w.kind === 'coaster'
      ? { type: 'placeRide', kind: 'coaster', u, v, turn, coaster: { ready: w.ready } }
      : { type: 'placeRide', kind: w.kind, u, v, turn, ...(this.free(w) ? { gift: true } : {}) };
  }

  /** The travelling fair's present, still to be put up: the row gives it for nothing. */
  free(w: Wish): boolean {
    return w.kind === FUNFAIR.ride && !!this.game.world.park?.present;
  }

  /** It stands somewhere else: its picture at once, its price when the city has worked it out. */
  private shown(): void {
    const { hand } = this;
    const { park } = this.game.world;
    const f = this.frame;
    if (!hand || !park || !f) return;
    const t = { ...hand.what, ...hand.spot };
    const { own } = hand;
    const n = own?.ring.corners.length ?? 0;
    const run = own?.run ?? null;
    this.picture?.hold(t, this.bead >= 0, run === null ? null : (i) => runAt(own!.coaster, i, n) === run);
    this.picture?.chalk.pin(own && run === null ? this.beads() : [], this.bead);
    this.mark();
    this.game.drawNow();
    if (this.bead < 0) void this.price();
  }

  /** Where the corners of a coaster of one's own are in the world. */
  private beads(): Vec2[] {
    const { hand } = this;
    const f = this.frame;
    if (!hand?.own || !f) return [];
    return hand.own.ring.corners.map((c) => {
      const p = spin(hand.spot, c.x, c.z);
      return toWorld(f, p.x, p.z);
    });
  }

  private mark(): void {
    const { hand, said } = this;
    const { park } = this.game.world;
    const f = this.frame;
    if (!hand || !park || !f) return;
    const t = { ...hand.what, ...hand.spot };
    const no = whyNot(park, t, hand.moving ?? -1);
    const still = hand.moving !== null && said?.why === 'It is already here';
    const good = !no && (said?.ok !== false || still);
    const under = t.kind === 'coaster' ? [...passageOf(t as ParkThing).keys()] : squaresOf(boxOf(t));
    this.picture?.marks.show(f, [
      { keys: under.filter((k) => k >= 0), colour: good ? OK : BAD },
      ...(good && said?.ok ? [{ keys: said.way, colour: WAY }] : []),
    ]);
  }

  private async price(): Promise<void> {
    const cmd = this.command();
    if (!cmd || this.busy) return;
    const key = JSON.stringify(cmd);
    if (this.said?.key === key) return;
    const bad = this.hand!.own?.coaster.say;
    if (bad) {
      this.said = { key, ok: false, why: bad.replace(/\.$/, ''), cost: 0, way: [], joined: true, cut: [] };
      this.mark();
      this.game.drawNow();
      return;
    }
    this.busy = true;
    let r: CommandResult;
    try {
      r = await this.game.client.preview(cmd);
    } finally {
      this.busy = false;
    }
    const now = this.command();
    if (!now) return;
    if (JSON.stringify(now) !== key) return void this.price();
    this.said = {
      key,
      ok: r.ok,
      why: r.ok ? '' : r.reason,
      cost: r.ok ? r.cost : Number(r.info?.cost ?? 0),
      way: (r.info?.way as number[]) ?? [],
      joined: r.info?.joined !== false,
      cut: (r.info?.cut as number[]) ?? [],
      ...(r.ok && r.info?.gift ? { gift: true } : {}),
    };
    this.mark();
    this.hint();
    this.game.drawNow();
  }

  /** Beside a mouse: what it is and costs, or why it can't go there. */
  private hint(): void {
    const { pointer, said, hand } = this;
    if (!hand || !pointer || pointer.type === 'touch' || !said || hand.own) return;
    const name = hand.wish ? nameOfWish(hand.wish) : 'Here';
    this.game.setHint({
      x: pointer.clientX,
      y: pointer.clientY,
      text: said.ok
        ? `${name} · ${said.gift ? 'free' : `$${said.cost.toLocaleString('en-US')}`} · R turns it`
        : said.why,
      tone: said.ok ? 'ok' : 'bad',
    });
  }

  /** Build it, or put it down where it was moved to. */
  async build(): Promise<void> {
    const { hand, game } = this;
    const cmd = this.command();
    if (!hand || !cmd) return;
    const name = hand.own ? coasterName(hand.own.called) : hand.wish ? nameOfWish(hand.wish) : '';
    const r = await game.act(cmd);
    if (!r.ok) {
      if (hand.moving !== null && r.reason === 'It is already here') return this.letGo();
      game.audio?.play('error');
      if (this.byTouch) game.toast(r.reason, 'bad', 3500);
      return;
    }
    game.audio?.play('place');
    const joined = r.info?.joined !== false;
    if (hand.own) this.admire(hand);
    if (hand.rev !== undefined) game.toast(`${name} has a new way round`, 'ok', 3000);
    if (hand.moving === null) game.toast(parkReady(name, joined), joined ? 'ok' : 'info', 3000);
    // A mouse goes on with another of the same (a bench, a stall); a finger puts it down. (After the fair's present the
    // next one costs what a ride costs: nobody buys that with a second click.)
    if (this.byTouch || hand.moving !== null || hand.own || hand.wish?.kind === 'coaster' || r.info?.gift)
      this.letGo();
    else {
      this.said = null;
      this.shown();
    }
  }

  // ---------------------------------------------------------------- a coaster of one's own

  /** Out with the chalk: the camera goes up over the park, and the next line a finger draws is a coaster. */
  draw(): void {
    const { park } = this.game.world;
    const f = this.frame;
    if (!park || !f) return;
    this.letGo();
    this.game.select(null);
    this.sketch = { mood: this.mood, say: null };
    const b = fieldBox(park);
    const mid = toWorld(f, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2);
    const distance = Math.max(165, Math.max(b.u1 - b.u0, (b.v1 - b.v0) * 1.7) * 1.25);
    const yaw = this.openTo(f, b, distance, DOWN);
    this.game.renderer.controller.setPose({ x: mid.x, z: mid.z, distance, yaw, tilt: DOWN });
    this.game.tools.dragging();
    this.game.drawNow();
  }

  /** Is the finger back where it set out, after a way worth the name? */
  private home(): boolean {
    const l = this.line;
    if (!l || l.length < 12) return false;
    return Math.hypot(l.at(-1)!.x - l[0]!.x, l.at(-1)!.z - l[0]!.z) < START_R * 1.4;
  }

  private finish(line: P2[]): void {
    const d = fromLine(line, this.sketch!.mood);
    this.picture?.chalk.draw(null, null);
    if ('say' in d) {
      this.sketch!.say = d.say;
      this.game.audio?.play('error');
      this.game.drawNow();
      return;
    }
    this.game.audio?.play('place');
    this.takeOwn(d);
    if (d.own.grown > 1) this.game.toast('Made it a bit bigger: more room, more fun', 'info', 3000);
    this.bringIn();
  }

  private takeOwn(d: Drawn): void {
    this.sketch = null;
    this.said = null;
    const what = siteWhat(d.own);
    const spot = this.fitting(what, d.at);
    const [du, dv] = [spot.u - d.at.u, spot.v - d.at.v];
    const own = { ...d.own, line: d.own.line?.map(([x, z]) => [x + du, z + dv] as const) ?? null };
    this.hand = { wish: null, moving: null, what, spot, own };
    this.shown();
  }

  /** Where it was drawn, or the nearest place that will have it: nobody has to shove it off the way in by themselves. */
  private fitting(what: InHand['what'], at: { u: number; v: number }): Spot {
    const park = this.game.world.park!;
    const steps: [number, number][] = [];
    for (let a = -NUDGE; a <= NUDGE; a += 4) for (let b = -NUDGE; b <= NUDGE; b += 4) steps.push([a, b]);
    steps.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    for (const [a, b] of steps) {
      const spot = { u: at.u + a, v: at.v + b, turn: 0 as const };
      if (spot.v >= 0 && !whyNot(park, { ...what, ...spot })) return spot;
    }
    return { ...at, turn: 0 };
  }

  /** Gentle, classic or wild: the same line dressed again, or the next one. */
  setMood(m: Mood): void {
    this.mood = m;
    if (this.sketch) this.sketch.mood = m;
    const own = this.hand?.own;
    if (own?.line) {
      const d = fromLine(own.line, m, own);
      if ('say' in d) this.game.toast(d.say, 'info', 3500);
      else this.takeOwn(d);
    }
    this.game.drawNow();
  }

  /** One that stands, to be bent into another shape. */
  bend(id: number): void {
    const t = this.game.world.park?.things.get(id);
    if (t?.kind !== 'coaster') return;
    this.letGo();
    this.game.select(null);
    if (!this.out) this.game.tools.use('park');
    this.tab = 'coasters';
    const own = ownOf(t.ring!, t.look ?? 'noodle', t.called ?? [0, 0]);
    this.hand = { wish: null, moving: id, what: siteWhat(own), spot: { u: t.u, v: t.v, turn: t.turn }, own, rev: t.rev ?? 0 }; // prettier-ignore
    this.shown();
    this.bringIn();
  }

  /** A corner goes where the finger is, and the track with it. */
  private pull(p: ToolPointer): void {
    const { hand } = this;
    const f = this.frame;
    if (!hand?.own || !p.ground || !f) return;
    const at = toPark(f, p.ground.x, p.ground.z);
    const back = ((4 - hand.spot.turn) % 4) as Turn;
    const q = spin({ u: 0, v: 0, turn: back }, at.x - hand.spot.u, at.z - hand.spot.v);
    hand.own = pulled(hand.own, this.bead, q.x, q.z);
    hand.what = siteWhat(hand.own);
    this.said = null;
    this.shown();
  }

  /** The point of its track nearest to a spot of the screen, or −1 where none is near. */
  private trackAt(x: number, y: number): number {
    const { hand } = this;
    const f = this.frame;
    if (!hand?.own || !f) return -1;
    const { track } = hand.own.coaster;
    const { camera, canvas } = this.game.renderer;
    const box = canvas.getBoundingClientRect();
    let [best, near] = [-1, TRACK_PX];
    const v = new Vector3();
    for (let i = 0; i < track.n; i += 2) {
      const p = spin(hand.spot, track.at[i * 3]!, track.at[i * 3 + 2]!);
      const w = toWorld(f, p.x, p.z);
      v.set(w.x, this.game.world.ground.h(w.x, w.z) + track.at[i * 3 + 1]!, w.z).project(camera);
      if (v.z > 1) continue;
      const d = Math.hypot(
        box.left + ((v.x + 1) / 2) * box.width - x,
        box.top + ((1 - v.y) / 2) * box.height - y,
      );
      if (d < near) [best, near] = [i, d];
    }
    return best;
  }

  /** The stretch a finger tapped: its tricks come up in the row. The same again, or nothing, puts them away. */
  pickRun(i: number | null): void {
    const own = this.hand?.own;
    if (!own) return;
    const run = i === null || i < 0 ? null : runAt(own.coaster, i, own.ring.corners.length);
    own.run = own.run === run ? null : run;
    this.shown();
  }

  /** Something more on the stretch that is picked. */
  trick(t: Trick): void {
    const { hand } = this;
    if (!hand?.own || hand.own.run === null) return;
    const o = offer(hand.own, hand.own.run, t);
    if (!o.own) return void this.game.toast(o.say, 'info', 3000);
    this.game.audio?.play('place');
    hand.own = { ...o.own, line: null };
    hand.what = siteWhat(hand.own);
    this.said = null;
    this.shown();
  }

  /** It stands: the camera comes down beside it, in time for the first train. */
  private admire(hand: InHand): void {
    const f = this.frame;
    if (!f) return;
    const [w, d] = siteOf(hand.what);
    const at = toWorld(f, hand.spot.u, hand.spot.v);
    const b = {
      u0: hand.spot.u - w / 2,
      u1: hand.spot.u + w / 2,
      v0: hand.spot.v - d / 2,
      v1: hand.spot.v + d / 2,
    };
    const distance = Math.max(120, Math.max(w, d) * 1.5);
    this.game.renderer.controller.setPose({ x: at.x, z: at.z, distance, yaw: this.openTo(f, b, distance, 0.12), tilt: 0.12 }); // prettier-ignore
  }

  /** One more dot in the middle of the stretch that is picked. */
  moreDots(): void {
    const { hand } = this;
    if (!hand?.own || hand.own.run === null) return;
    const own = bent(hand.own, hand.own.run);
    if (!own) return void this.game.toast('No room for another dot on this stretch', 'info', 3000);
    this.game.audio?.play('place');
    hand.own = own;
    hand.what = siteWhat(own);
    this.said = null;
    this.shown();
  }

  /** Another name for it. */
  rename(): void {
    const own = this.hand?.own;
    if (!own) return;
    const [a, b] = own.called;
    own.called = [(a + 5) % COASTER_FIRST.length, (b + 7) % COASTER_LAST.length];
    this.said = null;
    this.shown();
  }

  /** The squares of field a coaster of one's own would need besides those there are. */
  get wants(): number[] {
    const { hand } = this;
    const { park } = this.game.world;
    if (!hand?.own || !park || hand.own.coaster.say) return [];
    const out = new Set<number>();
    for (const k of passageOf({ ...hand.what, ...hand.spot } as ParkThing).keys()) {
      const l = k < 0 ? -1 : landOf(k);
      if (l < 0) return [];
      if (!park.land[l]) out.add(l);
    }
    return [...out].sort((a, b) => a - b);
  }

  /** The park grown by just what the coaster in hand needs. */
  async makeWay(): Promise<void> {
    const { game } = this;
    const squares = this.wants;
    if (!squares.length) return;
    const cmd: Command = { type: 'paintPark', on: true, squares, stroke: nextStroke() };
    const r = await game.client.preview(cmd);
    if (!r.ok) return void game.toast(r.reason, 'bad', 4000);
    if (r.info?.squares !== squares.length)
      return void game.toast('Something is in the way over there', 'bad', 4000);
    const homes = (r.info?.demolish as number) ?? 0;
    const go = async () => {
      const done = await game.act(cmd);
      game.audio?.play(done.ok ? 'zone' : 'error');
      if (!done.ok) game.toast(done.reason, 'bad', 4000);
    };
    if (!homes) return go();
    game.ask({
      x: innerWidth / 2,
      y: innerHeight / 2,
      text: `${homes} building${homes > 1 ? 's' : ''} would have to go for it.`,
      yes: 'Make room',
      no: 'Keep them',
      danger: true,
      about: [toWorld(this.frame!, this.hand!.spot.u, this.hand!.spot.v)],
      onYes: () => void go(),
      onNo: () => {},
    });
  }

  // ---------------------------------------------------------------- the gate

  /** By touch: a first place for it near what the player is looking at. */
  private async offerGate(): Promise<void> {
    const { game } = this;
    const c = game.renderer.controller;
    const seq = ++this.gateSeq;
    for (const at of gateOffers(game.world, { x: c.current.x, z: c.current.z }).slice(0, 10)) {
      const r = await game.client.preview({ type: 'buildPark', ...at });
      if (seq !== this.gateSeq || !this.out) return;
      if (!r.ok && !r.info?.at) continue;
      if (r.ok && (r.info!.squares as number[]).length < 30) continue;
      this.gateAt(at, r);
      const f = this.gate?.at;
      if (f) {
        const mid = toWorld(f, 0, 30);
        const yaw = this.openTo(f, { u0: -48, u1: 48, v0: 0, v1: 80 }, 260);
        c.setPose({ x: mid.x, z: mid.z, distance: 260, yaw, tilt: TILT });
      }
      return;
    }
    game.toast('Tap beside a road with some room behind it', 'info', 5000);
  }

  private gateAt(at: { x: number; z: number }, r: CommandResult): void {
    const f = (r.info?.at as ParkFrame) ?? null;
    this.gate = {
      ...at,
      ok: r.ok,
      why: r.ok ? '' : r.reason,
      cost: r.ok ? r.cost : Number(r.info?.cost ?? PARK.cost),
      at: f,
      squares: (r.info?.squares as number[])?.length ?? 0,
      homes: (r.info?.demolish as number) ?? 0,
      present: r.info?.present === true,
    };
    this.picture?.marks.show(f, f ? [{ keys: (r.info?.squares as number[]) ?? [], land: true, colour: r.ok ? GROW : BAD }] : []); // prettier-ignore
    this.game.renderer.ghost.showFootprint(
      f ? { ...toWorld(f, 0, 2), hw: 8, hd: 2, angle: f.angle } : null,
      r.ok ? 'ok' : 'bad',
      8,
    );
    this.game.drawNow();
  }

  private async tryGate(p: ToolPointer): Promise<void> {
    if (!p.ground) return;
    const at = { x: p.ground.x, z: p.ground.z };
    const seq = ++this.gateSeq;
    const r = await this.game.client.preview({ type: 'buildPark', ...at });
    if (seq !== this.gateSeq || !this.out) return;
    this.gateAt(at, r);
    const { homes } = this.gate!;
    if (p.type !== 'touch')
      this.game.setHint({
        x: p.clientX,
        y: p.clientY,
        text: r.ok ? `Theme park here · $${r.cost.toLocaleString('en-US')}${this.gate!.present ? ' · a helter-skelter comes with it' : ''}${homes ? ` · replaces ${homes} building${homes > 1 ? 's' : ''}` : ''}` : gateNo(r.reason, this.game.world.stats.treasury, this.gate!.cost).why, // prettier-ignore
        tone: r.ok ? 'ok' : 'bad',
      });
  }

  /** The gate where it stands now; asked about first, where its price would leave the town in trouble. */
  async buildGate(sure = false): Promise<void> {
    const { gate, game } = this;
    if (!gate) return;
    const { treasury, netMonthly } = game.world.stats;
    const { sandbox } = game.world.options;
    const risk =
      !sure && gate.ok ? gateRisk({ treasury, netMonthly, sandbox }, gate.cost, gate.present) : null;
    if (risk)
      return game.ask({
        x: innerWidth / 2,
        y: innerHeight / 2,
        text: `The gate and a field cost $${gate.cost.toLocaleString('en-US')}. ${risk.words}`,
        yes: 'Build it',
        no: 'Not yet',
        danger: risk.bad,
        about: [{ x: gate.x, z: gate.z }],
        onYes: () => void this.buildGate(true),
        onNo: () => {},
      });
    const r = await game.act({ type: 'buildPark', x: gate.x, z: gate.z });
    if (!r.ok) {
      game.audio?.play('error');
      return void game.toast(r.reason, 'bad', 4000);
    }
    this.gate = null;
    game.audio?.play('place');
    game.renderer.ghost.showFootprint(null, 'ok');
    this.picture?.marks.show(null, []);
    game.setHint(null);
    this.tab = 'rides';
    this.game.tools.dragging();
    const name = PARK_NAMES[gateOf(game.world.park)?.name ?? 0]!;
    // (With a present there is the fair's own line, which everybody in the city is told: `lifeNotices.ts`.)
    if (!r.info?.present) game.toast(`Welcome to ${name}! Now it wants a ride`, 'ok', 5000);
    this.look(true);
    this.game.drawNow();
  }

  // ---------------------------------------------------------------- fingers and mice

  /** Before the camera hears of a press: does the finger have hold of what is in hand? */
  private onPress = (e: PointerEvent): void => {
    const { hand } = this;
    if (e.target !== this.game.renderer.canvas || !e.isPrimary || e.button !== 0) return;
    if (e.pointerType === 'mouse' && !hand?.own) return;
    const f = this.frame;
    if (!hand || !f) return;
    this.pressed = { x: e.clientX, y: e.clientY, moved: false };
    const g = this.game.renderer.controller.screenToGround(e.clientX, e.clientY);
    if (!g) return;
    const p = toPark(f, g.x, g.z);
    if (hand.own) {
      // A bead before anything; then the track, to move all of it (or, let go at once, to pick a stretch of it).
      const { controller } = this.game.renderer;
      let near = BEAD;
      if (hand.own.run === null)
        this.beads().forEach((q, i) => {
          const s = controller.groundToScreen(q.x, q.z);
          const d = Math.hypot(s.x - e.clientX, s.y - e.clientY);
          if (d < near) [near, this.bead] = [d, i];
        });
      if (this.bead >= 0) {
        this.before = hand.own;
        this.shown();
      } else if (this.trackAt(e.clientX, e.clientY) >= 0)
        this.grab = { x: hand.spot.u - p.x, z: hand.spot.v - p.z };
      this.game.tools.dragging();
      return;
    }
    const b = boxOf({ ...hand.what, ...hand.spot });
    // (Something tall is pressed on where it is seen, which is over the ground behind it.)
    const by = GRAB + this.game.renderer.controller.current.distance * 0.03;
    if (p.x < b.u0 - by || p.x > b.u1 + by || p.z < b.v0 - by || p.z > b.v1 + by * 2) return;
    this.grab = { x: hand.spot.u - p.x, z: hand.spot.v - p.z };
    this.game.tools.dragging();
  };

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0) return;
    this.pointer = p;
    if (this.grab || this.bead >= 0) return;
    if (!this.game.world.park) {
      if (this.gate?.ok) void this.buildGate();
      return;
    }
    if (this.drawing) {
      if (!p.ground) return;
      this.line = [];
      this.pointerMove(p);
      return;
    }
    // A mouse's click.
    if (this.hand?.own) return;
    if (this.hand) {
      this.carry(p);
      void this.build();
      return;
    }
    this.game.select(this.game.renderer.pick(p.clientX, p.clientY), p.ground);
  }

  /** A finger's tap (it covers what it taps, so nothing is built by it). */
  tap(p: ToolPointer): void {
    this.pointer = p;
    if (!this.game.world.park) return void this.tryGate(p);
    if (this.hand?.own) return;
    if (this.hand) return this.carry(p);
    this.game.selectByTouch(this.game.renderer.pickNear(p.clientX, p.clientY), p.ground);
  }

  /** What is in hand, brought here. */
  private carry(p: ToolPointer): void {
    const { hand } = this;
    const f = this.frame;
    if (!hand || !p.ground || !f) return;
    const at = toPark(f, p.ground.x, p.ground.z);
    const to = snapTo(
      { ...hand.what, turn: hand.spot.turn },
      at.x + (this.grab?.x ?? 0),
      at.z + (this.grab?.z ?? 0),
    );
    // (Within the park's window, which is as far as it can ever grow.)
    const u = Math.min(256, Math.max(-256, to.x));
    const v = Math.min(512, Math.max(0, to.z));
    if (u === hand.spot.u && v === hand.spot.v) return this.hint();
    const [du, dv] = [u - hand.spot.u, v - hand.spot.v];
    if (hand.own?.line) hand.own.line = hand.own.line.map(([x, z]) => [x + du, z + dv] as const);
    hand.spot = { u, v, turn: hand.spot.turn };
    this.said = this.said ? { ...this.said, ok: true, way: [], key: '' } : null;
    this.shown();
  }

  pointerMove(p: ToolPointer): void {
    this.pointer = p;
    const { park } = this.game.world;
    if (!park) {
      if (p.type !== 'touch') void this.tryGate(p);
      return;
    }
    if (this.pressed && Math.hypot(p.clientX - this.pressed.x, p.clientY - this.pressed.y) > STILL)
      this.pressed.moved = true;
    if (this.bead >= 0) return this.pull(p);
    if (this.hand?.own) {
      // (One that stands is bent where it is: 'Move it' moves it.)
      if (this.grab && this.pressed?.moved && this.hand.rev === undefined) this.carry(p);
      return;
    }
    if (this.hand) {
      if (this.grab || p.type === 'mouse') this.carry(p);
      return;
    }
    if (!this.drawing || !p.ground) return;
    const f = this.frame!;
    const at = toPark(f, p.ground.x, p.ground.z);
    if (this.line) {
      const last = this.line.at(-1);
      if (!last || Math.hypot(at.x - last.x, at.z - last.z) > 1) this.line.push(at);
    }
    if (this.sketch) {
      if (this.line) this.picture?.chalk.draw(f, points(this.line), this.home());
      this.game.drawNow();
      return;
    }
    const keys = this.stroke(this.line ?? [at]);
    const land = this.tab === 'field';
    const colour = !this.on ? BAD : land ? GROW : WAY;
    this.picture?.marks.show(f, [{ keys, land, colour }]);
    if (p.type !== 'touch' || this.line) {
      const n = keys.length;
      const cost = n * (land ? PARK.square : PARK.path);
      this.game.setHint({
        x: p.clientX,
        y: p.clientY,
        text: !n ? (this.on ? (land ? 'Drag out from the fence' : 'Drag to draw a path') : land ? 'Drag over the field' : 'Drag along a path') : this.on ? `$${cost.toLocaleString('en-US')}` : 'Take it up', // prettier-ignore
        tone: n ? 'ok' : 'info',
      });
    }
  }

  /** The squares a stroke would change. */
  private stroke(points: readonly Vec2[]): number[] {
    const park = this.game.world.park!;
    if (this.tab === 'field')
      return brushOf(points, PARK.brush).filter((k) => (this.on ? !park.land[k] : park.land[k]));
    const keys = lineOf(points);
    if (!this.on) return keys.filter((k) => park.paths[k]);
    const others = standing(park);
    return keys.filter((k) => !park.paths[k] && pathFits(park, k, others));
  }

  pointerUp(p: ToolPointer): void {
    this.pointer = p;
    const { hand, pressed } = this;
    this.pressed = null;
    if (this.bead >= 0) {
      const [corner, was] = [this.bead, this.before];
      this.bead = -1;
      this.game.tools.dragging();
      if (!hand?.own) return;
      if (was && hand.own !== was) {
        const { own, how } = landed(hand.own, was, corner);
        hand.own = own;
        if (how !== 'fine') this.game.toast(LANDED[how], 'info', 3000);
      }
      // (Where it stands already it keeps its middle; a new one takes no more room than it needs.)
      if (hand.rev === undefined) {
        const d = settle(hand.own, { u: hand.spot.u, v: hand.spot.v });
        [hand.own, hand.spot] = [d.own, { ...d.at, turn: 0 }];
      }
      hand.what = siteWhat(hand.own);
      this.said = null;
      this.shown();
      return;
    }
    if (this.grab) {
      this.grab = null;
      this.game.tools.dragging();
      if (hand?.own && pressed && !pressed.moved) this.pickRun(this.trackAt(p.clientX, p.clientY));
      return;
    }
    const { line } = this;
    this.line = null;
    if (!line) return;
    if (this.sketch) return this.finish(points(line));
    const squares = this.stroke(line);
    this.picture?.marks.show(null, []);
    if (p.type === 'touch') this.game.setHint(null);
    if (squares.length) void this.lay(squares, p);
  }

  private async lay(squares: number[], p: ToolPointer): Promise<void> {
    const { game, on } = this;
    const land = this.tab === 'field';
    const cmd: Command = land
      ? { type: 'paintPark', on, squares, stroke: nextStroke() }
      : { type: 'paintPath', on, squares: squares.slice(0, 512), stroke: nextStroke() };
    const pre = land && on ? await game.client.preview(cmd) : null;
    const homes = (pre?.info?.demolish as number) ?? 0;
    const go = () =>
      void game.act(cmd).then((r): void => {
        game.audio?.play(r.ok ? (on ? 'zone' : 'bulldoze') : 'error');
        if (!r.ok) game.toast(r.reason, 'bad', 3500);
        else if (land && on) game.toast(`The park is bigger: $${r.cost.toLocaleString('en-US')}`, 'ok', 2000);
      });
    if (!pre?.ok || !homes) return void go();
    const f = this.frame!;
    this.picture?.marks.show(f, [{ keys: squares, land: true, colour: GROW }]);
    const done = () => this.picture?.marks.show(null, []);
    game.ask({
      x: p.clientX,
      y: p.clientY,
      text: `${homes} building${homes > 1 ? 's' : ''} would have to go. Make the park bigger here for $${pre.cost.toLocaleString('en-US')}?`, // prettier-ignore
      yes: 'Make it bigger',
      no: 'Keep them',
      danger: true,
      about: p.ground ? [p.ground] : [],
      onYes: () => {
        done();
        go();
      },
      onNo: done,
    });
  }

  /** A second finger: it was a pinch. */
  pointerCancel(): void {
    this.line = null;
    this.grab = null;
    this.pressed = null;
    if (this.bead >= 0) {
      this.bead = -1;
      this.shown();
    }
    if (this.sketch) this.picture?.chalk.draw(null, null);
    this.game.tools.dragging();
    if (!this.hand) this.picture?.marks.show(null, []);
    this.game.setHint(null);
  }

  key(e: KeyboardEvent): boolean {
    if (e.code !== 'KeyR' || !this.hand || this.hand.own) return false;
    this.turn();
    return true;
  }

  /** The money has come that something in hand, or the gate, was waiting for: the city is asked again. */
  private paid(): void {
    const { said, gate, hand, treasury } = this;
    if (!this.out) return;
    const now = (o: { ok: boolean; why: string; cost: number } | null) =>
      !!o && !o.ok && o.why === POOR && o.cost > 0 && treasury >= o.cost;
    if (hand && now(said)) {
      this.said = { ...said!, key: '' };
      void this.price();
    } else if (now(gate)) {
      const { x, z } = gate!;
      const seq = this.gateSeq;
      void this.game.client.preview({ type: 'buildPark', x, z }).then((r) => {
        if (seq === this.gateSeq && this.gate === gate) this.gateAt({ x, z }, r);
      });
    }
  }

  /** Somebody else changed the park, or it was undone: what is in hand is priced afresh, or let go. */
  changed(): void {
    const { hand } = this;
    const t = hand?.moving != null ? this.game.world.park?.things.get(hand.moving) : null;
    // (A coaster somebody else has just changed is theirs: what was being done to the old one is let go.)
    if (
      !this.game.world.park ||
      (hand?.moving != null && (!t || (hand.rev !== undefined && hand.rev !== (t.rev ?? 0))))
    )
      return this.letGo();
    if (!hand) return;
    this.said = null;
    this.shown();
  }
}
