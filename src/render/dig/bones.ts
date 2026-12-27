import { Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Vector3, type Camera } from 'three';
import type { Quality } from '../../client/settings';
import { FINDS, PIT_STATES } from '../../data/dig';
import { IN_FAR, type ModelBuilder } from '../assets/builder';
import { along, bonesEarth, BACK, digger, ELBOW, forearm, glowOf, LITTLE, little, littleArm, littleShoulder, RIBS, ribAt, ribSoup, SHEET, snail, snailAt, SNAIL, TAIL, type Detail } from './bonesShape'; // prettier-ignore
import { Bunch, solidGeometry } from './bunch';
import { Clods } from './clods';
import { Crust } from './crust';
import type { Dug, FindKind, FindPost, FindShow, Spot } from './find';
import { lumpSoup, type Lump } from './lump';
import { warmed } from './lamplight';
import { beam, DEEPEST, EARTH, FLOORS, floorAt, RIM, sheet } from './pit';
import type { P, Soup } from './soup';

/**
 * The digger as it lies in the pit (docs/plans/the-dig.md): under its crust until somebody knocks; then its ribs can be
 * played, and while there is music all three of them brush away. The snail doesn't wait for it.
 */

const COST: Record<
  Quality,
  { near: number; clods: number; shadows: boolean; detail: Detail; small: Detail; coarse: boolean }
> = {
  phone: { near: 30, clods: 60, shadows: false, detail: 1, small: 0, coarse: true },
  low: { near: 40, clods: 60, shadows: false, detail: 1, small: 0, coarse: true },
  medium: { near: 130, clods: 110, shadows: true, detail: 2, small: 1, coarse: false },
  high: { near: 220, clods: 160, shadows: true, detail: 2, small: 2, coarse: false },
};

/** A stroke of a brush for a note, so quick (a second), and how far the arms go (radians): the big one's, and the small ones'. */
const STROKE = { quick: 2, big: 0.2, small: 0.42, owed: 6 };
/** They hop so high when two play together (m), for so long (s). */
const HOP = { high: 0.13, long: 0.32 };

/** An arm that brushes: it turns about its shoulder. */
interface Arm {
  joint: Group;
  by: number;
}

export class BonesShow implements FindShow {
  readonly group = new Group();
  readonly clods: Clods;
  shifted = true;
  /** The crust somebody is knocking at. */
  crust: Crust | null = null;

  private readonly fine = new Group();
  private readonly plain: Mesh;
  private readonly glow: Mesh | null = null;
  private readonly ribs: Bunch | null = null;
  private readonly rung = RIBS.map(() => ({ y: 0, v: 0 }));
  private readonly arms: Arm[] = [];
  private readonly smaller: Group[] = [];
  private readonly slow: Mesh | null = null;
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly shine = new MeshBasicMaterial({ vertexColors: true });
  private readonly lumps: readonly Lump[];
  private readonly bare: boolean[];
  private readonly crusts: Bunch;
  private falling: { lump: number; at: number }[] = [];
  private at = -1;
  private free: number;
  private clock = 0;
  private who = false;
  private readonly near: number;
  /** How far they have brushed, and how far there is music for them to brush to (strokes). */
  private strokes = 0;
  private owed = 0;
  private hop = 0;
  private readonly eye = new Vector3();

