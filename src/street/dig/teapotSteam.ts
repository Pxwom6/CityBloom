import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, MeshLambertMaterial, Vector3, type PerspectiveCamera } from 'three'; // prettier-ignore
import { PIT_STATES } from '../../data/dig';
import type { DigEffects } from '../../render/dig/show';
import { Soup } from '../../render/dig/soup';
import { TeapotShow } from '../../render/dig/teapotShow';
import type { Lens, StreetHost } from '../parts';
import { Bent, type Sight } from './bent';
import { company } from './company';
import { potSound } from './teapotSounds';

/**
 * A heap with steam coming out of it (docs/plans/the-dig.md): a thumb on a hole holds it in, the lump swells and begins to
 * whistle, and as one lets go it flies. Too soon and it only says pff; at the very last moment two go at once; and whoever
 * can't let go at all has it go off under the thumb.
 */
export const STEAM = {
  /** So long from nothing to a whistle one can hear in the next street (s), and by so much sooner with a friend there. */
  fills: 1.15,
  friend: 1.8,
  /** Let go under the first and it was too soon; from the second on, two go. */
  goes: 0.35,
  two: 0.8,
  /** Full, it waits for so long (s), and goes by itself. */
  waits: 0.75,
  /** What is left of a try that was too short is gone in about so long (s); a tap is worth so much. */
  cools: 2.5,
  tap: 0.12,
} as const;
/** A friend this near a heap holds another hole shut (m). */
const HANDS = 4.5;
/** The view: so far off (m), and so high over the floor. */
const VIEW = { off: 3.1, high: 2.05 };
/**
 * And once all of a hole is out (its things go to their places, and one would look at an empty floor): the lot of them, from
 * over the edge. By the state, sideways and upright: the eye, and what it looks at.
 */
const ALL_OUT = [
  { wide: [-3.6, 2.5, 3.2, 0.2, -0.6, 13], tall: [-3.6, 5, -1.5, 0.4, -0.4, 13] },
  { wide: [3, 9, -4.5, 3, -2.2, 6.8], tall: [-8, 5, -2, 5.4, -2.6, 9.4] },
  { wide: [-6, 1.4, -10, 1.6, -2.8, 9], tall: [-5, 7, -14.5, 1.4, -2.6, 8.5] },
] as const;
/** After one is off, so long until the space bar takes the next (s). */
const AGAIN = 0.22;

export class Steaming extends Bent {
  protected override readonly together = true;
  private readonly pot: TeapotShow | null;
  private readonly glove = new Glove();
  /** The hole there is a thumb on; how much is behind it (0 to 1), and how long it has been full (s). */
  private on: number | null = null;
  private steam = 0;
  private full = 0;
  private rest = 0;
  private hissed = 0;
  private clock = 0;

  constructor(street: StreetHost, effects: DigEffects, view: Lens['View']) {
    super(street, effects, view);
    this.pot = effects.find instanceof TeapotShow ? effects.find : null;
    this.pot?.group.add(this.glove.mesh);
    this.next();
  }

  protected begin(): void {
    this.drop();
  }
  protected end(): void {
    this.drop();
    this.glove.mesh.visible = false;
  }
  private drop(): void {
    this.on = null;
    this.steam = this.full = 0;
    this.pot?.swell(null);
  }

  /** All of it is out, and there is no holding it: the view stands back. */
  private get rises(): boolean {
    const { out, all } = this.count;
    return this.pot?.state === PIT_STATES && out >= all;
  }

