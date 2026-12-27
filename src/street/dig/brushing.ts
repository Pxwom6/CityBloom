import { Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3, type PerspectiveCamera } from 'three'; // prettier-ignore
import { GNOME_WORDS } from '../../data/digs/gnomes';
import { PIT_STATES } from '../../data/dig';
import { Army } from '../../render/dig/army';
import { sideOf } from '../../render/dig/gnomeFind';
import { brushed, crust, GNOMES, lean, tall, type Earth } from '../../render/dig/gnomes';
import type { DigEffects } from '../../render/dig/show';
import { DEEPEST } from '../../render/dig/pit';
import type { Lens, StreetHost } from '../parts';
import { Bent, type Sight } from './bent';

/**
 * Down in the pit with a brush (docs/plans/the-dig.md): the view leans in over a piece, and the earth on it falls off
 * where a finger rubs, as a scratch card does. Four parts in five, and the rest drops by itself.
 */

/** How far apart the crumbs of a crust lie (m), and how big one is. */
const CRUMB = { apart: 0.125, size: 0.105 };
/** How far round a finger they come off (m), and how much of it is enough. */
const RUB = { reach: 0.17, deep: 0.5, enough: 0.8 };
/** Between two scrapes of the brush (s). */
const SCRAPE = 0.085;

const EARTHS = ['#7d5336', '#8d6040', '#9c6d49', '#a9764c'].map((c) => new Color(c));

interface Crumb {
  x: number;
  y: number;
  z: number;
  /** The way out from him. */
  a: number;
  size: number;
  on: boolean;
}

/** The crumbs of the side of a crust one sees: in the lot's own metres. */
export function crumbsOf(e: Earth): Crumb[] {
  const g = GNOMES[e.gnome]!;
  const side = sideOf(e);
  const half = e.a1 - e.a0 > 6 ? 1.9 : (e.a1 - e.a0) / 2;
  const mid = e.a1 - e.a0 > 6 ? side : (e.a0 + e.a1) / 2;
  const out: Crumb[] = [];
  const top = Math.min(e.y1, tall(g) + 0.06);
  const rows = Math.max(2, Math.round((top - e.y0) / CRUMB.apart));
  for (let j = 0; j <= rows; j++) {
    const y = e.y0 + 0.04 + ((top - e.y0 - 0.04) * j) / rows;
    const wide = Math.max(0.05, crust(g, e, y, side) - 0.05);
    const n = Math.max(1, Math.round((half * 2 * wide) / CRUMB.apart));
    for (let i = 0; i < n; i++) {
      const r = noise(j * 31 + i * 7 + e.gnome);
      const a = mid - half + ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / n) * half * 2;
      const at = Math.max(0.04, crust(g, e, y, a) - 0.05);
      out.push({
        x: g.x + Math.cos(a) * at + lean(g, y),
        y: DEEPEST + y,
        z: g.z + Math.sin(a) * at,
        a,
        size: CRUMB.size * (0.85 + r * 0.45),
        on: true,
      });
    }
  }
  return out;
}
const noise = (n: number): number => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Which crumbs a finger takes: those near the line it points along, on the side it sees. In the lot's own metres. */
export function under(crumbs: readonly Crumb[], from: Vector3, way: Vector3, reach = RUB.reach): number[] {
  let least = Infinity;
  const near: { k: number; along: number }[] = [];
  crumbs.forEach((c, k) => {
    if (!c.on) return;
    const [x, y, z] = [c.x - from.x, c.y - from.y, c.z - from.z];
    const along = x * way.x + y * way.y + z * way.z;
    if (along <= 0 || x * x + y * y + z * z - along * along > reach * reach) return;
    near.push({ k, along });
    if (along < least) least = along;
  });
  return near.filter((o) => o.along < least + RUB.deep).map((o) => o.k);
}

export class Brushing extends Bent {
  earth: Earth | null = null;
  private crumbs: Crumb[] = [];
  private mesh: InstancedMesh | null = null;
  private readonly army: Army | null;
  private scraped = 0;
  private hand = { x: 0, y: 0, z: 0 };
  private readonly material = new MeshLambertMaterial({ flatShading: true });
  private readonly ball = new IcosahedronGeometry(1, 0);

  constructor(street: StreetHost, effects: DigEffects, view: Lens['View']) {
    super(street, effects, view);
    this.army = effects.find instanceof Army ? effects.find : null;
    this.next();
  }

  protected begin(piece: number): void {
    const { army } = this;
    if (!army) return;
    const to = brushed(army.state, piece)!;
    // (The very lump the army has, so that it leaves it to us.)
    this.earth = army.earth.find((e) => e.piece === piece && e.gnome === to.gnome && e.a0 === to.a0)!;
    army.hold(this.earth);
    this.crumbs = crumbsOf(this.earth);
    const mesh = new InstancedMesh(this.ball, this.material, this.crumbs.length);
    this.crumbs.forEach((_, k) => mesh.setColorAt(k, EARTHS[Math.floor(noise(k + 5) * EARTHS.length)]!));
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mesh = mesh;
    this.write();
    army.group.add(mesh);
  }