  constructor(
    readonly state: number,
    free: number,
    quality: Quality,
  ) {
    const cost = COST[quality];
    const seen = Math.min(state, PIT_STATES);
    this.near = cost.near;
    this.free = free;
    const mesh = (s: Soup, into: Group = this.fine) => {
      const m = new Mesh(solidGeometry(s), this.material);
      into.add(m);
      return m;
    };
    const up = new Group();
    up.position.y = DEEPEST;
    up.add(this.fine);
    this.group.add(up);
    mesh(digger(seen, cost.detail)).name = 'dig-bones';
    this.plain = mesh(plainOf(seen), up);
    if (seen === 3) mesh(sheetSoup(cost.coarse), up);
    if (seen > 1) {
      this.ribs = new Bunch(RIBS.map((o) => ribSoup(o.k, cost.detail)), this.material, 'dig-ribs'); // prettier-ignore
      this.group.add(this.ribs.mesh);
      RIBS.forEach((_, k) => this.lay(k));
    }
    if (seen >= PIT_STATES) {
      const arm = (s: Soup, at: P, into: Group, by: number) => {
        const joint = new Group();
        joint.position.set(...at);
        into.add(joint);
        mesh(s, joint);
        this.arms.push({ joint, by });
      };
      arm(forearm(cost.detail), ELBOW, this.fine, STROKE.big);
      LITTLE.forEach((o, k) => {
        const one = new Group();
        one.position.set(...o.at);
        one.scale.setScalar(o.size);
        const detail = k ? cost.small : cost.detail;
        mesh(little(detail), one);
        arm(littleArm(detail), littleShoulder, one, STROKE.small);
        this.fine.add(one);
        this.smaller.push(one);
      });
      this.slow = mesh(snail(cost.detail));
      this.glow = new Mesh(solidGeometry(glowOf()), this.shine);
      up.add(this.glow);
    }
    this.lumps = bonesEarth(state);
    this.bare = this.lumps.map((l) => (free & (1 << l.piece)) !== 0);
    this.crusts = new Bunch(this.lumps.map((l) => lumpSoup(l, cost.coarse)), this.material, 'dig-bones-earth'); // prettier-ignore
    this.lumps.forEach((_, k) => this.heap(k));
    this.clods = new Clods(cost.clods, (x, z) => floorAt(state, x, z) ?? RIM);
    this.group.add(this.crusts.mesh, this.clods.mesh);
    this.group.traverse((o) => {
      if (!(o instanceof Mesh) || o === this.glow) return;
      o.castShadow = cost.shadows;
      o.receiveShadow = true;
    });
    this.crawl();
    this.size(1e9);
  }

  /** All of it is out: there is somebody to play to. */
  get ready(): boolean {
    return (
      this.state > PIT_STATES || (this.state === PIT_STATES && this.free === (1 << FINDS.bones.pieces[3]) - 1)
    );
  }
  /** The ribs are bare, all eight pairs. */
  get tuned(): boolean {
    return this.state > 2 || (this.state === 2 && this.free === (1 << FINDS.bones.pieces[1]) - 1);
  }

  get triangles(): number {
    let n = this.crusts.triangles + (this.ribs?.mesh.visible ? this.ribs.triangles : 0);
    const count = (o: { visible: boolean; children: readonly unknown[] }): void => {
      if (!o.visible) return;
      if (o instanceof Mesh && o !== this.crusts.mesh && o !== this.ribs?.mesh && o !== this.clods.mesh)
        n += o.geometry.getAttribute('position').count / 3;
      for (const c of o.children) count(c as Group);
    };
    count(this.group);
    return n;
  }

  posts(): readonly FindPost[] {
    const floor = FLOORS[Math.min(this.state, PIT_STATES) - 1]!;
    const out: FindPost[] = [];
    const add = (x: number, z: number, r: number, top: number) => {
      if (DEEPEST + top > floor + 0.3) out.push({ x, z, r, y0: DEEPEST, y1: DEEPEST + top });
    };
    for (const k of [-1, 0, 1]) add(3 + k * 0.8, 11.5 + k * 0.55, 0.95, 3.6);
    if (this.state > 1)
      for (const o of RIBS)
        for (const side of [-1, 1]) {
          const p = ribAt(o.k, side, 0.78);
          add(p[0], p[2], 0.2, 2.4);
        }
    for (let k = 1; k < 27; k++) {
      const { at } = along(TAIL, 0.1 + (k / 27) * 0.9);
      add(at[0], at[2], 0.3, at[1] + 0.35);
    }
    if (this.state > 2) for (const [x, z, r, top] of LEGS) add(x, z, r, top);
    if (this.state === 3) for (const [x, z] of [[-9.2, -3.6], [-7, -3], [-7, -5], [-4.8, -3.6]] as const) add(x, z, 1.7, 3); // prettier-ignore
    if (this.state >= PIT_STATES) for (const [x, z, r, top] of FRONT) add(x, z, r, top);
    return out;
  }
  places(): readonly { x: number; z: number; yaw: number }[] {
    return [{ x: 3, z: 11.5, yaw: 0 }, ...(this.state < PIT_STATES ? [] : LITTLE.map((o) => ({ x: o.at[0], z: o.at[2], yaw: 0 })))]; // prettier-ignore
  }

  set(free: number): void {
    const fresh = free & ~this.free;
    this.free = free;
    if (!fresh) return;
    this.lumps.forEach((l, k) => {
      if (!(fresh & (1 << l.piece)) || this.bare[k]) return;
      if (l.piece === this.at) this.bare[k] = true;
      else this.falling.push({ lump: k, at: this.clock + (k % 2) * 0.12 });
    });
    if (this.at >= 0 && fresh & (1 << this.at)) this.close();
  }

