import { Group, Mesh, MeshLambertMaterial, Vector3, type BufferGeometry, type Camera } from 'three';
import type { Quality } from '../../client/settings';
import { FINDS, PIT_STATES } from '../../data/dig';
import { Bunch, solidGeometry, type Stood } from './bunch';
import { Clods } from './clods';
import type { FindPost, FindShow } from './find';
import {
  crust,
  earthOf,
  earthSoup,
  farGnome,
  firstSeen,
  GNOMES,
  gnomeSoup,
  lean,
  plainGnome,
  slimGnome,
  tall,
  type Earth,
} from './gnomes';
import { DEEPEST, floorAt, RIM } from './pit';

/**
 * The gnomes of one pit as they are drawn: all of them in one mesh, simple ones for the map and good ones for whoever
 * comes near, the earth on them in another, and the clods that fall off. In the lot's own metres.
 */

/** Between one gnome of a piece shaking himself clean and the next (s). */
const NEXT = 0.16;

/** What a picture has room for. */
export interface ArmyCost {
  /** How near they are drawn as more than hats and coats (m). */
  near: number;
  /** Clods in the air at most. */
  clods: number;
  shadows: boolean;
  /**
   * For somebody down there, by how near they stand (m): so many with every button; on a phone so many more as a computer
   * draws the crowd; and past `plain` as from the map.
   */
  close: { most: number; within: number; more?: { most: number; within: number }; plain: number };
  /** The others, and the earth on all of them, with as few triangles as they can do with: a phone. */
  slim: boolean;
}

const SMALL: ArmyCost = {
  ...{ near: 80, clods: 60, shadows: false, slim: true },
  close: { most: 2, within: 6, more: { most: 6, within: 15 }, plain: 26 },
};
/** By quality. */
export const GNOME_COST: Readonly<Record<Quality, ArmyCost>> = {
  phone: SMALL,
  low: SMALL,
  medium: {
    ...{ near: 170, clods: 110, shadows: true, slim: false },
    close: { most: 7, within: 11, plain: 60 },
  },
  high: {
    ...{ near: 260, clods: 160, shadows: true, slim: false },
    close: { most: 9, within: 13, plain: 60 },
  },
};

export class Army implements FindShow {
  readonly group = new Group();
  readonly clods: Clods;
  /** Where each of them stands now. */
  readonly stood: Stood[] = GNOMES.map((g) => ({ x: g.x, z: g.z, yaw: g.yaw }));
  /** Those there is anything of to see in this state. */
  readonly shown: readonly number[];
  readonly earth: readonly Earth[];
  /** How near they are drawn as more than hats and coats (m). */
  near = 180;
  private readonly most: ArmyCost['close'];
  /** The piece somebody is brushing: its first gnome's earth is theirs to draw. */
  private inHand: Earth | null = null;

  private readonly mid: Bunch;
  private readonly far: Bunch;
  private readonly crusts: Bunch;
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly close = new Map<number, Mesh>();
  private readonly fine = new Map<number, BufferGeometry>();
  /** Earth about to fall: when, by the clock of `update`. */
  private falling: { earth: number; at: number }[] = [];
  private readonly bare: boolean[];
  private clock = 0;
  private free: number;
  private readonly eye = new Vector3();

  constructor(
    readonly state: number,
    free: number,
    quality: ArmyCost,
  ) {
    this.most = quality.close;
    const seen = Math.min(state, PIT_STATES);
    this.shown = GNOMES.map((_, k) => k).filter((k) => firstSeen(GNOMES[k]!) <= seen);
    this.earth = earthOf(state);
    this.free = free;
    const props = state >= PIT_STATES;
    const make = quality.slim ? slimGnome : plainGnome;
    this.mid = new Bunch(
      this.shown.map((k) => make(GNOMES[k]!, props)),
      this.material,
      'dig-gnomes',
    );
    this.far = new Bunch(
      this.shown.map((k) => farGnome(GNOMES[k]!)),
      this.material,
      'dig-gnomes-far',
    );
    this.crusts = new Bunch(
      this.earth.map((e) => earthSoup(e, quality.slim)),
      this.material,
      'dig-earth',
    );
    this.bare = this.earth.map((e) => (free & (1 << e.piece)) !== 0);
    this.clods = new Clods(quality.clods, (x, z) => floorAt(state, x, z) ?? RIM);
    this.shown.forEach((_, i) => {
      this.small.push(false);
      this.put(i);
    });
    this.earth.forEach((e, k) => this.crusts.put(k, this.bare[k] ? null : GNOMES[e.gnome]!));
    for (const b of [this.mid, this.far, this.crusts]) b.mesh.castShadow = quality.shadows;
    this.group.add(this.mid.mesh, this.far.mesh, this.crusts.mesh, this.clods.mesh);
  }

