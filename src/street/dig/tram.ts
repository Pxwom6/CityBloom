import { Color, Group, Mesh, MeshLambertMaterial, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { LUNCH_WORDS, PUSH_WORDS, RING_WORDS } from '../../data/digs/tram';
import { PIT_STATES } from '../../data/dig';
import { solidGeometry } from '../../render/dig/bunch';
import type { DigEffects } from '../../render/dig/show';
import { FLOORS } from '../../render/dig/pit';
import { Soup } from '../../render/dig/soup';
import { TramShow } from '../../render/dig/tram';
import { BELL_AT, CORNERS, LUNCH_AT, TRAM_HALF } from '../../render/dig/tramShape';
import { wrap } from '../body';
import type { Lens, Offer, StreetHost } from '../parts';
import { Bent, type Sight } from './bent';
import type { Down, FindDoing, FindPlay, Mate } from './find';
import { bell, creak, flap, munch, tooth } from './noises';

/**
 * The 8:14 from down there (docs/plans/the-dig.md). Its earth is pulled off with a winch: round and round with a thumb. Once it is
 * on its rails: ring for it to stop, have some of the driver's lunch, and rock it, best with somebody at the other end.
 */

/** So many times round for a piece, and by itself so fast (radians a second). */
const TURNS = 3;
const BY_ITSELF = 9;
/** Teeth on the wheel. */
const TEETH = 10;
/** The wheel in the picture: its middle, and how big it is at most (halves of the picture's height, and of its width). */
const WHEEL = { y: -0.4, high: 0.44, wide: 0.64, off: 1.2 };
/** The view stands so far from what is wound (m), and so high over the floor. */
const VIEW = { off: 4.4, far: 6, high: 1.7 };

export class Winding extends Bent {
  private readonly show: TramShow | null;
  private readonly rig = new Group();
  private readonly wheel: Mesh;
  private readonly rope: Mesh;
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  /** How far it is wound (radians), and how the wheel stands. */
  private wound = 0;
  private turned = 0;
  private last: number | null = null;
  private teeth = 0;

  constructor(street: StreetHost, effects: DigEffects, view: Lens['View']) {
    super(street, effects, view);
    this.show = effects.find instanceof TramShow ? effects.find : null;
    this.wheel = new Mesh(solidGeometry(wheelSoup()), this.material);
    this.rope = new Mesh(solidGeometry(ropeSoup()), this.material);
    this.rig.add(new Mesh(solidGeometry(frameSoup()), this.material), this.wheel);
    for (const m of [this.rig, this.rope]) {
      m.visible = false;
      m.traverse((o) => (o.frustumCulled = false));
      this.show?.group.add(m);
    }
    this.next();
  }

  protected begin(): void {
    this.wound = this.teeth = 0;
    this.last = null;
  }
  protected end(): void {
    if (this.piece >= 0) this.show?.wind(this.piece, 0);
  }

  protected sight(): Sight | null {
    const { show } = this;
    if (!show || this.over) return null;
    const hook = show.hook(this.piece);
    if (!hook) return null;
    const side = sideOf(show.state, this.piece);
    const floor = FLOORS[show.state - 1]!;
    // (The wheel takes the lower half of the picture: what it pulls at is above it. In the last state one looks at the corner
    // from outside it, so that it is seen to go up.)
    const out = show.state === PIT_STATES ? CORNERS[this.piece]![0] : 0;
    const z = Math.min(16.2, hook.z + side * (show.state > 1 ? VIEW.far : VIEW.off));
    return {
      eye: new Vector3(hook.x + out * 4.2, floor + VIEW.high, z),
      at: new Vector3(hook.x + out * 1.2, Math.min(hook.y, floor + 0.9) - 0.35, hook.z),
    };
  }

  /** Where a finger is round the wheel. */
  private round(x: number, y: number): number | null {
    const [dx, dy] = [x * this.aspect, y - WHEEL.y];
    return Math.hypot(dx, dy) < 0.05 ? null : Math.atan2(dy, dx);
  }
  press(x: number, y: number): void {
    const a = this.round(x, y);
    if (a === null) return;
    // (The handle comes to the finger: whoever only taps gets there as well.)
    this.last = a;
    this.turn(Math.min(0.7, Math.abs(wrap(a - this.turned))), a);
  }
  drag(x: number, y: number): void {
    const a = this.round(x, y);
    if (a === null) return;
    if (this.last !== null) this.turn(Math.abs(wrap(a - this.last)), a);
    this.last = a;
  }
  override lift(): void {
    this.last = null;
  }
  protected byItself(dt: number): void {
    this.turn(BY_ITSELF * dt, this.turned - BY_ITSELF * dt);
  }

  /** So much further, whichever way round. */
  private turn(by: number, to: number): void {
    this.turned = wrap(to);
    if (!this.ready || !this.show) return;
    // (A finger straight across the middle is no turn.)
    this.wound += Math.min(by, 1.2);
    const share = Math.min(1, this.wound / (TURNS * Math.PI * 2));
    const teeth = Math.floor((this.wound / (Math.PI * 2)) * TEETH);
    if (teeth > this.teeth) {
      this.teeth = teeth;
      tooth(this.street.sound(), share);
    }
    this.show.wind(this.piece, share);
    if (share >= 1) this.out();
  }

  protected override out(): void {
    if (this.said) return;
    super.out();
    if (this.show?.ready) bell(this.street.sound());
    else creak(this.street.sound());
  }

  override aim(cam: PerspectiveCamera, dt: number): void {
    super.aim(cam, dt);
    this.place(cam);
  }

  /** The winch stands before the eye, and its rope goes to what it pulls at. */
  private place(cam: PerspectiveCamera): void {
    const { show, rig, rope } = this;
    const group = show?.group;
    const on = !!group && !this.over && !this.leaving && this.lean > 0.3;
    rig.visible = rope.visible = on;
    if (!on || !show) return;
    const up = Math.tan((cam.fov * Math.PI) / 360) * WHEEL.off;
    const r = Math.min(WHEEL.high, WHEEL.wide * cam.aspect) * up;
    const from = new Vector3(0, WHEEL.y * up, -WHEEL.off).applyMatrix4(cam.matrixWorld);
    group.worldToLocal(from);
    rig.position.copy(from);
    rig.quaternion.copy(group.getWorldQuaternion(new Quaternion()).invert()).multiply(cam.quaternion);
    rig.scale.setScalar(r * Math.min(1, (this.lean - 0.3) * 2));
    this.wheel.rotation.z = this.turned;
    const hook = show.hook(this.piece);
    rope.visible = !!hook && !this.said;
    if (!hook) return;
    const d = hook.sub(from);
    rope.position.copy(from);
    rope.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
    rope.scale.set(1, d.length(), 1);
  }

  override dispose(): void {
    super.dispose();
    for (const m of [this.rig, this.rope]) {
      m.removeFromParent();
      m.traverse((o) => o instanceof Mesh && (o.geometry as { dispose(): void }).dispose());
    }
    this.material.dispose();
  }
}

/** Which side a piece is wound from: the lamps from behind, there is no room before them. */
const sideOf = (state: number, piece: number): 1 | -1 =>
  state === 1 || (state === PIT_STATES && piece > 1) ? 1 : -1;

/** The winch: a wheel one wide with a red knob on it at angle 0, facing whoever turns it, and the drum behind it. */
function wheelSoup(): Soup {
  const s = new Soup();
  const [iron, red, brass] = ['#5b646c', '#d6412f', '#e9b93f'].map((c) => new Color(c)) as [Color, Color, Color]; // prettier-ignore
  const n = 18;
  const at = (k: number, r: number): [number, number, number] => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r, 0]; // prettier-ignore
  for (let k = 0; k < n; k++) s.pipe(at(k, 0.86), at(k + 1, 0.86), 0.07, iron, 6);
  for (const k of [0, 6, 12]) s.pipe([0, 0, 0], at(k, 0.84), 0.055, iron, 5);
  s.pipe([0, 0, -0.1], [0, 0, 0.12], 0.17, brass, 10);
  s.pipe([0.86, 0, 0], [0.86, 0, 0.3], 0.05, iron, 6);
  s.egg([0.86, 0, 0.34], [0.17, 0.17, 0.2], red, 10, 7);
  return s;
}
function frameSoup(): Soup {
  const s = new Soup();
  const [wood, rope] = ['#b98a56', '#e8d3a2'].map((c) => new Color(c)) as [Color, Color];
  s.pipe([0, 0, -0.75], [0, 0, -0.15], 0.3, rope, 10);
  for (const x of [-1, 1]) s.pipe([x * 0.1, 0.05, -0.12], [x * 0.75, -2.4, -0.2], 0.08, wood, 5);
  for (const x of [-1, 1]) s.pipe([x * 0.1, 0.05, -0.8], [x * 0.75, -2.4, -0.9], 0.08, wood, 5);
  return s;
}
function ropeSoup(): Soup {
  return new Soup().pipe([0, 0, 0], [0, 1, 0], 0.022, new Color('#e8d3a2'), 5);
}