  // ---------------------------------------------------------------- knocked at

  /** Somebody is bent over a piece, and looks at it from there: its earth is in bits now. */
  open(piece: number, toward: Vector3): Crust | null {
    this.close();
    const mine = this.lumps.filter((l, k) => l.piece === piece && !this.bare[k]);
    if (!mine.length) return null;
    this.at = piece;
    this.crust = new Crust(mine, toward);
    this.crust.mesh.receiveShadow = true;
    const up = this.plain.parent!;
    up.add(this.crust.mesh);
    this.lumps.forEach((_, k) => this.heap(k));
    return this.crust;
  }
  close(): void {
    if (this.at < 0) return;
    this.at = -1;
    this.crust?.dispose();
    this.crust = null;
    this.lumps.forEach((_, k) => this.heap(k));
  }
  /** One bit comes off: it goes the way it looked. */
  knock(bit: number): void {
    const plates = this.crust?.off(bit) ?? [];
    const r = Math.random;
    const every = Math.max(1, Math.floor(plates.length / 7));
    plates.forEach((o, k) => {
      if (k % every) return;
      const [x, y, z] = [o.at[0], o.at[1] + DEEPEST, o.at[2]];
      this.clods.drop(x, y, z, o.n[0] * (1 + r() * 1.6), 0.8 + r() * 1.8, o.n[2] * (1 + r() * 1.6), 0.08 + r() * 0.13); // prettier-ignore
    });
  }

  private heap(k: number): void {
    const l = this.lumps[k]!;
    const on = !this.bare[k] && l.piece !== this.at;
    this.crusts.put(k, on ? { x: l.at[0], y: l.at[1], z: l.at[2], yaw: l.yaw ?? 0 } : null);
  }
  private fall(k: number): void {
    if (this.bare[k]) return;
    this.bare[k] = true;
    this.heap(k);
    const l = this.lumps[k]!;
    const r = Math.random;
    for (let i = 0; i < 14; i++) {
      const [u, v] = [(r() * 2 - 1) * l.half[0], (r() * 2 - 1) * l.half[2]];
      const [c, s] = [Math.cos(l.yaw ?? 0), Math.sin(l.yaw ?? 0)];
      const y = DEEPEST + l.at[1] + (r() * 2 - 1) * l.half[1] * 0.8;
      this.clods.drop(l.at[0] + u * c + v * s, y, l.at[2] - u * s + v * c, (r() - 0.5) * 2.4, 0.5 + r() * 1.6, (r() - 0.5) * 2.4, 0.09 + r() * 0.16); // prettier-ignore
    }
  }

  // ---------------------------------------------------------------- played

  /** A pair of ribs is struck: it jumps; and whoever is out down there brushes once to it. */
  ring(k: number, together = false): void {
    const o = this.rung[k];
    if (!o) return;
    o.v = 1.5;
    if (!this.ready) return;
    // (They go on for a moment after the last one: whoever gets up to look sees them at it.)
    this.owed = Math.min(STROKE.owed, this.owed + 1.6);
    if (together) this.hop = 1;
  }

  private lay(k: number): void {
    const { at } = RIBS[k]!;
    this.ribs?.put(k, { x: at[0], z: at[2], yaw: 0, y: this.rung[k]!.y });
  }

  update(dt: number, camera: Camera): void {
    this.clock += dt;
    if (this.falling.length) {
      const due = this.falling.filter((f) => f.at <= this.clock);
      this.falling = this.falling.filter((f) => f.at > this.clock);
      for (const f of due) this.fall(f.lump);
    }
    const step = Math.min(dt, 0.04);
    this.rung.forEach((o, k) => {
      if (!o.v && !o.y) return;
      o.v += (-o.y * 900 - o.v * 9) * step;
      o.y += o.v * step;
      if (Math.abs(o.y) < 0.002 && Math.abs(o.v) < 0.05) o.y = o.v = 0;
      this.lay(k);
    });
    this.work(dt);
    this.crawl();
    this.crust?.update(dt);
    this.clods.update(dt);
    this.crusts.send();
    this.ribs?.send();
    camera.getWorldPosition(this.eye);
    this.size(this.eye.distanceTo(this.group.getWorldPosition(new Vector3())));
  }

