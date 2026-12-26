import { Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, PerspectiveCamera, Quaternion, Vector3 } from 'three'; // prettier-ignore
import { GNOME_WORDS, PIECE_WORDS, pitWords } from '../../data/digWords';
import { PIT_STATES } from '../../data/dig';
import type { Army } from '../../render/dig/army';
import { crust, GNOMES, lean, tall, type Earth } from '../../render/dig/gnomes';
import type { DigEffects } from '../../render/dig/show';
import { DEEPEST } from '../../render/dig/pit';
import { nextPiece, sideOf } from '../../render/dig/where';
import type { Lens, StreetHost } from '../parts';

/**
 * Down in the pit with a brush (docs/plans/the-dig.md): the view leans in over a piece, and the earth on it falls off
 * where a finger rubs, as a scratch card does. Four parts in five, and the rest drops by itself.
 */

/** How far apart the crumbs of a crust lie (m), and how big one is. */
const CRUMB = { apart: 0.125, size: 0.105 };
/** How far round a finger they come off (m), and how much of it is enough. */
const RUB = { reach: 0.17, deep: 0.5, enough: 0.8 };
/** The view leans in for so long (s); and what it says when a piece is out stands for so long before the next. */
const LEAN = { in: 0.4, out: 0.3, rest: 1.7 };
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

export class Brushing implements Lens {
  /** What the part draws over it (`part.tsx`). */
  readonly View: Lens['View'];
  piece = -1;
  earth: Earth | null = null;
  /** The piece is out, and what is said of it. */
  said: string | null = null;
  /** Nothing is left to brush in this state. */
  over = false;
  /** Space, or a button of the mouse, is held: the brush goes by itself, for whoever has no finger on the picture. */
  held = false;
  private crumbs: Crumb[] = [];
  private mesh: InstancedMesh | null = null;
  private army: Army | null = null;
  private freed = 0;
  private outFor = 0;
  private lean = 0;
  private leaving = false;
  private scraped = 0;
  private hand = { x: 0, y: 0, z: 0 };
  private readonly eye = new Vector3();
  private readonly look = new Quaternion();
  private set = false;
  private readonly camera = new PerspectiveCamera();
  private readonly material = new MeshLambertMaterial({ flatShading: true });
  private readonly ball = new IcosahedronGeometry(1, 0);

  constructor(
    private readonly street: StreetHost,
    private readonly effects: DigEffects,
    view: Lens['View'],
  ) {
    this.View = view;
    this.next();
  }

  /** Pieces out in this state, and all there are of them. */
  get count(): { out: number; all: number } {
    const d = this.effects.pit?.dig;
    const free = (d?.free ?? 0) | this.freed;
    const all = d ? Math.max(...(this.army?.earth ?? []).map((e) => e.piece + 1), 0) : 0;
    let out = 0;
    for (let k = 0; k < all; k++) if (free & (1 << k)) out++;
    return { out, all };
  }

