import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { MAP_SIZE } from '../data/world';
import { clamp, lerp, smoothstep } from '../sim/terrain/noise';
import { typingIn } from '../client/keys';

export interface CameraPose {
  x: number;
  z: number;
  distance: number;
  /** Rotation around the vertical axis (radians). 0 = looking north. */
  yaw: number;
  /** Player adjustment added to the zoom-dependent pitch (radians). */
  tilt: number;
}

export type CameraPresetName = 'overview' | 'city' | 'street' | 'aerial' | 'highway';

const MIN_DIST = 14;
const MAX_DIST = 3400;
/** How far out the camera may stand while it roams (following the atom bomb in). */
const ROAM_DIST = 6000;
/** Photo mode (M16) lets the camera come down to a person's eye level. */
const PHOTO_MIN_DIST = 2.5;
const EYE_HEIGHT = 1.6;
const BOUND = 300;

/**
 * Eased city-builder camera: pan (drag / WASD / edge scroll / two-finger swipe), rotate (right-drag
 * / Q E / Option-swipe / rotate gesture), zoom (wheel or pinch, towards the cursor). The pitch follows the zoom level, from a low street view to a
 * high overview, and the player can tilt on top of that.
 */
/**
 * Touch (M49): two fingers decide between moving (pinch, twist, pan) and tilting once one has moved
 * `decide` px; a tilt turns `tilt` per px the fingers slide (as a right-drag does with a mouse).
 */
export const TOUCH = {
  decide: 8,
  /** As far as a finger wanders (px) and is still tapping, not drawing (`clickSlop`). */
  tap: 10,
  tilt: 0.004,
  /**
   * How far two fingers must turn (radians, 12 degrees) before the view turns with them: a hand
   * turns a little in every pinch, and the map swung round with each zoom. Past it the view follows
   * the fingers from where they are then (no jump).
   */
  twist: 0.21,
  /** A finger not heard from for this long (ms) as another comes down alone has gone. */
  gone: 500,
  /**
   * The glide after a finger lets go of the map while moving (a flick): the speed is read over the
   * last `window` ms, a finger still for `rest` ms before lifting leaves the map where it is, and
   * the glide dies away with time constant `tau` (s). Speeds are per second as a share of the
   * camera's distance, so a flick feels the same at any zoom: none under `min`, at most `max`,
   * over at `stop`. A pinch or a twist in that window (`zoomed`, `turned`) glides nowhere.
   */
  glide: { window: 110, rest: 70, tau: 0.32, min: 0.12, max: 5, stop: 0.012, zoomed: 0.04, turned: 0.03 },
};

/** A finger on the map: where it is, and when it was last heard from. */
interface Finger {
  x: number;
  y: number;
  t: number;
}