  /** To and fro with the brushes, a stroke a note, one after the other; and up in the air when two play together. */
  private work(dt: number): void {
    if (this.owed <= 0 && this.hop <= 0) return;
    const by = Math.min(this.owed, dt * STROKE.quick * (1 + this.owed * 0.2));
    this.owed -= by;
    this.strokes += by;
    this.arms.forEach((a, k) => {
      a.joint.rotation.y = Math.sin((this.strokes - k * 0.12) * Math.PI) * a.by;
    });
    this.hop = Math.max(0, this.hop - dt / HOP.long);
    this.smaller.forEach((o, k) => {
      o.position.y = Math.sin(this.hop * Math.PI) * HOP.high * (1 + k * 0.4);
    });
  }

  private crawl(): void {
    if (!this.slow) return;
    const { x, back } = snailAt(this.clock);
    this.slow.position.set(x, 0, SNAIL.z);
    this.slow.rotation.y = back ? Math.PI : 0;
  }

  private size(off: number): void {
    const close = this.who || off < this.near;
    this.fine.visible = close;
    this.plain.visible = !close;
    if (this.ribs) this.ribs.mesh.visible = close;
    if (this.glow) this.glow.visible = close && (this.free & 1) !== 0;
  }

  lookFrom(at: { x: number; z: number } | null): void {
    this.who = !!at;
  }

  lit(on: number): void {
    warmed(this.material.color, on);
    this.crust?.lit(on);
  }

  dispose(): void {
    this.close();
    this.group.traverse((o) => o instanceof Mesh && (o.geometry as { dispose(): void }).dispose());
    this.clods.dispose();
    this.material.dispose();
    this.shine.dispose();
    this.group.removeFromParent();
  }
}

/** All of it as the map has it: in one heap, and nobody in it moves. */
function plainOf(state: number): Soup {
  const s = digger(state, 0);
  const add = (o: Soup, at: P, size = 1) => {
    for (let i = 0; i < o.pos.length; i += 3) {
      s.pos.push(at[0] + o.pos[i]! * size, at[1] + o.pos[i + 1]! * size, at[2] + o.pos[i + 2]! * size);
      s.nrm.push(o.nrm[i]!, o.nrm[i + 1]!, o.nrm[i + 2]!);
      s.col.push(o.col[i]!, o.col[i + 1]!, o.col[i + 2]!);
    }
  };
  if (state > 1) for (const o of RIBS) add(ribSoup(o.k, 0), [o.at[0], 0, o.at[2]]);
  if (state < PIT_STATES) return s;
  add(forearm(0), ELBOW);
  for (const o of LITTLE) {
    add(little(0), o.at, o.size);
    const [x, y, z] = littleShoulder;
    add(littleArm(0), [o.at[0] + x * o.size, o.at[1] + y * o.size, o.at[2] + z * o.size], o.size);
  }
  return s;
}

const TARP = new Color('#3f7fae');
/** A sheet over its neck and its arms: not that one yet. */
function sheetSoup(coarse: boolean): Soup {
  const s = lumpSoup(SHEET, coarse, TARP);
  for (let i = 0; i < s.pos.length; i += 3) for (const k of [0, 1, 2]) s.pos[i + k]! += SHEET.at[k]!;
  return s;
}

/** What one bumps into of its legs, and of whoever is at the front: x, z, how far round, how high (m). */
const LEGS = [
  ...[[5.4, 9.6, 0.4, 2.4], [6.6, 8.6, 0.4, 2], [7.7, 7.6, 0.45, 1.8], [6.4, 7, 0.35, 1.3], [5, 6.2, 0.4, 0.8]],
  ...[[0.4, 13.2, 0.4, 2.4], [-1.2, 13.8, 0.4, 2], [-2.4, 14.3, 0.45, 1.8], [-0.8, 15, 0.35, 1.2]],
] as unknown as readonly (readonly [number, number, number, number])[]; // prettier-ignore
const FRONT = [
  ...[[-6.7, -3, 0.35, 3], [-7, -5, 0.35, 3.2], [-5.6, -8.4, 0.9, 4], [-4.3, -9.1, 0.8, 4], [-3.3, -9.2, 0.6, 3.4]],
  ...[[-8.5, -1.6, 0.35, 2.4], [-10.2, -3.2, 0.4, 1.8], [-9.9, -5.4, 0.35, 1.3], [-9.7, -6.9, 0.4, 0.8]],
  ...[[-5, -3.4, 0.35, 2.4], [-4.3, -6.2, 0.35, 2.1], [-2.6, -8.4, 0.4, 2]],
  ...[[1.2, -9.75, 0.55, 1.5], [2.6, -9.75, 0.5, 2.1], [4.7, -9.75, 0.4, 1]],
] as unknown as readonly (readonly [number, number, number, number])[]; // prettier-ignore

