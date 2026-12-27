import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, MeshLambertMaterial, Vector3, type PerspectiveCamera } from 'three'; // prettier-ignore
import { PIT_STATES } from '../../data/dig';
import { toLot } from '../../render/dig/hole';
import type { DigEffects } from '../../render/dig/show';
import { ROPE, ShipShow } from '../../render/dig/shipShow';
import { Soup, type P } from '../../render/dig/soup';
import type { Lens, StreetHost } from '../parts';
import { Bent, type Sight } from './bent';
import { shipSound } from './shipSounds';

/**
 * A rope with something of the ship at its other end (docs/plans/the-dig.md): down goes the hand, up it goes for another
 * go, and down. It comes a bit at a time, gives a bit of it back if nobody holds on, and then it lets go.
 */

/** So much of a piece comes with a pull down all of the picture; by the space bar, so much a second. */
const PULL = { finger: 0.47, tap: 0.05, bar: 0.5, friend: 1.8 };
/** It slips back so fast (a second) when nobody holds it, but never past where a lump has come off. */
const SLIPS = 0.09;
const NOTCHES = [0, 0.34, 0.67] as const;
/** A friend this near a heap has a hand on the rope as well (m). */
const HANDS = 4.5;
/** The view: so far off (m), and so high over the floor. */
const VIEW = { off: 3.5, high: 1.75 };
/** The rope: how thick, a stripe's length (m), and of how many lengths it is drawn. */
const LINE = { r: 0.055, stripe: 0.3, parts: 20, sides: 5 };

export class Hauling extends Bent {
  private readonly her: ShipShow | null;
  private readonly rope: Rope;
  /** How far it has come (0 to 1), and where the finger is. */
  private come = 0;
  private y: number | null = null;
  /** The rope has gone so far through the hands (m), and how tight it is (0 to 1). */
  private gone = 0;
  private tight = 0;
  private creaked = 0;

  constructor(street: StreetHost, effects: DigEffects, view: Lens['View']) {
    super(street, effects, view);
    this.her = effects.find instanceof ShipShow ? effects.find : null;
    this.rope = new Rope();
    this.her?.group.add(this.rope.group);
    this.next();
  }

  protected begin(piece: number): void {
    this.come = 0;
    this.y = null;
    this.her?.hold(piece, true);
  }
  protected end(): void {
    if (this.piece >= 0) this.her?.hold(this.piece, false);
    this.rope.group.visible = false;
  }

  /** Nothing is left that holds her: the view stands back, as she needs the room. */
  private get rises(): boolean {
    const { her: show } = this;
    const { out, all } = this.count;
    return show?.state === PIT_STATES && out >= all;
  }

  protected sight(cam: PerspectiveCamera): Sight | null {
    const { her: show } = this;
    if (!show) return null;
    if (this.rises && (this.over || this.outFor > 0.8)) {
      const tall = cam.aspect < 1;
      return {
        // (Upright she wants all the room there is: from over the lawn.)
        eye: tall ? new Vector3(-13.5, 4.6, -20) : new Vector3(-10.5, -1.6, -9.5),
        at: tall ? new Vector3(0.6, 0.6, 9) : new Vector3(1.5, 0.9, 9),
      };
    }
    if (this.piece < 0 || (this.over && !this.said)) return null;
    if (show.sprang > -0.5 && show.state === 1) {
      // Up it goes: one looks up after it, from over the lawn.
      const { heap } = show.tied(0);
      const off = cam.aspect < 1 ? 1.35 : 1;
      return {
        eye: new Vector3(heap.x + 3 * off, 1.9, heap.z - 8 * off),
        at: new Vector3(heap.x, 1.1, heap.z),
      };
    }
    const { at, heap, from, high } = show.tied(this.piece);
    // (Sideways the picture is low: the heap fills it. Upright it is narrow, and one stands back a little.)
    const off = VIEW.off + (cam.aspect < 1 ? 0.7 : 0) + high * 0.35;
    return {
      eye: new Vector3(heap.x + Math.cos(from) * off, heap.y + VIEW.high, heap.z + Math.sin(from) * off),
      at: new Vector3((heap.x + at.x) / 2, heap.y + high * 0.45, (heap.z + at.z) / 2),
    };
  }