/** An angle's difference brought into (-pi, pi]. */
function wrapAngle(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

export class CameraController {
  readonly goal: CameraPose = { x: MAP_SIZE / 2, z: MAP_SIZE / 2, distance: 2200, yaw: 0.3, tilt: 0 };
  readonly current: CameraPose = { ...this.goal };
  readonly target = new Vector3();
  leftDragPans = true;
  edgeScroll = false;
  /** Off while a menu covers the game: keys and screen edges don't move the camera. */
  inputEnabled = true;
  /**
   * How wheel input is read (M14): a mouse wheel zooms, a trackpad's two-finger swipe pans (and
   * rotates and tilts with Option/Alt or Shift held), a pinch zooms either way. `auto` goes by what
   * the device sends; `detected` is what it last looked like.
   */
  pointerDevice: 'auto' | 'mouse' | 'trackpad' = 'auto';
  detected: 'mouse' | 'trackpad' = 'mouse';
  /** Photo mode (M16): the camera may come lower and closer, down to eye level. */
  photo = false;
  /**
   * Something to ride with (photo mode's follow camera): the camera stays on it, looking the way it
   * travels unless the player turns (the turn is kept as an offset from its heading).
   */
  follow: { x: number; y: number; z: number; yaw: number } | null = null;
  private followOffset = 0;
  private followYaw: number | null = null;
  /**
   * Down in the street (`src/street/`): what stands the camera while the player is there, in place of the map's
   * own rules. It keeps `goal`, `current` and `target` near the player, as whatever draws the city reads them.
   */
  eye: { place(dt: number, c: CameraController): void } | null = null;
  /** Safari's pinch-and-rotate gesture in progress: its last scale and rotation. */
  private gesture: { scale: number; rotation: number } | null = null;
  /** Set by the app so presets can focus on where the city is. */
  focus: () => { x: number; z: number } = () => ({ x: MAP_SIZE / 2, z: MAP_SIZE / 2 });
  private keys = new Set<string>();
  /** How many times the player has moved the camera themselves (a drag, the wheel, a pinch, the keys). */
  userMoves = 0;
  /**
   * Following something off the map (M40: the atom bomb on its way in, from 5 km out): the goal may go
   * past the map's edge and further out than a player can zoom. Whoever sets it ends it with
   * `release()`, never by clearing it, so the limits close in again without a jump.
   */
  roam = false;
  /**
   * Coming back from a roam (`release`): the limits the goal is held to, from where the view was when
   * it ended (the map's own bounds and zoom at least), closing in on the map's over a second or so,
   * so a drag or a wheel turn that ended the roam carries on smoothly instead of the view jumping
   * back onto the map and the grabbed point being left kilometres away.
   */
  private home: { x0: number; x1: number; z0: number; z1: number; far: number } | null = null;

  /** End a roam: the map's limits come back, eased in from where the view is now. */
  release(): void {
    if (!this.roam) return;
    this.roam = false;
    const g = this.goal;
    const c = this.current;
    this.home = {
      x0: Math.min(-BOUND, g.x, c.x),
      x1: Math.max(MAP_SIZE + BOUND, g.x, c.x),
      z0: Math.min(-BOUND, g.z, c.z),
      z1: Math.max(MAP_SIZE + BOUND, g.z, c.z),
      far: Math.max(MAX_DIST, g.distance, c.distance),
    };
  }

  /** The farthest the camera may be now: a player's zoom, a roam's, or one easing back from a roam. */
  private far(): number {
    return this.roam ? ROAM_DIST : (this.home?.far ?? MAX_DIST);
  }
  private drag: {
    mode: 'pan' | 'rotate';
    plane: Plane;
    grab: Vector3;
    lastX: number;
    lastY: number;
    id: number;
  } | null = null;
  /** Fingers on the map (M49), by pointer id: where each is now. */
  private touches = new Map<number, Finger>();
  /**
   * Two fingers on the map (M49): a pinch zooms, a twist turns, and both fingers sliding up or down
   * together tilt. Which of the two it is is decided once the fingers have moved a little: `null`
   * until then, `move` (pan, zoom and turn at once, the ground under the fingers staying under
   * them) or `tilt`.
   */
  private twoFinger: {
    ids: [number, number];
    mode: 'move' | 'tilt' | null;
    start: [{ x: number; y: number }, { x: number; y: number }];
    dist: number;
    angle: number;
    midY: number;
    grab: Vector3;
    plane: Plane;
    distance: number;
    yaw: number;
    tilt: number;
    /** Whether the fingers have turned far enough for the view to turn with them (`TOUCH.twist`). */
    turning: boolean;
  } | null = null;
  /**
   * Where fingers lately put the view (time in ms), for the glide when they let go; and the glide
   * itself, in metres a second.
   */
  private trail: { t: number; x: number; z: number; distance: number; yaw: number }[] = [];
  private fling: { vx: number; vz: number } | null = null;
  /** Whether the map glides on after a flick (off with reduced motion). */
  glide = true;
  private ray = new Raycaster();
  private ndc = new Vector2();
  private tmp = new Vector3();
  private tmp2 = new Vector3();
  private pointer = { x: -1, y: -1, inside: false };
  private targetY = 0;

  constructor(
    readonly camera: PerspectiveCamera,
    private dom: HTMLElement,
    private heightAt: (x: number, z: number) => number,
  ) {
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    // Safari (macOS) reports trackpad pinch and rotate as gesture events.
    dom.addEventListener('gesturestart', this.onGesture as EventListener);
    dom.addEventListener('gesturechange', this.onGesture as EventListener);
    dom.addEventListener('gestureend', this.onGesture as EventListener);
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('pointerleave', () => (this.pointer.inside = false));
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    this.targetY = this.groundY(this.goal.x, this.goal.z);
    this.apply();
  }

  pitchFor(pose: CameraPose): number {
    const base = lerp(0.32, 1.0, smoothstep(25, 2600, pose.distance));
    return clamp(base + pose.tilt, this.photo ? 0.005 : 0.1, 1.52);
  }

  /** How far the point the camera looks at sits above the ground: eye level when close in photo mode. */
  private lift(distance: number): number {
    return this.photo ? EYE_HEIGHT * (1 - smoothstep(10, 150, distance)) : 0;
  }

  private groundY(x: number, z: number): number {
    return Math.max(0, this.heightAt(x, z));
  }

  setPose(pose: Partial<CameraPose>, instant = false): void {
    this.fling = null;
    Object.assign(this.goal, pose);
    this.clampGoal();
    if (instant) {
      Object.assign(this.current, this.goal);
      this.targetY = this.groundY(this.current.x, this.current.z);
      this.apply();
    }
  }

  /**
   * The camera lent for a picture from `pose` (`GameRenderer.captureView`), with nothing leading it about meanwhile.
   * What comes back puts the player's own view as it was, all of it: a glide goes on, whoever is followed is followed,
   * and it stands no higher or lower than it did, though the ground is higher or lower where the picture was taken.
   */
  lend(pose: CameraPose): () => void {
    const { targetY, fling, follow, followYaw, followOffset } = this;
    const [goal, current] = [{ ...this.goal }, { ...this.current }];
    this.follow = null;
    this.setPose(pose, true);
    return () => {
      Object.assign(this.goal, goal);
      Object.assign(this.current, current);
      Object.assign(this, { targetY, fling, follow, followYaw, followOffset });
      this.apply();
    };
  }

  preset(name: CameraPresetName, instant = false): void {
    const f = this.focus();
    switch (name) {
      case 'overview':
        this.setPose({ x: MAP_SIZE / 2, z: MAP_SIZE / 2 + 150, distance: 2750, yaw: 0.28, tilt: 0 }, instant);
        break;
      case 'city':
        this.setPose({ x: f.x, z: f.z, distance: 620, yaw: 0.55, tilt: 0 }, instant);
        break;
      case 'street':
        this.setPose({ x: f.x, z: f.z, distance: 70, yaw: 0.85, tilt: -0.02 }, instant);
        break;
      case 'aerial':
        this.setPose({ x: MAP_SIZE / 2, z: MAP_SIZE / 2, distance: 2500, yaw: 0, tilt: 0.6 }, instant);
        break;
      case 'highway':
        this.setPose({ x: f.x, z: f.z, distance: 300, yaw: -0.4, tilt: 0 }, instant);
        break;
    }
  }

  private clampGoal(): void {
    const g = this.goal;
    g.distance = clamp(g.distance, this.photo ? PHOTO_MIN_DIST : MIN_DIST, this.far());
    g.tilt = clamp(g.tilt, this.photo ? -1.2 : -0.35, 0.6);
    if (this.roam) return;
    const h = this.home;
    g.x = clamp(g.x, h ? h.x0 : -BOUND, h ? h.x1 : MAP_SIZE + BOUND);
    g.z = clamp(g.z, h ? h.z0 : -BOUND, h ? h.z1 : MAP_SIZE + BOUND);
  }

  /** Ground point under a screen position (ray-marched against the terrain), or null. */
  screenToGround(clientX: number, clientY: number, out = new Vector3()): Vector3 | null {
    const rect = this.dom.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const o = this.ray.ray.origin;
    const d = this.ray.ray.direction;
    if (d.y >= -0.001) return null;
    let prevT = 0;
    let step = Math.max(2, this.current.distance / 200);
    for (let t = step; t < 12000; t += step) {
      const x = o.x + d.x * t;
      const y = o.y + d.y * t;
      const z = o.z + d.z * t;
      const h = this.groundY(x, z);
      if (y <= h) {
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 20; k++) {
          const mid = (lo + hi) / 2;
          const my = o.y + d.y * mid;
          if (my <= this.groundY(o.x + d.x * mid, o.z + d.z * mid)) hi = mid;
          else lo = mid;
        }
        return out.set(o.x + d.x * hi, o.y + d.y * hi, o.z + d.z * hi);
      }
      prevT = t;
      step *= 1.01;
    }
    return null;
  }

  /** Where a spot of the ground is on the screen now (px; past the edges when it is out of view). */
  groundToScreen(x: number, z: number): { x: number; y: number } {
    const rect = this.dom.getBoundingClientRect();
    const v = this.tmp.set(x, this.groundY(x, z), z).project(this.camera);
    // (Behind the camera a point comes out mirrored: it is nowhere on the screen.)
    if (v.z > 1) return { x: -1e6, y: -1e6 };
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
  }

  /** Ease the view over until a spot of the ground, on the screen now, stands at this point of it (px). */
  moveSpot(x: number, z: number, to: { x: number; y: number }): void {
    const there = this.screenToGround(to.x, to.y);
    if (!there) return;
    this.setPose({ x: this.current.x + x - there.x, z: this.current.z + z - there.z });
  }

  private rayPlane(clientX: number, clientY: number, plane: Plane, out: Vector3): Vector3 | null {
    const rect = this.dom.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray.ray.intersectPlane(plane, out);
  }

  /**
   * The finger that draws with a tool, and where the view was on its way to as it came down: the map holds still
   * under it. (The tutorial flew the view to the end of the highway, and a road drawn from there at once came out a
   * fifth as long as the stroke, or "outside the city limits".)
   */
  private drawer: { id: number; x: number; y: number; to: CameraPose; drew: boolean } | null = null;

  /** Whether a finger is drawing on the map. */
  get drawnOn(): boolean {
    return this.drawer !== null;
  }

  /** The view stays where it stands, wherever it was going. */
  private stay(): void {
    Object.assign(this.goal, this.current);
  }

  private onPointerDown = (e: PointerEvent): void => {
    // Any press catches a gliding map.
    this.fling = null;
    if (e.pointerType === 'touch') {
      if (e.isPrimary) this.forgetGone(e.timeStamp);
      if (this.touches.size === 0) this.trail.length = 0;
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      // A second finger: whatever the first was doing (a pan, or a tool's stroke, which the tool
      // manager cancels), the two now move the camera.
      if (this.touches.size === 2) {
        this.drag = null;
        if (this.drawer) this.stay();
        this.drawer = null;
        this.beginGesture();
        return;
      }
      if (this.touches.size > 2) return;
      if (e.button === 0 && !this.leftDragPans && !this.follow && !this.roam)
        this.drawer = { id: e.pointerId, x: e.clientX, y: e.clientY, to: { ...this.goal }, drew: false };
    }
    const pan = e.button === 1 || (e.button === 0 && this.leftDragPans);
    const rotate = e.button === 2;
    if (!pan && !rotate) return;
    this.beginDrag(pan ? 'pan' : 'rotate', e.clientX, e.clientY, e.pointerId);
  };

  /**
   * The first finger on the glass, while others are still counted: they went without a word (`loneFinger`, ui/touch.ts),
   * and one finger alone went on pinching with one long gone. (One heard from a moment ago is a real pinch's.)
   */
  private forgetGone(now: number): void {
    for (const [id, f] of this.touches) if (now - f.t > TOUCH.gone) this.touches.delete(id);
    if (this.touches.size < 2) this.twoFinger = null;
    // (And what it drew with a tool is over: the map held still under it for ever.)
    if (this.drawer && !this.touches.has(this.drawer.id)) this.drawer = null;
  }

  /** Two fingers came down: remember where they and the camera were. */
  private beginGesture(): void {
    this.userMoves++;
    const [[ia, a], [ib, b]] = [...this.touches.entries()] as [[number, Finger], [number, Finger]];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const grab = this.screenToGround(mx, my) ?? this.target.clone();
    this.twoFinger = {
      ids: [ia, ib],
      mode: null,
      start: [{ ...a }, { ...b }],
      dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      midY: my,
      grab,
      plane: new Plane(new Vector3(0, 1, 0), -grab.y),
      distance: this.goal.distance,
      yaw: this.goal.yaw,
      tilt: this.goal.tilt,
      turning: false,
    };
  }

  /** Note where a finger has just put the view (for the glide when it lets go). */
  private track(t: number): void {
    const g = this.goal;
    const trail = this.trail;
    trail.push({ t, x: g.x, z: g.z, distance: g.distance, yaw: g.yaw });
    while (trail.length > 2 && t - trail[0]!.t > 4 * TOUCH.glide.window) trail.shift();
  }

  /**
   * The last finger let go at `t`: if it was moving the map just then, the map glides on. Not after
   * a pinch or a twist (the map would slide off as the fingers lift), nor when the finger had come
   * to rest first.
   */
  private letGo(t: number): void {
    const G = TOUCH.glide;
    const trail = this.trail;
    const last = trail[trail.length - 1];
    this.trail = [];
    if (!this.glide || !this.inputEnabled || !last || t - last.t > G.rest) return;
    const first = trail.find((p) => last.t - p.t <= G.window);
    if (!first || first === last) return;
    const dt = (last.t - first.t) / 1000;
    if (dt < 0.012) return;
    if (
      Math.abs(Math.log(last.distance / first.distance)) > G.zoomed ||
      Math.abs(wrapAngle(last.yaw - first.yaw)) > G.turned
    )
      return;
    let vx = (last.x - first.x) / dt;
    let vz = (last.z - first.z) / dt;
    const speed = Math.hypot(vx, vz) / this.goal.distance;
    if (speed < G.min) return;
    if (speed > G.max) {
      vx *= G.max / speed;
      vz *= G.max / speed;
    }
    this.fling = { vx, vz };
  }

  /** Whether the map is gliding on after a flick (tests). */
  get gliding(): boolean {
    return this.fling !== null;
  }

  /** The two fingers moved: zoom, turn and pan, or tilt. */
  private moveGesture(): void {
    const gs = this.twoFinger!;
    const a = this.touches.get(gs.ids[0]);
    const b = this.touches.get(gs.ids[1]);
    if (!a || !b) return;
    const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    if (!gs.mode) {
      const [sa, sb] = gs.start;
      const da = { x: a.x - sa.x, y: a.y - sa.y };
      const db = { x: b.x - sb.x, y: b.y - sb.y };
      const ma = Math.hypot(da.x, da.y);
      const mb = Math.hypot(db.x, db.y);
      const moved = Math.max(ma, mb);
      // A finger's move arrives before the other's: wait until both have moved (or one has moved
      // far while the other stays, a pinch or a twist about it).
      if (moved < TOUCH.decide || (Math.min(ma, mb) < TOUCH.decide / 2 && moved < TOUCH.decide * 2.5)) return;
      // Both fingers sliding the same way up or down, keeping their distance: a tilt.
      const vertical = (d: { x: number; y: number }) => Math.abs(d.y) > 2 * Math.abs(d.x);
      const together = Math.sign(da.y) === Math.sign(db.y) && da.y !== 0;
      const steady = Math.abs(dist - gs.dist) < moved * 0.35;
      gs.mode = vertical(da) && vertical(db) && together && steady ? 'tilt' : 'move';
    }
    const g = this.goal;
    if (gs.mode === 'tilt') {
      g.tilt = gs.tilt + (my - gs.midY) * TOUCH.tilt;
      this.clampGoal();
      return;
    }
    // Pinch and twist, the camera following the fingers at once (no easing: it's under them). The
    // view turns only once the fingers have clearly turned, and from where they are then.
    if (!gs.turning && Math.abs(wrapAngle(angle - gs.angle)) >= TOUCH.twist) {
      gs.turning = true;
      gs.angle = angle;
    }
    g.distance = gs.distance * (gs.dist / dist);
    if (gs.turning) g.yaw = gs.yaw + wrapAngle(angle - gs.angle);
    this.clampGoal();
    const c = this.current;
    c.distance = g.distance;
    c.yaw = g.yaw;
    this.apply();
    // The ground first under the fingers stays under them.
    const p = this.rayPlane(mx, my, gs.plane, this.tmp);
    if (p) {
      g.x += gs.grab.x - p.x;
      g.z += gs.grab.z - p.z;
      this.clampGoal();
      c.x = g.x;
      c.z = g.z;
      this.apply();
    }
  }

  /** Fingers on the map now (M49; tests). */
  get fingers(): number {
    return this.touches.size;
  }

  /**
   * Start dragging the map from a screen point: a press on the canvas does this itself, and so does
   * one that began on a panel floating over the map and then turned into a drag.
   */
  beginDrag(mode: 'pan' | 'rotate', clientX: number, clientY: number, pointerId: number): void {
    this.userMoves++;
    const grab = this.screenToGround(clientX, clientY) ?? this.target.clone();
    this.drag = {
      mode,
      plane: new Plane(new Vector3(0, 1, 0), -grab.y),
      grab,
      lastX: clientX,
      lastY: clientY,
      id: pointerId,
    };
    this.dom.setPointerCapture?.(pointerId);
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.dom.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
    this.pointer.inside =
      this.pointer.x >= 0 &&
      this.pointer.y >= 0 &&
      this.pointer.x < rect.width &&
      this.pointer.y < rect.height;
    const t = this.touches.get(e.pointerId);
    if (t) {
      t.x = e.clientX;
      t.y = e.clientY;
      t.t = e.timeStamp;
      const w = this.drawer;
      if (w && w.id === e.pointerId && Math.hypot(t.x - w.x, t.y - w.y) > TOUCH.tap) w.drew = true;
      if (this.twoFinger) {
        this.moveGesture();
        if (this.twoFinger.mode === 'move') this.track(e.timeStamp);
        return;
      }
    }
    const d = this.drag;
    // Only the pointer that began a drag moves it (a second finger is a gesture, above).
    if (!d || e.pointerId !== d.id) return;
    if (d.mode === 'pan') {
      const p = this.rayPlane(e.clientX, e.clientY, d.plane, this.tmp);
      if (p) {
        this.goal.x += d.grab.x - p.x;
        this.goal.z += d.grab.z - p.z;
        this.clampGoal();
        this.current.x = this.goal.x;
        this.current.z = this.goal.z;
        this.apply();
        if (t) this.track(e.timeStamp);
      }
    } else {
      this.goal.yaw -= (e.clientX - d.lastX) * 0.006;
      this.goal.tilt += (e.clientY - d.lastY) * 0.004;
      this.clampGoal();
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent): void => {
    const w = this.drawer;
    if (w && w.id === e.pointerId) {
      this.drawer = null;
      // What was drawn stays under the player's eyes; a tap lets the view go on, and so does a view asked for since.
      const { to } = w;
      if (w.drew && (Object.keys(to) as (keyof CameraPose)[]).every((k) => to[k] === this.goal[k]))
        this.stay();
    }
    const finger = this.touches.delete(e.pointerId);
    if (finger && this.twoFinger) {
      // One of two fingers lifted: the gesture ends, and the one left carries on panning (where a
      // tool's stroke doesn't take a single finger).
      this.twoFinger = null;
      const [rest] = [...this.touches.entries()];
      if (rest && this.touches.size === 1 && this.leftDragPans)
        this.beginDrag('pan', rest[1].x, rest[1].y, rest[0]);
      if (this.touches.size === 0 && e.type === 'pointerup') this.letGo(e.timeStamp);
      return;
    }
    const panned = this.drag?.mode === 'pan' && e.pointerId === this.drag.id;
    if (!this.drag || e.pointerId === this.drag.id) this.drag = null;
    // The last finger let go of the map while moving it: it glides on (not a touch the browser took).
    if (finger && this.touches.size === 0) {
      if (panned && e.type === 'pointerup') this.letGo(e.timeStamp);
      else this.trail = [];
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.fling = null;
    this.userMoves++;
    const lines = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 600 : 1;
    const dx = e.deltaX * lines;
    const dy = e.deltaY * lines;
    // A pinch arrives as a wheel with Ctrl held (Chrome, Firefox, Edge); Safari sends gestures.
    if (e.ctrlKey && !e.metaKey) {
      if (this.gesture) return;
      this.detected = 'trackpad';
      this.zoomBy(Math.exp(clamp(dy, -80, 80) * 0.012), e.clientX, e.clientY);
      return;
    }
    const device = this.pointerDevice === 'auto' ? this.classify(e) : this.pointerDevice;
    if (device === 'trackpad') {
      if (e.altKey || e.shiftKey) {
        // Two fingers with Option/Alt or Shift: sideways turns, up and down tilts.
        this.goal.yaw -= dx * 0.005;
        this.goal.tilt -= dy * 0.003;
      } else this.panBy(dx, dy, this.goal.distance * 0.0012);
      this.clampGoal();
      return;
    }
    const f = Math.exp(clamp(dy, -300, 300) * 0.0016);
    this.zoomBy(f, e.clientX, e.clientY);
  };

  /**
   * Mouse or trackpad? A mouse wheel moves in coarse notches (lines, or whole pixels in large steps
   * straight up and down); a trackpad streams small, often fractional, two-axis deltas.
   */
  private classify(e: WheelEvent): 'mouse' | 'trackpad' {
    if (e.deltaMode !== 0) this.detected = 'mouse';
    else if (e.deltaX !== 0 || !Number.isInteger(e.deltaY) || Math.abs(e.deltaY) < 12)
      this.detected = 'trackpad';
    else if (Math.abs(e.deltaY) >= 50) this.detected = 'mouse';
    return this.detected;
  }

  /** Move the camera by a screen-space amount (a trackpad swipe): the map follows the fingers. */
  private panBy(dx: number, dy: number, perPixel: number): void {
    const s = Math.sin(this.goal.yaw);
    const c = Math.cos(this.goal.yaw);
    this.goal.x += (dx * c + dy * s) * perPixel;
    this.goal.z += (-dx * s + dy * c) * perPixel;
  }

  private onGesture = (
    e: Event & { scale?: number; rotation?: number; clientX?: number; clientY?: number },
  ): void => {
    e.preventDefault();
    // An iPhone or iPad sends these for two fingers on the screen too, beside their pointer events:
    // the fingers already move the camera (`moveGesture`), so a second zoom and turn from the same
    // pinch made it stutter. Only a trackpad's gestures (no finger down) are read here.
    if (this.touches.size > 0) {
      this.gesture = null;
      return;
    }
    const scale = e.scale ?? 1;
    const rotation = e.rotation ?? 0;
    if (e.type === 'gesturestart') {
      this.gesture = { scale, rotation };
      this.detected = 'trackpad';
      return;
    }
    if (e.type === 'gestureend' || !this.gesture) {
      this.gesture = null;
      return;
    }
    this.userMoves++;
    if (scale > 0) this.zoomBy(this.gesture.scale / scale, e.clientX, e.clientY);
    this.goal.yaw -= ((rotation - this.gesture.rotation) * Math.PI) / 180;
    this.gesture = { scale, rotation };
    this.clampGoal();
  };

  zoomBy(f: number, clientX?: number, clientY?: number): void {
    const oldD = this.goal.distance;
    const newD = clamp(oldD * f, MIN_DIST, Math.max(MIN_DIST, this.far()));
    if (clientX !== undefined && clientY !== undefined && newD < oldD) {
      const a = this.screenToGround(clientX, clientY, this.tmp2);
      if (a) {
        const k = 1 - newD / oldD;
        this.goal.x += (a.x - this.goal.x) * k;
        this.goal.z += (a.z - this.goal.z) * k;
      }
    }
    this.goal.distance = newD;
    this.clampGoal();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // A Mac says nothing of a key let go while Cmd is down, so whatever was held is let go with it; and Cmd or
    // Ctrl with a letter is the browser's: ⌘= to make the page bigger flew the view all the way in.
    if (e.metaKey) this.keys.clear();
    if (typingIn(e)) return;
    if (!this.inputEnabled) return;
    if (e.metaKey || e.ctrlKey) return;
    this.fling = null;
    this.keys.add(e.code);
  };

  update(dt: number): void {
    if (this.eye) {
      this.keys.clear();
      this.eye.place(dt, this);
      return;
    }
    if (this.drawer) return;
    const k = this.keys;
    const g = this.goal;
    // Back from a roam: the limits close in on the map's (most of the way in a second).
    const h = this.home;
    if (h) {
      const a = 1 - Math.exp(-dt * 2.5);
      h.x0 += (-BOUND - h.x0) * a;
      h.x1 += (MAP_SIZE + BOUND - h.x1) * a;
      h.z0 += (-BOUND - h.z0) * a;
      h.z1 += (MAP_SIZE + BOUND - h.z1) * a;
      h.far += (MAX_DIST - h.far) * a;
      if (
        h.x0 > -BOUND - 1 &&
        h.x1 < MAP_SIZE + BOUND + 1 &&
        h.z0 > -BOUND - 1 &&
        h.z1 < MAP_SIZE + BOUND + 1 &&
        h.far < MAX_DIST + 1
      )
        this.home = null;
      this.clampGoal();
    }
    const panSpeed = g.distance * 0.9 * dt;
    let fx = 0;
    let fz = 0;
    if (!this.inputEnabled) k.clear();
    if (k.has('KeyW') || k.has('ArrowUp')) fz -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) fz += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) fx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) fx += 1;
    if (this.edgeScroll && this.inputEnabled && this.pointer.inside && !this.drag) {
      const rect = this.dom.getBoundingClientRect();
      const m = 14;
      if (this.pointer.x < m) fx -= 1;
      if (this.pointer.x > rect.width - m) fx += 1;
      if (this.pointer.y < m) fz -= 1;
      if (this.pointer.y > rect.height - m) fz += 1;
    }
    if (
      fx ||
      fz ||
      ['KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Equal', 'NumpadAdd', 'Minus', 'NumpadSubtract'].some((c) => k.has(c))
    )
      this.userMoves++;
    if (fx || fz) {
      const s = Math.sin(g.yaw);
      const c = Math.cos(g.yaw);
      // Forward on screen is -z rotated by yaw.
      g.x += (fx * c + fz * s) * panSpeed;
      g.z += (-fx * s + fz * c) * panSpeed;
    }
    if (k.has('KeyQ')) g.yaw += 1.6 * dt;
    if (k.has('KeyE')) g.yaw -= 1.6 * dt;
    if (k.has('KeyR')) g.tilt += 0.8 * dt;
    if (k.has('KeyF')) g.tilt -= 0.8 * dt;
    if (k.has('Equal') || k.has('NumpadAdd')) g.distance *= Math.exp(-1.8 * dt);
    if (k.has('Minus') || k.has('NumpadSubtract')) g.distance *= Math.exp(1.8 * dt);
    // Gliding on after a flick: the speed dies away, and the view goes with the goal (no easing, as
    // under the finger) so the glide carries straight on from the drag.
    let glided = false;
    const fl = this.fling;
    if (fl) {
      if (!this.inputEnabled || this.follow || this.roam || this.drag || this.twoFinger) this.fling = null;
      else {
        const x = g.x + fl.vx * dt;
        const z = g.z + fl.vz * dt;
        g.x = x;
        g.z = z;
        this.clampGoal();
        const fade = Math.exp(-dt / TOUCH.glide.tau);
        fl.vx *= fade;
        fl.vz *= fade;
        glided = true;
        // The map's edge stops it that way (it slides on along the edge).
        if (g.x !== x) fl.vx = 0;
        if (g.z !== z) fl.vz = 0;
        if (Math.hypot(fl.vx, fl.vz) / g.distance < TOUCH.glide.stop) this.fling = null;
      }
    }
    const f = this.follow;
    if (f) {
      // Keep any turn the player made since the last frame as an offset from the heading.
      if (this.followYaw !== null) this.followOffset += g.yaw - this.followYaw;
      g.yaw = f.yaw + this.followOffset;
      this.followYaw = g.yaw;
      g.x = f.x;
      g.z = f.z;
    } else {
      if (this.followYaw !== null) {
        // It may have gone round and round: back to within a turn, or the next move would unwind them all.
        const turns = Math.round(g.yaw / (2 * Math.PI)) * 2 * Math.PI;
        g.yaw -= turns;
        this.current.yaw -= turns;
      }
      this.followYaw = null;
      this.followOffset = 0;
    }
    this.clampGoal();

    const a = 1 - Math.exp(-dt * 9);
    const c = this.current;
    if (f || glided) {
      // Ride with it: no easing on position, or the camera trails behind.
      c.x = g.x;
      c.z = g.z;
    } else {
      c.x += (g.x - c.x) * a;
      c.z += (g.z - c.z) * a;
    }
    c.distance *= Math.exp((Math.log(g.distance) - Math.log(c.distance)) * a);
    c.yaw += (g.yaw - c.yaw) * a;
    c.tilt += (g.tilt - c.tilt) * a;
    const ground = f ? f.y : this.groundY(c.x, c.z);
    this.targetY += (ground - this.targetY) * (f ? 1 : 1 - Math.exp(-dt * 5));
    this.apply();
  }

  private apply(): void {
    const c = this.current;
    const pitch = this.pitchFor(c);
    this.target.set(c.x, this.targetY + this.lift(c.distance), c.z);
    const cp = Math.cos(pitch);
    const pos = this.camera.position;
    pos.set(
      c.x + Math.sin(c.yaw) * cp * c.distance,
      this.target.y + Math.sin(pitch) * c.distance,
      c.z + Math.cos(c.yaw) * cp * c.distance,
    );
    const floor = this.groundY(pos.x, pos.z) + (this.photo ? 0.6 : 4);
    if (pos.y < floor) pos.y = floor;
    this.camera.near = clamp(c.distance * 0.02, this.photo ? 0.25 : 0.5, 20);
    this.camera.far = Math.max(14000, c.distance * 6);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.target);
  }

  get isDragging(): boolean {
    return this.drag !== null;
  }

  /** Let go of a drag in progress (a long press took the finger, M49). */
  endDrag(): void {
    this.drag = null;
  }

  /**
   * Is the camera at rest (M49: a still scene draws fewer frames)? Nothing held, no keys down, no
   * roam, and the view where it is going to within a few centimetres.
   */
  settled(): boolean {
    const g = this.goal;
    const c = this.current;
    return (
      !this.drag &&
      !this.fling &&
      !this.roam &&
      !this.home &&
      this.keys.size === 0 &&
      Math.abs(g.x - c.x) < 0.05 &&
      Math.abs(g.z - c.z) < 0.05 &&
      Math.abs(g.distance - c.distance) < 0.05 &&
      Math.abs(g.yaw - c.yaw) < 1e-4 &&
      Math.abs(g.tilt - c.tilt) < 1e-4
    );
  }
}