/** Its hall is a hard hat (`recipes/digbones.ts`): hoops for the top of it, a ring for the brim, and the lamp in front. */
function hat(b: ModelBuilder): void {
  const [rx, rz, high] = [13.5, 11.5, 11];
  const dome = (a: number, u: number): [number, number, number] => {
    const t = (u * Math.PI) / 2;
    return [Math.cos(a) * Math.cos(t) * rx, 1.6 + Math.sin(t) * high, Math.sin(a) * Math.cos(t) * rz + 0.5];
  };
  const brim = (a: number): [number, number, number] => [Math.cos(a) * (rx + 2), 1.5, Math.sin(a) * (rz + (Math.sin(a) < 0 ? 4 : 1.6)) + 0.5]; // prettier-ignore
  const [n, m] = [8, 4];
  const way = (k: number) => (k / n) * Math.PI * 2 + 0.2;
  b.detail(IN_FAR, () => {
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < m; j++) beam(b, dome(way(k), j / m), dome(way(k), (j + 1) / m), 0.15, EARTH.pole);
      beam(b, dome(way(k), 0.5), dome(way(k + 1), 0.5), 0.1, EARTH.plank);
      for (const h of [0, 0.5]) beam(b, brim(way(k + h)), brim(way(k + h + 0.5)), 0.13, EARTH.yellow);
      const [x, , z] = dome(way(k), 0);
      beam(b, [x, floorAt(PIT_STATES, x, z) ?? RIM, z], dome(way(k), 0), 0.16, EARTH.pole);
    }
  });
  for (const [k, j] of [[5, 0], [5, 1], [6, 0], [2, 1]] as const) // prettier-ignore
    sheet(b, [dome(way(k), j / m), dome(way(k + 1), j / m), dome(way(k + 1), (j + 1) / m), dome(way(k), (j + 1) / m)], EARTH.yellow); // prettier-ignore
}

/** A piece: the middle of what is knocked off, the way to whoever knocks (on the flat), and how far it goes out that way. */
interface At {
  at: P;
  to: readonly [number, number];
  out: number;
}
/** Every piece of a state, in the lot's metres and over the pit's deepest floor. */
export function pieceAt(state: number, piece: number): At {
  const l = bonesEarth(state).find((o) => o.piece === piece)!;
  const to = (x: number, z: number, out: number): At => {
    const d = Math.hypot(x, z);
    return { at: l.at, to: [x / d, z / d], out };
  };
  if (state === 1) return to(-0.25, 1, 1.7);
  if (state === 2) {
    const { way } = along(BACK, 0.2 + piece * 0.142);
    return to(way[2], -way[0], 2.4);
  }
  if (state === 3) return piece ? to(8.8 - l.at[0], 8.2 - l.at[2], 1) : to(-0.15, -1, 1.2);
  return [to(0.6, 0.8, 1.9), to(0.45, 0.9, 1), to(0, 1, 1), to(0, 1, 0.6), to(0.1, 1, 0.3)][piece]!;
}

export const bones: FindKind = {
  show: (state, free, quality) => new BonesShow(state, free, quality),
  dugAt(state, piece): Dug | null {
    if (state > PIT_STATES || piece >= FINDS.bones.pieces[state - 1]!) return null;
    const { at, to, out } = pieceAt(state, piece);
    return { x: at[0] + to[0] * out, z: at[2] + to[1] * out, size: 1, side: to[1] < 0 ? -1 : 1, wall: true };
  },
  standBy(state, piece): Spot {
    if (piece === null) {
      // With all of it out: before its nose; and before that by its ribs, which are in tune.
      if (state >= PIT_STATES) return [1.6, -3.4, -Math.PI / 2 - 0.55];
      if (state > 1) return [-7.4, 9.2, -0.75];
      piece = 1;
    }
    const { at, to, out } = pieceAt(state, piece);
    const far = out + 2.1;
    return [at[0] + to[0] * far, at[2] + to[1] * far, Math.atan2(-to[1], -to[0]) + 0.3];
  },
  near: 4.2,
  bones: hat,
};