  /** Friends with a hand on it. */
  private get friends(): number {
    const { her: show, effects } = this;
    if (!show || !effects.at || this.piece < 0) return 0;
    const { heap } = show.tied(this.piece);
    let n = 0;
    // (Asked for with care: whoever tries this out by himself has no room to have friends in.)
    for (const f of (
      this.street.game.mates as typeof this.street.game.mates | undefined
    )?.here?.friends.values() ?? []) {
      if (!f.at) continue;
      const p = toLot(effects.at, f.at.x, f.at.z);
      if (Math.hypot(p.x - heap.x, p.z - heap.z) < HANDS) n++;
    }
    return n;
  }

  press(_x: number, y: number): void {
    this.y = y;
    // (Whoever only taps gets there as well.)
    this.haul(PULL.tap, 0.12);
  }
  drag(_x: number, y: number): void {
    if (this.y !== null && y < this.y) this.haul((this.y - y) * 0.5 * PULL.finger, (this.y - y) * 0.9);
    this.y = y;
  }
  override lift(): void {
    this.y = null;
  }
  protected byItself(dt: number): void {
    this.haul(PULL.bar * dt, dt * 0.9);
  }

  /** So much more of it, and so much rope through the hands. */
  private haul(by: number, rope: number): void {
    if (!this.ready || !this.her) return;
    this.gone += rope;
    this.tight = Math.min(1, this.tight + by * 9);
    this.come = Math.min(1, this.come + by * (this.friends ? PULL.friend : 1));
    if (this.creaked <= 0) {
      this.creaked = 0.26;
      shipSound(this.street.sound(), 'haul', { how: this.come });
    }
    this.her.pull(this.piece, this.come);
    if (this.come >= 1) this.out();
  }

  protected override out(): void {
    if (this.said) return;
    super.out();
    shipSound(this.street.sound(), 'plop');
    this.rope.group.visible = false;
  }

  override frame(dt: number): void {
    super.frame(dt);
    this.creaked -= dt;
    this.tight = Math.max(0, this.tight - dt * (this.y === null && !this.held ? 2.6 : 0.8));
    if (!this.her || this.said || this.over || this.y !== null || this.held) return;
    const notch = NOTCHES.filter((n) => n <= this.come).pop() ?? 0;
    if (this.come <= notch) return;
    this.come = Math.max(notch, this.come - SLIPS * dt);
    this.gone -= SLIPS * dt;
    this.her.pull(this.piece, this.come);
  }

  override aim(cam: PerspectiveCamera, dt: number): void {
    super.aim(cam, dt);
    const { her: show, rope } = this;
    const on = !!show && !this.said && !this.over && !this.leaving && this.lean > 0.4 && this.piece >= 0;
    rope.group.visible = on;
    if (!on) return;
    // Its near end is in one's hands: low in the picture, and lower as one pulls.
    const up = Math.tan((cam.fov * Math.PI) / 360);
    const hand = this.y === null ? -0.62 : Math.max(-0.85, Math.min(-0.2, -0.5 + this.y * 0.35));
    const near = 1.35;
    const at = new Vector3(0.06 * up * near, hand * up * near, -near).applyMatrix4(cam.matrixWorld);
    show.group.updateWorldMatrix(true, false);
    show.group.worldToLocal(at);
    rope.draw(show.tied(this.piece).at, at, this.gone, this.tight);
  }

  override dispose(): void {
    super.dispose();
    this.rope.dispose();
  }
}

/** The rope from what is stuck to the player's gloves: its stripes go through the hands with it. */
class Rope {
  readonly group = new Group();
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly pos: BufferAttribute;
  private readonly nrm: BufferAttribute;
  private readonly col: BufferAttribute;
  private readonly line: Mesh;
  private readonly hands: readonly Mesh[];

