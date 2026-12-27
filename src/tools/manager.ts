import type { CivicCategory } from '../data/civic';
import { modDown } from '../client/platform';
import type { Game } from '../game';
import { BulldozeTool } from './bulldozeTool';
import { RoadTool } from './roadTool';
import { SelectTool } from './selectTool';
import { clickSlop, type Tool, type ToolPointer } from './tool';
import { ZoneTool } from './zoneTool';
import { PlaceTool } from './placeTool';
import { StopTool } from './stopTool';
import { DisasterTool } from './disasterTool';
import { DistrictTool } from './districtTool';
import { TerrainTool } from './terrainTool';
import { MapTool } from './mapTool';
import { PingTool } from './pingTool';
import { CleanTool } from './cleanTool';
import { WalkTool } from './walkTool';
import { BeachTool } from './beachTool';
import { BreadTool } from './breadTool';
import { ParkTool } from './parkTool';
import { letterKey, typingIn } from '../client/keys';

export type ToolId =
  | 'select'
  | 'road'
  | 'zone'
  | 'bulldoze'
  | 'place'
  | 'stop'
  | 'disaster'
  | 'district'
  | 'terrain'
  | 'map'
  | 'ping'
  | 'cleanup'
  | 'walk'
  | 'beach'
  | 'bread'
  | 'park';

/** A finger held this long without moving is a long press (M49), within this many px. */
export const LONG_PRESS_MS = 500;
export const LONG_PRESS_SLOP = 6;
/** How long a finger is held still before a 'hold' brush starts work under it (`Tool.brush`): a pinch's second finger is down by then. */
export const BRUSH_HOLD_MS = 200;

/** Tools that build roads or buildings: the city limit is drawn stronger while one is out (P21). */
const LIMIT_TOOLS = new Set<ToolId>(['road', 'zone', 'place']);

/** The panel that comes with a tool, if one does. */
const panelOf = (id: ToolId) => (id === 'district' ? 'districts' : undefined);

/** Routes canvas pointer and keyboard input to the active tool. */
export class ToolManager {
  readonly select: SelectTool;
  readonly road: RoadTool;
  readonly zone: ZoneTool;
  readonly bulldoze: BulldozeTool;
  readonly place: PlaceTool;
  readonly stop: StopTool;
  readonly disaster: DisasterTool;
  /** District painting (M21). */
  readonly district: DistrictTool;
  /** Terraforming (M24). */
  readonly terrain: TerrainTool;
  /** The map editor's brushes and entries (M24). */
  readonly map: MapTool;
  /** One tap on the map points the others in a shared city at it (F11). */
  readonly ping: PingTool;
  /** Clean-up crews on the fallout map (M40). */
  readonly cleanup: CleanTool;
  /** Down into the street, where the map is clicked (Step Inside). */
  readonly walk: WalkTool;
  /** The beach brush (City Life). */
  readonly beach: BeachTool;
  /** Bread for a giant duck. */
  readonly bread: BreadTool;
  /** The theme park: its gate, rides, paths and field. */
  readonly park: ParkTool;
  active: Tool;
  private rightDown: { x: number; y: number } | null = null;
  /** Where a left press began for a click-only tool (P3), until the button comes up. */
  private clickDown: {
    tool: Tool;
    x: number;
    y: number;
    id: number;
    type: string;
    /** The second press of a double click. */
    again: boolean;
  } | null = null;
  /**
   * The pointer whose left press the active tool has and hasn't seen the end of. While one mouse button
   * is down, browsers report the others going down and up as moves, and send one `pointerup` for
   * whichever comes up last: `onButtons` watches for them, or a brush went on painting (and spending)
   * with nothing held.
   */
  private leftDown: number | null = null;
  /** A finger's press on a brush, kept from it until it is known to be no pinch (`Tool.brush`). */
  private early: { tool: Tool; p: ToolPointer; timer: ReturnType<typeof setTimeout> | undefined } | null =
    null;

  /** The last word of a mouse or a hovering pen over the map; null once it has left, or for a finger. */
  private hover: PointerEvent | null = null;
  /** Where the camera was when the tool last heard where the pointer is (`follow`). */
  private readonly view = { x: 0, z: 0, distance: 0, yaw: 0, tilt: 0 };