// ---------------------------------------------------------------- once there is something to do with it

/** What hands do to it, as friends are told. */
const PART = { ring: 1, driver: 2, back: 3, bite: 4 } as const;
/** Near enough to do it (m). */
const REACH = 2.1;
/** Where things are on the lot. (Its coupling is at 2, 10.5.) */
const spot = (at: readonly [number, number, number]) => ({ x: 2 + at[0], z: 10.5 + at[2] });
const BELL = spot(BELL_AT);
const LUNCH = spot(LUNCH_AT);
const ENDS = [
  { x: 2 - TRAM_HALF - 0.6, z: 10.5 },
  { x: 2 + TRAM_HALF + 0.6, z: 10.5 },
] as const;

class Aboard implements FindPlay {
  private show: TramShow | null = null;
  private me = { x: 0, y: 0, z: 0 };
  private rings = 0;
  private pushes = 0;
  private bites = 0;
  private fallen = 0;
  private told = { alone: false, two: false };

  constructor(private readonly street: StreetHost) {}

  frame(_: number, o: Down): void {
    this.show = o.show instanceof TramShow ? o.show : null;
    this.me = o.me;
    const { show } = this;
    if (!show || show.fallen === this.fallen) return;
    this.fallen = show.fallen;
    if (!show.fallen) return;
    flap(this.street.sound(), this.loud(ENDS[1]));
    if (show.fallen === 1) this.street.say(PUSH_WORDS.first);
    else if (show.fallen === 2) this.street.say(PUSH_WORDS.more);
    else if (show.fallen === 12) this.street.say(PUSH_WORDS.last);
  }