  private write(): void {
    const { mesh } = this;
    if (!mesh) return;
    const m = new Matrix4();
    const q = new Quaternion();
    this.crumbs.forEach((c, k) => {
      const s = c.on ? c.size : 0;
      q.setFromAxisAngle(new Vector3(noise(k) - 0.5, 1, noise(k + 9) - 0.5).normalize(), k * 2.4);
      mesh.setMatrixAt(k, m.compose(new Vector3(c.x, c.y, c.z), q, new Vector3(s, s * 0.9, s)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  protected end(): void {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    this.mesh = null;
    this.army?.hold(null);
    this.earth = null;
  }

  press(x: number, y: number): void {
    this.rub(x, y);
  }
  drag(x: number, y: number): void {
    this.rub(x, y);
  }

  /** A finger at (x, y) of the picture, each from -1 to 1. */
  rub(x: number, y: number): void {
    if (!this.earth || !this.ready) return;
    const ray = this.ray(x, y);
    if (ray) this.take(under(this.crumbs, ray.from, ray.way));
  }

  /** The brush goes by itself: to the nearest crumb there is, and what is about it. */
  protected byItself(dt: number): void {
    for (let n = Math.ceil(dt * 45); n > 0; n--) {
      const { hand, crumbs } = this;
      let best = -1;
      let least = Infinity;
      crumbs.forEach((c, k) => {
        const d = (c.x - hand.x) ** 2 + (c.y - hand.y) ** 2 + (c.z - hand.z) ** 2;
        if (c.on && d < least) [best, least] = [k, d];
      });
      if (best < 0) return;
      const c = crumbs[best]!;
      this.hand = { x: c.x, y: c.y, z: c.z };
      this.take([best]);
    }
  }

  private take(list: readonly number[]): void {
    if (!list.length || !this.army || this.said) return;
    for (const k of list) {
      const c = this.crumbs[k]!;
      c.on = false;
      this.hand = { x: c.x, y: c.y, z: c.z };
      const [r, s] = [Math.random(), Math.random()];
      this.army.clods.drop(c.x, c.y, c.z, Math.cos(c.a) * (0.3 + r) + (s - 0.5) * 0.6, 0.3 + r * 0.9, Math.sin(c.a) * (0.3 + r), c.size * 0.8); // prettier-ignore
    }
    this.write();
    if (this.scraped <= 0) {
      this.scraped = SCRAPE;
      this.street.sounds.play('stepSand', { how: 0.7, gain: 0.55, pitch: 1.1 + Math.random() * 0.5 });
    }
    const left = this.crumbs.filter((c) => c.on).length;
    if (left <= this.crumbs.length * (1 - RUB.enough)) this.out();
  }

  /** What is left of it drops, and the rest of its row shakes itself clean. */
  protected override out(): void {
    if (this.said) return;
    for (const c of this.crumbs)
      if (c.on) {
        c.on = false;
        this.army?.clods.drop(c.x, c.y, c.z, Math.cos(c.a) * 0.4, 0.2, Math.sin(c.a) * 0.4, c.size);
      }
    this.write();
    super.out();
  }

  /** In the last state it goes by what he holds. */
  protected override words(): string | undefined {
    const g = this.earth && GNOMES[this.earth.gnome]!;
    return g && this.army!.state >= PIT_STATES ? GNOME_WORDS[g.hobby] : super.words();
  }

  override frame(dt: number): void {
    this.scraped -= dt;
    super.frame(dt);
  }

  /** Before the lump, so near that it fills the picture. */
  protected sight(cam: PerspectiveCamera): Sight | null {
    const e = this.earth;
    if (!e) return null;
    const g = GNOMES[e.gnome]!;
    const side = sideOf(e);
    const [high, wide] = [e.y1 - e.y0 + 0.35, 1.25 * g.size];
    const up = Math.tan((cam.fov * Math.PI) / 360);
    const off = Math.min(2.7, Math.max(1.25, high / (2 * up), wide / (2 * up * cam.aspect))) + 0.35;
    const mid = DEEPEST + (e.y0 + e.y1) / 2;
    const r = 0.4 * g.size;
    return {
      at: new Vector3(g.x + Math.cos(side) * r * 0.5, mid, g.z + Math.sin(side) * r * 0.5),
      eye: new Vector3(g.x + Math.cos(side) * (off + r), mid + 0.42, g.z + Math.sin(side) * (off + r)),
    };
  }

  override dispose(): void {
    super.dispose();
    this.ball.dispose();
    this.material.dispose();
  }
}