  /** The next piece with earth on it; false: there is none. */
  next(): boolean {
    this.drop();
    const { pit, army } = this.effects;
    const d = pit?.dig;
    this.army = army;
    const to = d && army ? nextPiece({ ...d, free: d.free | this.freed }) : null;
    this.said = null;
    this.outFor = 0;
    if (!to || !army) {
      this.over = true;
      this.said = d ? pitWords(d.find, d.state).done : null;
      return false;
    }
    this.piece = to.piece;
    // (The very lump the army has, so that it leaves it to us.)
    this.earth = army.earth.find(
      (e) => e.piece === to.piece && e.gnome === to.earth.gnome && e.a0 === to.earth.a0,
    )!;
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
    return true;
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

  private drop(): void {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    this.mesh = null;
    this.army?.hold(null);
    this.earth = null;
  }

  /** A finger at (x, y) of the picture, each from -1 to 1. */
  rub(x: number, y: number): void {
    if (!this.army || !this.earth || this.said || this.lean < 0.6) return;
    const ray = new Vector3(x, y, 0.5).unproject(this.camera);
    const from = this.camera.position.clone();
    const { group } = this.army;
    group.updateWorldMatrix(true, false);
    const into = group.matrixWorld.clone().invert();
    ray.applyMatrix4(into);
    from.applyMatrix4(into);
    this.take(under(this.crumbs, from, ray.sub(from).normalize()));
  }

  /** The brush goes by itself: to the nearest crumb there is, and what is about it. */
  private byItself(): void {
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

  private take(list: readonly number[]): void {
    if (!list.length || !this.army) return;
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

  /** It is out: what is left drops, the rest of its row shakes itself clean, and the city hears of it. */
  private out(): void {
    const { army, earth, effects, street } = this;
    const pit = effects.pit;
    if (!army || !earth || !pit?.dig || this.said) return;
    for (const c of this.crumbs)
      if (c.on) {
        c.on = false;
        army.clods.drop(c.x, c.y, c.z, Math.cos(c.a) * 0.4, 0.2, Math.sin(c.a) * 0.4, c.size);
      }
    this.write();
    this.freed |= 1 << this.piece;
    army.set(pit.dig.free | this.freed);
    const { state, find } = pit.dig;
    const g = GNOMES[earth.gnome]!;
    this.said =
      (state >= PIT_STATES ? GNOME_WORDS[g.hobby] : PIECE_WORDS[find][state - 1]?.[this.piece]) ??
      'It’s out!';
    street.sounds.play('liftDing', { pitch: 1.3, gain: 0.8 });
    street.sounds.play('stepGrass', { how: 1, after: 0.08, pitch: 0.7 });
    void street.game.dispatch({ type: 'digBrush', civic: pit.id, piece: this.piece });
    const { out, all } = this.count;
    if (out >= all) street.sounds.play('wellDone', { after: 0.35 });
    street.game.drawNow();
  }

  frame(dt: number): void {
    this.scraped -= dt;
    const pit = this.effects.pit?.dig;
    // (Filled in, or dug on: there is another pit there now.)
    if (!pit || this.effects.army !== this.army) return this.leave();
    if (this.held && !this.said && this.lean > 0.9)
      for (let k = 0; k < Math.ceil(dt * 45); k++) this.byItself();
    // Somebody else had it out first: that is as good.
    if (this.earth && !this.said && pit.free & (1 << this.piece)) this.out();
    if (!this.said || this.leaving) return;
    this.outFor += dt;
    if (!this.over && this.outFor > LEAN.rest) {
      this.next();
      this.street.game.drawNow();
    }
  }

  leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.held = false;
    this.street.game.drawNow();
  }

  aim(cam: PerspectiveCamera, dt: number): void {
    const still = this.street.game.lessMotion;
    const step = dt / (this.leaving ? LEAN.out : LEAN.in);
    this.lean = still
      ? this.leaving
        ? 0
        : 1
      : Math.max(0, Math.min(1, this.lean + (this.leaving ? -step : step)));
    if (this.leaving && this.lean <= 0) {
      this.drop();
      this.dispose();
      this.street.lens = null;
      this.street.game.drawNow();
      return;
    }
    this.toward(cam, still ? 1 : 1 - Math.exp(-dt / 0.14));
    const k = this.lean * this.lean * (3 - 2 * this.lean);
    cam.position.lerp(this.eye, k);
    cam.quaternion.slerp(this.look, k);
    cam.updateMatrixWorld();
    this.camera.copy(cam);
  }

  /** Where the view would like to be: before the lump, so near that it fills the picture. */
  private toward(cam: PerspectiveCamera, ease: number): void {
    const { army } = this;
    if (!army) return;
    const e = this.earth;
    if (!e) return;
    const g = GNOMES[e.gnome]!;
    const side = sideOf(e);
    const [high, wide] = [e.y1 - e.y0 + 0.35, 1.25 * g.size];
    const up = Math.tan((cam.fov * Math.PI) / 360);
    const off = Math.min(2.7, Math.max(1.25, high / (2 * up), wide / (2 * up * cam.aspect))) + 0.35;
    const mid = DEEPEST + (e.y0 + e.y1) / 2;
    const r = 0.4 * g.size;
    const at = new Vector3(g.x + Math.cos(side) * r * 0.5, mid, g.z + Math.sin(side) * r * 0.5);
    const eye = new Vector3(g.x + Math.cos(side) * (off + r), mid + 0.42, g.z + Math.sin(side) * (off + r));
    army.group.updateWorldMatrix(true, false);
    army.group.localToWorld(at);
    army.group.localToWorld(eye);
    const look = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye, at, new Vector3(0, 1, 0)));
    if (!this.set) {
      this.set = true;
      this.eye.copy(eye);
      this.look.copy(look);
    } else {
      this.eye.lerp(eye, ease);
      this.look.slerp(look, ease);
    }
  }

  dispose(): void {
    this.drop();
    this.ball.dispose();
    this.material.dispose();
  }
}