  constructor() {
    const n = LINE.parts * LINE.sides * 6;
    const geo = new BufferGeometry();
    const list = () => new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    [this.pos, this.nrm, this.col] = [list(), list(), list()];
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', this.nrm);
    geo.setAttribute('color', this.col);
    this.line = new Mesh(geo, this.material);
    // (They glow a little: at night the lamps are on what comes out, and the rope is as near as one's nose.)
    this.material.emissive.setRGB(0.05, 0.05, 0.05);
    this.hands = [0, 1].map(() => new Mesh(glove(), this.material));
    this.group.add(this.line, ...this.hands);
    for (const m of [this.line, ...this.hands]) m.frustumCulled = false;
    this.group.visible = false;
  }

  /** From `far` to `near` (the lot's metres), so much of it gone through the hands, and so tight. */
  draw(far: Vector3, near: Vector3, gone: number, tight: number): void {
    const long = far.distanceTo(near);
    const sag = 0.42 * (1 - tight) * Math.min(1, long / 2);
    const at = (t: number): Vector3 => {
      const p = far.clone().lerp(near, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      p.x += Math.sin(t * 9 + gone * 20) * 0.012 * tight;
      return p;
    };
    const way = near.clone().sub(far).normalize();
    const u = new Vector3(0, 1, 0).cross(way).normalize();
    const v = new Vector3().crossVectors(way, u);
    // Its lengths are its stripes: the first and the last are as long as there is room for.
    const step = LINE.stripe;
    const first = (((gone % (step * 2)) + step * 2) % (step * 2)) - step * 2;
    let n = 0;
    const put = (p: Vector3, a: number, c: Color) => {
      const [x, y] = [Math.cos(a), Math.sin(a)];
      const nx = u.x * x + v.x * y;
      const ny = u.y * x + v.y * y;
      const nz = u.z * x + v.z * y;
      this.pos.setXYZ(n, p.x + nx * LINE.r, p.y + ny * LINE.r, p.z + nz * LINE.r);
      this.nrm.setXYZ(n, nx, ny, nz);
      this.col.setXYZ(n++, c.r, c.g, c.b);
    };
    for (let k = 0; k < LINE.parts; k++) {
      // (It ends in the nearer glove.)
      const [s0, s1] = [Math.max(0, first + k * step), Math.min(long - 0.1, first + (k + 1) * step)];
      if (s1 <= s0) continue;
      const [p, q] = [at(s0 / long), at(s1 / long)];
      const c = ROPE[k % 2]!;
      for (let i = 0; i < LINE.sides; i++) {
        const [a, b] = [(i / LINE.sides) * Math.PI * 2, ((i + 1) / LINE.sides) * Math.PI * 2];
        for (const [w, e] of [[p, a], [p, b], [q, b], [p, a], [q, b], [q, a]] as const) put(w, e, c); // prettier-ignore
      }
    }
    this.line.geometry.setDrawRange(0, n);
    for (const a of [this.pos, this.nrm, this.col]) a.needsUpdate = true;
    // Two gloves, one before the other.
    this.hands.forEach((h, k) => {
      const t = 1 - (0.1 + k * 0.42) / long;
      h.position.copy(at(t));
      h.lookAt(this.group.localToWorld(at(Math.max(0, t - 0.1))));
    });
  }

  dispose(): void {
    this.line.geometry.dispose();
    for (const h of this.hands) h.geometry.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }
}

/** A digger's glove, shut round a rope that runs along z. */
function glove(): BufferGeometry {
  const s = new Soup();
  const [yellow, cuff] = [new Color('#f3a12c'), new Color('#4aa3df')];
  s.egg([0, 0.01, 0], [0.13, 0.125, 0.115], yellow, 8, 6);
  for (let k = 0; k < 3; k++) s.egg([0.02, 0.085 - k * 0.01, -0.066 + k * 0.062], [0.085, 0.045, 0.034], yellow, 6, 4); // prettier-ignore
  s.egg([-0.09, 0.04, 0.05], [0.04, 0.08, 0.04], yellow, 6, 4);
  const [a, b]: [P, P] = [[0.02, -0.06, 0.05], [0.06, -0.24, 0.2]]; // prettier-ignore
  s.pipe(a, b, 0.09, cuff, 8, 0.12);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(s.pos), 3));
  g.setAttribute('normal', new BufferAttribute(Float32Array.from(s.nrm), 3));
  g.setAttribute('color', new BufferAttribute(Float32Array.from(s.col), 3));
  return g;
}