  protected sight(cam: PerspectiveCamera): Sight | null {
    const { pot } = this;
    if (!pot) return null;
    const tall = cam.aspect < 1;
    if (this.rises && (this.over || this.outFor > 0.8))
      return {
        // (Upright it wants all the room there is: from over the lawn, past the diggers’ tent.)
        eye: tall ? new Vector3(-5.5, 6.4, -21) : new Vector3(6.5, -0.7, -10.2),
        at: tall ? new Vector3(0.4, 0.4, 9) : new Vector3(-0.2, 0.5, 9),
      };
    if (this.over && this.said && pot.state < PIT_STATES) {
      const [a, b, c, u, v, w] = ALL_OUT[pot.state - 1]![tall ? 'tall' : 'wide'];
      return { eye: new Vector3(a, b, c), at: new Vector3(u, v, w) };
    }
    if (this.piece < 0 || (this.over && !this.said)) return null;
    const { x, y, z, wide, high, from } = pot.heap(this.piece);
    // (Sideways the picture is low, upright it is narrow: the heap has to fit either way.)
    const off = VIEW.off + wide * 0.75 + (tall ? 1.1 : 0);
    return {
      eye: new Vector3(x + Math.cos(from) * off, y + VIEW.high, z + Math.sin(from) * off),
      at: new Vector3(x, y + high * 0.55, z),
    };
  }

  // ---------------------------------------------------------------- the thumb

  press(x: number, y: number): void {
    const { pot } = this;
    if (!this.ready || !pot || this.on !== null) return;
    // On whichever hole is nearest to it: one never misses.
    let best = Infinity;
    let on: number | null = null;
    for (const i of pot.left(this.piece)) {
      const p = this.seen(i);
      const off = Math.hypot((p.x - x) * this.aspect, p.y - y);
      if (off < best) [best, on] = [off, i];
    }
    this.put(on);
  }
  drag(): void {}
  override lift(): void {
    if (!this.held) this.release();
  }
  protected byItself(dt: number): void {
    if (this.on === null) {
      this.hissed -= dt;
      if (this.hissed < -AGAIN) this.put(this.pot?.left(this.piece)[0] ?? null);
    } else if (this.steam > 0.92) this.release();
  }

  /** Where a hole is in the picture, x and y from −1 to 1. */
  private seen(i: number): Vector3 {
    const { at } = this.pot!.ventAt(this.piece, i);
    return this.pot!.group.localToWorld(at).project(this.camera);
  }

  private put(i: number | null): void {
    if (i === null) return;
    this.on = i;
    this.full = 0;
    this.hissed = 0;
    // (Whoever only taps gets there as well.)
    this.steam = Math.min(0.9, this.rest + STEAM.tap);
    this.rest = 0;
  }

  private release(): void {
    const { pot, on, steam } = this;
    if (on === null || !pot) return;
    this.drop();
    this.hissed = 0;
    if (this.said || this.over) return;
    if (steam < STEAM.goes) {
      this.rest = steam;
      pot.hiss(this.piece, -1, 0.3);
      potSound(this.street.sound(), 'pff');
      return;
    }
    this.blow(on, steam >= STEAM.two ? 2 : 1, steam);
  }

  /** Off it comes, and another with it if there was enough behind it. */
  private blow(on: number, many: number, how: number): void {
    const { pot } = this;
    if (!pot) return;
    const others = pot.left(this.piece).filter((i) => i !== on);
    for (const i of [on, ...others].slice(0, many)) pot.pop(this.piece, i);
    potSound(this.street.sound(), 'pop', { how });
    if (many > 1) potSound(this.street.sound(), 'pop', { how: 1, after: 0.09 });
    if (!pot.left(this.piece).length) this.out();
  }

  protected override out(): void {
    if (this.said) return;
    this.drop();
    super.out();
    if (this.pot?.state === 1 && this.piece === 0) potSound(this.street.sound(), 'toot', { after: 0.25 });
  }