  private loud(at: { x: number; z: number }): number {
    return Math.min(1, 5 / Math.max(5, Math.hypot(at.x - this.me.x, at.z - this.me.z)));
  }

  offer(me: { x: number; z: number }): Offer | null {
    const { show } = this;
    if (!show || show.state < 3) return null;
    const list: Offer[] = [];
    const add = (at: { x: number; z: number }, label: string, note: string, go: () => void) => {
      const away = Math.hypot(at.x - me.x, at.z - me.z);
      if (away < REACH) list.push({ label, note, away, go });
    };
    // (Not before there is a bell: it hangs over the third floor.)
    add(BELL, 'Ring', '“Do not ring”', () => this.does(PART.ring));
    if (show.ready) {
      add(LUNCH, 'Bite', 'The driver’s lunch', () => this.does(PART.bite));
      add(ENDS[0], 'Push', 'It is a bit loose', () => this.does(PART.driver));
      add(ENDS[1], 'Push', 'It is a bit loose', () => this.does(PART.back));
    }
    return list.sort((a, b) => a.away - b.away)[0] ?? null;
  }

  /** The player does it: here, and on their friends' pages. */
  private does(part: number): void {
    const { street, show } = this;
    this.done(part, 1);
    street.game.mates.here?.did(part);
    if (part === PART.ring) street.say(RING_WORDS[Math.min(this.rings++, RING_WORDS.length - 1)]!);
    if (part === PART.bite) street.say(LUNCH_WORDS[this.bites++ % LUNCH_WORDS.length]!);
    if (part !== PART.driver && part !== PART.back) return;
    this.pushes++;
    if (show?.together && !this.told.two) {
      this.told.two = true;
      street.say(PUSH_WORDS.two);
    } else if (!show?.together && !this.told.alone && this.pushes >= 3) {
      this.told.alone = true;
      street.say(PUSH_WORDS.alone);
    }
  }

  private done(part: number, gain: number): void {
    const { show } = this;
    const bus = this.street.sound();
    if (part === PART.ring) bell(bus, gain);
    if (part === PART.bite) {
      munch(bus, gain);
      show?.bite();
    }
    if (part === PART.driver || part === PART.back) {
      creak(bus, gain);
      show?.push(part === PART.driver ? -1 : 1);
    }
  }

  heard(who: Mate, part: number): void {
    this.done(part, this.loud(who) * 0.8);
  }
}

export const tram: FindDoing = {
  free: (street, effects, view) => new Winding(street, effects, view),
  play: (street) => new Aboard(street),
};
