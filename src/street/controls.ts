import { WALK, type Steps } from './walker';
import { steerOf, type Pedals } from './car';

/** Everything the street answers to. A press is taken once; a hold is as long as it is held. */
export type Press = 'jump' | 'act' | 'wave' | 'horn' | 'view' | 'photo' | 'up' | 'enter';

/** A person who jogs and one who runs, as shares of the stick's edge (keys have no in-between). */
const JOG = 0.66;
/** The stick's middle, where a resting thumb doesn't walk them off, and how gently it starts from there. */
const DEAD = 0.12;

/**
 * What the player's hands are doing, whichever hands: two thumbs, keys, a mouse. `StreetView` and the keys write into
 * it, `Street` reads it once a frame; nothing here knows where the player is.
 */
export class Controls {
  /** The thumb that walks and steers: right and forward are positive, 1 at the edge. */
  readonly stick = { x: 0, y: 0, held: false };
  /** How far the view was turned since it was last asked (radians). */
  private looked = { x: 0, y: 0 };
  /** The big buttons held at the wheel. */
  readonly pedals = { go: false, brake: false };
  hornHeld = false;
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<Press>();

  press(p: Press): void {
    this.pressed.add(p);
  }

  /** Was it pressed since last asked? */
  took(p: Press): boolean {
    return this.pressed.delete(p);
  }

  look(x: number, y: number): void {
    this.looked.x += x;
    this.looked.y += y;
  }

  /** The turn asked for since last time, the arrow keys' share of it in. */
  takeLook(dt: number, driving: boolean): { x: number; y: number } {
    const k = (code: string) => (this.keys.has(code) ? 1 : 0);
    const { x, y } = this.looked;
    this.looked = { x: 0, y: 0 };
    if (driving) return { x: x + (k('KeyE') - k('KeyQ')) * 1.9 * dt, y };
    return {
      x: x + (k('ArrowRight') - k('ArrowLeft') + k('KeyE') - k('KeyQ')) * 1.9 * dt,
      y: y + (k('ArrowUp') - k('ArrowDown')) * 0.9 * dt,
    };
  }

  /** A key goes down or up; false when it isn't one of the street's. */
  key(code: string, down: boolean, again = false): boolean {
    const press = PRESSES[code];
    if (!press && !HELD.has(code)) return false;
    if (down) {
      if (press && !again) this.press(press);
      this.keys.add(code);
    } else this.keys.delete(code);
    if (code === 'KeyH') this.hornHeld = down;
    return true;
  }

  /** Let go of everything (the page lost the keyboard, a card came up, they went back up). */
  release(): void {
    this.keys.clear();
    this.pressed.clear();
    this.stick.x = this.stick.y = 0;
    this.stick.held = false;
    this.pedals.go = this.pedals.brake = this.hornHeld = false;
    this.looked = { x: 0, y: 0 };
  }

  /** On the way down, or through a door: what is held stays held and counts from the first moment there; what was tapped is forgotten. */
  wait(): void {
    this.pressed.clear();
    this.looked = { x: 0, y: 0 };
  }

  private axis(plus: string[], minus: string[]): number {
    const any = (codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    return any(plus) - any(minus);
  }

  /** To the right and forward, and how fast (its length, 1 for a run). */
  private pushed(): { x: number; y: number } {
    let { x, y } = this.stick;
    let far = Math.min(1, Math.sqrt(x * x + y * y));
    if (far > 0) {
      const gentle = far <= DEAD ? 0 : Math.pow((far - DEAD) / (1 - DEAD), 1.35);
      x *= gentle / far;
      y *= gentle / far;
      far = gentle;
    }
    const kx = this.axis(['KeyD'], ['KeyA']);
    const ky = this.axis(['KeyW'], ['KeyS']);
    if (kx || ky) {
      const pace = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : JOG) / Math.hypot(kx, ky);
      [x, y] = [kx * pace, ky * pace];
    }
    return { x, y };
  }

  /** Which way they are pushed, from straight on (radians, to the right); null: not at all. */
  get lean(): number | null {
    const { x, y } = this.pushed();
    return x || y ? Math.atan2(x, y) : null;
  }

  /** On foot, looking along `yaw`: which way in the world, and how fast (its length, 1 for a run). */
  steps(yaw: number): Steps & { side: number } {
    const { x, y } = this.pushed();
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return {
      x: c * y - s * x,
      z: s * y + c * x,
      jump: this.took('jump'),
      // (Straight sideways or towards the camera, the view stays: they walk across it.)
      side: y > -0.2 ? x * Math.min(1, 0.35 + Math.max(0, y)) : 0,
    };
  }

  /** At the wheel. The thumb alone is enough: pushed up it drives, pulled straight down it brakes. */
  drive(): Pedals {
    const { x, y } = this.stick;
    const kx = this.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);
    const ky = this.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
    const push = Math.max(0, Math.min(1, (y - 0.25) / 0.45));
    const pull = Math.abs(x) < 0.55 ? Math.max(0, Math.min(1, (-y - 0.45) / 0.35)) : 0;
    const brake = ky < 0 || this.keys.has('Space') || this.pedals.brake ? 1 : this.pedals.go ? 0 : pull;
    return {
      go: brake ? 0 : ky > 0 || this.pedals.go ? 1 : push,
      brake,
      steer: kx || steerOf(x),
    };
  }

  /** What a card or a test shows of the hands: is anything held at all? */
  get busy(): boolean {
    return this.keys.size > 0 || this.stick.held;
  }
}

/**
 * A key held across a doorway goes on meaning the way they were going there, however the next view lies, until it is let
 * go of or another way is pushed.
 */
export class Carry {
  private from: number | null;

  constructor(
    private readonly hands: Controls,
    /** The way they go (a heading). */
    private readonly way: number,
  ) {
    this.from = hands.lean;
  }

  /** The yaw their steps go by, where the view's own is `yaw`. */
  yaw(yaw: number): number {
    const { lean } = this.hands;
    if (this.from === null || lean === null || Math.cos(lean - this.from) < 0.8) this.from = null;
    return this.from === null ? yaw : this.way - this.from;
  }
}

const PRESSES: Record<string, Press> = {
  Space: 'jump',
  KeyF: 'act',
  Enter: 'act',
  KeyG: 'enter',
  KeyV: 'wave',
  KeyH: 'horn',
  KeyP: 'photo',
  Escape: 'up',
};
const HELD = new Set([
  ...['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'],
  ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
]);

/** The speeds a walk and a run come to with it (m/s), for the card and the tests. */
export const PACES = { jog: WALK.run * JOG, run: WALK.run };