  override frame(dt: number): void {
    super.frame(dt);
    this.clock += dt;
    this.rest = Math.max(0, this.rest - dt / STEAM.cools);
    const { pot, on } = this;
    if (on === null || !pot || this.said || this.over || this.leaving) return;
    // (The diggers, or a friend, have had this one off.)
    if (!pot.left(this.piece).includes(on)) return this.drop();
    const more = company(this.street, this.effects, pot.heap(this.piece), HANDS) ? STEAM.friend : 1;
    this.steam = Math.min(1, this.steam + (dt / STEAM.fills) * more);
    pot.swell({ k: this.piece, i: on, p: this.steam });
    if ((this.hissed -= dt) <= 0) {
      this.hissed = 0.13;
      pot.hiss(this.piece, on, this.steam);
      potSound(this.street.sound(), this.steam < STEAM.two ? 'hiss' : 'whistle', { how: this.steam });
    }
    if (this.steam < 1 || (this.full += dt) < STEAM.waits) return;
    // Nobody let go: it does.
    potSound(this.street.sound(), 'rude');
    pot.hiss(this.piece, -1, 1);
    this.drop();
    this.blow(on, 1, 0.2);
  }

  override aim(cam: PerspectiveCamera, dt: number): void {
    super.aim(cam, dt);
    const { pot, glove } = this;
    const list = pot && this.piece >= 0 && !this.said && !this.over ? pot.left(this.piece) : [];
    const i = this.on ?? list[0];
    glove.mesh.visible = i !== undefined && !this.leaving && this.lean > 0.4;
    if (!glove.mesh.visible) return;
    const { at, out } = pot!.ventAt(this.piece, i!);
    pot!.group.updateWorldMatrix(true, false);
    const eye = pot!.group.worldToLocal(cam.position.clone());
    // (Over the hole it nods until somebody does it: that is what it would like.)
    const off = this.on === null ? 0.2 + 0.09 * Math.sin(this.clock * 5) : 0.02 + 0.1 * this.steam * Math.abs(Math.sin(this.clock * 61)) * 0.3; // prettier-ignore
    glove.point(at.addScaledVector(out, off), out, eye);
  }

  override dispose(): void {
    super.dispose();
    this.glove.dispose();
  }
}

/** A digger's glove with its thumb down: the end of the thumb is its zero. */
class Glove {
  readonly mesh: Mesh;

  constructor() {
    const s = new Soup();
    const [yellow, dark, cuff] = [new Color('#f3a12c'), new Color('#d9861c'), new Color('#4aa3df')];
    s.pipe([0, 0.05, 0], [0.06, 0.34, 0], 0.085, yellow, 8, 0.1);
    s.egg([0, 0.07, 0], [0.095, 0.08, 0.095], yellow, 8, 5);
    s.egg([0.2, 0.42, 0], [0.22, 0.15, 0.19], yellow, 9, 6);
    // Its fingers, rolled up.
    for (let k = 0; k < 4; k++) s.egg([0.08 + k * 0.015, 0.47 - k * 0.025, -0.14 + k * 0.092], [0.13, 0.09, 0.052], k % 2 ? dark : yellow, 7, 4); // prettier-ignore
    s.pipe([0.33, 0.44, 0], [0.72, 0.58, 0], 0.13, cuff, 9, 0.17);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from(s.pos), 3));
    g.setAttribute('normal', new BufferAttribute(Float32Array.from(s.nrm), 3));
    g.setAttribute('color', new BufferAttribute(Float32Array.from(s.col), 3));
    // (It glows a little: at night the lamps are on the heap, and the glove is as near as one's nose.)
    this.mesh = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, emissive: '#0d0d0d' }));
    this.mesh.name = 'dig-thumb';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false;
  }

  /** The end of its thumb there, and the rest of it out that way, its cuff toward whoever it belongs to. */
  point(at: Vector3, out: Vector3, eye: Vector3): void {
    const up = out
      .clone()
      .lerp(new Vector3(0, 1, 0), 0.35)
      .normalize();
    const x = eye.clone().sub(at);
    x.addScaledVector(up, -x.dot(up)).normalize();
    this.mesh.matrix.copy(new Matrix4().makeBasis(x, up, new Vector3().crossVectors(x, up)).setPosition(at));
    this.mesh.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
  }
}