  /** As many as are drawn now, the earth on them and all. */
  get triangles(): number {
    let n = this.mid.triangles + this.far.triangles + this.crusts.triangles;
    for (const m of this.close.values()) n += m.geometry.getAttribute('position').count / 3;
    return n;
  }

  private put(i: number): void {
    const k = this.shown[i]!;
    const at = this.stood[k]!;
    const close = this.close.get(k);
    if (close) {
      close.position.set(at.x, DEEPEST, at.z);
      close.rotation.y = at.yaw;
    }
    const small = this.small[i]!;
    this.mid.put(i, close || small ? null : at);
    this.far.put(i, !close && small ? at : null);
  }

  /** Is each of them far enough off to be a hat and a coat? */
  private readonly small: boolean[] = [];
  /** The player down there, in the lot's metres; null: nobody is, and the map's camera is as far from all of them. */
  private who: { x: number; z: number } | null = null;
  private sort(off: number): void {
    const { who } = this;
    this.shown.forEach((k, i) => {
      const s = this.stood[k]!;
      const d = who ? Math.hypot(s.x - who.x, s.z - who.z) / GNOMES[k]!.size : off;
      const from = who ? this.most.plain : this.near;
      // (Not to and fro for a step.)
      const small = d > from * (this.small[i] ? 0.92 : 1);
      if (small === this.small[i]) return;
      this.small[i] = small;
      this.put(i);
    });
  }

  /** Somebody has moved since this was last put back. */
  shifted = true;

  /** (A hat that is all there is of him is as good as a gnome to walk into.) */
  posts(): readonly FindPost[] {
    return this.shown.map((k) => {
      const [g, s] = [GNOMES[k]!, this.stood[k]!];
      return { x: s.x, z: s.z, r: 0.5 * g.size, y0: DEEPEST, y1: DEEPEST + tall(g) };
    });
  }
  places(): readonly Stood[] {
    return this.shown.map((k) => ({ ...this.stood[k]! }));
  }

  /** No earth is left on him. */
  clean(k: number): boolean {
    return this.earth.every((e, i) => e.gnome !== k || this.bare[i]);
  }

  /** Move one of them, or turn him round. */
  move(k: number, to: Partial<Stood>): void {
    Object.assign(this.stood[k]!, to);
    this.shifted = true;
    const i = this.shown.indexOf(k);
    if (i >= 0) this.put(i);
  }

  /** Whoever stands near `at` (the lot's metres), down in the pit, is drawn with every button; null: nobody is there. */
  lookFrom(at: { x: number; z: number } | null): void {
    this.who = at;
    const want = new Map<number, BufferGeometry>();
    if (at) {
      const { most, within, more } = this.most;
      const far = (k: number) => Math.hypot(this.stood[k]!.x - at.x, this.stood[k]!.z - at.z);
      // (The general is a good deal bigger.)
      this.shown
        .map((k) => ({ k, d: far(k) / GNOMES[k]!.size }))
        .filter((o) => o.d < Math.max(within, more?.within ?? 0))
        .sort((a, b) => a.d - b.d)
        .slice(0, most + (more?.most ?? 0))
        .forEach(({ k, d }, i) => {
          const fine = i < most && d < within;
          if (fine || more) want.set(k, this.geometry(k, fine));
        });
    }
    for (const [k, mesh] of this.close)
      if (!want.has(k)) {
        this.group.remove(mesh);
        this.close.delete(k);
        this.put(this.shown.indexOf(k));
      }
    for (const [k, geo] of want) {
      const there = this.close.get(k);
      if (there) {
        there.geometry = geo;
        continue;
      }
      const mesh = new Mesh(geo, this.material);
      mesh.castShadow = this.mid.mesh.castShadow;
      mesh.receiveShadow = true;
      this.close.set(k, mesh);
      this.group.add(mesh);
      this.put(this.shown.indexOf(k));
    }
  }