  constructor(private game: Game) {
    this.select = new SelectTool(game);
    this.road = new RoadTool(game);
    this.zone = new ZoneTool(game);
    this.bulldoze = new BulldozeTool(game);
    this.place = new PlaceTool(game);
    this.stop = new StopTool(game);
    this.disaster = new DisasterTool(game);
    this.district = new DistrictTool(game);
    this.terrain = new TerrainTool(game);
    this.map = new MapTool(game);
    this.ping = new PingTool(game);
    this.cleanup = new CleanTool(game);
    this.walk = new WalkTool(game);
    this.beach = new BeachTool(game);
    this.bread = new BreadTool(game);
    this.park = new ParkTool(game);
    this.active = this.select;
    // Every press and key is noted before anything acts on it, to know a double click's second press.
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.isPrimary && e.button === 0)
          game.presses.press(e, !!(e.target as Element | null)?.closest?.('#ui'));
      },
      true,
    );
    // A tap on the map is no press of what it brought out under the finger.
    for (const type of ['mousedown', 'click'] as const)
      window.addEventListener(
        type,
        (e) => {
          if (!(e.target as Element | null)?.closest?.('#ui') || !game.presses.fellThrough(e)) return;
          e.preventDefault();
          e.stopImmediatePropagation();
        },
        true,
      );
    // (Not a key held down, panning the map while the mouse works.)
    window.addEventListener('keydown', (e) => !e.repeat && game.presses.key(), true);
    window.addEventListener('pointermove', (e) => this.onButtons(e), true);
    const canvas = game.renderer.canvas;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    // A touch the browser takes over (a scroll, a system gesture) is no press, and no click. What the tool
    // had begun with it goes: no release will come, and the next drag stretched the road half drawn (and a brush
    // held still went on painting, and spending, with nothing on the screen).
    window.addEventListener('pointercancel', (e) => {
      this.endLong(e.pointerId);
      this.pressed.delete(e.pointerId);
      // (Nor is what is pressed next, where it began, the second of a double click.)
      if (this.leads(e)) this.game.presses.forget();
      if (this.held === e.pointerId) this.held = null;
      if (this.clickDown?.id === e.pointerId) this.clickDown = null;
      if (this.leftDown === e.pointerId) {
        this.leftDown = null;
        this.dropEarly();
        this.active.pointerCancel?.();
      }
      if (this.photoDown?.id === e.pointerId) this.photoDown = null;
      if (!this.pressed.size) this.pinch = false;
    });
    canvas.addEventListener('pointerleave', (e) => {
      // A finger lifting isn't the cursor leaving (M49): what a long press showed stays to be read.
      if (e.pointerType === 'touch') return;
      this.hover = null;
      this.game.setHint(null);
      this.game.renderer.ghost.showBrush(null, 1);
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  /** Where a left click began in photo mode (a click, not a drag, picks what to follow). */
  private photoDown: { x: number; y: number; id: number; type: string } | null = null;
  /**
   * Pointers down on the map, and whether a second came down while the first was (a pinch, PR #14
   * review): nothing in a pinch is a click. A primary press starts afresh, so a lost release can't
   * leave it stuck.
   */
  private pressed = new Set<number>();
  private pinch = false;
  /** The map's own first finger, whatever the other hand rests on: the tools, say (`leads`). */
  private lead: number | null = null;
  /**
   * A finger held still (M49): after `LONG_PRESS_MS` it opens the inspector for what is under it
   * (the select tool) or shows what the tool would do there, as hovering does with a mouse (a tool
   * that acts on a tap); its release then does nothing.
   */
  private long: {
    timer: ReturnType<typeof setTimeout>;
    x: number;
    y: number;
    id: number;
    type: string;
    /**
     * The press's event time (ms): a release this long after it, with the finger never having moved,
     * is a long press, timer or not (a busy page runs the timer late, after the release).
     */
    downAt: number;
    moved: boolean;
  } | null = null;
  /** Long presses that fired (tests). */
  longPresses = 0;

  get activeId(): ToolId {
    return this.active.id as ToolId;
  }

  /**
   * A toolbar button: take the tool out, or put it away if it's the one out now. (Now, not as the
   * toolbar last drew it: that can be a tenth of a second old, and a click right after Escape put
   * away a tool that wasn't out any more.) The second click of the double click that took it out
   * doesn't put it away again.
   */
  toggle(id: ToolId): void {
    const out = this.activeId === id && id !== 'select';
    if (out && this.game.presses.second()) return;
    // On a phone a panel hides the options of the tool in hand: its button brings them back.
    if (out && this.game.oneSheet('tool', panelOf(id))) return;
    this.use(out ? 'select' : id);
  }

  /**
   * A building category's button, as `toggle`. It opens the category to choose from; nothing is picked,
   * so a stray click on the map builds nothing (P4).
   */
  toggleCategory(category: CivicCategory): void {
    if (!this.browsing(category)) this.place.browse(category);
    else if (!this.game.presses.second()) this.use('select');
  }

  /** Whether a building category's options are out now (public transport's include the stop tool, the parks' the beach brush). */
  browsing(category: CivicCategory): boolean {
    return (
      (this.row === 'place' && this.place.category === category) ||
      (category === 'transit' && this.activeId === 'stop') ||
      (category === 'parks' &&
        (this.activeId === 'beach' ||
          this.activeId === 'park' ||
          (this.row === 'place' && this.place.category === 'zoo')))
    );
  }

  /**
   * The row of choices left open with nothing in hand (the roads', a building category's, the zones'). On a
   * touch screen what was just built is put down, so that one finger moves the map again, and its row stays
   * for the next: "once I finish with a building, I don't want to build more without moving my camera". And
   * the lit choice pressed again is put down the same way, by a finger or a mouse (`choose`).
   */
  shelf: ToolId | null = null;
  /**
   * The lit choice is the player's own: they pressed it, or have used it on the map. The one that comes lit
   * with the tool (Street with Roads, Residential with Zones) isn't yet, so pressing it then is choosing it.
   */
  private chosen = false;

  /** Whose options the toolbar shows: the tool in hand's, or the row left open. */
  get row(): ToolId {
    return this.shelf ?? this.activeId;
  }

  /**
   * Put down what is in hand, with whatever it had begun (a half-drawn road, a question about the price), and
   * leave its row of choices open.
   */
  putDown(): void {
    const id = this.activeId;
    if (id === 'select') return;
    // (The stops are among public transport's buildings.)
    if (id === 'stop') this.place.category = 'transit';
    this.use('select');
    this.shelf = id === 'stop' ? 'place' : id;
    this.game.drawNow();
    // (A step of the tutorial that waited for this ticks itself off now, not at its next look round.)
    setTimeout(() => this.game.tutorial.check(), 200);
  }

  /**
   * A choice in a tool's row was pressed: take it up, or, if it is the very one in hand (`lit`), put it down
   * ("if I have selected a building to build, and tap the button again, I want to deselect the placement").
   * The second press of a double click does neither.
   */
  choose(id: ToolId, lit: boolean, take: () => void): void {
    if (lit && this.activeId === id && this.chosen) {
      if (!this.game.presses.second()) this.putDown();
      return;
    }
    take();
    this.use(id);
    this.chosen = true;
  }

  /** Pick up a civic building to move it (M14): the place tool carries it until it's put down. */
  startMove(civicId: number, def: string): void {
    this.game.select(null);
    this.use('place');
    this.place.startMove(civicId, def);
  }

  use(id: ToolId): void {
    const next = this[id];
    const shelf = this.shelf;
    this.shelf = null;
    if (next === this.active) {
      if (shelf) this.game.drawNow();
      return;
    }
    this.chosen = false;
    // On a phone the sheet that was open makes room for the map (the Districts panel comes with its tool).
    if (id !== 'select') this.game.oneSheet('tool', panelOf(id));
    this.active.deactivate();
    this.active = next;
    this.active.activate();
    this.dragging();
    this.game.renderer.terrain.uniforms.uGridOn.value = id === 'road' ? 1 : 0;
    this.game.renderer.terrain.limitStrong = LIMIT_TOOLS.has(id);
    this.game.drawNow();
  }

  /** Whose a finger's (or the left button's) drag is: the tool's, or the map's. */
  dragging(): void {
    this.game.renderer.controller.leftDragPans = !this.active.usesLeftDrag;
  }

  private pointer(e: PointerEvent): ToolPointer {
    const g = this.game.renderer.controller.screenToGround(e.clientX, e.clientY);
    return {
      clientX: e.clientX,
      clientY: e.clientY,
      ground: g ? { x: g.x, z: g.z } : null,
      button: e.button,
      shift: e.shiftKey,
      ctrl: e.ctrlKey || e.metaKey,
      alt: e.altKey,
      id: e.pointerId,
      type: e.pointerType,
    };
  }

  /**
   * Is this the pointer the tools go by? The browser's primary one is the first finger on the page: with a
   * thumb resting on the tools it is that, and all the other hand did on the map came to nothing.
   */
  private leads(e: PointerEvent): boolean {
    return e.isPrimary || e.pointerId === this.lead;
  }

  private onDown(e: PointerEvent): void {
    this.game.pointerType = e.pointerType;
    if (e.isPrimary) {
      this.pressed.clear();
      this.pinch = false;
    }
    if (!this.pressed.size) {
      this.lead = e.pointerId;
      // (The window's listener notes only the primary pointer's presses.)
      if (!e.isPrimary) this.game.presses.press(e, false);
    }
    this.pressed.add(e.pointerId);
    this.endLong();
    this.dropEarly();
    // A pop-up over the city goes when the map is pressed.
    this.game.openPopup(null);
    // The second click of a double click on a card or a panel's × that has gone: no press on the map
    // (it built a second road, or knocked down the house behind).
    const from = this.leads(e) && e.button === 0 ? this.game.presses.cameThrough() : null;
    if (from && document.elementFromPoint(from.x, from.y) === this.game.renderer.canvas) return;
    if (!this.leads(e)) {
      // A second finger: the first one's press is a pinch, not a click.
      if (!this.pinch) {
        this.pinch = true;
        this.game.presses.forget();
        this.clickDown = null;
        this.leftDown = null;
        this.photoDown = null;
        if (!this.game.photo) this.active.pointerCancel?.();
      }
      return;
    }
    // Photo mode (M16) has no tools: a click only picks something to follow.
    if (this.game.photo) {
      if (e.button === 0)
        this.photoDown = { x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType };
      return;
    }
    if (e.button === 2) {
      this.rightDown = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button === 0) {
      this.leftDown = e.pointerId;
      this.chosen = true;
    }
    const again = this.game.presses.again();
    // A finger or a pen held still is a long press (M49), for the select tool and the tools that act
    // on a tap (a drawing tool's press starts its stroke).
    if (
      e.button === 0 &&
      e.pointerType !== 'mouse' &&
      (this.active.clickOnly || this.active === this.select)
    ) {
      const at = { x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType };
      this.long = {
        ...at,
        downAt: e.timeStamp,
        moved: false,
        timer: setTimeout(() => this.longPress(at), LONG_PRESS_MS),
      };
    }
    // A tool that acts on a click waits for the button to come up near where it went down: a longer
    // drag is the camera panning (P3).
    if (this.active.clickOnly) {
      if (e.button === 0)
        this.clickDown = {
          tool: this.active,
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          type: e.pointerType,
          again,
        };
      return;
    }
    const p = { ...this.pointer(e), again };
    if (this.active.brush && e.pointerType === 'touch') {
      const hold = this.active.brush === 'hold';
      const timer = hold ? setTimeout(() => this.pressEarly(), BRUSH_HOLD_MS) : undefined;
      this.early = { tool: this.active, p, timer };
    } else this.active.pointerDown(p);
  }

  /** The brush has the press that was kept from it: it is no pinch. */
  private pressEarly(): void {
    const e = this.early;
    this.dropEarly();
    if (e && e.tool === this.active) e.tool.pointerDown(e.p);
  }

  private dropEarly(): void {
    clearTimeout(this.early?.timer);
    this.early = null;
  }

  /**
   * A second mouse button went down, or the left one came up, while another is held. The right one is a
   * change of mind: it takes back the stroke or the click, as Escape does, and the tool stays out. The
   * left one's release ends the stroke there and then, though the browser says so only by a move.
   */
  private onButtons(e: PointerEvent): void {
    if (this.leftDown !== e.pointerId || e.pointerType === 'touch') return;
    if (e.buttons & 2) {
      this.game.presses.forget();
      this.leftDown = null;
      this.clickDown = null;
      this.endLong();
      // (The select tool's cancel lets go of what is selected: here it only forgets the press.)
      if (this.active.usesLeftDrag) this.active.cancel();
      else this.active.pointerCancel?.();
    } else if (!(e.buttons & 1)) this.release(e);
  }

  private onMove(e: PointerEvent): void {
    const l = this.long;
    if (l && e.pointerId === l.id) {
      const d = Math.hypot(e.clientX - l.x, e.clientY - l.y);
      if (d > 0) l.moved = true;
      // A long press holds closer than a tap may wander (a tap's 10 px): a slow page's tap whose
      // moves take half a second to arrive mustn't turn into one.
      if (d > LONG_PRESS_SLOP) this.endLong();
    }
    if (this.leads(e)) {
      this.hover = e.pointerType === 'touch' ? null : e;
      this.game.pointerAt(e.clientX, e.clientY);
    }
    if (this.game.photo || !this.leads(e) || this.pinch) return;
    if (this.game.renderer.controller.isDragging && !this.active.usesLeftDrag) return;
    const first = this.early?.p;
    if (first) {
      if (Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) <= clickSlop(first.type)) return;
      this.pressEarly();
    }
    this.active.pointerMove(this.pointer(e));
  }

  /**
   * Each frame: when the map has moved under a mouse that stays where it is (a swipe, the keys, a zoom), the
   * tool in hand hears where the pointer is now, as of a move. The browser says nothing, and a road's ghost
   * and price slid away with the map while a click built to where the pointer had come to be.
   */
  follow(): void {
    const { x, z, distance, yaw, tilt } = this.game.renderer.controller.current;
    const v = this.view;
    const still =
      Math.abs(x - v.x) < 0.05 &&
      Math.abs(z - v.z) < 0.05 &&
      Math.abs(distance - v.distance) < 0.05 &&
      Math.abs(yaw - v.yaw) < 1e-4 &&
      Math.abs(tilt - v.tilt) < 1e-4;
    if (still) return;
    Object.assign(v, { x, z, distance, yaw, tilt });
    this.nudge();
  }

  /** Tell the tool in hand again where the mouse is on the map, as if it had moved. */
  nudge(): void {
    const g = this.game;
    if (!this.hover || this.active === this.select) return;
    if (g.photo || g.screen || g.modal || g.question || this.pinch) return;
    if (g.renderer.controller.isDragging && !this.active.usesLeftDrag) return;
    this.active.pointerMove(this.pointer(this.hover));
  }

  /** Forget a pending long press (of this pointer, or any). */
  private endLong(id?: number): void {
    if (!this.long || (id !== undefined && this.long.id !== id)) return;
    clearTimeout(this.long.timer);
    this.long = null;
  }

  /** The finger was held still: inspect, or show the tool's preview there; its release does nothing. */
  private longPress(at: { x: number; y: number; id: number; type: string }): void {
    this.long = null;
    if (this.pinch || !this.pressed.has(at.id) || this.game.photo) return;
    this.longPresses++;
    this.clickDown = null;
    this.held = at.id;
    this.game.renderer.controller.endDrag();
    navigator.vibrate?.(12);
    const p: ToolPointer = {
      clientX: at.x,
      clientY: at.y,
      ground: (() => {
        const g = this.game.renderer.controller.screenToGround(at.x, at.y);
        return g ? { x: g.x, z: g.z } : null;
      })(),
      button: 0,
      shift: false,
      ctrl: false,
      alt: false,
      id: at.id,
      type: at.type,
    };
    if (this.active === this.select) {
      this.select.pointerCancel();
      this.game.selectByTouch(this.game.renderer.pickNear(at.x, at.y), p.ground);
    } else this.active.pointerMove(p);
  }

  /** The pointer whose long press fired: its release is not a click. */
  private held: number | null = null;

  private onUp(e: PointerEvent): void {
    // Held still long enough, but a busy page ran the timer late: it is a long press all the same.
    const l = this.long;
    if (l && l.id === e.pointerId && !l.moved && e.timeStamp - l.downAt >= LONG_PRESS_MS) {
      clearTimeout(l.timer);
      this.longPress(l);
    }
    this.endLong(e.pointerId);
    if (this.held === e.pointerId) {
      this.held = null;
      this.pressed.delete(e.pointerId);
      // (Not after a pinch: the player has put the view where they want it.)
      if (!this.pinch) this.game.fingerLifted();
      if (!this.pressed.size) this.pinch = false;
      return;
    }
    // A thumb lifted off the tools ends nothing the other hand is doing on the map.
    if (!this.pressed.delete(e.pointerId) && this.pressed.size) return;
    // The other fingers of a pinch come up to nothing; the last one up ends it.
    if (!this.leads(e)) {
      if (!this.pressed.size) this.pinch = false;
      return;
    }
    const pinched = this.pinch;
    if (!this.pressed.size) this.pinch = false;
    if (this.game.photo) {
      const d = this.photoDown;
      this.photoDown = null;
      if (
        d &&
        !pinched &&
        e.button === 0 &&
        e.pointerId === d.id &&
        Math.hypot(e.clientX - d.x, e.clientY - d.y) <= clickSlop(d.type)
      )
        this.game.photoClick(e.clientX, e.clientY);
      return;
    }
    // Another button came up last, with the left one's own release never told: its stroke is over too.
    if (e.button !== 0 && this.leftDown === e.pointerId) this.release(e);
    if (e.button === 2) {
      const d = this.rightDown;
      this.rightDown = null;
      // A right click without a drag cancels the current action.
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) this.cancelOrExit();
      return;
    }
    if (e.button === 0) this.release(e);
  }

  /** The left button (or the finger) came up: the tool's click, or the end of its stroke. */
  private release(e: PointerEvent): void {
    this.leftDown = null;
    const up = { ...this.pointer(e), button: 0 };
    const c = this.clickDown;
    if (c && e.pointerId === c.id) {
      this.clickDown = null;
      // The tool was left, or changed, between the press and the release: nothing to do.
      if (c.tool !== this.active) return;
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) <= clickSlop(c.type)) {
        // A finger's tap shows what would happen and asks first, where the tool can (`Tool.tap`).
        if (c.type === 'touch' && c.tool.tap) c.tool.tap(up);
        else c.tool.pointerDown({ ...up, again: c.again });
      }
      // A pan: moves were not delivered while the camera held the pointer, so put the ghost and hint
      // back under it now.
      else c.tool.pointerMove(up);
      return;
    }
    this.pressEarly();
    this.active.pointerUp(up);
  }

  cancelOrExit(): void {
    if (!this.active.cancel() && this.active !== this.select) this.use('select');
  }

  /**
   * Escape: close the pop-up that is open (a data map menu, the weather, a phone's Build sheet), cancel
   * or leave the tool; with nothing left, close the open panel or pause.
   */
  private escape(): void {
    // A question a tap put (build here? clear this?) is answered no first.
    if (this.game.question) {
      this.game.answer(false);
      return;
    }
    if (this.game.popup) {
      this.game.openPopup(null);
      return;
    }
    if (this.active.cancel()) return;
    // The map editor (M24) keeps its brush; its own bar has the way out.
    if (this.game.mode === 'editor') return;
    if (this.active !== this.select) this.use('select');
    else if (this.game.panel) this.game.closePanel();
    else if (this.shelf) this.use('select');
    else this.game.openScreen('pause');
  }

  /**
   * The browser's Back in a city (a phone's back swipe, `backGuard.ts`): what Escape does, one step
   * at a time. Photo mode steps out of picking, then out of photo mode.
   */
  back(): void {
    const g = this.game;
    if (g.photo) {
      if (g.photo.picking) g.setPhoto({ picking: false });
      else g.exitPhoto();
    } else if (!g.leaveModal()) this.escape();
  }

  private onKey(e: KeyboardEvent): void {
    if (typingIn(e)) return;
    // Menus handle their own keys.
    if (this.game.screen) return;
    // Down in the street the keys are the street's (`src/ui/street/StreetView.tsx`), and on a ride the ride's: from
    // the map, Escape had opened the pause menu under it, unseen, and nobody could get off by their keys any more.
    if (this.game.street || this.game.seat) return;
    if (this.game.photo) {
      if (this.photoKey(e)) e.preventDefault();
      return;
    }
    // A card over the city (a scenario's brief) has the keys until it is answered.
    if (this.game.modal) {
      if (this.game.modalKey(e)) e.preventDefault();
      return;
    }
    if (this.active.key?.(e)) {
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape') {
      // Handled here: the menus' own Escape listener must not undo what this press opened.
      e.preventDefault();
      if (!e.repeat) this.escape();
      return;
    }
    // Undo: ⌘Z / Ctrl+Z or U; redo: ⇧⌘Z / Ctrl+Shift+Z, Ctrl+Y or Shift+U (M14).
    const mod = modDown(e);
    const key = mod ? letterKey(e) : e.code;
    if ((key === 'KeyZ' && mod && e.shiftKey) || (key === 'KeyY' && mod) || (key === 'KeyU' && e.shiftKey)) {
      e.preventDefault();
      void this.game.redo();
      return;
    }
    if ((key === 'KeyZ' && mod) || (key === 'KeyU' && !mod)) {
      e.preventDefault();
      void this.game.undo();
      return;
    }
    // (Held down, a key sends itself again and again: a tool is taken out or put away once.)
    if (mod || e.altKey || e.repeat) return;
    // The city's tools aren't in the map editor.
    if (this.game.mode === 'editor') return;
    switch (e.code) {
      case 'KeyT':
        // Shift+T: the terrain tools (M24).
        if (e.shiftKey) this.use(this.active === this.terrain ? 'select' : 'terrain');
        else this.use('road');
        break;
      case 'KeyZ':
        this.zone.setZone('R');
        this.use('zone');
        break;
      case 'KeyX':
        this.zone.setZone('C');
        this.use('zone');
        break;
      case 'KeyC':
        this.zone.setZone('I');
        this.use('zone');
        break;
      case 'KeyV':
        this.zone.setZone('none');
        this.use('zone');
        break;
      case 'KeyB':
        this.use('bulldoze');
        break;
      case 'KeyI':
        // Shift+I: step inside.
        if (e.shiftKey) {
          if (this.game.walks) this.use(this.active === this.walk ? 'select' : 'walk');
        } else this.use(this.active === this.district ? 'select' : 'district');
        break;
      case 'KeyH':
        this.use('select');
        break;
      case 'KeyK':
        this.game.enterPhoto();
        break;
    }
  }

  /** Photo mode's keys (M16); the camera keys still work through the camera controller. */
  private photoKey(e: KeyboardEvent): boolean {
    const g = this.game;
    const p = g.photo!;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    // A focused button in the photo panel answers Enter and Space itself.
    if ((e.code === 'Enter' || e.code === 'Space') && (e.target as HTMLElement | null)?.tagName === 'BUTTON')
      return false;
    // (K held down went in and out of photo mode, as fast as the key repeats. Tab still goes on to the next button.)
    if (e.repeat) return ['Escape', 'KeyK', 'KeyH', 'Space', 'Enter'].includes(e.code);
    switch (e.code) {
      case 'Escape':
        if (p.picking) g.setPhoto({ picking: false });
        else g.exitPhoto();
        return true;
      case 'KeyK':
        g.exitPhoto();
        return true;
      case 'KeyH':
        g.setPhoto({ panel: !p.panel });
        return true;
      case 'Space':
        g.setPhoto({ running: !p.running });
        return true;
      case 'Enter':
        void g.savePhoto();
        return true;
    }
    return false;
  }
}
