import { touchScreen } from '../client/touchWords';
import { openYaw } from '../client/openView';
import { bestSpot, fieldBox, gateOffers, roomier, type Spot, type ToPlace } from '../client/parkPlaces';
import {
  COASTER_FIRST,
  COASTER_LAST,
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
  lineOf,
  nameOf,
  passageOf,
  pathFits,
  rectOf,
  siteOf,
  snapTo,
  squaresOf,
  standing,
  toPark,
  toWorld,
  whyNot,
  type ParkFrame,
  type ParkThing,
  type Turn,
} from '../sim/park/plan';
import { readRing, type Ring } from '../sim/park/ring';
import { openMap } from '../ui/onMap';
import { nextStroke } from './strokes';
import type { ToolPointer } from './tool';

/** What the row shows, and what a finger on the map does: look round, put something down, draw a path or the field. */
export type ParkTab = 'coasters' | 'rides' | 'stalls' | 'path' | 'field';
/** Something picked from the row. */
export type Wish = { kind: ParkKind } | { kind: 'coaster'; ready: CoasterLookId };

interface InHand {
  wish: Wish | null;
  /** The thing being moved, or null for a new one. */
  moving: number | null;
  /** What it is, for its site and its picture. */
  what: ToPlace & { look?: CoasterLookId };
  spot: Spot;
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
}

const OK = '#5fdc93';
const BAD = '#ff5f6b';
const WAY = '#ffe08a';
const GROW = '#8be07c';
/** The park is looked at from rather higher than a street: over the houses across the road. */
const TILT = 0.32;
/** A finger that presses this near a thing in hand has hold of it (m). */
const GRAB = 8;

