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
import { typingIn } from '../client/keys';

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
  | 'cleanup';

/** A finger held this long without moving is a long press (M49), within this many px. */
export const LONG_PRESS_MS = 500;
export const LONG_PRESS_SLOP = 6;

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
  active: Tool;
  private rightDown: { x: number; y: number } | null = null;
  /** Where a left press began for a click-only tool (P3), until the button comes up. */
  private clickDown: { tool: Tool; x: number; y: number; id: number; type: string } | null = null;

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
    this.active = this.select;
    const canvas = game.renderer.canvas;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    // A touch the browser takes over (a scroll, a system gesture) is no press, and no click.
    window.addEventListener('pointercancel', (e) => {
      this.endLong(e.pointerId);
      this.pressed.delete(e.pointerId);
      if (this.clickDown?.id === e.pointerId) this.clickDown = null;
      if (this.photoDown?.id === e.pointerId) this.photoDown = null;
      if (!this.pressed.size) this.pinch = false;
    });
    canvas.addEventListener('pointerleave', (e) => {
      // A finger lifting isn't the cursor leaving (M49): what a long press showed stays to be read.
      if (e.pointerType === 'touch') return;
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
   * away a tool that wasn't out any more.)
   */
  toggle(id: ToolId): void {
    // On a phone a panel hides the options of the tool in hand: its button brings them back.
    if (id === this.activeId && id !== 'select' && this.game.oneSheet('tool', panelOf(id))) return;
    this.use(this.activeId === id && id !== 'select' ? 'select' : id);
  }

  /** Whether a building category's options are out now (public transport's include the stop tool). */
  browsing(category: CivicCategory): boolean {
    return (
      (this.activeId === 'place' && this.place.category === category) ||
      (category === 'transit' && this.activeId === 'stop')
    );
  }

  /** Pick up a civic building to move it (M14): the place tool carries it until it's put down. */
  startMove(civicId: number, def: string): void {
    this.game.select(null);
    this.use('place');
    this.place.startMove(civicId, def);
  }

  use(id: ToolId): void {
    const next = this[id];
    if (next === this.active) return;
    // On a phone the sheet that was open makes room for the map (the Districts panel comes with its tool).
    if (id !== 'select') this.game.oneSheet('tool', panelOf(id));
    this.active.deactivate();
    this.active = next;
    this.active.activate();
    this.game.renderer.controller.leftDragPans = !next.usesLeftDrag;
    this.game.renderer.terrain.uniforms.uGridOn.value = id === 'road' ? 1 : 0;
    this.game.renderer.terrain.limitStrong = LIMIT_TOOLS.has(id);
    this.game.notify();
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

  private onDown(e: PointerEvent): void {
    this.game.pointerType = e.pointerType;
    if (e.isPrimary) {
      this.pressed.clear();
      this.pinch = false;
    }
    this.pressed.add(e.pointerId);
    this.endLong();
    if (!e.isPrimary) {
      // A second finger: the first one's press is a pinch, not a click.
      if (!this.pinch) {
        this.pinch = true;
        this.clickDown = null;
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
        };
      return;
    }
    this.active.pointerDown(this.pointer(e));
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
    if (e.isPrimary) this.game.pointerAt(e.clientX, e.clientY);
    if (this.game.photo || !e.isPrimary || this.pinch) return;
    if (this.game.renderer.controller.isDragging && !this.active.usesLeftDrag) return;
    this.active.pointerMove(this.pointer(e));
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
      this.game.selectAt(this.game.renderer.pickNear(at.x, at.y), at.x, at.y);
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
      if (!this.pressed.size) this.pinch = false;
      return;
    }
    this.pressed.delete(e.pointerId);
    // The other fingers of a pinch come up to nothing; the last one up ends it.
    if (!e.isPrimary) {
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
    if (e.button === 2) {
      const d = this.rightDown;
      this.rightDown = null;
      // A right click without a drag cancels the current action.
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) this.cancelOrExit();
      return;
    }
    const c = this.clickDown;
    if (c && e.button === 0 && e.pointerId === c.id) {
      this.clickDown = null;
      // The tool was left, or changed, between the press and the release: nothing to do.
      if (c.tool !== this.active) return;
      const p = this.pointer(e);
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) <= clickSlop(c.type)) {
        // A finger's tap shows what would happen and asks first, where the tool can (`Tool.tap`).
        if (c.type === 'touch' && c.tool.tap) c.tool.tap(p);
        else c.tool.pointerDown(p);
      }
      // A pan: moves were not delivered while the camera held the pointer, so put the ghost and hint
      // back under it now.
      else c.tool.pointerMove(p);
      return;
    }
    this.active.pointerUp(this.pointer(e));
  }

  cancelOrExit(): void {
    if (!this.active.cancel() && this.active !== this.select) this.use('select');
  }

  /** Escape: cancel or leave the tool; with nothing left, close the open panel or pause. */
  private escape(): void {
    // A question a tap put (build here? clear this?) is answered no first.
    if (this.game.question) {
      this.game.answer(false);
      return;
    }
    if (this.active.cancel()) return;
    // The map editor (M24) keeps its brush; its own bar has the way out.
    if (this.game.mode === 'editor') return;
    if (this.active !== this.select) this.use('select');
    else if (this.game.panel) this.game.openPanel(this.game.panel);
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
    } else this.escape();
  }

  private onKey(e: KeyboardEvent): void {
    if (typingIn(e)) return;
    // Menus handle their own keys.
    if (this.game.screen) return;
    if (this.game.photo) {
      if (this.photoKey(e)) e.preventDefault();
      return;
    }
    if (this.active.key?.(e)) {
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape') {
      // Handled here: the menus' own Escape listener must not undo what this press opened.
      e.preventDefault();
      this.escape();
      return;
    }
    // Undo: ⌘Z / Ctrl+Z or U; redo: ⇧⌘Z / Ctrl+Shift+Z, Ctrl+Y or Shift+U (M14).
    const mod = modDown(e);
    if (
      (e.code === 'KeyZ' && mod && e.shiftKey) ||
      (e.code === 'KeyY' && mod) ||
      (e.code === 'KeyU' && e.shiftKey)
    ) {
      e.preventDefault();
      void this.game.redo();
      return;
    }
    if ((e.code === 'KeyZ' && mod) || (e.code === 'KeyU' && !mod)) {
      e.preventDefault();
      void this.game.undo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
        this.use(this.active === this.district ? 'select' : 'district');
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