  private geometry(k: number, fine: boolean): BufferGeometry {
    const id = fine ? k : k + GNOMES.length;
    let g = this.fine.get(id);
    if (!g) {
      const soup = (fine ? gnomeSoup : plainGnome)(GNOMES[k]!, this.state >= PIT_STATES);
      g = solidGeometry(soup);
      this.fine.set(id, g);
    }
    return g;
  }

  /** The pieces that are free now: whatever has come free since falls off, the front one first. */
  set(free: number): void {
    const fresh = free & ~this.free;
    this.free = free;
    if (!fresh) return;
    const order = this.earth
      .map((e, k) => ({ e, k }))
      .filter(({ e, k }) => fresh & (1 << e.piece) && !this.bare[k])
      .sort((a, b) => GNOMES[a.e.gnome]!.z - GNOMES[b.e.gnome]!.z);
    const nth = new Map<number, number>();
    for (const { e, k } of order) {
      const n = nth.get(e.piece) ?? 0;
      nth.set(e.piece, n + 1);
      this.falling.push({ earth: k, at: this.clock + n * NEXT });
    }
  }

  /** A piece somebody brushes: its first gnome's earth is drawn by them, crumb by crumb (null: nobody does). */
  hold(e: Earth | null): void {
    const was = this.inHand;
    this.inHand = e;
    for (const [k, o] of this.earth.entries())
      if (o !== was && o !== e) continue;
      else this.crusts.put(k, this.bare[k] || o === e ? null : GNOMES[o.gnome]!);
  }

  /** All the earth of one lump comes down at once. */
  private fall(k: number): void {
    if (this.bare[k]) return;
    this.bare[k] = true;
    this.crusts.put(k, null);
    const e = this.earth[k]!;
    if (e === this.inHand) return;
    const g = GNOMES[e.gnome]!;
    const n = 9 + Math.round((e.y1 - e.y0) * 5);
    for (let i = 0; i < n; i++) {
      const a = e.a0 + (e.a1 - e.a0) * Math.random();
      const y = e.y0 + (e.y1 - e.y0) * Math.random();
      const r = crust(g, e, y, a);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const out = 0.6 + Math.random() * 1.3;
      this.clods.drop(g.x + c * r + lean(g, y), DEEPEST + y, g.z + s * r, c * out, 0.6 + Math.random() * 1.6, s * out, 0.06 + Math.random() * 0.12); // prettier-ignore
    }
  }

  update(dt: number, camera: Camera): void {
    this.clock += dt;
    if (this.falling.length) {
      const due = this.falling.filter((f) => f.at <= this.clock);
      this.falling = this.falling.filter((f) => f.at > this.clock);
      for (const f of due) this.fall(f.earth);
    }
    this.clods.update(dt);
    camera.getWorldPosition(this.eye);
    const off = this.eye.distanceTo(this.group.getWorldPosition(new Vector3()));
    this.sort(off);
    for (const b of [this.mid, this.far, this.crusts]) b.send();
  }

  /** The lamps are on (0 to 1): what stands under them is brighter than the night, and warmer. */
  lit(on: number): void {
    this.material.color.setRGB(1 + 1.5 * on, 1 + 1.15 * on, 1 + 0.6 * on);
  }

  /** Is it all out, and has all of it come to rest? */
  get done(): boolean {
    const n = FINDS.gnomes.pieces[this.state - 1];
    return n !== undefined && this.free === 2 ** n - 1 && !this.falling.length;
  }

  dispose(): void {
    for (const b of [this.mid, this.far, this.crusts]) b.dispose();
    for (const g of this.fine.values()) g.dispose();
    this.clods.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }
}