const rings = new Map<CoasterLookId, Ring>();
/** A ready-made coaster's ring as the city will have it (so that its picture is the one made already). */
function ringOf(id: CoasterLookId): Ring {
  let r = rings.get(id);
  if (!r) rings.set(id, (r = readRing(READY_COASTERS.find((c) => c.id === id)!.ring)!));
  return r;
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
  } | null = null;
  private gateSeq = 0;
  /** A finger has hold of what is in hand: how far from its middle. */
  private grab: Vec2 | null = null;
  private line: Vec2[] | null = null;
  private pointer: ToolPointer | null = null;
  private seq = 0;

  constructor(private game: Game) {
    game.world.on('park', () => this.changed());
  }

  // ---------------------------------------------------------------- what kind of tool it is just now

  private get drawing(): boolean {
    return !!this.game.world.park && (this.tab === 'path' || this.tab === 'field') && !this.hand;
  }
  get usesLeftDrag(): boolean {
    return this.drawing || !!this.grab;
  }
  get clickOnly(): boolean {
    return !this.usesLeftDrag;
  }
  private get out(): boolean {
    return this.game.tools.activeId === 'park';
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
  private openTo(f: ParkFrame, b: ReturnType<typeof fieldBox>, distance: number): number {
    const { controller: c, silly } = this.game.renderer;
    const yaw = Math.PI - f.angle;
    if (!silly.town) return yaw;
    const places = [0.15, 0.5, 0.85].flatMap((k) =>
      [0.2, 0.75].map((l) => {
        const p = toWorld(f, b.u0 + (b.u1 - b.u0) * k, b.v0 + (b.v1 - b.v0) * l);
        return { ...p, y: this.game.world.ground.h(p.x, p.z) };
      }),
    );
    return openYaw(silly.town.highest, places, yaw, c.pitchFor({ ...c.goal, distance, tilt: TILT }));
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
          ? `${COASTER_FIRST[t.called?.[0] ?? 0]} ${COASTER_LAST[t.called?.[1] ?? 0]}`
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
        if (!r.ok && r.reason === 'Not enough money') break;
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
          void game.dispatch(cmd).then((res): void => {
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
    if (hand.moving !== null) return { type: 'moveRide', id: hand.moving, u, v, turn };
    const w = hand.wish!;
    return w.kind === 'coaster'
      ? { type: 'placeRide', kind: 'coaster', u, v, turn, coaster: { ready: w.ready } }
      : { type: 'placeRide', kind: w.kind, u, v, turn };
  }

  /** It stands somewhere else: its picture at once, its price when the city has worked it out. */
  private shown(): void {
    const { hand } = this;
    const { park } = this.game.world;
    const f = this.frame;
    if (!hand || !park || !f) return;
    const t = { ...hand.what, ...hand.spot };
    this.picture?.hold(t);
    this.mark();
    this.game.drawNow();
    void this.price();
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
      cost: r.ok ? r.cost : 0,
      way: (r.info?.way as number[]) ?? [],
      joined: r.info?.joined !== false,
      cut: (r.info?.cut as number[]) ?? [],
    };
    this.mark();
    this.hint();
    this.game.drawNow();
  }

  /** Beside a mouse: what it is and costs, or why it can't go there. */
  private hint(): void {
    const { pointer, said, hand } = this;
    if (!hand || !pointer || pointer.type === 'touch' || !said) return;
    const name = hand.wish ? nameOfWish(hand.wish) : 'Here';
    this.game.setHint({
      x: pointer.clientX,
      y: pointer.clientY,
      text: said.ok ? `${name} · $${said.cost.toLocaleString('en-US')} · R turns it` : said.why,
      tone: said.ok ? 'ok' : 'bad',
    });
  }

  /** Build it, or put it down where it was moved to. */
  async build(): Promise<void> {
    const { hand, game } = this;
    const cmd = this.command();
    if (!hand || !cmd) return;
    const name = hand.wish ? nameOfWish(hand.wish) : '';
    const r = await game.dispatch(cmd);
    if (!r.ok) {
      if (hand.moving !== null && r.reason === 'It is already here') return this.letGo();
      game.audio?.play('error');
      if (this.byTouch) game.toast(r.reason, 'bad', 3500);
      return;
    }
    game.audio?.play('place');
    const joined = r.info?.joined !== false;
    if (hand.moving === null) game.toast(joined ? `${name} is open` : `${name} is built, but no path goes to it: draw one`, joined ? 'ok' : 'info', 3000); // prettier-ignore
    // A mouse goes on with another of the same (a bench, a stall); a finger puts it down.
    if (this.byTouch || hand.moving !== null || hand.wish?.kind === 'coaster') this.letGo();
    else {
      this.said = null;
      this.shown();
    }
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
      cost: r.ok ? r.cost : PARK.cost,
      at: f,
      squares: (r.info?.squares as number[])?.length ?? 0,
      homes: (r.info?.demolish as number) ?? 0,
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
        text: r.ok ? `Theme park here · $${r.cost.toLocaleString('en-US')}${homes ? ` · replaces ${homes} building${homes > 1 ? 's' : ''}` : ''}` : r.reason, // prettier-ignore
        tone: r.ok ? 'ok' : 'bad',
      });
  }

  async buildGate(): Promise<void> {
    const { gate, game } = this;
    if (!gate) return;
    const r = await game.dispatch({ type: 'buildPark', x: gate.x, z: gate.z });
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
    game.toast(`Welcome to ${name}! Now it wants a ride`, 'ok', 5000);
    this.look(true);
    this.game.drawNow();
  }

  // ---------------------------------------------------------------- fingers and mice

  /** Before the camera hears of a press: does the finger have hold of what is in hand? */
  private onPress = (e: PointerEvent): void => {
    if (e.target !== this.game.renderer.canvas || e.pointerType === 'mouse' || !e.isPrimary) return;
    const { hand } = this;
    const f = this.frame;
    if (!hand || !f) return;
    const g = this.game.renderer.controller.screenToGround(e.clientX, e.clientY);
    if (!g) return;
    const p = toPark(f, g.x, g.z);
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
    if (this.grab) return;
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
    if (this.grab) {
      this.grab = null;
      this.game.tools.dragging();
      return;
    }
    const { line } = this;
    this.line = null;
    if (!line) return;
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
      void game.dispatch(cmd).then((r): void => {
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
    this.game.tools.dragging();
    if (!this.hand) this.picture?.marks.show(null, []);
    this.game.setHint(null);
  }

  key(e: KeyboardEvent): boolean {
    if (e.code !== 'KeyR' || !this.hand) return false;
    this.turn();
    return true;
  }

  /** Somebody else changed the park, or it was undone: what is in hand is priced afresh, or let go. */
  changed(): void {
    const { hand } = this;
    if (!this.game.world.park || (hand?.moving != null && !this.game.world.park.things.has(hand.moving)))
      return this.letGo();
    if (!hand) return;
    this.said = null;
    this.shown();
  }
}
